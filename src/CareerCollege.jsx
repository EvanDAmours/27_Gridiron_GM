// Career Mode's college years, between the player designer and the combine. First you pick the school on three
// LED strips you control (the draft-day ticker's look): the division, the conference, the school. Then
// "Simulate college career" rolls it (careerCollege.js), and the results screen shows the player in that
// school's colours, his season-by-season line, the honors, and the Heisman if he won it.
import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { DIVISIONS, levelOf, logoOf } from "./data/colleges.js";
import { POS_AWARD, HONOR_LABEL, collegeTotals } from "./careerCollege.js";
import { CAREER_POS } from "./career.js";
import { gradeLabel, projection } from "./careerCombine.js";
import PlayerSprite from "./PlayerSprite.jsx";
import PixelTrophy from "./PixelTrophy.jsx";
import heismanImg from "./assets/heisman.webp";
import nattyImg from "./assets/natty.webp";
import { pixText } from "./arcade/pixfont.js";
import { SANS, SERIF, BLUE, INK, Pix, Btn } from "./careerUI.jsx";

const CONF_SHORT = { SEC: "SEC", "Big Ten": "BIG TEN", ACC: "ACC", "Big 12": "BIG 12", "Pac-12": "PAC-12", "Mountain West": "MWC", American: "AAC", "Sun Belt": "SUN BELT", MAC: "MAC", "Conference USA": "C-USA", Independent: "IND",
  "Big Sky": "BIG SKY", "Missouri Valley": "MVFC", CAA: "CAA", SoCon: "SOCON", Southland: "SLAND", UAC: "UAC", Patriot: "PATRIOT", Ivy: "IVY", SWAC: "SWAC", MEAC: "MEAC", "OVC-Big South": "OVC-BSC", Pioneer: "PIONEER", NEC: "NEC" };
