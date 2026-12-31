// The steps after installing: pick a language, agree to where words go, allow the microphone, try it.
const { followTheme, switchTheme, SPOKEN, say, speakPage, showState, drawBars, drawKeys, explain } = VoiceWords;
const el = (id) => document.getElementById(id);
const go = (state) => showState(document.body, state);
let mine = null;       // the saved languages: { lang, ui, english }
let mic = null;        // Chrome's own answer about the microphone
let agreed = false;    // pressed "I agree". background.js checks it before anything is sent
let talk = null;       // the try-out in progress
let more = null;       // the search for every other language
followTheme(document.documentElement);
el("theme").onclick = switchTheme;

async function fillWords() {
  const { ui, lang } = mine;
  const spoken = spokenOf(lang);
  document.documentElement.lang = ui;
  speakPage(document, ui);
  el("privacy-more").textContent = say(FREE_SERVER ? "viaServer" : "ownKey", ui);
  el("working").textContent = say(spoken === "en" ? "workingEn" : "working", ui);
  el("try-sample").hidden = !SPOKEN[spoken].sample;
  el("sample").textContent = SPOKEN[spoken].sample ?? "";
  el("sample").lang = spoken;
  el("languages").replaceChildren(...READY.map((id) => {
    const button = document.createElement("button");
    const own = Object.assign(document.createElement("b"), { textContent: SPOKEN[id].own, lang: id });
    const names = document.createElement("span");
    names.append(own, SPOKEN[id].english);
    button.append(names);
    if (isBeta(codeFor(id, mine.english))) button.append(Object.assign(document.createElement("span"), { className: "beta", textContent: "Beta", lang: "en" }));
    button.ariaPressed = String(id === spoken);
    button.onclick = () => save({ lang: codeFor(id, mine.english) });
    return button;
  }));
  more ??= makePicker(el("more"), { rows: speakRows(), value: spoken, ui, pick: (id) => save({ lang: codeFor(id, mine.english) }), draw: drawMore });
  more.set(spoken, ui);
  const command = (await chrome.commands.getAll()).find(({ name }) => name === "start-or-finish");
  drawKeys(el("keys"), command?.shortcut, ui);
}

// The search row. It shows the chosen language when that isn't one of the four buttons.
function drawMore(button, row) {
  const chosen = Boolean(row) && !READY.includes(row.value);
  const ask = say("searchLanguages", mine.ui);
  button.classList.toggle("chosen", chosen);
  if (!chosen) return button.replaceChildren(part("span", { className: "names" }, part("b", { textContent: ask })));
  const parts = nameParts(row);
  parts[0].append(part("span", { textContent: ask }));
  button.replaceChildren(...parts);
}

async function save(change) {
  Object.assign(mine, change);
  await chrome.storage.local.set(mine);
  await fillWords();
}

const goOn = () => go(!agreed ? "agree" : mic.state === "granted" ? "try" : mic.state === "denied" ? "mic-blocked" : "mic");

el("setup-language").onchange = () => save({ ui: el("setup-language").value });
el("next").onclick = goOn;
el("agree").onclick = async () => {
  await chrome.storage.local.set({ agreed: true });
  agreed = true;
  goOn();
};
el("allow").onclick = async () => {
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    stream.getTracks().forEach((track) => track.stop());
    go("try");
  } catch (error) {
    go(error.name === "NotFoundError" ? "no-mic" : "mic-blocked");
  }
};

// The real thing: the same microphone, speech and AI as on any page. Only the result shows up here.
el("start").onclick = async () => {
  if (talk) return;
  const now = talk = { speech: null, level: null };
  const ready = await chrome.runtime.sendMessage({ type: "prepare-microphone" }).catch(() => null);
  if (talk !== now) return;
  if (ready?.needsAgreement) { talk = null; agreed = false; return go("agree"); }
  if (ready?.needsPermission) { talk = null; return go("mic"); }
  if (!ready?.ok) return failed(say("micFailed", mine.ui));
  now.speech = chrome.runtime.connect({ name: "speech" });
  now.speech.onMessage.addListener((message) => {
    if (talk !== now) return;
    if (message.type === "words") el("heard").textContent = message.text;
    if (message.type === "finished") finished(message.text);
    if (message.type === "problem" && message.text) el("heard").textContent = message.text;
    if (message.type === "problem") failed(say({ network: "speechOffline", "audio-capture": "noMic", "not-allowed": "micBlocked", "taken-over": "otherTab", "getting-ready": "gettingReady", "language-not-supported": "noSuchLanguage" }[message.error] ?? "micStopped", mine.ui, { n: message.done }));
  });
  el("heard").textContent = "";
  now.speech.onDisconnect.addListener(() => { if (talk === now && !now.done) failed(say("micStopped", mine.ui)); });
  now.speech.postMessage({ type: "begin", lang: mine.lang });
  now.level = chrome.runtime.connect({ name: "level" });
  now.level.onMessage.addListener((level) => el("bars").style.setProperty("--level", level));
  go("try-listening");
};
el("stop").onclick = () => { talk?.speech?.postMessage({ type: "finish" }); talk?.level?.disconnect(); go("try-working"); };

function stopTalking() {
  if (!talk) return;
  talk.done = true;
  talk.speech?.disconnect();
  talk.level?.disconnect();
}
function failed(text) {
  stopTalking();
  talk = null;
  el("try-problem").textContent = text;
  go("try-failed");
}
async function finished(heard) {
  const now = talk;
  stopTalking();
  const { ui } = mine;
  el("heard").textContent = heard;       // stays on screen if the AI fails
  if (!heard.trim()) return failed(say("nothingHeard", ui));
  const result = await chrome.runtime.sendMessage({ type: "clean", text: heard }).catch(() => null);
  if (talk !== now) return;
  const why = result?.failed;
  if (why === "unclear") return failed(`${say("unclear", ui)}. ${say("sayAgain", ui)}.`);
  if (why) return failed(why === "daily" ? say("limit", ui, { n: result.limit }) : say({ network: "limitNetwork", monthly: "limitMonth" }[why] ?? `why${why}`, ui));
  if (!result?.text) return failed(say(result ? "onlyFillers" : "whyReload", ui));
  talk = null;
  el("result").textContent = result.text;
  el("result").dir = result.to ? "auto" : "ltr";
  if (result.to) el("result").lang = result.to; else el("result").removeAttribute("lang");
  el("try-note").textContent = explain(result, ui);
  go("try-done");
}

el("back").onclick = () => go(document.body.dataset.state.startsWith("try") && mic.state !== "granted" ? "mic" : "language");
el("finish").onclick = async () => chrome.tabs.remove((await chrome.tabs.getCurrent()).id);

(async () => {
  const saved = await chrome.storage.local.get(["lang", "ui", "english", "agreed"]);
  mine = withDefaults(saved);
  agreed = saved.agreed === true;
  for (const id of ["en", ...READY.filter((id) => id !== "en")]) el("setup-language").add(new Option(SPOKEN[id].own, id));
  el("setup-language").value = mine.ui;
  drawBars(el("bars"));
  await save({});
  mic = await navigator.permissions.query({ name: "microphone" });
  mic.onchange = () => { if (mic.state === "granted" && document.body.dataset.state.includes("mic")) go("try"); };
  if (new URLSearchParams(location.search).has("step")) goOn();
})();
