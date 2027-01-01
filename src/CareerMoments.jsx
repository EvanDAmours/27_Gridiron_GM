// Career Mode's big moments, in Easy Mode's look: a milestone (his first touchdown, a 1,000-yard season,
// a Pro Bowl) gets its own card the week it happens; and when he retires, he steps up to the podium for
// his farewell press conference and picks what he says.
import React, { useState } from "react";
import { MOBILE } from "./mobile.js";
import { milestoneLabel, presserLines, perkText } from "./career.js";
import { CAMPS, campOf, campScale, staffCamp } from "./careerCamp.js";
import { offerText, effectLine } from "./careerMentor.js";
import { PA_LABELS } from "./ui.jsx";
import { appearanceFrom, teamColors } from "./careerAppearance.js";
import { spriteURL } from "./proSprite.js";
import PixelLogo from "./PixelLogo.jsx";
import { SANS, SERIF, INK, Pix, Btn } from "./careerUI.jsx";

const CSS = `@keyframes ggmSpark { 0%, 100% { opacity: 0 } 50% { opacity: 1 } }
@keyframes ggmFlash { 0%, 92%, 100% { opacity: 0 } 94% { opacity: 1 } }
@keyframes ggmPop { from { transform: scale(.6); opacity: 0 } to { transform: scale(1); opacity: 1 } }`;

const FLAVOR = {
  debut: "His first snap in the league. The first of many.",
  td1: "Into the end zone for the first time. Keep that ball.",
  sack1: "He got home for the first time. That quarterback will remember his name.",
  int1: "His first pick: off the quarterback's hands and into his.",
  starter: "The job is his. Now keep it.",
  pass4k: "Four thousand yards through the air. Elite company.",
  rush1k: "The thousand-yard club. One of the best backs in the league.",
  rec1k: "The thousand-yard club. Defenses know where he lines up now.",
  sacks10: "Double digits. Offensive coordinators game-plan around him now.",
  tkl100: "A hundred tackles. Everywhere, every snap.",
  td50: "Fifty trips to the end zone.",
  gp100: "A hundred games. Durable and dependable.",
  pb: "A Pro Bowler. The league noticed.",
  ap1: "First-team All-Pro: the best at his position this season.",
  ring: "A Super Bowl champion. Forever.",
  rings3: "Three rings. That's a dynasty.",
  mvp: "The league's Most Valuable Player.",
  hof: "A Hall of Fame résumé. Canton is watching.",
};
const sparks = (n, color) => Array.from({ length: n }, (_, i) => (
  <span key={i} style={{ position: "absolute", left: `${(i * 37 + 11) % 92 + 4}%`, top: `${(i * 53 + 7) % 80 + 6}%`, width: 6, height: 6, background: color, animation: `ggmSpark .8s steps(2) ${(i * 0.13) % 0.8}s infinite` }} />));

// ---- a milestone, the week he passes it ----
export function MilestoneMoment({ career, moment, more = 0, team, num, onClose }) {
  const narrow = MOBILE || (typeof window !== "undefined" && window.innerWidth < 760);
  const url = spriteURL(appearanceFrom(career.look, { name: career.name, number: num ?? 0, position: career.key }), teamColors(team), "full", 1);
  const big = moment.big || ["ring", "rings3", "mvp", "ap1", "hof"].includes(moment.id);
  return (
    <div role="dialog" aria-label="Milestone" style={{ position: "fixed", inset: 0, zIndex: 80, background: "#000b", display: "flex", alignItems: "center", justifyContent: "center", padding: 14 }}>
      <style>{CSS}</style>
      <div style={{ width: "100%", maxWidth: 420, background: "#fff", boxShadow: "0 0 0 4px #0b2a8f, 8px 8px 0 4px #0a1f6b", animation: "ggmPop .25s steps(4) both", fontFamily: SANS }}>
        <div style={{ position: "relative", overflow: "hidden", background: team?.clr || "#1d4ed8", padding: narrow ? "12px 10px 8px" : "16px 14px 10px", display: "flex", flexDirection: "column", alignItems: "center", gap: 8, boxShadow: "inset 0 -4px 0 #0006" }}>
          {sparks(big ? 14 : 8, "#ffd166")}
          <Pix text={moment.id === "legacy" ? "RECORD BOOK" : big ? "HISTORY" : "MILESTONE"} px={narrow ? 3 : 4} color="#ffd166" shadow="#3a2200" />
          {url && <img src={url} alt={career.name} width={narrow ? 64 : 80} height={narrow ? 128 : 160} style={{ imageRendering: "pixelated", position: "relative" }} />}
        </div>
        <div style={{ padding: narrow ? "12px 14px 16px" : "14px 20px 18px", textAlign: "center" }}>
          <div style={{ fontWeight: 900, fontSize: narrow ? 22 : 25, color: INK, lineHeight: 1.15 }}>{moment.text || milestoneLabel(moment.id)}</div>
          <div style={{ fontWeight: 700, fontSize: 13, color: "#666", marginTop: 4 }}>{career.name} · {moment.yr}{team ? ` · ${team.city} ${team.name}` : ""}</div>
          <div style={{ fontFamily: SERIF, fontSize: 15, color: "#333", marginTop: 8, lineHeight: 1.4 }}>{FLAVOR[moment.id] || (moment.id === "legacy" ? (big ? "A name the league will remember. This one goes in the history books." : "His name is in the club's record book now.") : "Another mark in the record book.")}</div>
          <div style={{ marginTop: 14 }}><Btn onClick={onClose}>{more ? `Next (${more} more)` : "Continue"}</Btn></div>
        </div>
      </div>
    </div>);
}

