// Career Mode, step one: who you are and what you play, then draft day: the pick that decides where your
// career begins. Drawn in Easy Mode's look (royal blue, chunky pixel lettering, gold numbers).
import React, { useMemo, useState } from "react";
import { MOBILE } from "./mobile.js";
import { CAREER_POS, CAREER_KEYS, draftSpot } from "./career.js";
import { pixText, pixWidth } from "./arcade/pixfont.js";

const SANS = '"Segoe UI", "Open Sans", system-ui, sans-serif';
const BLUE = "#1d4ed8", DEEP = "#0b2a8f";
const H = { fontFamily: SANS, fontWeight: 800, color: "#fff", textShadow: "2px 2px 0 #0a1f6b" };
const GOLD = { fontFamily: SANS, fontWeight: 800, color: "#ffb300", textShadow: "2px 2px 0 #3a2200" };
const BASE = import.meta.env?.BASE_URL ?? "/";
const ORD = ["", "first", "second", "third", "fourth", "fifth", "sixth", "seventh"];

// a line of pixel lettering, drawn once into a canvas
function Pix({ text, px = 3, color = "#fff", shadow = "#0a1f6b" }) {
  const ref = React.useRef(null), w = pixWidth(text, px) + px, h = px * 8;
  React.useEffect(() => { const c = ref.current; if (!c) return; const x = c.getContext("2d"); x.clearRect(0, 0, w, h); if (shadow) pixText(x, text, px, px, px, shadow); pixText(x, text, 0, 0, px, color); }, [text, px, color, shadow, w, h]);
  return <canvas ref={ref} width={w} height={h} aria-label={text} role="img" style={{ display: "block", imageRendering: "pixelated" }} />;
}
const Btn = ({ children, onClick, disabled, kind = "gold", style }) => (
  <button className="ez-btn" onClick={onClick} disabled={disabled} style={{ fontFamily: SANS, fontWeight: 800, fontSize: 18, padding: "14px 26px", border: 0, cursor: disabled ? "default" : "pointer", opacity: disabled ? 0.55 : 1,
    background: kind === "gold" ? "#ffb300" : kind === "dark" ? "#0b1d63" : "#fff", color: kind === "gold" ? "#1a1000" : kind === "dark" ? "#fff" : DEEP, boxShadow: kind === "gold" ? "0 4px 0 #8a5a00" : kind === "dark" ? "0 4px 0 #050d33" : "0 4px 0 #9fb2e8", ...style }}>{children}</button>);