const lum = (hex) => { const n = parseInt(String(hex).slice(1), 16), c = [n >> 16, (n >> 8) & 255, n & 255].map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
const contrast = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
// his kit at the school: the game jersey, its numbers, the trim and the pants
export const collegeColors = (c) => {
  const white = String(c.jersey).toLowerCase() === "#ffffff";
  return { jerseyHex: c.jersey, numberHex: c.num, stripeHex: white ? c.clr : c.ac, pantsHex: lum(c.ac) < 0.02 ? "#d4d4d4" : c.ac };
};

// The school's badge: its real logo (ESPN's), drawn small and blown up with no smoothing, the way PixelLogo draws
// the NFL clubs. Without a logo (or before it loads), a pixel monogram in the school's colours.
export function SchoolBadge({ school, size = 40, res = 22, style }) {
  const ref = useRef(null), W = 28, Hh = 20, url = logoOf(school), [ok, setOk] = useState(false);
  useEffect(() => {
    const cv = ref.current; if (!cv) return;
    let live = true;
    const monogram = () => {
      cv.width = W; cv.height = Hh; const x = cv.getContext("2d"); if (!x) return;
      const edge = contrast(school.ac, school.clr) > 1.8 ? school.ac : lum(school.clr) > 0.4 ? "#151515" : "#ffffff";
      const ink = contrast(school.ac, school.clr) > 2.4 ? school.ac : lum(school.clr) > 0.4 ? "#151515" : "#ffffff";
      x.fillStyle = edge; x.fillRect(1, 0, W - 2, Hh); x.fillRect(0, 1, W, Hh - 2);
      x.fillStyle = school.clr; x.fillRect(2, 1, W - 4, Hh - 2); x.fillRect(1, 2, W - 2, Hh - 4);
      pixText(x, school.ab, W / 2, 6, 1, ink, "center");
    };
    setOk(false);
    if (!url) { monogram(); return; }
    const im = new Image(); im.src = url;
    im.onload = () => {
      if (!live) return;
      cv.width = res; cv.height = res; const c = cv.getContext("2d"); if (!c) return;
      const k = Math.min(res / im.naturalWidth, res / im.naturalHeight), w = im.naturalWidth * k, h = im.naturalHeight * k;
      c.clearRect(0, 0, res, res); c.imageSmoothingEnabled = true; c.drawImage(im, (res - w) / 2, (res - h) / 2, w, h);
      const d = c.getImageData(0, 0, res, res); for (let i = 3; i < d.data.length; i += 4) d.data[i] = d.data[i] > 110 ? 255 : 0; // (hard edges: pixels)
      c.putImageData(d, 0, 0); setOk(true);
    };
    im.onerror = () => { if (live) monogram(); };
    return () => { live = false; };
  }, [url, res, school.ab, school.clr, school.ac]); // eslint-disable-line react-hooks/exhaustive-deps
  const w = ok ? size : Math.round((size * W) / Hh);
  return <canvas ref={ref} width={W} height={Hh} role="img" aria-label={school.name} style={{ width: w, height: size, imageRendering: "pixelated", flex: "none", filter: ok ? "drop-shadow(2px 2px 0 rgba(0,0,0,.55))" : undefined, ...style }} />;
}

// One LED strip you drive: the arrows (or a tap on an item, or a swipe) move it; the item under the gold marker is your pick
function Picker({ label, items, index, onPick, itemW, render, narrow, tiny }) {
  const wrap = useRef(null), [cw, setCw] = useState(0), drag = useRef(null);
  useLayoutEffect(() => { const f = () => setCw(wrap.current?.clientWidth || 0); f(); window.addEventListener("resize", f); return () => window.removeEventListener("resize", f); }, []);
  const h = narrow ? 50 : 58, go = (d) => onPick(Math.max(0, Math.min(items.length - 1, index + d)));
  const arrow = (d) => (
    <button aria-label={d < 0 ? `Previous ${label}` : `Next ${label}`} onClick={() => go(d)} disabled={d < 0 ? index === 0 : index === items.length - 1}
      style={{ flex: "none", width: narrow ? 36 : 44, border: 0, cursor: "pointer", background: "#ffb300", boxShadow: "0 4px 0 #8a5a00", display: "flex", alignItems: "center", justifyContent: "center", opacity: (d < 0 ? index === 0 : index === items.length - 1) ? 0.4 : 1, padding: 0 }}>
      <span style={{ width: 0, height: 0, borderTop: "9px solid transparent", borderBottom: "9px solid transparent", [d < 0 ? "borderRight" : "borderLeft"]: "11px solid #1a1000" }} />
    </button>);
  return (
    <div style={{ marginBottom: tiny ? 5 : narrow ? 10 : 14 }}>
      <div style={{ marginBottom: 5 }}><Pix text={label} px={2} color="#fff" shadow="#0a1f6b" /></div>
      <div style={{ display: "flex", gap: 8, height: h }}>
        {arrow(-1)}
        <div ref={wrap} onPointerDown={(e) => { drag.current = e.clientX; }} onPointerUp={(e) => { const dx = drag.current == null ? 0 : e.clientX - drag.current; drag.current = null; if (Math.abs(dx) > 28) go(dx < 0 ? Math.ceil(-dx / itemW) : -Math.ceil(dx / itemW)); }}
          style={{ flex: 1, minWidth: 0, position: "relative", overflow: "hidden", touchAction: "pan-y", background: "#07090c", backgroundImage: "radial-gradient(#1b2330 1px, transparent 1.4px)", backgroundSize: "4px 4px", boxShadow: "0 0 0 3px #2b313b, 0 0 0 6px #0b2a8f" }}>
          <div style={{ display: "flex", height: "100%", transform: `translateX(${Math.round(cw / 2 - (index + 0.5) * itemW)}px)`, transition: "transform .26s cubic-bezier(.2,.8,.2,1)" }}>
            {items.map((it, i) => {
              const lit = i === index;
              return <div key={i} onClick={() => onPick(i)} style={{ width: itemW, flex: "none", display: "flex", alignItems: "center", justifyContent: "center", gap: 6, cursor: "pointer", background: lit ? "#3a2a00" : "transparent", boxShadow: lit ? "inset 0 0 0 3px #ffb300" : "inset -1px 0 0 #161b24" }}>{render(it, lit)}</div>;
            })}
          </div>
          <div style={{ position: "absolute", left: "50%", top: 0, marginLeft: -7, borderLeft: "7px solid transparent", borderRight: "7px solid transparent", borderTop: "8px solid #ffb300", pointerEvents: "none" }} />
          <div style={{ position: "absolute", left: "50%", bottom: 0, marginLeft: -7, borderLeft: "7px solid transparent", borderRight: "7px solid transparent", borderBottom: "8px solid #ffb300", pointerEvents: "none" }} />
        </div>
        {arrow(1)}
      </div>
    </div>);
}

const levelNote = (s) => {
  const lv = levelOf(s);
  if (s.power) return "A national power. More stars ahead of you on the depth chart, and every scout in the country watching when you play.";
  if (s.div === "FCS") return "FCS. You'll play early, but the scouts will ask about the competition, and Heisman voters don't watch.";
  if (lv >= 0.85) return "A power conference. It's hard to start early, but the scouts trust what you do here.";
  return "Group of Five. You'll get on the field sooner, but you'll need big numbers to get noticed.";
};

// ---- step 1: pick the school ----
export function CollegePick({ posKey, look, name, narrow, short, onSim, onBack }) {
  const [d, setD] = useState(0), [c, setC] = useState(0), [s, setS] = useState(0);
  const div = DIVISIONS[d], confs = Object.keys(div.conferences), conf = confs[Math.min(c, confs.length - 1)], schools = div.conferences[conf], school = schools[Math.min(s, schools.length - 1)];
  // Random: any school in the country, every one as likely as the next
  const random = () => {
    const all = DIVISIONS.flatMap((dv, di) => Object.keys(dv.conferences).flatMap((cf, ci) => dv.conferences[cf].map((_, si) => [di, ci, si])));
    const [di, ci, si] = all[Math.floor(Math.random() * all.length)]; setD(di); setC(ci); setS(si);
  };
  const lit = (t, on) => <Pix text={t} px={2} color={on ? "#ffd75e" : "#ffb300"} shadow={on ? "#5a3a00" : "#3a2200"} />;
  const tiny = short === "tiny";
  const sprite = <PlayerSprite app={look} colors={collegeColors(school)} height={narrow ? (tiny ? 96 : short ? 118 : 150) : 220} alt={`${name} in ${school.name} colours`} />;
  return (
    <div className="ez" style={{ minHeight: "var(--vh, 100vh)", background: BLUE, fontFamily: SANS, padding: narrow ? "calc(12px + env(safe-area-inset-top)) 10px calc(12px + env(safe-area-inset-bottom))" : "26px 24px", display: "flex", justifyContent: "center" }}>
      <div style={{ width: "100%", maxWidth: 760 }}>
        <div style={{ display: "flex", justifyContent: "center", marginBottom: tiny ? 6 : narrow ? 10 : 16 }}><Pix text="PICK YOUR COLLEGE" px={tiny ? 2 : narrow ? 3 : 4} color="#ffb300" shadow="#3a2200" /></div>
        <Picker label="DIVISION" items={DIVISIONS} index={d} onPick={(i) => { setD(i); setC(0); setS(0); }} itemW={narrow ? 120 : 150} narrow={narrow} tiny={tiny} render={(x, on) => lit(x.key === "FBS" ? "D1 FBS" : "D1 FCS", on)} />
        <Picker label="CONFERENCE" items={confs} index={confs.indexOf(conf)} onPick={(i) => { setC(i); setS(0); }} itemW={narrow ? 108 : 126} narrow={narrow} tiny={tiny} render={(x, on) => lit(CONF_SHORT[x] || x.toUpperCase(), on)} />
        <Picker label="SCHOOL" items={schools} index={schools.indexOf(school)} onPick={setS} itemW={narrow ? 66 : 84} narrow={narrow} tiny={tiny} render={(x) => <SchoolBadge school={x} size={narrow ? 38 : 46} />} />
        <div style={{ background: "#fff", boxShadow: "0 0 0 4px #0b2a8f, 8px 8px 0 4px #0a1f6b", padding: narrow ? "10px 12px" : "14px 18px", display: "flex", alignItems: "flex-end", gap: narrow ? 12 : 22, marginTop: narrow ? 6 : 10 }}>
          <div style={{ flex: "none", background: school.clr, boxShadow: "0 0 0 3px #182c46", padding: "8px 6px 0" }}>{sprite}</div>
          <div style={{ flex: 1, minWidth: 0, alignSelf: "center" }}>
            {!tiny && <SchoolBadge school={school} size={narrow ? 44 : 60} />}
            <div style={{ fontWeight: 900, fontSize: narrow ? 21 : 27, color: INK, marginTop: tiny ? 0 : 6, lineHeight: 1.1 }}>{school.name}</div>
            <div style={{ fontWeight: 700, fontSize: narrow ? 13 : 15, color: "#555", marginTop: 2 }}>{conf} · {div.label}</div>
            <div style={{ fontFamily: SERIF, fontSize: narrow ? 14 : 16, color: "#333", marginTop: 8, lineHeight: 1.4 }}>{levelNote(school)}</div>
          </div>
        </div>
        <div style={{ display: "flex", gap: 10, justifyContent: "center", marginTop: tiny ? 8 : narrow ? 14 : 20 }}>
          <Btn kind="dark" onClick={onBack} style={narrow ? { padding: "12px 16px", fontSize: 16 } : undefined}>Back</Btn>
          <Btn kind="dark" onClick={random} style={narrow ? { padding: "12px 14px", fontSize: 16 } : undefined}>Random</Btn>
          <Btn onClick={() => onSim(school)} style={narrow ? { flex: 1, padding: "12px 10px", fontSize: 16 } : undefined}>{narrow ? "Simulate college" : "Simulate college career"}</Btn>
        </div>
        {!tiny && <div style={{ fontFamily: SERIF, fontSize: 13, color: "#c9d6ff", textAlign: "center", marginTop: 10 }}>{CAREER_POS[posKey].label} · how good you are is up to the dice</div>}
      </div>
    </div>);
}

// the columns of the college line at each position
const pct = (a, b) => (b ? ((a / b) * 100).toFixed(1) : "-"), avg = (a, b) => (b ? (a / b).toFixed(1) : "-");
export const COLS = {
  QB: [["CMP%", (l) => pct(l.comp, l.att)], ["YDS", "passYds"], ["TD", "passTD"], ["INT", "passInt"], ["RUSH", "rushYds"]],
  RB: [["CAR", "rushAtt"], ["YDS", "rushYds"], ["TD", "rushTD"], ["REC", "rec"], ["REC YDS", "recYds"]],
  WR: [["REC", "rec"], ["YDS", "recYds"], ["AVG", (l) => avg(l.recYds, l.rec)], ["TD", "recTD"]],
  LB: [["TKL", "tkl"], ["TFL", "tfl"], ["SACKS", "sacks"], ["INT", "ints"]],
  DE: [["TKL", "tkl"], ["TFL", "tfl"], ["SACKS", "sacks"], ["FF", "ff"]],
};
COLS.TE = COLS.WR;
export const cell = (l, f) => (typeof f === "function" ? f(l) : (l[f] ?? 0).toLocaleString());
const CLS_WORD = { FR: "freshman", SO: "sophomore", JR: "junior", SR: "senior" };
const clsWord = (cls) => (cls.startsWith("RS ") ? `redshirt ${CLS_WORD[cls.slice(3)]}` : CLS_WORD[cls] || "");
export const HONOR_SHORT = { heisman: "HEISMAN", heisFinal: "FINALIST", aa: "ALL-AMERICAN", allconf: "ALL-CONF", natty: "NATL CHAMPS", confChamp: "CONF CHAMPS", payton: "PAYTON AWARD", buchanan: "BUCHANAN AWARD" };
// the honors, each with its years: "All-American (2024, 2025)"
function honorList(c, key) {
  const by = {};
  for (const s of c.seasons) for (const h of s.honors || []) (by[h] = by[h] || []).push(s.yr);
  const order = ["heisman", "pos", "payton", "buchanan", "heisFinal", "aa", "allconf", "natty", "confChamp"];
  return order.filter((h) => by[h] && !(h === "heisFinal" && by.heisman?.length === by[h].length)).map((h) => `${h === "pos" ? POS_AWARD[key] : HONOR_LABEL[h]} (${by[h].join(", ")})`);
}

// ---- step 2: the college career, revealed a season at a time ----
export function CollegeCareer({ college: c, posKey, look, name, narrow, short, onNext }) {
  const played = c.seasons, [shown, setShown] = useState(0), done = shown >= played.length;
  useEffect(() => { if (done) return; const t = setTimeout(() => setShown((n) => n + 1), shown === 0 ? 350 : 750); return () => clearTimeout(t); }, [shown, done]);
  const school = { name: c.school, ab: c.ab, espn: c.espn, ...c.colors }, cols = COLS[posKey] || COLS.WR, tot = collegeTotals(played);
  const heis = played.slice(0, shown).filter((s) => s.honors.includes("heisman")).length, last = played[played.length - 1];
  const honors = done ? honorList(c, posKey) : [], seasonsPlayed = played.filter((s) => !s.redshirt).length;
  const th = { padding: narrow ? "4px 3px" : "7px 8px", fontWeight: 800, fontSize: narrow ? 10.5 : 13, color: "#fff", background: "#0b2a8f", textAlign: "right", whiteSpace: "nowrap" };
  const td = { padding: narrow ? "5px 3px" : "9px 8px", fontWeight: 700, fontSize: narrow ? 12.5 : 17, color: INK, textAlign: "right", whiteSpace: "nowrap", fontVariantNumeric: "tabular-nums", borderBottom: "2px solid #e4e4dc" };
  const table = (
    <table style={{ width: "100%", borderCollapse: "collapse" }}>
      <thead><tr>
        <th style={{ ...th, textAlign: "left" }}>YEAR</th><th style={{ ...th, textAlign: "left" }}>CLASS</th><th style={th}>W-L</th><th style={th}>GP</th>
        {cols.map(([h]) => <th key={h} style={th}>{h}</th>)}
        {!narrow && <th style={{ ...th, textAlign: "left" }}>HONORS</th>}
      </tr></thead>
      <tbody>
        {played.map((s, i) => {
          if (i >= shown) return <tr key={i}><td colSpan={cols.length + (narrow ? 4 : 5)} style={{ ...td, color: "transparent" }}>.</td></tr>;
          if (s.redshirt) return <tr key={i}><td style={{ ...td, textAlign: "left" }}>{s.yr}</td><td style={{ ...td, textAlign: "left" }}>RS</td><td colSpan={cols.length + (narrow ? 2 : 3)} style={{ ...td, textAlign: "left", fontFamily: SERIF, fontWeight: 400, color: "#666" }}>Redshirt year: practised, kept his eligibility</td></tr>;
          const won = s.honors.includes("heisman");
          return (
            <tr key={i} style={{ background: won ? "#fff1b8" : undefined, animation: "ggmCardIn .3s ease-out" }}>
              <td style={{ ...td, textAlign: "left" }}>{s.yr}</td><td style={{ ...td, textAlign: "left" }}>{s.cls}</td><td style={td}>{s.w}-{s.l}</td><td style={td}>{s.line.gp}</td>
              {cols.map(([h, f]) => <td key={h} style={td}>{cell(s.line, f)}</td>)}
              {!narrow && <td style={{ ...td, textAlign: "left", fontSize: 11, fontWeight: 900, color: won ? "#8a5a00" : "#0b2a8f" }}>{s.honors.filter((h) => HONOR_SHORT[h]).slice(0, 2).map((h) => HONOR_SHORT[h]).join(" · ")}</td>}
            </tr>);
        })}
        {done && <tr style={{ background: "#eef2ff" }}>
          <td colSpan={3} style={{ ...td, textAlign: "left", fontWeight: 900 }}>CAREER</td><td style={{ ...td, fontWeight: 900 }}>{tot.gp || 0}</td>
          {cols.map(([h, f]) => <td key={h} style={{ ...td, fontWeight: 900 }}>{cell(tot, f)}</td>)}
          {!narrow && <td style={td} />}
        </tr>}
      </tbody>
    </table>);
  // the trophy shelf: the Heisman, and the national championship (an FBS program can win one); each lights as the season that won it is revealed
  const natty = played.slice(0, shown).filter((s) => s.honors.includes("natty")).length, showNatty = c.div === "FBS" || played.some((s) => s.honors.includes("natty"));
  const prize = (src, n, name, short) => (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "flex-end", minWidth: 0 }}>
      <PixelTrophy src={src} res={30} height={narrow ? (showNatty ? 38 : 52) : 84} lit={n > 0} label={n ? name : `${name}, not won`} />
      <div style={{ fontWeight: 900, fontSize: narrow ? 10 : 12, color: n ? "#ffd75e" : "#9a8a78", marginTop: narrow ? 2 : 4, letterSpacing: 0.5, whiteSpace: "nowrap" }}>{n > 1 ? `${n}x ` : ""}{short}</div>
    </div>);
  const trophy = (
    <div style={{ display: "flex", flexDirection: narrow ? "column" : "row", gap: narrow ? 4 : 18, alignItems: narrow ? "center" : "flex-end", background: "#3b2412", backgroundImage: "linear-gradient(#4a2e17, #2c1a0c)", boxShadow: "0 0 0 3px #1a0f06", padding: narrow ? "6px 8px 4px" : "10px 14px 6px", flex: "none" }}>
      {prize(heismanImg, heis, "Heisman Trophy", "HEISMAN")}
      {showNatty && prize(nattyImg, natty, "National champion", narrow ? "NATTY" : "NATL CHAMP")}
    </div>);
  const bio = (
    <div style={{ flex: 1, minWidth: 0 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 8 }}><SchoolBadge school={school} size={narrow ? 30 : 40} /><div style={{ fontWeight: 900, fontSize: narrow ? 19 : 25, color: INK, lineHeight: 1.1 }}>{name}</div></div>
      <div style={{ fontWeight: 700, fontSize: narrow ? 13 : 15, color: "#555", marginTop: 3 }}>{CAREER_POS[posKey].label} · {c.school} · {c.conf}</div>
      <div style={{ fontFamily: SERIF, fontSize: narrow ? 14 : 16, color: "#333", marginTop: 6, lineHeight: 1.4 }}>
        {seasonsPlayed} season{seasonsPlayed === 1 ? "" : "s"}{c.redshirt ? " plus a redshirt year" : ""}. {done ? <>Declares for the draft at <b>{c.age}</b>, after his {clsWord(last.cls)} year{c.early ? " (an early entry)" : ""}.</> : "..."}
      </div>
    </div>);
  const verdict = done && (
    <div style={{ marginTop: narrow ? 8 : 12, padding: narrow ? "8px 10px" : "10px 14px", background: "#fffbe6", boxShadow: "inset 0 0 0 3px #f2d16b", animation: "ggmCardIn .3s ease-out" }}>
      {honors.length > 0 && <div style={{ fontWeight: 800, fontSize: narrow ? 13 : 15, color: "#5a3a00", lineHeight: 1.4, marginBottom: 4 }}>{honors.join(" · ")}</div>}
      <div style={{ fontWeight: 900, fontSize: narrow ? 16 : 18, color: INK }}>Scouts' early read: {gradeLabel(c.grade)}</div>
      <div style={{ fontFamily: SERIF, fontSize: narrow ? 14 : 15, color: "#444", marginTop: 2 }}>{projection(c.grade)}. The combine can still move you up or down.</div>
    </div>);
  return (
    <div className="ez" onClick={() => { if (!done) setShown(played.length); }} style={{ minHeight: "var(--vh, 100vh)", background: BLUE, fontFamily: SANS, padding: narrow ? "calc(12px + env(safe-area-inset-top)) 10px calc(12px + env(safe-area-inset-bottom))" : "26px 24px", display: "flex", justifyContent: "center", alignItems: narrow ? "flex-start" : "center" }}>
      <style>{"@keyframes ggmCardIn { from { opacity: 0 } to { opacity: 1 } }"}</style>
      <div style={{ width: "100%", maxWidth: narrow ? 560 : 1040 }}>
        <div style={{ display: "flex", justifyContent: "center", marginBottom: narrow ? 10 : 16 }}><Pix text="COLLEGE CAREER" px={narrow ? 3 : 4} color="#ffb300" shadow="#3a2200" /></div>
        <div style={{ background: "#fff", boxShadow: "0 0 0 4px #0b2a8f, 8px 8px 0 4px #0a1f6b", padding: narrow ? "10px 10px" : "16px 18px", display: narrow ? "block" : "grid", gridTemplateColumns: narrow ? undefined : "200px 1fr", gap: 20 }}>
          {narrow ? (
            <div style={{ display: "flex", alignItems: "flex-end", gap: 10, marginBottom: 8 }}>
              <div style={{ flex: "none", background: c.colors.clr, boxShadow: "0 0 0 3px #182c46", padding: "6px 4px 0" }}><PlayerSprite app={look} colors={collegeColors(c.colors)} height={short ? 100 : 128} alt={`${name} at ${c.school}`} /></div>
              {bio}{trophy}
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 12 }}>
              <div style={{ background: c.colors.clr, boxShadow: "0 0 0 3px #182c46", padding: "10px 18px 0" }}><PlayerSprite app={look} colors={collegeColors(c.colors)} height={256} alt={`${name} at ${c.school}`} /></div>
              {trophy}
            </div>
          )}
          <div style={{ minWidth: 0 }}>
            {!narrow && <div style={{ marginBottom: 12 }}>{bio}</div>}
            {table}
            {verdict}
          </div>
        </div>
        <div style={{ display: "flex", justifyContent: "center", marginTop: narrow ? 14 : 20, minHeight: 52 }}>
          {done ? <Btn onClick={onNext}>To the NFL Combine</Btn> : <div style={{ fontFamily: SERIF, fontSize: 14, color: "#c9d6ff", alignSelf: "center" }}>Tap to skip</div>}
        </div>
      </div>
    </div>);
}