// ---- the retirement press conference ----
export function PressConference({ career, champs, team, num, onDone }) {
  const narrow = MOBILE || (typeof window !== "undefined" && window.innerWidth < 760);
  const [said, setSaid] = useState([]), step = said.length, L = presserLines(career, champs);
  const url = spriteURL(appearanceFrom(career.look, { name: career.name, number: num ?? 0, position: career.key }), teamColors(team), "full", 1);
  /* (a short screen, a phone held sideways: a shallower stage so every answer fits without scrolling) */
  const vh = typeof window !== "undefined" ? window.innerHeight : 800, short = vh < 520, tight = vh < 420;
  const H = vh < 390 ? 54 : tight ? 76 : short ? 110 : narrow ? 196 : 250, sw = vh < 390 ? 25 : tight ? 34 : short ? 42 : narrow ? 76 : 96;
  const pick = (a) => { const s = [...said, a]; if (s.length >= 2) onDone(s); else setSaid(s); };
  return (
    <div style={{ fontFamily: SANS }}>
      <style>{CSS}</style>
      {/* the stage: his club's backdrop, the podium and the microphones, the cameras going off */}
      <div style={{ position: "relative", height: H, overflow: "hidden", background: team?.clr || "#1d4ed8", boxShadow: "inset 0 0 0 4px #111" }}>
        <div style={{ position: "absolute", inset: 0, display: "grid", gridTemplateColumns: "repeat(6, 1fr)", gridAutoRows: H / 3, opacity: 0.35 }}>
          {Array.from({ length: 18 }, (_, i) => <div key={i} style={{ display: "flex", alignItems: "center", justifyContent: "center" }}><PixelLogo ab={team?.ab} size={narrow ? 30 : 40} /></div>)}
        </div>
        <div style={{ position: "absolute", left: short ? 12 : 0, right: short ? "auto" : 0, top: short ? 10 : 8, display: "flex", justifyContent: "center" }}><Pix text="FAREWELL" px={short || narrow ? 3 : 4} color="#fff" shadow="#000" /></div>
        {url && <img src={url} alt={career.name} width={sw} height={sw * 2} style={{ position: "absolute", left: "50%", marginLeft: -sw / 2, bottom: H * 0.06, imageRendering: "pixelated" }} />}
        {/* the microphones, then the podium in front of him */}
        {vh >= 390 && [-22, -8, 6, 20].map((dx, i) => <div key={i} style={{ position: "absolute", left: `calc(50% + ${dx}px)`, bottom: H * 0.38 - 2, width: 4, height: 20, background: "#333", zIndex: 2, boxShadow: "-2px -8px 0 2px #1b1b1b" }} />)}
        <div style={{ position: "absolute", left: "50%", width: narrow ? 120 : 150, marginLeft: narrow ? -60 : -75, bottom: 0, height: H * 0.38, background: "#5a3a1e", boxShadow: "inset 0 6px 0 #7a5230, inset 0 0 0 3px #2b1a0b", display: "flex", alignItems: "center", justifyContent: "center" }}>
          <PixelLogo ab={team?.ab} size={narrow ? 34 : 44} />
        </div>
        {[[6, 30], [84, 40], [14, 70], [90, 72], [30, 86], [70, 84]].map(([x, y], i) => <span key={i} style={{ position: "absolute", left: `${x}%`, top: `${y}%`, width: 10, height: 10, background: "#fff", boxShadow: "0 0 12px 6px #fffa", animation: `ggmFlash ${1.7 + i * 0.37}s steps(1) ${i * 0.29}s infinite` }} />)}
      </div>
      {/* the question, and what he says */}
      <div style={{ background: "#fffdf2", boxShadow: "inset 0 0 0 4px #d6cc9c", padding: short ? "8px 12px 10px" : narrow ? "12px 12px 14px" : "16px 20px 18px" }}>
        <div style={{ fontWeight: 700, fontSize: 12, letterSpacing: 1, color: "#666" }}>{career.name.toUpperCase()} RETIRES · QUESTION {step + 1} OF 2</div>
        <div style={{ fontFamily: SERIF, fontWeight: 700, fontSize: narrow ? 18 : 20, color: INK, margin: short ? "4px 0 6px" : "6px 0 10px", lineHeight: 1.3 }}>"{L.q[step]}"</div>
        <div style={{ display: "flex", flexDirection: "column", gap: tight ? 4 : short ? 6 : 8 }}>
          {L.a[step].map((a) => <button key={a} type="button" className="ez-btn" onClick={() => pick(a)} style={{ textAlign: "left", fontFamily: SERIF, fontSize: tight ? 14 : narrow ? 15 : 16, lineHeight: tight ? 1.25 : 1.35, color: INK, background: "#fff", border: 0, padding: tight ? "4px 10px" : short ? "6px 11px" : narrow ? "9px 11px" : "11px 14px", cursor: "pointer", boxShadow: "inset 0 0 0 3px #1d4ed8, 3px 3px 0 #0a1f6b" }}>{a}</button>)}
        </div>
      </div>
    </div>);
}

