// Career Mode: the NFL Combine, five drills as quick mini-games in the combine venue (V64, combineEngine64.js), the
// player you designed doing the work: the forty (timed strides), the bench (press in the gold), the vertical (hold,
// let go in the gold), the three-cone course (steer through the rings) and his position's drill (a quarterback's
// accuracy throws, the gauntlet for receivers and backs, a timing drill for the front seven). What he does becomes
// his combine line (careerCombine.js), and the line grades him for the draft.
import React, { useEffect, useMemo, useRef, useState } from "react";
import { MOBILE as MOBILE_BUILD } from "./mobile.js";
// a phone, whichever build it's on (an iPhone on the regular site isn't the mobile build)
const MOBILE = MOBILE_BUILD || (typeof window !== "undefined" && window.innerWidth < 760);
import { PlayerSpriteRenderer as R, appearanceFrom } from "./careerAppearance.js";
import { POS_DRILL } from "./careerCombine.js";
import { pixText } from "./arcade/pixfont.js";
import { createCombine64, rig64 } from "./combineEngine64.js";
import { disposeCombine55 } from "./combineMotion64.js";
import { createCombineRig, drawCombineAthlete, drawCombineScene, drawFootball, drawQuarterbackBall, drawQBTiming, drawSkillTarget } from "./combineAnimation.js";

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
// ---- the V64 drills (combineEngine64.js): the forty, the bench, the vertical, the three-cone course, the
// gauntlet and the quarterback's accuracy throws, each in the combine venue with the player you designed ----
function Meter({ m }) {
  /* the timing bar: the gold window, the white marker (kept in place between reps so nothing jumps) */
  return <div style={{ position: "relative", height: 14, width: "100%", maxWidth: 640, margin: "10px auto 0", background: "#0a1f6b", boxShadow: "0 0 0 3px #0b2a8f", visibility: m ? "visible" : "hidden" }}>
    {m && <><i style={{ position: "absolute", top: 0, bottom: 0, left: `${(m.t - m.r) * 100}%`, width: `${m.r * 200}%`, background: "#ffb300" }} /><i style={{ position: "absolute", top: -3, bottom: -3, width: 4, left: `calc(${m.p * 100}% - 2px)`, background: "#fff", boxShadow: "0 0 0 1px #0a1f6b" }} /></>}
  </div>;
}
const Stick = React.forwardRef(function Stick(_, ref) {
  return <div ref={ref} style={{ position: "relative", width: MOBILE ? 150 : 132, height: MOBILE ? 150 : 132, margin: "14px auto 0", borderRadius: "50%", background: "#0a1f6b", boxShadow: "0 0 0 4px #0b2a8f, inset 0 0 0 3px #1d4ed8", touchAction: "none", userSelect: "none", WebkitUserSelect: "none" }}>
    <i data-thumb="" style={{ position: "absolute", left: "50%", top: "50%", width: 52, height: 52, margin: "-26px 0 0 -26px", borderRadius: "50%", background: "#ffb300", boxShadow: "0 4px 0 #8a5a00", pointerEvents: "none" }} />
  </div>;
});
function Drill64({ kind, pos, build, me64, onResult }) {
  const ref = useRef(null), eng = useRef(null), stickRef = useRef(null);
  const [hud, setHud] = useState({ live: "", cue: "", label: "Getting ready", can: false }), [meter, setMeter] = useState(null), [lob, setLob] = useState(null), [note, setNote] = useState("");
  const out = useRef(onResult); out.current = onResult;
  useEffect(() => {
    if (!ref.current || !me64) return;
    const same = (a, b) => a && b && a.live === b.live && a.cue === b.cue && a.label === b.label && a.can === b.can;
    const e = createCombine64(ref.current, { me: me64, pos, build,
      onHud: (h) => setHud((o) => (same(o, h) ? o : h)),
      onMeter: (m) => setMeter((o) => (!m && !o ? o : m && o && Math.abs(o.p - m.p) < 0.004 && o.t === m.t && o.r === m.r ? o : m)),
      onLob: (l) => setLob((o) => (!l && !o ? o : l && o && o.can === l.can ? o : l)),
      onFinish: (v, n) => { setNote(n); out.current(v); } });
    e.select(kind); eng.current = e; if (kind === "cone") e.bindStick(stickRef.current); if (typeof window !== "undefined") window.combineDrill = e; /* (for playtesting, like window.arcadeGame) */
    return () => { e.destroy(); eng.current = null; };
  }, [kind, me64, pos, build]);
  const btn = { fontFamily: SANS, fontWeight: 900, fontSize: MOBILE ? 22 : 20, border: 0, color: "#1a1000", padding: MOBILE ? "20px 0" : "16px 0" };
  return <div className="cmb-wrap" onContextMenu={(e) => e.preventDefault()} style={{ userSelect: "none", WebkitUserSelect: "none", WebkitTouchCallout: "none", touchAction: "manipulation" }}>
    <canvas ref={ref} width={960} height={504} onPointerDown={(e) => { e.preventDefault(); if (kind !== "cone") { e.currentTarget.setPointerCapture?.(e.pointerId); eng.current?.down(e); } }} onPointerUp={(e) => eng.current?.up(e)} onPointerCancel={() => eng.current?.cancel()}
      style={{ width: "100%", maxWidth: 640, aspectRatio: `${W} / ${H}`, imageRendering: "pixelated", display: "block", margin: "0 auto", boxShadow: "0 0 0 4px #0b2a8f, 6px 6px 0 4px #0a1f6b", background: "#0a1625", touchAction: "none" }} />
    <Meter m={note ? null : meter} />
    <div style={{ display: "flex", alignItems: "baseline", gap: 10, width: "100%", maxWidth: 640, margin: "8px auto 0", minHeight: 26 }}>
      <span style={{ fontFamily: SANS, fontWeight: 900, fontSize: MOBILE ? 22 : 24, color: "#fff", textShadow: "2px 2px 0 #0a1f6b" }}>{hud.live}</span>
      <span style={{ flex: 1, textAlign: "right", fontFamily: SANS, fontWeight: 800, fontSize: MOBILE ? 13 : 14, color: "#ffd157", textShadow: "1px 1px 0 #0a1f6b", textTransform: "uppercase" }}>{note || hud.cue}</span>
    </div>
    {!note && (kind === "cone" ? <Stick ref={stickRef} /> : <div style={{ display: "flex", gap: 10, width: "100%", maxWidth: 640, margin: "10px auto 0" }}>
      {lob && <button className="ez-btn" disabled={!lob.can} onPointerDown={(e) => { e.preventDefault(); eng.current?.lob(); }} style={{ ...btn, flex: "0 0 38%", background: lob.can ? "#7dd3fc" : "#b9c2d9", boxShadow: lob.can ? "0 4px 0 #1e6a8a" : "none" }}>Loft</button>}
      <button className="ez-btn" disabled={!hud.can} onPointerDown={(e) => { e.preventDefault(); e.currentTarget.setPointerCapture?.(e.pointerId); eng.current?.down(e); }} onPointerUp={(e) => eng.current?.up(e)} onPointerCancel={() => eng.current?.cancel()}
        style={{ ...btn, flex: 1, background: hud.can ? "#ffb300" : "#b9c2d9", boxShadow: hud.can ? "0 4px 0 #8a5a00" : "none", touchAction: "none" }}>{hud.label}</button>
    </div>)}
  </div>;
}
const isReceiver = (pos) => pos === "WR" || pos === "TE";
// his position's drill: a quarterback throws, the receivers and backs run the gauntlet, the front seven time their get-off and read
const skillKind = (pos) => (pos === "QB" ? "passing" : isReceiver(pos) || pos === "RB" ? "gauntlet" : null);
function PositionDrill(props) {
  const k = skillKind(props.pos);
  return k ? <Drill64 {...props} kind={k} /> : <Skill {...props} />;
}
const V64 = (kind) => function V64Drill(props) { return <Drill64 {...props} kind={kind} />; };

