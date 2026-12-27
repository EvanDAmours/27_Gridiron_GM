// Career Mode, from nothing to a roster spot: design your player (name, position, look, build, number),
// run the NFL Combine (CareerCombine.jsx), read the scouts' verdict, then draft day: the pick that decides
// where your career begins. Drawn in Easy Mode's look (royal blue, chunky pixel lettering, gold numbers).
import React, { useEffect, useMemo, useState } from "react";
import { MOBILE } from "./mobile.js";
import { CAREER_POS, CAREER_KEYS } from "./career.js";
import { STARTER, appearanceFrom, legacyLook, teamColors, TO_OLD_BUILD } from "./careerAppearance.js";
import PlayerSprite from "./PlayerSprite.jsx";
import CareerDesigner from "./CareerDesigner.jsx";
import { lineFromDrills, classAvg, prospectGrade, startOvr, gradeLabel, projection, draftFromGrade } from "./careerCombine.js";
import { pixText, pixWidth } from "./arcade/pixfont.js";

const CareerCombine = React.lazy(() => import("./CareerCombine.jsx"));
const SANS = '"Segoe UI", "Open Sans", system-ui, sans-serif';
const SERIF = 'Georgia, "Times New Roman", serif';
const BLUE = "#1d4ed8", DEEP = "#0b2a8f", INK = "#151515";
const H = { fontFamily: SANS, fontWeight: 800, color: "#fff", textShadow: "2px 2px 0 #0a1f6b" };
const GOLD = { fontFamily: SANS, fontWeight: 800, color: "#ffb300", textShadow: "2px 2px 0 #3a2200" };
const BASE = import.meta.env?.BASE_URL ?? "/";
const ORD = ["", "first", "second", "third", "fourth", "fifth", "sixth", "seventh"];
const nth = (n) => `${n}${["th", "st", "nd", "rd"][(n % 100 > 10 && n % 100 < 14) ? 0 : n % 10 < 4 ? n % 10 : 0] || "th"}`;

function Pix({ text, px = 3, color = "#fff", shadow = "#0a1f6b" }) {
  const ref = React.useRef(null), w = pixWidth(text, px) + px, h = px * 8;
  React.useEffect(() => { const c = ref.current; if (!c) return; const x = c.getContext("2d"); x.clearRect(0, 0, w, h); if (shadow) pixText(x, text, px, px, px, shadow); pixText(x, text, 0, 0, px, color); }, [text, px, color, shadow, w, h]);
  return <canvas ref={ref} width={w} height={h} aria-label={text} role="img" style={{ display: "block", imageRendering: "pixelated", maxWidth: "100%" }} />;
}
const Btn = ({ children, onClick, disabled, kind = "gold", style }) => (
  <button className="ez-btn" onClick={onClick} disabled={disabled} style={{ fontFamily: SANS, fontWeight: 800, fontSize: 18, padding: "14px 26px", border: 0, cursor: disabled ? "default" : "pointer", opacity: disabled ? 0.55 : 1,
    background: kind === "gold" ? "#ffb300" : kind === "dark" ? "#0b1d63" : "#fff", color: kind === "gold" ? "#1a1000" : kind === "dark" ? "#fff" : DEEP, boxShadow: kind === "gold" ? "0 4px 0 #8a5a00" : kind === "dark" ? "0 4px 0 #050d33" : "0 4px 0 #9fb2e8", ...style }}>{children}</button>);

// a narrow screen (a phone, whichever build it's on) or a short one
function useScreen() {
  const get = () => ({ narrow: MOBILE || (typeof window !== "undefined" && window.innerWidth < 760), short: typeof window === "undefined" ? false : window.innerHeight < 600 ? "tiny" : window.innerHeight < 700 });
  const [s, setS] = useState(get);
  useEffect(() => { const f = () => setS(get()); window.addEventListener("resize", f); return () => window.removeEventListener("resize", f); }, []);
  return s;
}