// ---- the general manager's office: an aging player is sat down once an off-season ----
// The front office thinks it's time, but it's his call: hang them up now, or one more season, his last.
export function GmOffice({ career, team, num, age, seasons = 0, rings = 0, onRetire, onFinal }) {
  const narrow = MOBILE || (typeof window !== "undefined" && window.innerWidth < 760);
  const url = spriteURL(appearanceFrom(career.look, { name: career.name, number: num ?? 0, position: career.key }), teamColors(team), "full", 1);
  const first = String(career.name || "").split(" ")[0];
  const clr = team?.clr || "#1d4ed8", ac = team?.ac || "#ffd166";
  return (
    <div role="dialog" aria-label="The general manager's office" style={{ position: "fixed", inset: 0, zIndex: 80, background: "#000c", display: "flex", alignItems: "center", justifyContent: "center", padding: 14 }}>
      <style>{CSS}</style>
      <div style={{ width: "100%", maxWidth: 460, background: "#fff", boxShadow: "0 0 0 4px #111, 8px 8px 0 4px #0a1f6b", animation: "ggmPop .25s steps(4) both", fontFamily: SANS }}>
        {/* the office: wood-panel wall, the club's banner, a window, the desk with his nameplate, and him across from it */}
        <div style={{ position: "relative", overflow: "hidden", height: narrow ? 150 : 176, background: "repeating-linear-gradient(90deg, #6b4423 0 22px, #5c3a1e 22px 24px)", boxShadow: "inset 0 -4px 0 #111" }}>
          <div style={{ position: "absolute", left: 0, right: 0, top: 8, display: "flex", justifyContent: "center" }}><Pix text="THE GM'S OFFICE" px={narrow ? 3 : 4} color="#ffd166" shadow="#2a1a08" /></div>
          <div style={{ position: "absolute", left: 16, top: narrow ? 38 : 44, width: narrow ? 70 : 84, height: narrow ? 48 : 56, background: "linear-gradient(180deg, #7fb2ff 0 60%, #3f6fb5 60%)", boxShadow: "inset 0 0 0 4px #2a1a08" }}>
            <div style={{ position: "absolute", left: "50%", top: 4, bottom: 4, width: 4, marginLeft: -2, background: "#2a1a08" }} />
          </div>
          <div style={{ position: "absolute", right: 18, top: narrow ? 36 : 42, width: narrow ? 46 : 54, height: narrow ? 60 : 70, background: clr, boxShadow: `inset 0 0 0 3px ${ac}`, clipPath: "polygon(0 0, 100% 0, 100% 100%, 50% 82%, 0 100%)", display: "flex", justifyContent: "center", paddingTop: 8, boxSizing: "border-box" }}>
            <PixelLogo ab={team?.ab} size={narrow ? 28 : 34} />
          </div>
          {url && <img src={url} alt={career.name} width={narrow ? 48 : 56} height={narrow ? 96 : 112} style={{ imageRendering: "pixelated", position: "absolute", left: "50%", marginLeft: narrow ? -24 : -28, bottom: narrow ? 18 : 22 }} />}
          <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: narrow ? 34 : 40, background: "#3b2412", boxShadow: "inset 0 4px 0 #8a5a2b, inset 0 -4px 0 #111", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <span style={{ background: "#c9a227", color: "#2a1a08", fontWeight: 900, fontSize: narrow ? 10 : 11, letterSpacing: 1.5, padding: "3px 10px", boxShadow: "inset 0 0 0 2px #2a1a08" }}>GENERAL MANAGER</span>
          </div>
        </div>
        <div style={{ padding: narrow ? "12px 14px 14px" : "16px 20px 18px" }}>
          <div style={{ fontFamily: SERIF, fontSize: narrow ? 15 : 16, color: "#222", lineHeight: 1.45 }}>
            "Sit down, {first}. {seasons} season{seasons === 1 ? "" : "s"}{rings ? `, ${rings} ring${rings === 1 ? "" : "s"}` : ""}. You've had an incredible career, and this club is proud of every snap of it. At {age}, we think it would be best to hang it up now, on your own terms. But if you want one more season, we support you, and it will be your final season."
          </div>
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginTop: 14 }}>
            <Btn onClick={onRetire} style={{ flex: "1 1 160px" }}>Retire now</Btn>
            <Btn kind="dark" onClick={onFinal} style={{ flex: "1 1 160px" }}>One last season</Btn>
          </div>
        </div>
      </div>
    </div>);
}

