// Career Mode: the NFL Combine, five drills as quick mini-games, the player you designed doing the work. The forty (tap fast), the bench (tap in the zone), the vertical (hold, let go at the top), the
// three-cone (react to the arrow) and your position's drill (timing). What you do becomes his combine
// line (careerCombine.js), and the line grades him for the draft.
import React, { useEffect, useMemo, useRef, useState } from "react";
import { MOBILE as MOBILE_BUILD } from "./mobile.js";
// a phone, whichever build it's on (an iPhone on the regular site isn't the mobile build)
const MOBILE = MOBILE_BUILD || (typeof window !== "undefined" && window.innerWidth < 760);
import { PlayerSpriteRenderer as R, appearanceFrom } from "./careerAppearance.js";
import { fortyFor, benchSpec, vertFor, coneFor, POS_DRILL } from "./careerCombine.js";
import { pixText } from "./arcade/pixfont.js";

const SANS = '"Segoe UI", "Open Sans", system-ui, sans-serif';
const SERIF = 'Georgia, "Times New Roman", serif';
const W = 320, H = 168;
const PS = 3; // the screen is drawn at three device pixels per logical one, so the player you designed shows pixel for pixel
const KIT = { jerseyHex: "#8b93a1", numberHex: "#ffffff", stripeHex: "#ffffff", pantsHex: "#4b5262" }; // the combine's grey kit, his number on it

// ---- your player, as the creator draws him (the full 128 x 256 body), in combine grey. One picture, moved in
// pieces: below the hips (y 160, under his hands) each leg is its own slice, so a stride lifts one knee
// (that leg drawn shorter, the foot off the grass), a crouch sinks the body onto bent legs, and in the air
// both legs tuck. He's drawn in the box the old 48 x 88 sprite took: centred on it, feet on its bottom ----
const HIP = 160, LEG = 256 - HIP;
function useMe(app) { return useMemo(() => { if (typeof document === "undefined" || !app) return null; try { return R.createCanvas({ ...appearanceFrom(app), ...KIT }); } catch { return null; } }, [app]); }
function drawMe(c, img, x, y, pose = "stand", ph = 0) {
  if (!img) return;
  const left = Math.round((x + 24) * PS) - 64, ground = Math.round((y + 88) * PS), top = ground - 256;
  c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.imageSmoothingEnabled = false;
  let drop = 0, bob = 0, liftL = 0, liftR = 0;
  if (pose === "crouch") drop = 18;
  else if (pose === "air") { liftL = liftR = 14; }
  else if (pose === "run") { const s = Math.sin(ph * Math.PI * 2); liftL = Math.round(Math.max(0, s) * 24); liftR = Math.round(Math.max(0, -s) * 24); bob = Math.round(Math.abs(s) * 5); }
  if (pose === "stand") c.drawImage(img, left, top);
  else {
    const hip = top + HIP + drop - bob, feet = ground;
    for (const [sx, lift] of [[0, liftL], [64, liftR]]) { const h = Math.max(40, feet - hip - lift); c.drawImage(img, sx, HIP, 64, LEG, left + sx, hip, 64, h); }
    c.drawImage(img, 0, 0, 128, HIP + 2, left, top + drop - bob, 128, HIP + 2); // (two rows over the cut: no seam at the hips)
    if (pose === "run" && (liftL > 18 || liftR > 18)) { c.fillStyle = "rgba(233,243,233,.55)"; c.fillRect(left - 6, ground - 6, 6, 3); c.fillRect(left - 14, ground - 3, 4, 3); } // (a puff of turf behind him)
  }
  c.restore();
}

