// Career Mode: the NFL Combine, five drills as quick mini-games, the player you designed doing the work. The forty (timed strides), the bench (tap in the zone), the vertical (hold, let go at the top), the
// three-cone (react to the arrow) and your position's drill (timing). What you do becomes his combine
// line (careerCombine.js), and the line grades him for the draft.
import React, { useEffect, useMemo, useRef, useState } from "react";
import { MOBILE as MOBILE_BUILD } from "./mobile.js";
// a phone, whichever build it's on (an iPhone on the regular site isn't the mobile build)
const MOBILE = MOBILE_BUILD || (typeof window !== "undefined" && window.innerWidth < 760);
import { PlayerSpriteRenderer as R, appearanceFrom } from "./careerAppearance.js";
import { fortyFor, benchSpec, vertFor, coneFor, POS_DRILL } from "./careerCombine.js";
import { createFortyTiming, fortyActionLabel } from "./fortyTiming.js";
import { drawFortyTiming } from "./fortyTimingView.js";
import { createGauntlet, gauntletActionLabel, gauntletCanPress } from "./gauntlet.js";
import { drawGauntlet } from "./gauntletView.js";
import { pixText } from "./arcade/pixfont.js";
import { createCombineRig, drawCombineAthlete, drawCombineScene, drawBenchAthlete, drawCone, drawFootball, drawQuarterbackBall, drawQBTiming, drawSkillTarget } from "./combineAnimation.js";

const SANS = '"Segoe UI", "Open Sans", system-ui, sans-serif';
const SERIF = 'Georgia, "Times New Roman", serif';
const W = 320, H = 168;
// A phone on its side: the screen goes on the left at the full height, the drill's name, how-to and buttons on
// the right, so nothing runs off the bottom
const isLand = () => typeof window !== "undefined" && window.innerHeight < 520 && window.innerWidth > window.innerHeight;
function useLand() {
  const [land, setLand] = useState(isLand);
  useEffect(() => { const f = () => setLand(isLand()); window.addEventListener("resize", f); window.addEventListener("orientationchange", f); return () => { window.removeEventListener("resize", f); window.removeEventListener("orientationchange", f); }; }, []);
  return land;
}
const LAND_CSS = `
.cmb-l { display: grid; grid-template-columns: auto minmax(0, 1fr); column-gap: 14px; align-items: center; align-content: center; height: 100%; }
.cmb-l > .cmb-wrap { display: contents; }
.cmb-l canvas { grid-column: 1; grid-row: 1 / span 6; width: min(64vw, calc((var(--vh, 100dvh) - 24px) * ${W / H})) !important; max-width: none !important; margin: 0 !important; }
.cmb-l > :not(canvas):not(.cmb-wrap), .cmb-l > .cmb-wrap > :not(canvas) { grid-column: 2; }
.cmb-l button { margin-top: 8px !important; padding-top: 14px !important; padding-bottom: 14px !important; font-size: 18px !important; }
.cmb-l > div:not(.cmb-wrap) { margin-top: 8px !important; }
.cmb-l .cmb-dpad { display: grid !important; grid-template-columns: 1fr 1fr; gap: 8px !important; width: 100%; }
.cmb-l .cmb-dpad button { margin-top: 0 !important; font-size: 16px !important; width: 100%; }
`;
const PS = 3; // the screen is drawn at three device pixels per logical one, so the player you designed shows pixel for pixel
const KIT = { jerseyHex: "#8b93a1", numberHex: "#ffffff", stripeHex: "#ffffff", pantsHex: "#4b5262" }; // the combine's grey kit, his number on it

// Keep the character creator's exact V4.1 appearance. The rig is built once per
// player, not every animation frame. All results still come from the original drill engines.
function useMe(app) {
  return useMemo(() => {
    if (typeof document === "undefined" || !app) return null;
    try {
      const cfg = { ...appearanceFrom(app), ...KIT };
      return createCombineRig(R.createCanvas(cfg), cfg);
    } catch { return null; }
  }, [app]);
}
const drawMe = drawCombineAthlete;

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
  return <button className="ez-btn" disabled={disabled} onPointerDown={(e) => { e.preventDefault(); if (!disabled) onPress?.(); }} onPointerUp={(e) => { e.preventDefault(); if (!disabled) onRelease?.(); }} onPointerLeave={() => !disabled && onRelease?.()} onPointerCancel={() => !disabled && onRelease?.()}
    style={{ display: "block", width: "100%", maxWidth: 640, margin: "16px auto 0", padding: MOBILE ? "22px 0" : "18px 0", fontFamily: SANS, fontWeight: 900, fontSize: MOBILE ? 22 : 20, border: 0, background: disabled ? "#b9c2d9" : color, color: "#1a1000", boxShadow: disabled ? "none" : "0 5px 0 #8a5a00", touchAction: "none", userSelect: "none", WebkitUserSelect: "none" }}>{label}</button>;
}
const label = (c, t, x, y, px = 2, col = "#fff", al = "left") => { pixText(c, t, x + px, y + px, px, "#0a1f6b", al); pixText(c, t, x, y, px, col, al); };