// ---- his agent on the phone in camp: a case for a holdout, and the choice is yours ----
// call: career.agentCall ({ why: "pay" | "role", mkt, sal, ovr, role, result }). Before the choice it
// shows the pitch and two buttons; after, what came of it and Continue.
export function AgentCall({ career, call, team, num, agent, onHold, onReport, onClose }) {
  const narrow = MOBILE || (typeof window !== "undefined" && window.innerWidth < 760);
  const url = spriteURL(appearanceFrom(career.look, { name: career.name, number: num ?? 0, position: career.key }), teamColors(team), "full", 1);
  const first = String(career.name || "").split(" ")[0], r = call.result, me = String(agent || "").split(" ")[0], an = /^8/.test(String(call.ovr)) ? "an" : "a";
  const pitch = call.why === "pay"
    ? `"${first}, it's ${me}. You're ${an} ${call.ovr} making $${call.sal}M, and the market says $${call.mkt}M. It's the last year of your deal. Stay away from camp and they'll have to pay you. If they call our bluff, you sit out a few weeks and the staff won't love it. Your call."`
    : `"${first}, it's ${me}. You're ${an} ${call.ovr} and they've got you as a ${call.role || "backup"}. That's a waste. Stay away from camp until they promise you the job. If they call our bluff, you sit out a few weeks and the staff won't love it. Your call."`;
  return (
    <div role="dialog" aria-label="Your agent is calling" style={{ position: "fixed", inset: 0, zIndex: 80, background: "#000c", display: "flex", alignItems: "center", justifyContent: "center", padding: 14 }}>
      <style>{CSS}</style>
      <div style={{ width: "100%", maxWidth: 440, background: "#fff", boxShadow: "0 0 0 4px #111, 8px 8px 0 4px #0a1f6b", animation: "ggmPop .25s steps(4) both", fontFamily: SANS }}>
        <div style={{ position: "relative", overflow: "hidden", background: "#1f2937", padding: narrow ? "10px 10px 0" : "14px 14px 0", display: "flex", flexDirection: "column", alignItems: "center", gap: 6, boxShadow: "inset 0 -4px 0 #111" }}>
          <Pix text={r ? (r.ok === false ? "BLUFF CALLED" : r.ok ? "IT WORKED" : "IN CAMP") : "AGENT ON LINE 1"} px={narrow ? 3 : 4} color="#ffd166" shadow="#000" />
          <div style={{ display: "flex", alignItems: "flex-end", gap: 14 }}>
            {url && <img src={url} alt={career.name} width={narrow ? 48 : 56} height={narrow ? 96 : 112} style={{ imageRendering: "pixelated" }} />}
            {/* the phone, ringing: a chunky red handset on its cradle */}
            {!r && <div style={{ position: "relative", width: 44, height: 56, marginBottom: 12 }}>
              <div style={{ position: "absolute", left: 2, top: 18, width: 40, height: 38, background: "#b91c1c", boxShadow: "inset 0 0 0 3px #111" }} />
              <div style={{ position: "absolute", left: -2, top: 6, width: 48, height: 12, background: "#b91c1c", boxShadow: "inset 0 0 0 3px #111", animation: "ggmSpark .5s steps(2) infinite" }} />
              <div style={{ position: "absolute", left: 14, top: 28, width: 16, height: 16, background: "#111" }} />
            </div>}
          </div>
        </div>
        <div style={{ padding: narrow ? "12px 14px 14px" : "16px 20px 18px" }}>
          <div style={{ fontWeight: 700, fontSize: 13, color: "#666" }}>{agent}, his agent · {team ? `${team.city} ${team.name} camp` : "Training camp"}</div>
          <div style={{ fontFamily: SERIF, fontSize: narrow ? 15 : 16, color: "#222", lineHeight: 1.45, marginTop: 6 }}>{r ? r.text : pitch}</div>
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginTop: 14 }}>
            {r ? <Btn onClick={onClose} style={{ flex: "1 1 160px" }}>Continue</Btn> : <>
              <Btn onClick={onHold} style={{ flex: "1 1 160px" }}>Hold out</Btn>
              <Btn kind="dark" onClick={onReport} style={{ flex: "1 1 160px" }}>Report to camp</Btn>
            </>}
          </div>
        </div>
      </div>
    </div>);
}

// ---- the off-season program: when his season ends, how he spends the months before camp (careerCamp.js) ----
export function OffseasonPlan({ career, team, num, age, onPick }) {
  const narrow = MOBILE || (typeof window !== "undefined" && window.innerWidth < 760);
  const url = spriteURL(appearanceFrom(career.look, { name: career.name, number: num ?? 0, position: career.key }), teamColors(team), "full", 1);
  const first = String(career.name || "").split(" ")[0], s = campScale(age || 22), staff = staffCamp(age);
  const outlook = s >= 0.8 ? "He's young: a big summer can change his career." : s >= 0.5 ? "In his prime: a good summer still adds a step." : "The years are coming. The work slows them down, a little.";
  return (
    <div role="dialog" aria-label="His off-season program" style={{ position: "fixed", inset: 0, zIndex: 80, background: "#000c", display: "flex", alignItems: "center", justifyContent: "center", padding: 12 }}>
      <style>{CSS}</style>
      <div style={{ width: "100%", maxWidth: 520, maxHeight: "100%", display: "flex", flexDirection: "column", background: "#fff", boxShadow: "0 0 0 4px #111, 8px 8px 0 4px #0a1f6b", animation: "ggmPop .25s steps(4) both", fontFamily: SANS }}>
        <div style={{ background: "#14532d", padding: narrow ? "10px 12px 0" : "14px 16px 0", display: "flex", alignItems: "flex-end", gap: 12, boxShadow: "inset 0 -4px 0 #111", flex: "none" }}>
          {url && <img src={url} alt={career.name} width={narrow ? 40 : 48} height={narrow ? 80 : 96} style={{ imageRendering: "pixelated" }} />}
          <div style={{ paddingBottom: 10, minWidth: 0 }}>
            <Pix text="THE OFF-SEASON" px={narrow ? 3 : 4} color="#ffd166" shadow="#000" />
            <div style={{ fontFamily: SERIF, fontSize: 14, color: "#d1fae5", marginTop: 4, lineHeight: 1.3 }}>How does {first} spend it? {outlook}</div>
          </div>
        </div>
        <div style={{ padding: narrow ? 10 : 14, display: "grid", gridTemplateColumns: narrow ? "1fr" : "1fr 1fr", gap: 8, overflowY: "auto" }}>
          {CAMPS.map((c) => <button key={c.id} className="ez-btn" onClick={() => onPick(c.id)} style={{ textAlign: "left", border: 0, cursor: "pointer", background: "#f6f4ea", boxShadow: "inset 0 0 0 3px #111, 3px 3px 0 #0a1f6b", padding: narrow ? "8px 10px" : "10px 12px", color: INK, fontFamily: SANS }}>
            <div style={{ display: "flex", alignItems: "baseline", gap: 6 }}><span style={{ fontWeight: 900, fontSize: narrow ? 16 : 17 }}>{c.name}</span>{c.id === staff && <span style={{ fontSize: 11, fontWeight: 800, color: "#14532d", background: "#bbf7d0", padding: "1px 5px" }}>STAFF PICK</span>}</div>
            <div style={{ fontSize: 13, fontWeight: 700, color: "#1d4ed8", marginTop: 2, lineHeight: 1.3 }}>{c.grows}</div>
            {!narrow && <div style={{ fontFamily: SERIF, fontSize: 13, color: "#555", marginTop: 3, lineHeight: 1.35 }}>{c.line}</div>}
          </button>)}
        </div>
      </div>
    </div>);
}

