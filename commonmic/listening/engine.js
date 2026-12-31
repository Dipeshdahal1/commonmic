// Runs TinyASR (Telegram's speech engine) in a worker, so the page never freezes. Nothing here uses the internet.
// Send: open {engine, vad, model, lang}, begin {way, lang}, audio {samples}, peek, finish, whole {samples, lang}, drop, close.
// way "live" shows words as they're said. way "steady" is faster and shows them a piece at a time.
// "peek" guesses the words steady hasn't given yet. It never touches the real file.
// lang is optional after open: give another one of the same pack to change language.
// It answers every message: opened, begun, words {text}, finished {text}, dropped, closed, broken {error}.
// "n" on a message comes back on its answer.
let engine = null;
let models = 0;
let session = 0;      // live
let file = 0;         // steady
let language = null;
let sure = [];        // words that won't change any more
let maybe = [];       // words it may still change

const RATE = 16000;
const MOST = RATE * 12;     // never peek at more sound than this
const LEAST = RATE;         // less than this isn't worth a peek
let sound = [];             // steady: the latest sound, kept for peeks
let soundLen = 0;
let total = 0;              // all the sound steady was given
let cut = 0;                // how far the real words reach, in samples. null: no safe cut
let lastEnd = 0;            // the latest good end of any real word
let peeked = -1;            // "total" at the last peek
let shown = "";             // what steady last answered

const bytes = () => new Uint8Array(engine.memory.buffer);
function read(at) {
  if (!at) return "";
  const all = bytes();
  let end = at;
  while (all[end]) end++;
  return new TextDecoder().decode(all.slice(at, end));
}
// Puts something in the engine's memory while "use" runs, then frees it.
function lend(data, use) {
  const at = engine.tinyasr_alloc(data.byteLength);
  bytes().set(new Uint8Array(data.buffer, data.byteOffset, data.byteLength), at);
  try { return use(at, data.byteLength); } finally { engine.tinyasr_dealloc(at, data.byteLength); }
}
// Calls that explain what went wrong write it in "why".
const orWhy = (call) => lend(new Uint8Array(512), (why, size) => {
  const made = call(why, size);
  if (!made) throw new Error(read(why) || "the engine gave no reason");
  return made;
});
const textOf = (words) => words.reduce((text, word) => text + (text && !word.join ? " " : "") + word.text, "").trim();
const speak = (lang) => { if (lang) language = new TextEncoder().encode(`${lang}\0`); };

function follow(json) {
  for (const event of JSON.parse(json || "[]")) {
    if (event.type === "commit") { sure.push(...event.words); maybe = []; }
    if (event.type === "replace") sure = event.words;
    if (event.type === "partial") maybe = [...event.open, ...event.tail];
  }
}
const newFile = () => orWhy((why, size) => lend(language, (l) => engine.tinyasr_file_new(models, l, 4, why, size)));
const drain = (from, words) => { for (let next; (next = engine.tinyasr_file_next(from));) words.push(...JSON.parse(read(next))); };
// Words in a text. Each Chinese letter counts as one.
const countOf = (text) => (text.match(/\p{Script=Han}|[^\s\p{Script=Han}]+/gu) || []).length;
const after = (words, at) => words.filter((word) => ((word.start + word.end) / 2) * RATE > at);

function keep(samples) {
  sound.push(samples);
  soundLen += samples.length;
  total += samples.length;
  while (soundLen - sound[0].length >= MOST) soundLen -= sound.shift().length;
}
function latest(count) {
  const all = new Float32Array(soundLen);
  let at = 0;
  for (const part of sound) { all.set(part, at); at += part.length; }
  return all.subarray(soundLen - count);
}
const endOf = (word) => {
  const at = typeof word?.end === "number" ? Math.round(word.end * RATE) : NaN;
  return at > 0 && at <= total ? at : 0;
};
// The end of a piece says how far the real file has come.
function drainSteady() {
  for (let next; (next = engine.tinyasr_file_next(file));) {
    const piece = JSON.parse(read(next));
    sure.push(...piece);
    const end = endOf(piece.at(-1));
    cut = end && end >= lastEnd ? end : null;
    for (const word of piece) lastEnd = Math.max(lastEnd, endOf(word));
    maybe = after(maybe, lastEnd);     // guessed words past this piece stay up
  }
}
// Where a peek starts: at the cut, or else 12 seconds back but never before the last word.
function peekFrom() {
  const back = Math.max(0, total - MOST);
  if (cut !== null && cut >= back) return cut;
  return Math.max(back, lastEnd);
}
// Once a guess has shown, the words never get fewer for a moment.
function steadyText() {
  const text = textOf([...sure, ...maybe]);
  if (peeked >= 0 && countOf(text) < countOf(shown)) return shown;
  return (shown = text);
}
function drop() {
  if (session) engine.tinyasr_session_free(session);
  if (file) engine.tinyasr_file_free(file);
  session = file = 0;
  sure = [];
  maybe = [];
  sound = [];
  soundLen = total = cut = lastEnd = 0;
  peeked = -1;
  shown = "";
}
function unload() {
  drop();
  if (models) engine.tinyasr_free(models);
  models = 0;
}