// ---- 1: the forty ----
function Forty({ pos, build, me, onResult }) {
  const ref = useRef(null), game = useRef(null), reported = useRef(false);
  const actualPos = pos === "DE" ? "DL" : pos;
  if (!game.current) game.current = createFortyTiming({
    fastTime: fortyFor(actualPos, build, 10),
    slowTime: fortyFor(actualPos, build, 3),
  });
  const [phase, setPhase] = useState("ready");
  const [action, setAction] = useState("TAP TO GET SET");
  const sync = () => {
    const S = game.current.state;
    setPhase(S.phase);
    setAction(fortyActionLabel(S));
    if (S.phase === "done" && !reported.current) {
      reported.current = true;
      onResult(S.res); // preserve the existing number-of-seconds result contract
    }
  };
  const tap = () => { game.current.press(performance.now()); sync(); };
  useEffect(() => {
    const reset = () => game.current.resetClock(performance.now());
    document.addEventListener("visibilitychange", reset);
    return () => document.removeEventListener("visibilitychange", reset);
  }, []);
  useLoop(ref, (c) => {
    game.current.advance(performance.now());
    drawFortyTiming(c, me, game.current.state, W, H);
    sync();
  });
  const canPress = phase === "ready" || phase === "timing";
  return <div className="cmb-wrap" onContextMenu={(e) => e.preventDefault()} style={{ userSelect: "none", WebkitUserSelect: "none", WebkitTouchCallout: "none", touchAction: "manipulation" }}>
    <Screen ref={ref} />
    <Pad label={action} onPress={tap} disabled={!canPress} />
  </div>;
}