// a canvas that redraws every frame: draw(ctx, dt, t) returns nothing; the loop stops on unmount
function useLoop(ref, draw) {
  const fn = useRef(draw); fn.current = draw;
  useEffect(() => {
    let raf = 0, last = performance.now(), t = 0;
    const tick = (now) => { const dt = Math.min(0.05, (now - last) / 1000); last = now; t += dt; const c = ref.current?.getContext("2d"); if (c) { c.setTransform(PS, 0, 0, PS, 0, 0); c.imageSmoothingEnabled = false; fn.current(c, dt, t); } raf = requestAnimationFrame(tick); };
    raf = requestAnimationFrame(tick); return () => cancelAnimationFrame(raf);
  }, [ref]);
}
const Screen = React.forwardRef(function Screen(_, ref) {
  return <canvas ref={ref} width={W * PS} height={H * PS} style={{ width: "100%", maxWidth: 640, aspectRatio: `${W} / ${H}`, imageRendering: "pixelated", display: "block", margin: "0 auto", boxShadow: "0 0 0 4px #0b2a8f, 6px 6px 0 4px #0a1f6b", background: "#0b1d63" }} />;
});
// the big button under the screen: pointer (with hold) and the space bar
function Pad({ label, onPress, onRelease, disabled, color = "#ffb300" }) {
  useEffect(() => {
    const d = (e) => { if (e.code === "Space" && !e.repeat) { e.preventDefault(); if (!disabled) onPress?.(); } }, u = (e) => { if (e.code === "Space") { e.preventDefault(); if (!disabled) onRelease?.(); } };
    window.addEventListener("keydown", d); window.addEventListener("keyup", u); return () => { window.removeEventListener("keydown", d); window.removeEventListener("keyup", u); };
  }, [onPress, onRelease, disabled]);
  return <button className="ez-btn" disabled={disabled} onPointerDown={(e) => { e.preventDefault(); if (!disabled) onPress?.(); }} onPointerUp={(e) => { e.preventDefault(); if (!disabled) onRelease?.(); }} onPointerLeave={() => !disabled && onRelease?.()}
    style={{ display: "block", width: "100%", maxWidth: 640, margin: "16px auto 0", padding: MOBILE ? "22px 0" : "18px 0", fontFamily: SANS, fontWeight: 900, fontSize: MOBILE ? 22 : 20, border: 0, background: disabled ? "#b9c2d9" : color, color: "#1a1000", boxShadow: disabled ? "none" : "0 5px 0 #8a5a00", touchAction: "none", userSelect: "none", WebkitUserSelect: "none" }}>{label}</button>;
}
// the field: stands, turf and yard lines
function field(c, { lines = true } = {}) {
  c.fillStyle = "#16245e"; c.fillRect(0, 0, W, 60);
  for (let x = 0; x < W; x += 6) for (let y = 8; y < 56; y += 6) { c.fillStyle = (x * 7 + y * 3) % 5 === 0 ? "#2a3c86" : (x + y) % 4 === 0 ? "#22337a" : "#1b2b6c"; c.fillRect(x, y, 4, 4); }
  c.fillStyle = "#2f8f3a"; c.fillRect(0, 60, W, H - 60);
  for (let y = 60; y < H; y += 8) { c.fillStyle = "#2a8434"; c.fillRect(0, y, W, 4); }
  if (lines) { c.fillStyle = "#e9f3e9"; for (let i = 0; i <= 8; i++) c.fillRect(20 + i * 35, 64, 2, H - 70); }
}
const label = (c, t, x, y, px = 2, col = "#fff", al = "left") => { pixText(c, t, x + px, y + px, px, "#0a1f6b", al); pixText(c, t, x, y, px, col, al); };

