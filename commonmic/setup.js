// The setup page. Everything is saved in this browser as you change it.
const el = (id) => document.getElementById(id);

VoiceWords.speakPage(document, "en");
VoiceWords.followTheme(document.documentElement);
for (const part of document.querySelectorAll(".free")) part.hidden = !FREE_SERVER;
for (const part of document.querySelectorAll(".own")) part.hidden = Boolean(FREE_SERVER);

async function load() {
  const saved = await chrome.storage.local.get(["useAI", "checkFirst", "lang", "ui", "english", "dictionary", "spending", "theme", "writeIn"]);
  showTheme(saved.theme);
  const { lang, ui } = withDefaults(saved);
  el("key").value = await KeyBox.get().catch(() => "");
  el("use-ai").checked = saved.useAI ?? true;
  el("check-first").checked = saved.checkFirst ?? true;
  const rows = Object.entries(LANGUAGES).map(([code, { name, from, own, english }]) => ({ value: code, own: from ? own : name, english, more: alsoCalled(from), lang: spokenOf(code), beta: isBeta(code) }));
  makePicker(el("lang"), { rows, value: lang, label: "lang-label", pick: pickLang });
  makePicker(el("write-in"), { rows: writeRows(), value: writeChoice(saved.writeIn), label: "write-label", pick: (writeIn) => save({ writeIn }) });
  el("write-row").hidden = spokenOf(lang) !== "en";
  for (const id of READY) el("ui").add(new Option(VoiceWords.SPOKEN[id].own, id, false, id === ui));
  el("dictionary").value = saved.dictionary || "";
  showSpending(saved.spending);
  const command = (await chrome.commands.getAll()).find(({ name }) => name === "start-or-finish");
  VoiceWords.drawKeys(el("keys"), command?.shortcut, "en");
}

function showTheme(theme = "system") {
  for (const button of document.querySelectorAll("[data-theme]")) button.ariaPressed = String(button.dataset.theme === theme);
}

function showSpending(spending) {
  if (spending) el("spending").textContent = `${spending.cleanups} AI uses so far, about $${spending.dollars.toFixed(4)} in total.`;
}

async function save(values) {
  await chrome.storage.local.set(values);
  el("saved").textContent = "Saved.";
}

for (const button of document.querySelectorAll("[data-theme]")) button.onclick = () => save({ theme: button.dataset.theme });
el("show-key").onclick = () => {
  const hidden = el("key").type === "password";
  el("key").type = hidden ? "text" : "password";
  el("show-key").textContent = hidden ? "Hide" : "Show";
  el("show-key").ariaPressed = String(hidden);
};
el("key").oninput = async () => { await KeyBox.set(el("key").value.trim()); await save({}); };
el("use-ai").onchange = () => save({ useAI: el("use-ai").checked });
el("check-first").onchange = () => save({ checkFirst: el("check-first").checked });
function pickLang(lang) {
  el("write-row").hidden = spokenOf(lang) !== "en";
  save({ lang, ...(spokenOf(lang) === "en" && { english: lang }) });
}
el("ui").onchange = () => save({ ui: el("ui").value });
el("welcome").onclick = () => chrome.tabs.create({ url: "welcome.html" });
el("dictionary").oninput = () => save({ dictionary: el("dictionary").value });
chrome.storage.onChanged.addListener((changes) => { if (changes.spending) showSpending(changes.spending.newValue); if (changes.theme) showTheme(changes.theme.newValue); });
load();

// Temporary choice of who turns speech into words.
let looking = 0;
let busyLooking = false;
async function showListening() {
  const turn = ++looking;
  busyLooking = true;
  const now = await chrome.runtime.sendMessage({ type: "tiny-status" }).catch(() => null) || { next: "chrome" };
  const { lang, agreed } = await chrome.storage.local.get(["lang", "agreed"]);
  if (turn !== looking) return;
  busyLooking = false;
  if (agreed === true && noChrome(lang) && now.next !== "computer") {
    el("listening-now").textContent = now.done != null ? VoiceWords.say("gettingReady", "en", { n: now.done }) : VoiceWords.say("noSuchLanguage", "en");
    return;
  }
  let line = now.next === "computer" ? "Next dictation: on this computer." : "Next dictation: Chrome's listening.";
  if (now.next === "computer" && now.slow) line = "Next dictation: on this computer, with words showing a few at a time.";
  if (now.done != null) line += ` Downloading the language pack: ${now.done}% done.`;
  else if (now.missing) line += " The language pack isn't downloaded yet.";
  else if (now.why === "slow") line += " This computer was too slow to keep up.";  el("listening-now").textContent = line;
}
el("listening").onchange = async () => {
  const listening = el("listening").value;
  if (listening === "computer") await chrome.storage.local.remove("tinySlow");
  await save({ listening });
  showListening();
};
chrome.storage.onChanged.addListener((changes) => {
  if (changes.listening) el("listening").value = changes.listening.newValue === "chrome" ? "chrome" : "computer";
  if (changes.listening || changes.tinySlow || changes.lang || changes.agreed) showListening();
});
chrome.storage.local.get("listening").then(({ listening }) => { el("listening").value = listening === "chrome" ? "chrome" : "computer"; });
showListening();
setInterval(() => { if (!document.hidden && !busyLooking) showListening(); }, 1000);
