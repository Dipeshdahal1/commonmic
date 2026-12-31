// The hidden page that listens. The tab you're typing in connects to it, and it sends back words.
// If that tab closes, the connection drops and the microphone stops.
let current = null;

chrome.runtime.onConnect.addListener((port) => {
  if (port.name === "level") return sendLevels(port);
  if (port.name !== "speech") return;
  current?.stopFor("Started in another tab");
  current = choose(port);
});

// Pick TinyASR or Chrome at "begin". Once listening has started, it never switches.
function choose(port) {
  let inner = null;
  let began = false;
  let over = false;
  const send = (message) => { try { port.postMessage(message); } catch { /* the tab is gone */ } };
  // Chrome can't help: get the pack ready for next time.
  const wait = async (lang) => {
    inner = null;
    const done = await getReady(lang);
    if (over) return;
    over = true;
    send(done === null ? { type: "problem", error: "language-not-supported", text: "" } : { type: "problem", error: "getting-ready", done, text: "" });
  };
  const useChrome = (lang) => {
    if (over) return;
    if (noChrome(lang)) return wait(lang);
    inner = listen(port, { lang, unknown: tinyOf(lang) && (() => wait(lang)) });
  };

  async function pick(lang) {
    let way = null;
    let timer;
    try {
      way = await Promise.race([useTiny(lang), new Promise((resolve) => { timer = setTimeout(resolve, 3000, null); })]);
    } catch { way = null; }
    clearTimeout(timer);
    if (over) return;
    if (!way) return useChrome(lang);
    try { inner = hearTiny(port, lang, way, () => useChrome(lang)); } catch { useChrome(lang); }
  }

  port.onMessage.addListener((message) => {
    if (inner || over) return;
    if (message.type === "begin" && !began) { began = true; pick(message.lang); }
    if (message.type === "finish") { over = true; send({ type: "finished", text: "" }); }
    if (message.type === "cancel") over = true;
  });
  port.onDisconnect.addListener(() => { over = true; });
  return {
    stopFor: (reason) => {
      if (inner) return inner.stopFor(reason);
      if (!over) send({ type: "problem", error: "taken-over", detail: reason, text: "" });
      over = true;
    },
  };
}

function listen(port, start) {
  const Recognition = globalThis.SpeechRecognition || globalThis.webkitSpeechRecognition;
  const recognition = new Recognition();
  let finished = [];      // sentences the engine is sure about
  let pending = "";       // words it may still change
  let state = "on";       // "on" -> "finishing" -> "off"
  let failures = 0;

  const send = (message) => { try { port.postMessage(message); } catch { /* the tab is gone */ } };
  const allWords = () => [...finished, pending].map((s) => s.trim()).filter(Boolean).join(" ");

  function end(message) {
    if (state === "off") return;
    state = "off";
    clearTimeout(finishTimer);
    recognition.abort();
    if (message) send(message);
  }

  recognition.continuous = true;
  recognition.interimResults = true;
  recognition.onstart = () => send({ type: "listening" });
  recognition.onresult = (event) => {
    failures = 0;
    pending = "";
    for (let i = event.resultIndex; i < event.results.length; i++) {
      const words = event.results[i][0].transcript;
      if (event.results[i].isFinal) finished.push(words);
      else pending += words;
    }
    send({ type: "words", text: allWords() });
  };
  recognition.onerror = (event) => {
    if (event.error === "no-speech" || event.error === "aborted") return;
    if (event.error === "network" && ++failures < 3) return;    // onend tries again
    if (event.error === "language-not-supported" && start?.unknown && !allWords()) { end(); return start.unknown(); }
    // Whatever was heard so far is still worth keeping.
    end({ type: "problem", error: event.error, text: allWords() });
  };
  recognition.onend = () => {
    if (state === "off") return;
    // Chrome stops listening by itself after a pause. Keep what was heard and carry on.
    if (pending) { finished.push(pending); pending = ""; }
    if (state === "finishing") return end({ type: "finished", text: allWords() });
    setTimeout(() => { if (state === "on") recognition.start(); else if (state === "finishing") end({ type: "finished", text: allWords() }); }, 150);
  };

  let finishTimer;
  port.onMessage.addListener((message) => {
    if (message.type === "finish" && state === "on") {
      state = "finishing";
      recognition.stop();       // the last words arrive, then onend
      finishTimer = setTimeout(() => end({ type: "finished", text: allWords() }), 3000);
    }
    if (message.type === "cancel") end();
  });
  port.onDisconnect.addListener(() => end());

  const begin = (lang) => { recognition.lang = lang || navigator.language || "en-US"; if (state === "on") recognition.start(); };
  port.onMessage.addListener((message) => { if (message.type === "begin") begin(message.lang); });
  if (start) begin(start.lang);

  return { stopFor: (reason) => end({ type: "problem", error: "taken-over", detail: reason, text: allWords() }) };
}

// How loud you are right now, 0 to 1, for the bars in the popup. Runs only while the popup is open and
// listening. Nothing is saved, and if it fails the bars just stay still: dictation doesn't depend on it.
async function sendLevels(port) {
  let stream = null;
  let audio = null;
  let timer = null;
  let open = true;
  const stop = () => {
    open = false;
    clearInterval(timer);
    stream?.getTracks().forEach((track) => track.stop());
    audio?.close();
    stream = audio = null;
  };
  port.onDisconnect.addListener(stop);
  try {
    stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
    if (!open) return stop();
    audio = new AudioContext();
    const meter = audio.createAnalyser();
    meter.fftSize = 1024;
    audio.createMediaStreamSource(stream).connect(meter);
    const samples = new Float32Array(meter.fftSize);
    let level = 0;
    timer = setInterval(() => {
      meter.getFloatTimeDomainData(samples);
      const loudness = Math.sqrt(samples.reduce((sum, x) => sum + x * x, 0) / samples.length);
      const now = Math.min(1, Math.max(0, (20 * Math.log10(loudness + 1e-6) + 55) / 40));   // -55 dB is quiet, -15 dB is loud
      level = level * 0.5 + now * 0.5;                                                       // smooth, so it never flickers
      port.postMessage(level);
    }, 100);
  } catch { stop(); }
}