// ---- 1: the forty ----
function Forty({ pos, build, me, onResult }) {
  const ref = useRef(null), s = useRef({ phase: "ready", taps: [], yd: 0, v: 0, t: 0, goAt: 0, res: null, step: 0 });
  const [phase, setPhase] = useState("ready");
  const start = () => { const S = s.current; S.phase = "set"; S.goAt = performance.now() + 900 + Math.random() * 900; setPhase("set"); };
  const tap = () => { const S = s.current; if (S.phase === "ready") return start(); if (S.phase === "run") S.taps.push(performance.now()); };
  useLoop(ref, (c, dt) => {
    const S = s.current, now = performance.now();
    if (S.phase === "set" && now >= S.goAt) { S.phase = "run"; S.t = 0; setPhase("run"); }
    if (S.phase === "run") {
      S.t += dt; const win = Math.max(0.4, Math.min(1, S.t)); S.taps = S.taps.filter((x) => now - x < 1000);
      const rate = S.taps.filter((x) => now - x < win * 1000).length / win;
      const target = rate > 0.6 ? 40 / fortyFor(pos, build, rate) : 1;
      S.v += (target - S.v) * Math.min(1, dt / 0.28); S.yd += S.v * dt; S.step += S.v * dt;
      if (S.yd >= 40) { S.yd = 40; S.phase = "done"; S.res = Math.round(Math.max(fortyFor(pos, build, 10.5) - 0.04, S.t - 0.25) * 100) / 100; setPhase("done"); onResult(S.res); }
    }
    field(c);
    for (let i = 0; i <= 8; i++) label(c, String(i * 5), 21 + i * 35, 150, 1, "#e9f3e9", "center");
    const x = 20 + S.yd * 7 - 24;
    drawMe(c, me, x, 60, S.phase === "done" ? "stand" : S.phase === "run" ? "run" : "crouch", S.step * 0.8);
    label(c, S.phase === "run" || S.phase === "done" ? (S.res ?? S.t).toFixed(2) : "0.00", W - 8, 8, 3, "#ffb300", "right");
    if (S.phase === "set") label(c, now > S.goAt - 450 ? "SET" : "READY", W / 2, 24, 3, "#fff", "center");
    if (S.phase === "run" && S.t < 0.6) label(c, "GO!", W / 2, 24, 4, "#5ee07a", "center");
  });
  return <><Screen ref={ref} /><Pad label={phase === "ready" ? "TAP TO GET SET" : phase === "set" ? "WAIT FOR GO..." : phase === "run" ? "TAP TAP TAP!" : "DONE"} onPress={tap} disabled={phase === "done"} /></>;
}

// ---- 2: the bench ----
function Bench({ pos, build, me, onResult }) {
  const ref = useRef(null), spec = benchSpec(pos, build), s = useRef({ cur: 0, dir: 1, reps: 0, miss: 0, lift: 0, flash: null, done: false, started: false });
  const [done, setDone] = useState(false);
  const zone = () => spec.w0 * Math.max(0.16, 1 - s.current.reps * spec.shrink);
  const tap = () => { const S = s.current; if (S.done) return; if (!S.started) { S.started = true; return; } const ok = Math.abs(S.cur - 0.5) <= zone() / 2; if (ok) { S.reps++; S.lift = 1; S.flash = { t: 0.4, ok: true }; } else { S.miss++; S.flash = { t: 0.5, ok: false }; } if (S.miss >= 2 || S.reps >= 50) { S.done = true; setDone(true); onResult(S.reps); } };
  useLoop(ref, (c, dt) => {
    const S = s.current;
    if (S.started && !S.done) { const sp = spec.speed0 + S.reps * spec.speedUp; S.cur += S.dir * sp * dt * 1.6; if (S.cur > 1) { S.cur = 2 - S.cur; S.dir = -1; } if (S.cur < 0) { S.cur = -S.cur; S.dir = 1; } }
    S.lift = Math.max(0, S.lift - dt * 3); if (S.flash) S.flash.t -= dt;
    field(c, { lines: false });
    // the bench and the bar
    c.fillStyle = "#5a3a22"; c.fillRect(100, 128, 120, 10); c.fillStyle = "#333"; c.fillRect(108, 138, 6, 20); c.fillRect(206, 138, 6, 20);
    drawMe(c, me, 136, 66);
    const by = 96 - Math.round(S.lift * 14);
    c.fillStyle = "#cfd6e0"; c.fillRect(70, by, 180, 4); c.fillStyle = "#1c1c1c"; for (const x of [62, 70, 242, 250]) c.fillRect(x, by - 12, 8, 28);
    // the meter
    const mx = 40, mw = 240, my = 18, zw = zone() * mw;
    c.fillStyle = "#0b1d63"; c.fillRect(mx - 2, my - 2, mw + 4, 16); c.fillStyle = "#c0392b"; c.fillRect(mx, my, mw, 12);
    c.fillStyle = "#2ecc71"; c.fillRect(Math.round(mx + mw / 2 - zw / 2), my, Math.round(zw), 12); c.fillStyle = "#a8f0c0"; c.fillRect(mx + mw / 2 - 1, my, 2, 12);
    c.fillStyle = "#fff"; c.fillRect(Math.round(mx + S.cur * mw) - 2, my - 4, 4, 20);
    label(c, `${S.reps} REPS`, W - 8, 40, 2, "#ffb300", "right");
    label(c, "MISSES " + "X".repeat(S.miss) + "-".repeat(Math.max(0, 2 - S.miss)), 8, 40, 1, "#fff");
    if (S.flash && S.flash.t > 0) label(c, S.flash.ok ? "UP!" : "STRAIN", W / 2, 44, 2, S.flash.ok ? "#5ee07a" : "#ff6b6b", "center");
    if (!S.started) label(c, "225 LBS", W / 2, 44, 2, "#fff", "center");
  });
  return <><Screen ref={ref} /><Pad label={done ? "DONE" : s.current.started ? "PRESS IN THE GREEN" : "TAP TO START"} onPress={tap} disabled={done} /></>;
}