// ---- 2: the bench ----
function Bench({ pos, build, me, onResult }) {
  const ref = useRef(null), spec = benchSpec(pos, build), s = useRef({ cur: 0, dir: 1, reps: 0, miss: 0, lift: 0, flash: null, done: false, started: false });
  const [done, setDone] = useState(false), [started, setStarted] = useState(false);
  const zone = () => spec.w0 * Math.max(0.16, 1 - s.current.reps * spec.shrink);
  const tap = () => { const S = s.current; if (S.done) return; if (!S.started) { S.started = true; setStarted(true); return; } const ok = Math.abs(S.cur - 0.5) <= zone() / 2; if (ok) { S.reps++; S.lift = 1; S.flash = { t: 0.4, ok: true }; } else { S.miss++; S.flash = { t: 0.5, ok: false }; } if (S.miss >= 2 || S.reps >= 50) { S.done = true; setDone(true); onResult(S.reps); } };
  useLoop(ref, (c, dt) => {
    const S = s.current;
    if (S.started && !S.done) { const sp = spec.speed0 + S.reps * spec.speedUp; S.cur += S.dir * sp * dt * 1.6; if (S.cur > 1) { S.cur = 2 - S.cur; S.dir = -1; } if (S.cur < 0) { S.cur = -S.cur; S.dir = 1; } }
    S.lift = Math.max(0, S.lift - dt * 2.2); if (S.flash) S.flash.t -= dt;
    drawCombineScene(c, "bench", W, H);
    drawBenchAthlete(c, me, S.lift, S.flash && !S.flash.ok && S.flash.t > 0 ? S.flash.t : 0);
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
  return <><Screen ref={ref} /><Pad label={done ? "DONE" : started ? "PRESS IN THE GREEN" : "TAP TO START"} onPress={tap} disabled={done} /></>;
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
    drawCombineScene(c, "vert", W, H);
    // the Vertec: a pole with vanes every inch, the ones he reaches knocked aside
    const px = 196, top = 22, bot = 84, reach = S.jump ? Math.min(S.jump.v, (lift / 1.6)) : 0;
    c.fillStyle = "#9aa3b2"; c.fillRect(px, top - 4, 3, 160 - top);
    for (let i = 0; i <= 24; i++) { const y = bot - i * 2.6, hit = S.tries.some((v) => v >= 22 + i) || (S.jump && reach >= 22 + i); c.fillStyle = i % 4 === 0 ? "#ffd166" : "#e74c3c"; c.fillRect(hit ? px + 4 : px - 18, Math.round(y), 18, 1); }
    // Keep the entire athlete in frame; measured reach uses the original lift above.
    const jumpVisual = Math.min(44, lift * 0.76);
    const landing = S.jump && S.jump.t >= 0.9 && S.jump.t < 1.12;
    drawMe(c, me, 150, 64 - Math.round(jumpVisual),
      lift > 0 ? "jump" : landing ? "land" : S.hold ? "crouch" : "stand",
      S.jump ? Math.min(1, S.jump.t / .9) : 0, { amount: S.hold ? S.m : landing ? (S.jump.t - .9) / .22 : 0, shadowY: 152 });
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
    const R = S.runner; R.tx = 160 + { left: -70, right: 70, up: 0, down: 0 }[d]; R.ty = 112 + { up: -18, down: 18, left: 0, right: 0 }[d]; R.dir = d === "left" ? -1 : d === "right" ? 1 : (R.dir || 1);
    S.show = null; S.i++; if (S.i >= N) { S.done = true; setDone(true); const avg = S.times.reduce((a, b) => a + b, 0) / S.times.length; onResult({ ms: avg, cone: coneFor(pos, build, avg) }); } else S.at = now + 600 + Math.random() * 1000; };
  useEffect(() => { const k = (e) => { const m = { ArrowLeft: "left", ArrowUp: "up", ArrowRight: "right", ArrowDown: "down" }[e.key]; if (m) { e.preventDefault(); hit(m); } }; window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k); });
  useLoop(ref, (c, dt) => {
    const S = s.current, now = performance.now();
    if (!S.done && !S.show && now >= S.at) { S.show = ARROWS[Math.floor(Math.random() * 4)]; S.shownAt = now; }
    if (S.msg) S.msg.t -= dt;
    const R = S.runner; R.x += (R.tx - R.x) * Math.min(1, dt * 8); R.y += (R.ty - R.y) * Math.min(1, dt * 8);
    drawCombineScene(c, "cone", W, H);
    for (const [x, y] of [[90, 140], [230, 140], [160, 96]]) drawCone(c, x, y);
    const moving = Math.hypot(R.tx - R.x, R.ty - R.y) > 1.5; R.ph = (R.ph || 0) + (moving ? dt * 2.9 : 0);
    drawMe(c, me, R.x - 24, R.y - 70, moving ? "cut" : S.done ? "stand" : "crouch", R.ph, {dir: R.dir || 1, amount: 0.25});
    if (S.show) { c.fillStyle = "#ffb300"; const cx = 160, cy = 34, d = S.show; c.beginPath();
      const pts = { left: [[cx - 22, cy], [cx + 2, cy - 18], [cx + 2, cy + 18]], right: [[cx + 22, cy], [cx - 2, cy - 18], [cx - 2, cy + 18]], up: [[cx, cy - 22], [cx - 18, cy + 2], [cx + 18, cy + 2]], down: [[cx, cy + 22], [cx - 18, cy - 2], [cx + 18, cy - 2]] }[d];
      c.moveTo(...pts[0]); c.lineTo(...pts[1]); c.lineTo(...pts[2]); c.closePath(); c.fill(); }
    label(c, `${Math.min(S.i + 1, N)} OF ${N}`, 8, 8, 1, "#fff");
    if (S.msg && S.msg.t > 0) label(c, S.msg.txt, W - 8, 8, 2, S.msg.ok === false ? "#ff6b6b" : "#5ee07a", "right");
  });
  const btn = (d, t) => <button key={d} className="ez-btn" disabled={done} onPointerDown={(e) => { e.preventDefault(); hit(d); }} style={{ flex: 1, padding: MOBILE ? "20px 0" : "14px 0", fontFamily: SANS, fontWeight: 900, fontSize: 18, border: 0, background: done ? "#b9c2d9" : "#ffb300", color: "#1a1000", boxShadow: done ? "none" : "0 5px 0 #8a5a00", touchAction: "none" }}>{t}</button>;
  return <><Screen ref={ref} /><div className="cmb-dpad" style={{ display: "flex", gap: 10, maxWidth: 640, margin: "16px auto 0" }}>{btn("left", "LEFT")}{btn("up", "UP")}{btn("down", "DOWN")}{btn("right", "RIGHT")}</div></>;
}

