// How a career ended off the field (Career Mode, careerCharacter.js): an In Memoriam card for a player
// who died of an overdose, a booking card for one sent to prison for murder. Drawn like the rest of the
// game: his pixel bust, blocky clouds or cell bars, nothing smooth.
import React from "react";
import { CAREER_POS } from "./career.js";
import { appearanceFrom, teamColors } from "./careerAppearance.js";
import { spriteURL } from "./proSprite.js";

const SERIF = 'Georgia, "Times New Roman", serif';
const BLOCK = { fontFamily: '"Arial Black", "Helvetica Neue", Arial, sans-serif', fontWeight: 900 };
const CREAM = "#f6e7c6";
const hash = (s) => { let h = 2166136261; for (const ch of String(s)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0; return h; };

// a blocky cloud: rows of [start, length] in 1-unit cells, drawn crisp
const CLOUD = [[3, 4], [2, 7], [1, 10], [0, 13], [0, 14], [1, 12]];
function Cloud({ w, style }) {
  const cell = w / 14;
  return <svg width={w} height={cell * CLOUD.length} viewBox={`0 0 14 ${CLOUD.length}`} shapeRendering="crispEdges" style={{ position: "absolute", ...style }} aria-hidden="true">
    {CLOUD.map(([x, n], y) => <rect key={y} x={x} y={y} width={n} height={1} fill={y < 2 ? "#ffffff" : y < 4 ? "#f3ead8" : "#d9cfc0"} />)}
  </svg>;
}
// a pixel football, for the divider
const Ball = ({ s = 22 }) => <svg width={s} height={s * 0.6} viewBox="0 0 10 6" shapeRendering="crispEdges" aria-hidden="true">
  <rect x="2" y="0" width="6" height="1" fill="#6b3b1f" /><rect x="1" y="1" width="8" height="4" fill="#8a4a22" /><rect x="0" y="2" width="10" height="2" fill="#8a4a22" /><rect x="2" y="5" width="6" height="1" fill="#6b3b1f" />
  <rect x="3" y="2" width="4" height="1" fill={CREAM} /><rect x="4" y="1" width="1" height="3" fill={CREAM} /><rect x="6" y="1" width="1" height="3" fill={CREAM} />
</svg>;
const Rule = ({ w }) => <div style={{ flex: 1, maxWidth: w, height: 2, background: CREAM, opacity: 0.85 }} />;

function roleLine(career, R) {
  const label = CAREER_POS[career.key]?.label || career.key, n = (career.seasons || []).length || 1;
  return [label, R.num != null ? `#${R.num}` : null, R.age != null ? `age ${R.age}` : null, `year ${n}`].filter(Boolean).join("  ·  ");
}
function bust(career, R, T0, scale) {
  return spriteURL(appearanceFrom(career.look, { name: career.name, number: R.num ?? 0, position: career.key }), teamColors(T0), "portrait", scale);
}

export function InMemoriam({ career, T0, narrow }) {
  const R = career.retired, url = bust(career, R, T0, 4), img = narrow ? 120 : 168;
  const legend = (R.score || 0) >= 70;
  return (
    <div style={{ position: "relative", overflow: "hidden", textAlign: "center", padding: narrow ? "14px 12px 16px" : "22px 24px 24px", background: "linear-gradient(180deg, #2a4f8f 0%, #3f6fb5 38%, #6f9dd6 72%, #9fc0e6 100%)", boxShadow: "inset 0 0 0 4px #0f2347" }}>
      <Cloud w={narrow ? 120 : 190} style={{ left: narrow ? -40 : -50, top: narrow ? 150 : 190, opacity: 0.95 }} />
      <Cloud w={narrow ? 90 : 150} style={{ right: narrow ? -30 : -40, top: narrow ? 90 : 120, opacity: 0.9 }} />
      <Cloud w={narrow ? 130 : 210} style={{ right: narrow ? -50 : -60, bottom: narrow ? -6 : -10, opacity: 0.9 }} />
      <Cloud w={narrow ? 100 : 170} style={{ left: narrow ? -30 : -40, bottom: narrow ? 40 : 50, opacity: 0.85 }} />
      <div style={{ position: "relative" }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: narrow ? 8 : 14 }}><Rule w={110} /><div style={{ fontFamily: SERIF, fontSize: narrow ? 22 : 34, letterSpacing: narrow ? 3 : 6, color: CREAM, whiteSpace: "nowrap" }}>IN MEMORIAM</div><Rule w={110} /></div>
        {/* his bust in a burst of light */}
        <div style={{ position: "relative", width: img * 1.9, height: img * 1.05, margin: "6px auto 0", display: "flex", alignItems: "flex-end", justifyContent: "center" }}>
          <div style={{ position: "absolute", inset: 0, background: "repeating-conic-gradient(from 0deg at 50% 60%, rgba(255,236,170,.55) 0deg 5deg, rgba(255,236,170,0) 5deg 13deg)", WebkitMaskImage: "radial-gradient(circle at 50% 60%, #000 18%, transparent 62%)", maskImage: "radial-gradient(circle at 50% 60%, #000 18%, transparent 62%)" }} />
          <div style={{ position: "absolute", left: "50%", top: "60%", width: img * 0.9, height: img * 0.9, transform: "translate(-50%,-50%)", background: "radial-gradient(circle, rgba(255,245,210,.9), rgba(255,245,210,0) 70%)" }} />
          {url && <img src={url} alt={career.name} width={img} height={img} style={{ position: "relative", imageRendering: "pixelated", display: "block" }} />}
        </div>
        <div style={{ fontFamily: SERIF, fontSize: narrow ? 32 : 50, color: CREAM, lineHeight: 1.05, marginTop: 6, textShadow: "0 2px 0 #1b3566" }}>{career.name}</div>
        <div style={{ fontFamily: SERIF, fontSize: narrow ? 15 : 21, color: CREAM, marginTop: 4 }}>{roleLine(career, R)}</div>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 8, margin: narrow ? "8px auto" : "12px auto", maxWidth: 420 }}><Rule w={170} /><Ball s={narrow ? 20 : 26} /><Rule w={170} /></div>
        {R.born && <div style={{ fontFamily: SERIF, fontSize: narrow ? 15 : 20, color: CREAM, lineHeight: 1.35 }}>Born {R.born}{R.home ? <><br />in {R.home}</> : null}</div>}
        <div style={{ fontFamily: SERIF, fontSize: narrow ? 13 : 16, color: "#f1e4c4", marginTop: 6 }}>{R.ended}, {R.yr}</div>
        <div style={{ fontFamily: SERIF, fontStyle: "italic", fontSize: narrow ? 17 : 23, color: CREAM, marginTop: narrow ? 8 : 12, lineHeight: 1.3 }}>{legend ? "A legend on the field." : "Gone too soon."}<br />Forever in our hearts.</div>
      </div>
    </div>
  );
}