const DO = {
  async open({ engine: wasm, vad, model, lang }) {
    if (engine) unload();
    ({ instance: { exports: engine } } = await WebAssembly.instantiate(wasm, { env: { now: () => performance.now() / 1000 } }));
    models = orWhy((why, size) => lend(new Uint8Array(model), (a, aSize) => lend(new Uint8Array(vad), (v, vSize) => engine.tinyasr_load(a, aSize, v, vSize, why, size))));
    speak(lang);
    return { type: "opened" };
  },
  begin({ way = "live", lang }) {
    drop();
    speak(lang);
    if (!models || !language) throw new Error("not open");
    if (way === "steady") file = newFile();
    else if (way === "live") session = orWhy((why, size) => lend(language, (l) => engine.tinyasr_session_new(models, l, engine.tinyasr_clock(), 1, 0, why, size)));
    else throw new Error(`no way called ${way}`);
    return { type: "begun", way };
  },
  audio({ samples }) {
    if (!session && !file) throw new Error("not begun");
    if (samples.length) {
      if (session) follow(lend(samples, (at) => read(engine.tinyasr_session_push(session, at, samples.length))));
      else { keep(samples); lend(samples, (at) => engine.tinyasr_file_push(file, at, samples.length)); drainSteady(); }
    }
    return { type: "words", text: file ? steadyText() : textOf([...sure, ...maybe]) };
  },
  // A throwaway file over the sound the real one hasn't answered for. "took" is in milliseconds.
  peek() {
    if (!file) return { type: "words", text: null, took: 0 };
    const from = peekFrom(), count = total - from;
    if (count < LEAST || total === peeked) return { type: "words", text: steadyText(), took: 0 };
    const began = performance.now();
    const part = latest(count);
    let guess = 0;
    try {
      guess = newFile();
      const words = [];
      for (let i = 0; i < part.length; i += 80000) {
        const some = part.subarray(i, i + 80000);
        lend(some, (at) => engine.tinyasr_file_push(guess, at, some.length));
        drain(guess, words);
      }
      engine.tinyasr_file_finish(guess);
      drain(guess, words);
      const shift = from / RATE;
      // Guessed words from before a 12 second window stay.
      const old = from > lastEnd ? maybe.filter((word) => ((word.start + word.end) / 2) * RATE <= from) : [];
      const fresh = words.map((word) => ({ ...word, start: word.start + shift, end: word.end + shift }));
      if (old.length && fresh.length && /\p{Script=Han}$/u.test(old.at(-1).text) && /^\p{Script=Han}/u.test(fresh[0].text)) fresh[0].join = true;
      maybe = [...old, ...fresh];
      peeked = total;
    } catch {
      return { type: "words", text: null, took: performance.now() - began, failed: true };
    } finally { if (guess) engine.tinyasr_file_free(guess); }
    return { type: "words", text: steadyText(), took: performance.now() - began };
  },
  finish() {
    if (session) follow(read(engine.tinyasr_session_finish(session)));
    if (file) { maybe = []; engine.tinyasr_file_finish(file); drain(file, sure); }
    const text = textOf(sure.length ? sure : maybe);
    drop();
    return { type: "finished", text };
  },
  // Listens to a whole recording again, more carefully. Used when the first try gave nothing or went wrong.
  whole({ samples, lang }) {
    drop();
    speak(lang);
    if (!models || !language) throw new Error("not open");
    const all = newFile();
    const words = [];
    try {
      for (let i = 0; i < samples.length; i += 80000) {
        const part = samples.subarray(i, i + 80000);
        lend(part, (at) => engine.tinyasr_file_push(all, at, part.length));
        drain(all, words);
      }
      engine.tinyasr_file_finish(all);
      drain(all, words);
    } finally { engine.tinyasr_file_free(all); }
    return { type: "finished", text: textOf(words) };
  },
  drop() { drop(); return { type: "dropped" }; },
  close() { if (engine) unload(); setTimeout(() => self.close()); return { type: "closed" }; },
};

let line = Promise.resolve();      // one at a time, in order
self.onmessage = ({ data }) => {
  line = line.then(() => {
    if (!Object.hasOwn(DO, data?.type)) throw new Error(`unknown message ${data?.type}`);
    return DO[data.type](data);
  }).then((answer) => postMessage({ ...answer, n: data.n }), (error) => postMessage({ type: "broken", error: String(error), n: data?.n }));
};