// ---- 3: the vertical ----
function Vertical({ pos, build, me, onResult }) {
  const ref = useRef(null), s = useRef({ hold: false, ht: 0, m: 0, jump: null, tries: [], done: false });
  const [st, setSt] = useState({ tries: 0, done: false });
  const press = () => { const S = s.current; if (S.done || S.jump) return; S.hold = true; S.ht = 0; };
  const release = () => { const S = s.current; if (!S.hold || S.done) return; S.hold = false; const p = S.m, v = vertFor(pos, build, p); S.jump = { t: 0, v, p }; };
  useLoop(ref, (c, dt) => {
    const S = s.current;
    if (S.hold) { S.ht += dt; S.m = 0.5 - 0.5 * Math.cos(S.ht * Math.PI * 2 * 1.45); } // (about 0.7 s a swing)
    let lift = 0;
    if (S.jump) { S.jump.t += dt; const T = 0.9, k = S.jump.t / T; lift = k < 1 ? Math.sin(k * Math.PI) * S.jump.v * 1.6 : 0;
      if (S.jump.t > T + 0.5) { S.tries.push(S.jump.v); const best = Math.max(...S.tries); S.jump = null; S.m = 0; if (S.tries.length >= 2) { S.done = true; onResult(best); } setSt({ tries: S.tries.length, done: S.done }); } }
    field(c, { lines: false });
    // the Vertec: a pole with vanes every inch, the ones he reaches knocked aside
    const px = 196, top = 22, bot = 84, reach = S.jump ? Math.min(S.jump.v, (lift / 1.6)) : 0;
    c.fillStyle = "#9aa3b2"; c.fillRect(px, top - 4, 3, 160 - top);
    for (let i = 0; i <= 24; i++) { const y = bot - i * 2.6, hit = S.tries.some((v) => v >= 22 + i) || (S.jump && reach >= 22 + i); c.fillStyle = i % 4 === 0 ? "#ffd166" : "#e74c3c"; c.fillRect(hit ? px + 4 : px - 18, Math.round(y), 18, 1); }
    drawMe(c, me, 150, 64 - Math.round(lift), S.jump ? (lift > 0 ? "air" : "stand") : S.hold ? "crouch" : "stand");
    // the power meter
    c.fillStyle = "#0b1d63"; c.fillRect(20, 30, 16, 104); c.fillStyle = "#c0392b"; c.fillRect(22, 32, 12, 100);
    c.fillStyle = "#2ecc71"; c.fillRect(22, 32, 12, 7); c.fillStyle = "#ffb300"; c.fillRect(22, 132 - Math.round(S.m * 100), 12, Math.round(S.m * 100));
    label(c, "POWER", 28, 140, 1, "#fff", "center");
    const shown = S.jump && S.jump.t > 0.9 ? S.jump.v : S.tries.length ? Math.max(...S.tries) : null;
    label(c, shown ? `${shown}"` : `JUMP ${Math.min(2, S.tries.length + 1)} OF 2`, W - 8, 8, 2, "#ffb300", "right");
  });
  return <><Screen ref={ref} /><Pad label={st.done ? "DONE" : "HOLD, LET GO AT THE TOP"} onPress={press} onRelease={release} disabled={st.done} /></>;
}