// ---- 5: the position drill: timing ----
function Skill({ pos, me, onResult }) {
  const ref = useRef(null), N = 6, s = useRef({ i: 0, x: W + 10, v: 160, score: 0, res: [], msg: null, wait: 0.8, done: false });
  const [done, setDone] = useState(false);
  const TX = 92, qb = pos === "QB", defense = pos === "LB" || pos === "DL" || pos === "DE";
  const finish = (pts, txt) => { const S = s.current; S.res.push(pts); S.score += pts; S.msg = { t: 0.7, txt, ok: pts > 0 }; S.i++; S.x = W + 10; S.v = (160 + S.i * 26) * (0.85 + Math.random() * 0.35); /* (faster each rep, and never quite the same pace) */ S.wait = 0.4 + Math.random() * 0.9; if (S.i >= N) { S.done = true; setDone(true); onResult(S.score / N); } };
  const tap = () => { const S = s.current; if (S.done || S.wait > 0) return; const d = Math.abs(S.x - TX); S.action = { t: 0, x: S.x, ok: d <= 14 }; if (d <= 3.5) finish(1, "PERFECT"); else if (d <= 8) finish(0.6, "GOOD"); else if (d <= 14) finish(0.25, S.x > TX ? "EARLY" : "LATE"); else finish(0, qb ? "MISSED" : "DROPPED"); };
  useLoop(ref, (c, dt) => {
    const S = s.current;
    if (!S.done) { if (S.wait > 0) S.wait -= dt; else { S.x -= S.v * dt; if (S.x < TX - 16) finish(0, qb ? "MISSED" : "DROPPED"); } }
    if (S.msg) S.msg.t -= dt;
    drawCombineScene(c, "skill", W, H);
    if (S.action) { S.action.t += dt; if (S.action.t > .65) S.action = null; }
    const a = S.action ? Math.min(1, S.action.t / .65) : 0;
    const effort = S.action ? a : 0;
    const pose = qb ? "throw" : pos === "RB" ? (S.action ? "cut" : "crouch") : defense ? (S.action ? "hit" : "crouch") : "catch";
    // The logical scoring crosshair stays at TX; QB uses a separate timing lane.
    if (qb) { drawSkillTarget(c, pos, 255, 100); drawQBTiming(c, S.x, TX, !S.done && S.wait <= 0); }
    else { c.fillStyle = "#ffd166"; for (let y = 70; y < 160; y += 6) c.fillRect(TX - 1, y, 2, 3); }
    const burst = S.action && !qb && (pos === "RB" || defense) ? Math.sin(Math.PI * a) * 11 : 0;
    const grip = drawMe(c, me, 30 + burst, 62, S.done && !S.action ? "stand" : pose, a, {dir: 1, amount: effort});
    if (!S.done && S.wait <= 0) {
      if (!qb) drawSkillTarget(c, pos, Math.round(S.x), 100);
    } else if (S.action && S.wait > 0) {
      const hitX = Math.max(12, Math.min(W - 15, S.action.x));
      if (qb) { /* downfield target is fixed; timing bar is separate */ }
      else if (pos === "RB" || defense) drawSkillTarget(c, pos, defense && S.action.ok ? hitX + Math.min(22, S.action.t * 35) : hitX, 100);
      else if (!S.action.ok || !grip) drawFootball(c, hitX, 100 + Math.min(40, S.action.t * 80), S.action.t * 5, .8);
      else { const q = Math.min(1, a / .26); drawFootball(c, hitX + ((grip.leftHand.x + grip.rightHand.x) / 2 - hitX) * q, 100 + ((grip.leftHand.y + grip.rightHand.y) / 2 - 100) * q, -.2, .8); }
    } else if (!S.done && !S.action) {
      label(c, "GET READY", W / 2, 47, 1, "#d8e6f2", "center");
    }
    if (qb && grip) drawQuarterbackBall(c, me, 30, 62, S.action ? a : null, S.action ? { x: 255, y: S.action.ok ? 100 : Math.max(56, Math.min(143, 100 + (S.action.x - TX) * .7)) } : null);
    label(c, `${Math.min(S.i + 1, N)} OF ${N}`, 8, 8, 1, "#fff");
    label(c, `${Math.round((S.score / N) * 100)}`, W - 8, 8, 3, "#ffb300", "right");
    if (S.msg && S.msg.t > 0) label(c, S.msg.txt, W / 2, 28, 2, S.msg.ok ? "#5ee07a" : "#ff6b6b", "center");
  });
  return <><Screen ref={ref} /><Pad label={done ? "DONE" : qb ? "THROW" : pos === "RB" ? "CUT" : defense ? "HIT" : "CATCH"} onPress={tap} disabled={done} /></>;
}

