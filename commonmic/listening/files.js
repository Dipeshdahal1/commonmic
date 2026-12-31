// Downloads the language pack, checks it, and keeps it. Nothing here shows on screen.
// This hidden page can't reach storage, so background.js tells it the settings.
// One pack can serve several languages.
const PACKS = {
  "zh": { id: "zh", file: "zh.tzf.gz", packed: 37248441, bytes: 49852403, sha: "77e634e6b16298862169df056b9f279dc9d4fd13f982eccc4f690c86a35e1bdd" },
  "am": { id: "am", file: "am.tzf.gz", packed: 36730123, bytes: 41182851, sha: "a055c0c0e7b50a5ee20f1a7185f8da096138e3f6f863abac93cb2eae8f4b59e6" },
  "ar": { id: "ar", file: "ar.tzf.gz", packed: 31288207, bytes: 47732701, sha: "9d7104277ee5cb5e6e2b66ad135ea1eea841ea43b1eb4108227e1ad47bcfaf41" },
  "be": { id: "be", file: "be.tzf.gz", packed: 36771925, bytes: 41182431, sha: "9a7deed4e0a6d5e9a6c700b4f50a450fccd0866c13aebea8cd6600aca3491e40" },
  "bg-sr-hr-bs-sl-mk": { id: "bg-sr-hr-bs-sl-mk", file: "bg-sr-hr-bs-sl-mk.tzf.gz", packed: 36792926, bytes: 41178617, sha: "e368b3d48c6cf6d33f7b601eda3eed32c29240ac84ee03950daedcc41e4f9eb3" },
  "bn": { id: "bn", file: "bn.tzf.gz", packed: 35834382, bytes: 40115488, sha: "4ffebaba81f6b29ea4a17e36c7027469b582ef53bd813c640176db3418bb8d04" },
  "el": { id: "el", file: "el.tzf.gz", packed: 35845004, bytes: 40113843, sha: "1812d4438bf59356ffc03658f2a6889b59a7dec00269f3735a0c7465e55c5c6a" },
  "en-es-it-pt": { id: "en-es-it-pt", file: "en-es-it-pt.tzf.gz", packed: 32201841, bytes: 36923569, sha: "93d31b5893148bc52012611ad0075fd84d1b51eee5b32bac8fca39fa1c8afdf3" },
  "en-km": { id: "en-km", file: "en-km.tzf.gz", packed: 30127841, bytes: 34618350, sha: "5ab914b9d8e694ebfbb97483e732b0988ba2921baf4d36ce65f75182ca8d92d1" },
  "en-ru-uk": { id: "en-ru-uk", file: "en-ru-uk.tzf.gz", packed: 33400935, bytes: 38257705, sha: "78ab8bfdf294829dcc804ec9403283bb9ce4e69483ea59812c49ea5934b7ee69" },
  "fa": { id: "fa", file: "fa.tzf.gz", packed: 35815700, bytes: 40114515, sha: "a80a02ad9ebf8d07b44ab748f7117a76406dab060b4db24d919095e4aab18d8e" },
  "fr-de": { id: "fr-de", file: "fr-de.tzf.gz", packed: 32274593, bytes: 37013290, sha: "18d414e8063fc51930fde88790432d1072043f8a23962c494371471d3cdbb4dc" },
  "gu-bn-pa-si-or-as": { id: "gu-bn-pa-si-or-as", file: "gu-bn-pa-si-or-as.tzf.gz", packed: 38290793, bytes: 42788832, sha: "51e11a0bd0b8f4d5ca1f5fd30211fb9f5f06e9de6a19a7a14af079e7c96bbab1" },
  "he": { id: "he", file: "he.tzf.gz", packed: 37799563, bytes: 42249722, sha: "5e31c234cc34fa53237b0064ddf077f2d82379948b7897390817b63c9e6e02bf" },
  "hi-mr-ur": { id: "hi-mr-ur", file: "hi-mr-ur.tzf.gz", packed: 31845599, bytes: 42916681, sha: "8b936c34c4aa1857425c016e5e304db87419129d3509835fd539ade5ddd4a133" },
  "hu-fi-et": { id: "hu-fi-et", file: "hu-fi-et.tzf.gz", packed: 37774766, bytes: 42240304, sha: "0195c174615b8ebf537631b4d7e701afccb4267fbca371d0db6b58ab89790566" },
  "id-ms": { id: "id-ms", file: "id-ms.tzf.gz", packed: 31307751, bytes: 37020915, sha: "6cf71c6dff66da4e56b82cba4aa1b2042674cd3da3ba599e84e9fdf9b3533b3b" },
  "ja": { id: "ja", file: "ja.tzf.gz", packed: 38764152, bytes: 43302166, sha: "a26b9d0a81371d26fd8bb53feff6488051496d9843da86a74f5838dc560b6da8" },
  "ka-hy": { id: "ka-hy", file: "ka-hy.tzf.gz", packed: 36813389, bytes: 41183471, sha: "597b4283e5d0656afa6442e6e01d080370b4706e089fc518c429cc75a971d2df" },
  "kk-ky": { id: "kk-ky", file: "kk-ky.tzf.gz", packed: 37766871, bytes: 42249763, sha: "10a4794ec58ad81a25be9e41e15c06f7a0e8fb567091730cdf69309a50a094fd" },
  "ko": { id: "ko", file: "ko.tzf.gz", packed: 37771646, bytes: 42241406, sha: "e35c44fd5da9f41daed7a7a2f18ef5cf3c00946a828de698258a28dce367dc4b" },
  "lt-lv": { id: "lt-lv", file: "lt-lv.tzf.gz", packed: 36807639, bytes: 41175992, sha: "6b9cd898258b9e7eef85879e0b41a2af56e91ca6975aa5a570ef3e5f3b388148" },
  "mn": { id: "mn", file: "mn.tzf.gz", packed: 36715471, bytes: 41184009, sha: "499b413f1e53cedb90c535c62ed024622130e67bfe0762fcf4b8a075b583d32d" },
  "my": { id: "my", file: "my.tzf.gz", packed: 35838550, bytes: 40117529, sha: "98a6517d220300f8fe9ff2a40b54097a0157149f2efbdf3bc453377b4c65ea09" },
  "nl-sv-no-da-is-af": { id: "nl-sv-no-da-is-af", file: "nl-sv-no-da-is-af.tzf.gz", packed: 38278216, bytes: 42774575, sha: "e1e95c3cee91f2c3f812ef772588260b91312858924b791976af831baa1604be" },
  "pl-cs-sk": { id: "pl-cs-sk", file: "pl-cs-sk.tzf.gz", packed: 31813790, bytes: 39697123, sha: "85fe86f3c4dd21c290d8e564def1b3c0b45c92590a39f17baf3205d16189ca84" },
  "ro-sq": { id: "ro-sq", file: "ro-sq.tzf.gz", packed: 36809390, bytes: 41175750, sha: "4e87e1938a0ec5c6e709c9e8188cb206e70c85abaa02097ce4ea2d7e6da335bf" },
  "ta-te-kn-ml": { id: "ta-te-kn-ml", file: "ta-te-kn-ml.tzf.gz", packed: 38749394, bytes: 43324246, sha: "f00f25e36f8c93b2fa5dc013551082da6084efc23154eab9f60aaf35500659e4" },
  "tg": { id: "tg", file: "tg.tzf.gz", packed: 36742404, bytes: 41182427, sha: "1b08f1e609a6d5f92e7f1e38ef9177318736edba49846278df07078a0ae0fd21" },
  "th-lo": { id: "th-lo", file: "th-lo.tzf.gz", packed: 36804890, bytes: 41183271, sha: "2d80ed75a6ac3e7e7bf7a584f8ec3c879e82f100e5d0a5559147623e1764a42e" },
  "tk": { id: "tk", file: "tk.tzf.gz", packed: 36778359, bytes: 41178490, sha: "949368e54cf9627e7efb169359b4efbc371a05f72db30a0065d5cb939d579fac" },
  "tr-az": { id: "tr-az", file: "tr-az.tzf.gz", packed: 31313514, bytes: 37020527, sha: "7026d94521e77c9a85daa14a24a5b255cb27fce9455de2bb4d1c92a3ff2cd3e6" },
  "tt-ba": { id: "tt-ba", file: "tt-ba.tzf.gz", packed: 37754690, bytes: 42248672, sha: "ec7282b816c9a8f2086b3ca97ee88a585f14b576c27fed3679b79039700b326c" },
  "uz": { id: "uz", file: "uz.tzf.gz", packed: 34192850, bytes: 39151265, sha: "1d792a998e99f902e9fb5222efcbf9c0672bcd933f7b547f796dc5e29586058a" },
  "vi": { id: "vi", file: "vi.tzf.gz", packed: 36794081, bytes: 41179177, sha: "6c4f2ad58ad6444bae8c636c98d0ed6ef8305f266bac5769d948dcb366ade31f" },
  "yue": { id: "yue", file: "yue.tzf.gz", packed: 39728127, bytes: 44359429, sha: "a1976fee77ded43003a17bfd6c77645b264c79b3d09543e2bb07d26fa648132c" },
};
const TINY = Object.fromEntries(Object.entries(LANGUAGES).filter(([, { pack }]) => PACKS[pack]).map(([code, { pack, engine }]) => [code, { ...PACKS[pack], lang: engine }]));
const FIRST = "https://raw.githubusercontent.com/dkaraush/tinyasr/c2e03f26442ab2e4b9e14c3919a85eede2f86d84/models/";
const SECOND = "https://huggingface.co/TelegramMessenger/TinyASR/resolve/0b8ad96c026b90e3d47e20fa2b3d7b0c87a68239/models/";
const CACHE = "commonmic-listening";
// Only a name. Chrome refuses to save under an extension's own address, and nothing is ever loaded from this one.
const nameOf = (info) => `https://pack.invalid/${info.sha}`;
const MOST_KEPT = 3;
const USED = "commonmic-used";   // when each pack was last used
const USED_AT = "https://pack.invalid/used";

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