export default function CareerCreate({ TEAMS, onStart, onBack }) {
  const [first, setFirst] = useState(""), [last, setLast] = useState(""), [key, setKey] = useState("QB");
  const [spot, setSpot] = useState(null);
  const name = `${first.trim()} ${last.trim()}`.trim();
  const ok = first.trim().length >= 1 && last.trim().length >= 2;
  const team = spot ? TEAMS[spot.team] : null;
  const roll = () => setSpot(draftSpot());
  const field = { fontFamily: SANS, fontWeight: 700, fontSize: 18, padding: "12px 14px", border: 0, outline: "none", width: "100%", boxShadow: "inset 0 0 0 3px #9fb2e8", color: "#151515", background: "#fff" };
  const page = { minHeight: "var(--vh, 100vh)", background: BLUE, fontFamily: SANS, padding: MOBILE ? "calc(16px + env(safe-area-inset-top)) 14px 28px" : "36px 24px", display: "flex", justifyContent: "center" };
  const panel = { width: "100%", maxWidth: 640, background: "#fff", boxShadow: "0 0 0 4px #0b2a8f, 8px 8px 0 4px #0a1f6b", padding: MOBILE ? "18px 14px" : "26px 28px" };
  const tag = useMemo(() => (spot ? `ROUND ${spot.rd} - PICK ${spot.overall}` : ""), [spot]);

  if (spot && team) return (
    <div className="ez" style={page}>
      <div style={{ width: "100%", maxWidth: 640, textAlign: "center" }}>
        <div style={{ display: "flex", justifyContent: "center", marginBottom: 10 }}><Pix text="DRAFT DAY" px={MOBILE ? 4 : 5} color="#ffb300" shadow="#3a2200" /></div>
        <div style={{ ...H, fontSize: MOBILE ? 16 : 18, marginBottom: 18 }}>{tag}</div>
        <div style={panel}>
          <img src={`${BASE}logos/${team.ab}.png`} alt={team.name} width={MOBILE ? 96 : 120} height={MOBILE ? 96 : 120} style={{ objectFit: "contain", imageRendering: "pixelated" }} />
          <div style={{ fontFamily: 'Georgia, "Times New Roman", serif', fontSize: MOBILE ? 18 : 21, lineHeight: 1.5, color: "#1d1d1d", marginTop: 10 }}>
            With the {spot.num}{["th", "st", "nd", "rd"][(spot.num % 100 > 10 && spot.num % 100 < 14) ? 0 : Math.min(spot.num % 10, 4) % 4] || "th"} pick in the {ORD[spot.rd]} round, the <b>{team.city} {team.name}</b> select
          </div>
          <div style={{ fontFamily: SANS, fontWeight: 900, fontSize: MOBILE ? 28 : 34, color: "#151515", margin: "8px 0 2px" }}>{name}</div>
          <div style={{ fontFamily: SANS, fontWeight: 700, fontSize: 16, color: "#555" }}>{CAREER_POS[key].label}</div>
          <div style={{ display: "flex", justifyContent: "center", gap: 18, marginTop: 16 }}>
            <div><div style={{ fontFamily: SANS, fontWeight: 700, fontSize: 12, color: "#666", textTransform: "uppercase" }}>Overall</div><div style={{ ...GOLD, fontSize: 32 }}>{spot.ovr}</div></div>
            <div><div style={{ fontFamily: SANS, fontWeight: 700, fontSize: 12, color: "#666", textTransform: "uppercase" }}>Level</div><div style={{ ...GOLD, fontSize: 32 }}>1</div></div>
          </div>
          <div style={{ fontFamily: 'Georgia, "Times New Roman", serif', fontSize: 15, color: "#444", marginTop: 12, lineHeight: 1.45 }}>
            {spot.rd <= 2 ? "A high pick: they'll expect you to play early." : spot.rd <= 4 ? "A mid-round pick with a chance to earn snaps." : "A late-round flyer. Nobody's handing you anything: earn it."}
            {" "}Make plays to earn XP, level up, and win the job.
          </div>
        </div>
        <div style={{ display: "flex", justifyContent: "center", gap: 12, marginTop: 22, flexWrap: "wrap" }}>
          <Btn onClick={() => onStart({ name, key, spot })}>Start my career</Btn>
          <Btn kind="dark" onClick={() => setSpot(null)}>Back</Btn>
        </div>
      </div>
    </div>);

  return (
    <div className="ez" style={page}>
      <div style={{ width: "100%", maxWidth: 640 }}>
        <div style={{ display: "flex", justifyContent: "center", marginBottom: 8 }}><Pix text="CAREER MODE" px={MOBILE ? 4 : 5} color="#ffb300" shadow="#3a2200" /></div>
        <div style={{ ...H, fontSize: MOBILE ? 15 : 17, textAlign: "center", marginBottom: 18, lineHeight: 1.4 }}>One player. One career. Get drafted, earn your snaps, win rings, and make the Hall of Fame.</div>
        <div style={panel}>
          <div style={{ fontFamily: SANS, fontWeight: 800, fontSize: 15, color: "#151515", marginBottom: 6 }}>Your name</div>
          <div style={{ display: "flex", gap: 10, flexWrap: MOBILE ? "wrap" : "nowrap" }}>
            <input aria-label="First name" placeholder="First" maxLength={14} value={first} onChange={(e) => setFirst(e.target.value.replace(/[^A-Za-z' .-]/g, ""))} style={field} />
            <input aria-label="Last name" placeholder="Last" maxLength={16} value={last} onChange={(e) => setLast(e.target.value.replace(/[^A-Za-z' .-]/g, ""))} style={field} />
          </div>
          <div style={{ fontFamily: SANS, fontWeight: 800, fontSize: 15, color: "#151515", margin: "18px 0 8px" }}>Your position</div>
          <div role="radiogroup" aria-label="Position" style={{ display: "grid", gridTemplateColumns: MOBILE ? "repeat(2, minmax(0,1fr))" : "repeat(3, minmax(0,1fr))", gap: 10 }}>
            {CAREER_KEYS.map((k) => { const on = k === key; return (
              <button key={k} role="radio" aria-checked={on} className="ez-btn" onClick={() => setKey(k)} style={{ fontFamily: SANS, border: 0, cursor: "pointer", padding: "12px 8px", textAlign: "center",
                background: on ? BLUE : "#eef3ff", color: on ? "#fff" : "#151515", boxShadow: on ? "0 4px 0 #0a1f6b" : "inset 0 0 0 3px #c9d6f5" }}>
                <div style={{ fontWeight: 900, fontSize: 22 }}>{k}</div>
                <div style={{ fontWeight: 700, fontSize: 13, opacity: 0.85 }}>{CAREER_POS[k].label}</div>
              </button>); })}
          </div>
          <div style={{ fontFamily: 'Georgia, "Times New Roman", serif', fontSize: 15, color: "#444", marginTop: 16, lineHeight: 1.45 }}>
            You start as a rookie with a low rating. The draft decides your team: you stay there unless you're traded or ask out.
          </div>
        </div>
        <div style={{ display: "flex", justifyContent: "center", gap: 12, marginTop: 22, flexWrap: "wrap" }}>
          <Btn onClick={roll} disabled={!ok}>Enter the draft</Btn>
          <Btn kind="dark" onClick={onBack}>Back</Btn>
        </div>
      </div>
    </div>);
}