export function Jailed({ career, T0, narrow }) {
  const R = career.retired, url = bust(career, R, T0, 4), img = narrow ? 112 : 156, inmate = String(100000 + (hash(career.pid) % 900000));
  const chartH = img * 1.25, mark = chartH / 6;
  return (
    <div style={{ position: "relative", overflow: "hidden", textAlign: "center", background: "#3b3e44", boxShadow: "inset 0 0 0 4px #141414", padding: narrow ? "12px 12px 16px" : "18px 22px 22px" }}>
      <div style={{ ...BLOCK, fontSize: narrow ? 13 : 19, letterSpacing: narrow ? 1 : 3, color: "#e8c547", whiteSpace: "nowrap" }}>{narrow ? "DEPARTMENT OF CORRECTIONS" : "STATE DEPARTMENT OF CORRECTIONS"}</div>
      {/* the booking photo: height chart behind him, cell bars in front */}
      <div style={{ position: "relative", height: chartH, margin: "10px auto 0", maxWidth: narrow ? 300 : 420, background: "#c9ccd1", boxShadow: "inset 0 0 0 3px #111", overflow: "hidden" }}>
        {[0, 1, 2, 3, 4, 5].map((i) => <div key={i} style={{ position: "absolute", left: 0, right: 0, top: i * mark, height: 2, background: "#4a4d52" }}><span style={{ position: "absolute", left: 6, top: 3, fontFamily: "monospace", fontWeight: 700, fontSize: narrow ? 10 : 12, color: "#2b2d31" }}>{`${Math.floor((84 - 6 * i) / 12)}'${(84 - 6 * i) % 12}"`}</span></div>)}
        {url && <img src={url} alt={career.name} width={img} height={img} style={{ position: "absolute", left: "50%", bottom: 0, transform: "translateX(-50%)", imageRendering: "pixelated" }} />}
        {/* the bars, clear of the height marks; his booking number held up in front of them */}
        <div style={{ position: "absolute", top: 0, bottom: 0, left: narrow ? 38 : 46, right: 0, background: `repeating-linear-gradient(90deg, rgba(0,0,0,0) 0 ${narrow ? 30 : 40}px, #18191b ${narrow ? 30 : 40}px ${narrow ? 36 : 47}px)` }} />
        <div style={{ position: "absolute", left: narrow ? 38 : 46, right: 0, top: mark * 0.6, height: narrow ? 6 : 8, background: "#18191b" }} />
        <div style={{ position: "absolute", left: "50%", bottom: 6, transform: "translateX(-50%)", background: "#111", color: "#f2f2f2", fontFamily: "monospace", fontWeight: 700, fontSize: narrow ? 11 : 13, padding: "3px 8px", boxShadow: "0 0 0 2px #888", whiteSpace: "nowrap" }}>{`No. ${inmate} · ${R.yr}`}</div>
      </div>
      <div style={{ ...BLOCK, fontSize: narrow ? 28 : 42, color: "#f2f2f2", letterSpacing: 1, marginTop: 10, lineHeight: 1.05 }}>{String(career.name).toUpperCase()}</div>
      <div style={{ fontFamily: SERIF, fontSize: narrow ? 14 : 18, color: "#cfd2d6", marginTop: 4 }}>Former {roleLine(career, R)}</div>
      <div style={{ fontFamily: SERIF, fontSize: narrow ? 16 : 21, color: "#f2f2f2", marginTop: narrow ? 8 : 12, lineHeight: 1.35 }}>{R.ended}.</div>
      <div style={{ fontFamily: SERIF, fontSize: narrow ? 13 : 15, color: "#aeb2b8", marginTop: 6, lineHeight: 1.35 }}>{R.born ? `Born ${R.born}${R.home ? ` in ${R.home}` : ""}. ` : ""}Banned from the league for life. The numbers stay in the book; the Hall of Fame will never call.</div>
    </div>
  );
}

export function FateCard({ career, T0, narrow }) {
  const f = career?.retired?.fate;
  if (f === "died") return <InMemoriam career={career} T0={T0} narrow={narrow} />;
  if (f === "jail") return <Jailed career={career} T0={T0} narrow={narrow} />;
  return null;
}