// ---- 4: the three-cone: react to the arrow ----
const ARROWS = ["left", "up", "right", "down"];
function Cone({ pos, build, me, onResult }) {
  const ref = useRef(null), N = 6, s = useRef({ i: 0, show: null, at: performance.now() + 1200, times: [], msg: null, done: false, runner: { x: 160, y: 112, tx: 160, ty: 112 } });
  const [done, setDone] = useState(false);
  const hit = (d) => { const S = s.current, now = performance.now(); if (S.done) return;
    if (!S.show) { if (!S.early || now - S.early > 400) { S.pen = (S.pen || 0) + 120; S.early = now; } S.msg = { t: 0.6, txt: "TOO SOON", ok: false }; return; } // (jumping the arrow costs time; it doesn't hold the drill up)
    const ms = now - S.shownAt + (S.pen || 0), ok = d === S.show; S.pen = 0; S.times.push(ok ? ms : 900); S.msg = { t: 0.6, txt: ok ? `${Math.round(ms)} MS` : "WRONG WAY", ok };
    const R = S.runner; R.tx = 160 + { left: -70, right: 70, up: 0, down: 0 }[S.show]; R.ty = 112 + { up: -18, down: 18, left: 0, right: 0 }[S.show];
    S.show = null; S.i++; if (S.i >= N) { S.done = true; setDone(true); const avg = S.times.reduce((a, b) => a + b, 0) / S.times.length; onResult({ ms: avg, cone: coneFor(pos, build, avg) }); } else S.at = now + 600 + Math.random() * 1000; };
  useEffect(() => { const k = (e) => { const m = { ArrowLeft: "left", ArrowUp: "up", ArrowRight: "right", ArrowDown: "down" }[e.key]; if (m) { e.preventDefault(); hit(m); } }; window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k); });
  useLoop(ref, (c, dt) => {
    const S = s.current, now = performance.now();
    if (!S.done && !S.show && now >= S.at) { S.show = ARROWS[Math.floor(Math.random() * 4)]; S.shownAt = now; }
    if (S.msg) S.msg.t -= dt;
    const R = S.runner; R.x += (R.tx - R.x) * Math.min(1, dt * 8); R.y += (R.ty - R.y) * Math.min(1, dt * 8);
    field(c, { lines: false });
    for (const [x, y] of [[90, 140], [230, 140], [160, 96]]) { c.fillStyle = "#ff7a1a"; c.fillRect(x - 4, y - 8, 8, 8); c.fillRect(x - 6, y, 12, 2); }
    const moving = Math.hypot(R.tx - R.x, R.ty - R.y) > 1.5; R.ph = (R.ph || 0) + (moving ? dt * 3.2 : 0);
    drawMe(c, me, R.x - 24, R.y - 70, moving ? "run" : "stand", R.ph);
    if (S.show) { c.fillStyle = "#ffb300"; const cx = 160, cy = 34, d = S.show; c.beginPath();
      const pts = { left: [[cx - 22, cy], [cx + 2, cy - 18], [cx + 2, cy + 18]], right: [[cx + 22, cy], [cx - 2, cy - 18], [cx - 2, cy + 18]], up: [[cx, cy - 22], [cx - 18, cy + 2], [cx + 18, cy + 2]], down: [[cx, cy + 22], [cx - 18, cy - 2], [cx + 18, cy - 2]] }[d];
      c.moveTo(...pts[0]); c.lineTo(...pts[1]); c.lineTo(...pts[2]); c.closePath(); c.fill(); }
    label(c, `${Math.min(S.i + 1, N)} OF ${N}`, 8, 8, 1, "#fff");
    if (S.msg && S.msg.t > 0) label(c, S.msg.txt, W - 8, 8, 2, S.msg.ok === false ? "#ff6b6b" : "#5ee07a", "right");
  });
  const btn = (d, t) => <button key={d} className="ez-btn" disabled={done} onPointerDown={(e) => { e.preventDefault(); hit(d); }} style={{ flex: 1, padding: MOBILE ? "20px 0" : "14px 0", fontFamily: SANS, fontWeight: 900, fontSize: 18, border: 0, background: done ? "#b9c2d9" : "#ffb300", color: "#1a1000", boxShadow: done ? "none" : "0 5px 0 #8a5a00", touchAction: "none" }}>{t}</button>;
  return <><Screen ref={ref} /><div style={{ display: "flex", gap: 10, maxWidth: 640, margin: "16px auto 0" }}>{btn("left", "LEFT")}{btn("up", "UP")}{btn("down", "DOWN")}{btn("right", "RIGHT")}</div></>;
}