// Receiver-specific ball-flight timing; other position drills retain their logic.
function Gauntlet({ pos, me, onResult }) {
  const ref = useRef(null), game = useRef(null), reported = useRef(false);
  if (!game.current) game.current = createGauntlet();
  const [action, setAction] = useState("START GAUNTLET");
  const [enabled, setEnabled] = useState(true);
  const sync = () => {
    const S = game.current.state;
    setAction(gauntletActionLabel(S)); setEnabled(gauntletCanPress(S));
    if (S.phase === "done" && !reported.current) {
      reported.current = true; onResult(S.res);
    }
  };
  const tap = () => { game.current.press(performance.now()); sync(); };
  useEffect(() => {
    const reset = () => game.current.resetClock(performance.now());
    document.addEventListener("visibilitychange", reset);
    return () => document.removeEventListener("visibilitychange", reset);
  }, []);
  useLoop(ref, (c) => {
    game.current.advance(performance.now());
    drawGauntlet(c, me, game.current.state, W, H, pos);
    sync();
  });
  return <div className="cmb-wrap" onContextMenu={(e) => e.preventDefault()} style={{ userSelect: "none", WebkitUserSelect: "none", WebkitTouchCallout: "none", touchAction: "manipulation" }}>
    <Screen ref={ref} />
    <Pad label={action} onPress={tap} disabled={!enabled} />
  </div>;
}
const isReceiver = pos => pos === "WR" || pos === "TE";
function PositionDrill(props) {
  return isReceiver(props.pos) ? <Gauntlet {...props} /> : <Skill {...props} />;
}

export const DRILLS = [
  { key: "forty", name: "40-YARD DASH", how: "Tap once to get set. During each slow-motion checkpoint, press when the white marker crosses gold. Four timed strides.", C: Forty, fmt: (v) => `${v.toFixed(2)} sec` },
  { key: "bench", name: "BENCH PRESS", how: "225 pounds. Press when the marker is in the green. Two misses and you're done.", C: Bench, fmt: (v) => `${v} rep${v === 1 ? "" : "s"}` },
  { key: "vert", name: "VERTICAL JUMP", how: "Hold the button to load up, let go at the top of the meter. Best of two.", C: Vertical, fmt: (v) => `${v} inches` },
  { key: "cone", name: "3-CONE DRILL", how: "Go the way the arrow points, as fast as you can. Six cuts.", C: Cone, fmt: (v) => `${v.cone.toFixed(2)} sec` },
  { key: "skill", name: "POSITION DRILL", how: "", C: PositionDrill, fmt: (v) => `${Math.round(v * 100)} / 100` },
];

