// Procedural WebAudio blips — no audio files, everything synthesized.
let ctx = null;
let muted = false;

function ensureContext() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === "suspended") ctx.resume();
  return ctx;
}

function tone(freq, dur, type = "sine", gain = 0.08, slideTo = null, delay = 0) {
  if (muted) return;
  const ac = ensureContext();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  amp.gain.setValueAtTime(gain, t0);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

function noiseBurst(dur = 0.12, gain = 0.06, delay = 0) {
  if (muted) return;
  const ac = ensureContext();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const buffer = ac.createBuffer(1, ac.sampleRate * dur, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
  const src = ac.createBufferSource();
  src.buffer = buffer;
  const filter = ac.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.value = 900;
  const amp = ac.createGain();
  amp.gain.value = gain;
  src.connect(filter).connect(amp).connect(ac.destination);
  src.start(t0);
}

export const sfx = {
  toggleMute() { muted = !muted; return muted; },
  get muted() { return muted; },
  draw() { tone(520, 0.07, "triangle", 0.03, 760); },
  playCard() { tone(340, 0.1, "triangle", 0.06, 620); noiseBurst(0.06, 0.03); },
  hit() { noiseBurst(0.14, 0.1); tone(140, 0.16, "square", 0.05, 70); },
  bigHit() { noiseBurst(0.25, 0.14); tone(90, 0.3, "square", 0.08, 45); },
  block() { tone(220, 0.12, "sine", 0.07, 180); tone(440, 0.1, "sine", 0.04, 380, 0.03); },
  hurt() { tone(200, 0.2, "sawtooth", 0.06, 90); },
  heal() { tone(523, 0.16, "sine", 0.05); tone(784, 0.22, "sine", 0.05, null, 0.1); },
  gold() { tone(988, 0.09, "square", 0.035); tone(1319, 0.14, "square", 0.035, null, 0.07); },
  power() { tone(196, 0.3, "triangle", 0.07, 392); tone(294, 0.3, "triangle", 0.05, 588, 0.08); },
  death() { tone(320, 0.4, "sawtooth", 0.06, 60); noiseBurst(0.3, 0.08, 0.05); },
  victory() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.28, "triangle", 0.07, null, i * 0.13)); },
  defeat() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.34, "triangle", 0.07, null, i * 0.16)); },
  click() { tone(660, 0.05, "triangle", 0.03); },
  endTurn() { tone(440, 0.1, "triangle", 0.05, 330); },
};
