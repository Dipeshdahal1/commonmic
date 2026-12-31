// Listens with TinyASR. Speaks the same port messages as listen() in microphone.js.
let worker = null;
let opened = "";         // the pack in memory
let opening = null;      // { id, over }
let idleTimer = null;
let owner = null;        // the dictation using the engine
let asked = 0;
const waiting = new Map();

const RATE = 16000;
const PIECE = 4000;            // a quarter of a second
const LATE = RATE * 2;         // more than about 2 seconds behind
const CAUGHT = RATE / 2;       // this close counts as caught up
const BURST = 20;              // steady works in bursts, on up to about this many seconds at once
const CLEAR = RATE * 0.3;      // less clear sound than this is a click or a knock
const START_MS = 20000;
const EVERY = 2500;            // steady guesses the words so far about this often
const HEAVY = 800;             // a guess slower than this waits 4 times its length
const TOO_HEAVY = 2000;        // a guess slower than this is the last one

const here = (name) => chrome.runtime.getURL(`listening/${name}`);
const fileOf = async (name) => {
  const response = await fetch(here(name));
  if (!response.ok) throw new Error(name);
  return await response.arrayBuffer();
};

function failAll(why, who) {
  for (const [n, wait] of waiting) {
    if (who && wait.who !== who) continue;
    waiting.delete(n);
    wait.reject(new Error(why));
  }
}

function stopWorker() {
  try { worker?.terminate(); } catch { /* already gone */ }
  worker = null;
  opened = "";
  opening = null;
  failAll("closed");
}

function closeEngine() {
  clearTimeout(idleTimer);
  idleTimer = null;
  stopWorker();
}

function keepEngine() {
  clearTimeout(idleTimer);
  idleTimer = owner ? null : setTimeout(closeEngine, 5 * 60 * 1000);
}

function ask(data, transfer = [], who = null) {
  return new Promise((resolve, reject) => {
    if (!worker) return reject(new Error("closed"));
    const n = ++asked;
    waiting.set(n, { resolve, reject, who });
    try { worker.postMessage({ ...data, n }, transfer); } catch (error) { waiting.delete(n); reject(error); }
  });
}

function makeWorker() {
  const made = new Worker(here("engine.js"));
  made.onmessage = ({ data }) => {
    const wait = waiting.get(data?.n);
    if (!wait || worker !== made) return;      // an old answer
    waiting.delete(data.n);
    if (data.type === "broken") wait.reject(new Error(data.error || "broken"));
    else wait.resolve(data);
  };
  made.onerror = made.onmessageerror = () => { if (worker === made) stopWorker(); };
  return made;
}

async function pickWasm() {
  try {
    const fast = await fileOf("tinyasr-relaxed.wasm");
    if (WebAssembly.validate(fast)) return fast;
  } catch { /* use the plain one */ }
  return await fileOf("tinyasr.wasm");
}

// Only one pack in memory. English and Spanish share theirs.
function openEngine(info) {
  if (worker && opened === info.id) return Promise.resolve();
  if (opening?.id === info.id) return opening.over;
  stopWorker();
  const mine = opening = { id: info.id };
  mine.over = (async () => {
    try {
      const made = worker = makeWorker();
      const [wasm, vad, model] = await Promise.all([pickWasm(), fileOf("silero_vad.onnx.gz").then(unpack), saved(info)]);
      if (worker !== made) throw new Error("closed");
      if (!model) throw new Error("no model");
      const answer = await ask({ type: "open", engine: wasm, vad, model, lang: info.lang }, [wasm, vad, model]);
      if (worker !== made || answer?.type !== "opened") throw new Error("open");
      opened = info.id;
      opening = null;
      keepEngine();
    } catch (error) {
      if (opening === mine) stopWorker();
      throw error;
    }
  })();
  return mine.over;
}

// The pack a dictation is using, so files.js never removes it.
function tinyBusy() { return owner?.id ?? null; }

// Settings changed: let go of a pack nobody needs now.
function tinyNews(now) {
  if (owner) return;
  const id = wanted(now) ? tinyOf(now.lang)?.id : null;
  if ((opened || opening?.id) && (opened || opening.id) !== id) closeEngine();
}

const join = (parts, length) => {
  const all = new Float32Array(length);
  let at = 0;
  for (const part of parts) { all.set(part, at); at += part.length; }
  return all;
};

const loud = (part) => {
  let sum = 0;
  for (let i = 0; i < part.length; i++) sum += part[i] * part[i];
  return Math.sqrt(sum / part.length) > 0.012;
};