// ---- the camp report: what the summer did ----
export function CampReport({ career, rep, team, num, onClose }) {
  const narrow = MOBILE || (typeof window !== "undefined" && window.innerWidth < 760);
  const url = spriteURL(appearanceFrom(career.look, { name: career.name, number: num ?? 0, position: career.key }), teamColors(team), "full", 1);
  const camp = campOf(rep.id), d = rep.ovr1 - rep.ovr0, first = String(career.name || "").split(" ")[0];
  const verdict = d >= 3 ? `${first} comes back a different player.` : d >= 1 ? `${first} comes back better.` : d === 0 ? (rep.eased ? `The rest did its job: ${first} holds his ground.` : `${first} holds his ground.`) : rep.eased ? `The years take a little, less than they would have.` : `The years take a little back.`;
  const lab = (k) => ({ spd: "Speed", acc: "Acceleration", agi: "Agility", str: "Strength", end: "Stamina", jmp: "Jumping" }[k] || PA_LABELS[k] || k);
  return (
    <div role="dialog" aria-label="Training camp report" style={{ position: "fixed", inset: 0, zIndex: 80, background: "#000c", display: "flex", alignItems: "center", justifyContent: "center", padding: 14 }}>
      <style>{CSS}</style>
      <div style={{ width: "100%", maxWidth: 440, background: "#fff", boxShadow: "0 0 0 4px #111, 8px 8px 0 4px #0a1f6b", animation: "ggmPop .25s steps(4) both", fontFamily: SANS }}>
        <div style={{ background: "#14532d", padding: narrow ? "10px 12px 0" : "14px 16px 0", display: "flex", alignItems: "flex-end", gap: 12, boxShadow: "inset 0 -4px 0 #111" }}>
          {url && <img src={url} alt={career.name} width={narrow ? 48 : 56} height={narrow ? 96 : 112} style={{ imageRendering: "pixelated" }} />}
          <div style={{ paddingBottom: 10, minWidth: 0, flex: 1 }}>
            <Pix text="CAMP REPORT" px={narrow ? 3 : 4} color="#ffd166" shadow="#000" />
            <div style={{ fontSize: 13, fontWeight: 700, color: "#d1fae5", marginTop: 4 }}>{camp?.name || "The off-season"} · age {rep.age}</div>
            <div style={{ display: "flex", alignItems: "baseline", gap: 8, marginTop: 4 }}>
              <span style={{ fontWeight: 900, fontSize: 24, color: "#fff" }}>{rep.ovr0}</span><span style={{ color: "#d1fae5", fontWeight: 900 }}>&rarr;</span>
              <span style={{ fontWeight: 900, fontSize: 30, color: "#ffd166" }}>{rep.ovr1}</span>
              <span style={{ fontWeight: 900, fontSize: 16, color: d > 0 ? "#86efac" : d < 0 ? "#fca5a5" : "#e5e7eb" }}>{d > 0 ? `+${d}` : d < 0 ? d : "even"}</span>
            </div>
          </div>
        </div>
        <div style={{ padding: narrow ? "12px 14px 14px" : "16px 20px 18px" }}>
          <div style={{ fontFamily: SERIF, fontSize: narrow ? 15 : 16, color: "#222", lineHeight: 1.45 }}>{verdict}{rep.heal ? " The injury healed better than anyone hoped." : ""}{rep.trust ? " The coaches noticed the hours in the film room." : ""}{rep.mentor ? ` A season with ${rep.mentor} shows in his reads.` : ""}</div>
          {rep.gains?.length > 0 && <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "4px 14px", marginTop: 10 }}>
            {rep.gains.map(([k, v]) => <div key={k} style={{ display: "flex", justifyContent: "space-between", fontSize: 14, fontWeight: 700, borderBottom: "2px solid #e8e3c8", padding: "2px 0" }}><span>{lab(k)}</span><span style={{ color: "#15803d" }}>+{v}</span></div>)}
          </div>}
          <div style={{ marginTop: 14 }}><Btn onClick={onClose} style={{ width: "100%" }}>Continue</Btn></div>
        </div>
      </div>
    </div>);
}

