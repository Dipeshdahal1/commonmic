// Runs when you press the shortcut or use the popup, and does the AI cleanup.
importScripts("vendor/anthropic.js", "rules.js", "server.js", "languages.js", "prompt.js", "keybox.js", "cleanup.js");
KeyBox.get().catch(() => {});   // moves a key saved by an older version

// Nobody's voice or text goes anywhere until they press "I agree" in the welcome steps. Both places that send check this.
const hasAgreed = async () => (await chrome.storage.local.get("agreed")).agreed === true;

const openWelcome = (step = "") => chrome.tabs.create({ url: chrome.runtime.getURL(`welcome.html${step && `?step=${step}`}`) });

chrome.runtime.onInstalled.addListener(async ({ reason }) => {
  if (reason === "update") await chrome.storage.local.remove("tinySlow");
  await chrome.storage.local.set(withDefaults(await chrome.storage.local.get(["lang", "ui", "english"])));
  if (reason === "install") openWelcome();
  tellListening("start");
});

chrome.commands.onCommand.addListener((command, tab) => { if (command === "start-or-finish") startOrFinish(tab); });

// The box's look comes from the same files as the popup's. The page can't read them itself, so they're handed over.
const readFile = async (name) => (await fetch(chrome.runtime.getURL(name))).text();
let look = null;
async function addToPage(tabId) {
  look ??= Promise.all(["look.css", "box.css", "box.html"].map(readFile)).then(([shared, box, html]) => ({ css: shared.replace(/@font-face \{.*?\}/g, "") + box, html }));
  await chrome.scripting.executeScript({ target: { tabId }, func: (files) => { globalThis.VoiceLook ??= files; }, args: [await look] });
  await chrome.scripting.executeScript({ target: { tabId }, files: ["rules.js", "insert.js", "words.js", "content.js"] });
}

// Only the number is kept, never what was said.
async function countWords(text) {
  const { wordsSpoken = 0 } = await chrome.storage.local.get("wordsSpoken");
  // Chinese has no spaces between words, so Chrome's own word finder does the counting.
  const count = [...new Intl.Segmenter(undefined, { granularity: "word" }).segment(text)].filter(({ isWordLike }) => isWordLike).length;
  await chrome.storage.local.set({ wordsSpoken: wordsSpoken + count });
}

async function startOrFinish(tab) {
  try {
    await addToPage(tab.id);
    await chrome.tabs.sendMessage(tab.id, { type: "start-or-finish" }, { frameId: 0 });
  } catch {
    // Chrome doesn't let extensions run on its own pages or the Web Store.
    await chrome.action.setBadgeText({ tabId: tab.id, text: "!" });
    await chrome.action.setTitle({ tabId: tab.id, title: `${chrome.runtime.getManifest().short_name} can't run on this page` });
  }
}

chrome.runtime.onMessage.addListener((message, sender, respond) => {
  if (message.type === "prepare-microphone") {
    (async () => {
      if (!await hasAgreed()) { await openWelcome("agree"); return respond({ ok: false, needsAgreement: true }); }
      // Ask Chrome every time: "Allow this time" wears off, so a saved answer can't be trusted.
      const { state } = await navigator.permissions.query({ name: "microphone" });
      if (state !== "granted") { await openWelcome("mic"); return respond({ ok: false, needsPermission: true }); }
      await prepareMicrophone();
      const { lang, writeIn } = await chrome.storage.local.get(["lang", "writeIn"]);
      const to = writeInOf(lang, writeIn);
      respond({ ok: true, translating: Boolean(LANGUAGES[lang]?.from || to), to });
    })().catch((error) => respond({ ok: false, error: String(error) }));
    return true;   // the answer comes later
  }
  if (message.type === "clean") {
    countWords(message.text);
    cleanUp(message.text).then(respond);
    return true;
  }
  if (message.type === "add-to-page") {
    addToPage(message.tabId).then(() => respond(true), () => respond(false));
    return true;
  }
  if (message.type === "tiny-ask") {
    listeningNow().then(respond, () => respond(null));
    return true;
  }
  if (message.type === "tiny-slow") {
    rememberSlow(message.slow).then(() => respond(true), () => respond(false));
    return true;
  }
  if (message.type === "tiny-status") {
    listeningStatus().then(respond, () => respond({ next: "chrome" }));
    return true;
  }
  if (message.type === "ask-microphone") openWelcome("mic");
  if (message.type === "ask-agreement") openWelcome("agree");
  if (message.type === "open-setup") chrome.runtime.openOptionsPage();
});

// The microphone lives in a hidden page of the extension, so it needs permission once, not per site.
let opening = null;
async function prepareMicrophone() {
  const open = await chrome.runtime.getContexts({ contextTypes: ["OFFSCREEN_DOCUMENT"] });
  if (open.length) return;
  opening ??= chrome.offscreen.createDocument({
    url: "microphone.html",
    reasons: ["USER_MEDIA"],
    justification: "Listens to the microphone while you dictate and turns speech into text, and downloads the language file for that.",
  }).finally(() => { opening = null; });
  await opening;
}

// Listening on this computer. The hidden page can't reach storage, so these go by message.
// "listening" is the choice in Settings. "tinySlow" remembers "steady" or "chrome" when this computer can't keep up.
async function listeningNow() {
  const saved = await chrome.storage.local.get(["agreed", "lang", "ui", "english", "listening", "tinySlow"]);
  return { agreed: saved.agreed === true, lang: withDefaults(saved).lang, listening: saved.listening === "chrome" ? "chrome" : "computer", slow: saved.tinySlow || "" };
}
const wantsTiny = (now) => now.agreed && (now.listening !== "chrome" || noChrome(now.lang)) && now.slow !== "chrome";
const micOpen = async () => (await chrome.runtime.getContexts({ contextTypes: ["OFFSCREEN_DOCUMENT"] })).length > 0;

async function rememberSlow(slow) {
  if (slow !== "steady" && slow !== "chrome") return;
  const now = await listeningNow();
  if ((now.listening === "chrome" && !noChrome(now.lang)) || now.slow === "chrome") return;
  await chrome.storage.local.set({ tinySlow: slow });
}

// Opens the hidden page when a pack may be needed, so it downloads in the background.
async function tellListening(why, fresh = false) {
  try {
    const now = await listeningNow();
    if (wantsTiny(now)) await prepareMicrophone();
    else if (!await micOpen()) return;
    await chrome.runtime.sendMessage({ type: "tiny-news", now, why, fresh });
  } catch { /* the next dictation tries again */ }
}

async function listeningStatus() {
  const now = await listeningNow();
  if (!wantsTiny(now)) return { next: "chrome", why: now.agreed && now.listening !== "chrome" ? "slow" : "" };
  await prepareMicrophone();
  return (await chrome.runtime.sendMessage({ type: "tiny-look", now })) || { next: "chrome" };
}

// One busy moment shouldn't count for good, so each start of the browser tries again.
chrome.runtime.onStartup.addListener(async () => { await chrome.storage.local.remove("tinySlow").catch(() => {}); tellListening("start"); });
chrome.storage.onChanged.addListener((changes, area) => {
  if (area !== "local") return;
  if (changes.listening && changes.listening.newValue !== "chrome") {
    chrome.storage.local.remove("tinySlow").then(() => tellListening("change", true)).catch(() => {});
  } else if (changes.agreed || changes.lang || changes.listening || changes.tinySlow) tellListening(changes.tinySlow ? "start" : "change");
});
