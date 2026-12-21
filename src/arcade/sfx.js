// Chiptune sound effects, synthesized with Web Audio (no files): square and triangle blips and a
// little noise, the way an 8-bit football game sounds. Muted state is remembered per browser.
let ctx = null, muted = false;
try { muted = localStorage.getItem("arcade_muted") === "1"; } catch { /* storage unavailable */ }

function ac() {
  if (ctx) return ctx;
  const AC = globalThis.AudioContext || globalThis.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC(); return ctx;
}
// browsers only start audio after a touch: call this from the first pointer event
export function unlock() { const a = ac(); if (a && a.state === "suspended") a.resume(); }
export const isMuted = () => muted;
export function toggleMute() { muted = !muted; try { localStorage.setItem("arcade_muted", muted ? "1" : "0"); } catch { /* ignore */ } return muted; }

function tone(freq, dur, { type = "square", vol = 0.08, at = 0, slide = 0 } = {}) {
  const a = ac(); if (!a || muted) return;
  const t = a.currentTime + at, o = a.createOscillator(), g = a.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(a.destination); o.start(t); o.stop(t + dur + 0.02);
}
function noise(dur, { vol = 0.12, at = 0, lp = 1200 } = {}) {
  const a = ac(); if (!a || muted) return;
  const t = a.currentTime + at, n = Math.floor(a.sampleRate * dur), buf = a.createBuffer(1, n, a.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
  const src = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
  src.buffer = buf; f.type = "lowpass"; f.frequency.value = lp; g.gain.value = vol;
  src.connect(f).connect(g).connect(a.destination); src.start(t);
}

// a band of noise that sweeps (a crowd's "ooh", a groan, a voice's "hut")
function sweep(dur, { vol = 0.1, at = 0, f0 = 500, f1 = 700, q = 3 } = {}) {
  const a = ac(); if (!a || muted) return;
  const t = a.currentTime + at, n = Math.floor(a.sampleRate * dur), buf = a.createBuffer(1, n, a.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < n; i++) { const u = i / n; d[i] = (Math.random() * 2 - 1) * Math.min(1, u * 8) * (1 - u) ** 1.5; }
  const src = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
  src.buffer = buf; f.type = "bandpass"; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur); g.gain.value = vol;
  src.connect(f).connect(g).connect(a.destination); src.start(t);
}

// The crowd: a bed of noise shaped like a stadium (a low murmur, brighter and louder as the play
// builds), always running under the game while it's on screen. level 0..1 sets how loud it is.
let bed = null;
export const crowd = {
  level(v) {
    const a = ac(); if (!a) return;
    if (!bed) {
      if (a.state !== "running") return; // (it starts once a touch has unlocked the audio)
      const n = a.sampleRate * 3, buf = a.createBuffer(1, n, a.sampleRate), d = buf.getChannelData(0);
      let b = 0; for (let i = 0; i < n; i++) { b = (b + 0.06 * (Math.random() * 2 - 1)) / 1.06; d[i] = b * 3 * (0.75 + 0.25 * Math.sin((i / n) * Math.PI * 2 * 7)); } // (brown-ish noise, with a slow swell in it so it isn't a hiss)
      const src = a.createBufferSource(), f = a.createBiquadFilter(), f2 = a.createBiquadFilter(), g = a.createGain();
      src.buffer = buf; src.loop = true; f.type = "bandpass"; f.frequency.value = 520; f.Q.value = 0.7; f2.type = "lowpass"; f2.frequency.value = 1800; g.gain.value = 0;
      src.connect(f).connect(f2).connect(g).connect(a.destination); src.start();
      bed = { src, f, g };
    }
    const t = a.currentTime, on = muted ? 0 : Math.max(0, Math.min(1, v));
    bed.g.gain.setTargetAtTime(on ? 0.05 + on * 0.22 : 0, t, on > (bed.last || 0) ? 0.12 : 0.6);
    bed.f.frequency.setTargetAtTime(480 + on * 700, t, 0.3);
    bed.last = on;
  },
  stop() { if (!bed) return; try { bed.src.stop(); } catch { /* already stopped */ } bed = null; },
};

export const sfx = {
  snap: () => { noise(0.06, { vol: 0.15, lp: 600 }); tone(110, 0.08, { type: "triangle", vol: 0.12 }); },
  // the quarterback's call before the ball comes up: "set... hut"
  hut: () => { sweep(0.12, { vol: 0.5, f0: 700, f1: 520, q: 4 }); tone(170, 0.09, { type: "triangle", vol: 0.05, slide: -40 }); },
  // a collision: the pads, and a low thump under it that grows with the speed of the hit
  hit: (p = 1) => { noise(0.1 + p * 0.06, { vol: 0.16 + p * 0.1, lp: 700 + p * 300 }); tone(60, 0.14 + p * 0.06, { type: "triangle", vol: 0.1 + p * 0.06, slide: -25 }); },
  // the crowd reacting: "ooh" at a big hit, a groan at a turnover against you, a roar at a score
  ooh: () => { sweep(0.9, { vol: 1, f0: 380, f1: 720, q: 2.5 }); sweep(0.9, { vol: 0.7, f0: 760, f1: 1200, q: 3, at: 0.02 }); },
  groan: () => { sweep(1.1, { vol: 1, f0: 620, f1: 300, q: 2.5 }); },
  roar: () => { sweep(2.2, { vol: 0.8, f0: 500, f1: 1100, q: 0.9 }); sweep(2.0, { vol: 0.55, f0: 900, f1: 1800, q: 1.2, at: 0.1 }); },
  throw: () => tone(520, 0.18, { type: "triangle", vol: 0.07, slide: 500 }),
  kick: () => { noise(0.05, { vol: 0.2, lp: 900 }); tone(160, 0.12, { type: "square", vol: 0.07, slide: -60 }); },
  catch: () => { tone(880, 0.05, { vol: 0.06 }); tone(1320, 0.07, { vol: 0.06, at: 0.05 }); },
  incomplete: () => { tone(330, 0.1, { vol: 0.06 }); tone(220, 0.16, { vol: 0.06, at: 0.1 }); },
  tackle: () => { noise(0.14, { vol: 0.22, lp: 500 }); tone(70, 0.12, { type: "triangle", vol: 0.14 }); },
  juke: () => tone(660, 0.06, { type: "triangle", vol: 0.06, slide: 300 }),
  whistle: () => { tone(2100, 0.22, { vol: 0.035 }); tone(2180, 0.22, { vol: 0.03 }); },
  firstDown: () => { tone(660, 0.07, { vol: 0.06 }); tone(990, 0.1, { vol: 0.06, at: 0.08 }); },
  touchdown: () => [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, i === 5 ? 0.4 : 0.12, { vol: 0.07, at: i * 0.11 })),
  turnover: () => [392, 330, 262, 196].forEach((f, i) => tone(f, 0.14, { vol: 0.07, at: i * 0.12 })),
  select: () => tone(988, 0.04, { type: "square", vol: 0.04 }),
  good: () => [784, 988, 1175].forEach((f, i) => tone(f, 0.15, { vol: 0.07, at: i * 0.1 })),
};
