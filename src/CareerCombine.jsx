// Career Mode: the NFL Combine, five drills as quick mini-games in the combine venue (V64, combineEngine64.js), the
// player you designed doing the work: the forty (timed strides), the bench (press in the gold), the vertical (hold,
// let go in the gold), the three-cone course (steer through the rings) and his position's drill (a quarterback's
// accuracy throws, the gauntlet for everyone else). What he does becomes
// his combine line (careerCombine.js), and the line grades him for the draft.
import React, { useEffect, useMemo, useRef, useState } from "react";
import { MOBILE as MOBILE_BUILD } from "./mobile.js";
// a phone, whichever build it's on (an iPhone on the regular site isn't the mobile build)
const MOBILE = MOBILE_BUILD || (typeof window !== "undefined" && window.innerWidth < 760);
import { PlayerSpriteRenderer as R, appearanceFrom } from "./careerAppearance.js";
import { createCombine64, rig64 } from "./combineEngine64.js";
import { disposeCombine55 } from "./combineMotion64.js";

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
// his position's drill: a quarterback throws for accuracy, everyone else runs the gauntlet
function PositionDrill(props) { return <Drill64 {...props} kind={props.pos === "QB" ? "passing" : "gauntlet"} />; }
const V64 = (kind) => function V64Drill(props) { return <Drill64 {...props} kind={kind} />; };

export const DRILLS = [
  { key: "forty", name: "40-YARD DASH", how: "Tap to get set. Hit the gold zone at each of four slow-motion strides.", C: V64("forty"), fmt: (v) => `${v.toFixed(2)} sec` },
  { key: "bench", name: "BENCH PRESS", how: "225 pounds. Start the set, then press when the marker is in the gold. Two misses end the set.", C: V64("bench"), fmt: (v) => `${v} rep${v === 1 ? "" : "s"}` },
  { key: "vert", name: "VERTICAL JUMP", how: "Hold to bend your knees and let go in the gold. Best of three jumps.", C: V64("vert"), fmt: (v) => `${v} inches` },
  { key: "cone", name: "3-CONE DRILL", how: `Steer through the seven gold rings with the stick${MOBILE ? "" : " (or the arrow keys)"}. Let go to brake. Each cone you hit adds half a second.`, C: V64("cone"), fmt: (v) => `${v.cone.toFixed(2)} sec` },
  { key: "skill", name: "POSITION DRILL", how: "", C: PositionDrill, fmt: (v) => `${Math.round(v * 100)} / 100` },
];
// the position drill's how-to
const skillHow = (pos) => (pos === "QB" ? "Snap, then throw early so the catch lands in the gold. Loft it over the red screen; a bullet gets there faster." : "Run through six live passes. Tap as the ball reaches your hands. Watch for changes in speed.");
const skillName = (pos) => (pos === "QB" ? "QB ACCURACY" : "THE GAUNTLET");