export default function CareerCombine({ pos, build, app, name, onDone }) {
  const me = useMe(app), land = useLand();
  const [i, setI] = useState(-1), [res, setRes] = useState({}), [got, setGot] = useState(null);
  const d = DRILLS[i], drill = POS_DRILL[pos] || POS_DRILL.WR;
  const page = { minHeight: "var(--vh, 100vh)", background: "#1d4ed8", fontFamily: SANS, padding: MOBILE ? "calc(16px + env(safe-area-inset-top)) 14px 28px" : "32px 24px" };
  const H2 = { fontFamily: SANS, fontWeight: 900, color: "#ffb300", textShadow: "2px 2px 0 #3a2200", fontSize: MOBILE ? 24 : 30, textAlign: "center" };
  const sub = { fontFamily: SANS, fontWeight: 700, color: "#fff", textShadow: "2px 2px 0 #0a1f6b", fontSize: MOBILE ? 15 : 17, textAlign: "center", lineHeight: 1.4, maxWidth: 560, margin: "6px auto 16px" };
  const big = (t, on) => <button className="ez-btn" onClick={on} style={{ display: "block", margin: "20px auto 0", fontFamily: SANS, fontWeight: 800, fontSize: 18, padding: "14px 30px", border: 0, background: "#ffb300", color: "#1a1000", boxShadow: "0 4px 0 #8a5a00" }}>{t}</button>;
  if (i < 0 && land) return (
    <div className="ez" style={{ ...page, height: "var(--vh, 100dvh)", minHeight: 0, padding: "14px max(16px, env(safe-area-inset-right)) 14px max(16px, env(safe-area-inset-left))", display: "grid", gridTemplateColumns: "minmax(0, 1fr) minmax(0, 1fr)", gap: 18, alignItems: "center", overflow: "hidden" }}>
      <div><div style={H2}>THE NFL COMBINE</div><div style={{ ...sub, fontSize: 14 }}>Indianapolis. Every scout in the league is watching {name}. Five drills: how you do decides your starting rating and where you go in the draft.</div>{big("Start the combine", () => setI(0))}</div>
      <div style={{ background: "#fff", boxShadow: "0 0 0 4px #0b2a8f, 8px 8px 0 4px #0a1f6b", padding: "6px 12px" }}>
        {DRILLS.map((x, k) => <div key={x.key} style={{ display: "flex", gap: 10, padding: "6px 2px", borderBottom: k < DRILLS.length - 1 ? "2px solid #e4e4dc" : 0, fontFamily: SANS, fontWeight: 800, fontSize: 15, color: "#151515" }}><span style={{ color: "#1d4ed8", width: 16 }}>{k + 1}</span>{k === 4 ? drill.name : x.name}</div>)}
      </div>
    </div>);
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
  if (land) return (
    <div className="ez" style={{ ...page, height: "var(--vh, 100dvh)", minHeight: 0, padding: "12px max(12px, env(safe-area-inset-right)) 12px max(12px, env(safe-area-inset-left))", overflow: "hidden" }}>
      <style>{LAND_CSS}</style>
      <div className="cmb-l">
        <div style={{ textAlign: "center" }}>
          <div style={{ ...sub, margin: 0, fontSize: 12, opacity: 0.85 }}>DRILL {i + 1} OF {DRILLS.length}</div>
          <div style={{ ...H2, fontSize: 20 }}>{i === 4 ? drill.name : d.name}</div>
          <div style={{ ...sub, fontSize: 13, margin: "4px 0 0", lineHeight: 1.3 }}>{i === 4 ? pos === "QB" ? "Throw when the white marker crosses the gold timing zone." : isReceiver(pos) ? "Press once as each pass reaches your hands." : drill.how : d.how}</div>
        </div>
        <d.C key={i} pos={pos} build={build} me={me} onResult={setGot} />
        {got != null && <div style={{ textAlign: "center" }}>
          <div style={{ fontFamily: SANS, fontWeight: 900, fontSize: 22, color: "#fff", textShadow: "2px 2px 0 #0a1f6b" }}>{d.fmt(got)}</div>
          <button className="ez-btn" onClick={next} style={{ display: "block", width: "100%", fontFamily: SANS, fontWeight: 800, fontSize: 17, padding: "12px 10px", border: 0, background: "#ffb300", color: "#1a1000", boxShadow: "0 4px 0 #8a5a00" }}>{i + 1 >= DRILLS.length ? "See your results" : "Next drill"}</button>
        </div>}
      </div>
    </div>);
  return (
    <div className="ez" style={page}>
      <div style={{ ...sub, margin: "0 auto 2px", fontSize: 13, opacity: 0.85 }}>DRILL {i + 1} OF {DRILLS.length}</div>
      <div style={H2}>{i === 4 ? drill.name : d.name}</div>
      <div style={sub}>{i === 4 ? pos === "QB" ? "Throw when the white marker crosses the gold timing zone." : isReceiver(pos) ? "Watch each pass from either side. Press once as it reaches your hands. Six throws at mixed speeds." : drill.how : d.how}</div>
      <d.C key={i} pos={pos} build={build} me={me} onResult={setGot} />
      {got != null && <div style={{ textAlign: "center", marginTop: 16 }}>
        <div style={{ fontFamily: SANS, fontWeight: 900, fontSize: MOBILE ? 26 : 30, color: "#fff", textShadow: "2px 2px 0 #0a1f6b" }}>{d.fmt(got)}</div>
        {big(i + 1 >= DRILLS.length ? "See your results" : "Next drill", next)}
      </div>}
      {got == null && <div style={{ fontFamily: SERIF, fontSize: 13, color: "#c9d6ff", textAlign: "center", marginTop: 12 }}>{MOBILE ? "" : "Space bar works too."}</div>}
    </div>);
}

