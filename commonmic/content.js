// The box at the bottom of the page, and the steps of one dictation:
// listen -> clean up -> put the text where you were typing.
(() => {
  if (globalThis.VoiceDraft) return;

  let session = null;      // the dictation in progress
  let hideTimer = null;
  const QUIET_MS = 7000;   // this long without a sound ends it
  const LET_GO_MS = 3000;  // or this long, if you let go of the shortcut before the microphone was ready
  const HOLD_MS = 700;     // holding the shortcut this long means "finish when I let go"
  const LOUD = 0.35;       // how loud counts as a voice, 0 to 1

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
    settle(state);
    followVoice(state === "listening");
  }
  const problem = (text) => { show("problem", { problem: text }); hide(8000); };

  // Sits just above the text box you're using, so it never covers it. Without room there, at the bottom of the page.
  function settle(state) {
    const spot = session?.target.kind !== "docs" && session?.target.el?.getBoundingClientRect();
    const small = state === "listening" || state === "working";
    const fits = spot && spot.width && spot.height < 260 && spot.top > (small ? 110 : 340) && spot.top < innerHeight;
    const half = Math.min(small ? 40 : 226, innerWidth / 2);
    host.style.bottom = fits ? `${innerHeight - spot.top + 18}px` : "";
    host.style.left = fits ? `${Math.min(innerWidth - half, Math.max(half, spot.left + spot.width / 2))}px` : "";
  }

  function hide(after = 0) {
    clearTimeout(hideTimer);
    if (after) hideTimer = setTimeout(hide, after);
    else {
      followVoice(false);
      box.hidden = true;
      for (const id of ["said", "said-en", "heard"]) $(id).textContent = "";
      $("text").value = "";
    }
  }

  function followVoice(on) {
    if (on && !levels) {
      levels = chrome.runtime.connect({ name: "level" });
      levels.onMessage.addListener((level) => {
        $("bars").style.setProperty("--level", level);
        if (level > LOUD && session) heardVoice(session);
      });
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
    let target = VoiceInsert.findTarget();
    if ((target.kind === "none" || VoiceInsert.strayed(target)) && VoiceInsert.pickMain()) target = VoiceInsert.findTarget();
    if (target.kind === "password") return problem(say("passwordBox", ui));
    if (target.kind === "none") return problem(say("clickBox", ui));

    const mine = session = { state: "talking", target, heard: "", port: null };
    show("working", { working: say("micWait", ui) });
    const ready = await chrome.runtime.sendMessage({ type: "prepare-microphone" }).catch(() => null);
    if (session !== mine) return;
    if (ready?.needsAgreement) { session = null; return problem(say("whyAgree", ui)); }
    if (ready?.needsPermission) { session = null; return problem(say("allowMicFirst", ui)); }
    if (!ready?.ok) { session = null; return problem(say("micFailed", ui)); }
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
    if (message.type === "listening" && session.state === "talking") { show("listening"); stopWhenQuiet(session); }
    if (message.type === "words") {
      if (message.text !== session.heard) heardVoice(session);
      session.heard = message.text;
    }
    if (message.type === "finished") wrapUp(message.text);
    if (message.type === "problem") wrapUp(message.text, micProblem(message));
  }

  function heardVoice(mine) {
    mine.lastSound = Date.now();
    mine.loud = [...(mine.loud ?? []), mine.lastSound].slice(0, 3);
  }

  // The shortcut was let go. "again" means it was tapped a second time instead, and that always finishes.
  function letGo({ held, again, at }) {
    if (session?.state !== "talking") return;
    if (again) return finish();
    // Too short to be sure: a clumsy tap, or one quick word? Only a voice while it was held makes it a word. One click of a key doesn't.
    if (held < HOLD_MS) { if (session.loud?.[2] <= at) finish(); return; }
    // Let go before the microphone was ready? Then nothing was said yet, so give them a moment.
    if (session.lastSound) finish(); else session.letGo = true;
  }

  // No voice and no new words for a while: you're done.
  function stopWhenQuiet(mine) {
    mine.lastSound = Date.now();
    const timer = setInterval(() => {
      if (session !== mine || mine.state !== "talking") return clearInterval(timer);
      if (Date.now() - mine.lastSound > (mine.letGo && !mine.loud ? LET_GO_MS : QUIET_MS)) finish();
    }, 250);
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
    try { session.port?.postMessage({ type: "cancel" }); session.port?.disconnect(); } catch { /* already closed */ }
    session = null;
    hide();
  }

  const working = ({ translating, to }) => show("working", { working: say(translating && !to ? "working" : "workingEn", ui) });

  // "why" says what stopped the microphone, if something did. What was heard is still worth keeping.
  async function wrapUp(raw, why = "") {
    const mine = session;
    mine.state = "cleaning";
    try { mine.port?.disconnect(); } catch { /* already closed */ }
    if (!raw.trim()) {
      session = null;
      return problem(why || say("nothingHeard", ui));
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
    const { target } = session;
    session = null;
    VoiceInsert.focus(target);
    hide();
  }

  const usable = (target) => ["docs", "field", "rich"].includes(target.kind) && !VoiceInsert.strayed(target);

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
    // The text in the page says it all. Only something you should know stays up for a moment.
    const note = checked ? "" : noteFor(draft);
    if (!note) return hide();
    problem(note);
    hide(5000);
  }

  // Esc cancels and V finishes, wherever the cursor is. A V still held down from the shortcut doesn't count.
  function onKey(event) {
    if (!event.isTrusted) return;             // only your own keys, never ones the website makes up
    if (event.code === "KeyV" && session && session.state !== "reviewing") {
      const stop = () => { event.preventDefault(); event.stopPropagation(); };
      // Letting go of Alt before V, or holding V to finish, would type a row of v's. A V you typed yourself may repeat.
      if (event.repeat) return session.typedV ? undefined : stop();
      if (session.state === "talking" && session.port && !event.ctrlKey && !event.altKey && !event.shiftKey && !event.metaKey) { stop(); return finish(); }
      if (!event.ctrlKey && !event.altKey && !event.metaKey) session.typedV = true;
    }
    if (event.key === "Escape" && session && session.state !== "reviewing") { event.preventDefault(); event.stopPropagation(); cancel(); }
  }
  document.addEventListener("keydown", onKey, true);
  VoiceInsert.docsTarget()?.ownerDocument.addEventListener("keydown", onKey, true);

  chrome.runtime.onMessage.addListener((message, sender, respond) => {
    if (message.type === "start-or-finish") startOrFinish();
    if (message.type === "let-go") letGo(message);
    if (message.type === "status") respond({ state: !session ? "idle" : session.state === "talking" && !session.port ? "starting" : session.state, heard: session?.heard || "", target: VoiceInsert.findTarget().kind === "none" && VoiceInsert.mainBox() ? "field" : VoiceInsert.findTarget().kind });
  });
  const useLanguage = (saved) => { ui = saved || "en"; box.lang = ui; };
  chrome.storage.local.get("ui").then((saved) => useLanguage(saved.ui));
  chrome.storage.onChanged.addListener((changes) => { if (changes.ui) useLanguage(changes.ui.newValue); });
  globalThis.VoiceDraft = true;
})();