export default function CareerCreate({ TEAMS, onStart, onBack }) {
  const { narrow, short } = useScreen();
  const [step, setStep] = useState("design");
  const [first, setFirst] = useState(""), [last, setLast] = useState(""), [key, setKey] = useState("QB");
  const [app, setApp] = useState(() => appearanceFrom({ ...STARTER })), [num, setNum] = useState("12");
  const [drills, setDrills] = useState(null), [spot, setSpot] = useState(null);
  const name = `${first.trim()} ${last.trim()}`.trim(), pos = CAREER_POS[key].pos, jersey = Math.max(0, Math.min(99, parseInt(num, 10) || 0));
  const ok = first.trim().length >= 1 && last.trim().length >= 2 && num !== "";
  // (the design, with who he is: the name, number and position drawn on him)
  const look = appearanceFrom(app, { name: name || "Your name", number: jersey, position: key });
  const combine = useMemo(() => (drills ? lineFromDrills(pos, drills) : null), [drills, pos]);
  const grade = combine ? prospectGrade(pos, combine, drills.skill ?? 0.5) : 0, ovr = startOvr(grade);
  const field = { fontFamily: SANS, fontWeight: 700, fontSize: 17, padding: "11px 12px", border: 0, outline: "none", width: "100%", boxShadow: "inset 0 0 0 3px #9fb2e8", color: INK, background: "#fff", minWidth: 0 };
  const page = { minHeight: "var(--vh, 100vh)", background: BLUE, fontFamily: SANS, padding: narrow ? "calc(16px + env(safe-area-inset-top)) 12px 28px" : "32px 24px", display: "flex", justifyContent: "center" };
  const panel = { width: "100%", background: "#fff", boxShadow: "0 0 0 4px #0b2a8f, 8px 8px 0 4px #0a1f6b", padding: narrow ? "16px 12px" : "22px 26px" };
  const buttons = (...b) => <div style={{ display: "flex", justifyContent: "center", gap: 12, marginTop: 22, flexWrap: "wrap" }}>{b}</div>;

  // ---- step 3: the combine ----
  if (step === "combine") return <React.Suspense fallback={<div style={{ minHeight: "100vh", background: BLUE }} />}><CareerCombine pos={pos} build={TO_OLD_BUILD[look.build]} look={legacyLook(look)} name={name} onDone={(r) => { setDrills(r); setStep("results"); }} /></React.Suspense>;

  // ---- step 4: the scouts' verdict ----
  if (step === "results" && combine) {
    const avg = classAvg(pos), rows = [["40-yard dash", "fortyYd", (v) => `${v.toFixed(2)}s`, true], ["Bench press", "bench", (v) => `${v} rep${v === 1 ? "" : "s"}`], ["Vertical jump", "vert", (v) => `${v}"`], ["Broad jump", "broad", (v) => `${Math.floor(v / 12)}' ${v % 12}"`], ["3-cone drill", "threeCone", (v) => `${v.toFixed(2)}s`, true], ["20-yd shuttle", "shuttle", (v) => `${v.toFixed(2)}s`, true]];
    return (
      <div className="ez" style={page}><div style={{ width: "100%", maxWidth: 620 }}>
        <div style={{ display: "flex", justifyContent: "center", marginBottom: 14 }}><Pix text="COMBINE RESULTS" px={narrow ? 3 : 4} color="#ffb300" shadow="#3a2200" /></div>
        <div style={panel}>
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <div style={{ background: "#0877b4", boxShadow: "0 0 0 2px #182c46", flex: "none" }}><PlayerSprite app={look} kind="portrait" height={narrow ? 64 : 88} /></div>
            <div style={{ flex: 1, minWidth: 0 }}><div style={{ fontWeight: 900, fontSize: 21, color: INK }}>{name}</div><div style={{ fontFamily: SERIF, fontSize: 15, color: "#555" }}>{CAREER_POS[key].label}</div></div>
            <div style={{ textAlign: "center" }}><div style={{ fontWeight: 700, fontSize: 11, color: "#666" }}>OVERALL</div><div style={{ ...GOLD, fontSize: 32 }}>{ovr}</div></div>
          </div>
          <div style={{ marginTop: 12 }}>
            {rows.map(([lbl, k, f, low]) => { const v = combine[k], a = avg[k], better = low ? v < a : v > a; return (
              <div key={k} style={{ display: "flex", alignItems: "baseline", gap: 10, padding: "7px 2px", borderBottom: "2px solid #e4e4dc" }}>
                <span style={{ flex: 1, fontWeight: 700, fontSize: 15, color: INK }}>{lbl}</span>
                <span style={{ fontWeight: 900, fontSize: 17, color: better ? "#15803d" : "#b91c1c", fontVariantNumeric: "tabular-nums" }}>{f(v)}</span>
                <span style={{ fontFamily: SERIF, fontSize: 13, color: "#777", width: narrow ? 72 : 90, textAlign: "right" }}>avg {f(a)}</span>
              </div>); })}
            <div style={{ display: "flex", alignItems: "baseline", gap: 10, padding: "7px 2px" }}><span style={{ flex: 1, fontWeight: 700, fontSize: 15, color: INK }}>Position drill</span><span style={{ fontWeight: 900, fontSize: 17, color: INK }}>{Math.round((drills.skill ?? 0) * 100)} / 100</span></div>
          </div>
          <div style={{ marginTop: 12, padding: "10px 12px", background: "#fffbe6", boxShadow: "inset 0 0 0 3px #f2d16b" }}>
            <div style={{ fontWeight: 900, fontSize: 18, color: INK }}>{gradeLabel(grade)}</div>
            <div style={{ fontFamily: SERIF, fontSize: 15, color: "#444", marginTop: 2 }}>{projection(grade)}</div>
          </div>
        </div>
        {buttons(<Btn key="d" onClick={() => { setSpot(draftFromGrade(grade)); setStep("draft"); }}>Go to the draft</Btn>)}
      </div></div>);
  }

  // ---- step 5: draft day ----
  if (step === "draft" && spot) {
    const team = TEAMS[spot.team];
    return (
      <div className="ez" style={page}><div style={{ width: "100%", maxWidth: 620, textAlign: "center" }}>
        <div style={{ display: "flex", justifyContent: "center", marginBottom: 10 }}><Pix text="DRAFT DAY" px={narrow ? 4 : 5} color="#ffb300" shadow="#3a2200" /></div>
        <div style={{ ...H, fontSize: narrow ? 16 : 18, marginBottom: 18 }}>{spot.undrafted ? "UNDRAFTED FREE AGENT" : `ROUND ${spot.rd} - PICK ${spot.overall}`}</div>
        <div style={panel}>
          <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "center", gap: narrow ? 14 : 24 }}>
            <img src={`${BASE}logos/${team.ab}.png`} alt={team.name} width={narrow ? 84 : 110} height={narrow ? 84 : 110} style={{ objectFit: "contain", imageRendering: "pixelated", marginBottom: 10 }} />
            <PlayerSprite app={look} colors={teamColors(team)} height={narrow ? 192 : 256} alt={`${name} in ${team.name} colours`} />
          </div>
          <div style={{ fontFamily: SERIF, fontSize: narrow ? 17 : 20, lineHeight: 1.5, color: "#1d1d1d", marginTop: 10 }}>
            {spot.undrafted ? <>Seven rounds and nobody called your name. Then the phone rings: the <b>{team.city} {team.name}</b> sign</> : <>With the {nth(spot.num)} pick in the {ORD[spot.rd]} round, the <b>{team.city} {team.name}</b> select</>}
          </div>
          <div style={{ fontWeight: 900, fontSize: narrow ? 27 : 33, color: INK, margin: "6px 0 2px" }}>{name}</div>
          <div style={{ fontWeight: 700, fontSize: 16, color: "#555" }}>{CAREER_POS[key].label} · #{jersey}</div>
          <div style={{ display: "flex", justifyContent: "center", gap: 18, marginTop: 14 }}>
            <div><div style={{ fontWeight: 700, fontSize: 12, color: "#666" }}>OVERALL</div><div style={{ ...GOLD, fontSize: 32 }}>{ovr}</div></div>
            <div><div style={{ fontWeight: 700, fontSize: 12, color: "#666" }}>LEVEL</div><div style={{ ...GOLD, fontSize: 32 }}>1</div></div>
          </div>
          <div style={{ fontFamily: SERIF, fontSize: 15, color: "#444", marginTop: 10, lineHeight: 1.45 }}>
            {spot.undrafted ? "Nobody's handing you anything. Make the roster, then make plays." : spot.rd <= 2 ? "A high pick: they'll expect you to play early." : spot.rd <= 4 ? "A mid-round pick with a chance to earn snaps." : "A late-round flyer. Earn it."} Make plays to earn XP, level up, and win the job.
          </div>
        </div>
        {buttons(<Btn key="s" onClick={() => onStart({ name, key, spot, look, num: jersey, combine, ovr, grade })}>Start my career</Btn>)}
      </div></div>);
  }

  // ---- steps 1 and 2: who you are and what you look like (the V4.1 character creator) ----
  if (narrow) return (
    <div className="ez" style={{ height: "100dvh", background: BLUE, fontFamily: SANS, padding: "calc(8px + env(safe-area-inset-top)) 10px calc(8px + env(safe-area-inset-bottom))", display: "flex", flexDirection: "column", overflow: "hidden" }}>
      {short !== "tiny" && <div style={{ display: "flex", justifyContent: "center", marginBottom: 8, flex: "none" }}><Pix text="CREATE YOUR PLAYER" px={2} color="#ffb300" shadow="#3a2200" /></div>}
      <CareerDesigner compact short={short} app={look} setApp={setApp} first={first} setFirst={setFirst} last={last} setLast={setLast} num={num} setNum={setNum} posKey={key} setPosKey={setKey}
        footer={<div style={{ display: "flex", gap: 8, marginTop: 8, flex: "none" }}>
          <Btn kind="dark" onClick={onBack} style={{ flex: "0 0 auto", padding: "12px 16px", fontSize: 16 }}>Back</Btn>
          <Btn onClick={() => setStep("combine")} disabled={!ok} style={{ flex: 1, padding: "12px 10px", fontSize: 16 }}>{ok ? "To the combine" : "Name him to go on"}</Btn>
        </div>} />
    </div>);
  return (
    <div className="ez" style={page}><div style={{ width: "100%", maxWidth: 1200 }}>
      <div style={{ display: "flex", justifyContent: "center", marginBottom: 8 }}><Pix text="CAREER MODE" px={narrow ? 4 : 5} color="#ffb300" shadow="#3a2200" /></div>
      <div style={{ ...H, fontSize: narrow ? 15 : 17, textAlign: "center", marginBottom: 16, lineHeight: 1.4 }}>Create your player. Then run the combine, get drafted, win rings, make the Hall of Fame.</div>
      <CareerDesigner app={look} setApp={setApp} first={first} setFirst={setFirst} last={last} setLast={setLast} num={num} setNum={setNum} posKey={key} setPosKey={setKey} wide={!narrow} />
      <div style={{ fontFamily: SERIF, fontSize: 15, color: "#dbe6ff", textAlign: "center", marginTop: 16, lineHeight: 1.45 }}>Next: the NFL Combine. Your drills decide your starting rating and where you go in the draft.</div>
      {buttons(<Btn key="c" onClick={() => setStep("combine")} disabled={!ok}>To the combine</Btn>, <Btn key="b" kind="dark" onClick={onBack}>Back</Btn>)}
    </div></div>);
}