export const DRILLS = [
  { key: "forty", name: "40-YARD DASH", how: "Tap to get set. Hit the gold zone at each of four slow-motion strides.", C: V64("forty"), fmt: (v) => `${v.toFixed(2)} sec` },
  { key: "bench", name: "BENCH PRESS", how: "225 pounds. Start the set, then press when the marker is in the gold. Two misses end the set.", C: V64("bench"), fmt: (v) => `${v} rep${v === 1 ? "" : "s"}` },
  { key: "vert", name: "VERTICAL JUMP", how: "Hold to bend your knees and let go in the gold. Best of three jumps.", C: V64("vert"), fmt: (v) => `${v} inches` },
  { key: "cone", name: "3-CONE DRILL", how: `Steer through the seven gold rings with the stick${MOBILE ? "" : " (or the arrow keys)"}. Let go to brake. Each cone you hit adds half a second.`, C: V64("cone"), fmt: (v) => `${v.cone.toFixed(2)} sec` },
  { key: "skill", name: "POSITION DRILL", how: "", C: PositionDrill, fmt: (v) => `${Math.round(v * 100)} / 100` },
];
// the position drill's how-to
const skillHow = (pos, drill) => (pos === "QB" ? "Snap, then throw early so the catch lands in the gold. Loft it over the red screen; a bullet gets there faster." : isReceiver(pos) || pos === "RB" ? "Run through six live passes. Tap as the ball reaches your hands. Watch for changes in speed." : drill.how);
const skillName = (pos, drill) => (pos === "QB" ? "QB ACCURACY" : isReceiver(pos) || pos === "RB" ? "THE GAUNTLET" : drill.name);


