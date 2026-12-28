// Career Mode, before anything else: the rules this career plays by, said out loud. Two choices on ticket
// stubs (the difficulty on the field, and injuries on or off), then on to building your player. Both stay
// as chosen for the whole career.
import React, { useState } from "react";
import { MOBILE } from "./mobile.js";
import { SANS, SERIF, BLUE, INK, Pix, Btn } from "./careerUI.jsx";

export const CAREER_DIFFS = [
  ["rookie", "EASY", "Open receivers, a slow pass rush, and defenders who miss tackles. Learn the timing."],
  ["pro", "MEDIUM", "A fair fight. Coverage as the ratings say, a little room after the catch."],
  ["allpro", "HARD", "The league as it plays. Tight coverage, a quick rush, and every yard after contact is earned."],
];
const INJ = [
  [true, "ON", "Players get hurt like they do in the NFL, you too: day-to-day, out for weeks, now and then the season."],
  [false, "OFF", "Nobody gets hurt, you or anyone in the league. Every week you're healthy and ready."],
];

// one ticket: a stub on the left (perforated off the body) with its mark, the body with the name and the fine print
function Ticket({ on, stub, title, note, onClick, tiny, xs }) {
  const paper = on ? "#fff6d6" : "#f4f1e6", edge = on ? "#ffb300" : "#9fb2e8", stubBg = on ? "#ffb300" : "#d8deef";
  // (the two notches where the stub tears off: half-circles bitten out of the top and bottom edges)
  const notch = `radial-gradient(circle at 0 0, ${BLUE} 7px, transparent 7.5px), radial-gradient(circle at 0 100%, ${BLUE} 7px, transparent 7.5px)`;
  return (
    <button type="button" aria-pressed={on} onClick={onClick} className="ez-btn"
      style={{ display: "flex", alignItems: "stretch", width: "100%", padding: 0, border: 0, cursor: "pointer", background: "transparent", textAlign: "left", filter: on ? "drop-shadow(4px 4px 0 #0a1f6b)" : "drop-shadow(3px 3px 0 #0a1f6b)", transform: on ? "translate(-1px,-1px)" : "none" }}>
      <div style={{ flex: "none", width: tiny ? 62 : 76, display: "flex", alignItems: "center", justifyContent: "center", background: stubBg, boxShadow: `inset 3px 0 0 ${edge}, inset 0 3px 0 ${edge}, inset 0 -3px 0 ${edge}` }}>
        <Pix text={stub} px={tiny ? 2 : 3} color={on ? "#2a1a00" : "#4b5a86"} shadow={on ? "#fff3c4" : "#eef2ff"} />
      </div>
      <div style={{ flex: 1, minWidth: 0, position: "relative", padding: xs ? "5px 10px 6px 14px" : tiny ? "7px 12px 8px 16px" : "11px 14px 11px 18px", background: `${notch}, ${paper}`, boxShadow: `inset -3px 0 0 ${edge}, inset 0 3px 0 ${edge}, inset 0 -3px 0 ${edge}` }}>
        {/* the perforation: a dashed line down the tear */}
        <div style={{ position: "absolute", left: 0, top: 8, bottom: 8, borderLeft: `3px dashed ${on ? "#c98a00" : "#a9b4d0"}` }} />
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
          <span style={{ fontFamily: SANS, fontWeight: 900, fontSize: xs ? 15 : tiny ? 17 : 19, color: INK, letterSpacing: 0.5 }}>{title}</span>
          {on && <span style={{ fontFamily: SANS, fontWeight: 900, fontSize: 11, letterSpacing: 1.5, color: "#7a4d00", padding: "2px 6px", boxShadow: "inset 0 0 0 2px #c98a00" }}>ADMIT ONE</span>}
        </div>
        <div style={{ fontFamily: SERIF, fontSize: xs ? 12.5 : tiny ? 13.5 : 14.5, color: "#444", lineHeight: xs ? 1.25 : 1.3, marginTop: 2 }}>{note}</div>
      </div>
    </button>
  );
}

export default function CareerSetup({ onNext, onBack }) {
  const [diff, setDiff] = useState("allpro"), [inj, setInj] = useState(true);
  const narrow = MOBILE || (typeof window !== "undefined" && window.innerWidth < 760);
  const xs = typeof window !== "undefined" && window.innerHeight < 700, tiny = narrow || xs; // (a phone: the tighter tickets, so the page fits with no scrolling; xs, an SE: tighter still)
  const head = (n, label) => <div style={{ display: "flex", alignItems: "center", gap: 10, margin: xs ? "9px 0 6px" : tiny ? "12px 0 7px" : "18px 0 9px" }}><Pix text={`${n}`} px={tiny ? 2 : 3} color="#ffb300" shadow="#3a2200" /><Pix text={label} px={tiny ? 2 : 3} color="#fff" shadow="#0a1f6b" /></div>;
  return (
    <div className="ez" style={{ minHeight: "var(--vh, 100vh)", background: BLUE, fontFamily: SANS, padding: narrow ? "calc(14px + env(safe-area-inset-top)) 14px calc(16px + env(safe-area-inset-bottom))" : "36px 24px", display: "flex", justifyContent: "center", alignItems: tiny ? "center" : "flex-start", boxSizing: "border-box" }}>
      <div style={{ width: "100%", maxWidth: 520, display: "flex", flexDirection: "column" }}>
        <div style={{ textAlign: "center", marginTop: tiny ? 2 : 8 }}>
          <div style={{ display: "flex", justifyContent: "center" }}><Pix text="NEW CAREER" px={xs ? 3 : 4} color="#ffb300" shadow="#3a2200" /></div>
          <div style={{ fontFamily: SERIF, fontSize: tiny ? 14 : 16, color: "#dbe4ff", marginTop: 6, lineHeight: 1.4 }}>The rules your career plays by, for the whole career.</div>
        </div>
        {head(1, "DIFFICULTY")}
        <div style={{ display: "grid", gap: xs ? 6 : tiny ? 8 : 10 }}>
          {CAREER_DIFFS.map(([k, name, note]) => <Ticket key={k} tiny={tiny} xs={xs} on={diff === k} stub={name[0]} title={name} note={note} onClick={() => setDiff(k)} />)}
        </div>
        {head(2, "INJURIES")}
        <div style={{ display: "grid", gap: xs ? 6 : tiny ? 8 : 10 }}>
          {INJ.map(([v, name, note]) => <Ticket key={name} tiny={tiny} xs={xs} on={inj === v} stub={name} title={`INJURIES ${name}`} note={note} onClick={() => setInj(v)} />)}
        </div>
        <div style={{ display: "flex", gap: 10, marginTop: xs ? 10 : tiny ? 14 : 22 }}>
          <Btn kind="dark" onClick={onBack} style={{ flex: "0 0 auto" }}>Back</Btn>
          <Btn onClick={() => onNext({ diff, inj })} style={{ flex: 1 }}>Build your player</Btn>
        </div>
      </div>
    </div>
  );
}
