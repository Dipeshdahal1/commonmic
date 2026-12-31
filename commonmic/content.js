// The box at the bottom of the page, and the steps of one dictation:
// listen -> clean up -> put the text where you were typing.
(() => {
  if (globalThis.VoiceDraft) return;

  let session = null;      // the dictation in progress
  let hideTimer = null;
  let bringBack = null;    // undoes the last throw-away or cancel. Kept until you talk again, the popup has a button for it

  // ---------------------------------------------------------------- the box
  // Its look comes from box.html, box.css and look.css. background.js hands them over as VoiceLook.
  const { followTheme, say, speakPage, showState, drawBars, resetTime, explain } = VoiceWords;
  const host = document.createElement("voice-draft");
  const root = host.attachShadow({ mode: "closed" });     // so the website can't read your words or press the buttons
  // Some websites block pictures, so the box paints the logo from look.css itself.
  const LOGO = /url\(data:image\/png;base64,(.*?)\)/;
  root.innerHTML = `<style>${VoiceLook.css.replace(LOGO, "none")}</style>${VoiceLook.html}`;
  createImageBitmap(new Blob([Uint8Array.from(atob(VoiceLook.css.match(LOGO)[1]), (letter) => letter.charCodeAt(0))])).then((logo) => {
    const mark = root.querySelector(".mark");
    [mark.width, mark.height] = [logo.width, logo.height];
    mark.getContext("2d").drawImage(logo, 0, 0);
  });
  const box = root.querySelector(".box");
  const $ = (id) => root.getElementById(id);
  let ui = "en";           // the language of the buttons
  let levels = null;       // how loud you are, open only while listening
  box.hidden = true;
  drawBars($("bars"));
  followTheme(host);

  // Clicking the box must not take the cursor out of the page's text box.
  root.addEventListener("mousedown", (event) => { if (event.target !== $("text")) event.preventDefault(); });
  // And what you type in the box is not for the page, which may have its own shortcuts.
  for (const type of ["keydown", "keypress", "keyup", "beforeinput", "input", "copy", "cut", "paste"]) host.addEventListener(type, (event) => event.stopPropagation());
  root.addEventListener("keydown", (event) => {
    // People typing Chinese press Enter to pick a character. That Enter isn't "put it in".
    if (session?.state !== "reviewing" || event.isComposing || event.keyCode === 229) return;
    if (event.key === "Escape") { event.preventDefault(); throwAway(); }
    if (event.key === "Enter" && !event.shiftKey && event.target === $("text")) { event.preventDefault(); putIn(); }
  });
  const openSettings = () => chrome.runtime.sendMessage({ type: "open-setup" });
  $("done").onclick = () => finish();
  $("cancel").onclick = () => cancel();
  $("put-in").onclick = () => putIn();
  $("discard").onclick = () => throwAway();
  function bringItBack() {
    const back = bringBack;
    bringBack = null;
    if (!session) back?.();
  }
  $("bring-back").onclick = bringItBack;
  $("settings-check").onclick = $("settings-failed").onclick = openSettings;
  for (const id of ["close", "close-unclear", "close-failed", "close-limit"]) $(id).onclick = () => hide();

  // Show one state of the box. "words" replaces the text of single parts, by id.
  function show(state, words = {}, fill = {}) {
    if (!host.isConnected) document.documentElement.append(host);
    clearTimeout(hideTimer);
    speakPage(root, ui, fill);
    for (const [id, text] of Object.entries(words)) $(id).textContent = text;
    showState(box, state);
    box.hidden = false;
    followVoice(state === "listening");
  }
  const problem = (text) => show("problem", { problem: text });
  const listening = () => { show("listening", { live: session.heard }); $("live").scrollTop = $("live").scrollHeight; };

  function hide(after = 0) {
    clearTimeout(hideTimer);
    if (after) hideTimer = setTimeout(hide, after);
    else {
      box.hidden = true;
      for (const id of ["live", "said", "said-en", "heard"]) $(id).textContent = "";
      $("text").value = "";
    }
  }

  function followVoice(on) {
    if (on && !levels) {
      levels = chrome.runtime.connect({ name: "level" });
      levels.onMessage.addListener((level) => $("bars").style.setProperty("--level", level));
    } else if (!on && levels) {
      levels.disconnect();
      levels = null;
    }
  }

  async function copy(text) {
    try { await navigator.clipboard.writeText(text); return true; } catch { /* the page isn't focused, or forbids it */ }
    const active = document.activeElement;
    const box = document.createElement("textarea");
    box.value = text;
    box.style.cssText = "position:fixed;opacity:0";
    root.append(box);                         // inside our box, where the website can't see it
    box.select();
    const ok = document.execCommand("copy");
    box.remove();
    active?.focus?.();
    return ok;
  }

  const copyButton = (id, text) => {
    $(id).onclick = async () => { $(id).textContent = say(await copy(text) ? "copied" : "copyFailed", ui); };
  };

  // ---------------------------------------------------------------- one dictation
  function startOrFinish() {
    if (!session) start();
    else if (session.state === "talking") finish();
    else if (session.state === "reviewing") putIn();
  }

  async function start() {
    const target = VoiceInsert.findTarget();
    if (target.kind === "password") return problem(say("passwordBox", ui));
    if (target.kind === "none") return problem(say("clickBox", ui));

    const mine = session = { state: "talking", target, heard: "", port: null };
    show("working", { working: say("micWait", ui) });
    const ready = await chrome.runtime.sendMessage({ type: "prepare-microphone" }).catch(() => null);
    if (session !== mine) return;
    if (ready?.needsAgreement) { session = null; return problem(say("whyAgree", ui)); }
    if (ready?.needsPermission) { session = null; return problem(say("allowMicFirst", ui)); }
    if (!ready?.ok) { session = null; return problem(say("micFailed", ui)); }
    bringBack = null;                         // talking again: the last thrown-away words are gone for good
    mine.translating = ready.translating;
    mine.to = ready.to;

    const { lang } = await chrome.storage.local.get("lang");
    if (session !== mine) return;
    mine.port = chrome.runtime.connect({ name: "speech" });
    mine.port.onMessage.addListener((message) => session === mine && hear(message));
    mine.port.onDisconnect.addListener(() => {
      if (session === mine && mine.state !== "cleaning") wrapUp(mine.heard, say("micStopped", ui));
    });
    mine.port.postMessage({ type: "begin", lang });
  }

  function hear(message) {
    if (message.type === "listening" && session.state === "talking") listening();
    if (message.type === "words") {
      session.heard = message.text;
      if (session.state === "talking") listening();
    }
    if (message.type === "finished") wrapUp(message.text);
    if (message.type === "problem") wrapUp(message.text, micProblem(message));
  }

  function micProblem({ error, done }) {
    if (error === "not-allowed" || error === "service-not-allowed") {
      chrome.runtime.sendMessage({ type: "ask-microphone" });
      return say("allowMicFirst", ui);
    }
    if (error === "audio-capture") return say("noMic", ui);
    if (error === "network") return say("speechOffline", ui);
    if (error === "getting-ready") return say("gettingReady", ui, { n: done });
    if (error === "language-not-supported") return say("noSuchLanguage", ui);
    return say(error === "taken-over" ? "otherTab" : "micStopped", ui);
  }

  function finish() {
    if (session?.state !== "talking") return;
    if (!session.port) return cancel();       // nothing was recorded yet
    session.state = "finishing";
    working(session);
    session.port.postMessage({ type: "finish" });
  }

  function cancel() {
    if (!session) return;
    const { heard, target, translating, to } = session;
    try { session.port?.postMessage({ type: "cancel" }); session.port?.disconnect(); } catch { /* already closed */ }
    session = null;
    // Esc is easy to hit by accident, so what you said can still be saved.
    const back = heard.trim() && (() => { session = { state: "cleaning", target, translating, to, heard, port: null }; wrapUp(heard); });
    if (!back) { followVoice(false); return hide(); }
    bringBack = back;
    show("discarded");
    hide(20000);
  }

  const working = ({ translating, to }) => show("working", { working: say(translating && !to ? "working" : "workingEn", ui) });

  // "why" says what stopped the microphone, if something did. What was heard is still worth keeping.
  async function wrapUp(raw, why = "") {
    const mine = session;
    mine.state = "cleaning";
    try { mine.port?.disconnect(); } catch { /* already closed */ }
    if (!raw.trim()) {
      session = null;
      return show("problem", { problem: why || say("nothingHeard", ui) });
    }
    working(mine);
    const result = await chrome.runtime.sendMessage({ type: "clean", text: raw }).catch(() => null)
      || (mine.translating ? { text: "", failed: "Reload" } : null)
      || { text: VoiceRules.finishWithoutAI(VoiceRules.tidy(raw)), why: "Reload" };
    if (session !== mine) return;             // cancelled while the AI was working
    if (result.failed) return couldNotTranslate(mine, raw, result);
    if (!result.text) { session = null; return problem(say("onlyFillers", ui)); }
    const { checkFirst = true } = await chrome.storage.local.get("checkFirst");
    if (session !== mine) return;
    if (checkFirst) return review(mine, { raw, result, why });
    session = null;
    await place(mine, { raw, result, why });
  }

  // Nothing goes in the page by itself, because the words aren't English yet. They stay here to use again.
  function couldNotTranslate(mine, raw, { failed, limit }) {
    session = null;
    const { target, translating, to } = mine;
    if (failed === "unclear") {
      show("unclear", { heard: raw });
      $("say-again").onclick = () => { VoiceInsert.focus(target); start(); };
      return;
    }
    if (["daily", "network", "monthly"].includes(failed)) {
      const title = { network: { "limit-title": say("limitNetwork", ui) }, monthly: { "limit-title": say("limitMonth", ui) } }[failed];
      show("limit", { heard: raw, ...title }, { n: limit, time: failed === "monthly" ? say("nextMonth", ui) : resetTime(ui) });
      copyButton("copy-limit", raw);
      $("put-in-original").onclick = () => place(mine, { raw, result: { text: raw } });
      return;
    }
    show("failed", { heard: raw, ...(failed !== "Offline" && { "failed-title": say("failedOther", ui), "failed-text": say(`why${failed}`, ui) }) });
    $("settings-failed").hidden = !fixedInSettings(failed);
    copyButton("copy-failed", raw);
    $("try-again").onclick = () => { session = { state: "cleaning", target, translating, to, heard: raw, port: null }; wrapUp(raw); };
  }
  const fixedInSettings = (why) => ["Off", "NoKey", "Refused"].includes(why);

  // Shows the clean text in a box you can edit. Nothing reaches the page until you say so.
  function review(mine, draft) {
    const now = VoiceInsert.findTarget();
    if (usable(now)) mine.target = now;       // the cursor may have moved while you were talking
    Object.assign(mine, { state: "reviewing", draft });
    session = mine;
    const { to } = draft.result;
    show("check", { said: draft.raw, "said-en": to ? draft.raw : "", note: noteFor(draft) });
    box.querySelector(".said").hidden = !draft.result.translated || Boolean(to);
    $("wrote").hidden = !to;
    $("settings-check").hidden = !fixedInSettings(draft.result.why);
    const text = $("text");
    // English stays left to right. Other languages follow their own letters.
    text.dir = to || (mine.translating && !draft.result.translated) ? "auto" : "ltr";
    if (to) text.lang = to; else text.removeAttribute("lang");
    text.value = draft.result.text;
    text.focus();
    text.setSelectionRange(text.value.length, text.value.length);
  }
  const noteFor = ({ why, result }) => [why, explain(result, ui)].filter(Boolean).join(" ");

  async function putIn() {
    const mine = session;
    const text = $("text").value;
    if (!text.trim() && mine.draft.result.text.trim()) return throwAway();
    const now = VoiceInsert.findTarget();
    session = null;
    // If you clicked into another text box meanwhile, the text goes there. Otherwise, back where you were.
    const target = now.el !== $("text") && usable(now) ? now : mine.target;
    await place({ ...mine, target }, { ...mine.draft, result: { ...mine.draft.result, text } }, true);
  }

  function throwAway() {
    const mine = session;
    const text = $("text").value || mine.draft.result.text;
    session = null;
    bringBack = () => review(mine, { ...mine.draft, result: { ...mine.draft.result, text } });
    show("discarded");
    VoiceInsert.focus(mine.target);
    hide(20000);
  }

  const usable = ({ kind }) => kind === "docs" || kind === "field" || kind === "rich";

  // "checked" means the person already saw the text in the box.
  async function place(mine, draft, checked = false) {
    session = null;
    const { text } = draft.result;
    const now = checked ? mine.target : VoiceInsert.findTarget();
    const target = usable(now) ? now : mine.target;
    const typed = now.kind !== "password" && VoiceInsert.insert(target, text);
    // Google Docs gives no sure sign that the text arrived, so it always gets a clipboard backup.
    const copied = (!typed || target.kind === "docs") && await copy(text);
    if (session) return;                      // a new one started meanwhile
    if (!typed) return copied ? problem(say("pasteIt", ui)) : review(mine, { ...draft, why: say("copyIt", ui) });
    const done = say(copied ? "insertedDocs" : "inserted", ui);
    const note = checked ? "" : noteFor(draft);
    if (note) return problem(`${done}${/[.。]$/.test(done) ? "" : "."} ${note}`);
    show("inserted", { inserted: done });
    hide(copied ? 5000 : 1500);
  }

  // Esc cancels, wherever the cursor is.
  function onKey(event) {
    if (event.key === "Escape" && session && session.state !== "reviewing") { event.preventDefault(); event.stopPropagation(); cancel(); }
  }
  document.addEventListener("keydown", onKey, true);
  VoiceInsert.docsTarget()?.ownerDocument.addEventListener("keydown", onKey, true);

  chrome.runtime.onMessage.addListener((message, sender, respond) => {
    if (message.type === "start-or-finish") startOrFinish();
    if (message.type === "bring-back") bringItBack();
    if (message.type === "status") respond({ state: !session ? "idle" : session.state === "talking" && !session.port ? "starting" : session.state, heard: session?.heard || "", canBringBack: !session && Boolean(bringBack), target: VoiceInsert.findTarget().kind });
  });
  const useLanguage = (saved) => { ui = saved || "en"; box.lang = ui; };
  chrome.storage.local.get("ui").then((saved) => useLanguage(saved.ui));
  chrome.storage.onChanged.addListener((changes) => { if (changes.ui) useLanguage(changes.ui.newValue); });
  globalThis.VoiceDraft = true;
})();