// ---- 5: the position drill: timing ----
function Skill({ pos, me, onResult }) {
  const ref = useRef(null), N = 6, s = useRef({ i: 0, x: W + 10, v: 160, score: 0, res: [], msg: null, wait: 0.8, done: false });
  const [done, setDone] = useState(false);
  const TX = 92, qb = pos === "QB";
  const finish = (pts, txt) => { const S = s.current; S.res.push(pts); S.score += pts; S.msg = { t: 0.7, txt, ok: pts > 0 }; S.i++; S.x = W + 10; S.v = (160 + S.i * 26) * (0.85 + Math.random() * 0.35); /* (faster each rep, and never quite the same pace) */ S.wait = 0.4 + Math.random() * 0.9; if (S.i >= N) { S.done = true; setDone(true); onResult(S.score / N); } };
  const tap = () => { const S = s.current; if (S.done || S.wait > 0) return; const d = Math.abs(S.x - TX); if (d <= 3.5) finish(1, "PERFECT"); else if (d <= 8) finish(0.6, "GOOD"); else if (d <= 14) finish(0.25, S.x > TX ? "EARLY" : "LATE"); else finish(0, qb ? "MISSED" : "DROPPED"); };
  useLoop(ref, (c, dt) => {
    const S = s.current;
    if (!S.done) { if (S.wait > 0) S.wait -= dt; else { S.x -= S.v * dt; if (S.x < TX - 16) finish(0, qb ? "MISSED" : "DROPPED"); } }
    if (S.msg) S.msg.t -= dt;
    field(c, { lines: false });
    drawMe(c, me, 30, 62);
    // the line to hit
    c.fillStyle = "#ffd166"; for (let y = 66; y < 160; y += 6) c.fillRect(TX - 1, y, 2, 3);
    if (!S.done && S.wait <= 0) {
      if (qb) { c.fillStyle = "#fff"; c.fillRect(Math.round(S.x) - 8, 92, 16, 16); c.fillStyle = "#e74c3c"; c.fillRect(Math.round(S.x) - 6, 94, 12, 12); c.fillStyle = "#fff"; c.fillRect(Math.round(S.x) - 3, 97, 6, 6); c.fillStyle = "#e74c3c"; c.fillRect(Math.round(S.x) - 1, 99, 2, 2); }
      else if (pos === "RB") { c.fillStyle = "#ff7a1a"; c.fillRect(Math.round(S.x) - 5, 110, 10, 10); c.fillRect(Math.round(S.x) - 7, 120, 14, 3); }
      else if (pos === "LB" || pos === "DL") { c.fillStyle = "#c0392b"; c.fillRect(Math.round(S.x) - 6, 86, 12, 34); c.fillStyle = "#e7e7e7"; c.fillRect(Math.round(S.x) - 6, 96, 12, 3); }
      else { c.fillStyle = "#7a3b12"; c.fillRect(Math.round(S.x) - 5, 98, 10, 6); c.fillRect(Math.round(S.x) - 3, 97, 6, 8); c.fillStyle = "#fff"; c.fillRect(Math.round(S.x) - 2, 100, 4, 1); }
    }
    label(c, `${Math.min(S.i + 1, N)} OF ${N}`, 8, 8, 1, "#fff");
    label(c, `${Math.round((S.score / N) * 100)}`, W - 8, 8, 3, "#ffb300", "right");
    if (S.msg && S.msg.t > 0) label(c, S.msg.txt, W / 2, 28, 2, S.msg.ok ? "#5ee07a" : "#ff6b6b", "center");
  });
  return <><Screen ref={ref} /><Pad label={done ? "DONE" : qb ? "THROW" : pos === "RB" ? "CUT" : pos === "LB" || pos === "DL" ? "HIT" : "CATCH"} onPress={tap} disabled={done} /></>;
}

