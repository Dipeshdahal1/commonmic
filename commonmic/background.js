// Runs when you press the shortcut or use the popup, and does the AI cleanup.
importScripts("vendor/anthropic.js", "rules.js", "server.js", "languages.js", "prompt.js", "cleanup.js");

// Nobody's voice or text goes anywhere until they press "I agree" in the welcome steps. Both places that send check this.
const hasAgreed = async () => (await chrome.storage.local.get("agreed")).agreed === true;

const openWelcome = (step = "") => chrome.tabs.create({ url: chrome.runtime.getURL(`welcome.html${step && `?step=${step}`}`) });

chrome.runtime.onInstalled.addListener(async ({ reason }) => {
  await chrome.storage.local.set(withDefaults(await chrome.storage.local.get(["lang", "ui", "english"])));
  if (reason === "install") openWelcome();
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
      const { lang } = await chrome.storage.local.get("lang");
      respond({ ok: true, translating: Boolean(LANGUAGES[lang]?.from) });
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
    justification: "Listens to the microphone while you dictate and turns speech into text.",
  }).finally(() => { opening = null; });
  await opening;
}