// ---- the veteran (careerMentor.js): his offer in camp, the moment mid-season, and what came of it ----
export function MentorCard({ career, m, beat = false, team, num, me, vetPic = null, onAct }) {
  const narrow = MOBILE || (typeof window !== "undefined" && window.innerWidth < 760);
  const url = spriteURL(appearanceFrom(career.look, { name: career.name, number: num ?? 0, position: career.key }), teamColors(team), "full", 1);
  const vf = String(m.name).split(" ")[0], mf = String(career.name || "").split(" ")[0];
  const mode = m.reply ? "reply" : beat ? "beat" : "offer";
  const title = mode === "offer" ? "THE VETERAN" : mode === "beat" ? (m.mood === "warm" ? "AFTER PRACTICE" : "THE COLD SHOULDER") : m.status === "feud" ? "LOCKER ROOM FIGHT" : m.status === "turned" ? "RESPECT" : "THE VETERAN";
  const body = mode === "reply" ? m.reply
    : mode === "offer" ? offerText({ name: m.name }, { name: career.name }, m.mood, m.again)
    : m.mood === "warm" ? `${vf} has kept his word all season. Six a.m. film, extra reps after practice, and a few things the coaches never told ${mf}.`
    : `${vf} hasn't said a word to ${mf} since camp. He breaks the huddle before ${mf} gets there, and the other veterans have noticed.`;
  const sub = `${m.name} · ${m.vetAge ? `${m.vetAge}, ` : ""}${m.vetOvr} OVR`;
  return (
    <div role="dialog" aria-label="The veteran" style={{ position: "fixed", inset: 0, zIndex: 80, background: "#000c", display: "flex", alignItems: "center", justifyContent: "center", padding: 14 }}>
      <style>{CSS}</style>
      <div style={{ width: "100%", maxWidth: 440, background: "#fff", boxShadow: "0 0 0 4px #111, 8px 8px 0 4px #0a1f6b", animation: "ggmPop .25s steps(4) both", fontFamily: SANS }}>
        <div style={{ background: m.status === "feud" ? "#7f1d1d" : "#1f2937", padding: narrow ? "10px 12px 0" : "14px 16px 0", display: "flex", flexDirection: "column", alignItems: "center", gap: 6, boxShadow: "inset 0 -4px 0 #111" }}>
          <Pix text={title} px={narrow ? 3 : 4} color="#ffd166" shadow="#000" />
          <div style={{ display: "flex", alignItems: "flex-end", gap: 16 }}>
            {url && <img src={url} alt={career.name} width={narrow ? 48 : 56} height={narrow ? 96 : 112} style={{ imageRendering: "pixelated" }} />}
            {vetPic && <div style={{ marginBottom: 8, boxShadow: "0 0 0 3px #111" }}>{vetPic}</div>}
          </div>
        </div>
        <div style={{ padding: narrow ? "12px 14px 14px" : "16px 20px 18px" }}>
          <div style={{ fontWeight: 700, fontSize: 13, color: "#666" }}>{sub}{m.mood && mode !== "offer" ? (m.status === "feud" ? " · a feud" : m.status === "turned" || m.mood === "warm" ? " · in his corner" : " · cold") : ""}</div>
          <div style={{ fontFamily: SERIF, fontSize: narrow ? 15 : 16, color: "#222", lineHeight: 1.45, marginTop: 6 }}>{body}</div>
          {mode === "offer" && <div style={{ fontSize: 13, color: "#555", marginTop: 6 }}>Midseason decides it. If the work takes, his reads and technique go up right then. If it turns into a fight, it costs him ratings and the coaches' trust.</div>}
          {mode === "reply" && m.effect && (() => { const e = m.effect, net = (e.ovr || 0) + (e.trust || 0) + Object.values(e.attrs || {}).reduce((a, b) => a + b, 0), clr = net > 0 ? "#15803d" : net < 0 ? "#b91c1c" : "#555";
            return <div style={{ marginTop: 10, padding: "7px 9px", background: net > 0 ? "#ecfdf3" : net < 0 ? "#fef2f2" : "#f4f4f0", boxShadow: `inset 0 0 0 2px ${clr}` }}>
              <div style={{ fontSize: 11, fontWeight: 800, letterSpacing: 0.5, color: clr }}>WHAT IT DID</div>
              <div style={{ fontSize: 15, fontWeight: 700, color: "#222", lineHeight: 1.35, marginTop: 2 }}>{effectLine(e, (k) => PA_LABELS[k] || k)}</div></div>; })()}
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginTop: 14 }}>
            {mode === "reply" ? <Btn onClick={() => onAct("close")} style={{ flex: "1 1 160px" }}>Continue</Btn>
              : mode === "offer" ? <><Btn onClick={() => onAct("accept")} style={{ flex: "1 1 160px" }}>Learn from him</Btn><Btn kind="dark" onClick={() => onAct("decline")} style={{ flex: "1 1 160px" }}>Go my own way</Btn></>
              : m.mood === "warm" ? <Btn onClick={() => onAct("ack")} style={{ flex: "1 1 160px" }}>Continue</Btn>
              : <><Btn onClick={() => onAct("confront")} style={{ flex: "1 1 160px" }}>Have it out</Btn><Btn kind="dark" onClick={() => onAct("head")} style={{ flex: "1 1 160px" }}>Keep my head down</Btn></>}
          </div>
        </div>
      </div>
    </div>);
}

