// The small window behind the toolbar icon. The dictation itself runs in the page (content.js),
// so it carries on if this window closes. This only starts it, finishes it and shows how it's going.
const { followTheme, switchTheme, SPOKEN, say, speakPage, showState, drawBars, drawKeys } = VoiceWords;
const el = (id) => document.getElementById(id);
let tab = null;
let mic = null;      // Chrome's own answer, always up to date
let mine = null;     // the saved languages: { lang, ui, english }
let agreed = false;  // pressed "I agree" in the welcome steps
let levels = null;   // open only while listening
let checkFirst = true;   // off means the text goes straight in. The same choice is in Settings
let writeIn = "en";      // the language English speakers get
let pickers = [];
followTheme(document.documentElement);

const askPage = (type) => chrome.tabs.sendMessage(tab.id, { type }, { frameId: 0 });

function show(state, working = "") {
  el("working").textContent = working;
  if (document.body.dataset.state === state) return;
  showState(document.body, state);
  for (const picker of pickers) picker.disable(["listening", "working", "check"].includes(state));
  followVoice(state === "listening");
}

// The bars follow your voice, so you can see the microphone hears you.
function followVoice(on) {
  if (on && !levels) {
    levels = chrome.runtime.connect({ name: "level" });
    levels.onMessage.addListener((level) => el("bars").style.setProperty("--level", level));
  } else if (!on && levels) {
    levels.disconnect();
    levels = null;
  }
}

async function fillWords() {
  const { ui, lang } = mine;
  const spoken = spokenOf(lang);
  document.documentElement.lang = ui;
  speakPage(document, ui);
  if (writeInOf(lang, writeIn)) el("check-text").textContent = say("pressText", ui);
  el("tips").hidden = spoken !== "en" && !SPOKEN[spoken].commands;
  el("promise").textContent = say(spoken === "en" ? "pressTextEn" : checkFirst ? "pressText" : "pressTextNow", ui);
  // The commands are said in the language you speak, so show them in that language.
  if (SPOKEN[spoken].commands) el("tips").querySelector("ul").replaceChildren(...SPOKEN[spoken].commands.map((text) => Object.assign(document.createElement("li"), { textContent: text, lang: spoken })));
  const command = (await chrome.commands.getAll()).find(({ name }) => name === "start-or-finish");
  drawKeys(el("keys"), command?.shortcut, ui);
}

async function refresh() {
  if (!agreed) return show("need-agree");
  if (mic.state !== "granted") return show("need-mic");
  let page;
  try { page = await askPage("status"); } catch { /* no answer: Chrome keeps extensions off this page */ }
  if (!page) return show("cant-run");
  if (page.state === "starting") return show("working", say("micWait", mine.ui));
  if (page.state === "talking") return show("listening");
  if (page.state === "reviewing") return show("check");
  if (page.state !== "idle") return show("working", say(spokenOf(mine.lang) === "en" ? "workingEn" : "working", mine.ui));
  show(page.target === "none" || page.target === "password" ? "click-box" : "ready");
}

el("talk").onclick = async () => {
  const { state } = document.body.dataset;
  if (state === "need-agree") { await chrome.runtime.sendMessage({ type: "ask-agreement" }); return window.close(); }
  if (state === "need-mic") { await chrome.runtime.sendMessage({ type: "ask-microphone" }); return window.close(); }
  if (state === "check") return window.close();      // text is waiting in the box: go to it, never record over it
  if (state !== "ready") return;
  await askPage("start-or-finish").catch(() => {});
  refresh();
};
// Closing hands the page its focus back, so the text lands where you were typing.
el("stop").onclick = async () => { await askPage("start-or-finish").catch(() => {}); window.close(); };
async function pickSpoken(id) {
  mine.lang = codeFor(id, mine.english);
  await chrome.storage.local.set({ lang: mine.lang });
  location.reload();
}
async function pickWriteIn(id) {
  writeIn = id;
  await chrome.storage.local.set({ writeIn });
  await fillWords();
}
el("straight-in").onchange = async () => {
  checkFirst = !el("straight-in").checked;
  await chrome.storage.local.set({ checkFirst });
  await fillWords();
};
el("allow").onclick = el("read").onclick = () => el("talk").click();
el("theme").onclick = switchTheme;
el("settings").onclick = () => { chrome.runtime.openOptionsPage(); window.close(); };

const showCount = (words = 0) => { el("spoken-count").textContent = words.toLocaleString(mine.ui); };
chrome.storage.onChanged.addListener((changes) => { if (changes.wordsSpoken) showCount(changes.wordsSpoken.newValue); if (changes.agreed) agreed = changes.agreed.newValue === true; });

(async () => {
  const saved = await chrome.storage.local.get(["lang", "ui", "english", "wordsSpoken", "agreed", "checkFirst", "writeIn"]);
  writeIn = writeChoice(saved.writeIn);
  agreed = saved.agreed === true;
  checkFirst = saved.checkFirst ?? true;
  el("straight-in").checked = !checkFirst;
  mine = withDefaults(saved);
  await chrome.storage.local.set(mine);
  const spoken = spokenOf(mine.lang);
  pickers = [makePicker(el("spoken-language"), { rows: speakRows(), value: spoken, ui: mine.ui, label: "speak-label", pick: pickSpoken })];
  if (spoken === "en") {
    el("write-row").hidden = false;
    pickers.push(makePicker(el("write-in"), { rows: writeRows(), value: writeIn, ui: mine.ui, label: "write-label", pick: pickWriteIn }));
  }
  drawBars(el("bars"));
  showCount(saved.wordsSpoken);
  await fillWords();
  mic = await navigator.permissions.query({ name: "microphone" });
  [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  await chrome.runtime.sendMessage({ type: "add-to-page", tabId: tab.id }).catch(() => {});
  await refresh();
  setInterval(refresh, 250);
})();
