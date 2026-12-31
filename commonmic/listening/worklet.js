// Turns microphone sound into mono 16,000 samples a second, with a low-pass filter first.
const OUT = 16000;
const BATCH = 480;     // 30 ms in each message

function lowPass(rate, cutoff, taps) {
  const f = cutoff / rate;
  const mid = (taps - 1) / 2;
  const h = new Float32Array(taps);
  let sum = 0;
  for (let i = 0; i < taps; i++) {
    const x = i - mid;
    const sinc = x === 0 ? 2 * f : Math.sin(2 * Math.PI * f * x) / (Math.PI * x);
    const win = 0.54 - 0.46 * Math.cos((2 * Math.PI * i) / (taps - 1));
    h[i] = sinc * win;
    sum += h[i];
  }
  for (let i = 0; i < taps; i++) h[i] /= sum;
  return h;
}

class To16k extends AudioWorkletProcessor {
  constructor() {
    super();
    this.step = sampleRate / OUT;
    this.taps = sampleRate > OUT ? 63 : 1;
    this.kernel = this.taps > 1 ? lowPass(sampleRate, Math.min(7200, sampleRate * 0.45), this.taps) : null;
    this.hist = new Float32Array(this.taps);
    this.histAt = 0;
    this.filtered = [];
    this.pos = 0;
    this.batch = new Float32Array(BATCH);
    this.filled = 0;
  }

  mix(input) {
    const frames = input[0].length;
    const mono = new Float32Array(frames);
    for (let i = 0; i < frames; i++) {
      let sum = 0;
      for (let c = 0; c < input.length; c++) sum += input[c][i] || 0;
      mono[i] = sum / input.length;
    }
    return mono;
  }

  filter(mono) {
    if (!this.kernel) return mono;
    const out = new Float32Array(mono.length);
    const taps = this.taps;
    for (let i = 0; i < mono.length; i++) {
      this.hist[this.histAt] = mono[i];
      this.histAt = (this.histAt + 1) % taps;
      let sum = 0;
      let at = this.histAt;
      for (let k = 0; k < taps; k++) {
        sum += this.kernel[k] * this.hist[at];
        at = (at + 1) % taps;
      }
      out[i] = sum;
    }
    return out;
  }

  take(filtered) {
    for (let i = 0; i < filtered.length; i++) this.filtered.push(filtered[i]);
    const out = [];
    while (this.pos + 1 < this.filtered.length) {
      const i = Math.floor(this.pos);
      const t = this.pos - i;
      out.push(this.filtered[i] * (1 - t) + this.filtered[i + 1] * t);
      this.pos += this.step;
    }
    const drop = Math.min(Math.floor(this.pos), this.filtered.length);
    if (drop > 0) {
      this.filtered.splice(0, drop);
      this.pos -= drop;
    }
    return out.length ? Float32Array.from(out) : null;
  }

  process(inputs) {
    const input = inputs[0];
    if (!input?.[0]?.length) return true;
    const ready = this.take(this.filter(this.mix(input)));
    for (let i = 0; ready && i < ready.length; i++) {
      this.batch[this.filled++] = ready[i];
      if (this.filled < BATCH) continue;
      this.port.postMessage(this.batch, [this.batch.buffer]);
      this.batch = new Float32Array(BATCH);
      this.filled = 0;
    }
    return true;
  }
}

registerProcessor("to16k", To16k);