// ---- cut for failed tests or arrests: the wake-up call (careerCut.js) ----
export function WakeUpCall({ career, team, yr, onPick }) {
  const narrow = MOBILE || (typeof window !== "undefined" && window.innerWidth < 760);
  const K = career.cut, p = K.p || {}, first = String(career.name || "").split(" ")[0];
  const url = spriteURL(appearanceFrom(career.look, { name: career.name, number: p.num ?? 0, position: career.key }), teamColors(team), "full", 1);
  const n = p.drugStrikes || p.felonies || 0, nth = n === 2 ? "second" : n === 3 ? "third" : n > 3 ? `${n}th` : "";
  const why = K.why === "felony" ? `after ${nth ? `his ${nth} arrest` : "another arrest"}` : `after ${nth ? `his ${nth} failed drug test` : "another failed drug test"}`;
  const pts = career.points ?? 0, ovr = p.ovr || 0, young = (p.age || 30) <= 28;
  const card = (title, tag, lines, onClick, kind) => <button className="ez-btn" onClick={onClick} style={{ textAlign: "left", border: 0, cursor: "pointer", background: "#f6f4ea", boxShadow: `inset 0 0 0 3px #111, 3px 3px 0 ${kind === "rehab" ? "#14532d" : "#7f1d1d"}`, padding: narrow ? "8px 10px" : "10px 12px", color: INK, fontFamily: SANS }}>
    <div style={{ display: "flex", alignItems: "baseline", gap: 6 }}><span style={{ fontWeight: 900, fontSize: narrow ? 16 : 17 }}>{title}</span>{tag && <span style={{ fontSize: 11, fontWeight: 800, color: "#14532d", background: "#bbf7d0", padding: "1px 5px" }}>{tag}</span>}</div>
    {lines.map((l, i) => <div key={i} style={{ fontSize: 13, fontWeight: i ? 600 : 700, color: i ? "#444" : kind === "rehab" ? "#14532d" : "#7f1d1d", marginTop: 2, lineHeight: 1.3 }}>{l}</div>)}
  </button>;
  return (
    <div role="dialog" aria-label="Wake-up call" style={{ position: "fixed", inset: 0, zIndex: 80, background: "#000c", display: "flex", alignItems: "center", justifyContent: "center", padding: 12 }}>
      <style>{CSS}</style>
      <div style={{ width: "100%", maxWidth: 560, maxHeight: "100%", display: "flex", flexDirection: "column", background: "#fff", boxShadow: "0 0 0 4px #111, 8px 8px 0 4px #0a1f6b", animation: "ggmPop .25s steps(4) both", fontFamily: SANS }}>
        <div style={{ background: "#7f1d1d", padding: narrow ? "10px 12px 0" : "14px 16px 0", display: "flex", alignItems: "flex-end", gap: 12, boxShadow: "inset 0 -4px 0 #111", flex: "none" }}>
          {url && <img src={url} alt={career.name} width={narrow ? 40 : 48} height={narrow ? 80 : 96} style={{ imageRendering: "pixelated" }} />}
          <div style={{ paddingBottom: 10, minWidth: 0 }}>
            <Pix text="WAKE-UP CALL" px={narrow ? 3 : 4} color="#ffd166" shadow="#000" />
            <div style={{ fontFamily: SERIF, fontSize: 14, color: "#fee2e2", marginTop: 4, lineHeight: 1.3 }}>The {team?.name || "club"} let {first} go {why}. Where does he go from here?</div>
          </div>
        </div>
        <div style={{ padding: narrow ? 10 : 14, display: "grid", gridTemplateColumns: narrow ? "1fr 1fr" : "1fr 1fr", gap: 8, overflowY: "auto" }}>
          {card("Go to rehab", young ? "HIS BEST SHOT" : null, [`The rest of the ${yr} season off`, "Back next year, clean and healthy, with a long career ahead", `${ovr} overall drops to ${Math.max(40, ovr - 20)}${pts ? `, and his ${pts} banked skill point${pts === 1 ? "" : "s"} are gone` : ""}`, p.suspended && p.suspWksLeft > 0 ? `Still owes ${p.suspWksLeft} game${p.suspWksLeft === 1 ? "" : "s"} of his suspension when he signs` : "Likely a backup: he earns his way back up"], () => onPick("rehab"), "rehab")}
          {card("Keep playing", null, ["Chase the rings and the money now", `Only a club that badly needs a ${p.pos || "starter"} calls, and not right away`, p.suspended && p.suspWksLeft > 0 ? `Serves his ${p.suspWksLeft} game${p.suspWksLeft === 1 ? "" : "s"} once he signs: the clock stops while he is unsigned` : "One-year deals, well under his market", "The habit stays: another suspension is likelier"], () => onPick("play"), "play")}
        </div>
      </div>
    </div>);
}