// Marks a pack as used now. With "trim", removes the ones used longest ago until 3 are left.
let marking = Promise.resolve();
function markUsed(info, trim = false) {
  marking = marking.then(async () => {
    const notes = await caches.open(USED);
    const hit = await notes.match(USED_AT);
    let used = hit ? await hit.json() : {};
    used[nameOf(info)] = Math.max(Date.now(), ...Object.values(used).map((at) => at + 1));
    if (trim) {
      const cache = await caches.open(CACHE);
      const kept = (await cache.keys()).map(({ url }) => url);
      const busy = [nameOf(info), ...[latest, globalThis.tinyBusy?.()].filter((id) => PACKS[id]).map((id) => nameOf(PACKS[id]))];
      const spare = kept.filter((name) => !busy.includes(name)).sort((a, b) => (used[a] ?? 0) - (used[b] ?? 0));
      const gone = spare.slice(0, Math.max(0, kept.length - MOST_KEPT));
      for (const name of gone) await cache.delete(name);
      used = Object.fromEntries(kept.filter((name) => !gone.includes(name)).map((name) => [name, used[name] ?? 0]));
    }
    await notes.put(USED_AT, new Response(JSON.stringify(used)));
  }).catch(() => {});
  return marking;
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
          await markUsed(info, true);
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
const wanted = (now) => now?.agreed === true && (now.listening !== "chrome" || noChrome(now.lang)) && now.slow !== "chrome";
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
    if (await hasSaved(info)) { markUsed(info); return; }
    if (latest !== info.id) return;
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
  if (chromeOnce && !noChrome(lang)) {
    chromeOnce = false;
    maybeDownload(now, "dictation");
    return null;
  }
  if (await hasSaved(info)) { markUsed(info); return now.slow === "steady" ? "steady" : "live"; }
  maybeDownload(now, "dictation");
  return null;
}

// Chrome can't listen in this language. Starts the download and gives its percent, or null if the pack can't be used.
async function getReady(lang) {
  try {
    const info = tinyOf(lang);
    const now = await settings();
    if (!info || !wanted(now) || navigator.connection?.saveData) return null;
    if (await hasSaved(info)) return null;     // it's here, but the engine couldn't use it
    latest = info.id;
    download(info);
    return job?.id === info.id ? job.done : 0;
  } catch { return null; }
}

// What the next dictation would use, for Settings.
async function lookTiny(now) {
  const info = wanted(now) ? tinyOf(now.lang) : null;
  if (!info) return { next: "chrome" };
  if (job?.id === info.id) return { next: "chrome", done: job.done };
  if (!await hasSaved(info)) return job?.id === info.id ? { next: "chrome", done: job.done } : { next: "chrome", missing: true };
  return chromeOnce && !noChrome(now.lang) ? { next: "chrome" } : { next: "computer", slow: now.slow === "steady" };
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
