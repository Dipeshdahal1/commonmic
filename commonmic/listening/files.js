// Downloads the language pack, checks it, and keeps it. Nothing here shows on screen.
// This hidden page can't reach storage, so background.js tells it the settings.
const SHARED = { id: "en-es", file: "en-es-it-pt.tzf.gz", packed: 32201841, bytes: 36923569, sha: "93d31b5893148bc52012611ad0075fd84d1b51eee5b32bac8fca39fa1c8afdf3" };
const TINY = {
  "en-US": { ...SHARED, lang: "en" },
  "en-GB": { ...SHARED, lang: "en" },
  "en-IN": { ...SHARED, lang: "en" },
  "en-AU": { ...SHARED, lang: "en" },
  "es-US": { ...SHARED, lang: "es" },
  "cmn-Hans-CN": { id: "zh", file: "zh.tzf.gz", lang: "zh-Hans", packed: 37248441, bytes: 49852403, sha: "77e634e6b16298862169df056b9f279dc9d4fd13f982eccc4f690c86a35e1bdd" },
  "hi-IN": { id: "hi", file: "hi-mr-ur.tzf.gz", lang: "hi", packed: 31845599, bytes: 42916681, sha: "8b936c34c4aa1857425c016e5e304db87419129d3509835fd539ade5ddd4a133" },
};
const FIRST = "https://raw.githubusercontent.com/dkaraush/tinyasr/c2e03f26442ab2e4b9e14c3919a85eede2f86d84/models/";
const SECOND = "https://huggingface.co/TelegramMessenger/TinyASR/resolve/0b8ad96c026b90e3d47e20fa2b3d7b0c87a68239/models/";
const CACHE = "commonmic-listening";
// Only a name. Chrome refuses to save under an extension's own address, and nothing is ever loaded from this one.
const nameOf = (info) => `https://pack.invalid/${info.sha}`;

const tinyOf = (lang) => (typeof lang === "string" && Object.hasOwn(TINY, lang) ? TINY[lang] : null);
let job = null;          // the one download going on: { id, done, stop, over }
const triedStart = {};
let chromeOnce = false;  // the engine broke, so the next dictation uses Chrome

async function sha256(buffer) {
  const hash = await crypto.subtle.digest("SHA-256", buffer);
  return [...new Uint8Array(hash)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

async function unpack(buffer) {
  const stream = new Blob([buffer]).stream().pipeThrough(new DecompressionStream("gzip"));
  return await new Response(stream).arrayBuffer();
}

async function good(info, buffer) {
  return buffer.byteLength === info.bytes && await sha256(buffer) === info.sha;
}

async function hasSaved(info) {
  try {
    const cache = await caches.open(CACHE);
    const hit = await cache.match(nameOf(info));
    if (!hit) return false;
    const size = (await hit.blob()).size;
    if (size === info.bytes) return true;
    await cache.delete(nameOf(info));
    return false;
  } catch { return false; }
}

async function saved(info) {
  try {
    const cache = await caches.open(CACHE);
    const hit = await cache.match(nameOf(info));
    if (!hit) return null;
    const buffer = await hit.arrayBuffer();
    if (await good(info, buffer)) return buffer;
    await cache.delete(nameOf(info));
    return null;
  } catch { return null; }
}

async function fetchPacked(url, info, mine) {
  const response = await fetch(url, { credentials: "omit", referrerPolicy: "no-referrer", signal: mine.stop.signal });
  if (!response.ok || !response.body) throw new Error("fetch");
  // The two addresses may pack the same file differently.
  const told = response.headers.get("content-encoding") ? 0 : Number(response.headers.get("content-length"));
  const total = told > 0 ? told : info.packed;
  const reader = response.body.getReader();
  const parts = [];
  let got = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    parts.push(value);
    got += value.byteLength;
    if (got > info.bytes) { reader.cancel().catch(() => {}); throw new Error("too big"); }
    mine.done = Math.min(99, Math.floor((got / total) * 100));
  }
  return await new Blob(parts).arrayBuffer();
}

function stopDownload() {
  job?.stop.abort();
  job = null;
}

function download(info) {
  if (job?.id === info.id) return job.over;
  stopDownload();
  const mine = job = { id: info.id, done: 0, stop: new AbortController() };
  mine.over = (async () => {
    try {
      for (const base of [FIRST, SECOND]) {
        mine.done = 0;
        try {
          const raw = await unpack(await fetchPacked(base + info.file, info, mine));
          if (!await good(info, raw)) continue;
          if (mine.stop.signal.aborted) return false;
          await (await caches.open(CACHE)).put(nameOf(info), new Response(raw));
          return true;
        } catch { if (mine.stop.signal.aborted) return false; /* try the other address */ }
      }
      return false;
    } catch { return false; }
    finally { if (job === mine) job = null; }
  })();
  return mine.over;
}

// { agreed, lang, listening, slow } from background.js.
const settings = async () => await chrome.runtime.sendMessage({ type: "tiny-ask" });
const wanted = (now) => now?.agreed === true && now.listening !== "chrome" && now.slow !== "chrome";
let latest = null;       // the pack wanted now

async function maybeDownload(now, why) {
  try {
    const info = wanted(now) ? tinyOf(now.lang) : null;
    latest = info?.id ?? null;
    if (job && job.id !== info?.id) stopDownload();
    if (!info || navigator.connection?.saveData) return;
    if (why === "start") {
      if (triedStart[info.id]) return;
      triedStart[info.id] = true;
    }
    if (await hasSaved(info) || latest !== info.id) return;
    await download(info);
  } catch { /* stay on Chrome's listening */ }
}

// "live" or "steady" if this language's pack is already saved, else null for Chrome. Never waits for a download.
async function useTiny(lang) {
  const info = tinyOf(lang);
  if (!info) return null;
  const now = await settings();
  if (!now) throw new Error("no settings");
  if (!wanted(now)) return null;
  if (chromeOnce) {
    chromeOnce = false;
    maybeDownload(now, "dictation");
    return null;
  }
  if (await hasSaved(info)) return now.slow === "steady" ? "steady" : "live";
  maybeDownload(now, "dictation");
  return null;
}

// What the next dictation would use, for Settings.
async function lookTiny(now) {
  const info = wanted(now) ? tinyOf(now.lang) : null;
  if (!info) return { next: "chrome" };
  if (job?.id === info.id) return { next: "chrome", done: job.done };
  if (!await hasSaved(info)) return job?.id === info.id ? { next: "chrome", done: job.done } : { next: "chrome", missing: true };
  return chromeOnce ? { next: "chrome" } : { next: "computer", slow: now.slow === "steady" };
}

function nextChrome() { chromeOnce = true; }
function remember(slow) {
  try { chrome.runtime.sendMessage({ type: "tiny-slow", slow }).catch(() => {}); } catch { /* still finish this dictation */ }
}

chrome.runtime.onMessage.addListener((message, sender, respond) => {
  if (message?.type === "tiny-news") {
    if (message.fresh) chromeOnce = false;
    maybeDownload(message.now, message.why);
    globalThis.tinyNews?.(message.now);
    respond(true);
  }
  if (message?.type === "tiny-look") {
    lookTiny(message.now).then(respond, () => respond({ next: "chrome" }));
    return true;
  }
});
settings().then((now) => maybeDownload(now, "start"), () => {});