export default function CareerCombine({ pos, build, app, name, onDone }) {
  const me = useMe(app), land = useLand();
  /* the V64 drills' player: his look in the combine kit; his frames are drawn in a worker as each drill warms up, and let go when the combine ends */
  const me64 = useMemo(() => { if (typeof document === "undefined" || !app) return null; try { return rig64({ ...R.DEFAULT_CONFIG, ...appearanceFrom(app) }); } catch { return null; } }, [app]);
  useEffect(() => () => { if (me64) disposeCombine55(me64); }, [me64]);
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
        {DRILLS.map((x, k) => <div key={x.key} style={{ display: "flex", gap: 10, padding: "6px 2px", borderBottom: k < DRILLS.length - 1 ? "2px solid #e4e4dc" : 0, fontFamily: SANS, fontWeight: 800, fontSize: 15, color: "#151515" }}><span style={{ color: "#1d4ed8", width: 16 }}>{k + 1}</span>{k === 4 ? skillName(pos, drill) : x.name}</div>)}
      </div>
    </div>);
  if (i < 0) return (
    <div className="ez" style={page}>
      <div style={H2}>THE NFL COMBINE</div>
      <div style={sub}>Indianapolis. Every scout in the league is watching {name}. Five drills: how you do decides your starting rating and where you go in the draft.</div>
      <div style={{ maxWidth: 520, margin: "0 auto", background: "#fff", boxShadow: "0 0 0 4px #0b2a8f, 8px 8px 0 4px #0a1f6b", padding: "14px 16px" }}>
        {DRILLS.map((x, k) => <div key={x.key} style={{ display: "flex", gap: 12, padding: "8px 2px", borderBottom: k < DRILLS.length - 1 ? "2px solid #e4e4dc" : 0, fontFamily: SANS, fontWeight: 800, fontSize: 16, color: "#151515" }}><span style={{ color: "#1d4ed8", width: 18 }}>{k + 1}</span>{k === 4 ? skillName(pos, drill) : x.name}</div>)}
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
          <div style={{ ...H2, fontSize: 20 }}>{i === 4 ? skillName(pos, drill) : d.name}</div>
          <div style={{ ...sub, fontSize: 13, margin: "4px 0 0", lineHeight: 1.3 }}>{i === 4 ? skillHow(pos, drill) : d.how}</div>
        </div>
        <d.C key={i} pos={pos} build={build} me={me} me64={me64} onResult={setGot} />
        {got != null && <div style={{ textAlign: "center" }}>
          <div style={{ fontFamily: SANS, fontWeight: 900, fontSize: 22, color: "#fff", textShadow: "2px 2px 0 #0a1f6b" }}>{d.fmt(got)}</div>
          <button className="ez-btn" onClick={next} style={{ display: "block", width: "100%", fontFamily: SANS, fontWeight: 800, fontSize: 17, padding: "12px 10px", border: 0, background: "#ffb300", color: "#1a1000", boxShadow: "0 4px 0 #8a5a00" }}>{i + 1 >= DRILLS.length ? "See your results" : "Next drill"}</button>
        </div>}
      </div>
    </div>);
  return (
    <div className="ez" style={{ ...page, ...(MOBILE ? { display: "flex", flexDirection: "column", justifyContent: "center" } : null) }}>
      <div style={{ ...sub, margin: "0 auto 2px", fontSize: 13, opacity: 0.85 }}>DRILL {i + 1} OF {DRILLS.length}</div>
      <div style={H2}>{i === 4 ? skillName(pos, drill) : d.name}</div>
      <div style={sub}>{i === 4 ? skillHow(pos, drill) : d.how}</div>
      <d.C key={i} pos={pos} build={build} me={me} me64={me64} onResult={setGot} />
      {got != null && <div style={{ textAlign: "center", marginTop: 16 }}>
        <div style={{ fontFamily: SANS, fontWeight: 900, fontSize: MOBILE ? 26 : 30, color: "#fff", textShadow: "2px 2px 0 #0a1f6b" }}>{d.fmt(got)}</div>
        {big(i + 1 >= DRILLS.length ? "See your results" : "Next drill", next)}
      </div>}
      {got == null && <div style={{ fontFamily: SERIF, fontSize: 13, color: "#c9d6ff", textAlign: "center", marginTop: 12 }}>{MOBILE ? "" : "Space bar works too."}</div>}
    </div>);
}

