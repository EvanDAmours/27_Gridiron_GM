// Chiptune sound effects, synthesized with Web Audio (no files): square and triangle blips and a
// little noise, the way an 8-bit football game sounds. Muted state is remembered per browser.
import { StadiumCrowd } from "./stadiumCrowd.js";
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
export function toggleMute() { muted = !muted; try { localStorage.setItem("arcade_muted", muted ? "1" : "0"); } catch { /* ignore */ } crowd.mute(muted); return muted; }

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

// a band of noise that sweeps (a voice's "hut")
function sweep(dur, { vol = 0.1, at = 0, f0 = 500, f1 = 700, q = 3 } = {}) {
  const a = ac(); if (!a || muted) return;
  const t = a.currentTime + at, n = Math.floor(a.sampleRate * dur), buf = a.createBuffer(1, n, a.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < n; i++) { const u = i / n; d[i] = (Math.random() * 2 - 1) * Math.min(1, u * 8) * (1 - u) ** 1.5; }
  const src = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
  src.buffer = buf; f.type = "bandpass"; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur); g.gain.value = vol;
  src.connect(f).connect(g).connect(a.destination); src.start(t);
}

// The crowd: recordings of a real-sounding stadium (stadiumCrowd.js, files in public/audio/crowd), a
// bed that loops under the game while it's on screen and reactions on top: a cheer at a big play, a
// roar at a touchdown, a groan when the road team hurts the home crowd. It shares the sound effects'
// audio (and their mute). The files load on the first touch that unlocks the sound.
let stadium = null, last = { k: "", at: 0 }, endTimer = 0, starting = false;
function crowdEngine() {
  const a = ac(); if (!a) return null;
  if (!stadium) {
    stadium = new StadiumCrowd({ context: a, baseUrl: `${import.meta.env?.BASE_URL || "/"}audio/crowd/`, volume: 0.62, muted, gameState: { phase: "quiet", attendance: 1, homeBias: 0.88, excitement: 0.3 } });
  }
  return stadium;
}
export const crowd = {
  // the game, every frame: { on (a game on screen), paused, excitement 0..1, clutch 0..1, homeBias,
  // possession ("home"/"away"), live (the ball in play) } (passed on only when it changes)
  set(st) {
    const a = ac(); if (!a) return;
    const c = stadium || (a.state === "running" && st.on ? crowdEngine() : null); if (!c) return; // (it starts once a touch has unlocked the audio)
    if (c.muted !== muted) c.setMuted(muted);
    if (st.paused) { if (c.active && !c.paused) c.pause(); return; }
    if (st.on && (!c.active || c.paused) && !starting) { starting = true; c.start().catch(() => { /* files didn't load: the game plays on without a crowd */ }).finally(() => { starting = false; last = { k: "", at: 0 }; }); }
    const e = Math.round((st.excitement || 0) * 20) / 20, k = [st.on ? 1 : 0, e, Math.round((st.clutch || 0) * 10), st.homeBias, st.possession, st.live ? 1 : 0].join();
    if (k === last.k) return; last = { k, at: Date.now() };
    c.setGameState({ phase: !st.on ? "quiet" : st.live ? "live" : "preSnap", excitement: e, clutch: st.clutch || 0, homeBias: st.homeBias ?? 0.88, possession: st.possession || "home" });
  },
  // a reaction: event (firstDown, bigCatch, touchdown, sack, interception...), team ("home"/"away": the
  // side that made the play), playId (one reaction per play: a stronger one replaces a weaker)
  play(event, opts = {}) { if (muted || !stadium) return false; return stadium.play(event, opts); },
  stop() { clearTimeout(endTimer); if (stadium) { stadium.stop(); last = { k: "", at: 0 }; } },
  // the game is leaving the screen: the bed fades now, a reaction already going plays out, then it stops
  end() { if (!stadium) return; stadium.setGameState({ phase: "quiet" }); last = { k: "", at: 0 }; clearTimeout(endTimer); endTimer = setTimeout(() => { if (last.k === "") stadium?.stop(); }, 26000); },
  mute(m) { stadium?.setMuted(m); },
};

export const sfx = {
  snap: () => { noise(0.06, { vol: 0.15, lp: 600 }); tone(110, 0.08, { type: "triangle", vol: 0.12 }); },
  // the quarterback's call before the ball comes up: "set... hut"
  hut: () => { sweep(0.12, { vol: 0.5, f0: 700, f1: 520, q: 4 }); tone(170, 0.09, { type: "triangle", vol: 0.05, slide: -40 }); },
  // a collision: the pads, and a low thump under it that grows with the speed of the hit
  hit: (p = 1) => { noise(0.1 + p * 0.06, { vol: 0.16 + p * 0.1, lp: 700 + p * 300 }); tone(60, 0.14 + p * 0.06, { type: "triangle", vol: 0.1 + p * 0.06, slide: -25 }); },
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