// ---- released: the clubs that want him make offers, and you choose (careerRelease.js) ----
const ROLE_TXT = { starter: "Starter", rotation: "Rotation", backup: "Backup" };
export function FreeAgentOffers({ career, TEAMS, yr, onSign, onRetire }) {
  const narrow = MOBILE || (typeof window !== "undefined" && window.innerWidth < 760);
  const short = typeof window !== "undefined" && window.innerHeight < 520;
  const [ask, setAsk] = useState(false);
  const K = career.freeAgent, p = K.p || {}, list = K.list || [], from = TEAMS[K.from];
  const age = (p.age || 0) + yr - (K.yr || yr);
  return (
    <div role="dialog" aria-label="Free agent" style={{ position: "fixed", inset: 0, zIndex: 80, background: "#000c", display: "flex", alignItems: "center", justifyContent: "center", padding: short ? 6 : 12 }}>
      <style>{CSS}</style>
      <div style={{ width: "100%", maxWidth: 600, maxHeight: "100%", display: "flex", flexDirection: "column", background: "#fff", boxShadow: "0 0 0 4px #111, 8px 8px 0 4px #0a1f6b", animation: "ggmPop .25s steps(4) both", fontFamily: SANS }}>
        <div style={{ background: "#14532d", padding: short ? "8px 12px" : "12px 14px", boxShadow: "inset 0 -4px 0 #111", flex: "none" }}>
          <Pix text="FREE AGENT" px={short || narrow ? 3 : 4} color="#ffd166" shadow="#000" />
          <div style={{ fontFamily: SERIF, fontSize: 14, color: "#dcfce7", marginTop: 4, lineHeight: 1.3 }}>{K.expired && from ? `${p.name}'s deal with the ${from.name} is up.` : from ? `The ${from.name} let ${p.name} go.` : `${p.name} is a free agent.`} {p.ovr} OVR {p.pos}, {age}.{p.suspended && p.suspWksLeft > 0 ? ` He owes ${p.suspWksLeft} game${p.suspWksLeft === 1 ? "" : "s"} of his suspension, served with his new club.` : ""} {list.length ? `${list.length === 1 ? "One club wants" : `${list.length} clubs want`} him. Pick one, or hang them up.` : "The phones are quiet."}</div>
        </div>
        <div style={{ padding: short ? "6px 10px 8px" : "10px 12px 12px", overflowY: "auto", display: "flex", flexDirection: "column", gap: short ? 5 : 7 }}>
          {!K.list && <div style={{ fontFamily: SERIF, fontSize: 14 }}>His agent is making calls...</div>}
          {list.map((o, i) => { const T = TEAMS[o.ti]; return (
            <div key={o.ti} style={{ display: "flex", alignItems: "center", gap: 8, padding: short ? "4px 8px" : "6px 8px", background: "#f6f4ea", boxShadow: "inset 0 0 0 2px #d6cc9c" }}>
              <PixelLogo ab={T.ab} size={short ? 26 : 32} />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontWeight: 800, fontSize: 14, color: INK }}>{T.city} {T.name}{o.own ? <span style={{ fontSize: 11, fontWeight: 800, color: "#14532d", background: "#bbf7d0", padding: "1px 5px", marginLeft: 6 }}>HIS CLUB</span> : null}</div>
                <div style={{ fontFamily: SERIF, fontSize: 13, color: "#444", lineHeight: 1.25 }}>{o.yrs} yr{o.yrs > 1 ? "s" : ""}, ${o.sal}M a year. {o.perks?.some((k) => k.id === "start") ? "Starting job promised" : `${ROLE_TXT[o.role] || "Backup"}${o.role !== "starter" && o.ahead ? ` behind ${o.ahead}` : ""}`}.{(o.perks || []).filter((k) => k.id !== "start").map((k) => ` ${perkText(k)}.`).join("")}</div>
              </div>
              <button type="button" className="ez-btn" onClick={() => onSign(i)} style={{ flex: "none", border: 0, cursor: "pointer", background: "#1d4ed8", color: "#fff", fontWeight: 800, fontSize: 14, padding: short ? "6px 12px" : "8px 14px", boxShadow: "inset 0 -3px 0 #0a1f6b" }}>{o.own ? "Re-sign" : "Sign"}</button>
            </div>); })}
          {(K.agent || []).length > 0 && <div style={{ fontFamily: SERIF, fontSize: 12, color: "#555", lineHeight: 1.3 }}><b style={{ color: INK }}>His agent: </b>{K.agent.join(" ")}</div>}
          <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
            {!ask ? <button type="button" className="ez-btn" onClick={() => setAsk(true)} style={{ border: 0, cursor: "pointer", background: "#111", color: "#fff", fontWeight: 800, fontSize: 14, padding: short ? "6px 12px" : "8px 14px" }}>Retire</button>
              : <><span style={{ fontFamily: SERIF, fontSize: 13 }}>Retire now? His career ends and the Hall of Fame votes on it.</span>
                <button type="button" className="ez-btn" onClick={onRetire} style={{ border: 0, cursor: "pointer", background: "#b91c1c", color: "#fff", fontWeight: 800, fontSize: 14, padding: "6px 12px" }}>Yes, retire</button>
                <button type="button" className="ez-btn" onClick={() => setAsk(false)} style={{ border: 0, cursor: "pointer", background: "#e5e5e5", color: INK, fontWeight: 800, fontSize: 14, padding: "6px 12px" }}>Back</button></>}
          </div>
        </div>
      </div>
    </div>);
}