export const DRILLS = [
  { key: "forty", name: "40-YARD DASH", how: "Wait for GO, then tap as fast as you can.", C: Forty, fmt: (v) => `${v.toFixed(2)} sec` },
  { key: "bench", name: "BENCH PRESS", how: "225 pounds. Press when the marker is in the green. Two misses and you're done.", C: Bench, fmt: (v) => `${v} rep${v === 1 ? "" : "s"}` },
  { key: "vert", name: "VERTICAL JUMP", how: "Hold the button to load up, let go at the top of the meter. Best of two.", C: Vertical, fmt: (v) => `${v} inches` },
  { key: "cone", name: "3-CONE DRILL", how: "Go the way the arrow points, as fast as you can. Six cuts.", C: Cone, fmt: (v) => `${v.cone.toFixed(2)} sec` },
  { key: "skill", name: "POSITION DRILL", how: "", C: Skill, fmt: (v) => `${Math.round(v * 100)} / 100` },
];

export default function CareerCombine({ pos, build, app, name, onDone }) {
  const me = useMe(app);
  const [i, setI] = useState(-1), [res, setRes] = useState({}), [got, setGot] = useState(null);
  const d = DRILLS[i], drill = POS_DRILL[pos] || POS_DRILL.WR;
  const page = { minHeight: "var(--vh, 100vh)", background: "#1d4ed8", fontFamily: SANS, padding: MOBILE ? "calc(16px + env(safe-area-inset-top)) 14px 28px" : "32px 24px" };
  const H2 = { fontFamily: SANS, fontWeight: 900, color: "#ffb300", textShadow: "2px 2px 0 #3a2200", fontSize: MOBILE ? 24 : 30, textAlign: "center" };
  const sub = { fontFamily: SANS, fontWeight: 700, color: "#fff", textShadow: "2px 2px 0 #0a1f6b", fontSize: MOBILE ? 15 : 17, textAlign: "center", lineHeight: 1.4, maxWidth: 560, margin: "6px auto 16px" };
  const big = (t, on) => <button className="ez-btn" onClick={on} style={{ display: "block", margin: "20px auto 0", fontFamily: SANS, fontWeight: 800, fontSize: 18, padding: "14px 30px", border: 0, background: "#ffb300", color: "#1a1000", boxShadow: "0 4px 0 #8a5a00" }}>{t}</button>;
  if (i < 0) return (
    <div className="ez" style={page}>
      <div style={H2}>THE NFL COMBINE</div>
      <div style={sub}>Indianapolis. Every scout in the league is watching {name}. Five drills: how you do decides your starting rating and where you go in the draft.</div>
      <div style={{ maxWidth: 520, margin: "0 auto", background: "#fff", boxShadow: "0 0 0 4px #0b2a8f, 8px 8px 0 4px #0a1f6b", padding: "14px 16px" }}>
        {DRILLS.map((x, k) => <div key={x.key} style={{ display: "flex", gap: 12, padding: "8px 2px", borderBottom: k < DRILLS.length - 1 ? "2px solid #e4e4dc" : 0, fontFamily: SANS, fontWeight: 800, fontSize: 16, color: "#151515" }}><span style={{ color: "#1d4ed8", width: 18 }}>{k + 1}</span>{k === 4 ? drill.name : x.name}</div>)}
      </div>
      {big("Start the combine", () => setI(0))}
    </div>);
  const next = () => { const r = { ...res, [d.key]: got }; setRes(r); setGot(null); if (i + 1 >= DRILLS.length) onDone(r); else setI(i + 1); };
  return (
    <div className="ez" style={page}>
      <div style={{ ...sub, margin: "0 auto 2px", fontSize: 13, opacity: 0.85 }}>DRILL {i + 1} OF {DRILLS.length}</div>
      <div style={H2}>{i === 4 ? drill.name : d.name}</div>
      <div style={sub}>{i === 4 ? drill.how : d.how}</div>
      <d.C key={i} pos={pos} build={build} me={me} onResult={setGot} />
      {got != null && <div style={{ textAlign: "center", marginTop: 16 }}>
        <div style={{ fontFamily: SANS, fontWeight: 900, fontSize: MOBILE ? 26 : 30, color: "#fff", textShadow: "2px 2px 0 #0a1f6b" }}>{d.fmt(got)}</div>
        {big(i + 1 >= DRILLS.length ? "See your results" : "Next drill", next)}
      </div>}
      {got == null && <div style={{ fontFamily: SERIF, fontSize: 13, color: "#c9d6ff", textAlign: "center", marginTop: 12 }}>{MOBILE ? "" : "Space bar works too."}</div>}
    </div>);
}