// "fallback" runs if it can't start, before any listening was announced.
function hearTiny(port, lang, way, fallback) {
  const info = tinyOf(lang);
  if (!info) throw new Error("language");
  const me = { id: info.id };
  let state = "starting";    // -> "on" -> "finishing" -> "off"
  let words = "";
  let stream = null;
  let audio = null;
  let worklet = null;
  let source = null;
  let mute = null;
  let kept = [];
  let keptLen = 0;
  let pending = [];
  let pendingLen = 0;
  let flying = 0;            // sound the engine is working on now
  let feeding = null;
  let begun = false;
  let clear = 0;             // how much clear sound there was
  let broken = false;
  let caught = false;
  let best = 0;
  let late = false;
  let spare = 0;             // seconds steady is ahead, lately
  let again = false;         // replaying after the change to steady
  let tooSlow = false;
  let timer = null;
  let engineReady = null;
  let peeking = null;        // a guess the engine is working on
  let nextPeek = 0;
  let noPeek = false;
  let owed = 0;              // sound that piled up during a guess. It never counts as behind.

  const send = (message) => { try { port.postMessage(message); } catch { /* the tab is gone */ } };
  const alive = () => { if (state === "off" || owner !== me) throw new Error("over"); };
  const tell = async (data, transfer) => {
    alive();
    const answer = await ask(data, transfer, me);
    alive();
    return answer;
  };
  const give = (type, samples, more) => tell({ type, samples, ...more }, [samples.buffer]);

  function stopMic() {
    try { if (worklet) worklet.port.onmessage = null; } catch { /* already stopped */ }
    for (const node of [worklet, source, mute]) try { node?.disconnect(); } catch { /* already stopped */ }
    try { stream?.getTracks().forEach((track) => { track.onended = null; track.stop(); }); } catch { /* already stopped */ }
    try { audio?.close()?.catch(() => {}); } catch { /* already stopped */ }
    stream = audio = worklet = source = mute = null;
  }

  function end(message) {
    if (state === "off") return;
    state = "off";
    clearTimeout(timer);
    stopMic();
    kept = [];
    keptLen = 0;
    pending = [];
    pendingLen = 0;
    const busy = [...waiting.values()].some((wait) => wait.who === me && wait.long);
    failAll("over", me);
    if (owner === me) {
      owner = null;
      if (busy || broken) stopWorker();
      else if (begun && worker) ask({ type: "drop" }).catch(() => {});
      keepEngine();
    }
    if (message) send(message);
  }

  function giveUp() {
    if (state !== "starting") return;
    end();
    fallback();
  }

  function take(count) {
    const all = join(pending, pendingLen);
    const chunk = all.slice(0, count);
    const rest = all.slice(count);
    pending = rest.length ? [rest] : [];
    pendingLen = rest.length;
    return chunk;
  }

  function show(text) {
    if (text == null) return;
    if (again) {                       // keep the old words up until the replay passes them
      if (text.length < words.length) return;
      again = false;
    }
    if (text === words) return;
    words = text;
    if (state === "on") send({ type: "words", text: words });
  }

  async function begin() {
    begun = false;
    await tell({ type: "begin", way, lang: info.lang });
    begun = true;
    caught = false;
    late = false;
    spare = 0;
    flying = 0;
    best = pendingLen;
    nextPeek = 0;
    owed = 0;
    watch();
  }

  function giveUpOnSpeed() {
    if (tooSlow) return;
    tooSlow = true;                    // this dictation carries on, later ones use Chrome
    remember("chrome");
  }

  // Is the engine falling behind? Counted once it has caught up, so a slow opening never counts.
  // If it never catches up, only sound piling up beyond what was waiting at the start counts.
  function watch() {
    if (!begun || peeking) return;
    owed = Math.min(owed, pendingLen + flying);
    const behind = pendingLen + flying - owed;
    if (!caught && behind <= CAUGHT) caught = true;
    if (!caught && !flying) best = Math.min(best, behind);
    if (state !== "on" || behind <= (caught ? 0 : best) + LATE) return;
    if (way === "live") { late = true; return; }
    // One burst of steady can take a while even on a fast computer. It only counts if steady isn't keeping up overall.
    if (behind > (caught ? 0 : best) + RATE * BURST * 2 || (!flying && spare < 0)) giveUpOnSpeed();
  }

  async function goSteady() {
    way = "steady";
    remember("steady");
    again = true;
    pending = [...kept];
    pendingLen = keptLen;
    await begin();
  }

  async function step(count) {
    const chunk = take(count);
    const size = flying = chunk.length;
    const from = performance.now();
    const answer = await give("audio", chunk);
    flying = 0;
    spare = Math.min(BURST, spare + size / RATE - (performance.now() - from) / 1000);
    show(answer.text);
  }

  // Guesses the words steady hasn't given yet, only while the engine is idle.
  function peek() {
    if (way !== "steady" || noPeek || peeking || feeding || state !== "on" || broken || !begun || !caught) return;
    if (pendingLen >= PIECE || waiting.size) return;
    const from = performance.now();
    if (!nextPeek) nextPeek = from + EVERY;
    if (from < nextPeek) return;
    peeking = (async () => {
      try {
        const answer = await tell({ type: "peek" });
        const now = performance.now(), took = now - from;
        nextPeek = from + EVERY;
        if (took > HEAVY) nextPeek = Math.max(nextPeek, now + took * 4);
        if (took > TOO_HEAVY || answer.failed) noPeek = true;
        if (state === "on") show(answer.text);
      } catch { noPeek = true; }       // a real break shows up with the next sound
      owed = pendingLen;
      peeking = null;
      feed();
    })();
  }

  function feed() {
    if (feeding || peeking || state !== "on" || broken || !begun) return;
    if (!nextPeek) nextPeek = performance.now() + EVERY;
    feeding = (async () => {
      try {
        await null;
        while (state === "on" && pendingLen >= PIECE) {
          if (late && way === "live") { await goSteady(); continue; }
          // Bigger bites while catching up.
          await step(caught ? PIECE : Math.min(pendingLen, RATE * (way === "live" ? 1 : 2)));
          watch();
        }
      } catch {
        if (state !== "off") { broken = true; begun = false; }
      } finally { flying = 0; }
    })().finally(() => { feeding = null; peek(); });
  }

  // The engine broke: start it again once and go over the kept sound.
  async function recover() {
    alive();
    stopWorker();
    await openEngine(info);
    alive();
    const answer = await long({ type: "whole", lang: info.lang });
    if (answer.text?.trim()) words = answer.text;
  }

  function long(data) {
    const samples = data.type === "whole" ? join(kept, keptLen) : null;
    const answer = samples ? give("whole", samples, data) : tell(data);
    const wait = waiting.get(asked);
    if (wait?.who === me) wait.long = true;
    return answer;
  }

  async function finish() {
    if (state === "starting" && !keptLen) return end({ type: "finished", text: "" });
    if (state !== "on" && state !== "starting") return;
    clearTimeout(timer);
    state = "finishing";
    stopMic();
    // Longer recordings get more time.
    timer = setTimeout(() => {
      broken = true;
      end({ type: "finished", text: words });
    }, 15000 + (keptLen / RATE) * 1000);
    try {
      await engineReady.catch(() => {});     // finished before the engine was ready
      if (feeding) await feeding;
      if (peeking) await peeking;      // no new guess starts now. This keeps an old one's time out of "spare".
      alive();
      if (!broken) {
        try {
          if (way === "live" && (late || (caught && pendingLen > LATE))) await goSteady();
          while (pendingLen) await step(Math.min(pendingLen, RATE * (way === "live" ? 1 : 5)));
          const from = performance.now();
          const answer = await long({ type: "finish" });
          begun = false;
          // Steady often does all its work here, at the end.
          spare -= (performance.now() - from) / 1000;
          if (way === "steady" && spare < -LATE / RATE) giveUpOnSpeed();
          words = answer.text?.trim() ? answer.text : words;
        } catch {
          alive();
          broken = true;
        }
      }
      if (broken) {
        if (keptLen) await recover();
      } else if (!words.trim() && clear >= CLEAR) {
        try {
          words = (await long({ type: "whole", lang: info.lang })).text || "";
        } catch {
          alive();
          broken = true;
          await recover();
        }
      }
      end({ type: "finished", text: words });
    } catch {
      if (state === "off") return;
      nextChrome();
      end({ type: "problem", error: "tiny", text: words });
    }
  }

  function ready() {
    if (state !== "starting" || !begun || !keptLen) return;
    clearTimeout(timer);
    state = "on";
    send({ type: "listening" });
    feed();
  }

  function hearPart({ data: part }) {
    if (state !== "on" && state !== "starting") return;
    if (!ArrayBuffer.isView(part) || !part.length) return;
    kept.push(part);
    keptLen += part.length;
    pending.push(part);
    pendingLen += part.length;
    if (loud(part)) clear += part.length;
    if (state === "starting") return ready();
    watch();
    feed();
  }

  async function openMic() {
    const got = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
    if (state !== "starting") return got.getTracks().forEach((track) => track.stop());
    stream = got;
    audio = new AudioContext();
    await audio.audioWorklet.addModule(here("worklet.js"));
    if (state !== "starting") return;
    if (audio.state === "suspended") await audio.resume();
    if (state !== "starting") return;
    source = audio.createMediaStreamSource(stream);
    worklet = new AudioWorkletNode(audio, "to16k");
    mute = audio.createGain();
    mute.gain.value = 0;
    worklet.port.onmessage = hearPart;
    worklet.onprocessorerror = () => (state === "starting" ? giveUp() : finish());
    source.connect(worklet);
    worklet.connect(mute);
    mute.connect(audio.destination);
    for (const track of stream.getTracks()) {
      if (track.readyState === "ended") throw new Error("unplugged");
      track.onended = () => (state === "starting" ? giveUp() : finish());     // unplugged: keep what was said
    }
  }

  async function start() {
    owner = me;
    keepEngine();
    timer = setTimeout(() => { if (!begun) broken = true; giveUp(); }, START_MS);
    try {
      engineReady = openEngine(info).then(begin).catch((error) => { broken = true; throw error; });
      await Promise.all([openMic(), engineReady]);
      ready();
    } catch { giveUp(); }
  }

  port.onMessage.addListener((message) => {
    if (message.type === "finish") finish();
    if (message.type === "cancel") end();
  });
  port.onDisconnect.addListener(() => end());
  start();

  return {
    stopFor: (reason) => end({ type: "problem", error: "taken-over", detail: reason, text: words }),
  };
}