export default function CareerCombine({ pos, build, app, name, onDone }) {
  const land = useLand();
  /* the V64 drills' player: his look in the combine kit; his frames are drawn in a worker as each drill warms up, and let go when the combine ends */
  const me64 = useMemo(() => { if (typeof document === "undefined" || !app) return null; try { return rig64({ ...R.DEFAULT_CONFIG, ...appearanceFrom(app) }); } catch { return null; } }, [app]);
  useEffect(() => () => { if (me64) disposeCombine55(me64); }, [me64]);
  const [i, setI] = useState(-1), [res, setRes] = useState({}), [got, setGot] = useState(null);
  const d = DRILLS[i];
  const page = { minHeight: "var(--vh, 100vh)", background: "#1d4ed8", fontFamily: SANS, padding: MOBILE ? "calc(16px + env(safe-area-inset-top)) 14px 28px" : "32px 24px" };
  const H2 = { fontFamily: SANS, fontWeight: 900, color: "#ffb300", textShadow: "2px 2px 0 #3a2200", fontSize: MOBILE ? 24 : 30, textAlign: "center" };
  const sub = { fontFamily: SANS, fontWeight: 700, color: "#fff", textShadow: "2px 2px 0 #0a1f6b", fontSize: MOBILE ? 15 : 17, textAlign: "center", lineHeight: 1.4, maxWidth: 560, margin: "6px auto 16px" };
  const big = (t, on) => <button className="ez-btn" onClick={on} style={{ display: "block", margin: "20px auto 0", fontFamily: SANS, fontWeight: 800, fontSize: 18, padding: "14px 30px", border: 0, background: "#ffb300", color: "#1a1000", boxShadow: "0 4px 0 #8a5a00" }}>{t}</button>;
  if (i < 0 && land) return (
    <div className="ez" style={{ ...page, height: "var(--vh, 100dvh)", minHeight: 0, padding: "14px max(16px, env(safe-area-inset-right)) 14px max(16px, env(safe-area-inset-left))", display: "grid", gridTemplateColumns: "minmax(0, 1fr) minmax(0, 1fr)", gap: 18, alignItems: "center", overflow: "hidden" }}>
      <div><div style={H2}>THE NFL COMBINE</div><div style={{ ...sub, fontSize: 14 }}>Indianapolis. Every scout in the league is watching {name}. Five drills: how you do decides your starting rating and where you go in the draft.</div>{big("Start the combine", () => setI(0))}</div>
      <div style={{ background: "#fff", boxShadow: "0 0 0 4px #0b2a8f, 8px 8px 0 4px #0a1f6b", padding: "6px 12px" }}>
        {DRILLS.map((x, k) => <div key={x.key} style={{ display: "flex", gap: 10, padding: "6px 2px", borderBottom: k < DRILLS.length - 1 ? "2px solid #e4e4dc" : 0, fontFamily: SANS, fontWeight: 800, fontSize: 15, color: "#151515" }}><span style={{ color: "#1d4ed8", width: 16 }}>{k + 1}</span>{k === 4 ? skillName(pos) : x.name}</div>)}
      </div>
    </div>);
  if (i < 0) return (
    <div className="ez" style={page}>
      <div style={H2}>THE NFL COMBINE</div>
      <div style={sub}>Indianapolis. Every scout in the league is watching {name}. Five drills: how you do decides your starting rating and where you go in the draft.</div>
      <div style={{ maxWidth: 520, margin: "0 auto", background: "#fff", boxShadow: "0 0 0 4px #0b2a8f, 8px 8px 0 4px #0a1f6b", padding: "14px 16px" }}>
        {DRILLS.map((x, k) => <div key={x.key} style={{ display: "flex", gap: 12, padding: "8px 2px", borderBottom: k < DRILLS.length - 1 ? "2px solid #e4e4dc" : 0, fontFamily: SANS, fontWeight: 800, fontSize: 16, color: "#151515" }}><span style={{ color: "#1d4ed8", width: 18 }}>{k + 1}</span>{k === 4 ? skillName(pos) : x.name}</div>)}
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
          <div style={{ ...H2, fontSize: 20 }}>{i === 4 ? skillName(pos) : d.name}</div>
          <div style={{ ...sub, fontSize: 13, margin: "4px 0 0", lineHeight: 1.3 }}>{i === 4 ? skillHow(pos) : d.how}</div>
        </div>
        <d.C key={i} pos={pos} build={build} me64={me64} onResult={setGot} />
        {got != null && <div style={{ textAlign: "center" }}>
          <div style={{ fontFamily: SANS, fontWeight: 900, fontSize: 22, color: "#fff", textShadow: "2px 2px 0 #0a1f6b" }}>{d.fmt(got)}</div>
          <button className="ez-btn" onClick={next} style={{ display: "block", width: "100%", fontFamily: SANS, fontWeight: 800, fontSize: 17, padding: "12px 10px", border: 0, background: "#ffb300", color: "#1a1000", boxShadow: "0 4px 0 #8a5a00" }}>{i + 1 >= DRILLS.length ? "See your results" : "Next drill"}</button>
        </div>}
      </div>
    </div>);
  return (
    <div className="ez" style={{ ...page, ...(MOBILE ? { display: "flex", flexDirection: "column", justifyContent: "center" } : null) }}>
      <div style={{ ...sub, margin: "0 auto 2px", fontSize: 13, opacity: 0.85 }}>DRILL {i + 1} OF {DRILLS.length}</div>
      <div style={H2}>{i === 4 ? skillName(pos) : d.name}</div>
      <div style={sub}>{i === 4 ? skillHow(pos) : d.how}</div>
      <d.C key={i} pos={pos} build={build} me64={me64} onResult={setGot} />
      {got != null && <div style={{ textAlign: "center", marginTop: 16 }}>
        <div style={{ fontFamily: SANS, fontWeight: 900, fontSize: MOBILE ? 26 : 30, color: "#fff", textShadow: "2px 2px 0 #0a1f6b" }}>{d.fmt(got)}</div>
        {big(i + 1 >= DRILLS.length ? "See your results" : "Next drill", next)}
      </div>}
      {got == null && <div style={{ fontFamily: SERIF, fontSize: 13, color: "#c9d6ff", textAlign: "center", marginTop: 12 }}>{MOBILE ? "" : "Space bar works too."}</div>}
    </div>);
}