// ---- looking back: his college career on the retirement page, every season with the school's logo ----
// Year, class, record, games and his line; the honors that season; and, above it, the trophies with
// their years (the Heisman, the national titles).
export function CollegeRecord({ college: c, posKey, narrow, TH, TD }) {
  const seasons = c?.seasons || []; if (!seasons.length) return null;
  const school = { name: c.school, ab: c.ab, espn: c.espn, ...c.colors }, cols = (COLS[posKey] || COLS.WR).slice(0, narrow ? 4 : 9), played = seasons.filter((s) => !s.redshirt), tot = collegeTotals(played);
  /* (a phone: the honors on a line under the season, not a column off the edge) */
  const hon = (s) => (s.honors || []).filter((h) => HONOR_SHORT[h]), wideN = cols.length + 4;
  const yrsOf = (h) => seasons.filter((s) => (s.honors || []).includes(h)).map((s) => s.yr);
  const heis = yrsOf("heisman"), natty = yrsOf("natty"), conf = yrsOf("confChamp"), aa = yrsOf("aa"), pos = yrsOf("pos");
  const line = (label, ys, gold) => ys.length > 0 && <div><b style={{ color: gold ? "#8a5a00" : INK }}>{ys.length > 1 ? `${ys.length}x ` : ""}{label}</b> ({ys.join(", ")})</div>;
  const chip = (h) => <span key={h} style={{ fontWeight: 900, fontSize: 10.5, letterSpacing: 0.3, padding: "1px 4px", marginRight: 3, whiteSpace: "nowrap", color: h === "heisman" || h === "natty" ? "#5c3d00" : "#0b2a8f", background: h === "heisman" || h === "natty" ? "#ffd75e" : "#e0e7ff" }}>{narrow ? { heisman: "HEIS", natty: "NC", confChamp: "CONF", aa: "AA", heisFinal: "FIN", allconf: "ALL-CONF", payton: "PAYTON", buchanan: "BUCH" }[h] || HONOR_SHORT[h] : HONOR_SHORT[h]}</span>;
  return (
    <div>
      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
        <SchoolBadge school={school} size={narrow ? 30 : 36} />
        <div style={{ minWidth: 0 }}>
          <div style={{ fontWeight: 800, fontSize: narrow ? 15 : 16, color: INK }}>{c.school}</div>
          <div style={{ fontFamily: SERIF, fontSize: 13, color: "#555" }}>{[c.conf, c.div].filter(Boolean).join(" · ")}{played.length ? ` · ${played.length} season${played.length === 1 ? "" : "s"}` : ""}{seasons.some((s) => s.redshirt) ? ", a redshirt year" : ""}</div>
        </div>
      </div>
      <div style={{ fontFamily: SERIF, fontSize: 14, marginTop: 6, lineHeight: 1.45 }}>
        {line("Heisman Trophy", heis, true)}{line("National champion", natty, true)}{line(POS_AWARD[posKey] || "Position award", pos)}{line("All-American", aa)}{line("Conference champion", conf)}
      </div>
      <div style={{ overflowX: "auto", marginTop: 6 }}><table style={{ borderCollapse: "collapse", width: "100%", minWidth: 300 }}>
        <thead><tr>{["Year", narrow ? "Cl" : "Class", "W-L", "G", ...cols.map(([h]) => h), ...(narrow ? [] : ["Honors"])].map((h, i) => TH(h, i, i < 2 || h === "Honors"))}</tr></thead>
        <tbody>
          {seasons.map((s) => { const big = (s.honors || []).some((h) => h === "heisman" || h === "natty"); return s.redshirt
            ? <tr key={s.yr}><td style={{ ...TD, textAlign: "left" }}><span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}><SchoolBadge school={school} size={narrow ? 18 : 20} />{s.yr}</span></td><td style={{ ...TD, textAlign: "left" }}>RS</td><td colSpan={cols.length + (narrow ? 2 : 3)} style={{ ...TD, textAlign: "left", fontFamily: SERIF, color: "#666", whiteSpace: "normal" }}>Redshirt year</td></tr>
            : <React.Fragment key={s.yr}><tr style={{ background: big ? "#fff1b8" : undefined }}>
              <td style={{ ...TD, textAlign: "left" }}><span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}><SchoolBadge school={school} size={narrow ? 18 : 20} />{s.yr}</span></td>
              <td style={{ ...TD, textAlign: "left" }}>{s.cls}</td><td style={TD}>{s.w}-{s.l}</td><td style={TD}>{s.line?.gp || 0}</td>
              {cols.map(([h, f]) => <td key={h} style={TD}>{cell(s.line || {}, f)}</td>)}
              {!narrow && <td style={{ ...TD, textAlign: "left", whiteSpace: "normal", minWidth: 90 }}>{hon(s).map(chip)}</td>}
            </tr>{narrow && hon(s).length > 0 && <tr style={{ background: big ? "#fff1b8" : undefined }}><td colSpan={wideN} style={{ ...TD, textAlign: "left", paddingTop: 0, whiteSpace: "normal" }}>{hon(s).map(chip)}</td></tr>}</React.Fragment>; })}
          {played.length > 1 && <tr style={{ background: "#eef2ff" }}><td colSpan={3} style={{ ...TD, textAlign: "left", fontWeight: 900 }}>College</td><td style={{ ...TD, fontWeight: 900 }}>{tot.gp || 0}</td>{cols.map(([h, f]) => <td key={h} style={{ ...TD, fontWeight: 900 }}>{cell(tot, f)}</td>)}{!narrow && <td style={TD} />}</tr>}
        </tbody>
      </table></div>
    </div>);
}
