// Easy Mode: the whole franchise behind one button. Same league, same engine, same season; the staff
// make the calls (contracts, free agency, the draft, the depth chart, trades are left alone) and you
// press CONTINUE. Drawn like a 16-bit sports broadcast: royal blue, chunky pixel lettering, gold
// numbers, pixelated club logos, green and red arrows for wins and losses.
import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { logoUrl, PA_LABELS } from "./ui.jsx";
import { trophySprite, SB_TROPHY_H } from "./arcade/lombardi.js";
import lombardiArt from "./assets/lombardi.webp";
import PixelLogo from "./PixelLogo.jsx";
const CareerDesigner = React.lazy(() => import("./CareerDesigner.jsx"));
import { MOBILE } from "./mobile.js";
import { headshotUrl } from "./headshots.js";
import { portraitSrc } from "./portraits.js";
import { depthOrderFor } from "./depth.js";
import { capSpace } from "./league.js";
import { yearlyAsk, maxYears } from "./negotiation.js";
import { FA_DAYS, MARKET_MIN, OVERPAY, bidsFor, committed, decideDay, standing } from "./faMarket.js";
import { nflSeeds, makeBracket, ROUND_NAMES, seedLabel } from "./playoffs.js";
import { sbName, sbNumber } from "./data/superbowls.js";
import mvpArt from "./assets/mvp.webp";
import opoyArt from "./assets/opoy.webp";
import dpoyArt from "./assets/dpoy.webp";
import oroyArt from "./assets/oroy.webp";
import droyArt from "./assets/droy.webp";
import sbmvpArt from "./assets/sbmvp.webp";
import jacketArt from "./assets/gold-jacket.webp";
import heismanArt from "./assets/heisman.webp";
import nattyArt from "./assets/natty.webp";
import PixelTrophy from "./PixelTrophy.jsx";
import { pixText, pixWidth } from "./arcade/pixfont.js";
import { awardRaces } from "./awards.js";
import { weekRecap } from "./weekRecap.js";
import { OFF_PLANS, DEF_PLANS } from "./gamePlan.js";
import { perSeason, OFFENSE as DEV_OFF, DEFENSE as DEV_DEF } from "./development.js";
import { appearanceFrom, kitColors, teamColors } from "./careerAppearance.js";
import { spriteURL, spriteGems } from "./proSprite.js";
import Sparkles from "./Sparkles.jsx";
import { spriteLook, spriteNumber, usesSprite } from "./spriteLook.js";
import { characterTags, money as cash } from "./careerCharacter.js";
import { timeMissed } from "./timeMissed.js";
import { FateCard } from "./CareerFate.jsx";
import { fmt as lfmt } from "./careerLegacy.js";
import { normName } from "./history.js";
import { CAREER_POS, agentOf, isVet, ringYears, legacyRating, legacyTier, xpToNext, careerRole, trustOf, hofScore, hofVerdict, careerTotals, HONOR_NAME, PERK_NAME, perkText, PACKAGES, TRAITS, traitSlots, nextTraitLevel, skillCost, POINTS_PER_LEVEL, pointsOf } from "./career.js";
import { archetypeOf } from "./careerIdentity.js";
import { inMyHof, saveToMyHof } from "./myHof.js";
import { isRookie, RookieDot } from "./PlayerTags.jsx";
import { InjTag } from "./InjuryTag.jsx";
import { injStatus } from "./injuries.js";
import { bodyCaps, capOf } from "./careerBody.js";
import { injuryRisk, whyText } from "./careerDurability.js";
import { CollegeRecord } from "./CareerCollege.jsx";
import { MilestoneMoment, PressConference, GmOffice, AgentCall, OffseasonPlan, CampReport, MentorCard, WakeUpCall, FreeAgentOffers } from "./CareerMoments.jsx";
import { CareerPaper, OutOfLeaguePaper } from "./CareerPaper.jsx";

const BASE = import.meta.env?.BASE_URL ?? "/";
const FONTS = `
@font-face { font-family: "Open Sans"; font-weight: 400 800; font-display: swap; src: url(${BASE}fonts/open-sans.woff2) format("woff2"); }
.ez * { box-sizing: border-box; }
.ez ::-webkit-scrollbar { width: 12px; } .ez ::-webkit-scrollbar-thumb { background: #0b2a8f; border: 3px solid #1d4ed8; } .ez ::-webkit-scrollbar-track { background: transparent; }
.ez-btn { font-family: "Segoe UI", "Open Sans", system-ui, sans-serif; font-weight: 700; cursor: pointer; letter-spacing: .2px; border: 0; transition: transform .06s, filter .1s; }
.ez-btn:hover { filter: brightness(1.12); } .ez-btn:active { transform: translateY(3px); }
.ez-row:hover { background: #00000008; } .ez-click { cursor: pointer; } .ez-click:hover { background: #eef3ff !important; }
@keyframes ezBlink { 50% { opacity: .35 } }
`;
// Segoe UI is Windows Vista's typeface; Open Sans (same designer, open licence) stands in where it isn't installed
const SANS = '"Segoe UI", "Open Sans", system-ui, sans-serif';
const H = { fontFamily: SANS, fontWeight: 800, color: "#fff", textShadow: "2px 2px 0 #0a1f6b" };
const GOLD = { fontFamily: SANS, fontWeight: 800, color: "#ffb300", textShadow: "2px 2px 0 #3a2200" };
const BLUE = "#1d4ed8", DEEP = "#0b2a8f";

// A player's photo as a 16-bit sprite: his ESPN headshot (or portrait-bank photo) cut to a head-and-
// shoulders square, shrunk to a few dozen pixels, held to a small palette, outlined in dark pixels and
// blown back up with no smoothing. Made once per photo and kept; any photo that won't load shows the
// club's pixel logo instead.
const FACES = new Map();
function spriteOf(src, res) {
  const key = `${src}|${res}`;
  if (!FACES.has(key)) FACES.set(key, new Promise((ok) => {
    const im = new Image(); im.crossOrigin = "anonymous";
    im.onerror = () => ok(null);
    im.onload = () => { try {
      const W = im.naturalWidth, Hh = im.naturalHeight, side = Math.min(W, Hh);
      const cv = document.createElement("canvas"); cv.width = cv.height = res; const c = cv.getContext("2d");
      c.imageSmoothingEnabled = true; c.imageSmoothingQuality = "high";
      c.drawImage(im, (W - side) / 2, 0, side, side, 0, 0, res, res);
      const d = c.getImageData(0, 0, res, res), a = d.data, q = (v) => Math.min(255, Math.round(v / 51) * 51);
      const solid = new Uint8Array(res * res);
      for (let i = 0; i < res * res; i++) { const o = i * 4; if (a[o + 3] > 120) { solid[i] = 1; a[o] = q(a[o]); a[o + 1] = q(a[o + 1]); a[o + 2] = q(a[o + 2]); a[o + 3] = 255; } else a[o + 3] = 0; }
      // a one-pixel dark outline round the figure, like a sprite
      for (let y = 0; y < res; y++) for (let x = 0; x < res; x++) { const i = y * res + x; if (solid[i]) continue;
        if ((x > 0 && solid[i - 1]) || (x < res - 1 && solid[i + 1]) || (y > 0 && solid[i - res]) || (y < res - 1 && solid[i + res])) { const o = i * 4; a[o] = 12; a[o + 1] = 18; a[o + 2] = 40; a[o + 3] = 255; } }
      c.putImageData(d, 0, 0); ok(cv.toDataURL());
    } catch { ok(null); } };
    im.src = src;
  }));
  return FACES.get(key);
}
// a career player you designed: his own portrait from the V4.1 renderer, in his club's colours (careerAppearance.js);
// anyone else, his photo
// anyone else without a real photo (every made-up draft class), a face from that same creator, his for life (spriteLook.js)
function PixelFace(props) { return props.p?.face?.career ? <CareerFace {...props} /> : usesSprite(props.p) ? <SpriteFace {...props} /> : <PhotoFace {...props} />; }
// (his diamonds twinkle on a face big enough to see them: a card, his own home; not every row of a roster)
const GLINT_MIN = 44;
function SpriteFace({ p, ab, clr, size = 40 }) {
  const app = appearanceFrom(spriteLook(p), { name: p.name, number: spriteNumber(p), position: p.pos }), kit = clr === "#6b7280" ? { jerseyHex: clr } : teamColors({ ab, clr }); /* (a free agent: plain grey) */
  const url = spriteURL(app, kit, "portrait");
  return <span style={{ position: "relative", width: size, height: size, flexShrink: 0, display: "inline-flex", alignItems: "flex-end", justifyContent: "center", overflow: "hidden", background: clr || "#1d4ed8", boxShadow: "inset 0 0 0 2px #0002" }}>{url && <img src={url} alt="" draggable="false" width={size} height={size} style={{ width: size, height: size, imageRendering: "pixelated", display: "block" }} />}{url && size >= GLINT_MIN && <Sparkles gems={spriteGems(app, kit, "portrait", 3)} px={size / 88} />}</span>;
}
function CareerFace({ p, clr, size = 40 }) {
  const f = p.face, app = appearanceFrom(f.career, { name: p.name, number: p.num ?? 0 }), kit = kitColors(f.kit), url = spriteURL(app, kit, "portrait");
  return <span style={{ position: "relative", width: size, height: size, flexShrink: 0, display: "inline-flex", alignItems: "flex-end", justifyContent: "center", overflow: "hidden", background: clr || "#1d4ed8", boxShadow: "inset 0 0 0 2px #0002" }}>{url && <img src={url} alt="" draggable="false" width={size} height={size} style={{ width: size, height: size, imageRendering: "pixelated", display: "block" }} />}{url && size >= GLINT_MIN && <Sparkles gems={spriteGems(app, kit, "portrait", 4)} px={size / 88} />}</span>;
}
function PhotoFace({ p, ab, clr, size = 40, res = 28 }) {
  const f = p?.face || {};
  const src = f.espn ? headshotUrl(f.espn, 160, !!f.cfb) : f.pid ? portraitSrc(f.pid) : null;
  const [url, setUrl] = useState(null), [bad, setBad] = useState(!src);
  useEffect(() => { let live = true; setUrl(null); setBad(!src); if (src) spriteOf(src, res).then((u) => { if (live) { if (u) setUrl(u); else setBad(true); } }); return () => { live = false; }; }, [src, res]);
  return <span style={{ width: size, height: size, flexShrink: 0, display: "inline-flex", alignItems: "flex-end", justifyContent: "center", overflow: "hidden", background: clr || "#1d4ed8", boxShadow: "inset 0 0 0 2px #0002" }}>
    {url ? <img src={url} alt="" draggable="false" style={{ width: size, height: size, imageRendering: "pixelated", display: "block" }} />
      : bad ? <PixelLogo ab={ab} size={size * 0.7} style={{ filter: "none", alignSelf: "center" }} /> : null}
  </span>;
}
const Arrow = ({ up, size = 16 }) => (
  <svg width={size} height={size * 0.7} viewBox="0 0 10 7" shapeRendering="crispEdges" aria-label={up ? "win" : "loss"} style={{ flexShrink: 0, filter: "drop-shadow(2px 2px 0 #0a1f6b)" }}>
    {up ? <path d="M5 0 L10 7 L0 7 Z" fill="#22c55e" /> : <path d="M0 0 L10 0 L5 7 Z" fill="#ef4444" />}
  </svg>
);
const Btn = ({ children, onClick, big, disabled, kind = "gold", style }) => {
  const k = { gold: ["#ffb300", "#8a5a00", "#1a1000"], blue: ["#3b6cf0", DEEP, "#fff"], dark: ["#0f2f9c", "#061a5c", "#dbe6ff"] }[kind];
  return <button className="ez-btn" onClick={onClick} disabled={disabled} style={{ background: k[0], color: k[2], boxShadow: `0 ${big ? 6 : 4}px 0 ${k[1]}, inset 0 3px 0 #ffffff40`, fontSize: big ? (MOBILE ? 19 : 22) : 14, padding: big ? (MOBILE ? "13px 18px" : "14px 28px") : "9px 15px", opacity: disabled ? 0.6 : 1, ...style }}>{children}</button>;
};

const POS_ORDER = ["QB", "RB", "FB", "WR", "TE", "LT", "LG", "C", "RG", "RT", "OL", "OT", "OG", "G", "T", "EDGE", "LE", "RE", "DE", "DT", "DL", "LB", "MLB", "OLB", "ILB", "CB", "S", "FS", "SS", "K", "P", "LS"];
const posRank = (p) => { const i = POS_ORDER.indexOf(p); return i < 0 ? 99 : i; };
// ratings as stars, in half steps: 59 is one star, 68 two, 77 three, 86 four, 95 five
export const starsOf = (v) => Math.max(0.5, Math.min(5, Math.round((((v || 50) - 50) / 9) * 2) / 2));
const STAR = "M5 0.4 L6.3 3.6 L9.8 3.8 L7.1 6.0 L8.0 9.5 L5 7.6 L2 9.5 L2.9 6.0 L0.2 3.8 L3.7 3.6 Z";
const Stars = ({ v, size = 14, color = "#e6a100" }) => { const n = starsOf(v); return (
  <span aria-label={`${n} of 5 stars`} style={{ display: "inline-flex", gap: 1, verticalAlign: "middle" }}>
    {[0, 1, 2, 3, 4].map((i) => { const f = Math.max(0, Math.min(1, n - i)); return (
      <svg key={i} width={size} height={size} viewBox="0 0 10 10" shapeRendering="geometricPrecision"><path d={STAR} fill="#d6d6cf" />{f > 0 && <path d={STAR} fill={color} style={{ clipPath: f < 1 ? "inset(0 50% 0 0)" : undefined }} />}</svg>); })}
  </span>); };
const OL = new Set(["LT", "LG", "C", "RG", "RT", "OL", "OT", "OG", "G", "T"]);
const grp = (pos) => (OL.has(pos) ? "OL" : pos);
// stat lines a fan reads, by position
const SPECIALIST_POS = new Set(["K", "P"]);
const statBits = (p) => { const s = p.ss || {}; const b = [];
  if (s.att) b.push(`${s.comp || 0}/${s.att} for ${s.passYds || 0} yds, ${s.passTD || 0} TD, ${s.passInt || 0} INT`);
  if (s.rushAtt && (p.pos !== "QB" || s.rushYds > 150)) b.push(`${s.rushAtt} rush, ${s.rushYds || 0} yds, ${s.rushTD || 0} TD`);
  if (s.rec) b.push(`${s.rec} rec, ${s.recYds || 0} yds, ${s.recTD || 0} TD`);
  if (s.tkl || s.sacks || s.ints) b.push([s.tkl || s.ast ? `${(s.tkl || 0) + (s.ast || 0)} tkl` : "", s.sacks ? `${s.sacks} sk` : "", s.ints ? `${s.ints} INT` : "", s.pd ? `${s.pd} PD` : ""].filter(Boolean).join(", "));
  if (s.fgA) b.push(`${s.fgM || 0}/${s.fgA} FG`);
  if (s.punts) b.push(`${s.punts} punts, ${(s.puntYds / Math.max(1, s.punts)).toFixed(1)} avg`);
  return b; };
const AWARD = [["mvp", "MVP"], ["opoy", "Offensive Player of the Year"], ["dpoy", "Defensive Player of the Year"], ["oroy", "Offensive Rookie of the Year"], ["droy", "Defensive Rookie of the Year"], ["cpoy", "Comeback Player of the Year"]];
// the lineup you set in Easy Mode: the skill spots and the defense's key men; the staff fill the rest
// (receivers X, Z and the slot; corners 1 and 2 outside and CB3, the nickel corner inside)
const SLOTS = { offense: [["QB", "QB", 0], ["RB", "RB", 0], ["WR1", "WR", 0], ["WR2", "WR", 1], ["SLOT", "WR", 2], ["TE", "TE", 0]], defense: [["LE", "DL", 0], ["RE", "DL", 3], ["MIKE", "LB", 1], ["CB1", "CB", 0], ["CB2", "CB", 1], ["CB3", "CB", 2], ["S", "S", 0]] };
// The Super Bowl in 8-bit, at the heart of the playoff tree: the Lombardi Trophy art the full game's
// bracket stands over its Super Bowl, put through an 8-bit filter (shrunk to 56 pixels tall, held to a
// five-step silver ramp spread over the trophy's own shades, hard edges, a dark outline) and blown back
// up with no smoothing, the game's numeral under it in the arcade's pixel font. Made once and kept.
function PixelSB({ yr, scale = 3.5 }) {
  const ref = useRef(null);
  const num = yr ? sbName(sbNumber(yr)).replace("Super Bowl ", "") : "";
  const px = num.length > 5 ? 1 : 2, numW = num ? pixWidth(num, px) + 2 : 0, numH = num ? 7 * px + 2 : 0;
  const W = Math.max(26, numW + 2), H = SB_TROPHY_H + 2 + (num ? 3 + numH : 0);
  useEffect(() => {
    let live = true;
    trophySprite().then((sp) => {
      const c = ref.current?.getContext("2d"); if (!live || !c) return;
      c.clearRect(0, 0, W, H);
      if (sp) c.drawImage(sp, Math.round((W - sp.width) / 2), 0);
      if (num) { // the numeral in silver, outlined in the trophy's dark blue
        const y = SB_TROPHY_H + 2 + 3 + 1, x = W / 2;
        for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, 1], [-1, 1], [1, -1]]) pixText(c, num, x + dx, y + dy, px, "#0a1028", "center");
        pixText(c, num, x, y, px, "#e6eaf0", "center");
      }
    });
    return () => { live = false; };
  }, [W, H, num, px]);
  return <canvas ref={ref} width={W} height={H} role="img" aria-label={yr ? sbName(sbNumber(yr)) : "Super Bowl"} style={{ width: W * scale, height: H * scale, imageRendering: "pixelated", display: "block", filter: "drop-shadow(4px 4px 0 #0a1f6b33)" }} />;
}

const rec = (t) => `${t.w || 0}-${t.l || 0}${t.t ? `-${t.t}` : ""}`;
const pct = (t) => ((t.w || 0) + (t.t || 0) * 0.5) / Math.max(1, (t.w || 0) + (t.l || 0) + (t.t || 0));

// ---- shared by the shell and the retirement page: the white page's type, the career stat columns, a
// stat tile, and the trophy case ----
const narrow = MOBILE;
const INK = "#151515", LINK = "#1a3fc4";
const PH = { fontFamily: SANS, fontWeight: 700, color: INK };
const NUM = { fontFamily: SANS, fontWeight: 800, color: INK, fontVariantNumeric: "tabular-nums" };
const SERIF = { fontFamily: 'Georgia, "Times New Roman", serif', color: "#1d1d1d" };
const CLUB = { fontFamily: SANS, fontWeight: 700, color: LINK };
const Mark = ({ children }) => <span style={{ ...SERIF, fontWeight: 700, background: "#fff23a", padding: "1px 5px", boxDecorationBreak: "clone", WebkitBoxDecorationBreak: "clone" }}>{children}</span>;
const Logo = (p) => <PixelLogo {...p} style={{ filter: "drop-shadow(2px 2px 0 #0002)", ...p.style }} />;
const CAREER_LINE = {
  QB: [["passYds", "Pass yds"], ["passTD", "TD"], ["passInt", "INT"], ["rushYds", "Rush yds"]],
  RB: [["rushYds", "Rush yds"], ["rushTD", "TD"], ["rec", "Rec"], ["recYds", "Rec yds"]],
  WR: [["rec", "Rec"], ["recYds", "Yds"], ["recTD", "TD"], ["tgt", "Tgt"]],
  TE: [["rec", "Rec"], ["recYds", "Yds"], ["recTD", "TD"], ["tgt", "Tgt"]],
  LB: [["tkl", "Tkl"], ["tfl", "TFL"], ["sacks", "Sacks"], ["ints", "INT"]],
  DL: [["tkl", "Tkl"], ["sacks", "Sacks"], ["tfl", "TFL"], ["qbH", "QB hits"]],
};
// as many whole rows as fit the space left (a phone held sideways has no room to scroll): fixed-height rows, the heading only when a row fits
function FitList({ items, rowH, head, headH = 0, render }) {
  const ref = useRef(null), [n, setN] = useState(0);
  useLayoutEffect(() => {
    const el = ref.current; if (!el) return;
    const f = () => setN(Math.max(0, Math.floor((el.clientHeight - headH) / rowH)));
    f(); const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(f) : null; ro?.observe(el); return () => ro?.disconnect();
  }, [rowH, headH]);
  const k = Math.min(n, items.length);
  return <div ref={ref} style={{ flex: "1 1 0", minHeight: 0, overflow: "hidden" }}>{k > 0 && head}{items.slice(0, k).map((it, i) => <div key={i} style={{ height: rowH, overflow: "hidden" }}>{render(it, i)}</div>)}</div>;
}
/* a list of items of any height: shows the ones that fit whole, hides the rest (no half-cut lines) */
function FitNews({ items, head, render }) {
  const ref = useRef(null), [k, setK] = useState(items.length);
  useLayoutEffect(() => {
    const el = ref.current; if (!el) return;
    const f = () => { const H = el.clientHeight; let n = 0; for (const c of el.querySelectorAll("[data-fit]")) { if (c.offsetTop + c.offsetHeight <= H + 1) n++; else break; } setK(n); };
    f(); const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(f) : null; ro?.observe(el); return () => ro?.disconnect();
  }, [items]);
  return <div ref={ref} style={{ flex: "1 1 0", minHeight: 0, overflow: "hidden", position: "relative" }}><div style={{ visibility: k > 0 ? "visible" : "hidden" }}>{head}</div>{items.map((it, i) => <div key={i} data-fit="1" style={{ visibility: i < k ? "visible" : "hidden" }}>{render(it, i)}</div>)}</div>;
}
const stat = (v, l) => <div key={l} style={{ textAlign: "center", minWidth: 0 }}><div style={{ ...NUM, fontSize: narrow ? 18 : 20 }}>{(v || 0).toLocaleString()}</div><div style={{ ...PH, fontSize: 11, color: "#666", whiteSpace: "nowrap" }}>{l}</div></div>;
const CASE = {
  off: [["mvp", mvpArt, "MVP"], ["opoy", opoyArt, "Offensive Player of the Year"], ["oroy", oroyArt, "Offensive Rookie of the Year"], ["sbmvp", sbmvpArt, "Super Bowl MVP"], ["ring", lombardiArt, "Super Bowl champion"], ["hof", jacketArt, "Hall of Fame"]],
  def: [["mvp", mvpArt, "MVP"], ["dpoy", dpoyArt, "Defensive Player of the Year"], ["droy", droyArt, "Defensive Rookie of the Year"], ["sbmvp", sbmvpArt, "Super Bowl MVP"], ["ring", lombardiArt, "Super Bowl champion"], ["hof", jacketArt, "Hall of Fame"]],
};
/* his trophy case: the trophy room's art as 8-bit pixels, the ones he can win at his position, lit (and counted) once he has them */
const nattyOf = (c) => (c.college?.seasons || []).filter((s) => (s.honors || []).includes("natty")).length;
const caseFor = (c) => { const heis = c.college?.heisman || 0, nat = nattyOf(c); return [...((c.college && (c.college.div === "FBS" || heis)) ? [["heisman", heismanArt, "Heisman Trophy"]] : []), ...((c.college && (c.college.div === "FBS" || nat)) ? [["natty", nattyArt, "College national champion"]] : []), ...CASE[["LB", "DE"].includes(c.key) ? "def" : "off"]]; };
const wonOf = (c, ringN, hof) => { const won = {}; for (const s of c.seasons || []) for (const h of s.honors || []) won[h] = (won[h] || 0) + 1; if (ringN) won.ring = ringN; if (hof) won.hof = 1; const heis = c.college?.heisman || 0; if (heis) won.heisman = heis; const nat = nattyOf(c); if (nat) won.natty = nat; return won; };
const chipsOf = (won) => [["ap1", "ALL-PRO"], ["ap2", "2ND-TEAM ALL-PRO"], ["pb", "PRO BOWL"], ["cpoy", "COMEBACK PLAYER"]].filter(([k]) => won[k]);
// his place in the books as chips (NFL red, a club's blue), and the whole list
// (a line: { t: with the club's full name, s: with its nickname }; short for the trophy case)
const recChip = (x, i, short = false) => { const t = typeof x === "string" ? x : short ? x.s || x.t : x.t, nfl = /\bNFL\b/.test(t); return <span key={i} style={{ ...PH, fontSize: short && narrow ? 10 : 11, color: "#fff", background: nfl ? "#b91c1c" : "#1d4ed8", padding: "3px 7px", boxShadow: `inset 0 0 0 2px ${nfl ? "#6b0f0f" : "#0b2a8f"}`, textTransform: "uppercase", lineHeight: 1.3 }}>{t}</span>; };
const REC_SHELF = narrow ? 2 : 6;
const recList = (lines) => <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>{lines.map((x, i) => recChip(x, i))}</div>;
const trophyShelf = (won, caseList, chips, recs = []) => (
        <div style={{ background: "linear-gradient(180deg, #2a1d12, #1a120b)", boxShadow: "inset 0 0 0 3px #111, 4px 4px 0 #0a1f6b", padding: narrow ? "8px 8px 6px" : "10px 14px 8px" }}>
          <div style={{ ...PH, fontSize: 12, color: "#f2d16b", letterSpacing: 1, marginBottom: 6 }}>TROPHY CASE</div>
          <div style={{ display: "grid", gridTemplateColumns: `repeat(${narrow && caseList.length > 6 ? Math.ceil(caseList.length / 2) : caseList.length}, minmax(0,1fr))`, gap: narrow ? 3 : 8, rowGap: 8 }}>{/* (a phone: more than six trophies go on two shelves, so no name is cut off) */}
            {caseList.map(([k, art, name]) => { const n = won[k] || 0; return (
              <div key={k} title={name} style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "flex-end", gap: 4, minWidth: 0, borderBottom: "4px solid #6b4a2b", paddingBottom: 4 }}>
                <PixelTrophy src={art} res={k === "hof" ? 26 : 30} height={narrow ? 40 : 76} lit={n > 0} label={name} />
                <div style={{ ...PH, fontSize: narrow ? 8.5 : 11, color: n ? "#ffd166" : "#8a7a66", textAlign: "center", lineHeight: 1.15, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", maxWidth: "100%" }}>{n > 1 ? `${n}x ` : ""}{{ heisman: "HEISMAN", natty: narrow ? "NATTY" : "NATL CHAMP", mvp: "MVP", opoy: "OPOY", dpoy: "DPOY", oroy: "OROY", droy: "DROY", sbmvp: "SB MVP", ring: narrow ? "RING" : "SUPER BOWL", hof: narrow ? "HOF" : "HALL OF FAME" }[k]}</div>
              </div>); })}
          </div>
          {(chips.length > 0 || recs.length > 0) && <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 8 }}>{chips.map(([k, l]) => <span key={k} style={{ ...PH, fontSize: 11, color: "#111", background: "#ffd166", padding: "3px 7px", boxShadow: "inset 0 0 0 2px #8a5a00" }}>{won[k] > 1 ? `${won[k]}x ` : ""}{l}</span>)}
            {recs.slice(0, REC_SHELF).map((x, i) => recChip(x, i, true))}{recs.length > REC_SHELF && <span style={{ ...PH, fontSize: 11, color: "#f2d16b", padding: "3px 2px" }}>+{recs.length - REC_SHELF} more in Records</span>}</div>}
        </div>
);
const ordn = (n) => { const s = ["th", "st", "nd", "rd"], v = n % 100; return `${n}${s[(v - 20) % 10] || s[v] || s[0]}`; };
// ---- the retirement page: his legacy, trophies and every club he played for (Career Mode, and the
// players saved to My Hall of Fame) ----
// keep a retired player for good: My Hall of Fame, on the main menu
function SaveToHof({ career, champs }) {
  const [saved, setSaved] = useState(() => inMyHof(career));
  return <div style={{ marginBottom: 14 }}>
    {saved ? <div style={{ ...SERIF, fontSize: 15, fontWeight: 700, color: "#15803d" }}>In My Hall of Fame. Open it from the main menu any time.</div>
      : <><Btn big onClick={() => setSaved(saveToMyHof(career, champs))}>Save to My Hall of Fame</Btn><div style={{ ...SERIF, fontSize: 13, color: "#666", marginTop: 6 }}>Keep his career for good, to look back on from the main menu.</div></>}
  </div>;
}
/* time missed (timeMissed.js): the totals, then every injury and suspension, newest first, with why and
   for how long. The Career tab and the retirement page both show it */
function MissedList({ tm, narrow, empty = "No time missed. Every injury and suspension lands here, with why and for how long." }) {
  return (
<div style={{ display: "flex", flexDirection: "column", gap: narrow ? 8 : 10 }}>
      <div style={{ display: "grid", gridTemplateColumns: `repeat(${tm.lostPay > 0 ? 4 : 3}, minmax(0,1fr))`, gap: 6, padding: narrow ? "6px 4px" : "8px 6px", background: "#f6f4ea", boxShadow: "inset 0 0 0 2px #e4e0c8" }}>
        {stat(tm.injuries, "Injuries")}{stat(tm.injWks, "Weeks hurt")}{stat(tm.suspGames, "Games susp.")}
        {tm.lostPay > 0 && <div style={{ textAlign: "center", minWidth: 0 }}><div style={{ ...NUM, fontSize: narrow ? 18 : 20, color: "#b91c1c" }}>{cash(tm.lostPay)}</div><div style={{ ...PH, fontSize: 11, color: "#666", whiteSpace: "nowrap" }}>Pay lost</div></div>}
      </div>
      {tm.rows.length ? tm.rows.map((r) => { const sus = r.kind === "suspension"; return (
        <div key={r.key} style={{ display: "grid", gridTemplateColumns: "minmax(0,1fr) auto", gap: 8, alignItems: "start", padding: narrow ? "6px 8px" : "8px 10px", background: r.now ? "#fff1f1" : "#fbfaf3", boxShadow: `inset 4px 0 0 ${sus ? "#7f1d1d" : "#dc2626"}, inset 0 0 0 2px ${r.now ? "#f3b4b4" : "#e8e3c8"}` }}>
          <div style={{ minWidth: 0, paddingLeft: 4 }}>
            <div style={{ display: "flex", alignItems: "baseline", gap: 6, flexWrap: "wrap" }}>
              <span style={{ ...PH, fontSize: 10, letterSpacing: 0.6, color: "#fff", background: sus ? "#7f1d1d" : "#dc2626", padding: "1px 5px" }}>{sus ? "SUSPENSION" : "INJURY"}</span>
              <b style={{ ...SERIF, fontSize: 15, color: INK }}>{r.title}</b>
              <span style={{ ...NUM, fontSize: 12, color: "#777" }}>{r.yr}{r.when ? ` · ${r.when}` : ""}</span>
            </div>
            <div style={{ ...SERIF, fontSize: 13, color: "#444", lineHeight: 1.3, marginTop: 2 }}>{r.why}</div>
            {r.after && <div style={{ ...SERIF, fontSize: 13, color: "#b91c1c", lineHeight: 1.3 }}>{r.after}</div>}
            {r.now && <div style={{ ...PH, fontSize: 12, color: "#b91c1c", marginTop: 2 }}>{r.now}</div>}
          </div>
          <div style={{ textAlign: "right" }}><div style={{ ...NUM, fontSize: narrow ? 18 : 20 }}>{r.games == null ? "-" : r.games}</div><div style={{ ...PH, fontSize: 11, color: "#666", whiteSpace: "nowrap" }}>{r.games == null ? "indef." : `${r.unit}${r.games === 1 ? "" : "s"}`}</div></div>
        </div>); }) : <div style={{ ...SERIF, fontSize: 15, color: "#555" }}>{empty}</div>}
    </div>);
}

export function LegacyPage({ career, champs = [], TEAMS, T, footer = null }) {
  const [hView, setHView] = useState("team"); // his clubs, or year by year
  const R = career.retired, T0 = TEAMS.find((x) => x.ab === R.team) || T, pos = CAREER_POS[career.key]?.pos || career.key;
  const seasons = career.seasons || [], tot = careerTotals(seasons), cols = CAREER_LINE[pos] || [];
  const _app = appearanceFrom(career.look, { name: career.name, number: R.num ?? 0, position: career.key }), url = spriteURL(_app, teamColors(T0), "full", 1);
  const ry = ringYears(career, champs), rings = ry.length, won = wonOf(career, rings, R.hof), owned = (TRAITS[career.key] || []).filter((x) => (career.traits || []).includes(x.id));
  const L = legacyRating(career, rings), tier = legacyTier(L, career.key), peak = Math.max(R.ovr || 0, ...seasons.map((s) => s.ovr || 0));
  const lc = L >= 88 ? "#b07a00" : L >= 74 ? "#15803d" : L >= 62 ? "#1d4ed8" : "#555";
  const abOf = (s) => TEAMS[s.ti]?.ab || (typeof s.team === "string" ? s.team : TEAMS[s.team]?.ab) || "";
  /* every club he played for, in the order he got there: his years, games and numbers there, and the rings he won with them */
  const clubs = []; for (const s of seasons) { const ab = abOf(s); let g = clubs.find((x) => x.ab === ab); if (!g) clubs.push((g = { ab, ti: s.ti, ys: [], ss: [] })); g.ys.push(s.yr); g.ss.push(s); }
  /* his seasons with a club, run by run: 2022-23, 2036 (a return is its own run, not one long span) */
  const span = (ys) => { const s = [...new Set(ys)].sort((x, y) => x - y), runs = []; for (const y of s) { const r = runs[runs.length - 1]; if (r && y === r[1] + 1) r[1] = y; else runs.push([y, y]); } return runs.map(([lo, hi]) => (lo === hi ? `${lo}` : `${lo}-${String(hi).slice(-2)}`)).join(", "); };
  const tdS = { padding: narrow ? "3px 4px" : "4px 6px", borderBottom: "1px solid #e8e3c8", ...NUM, fontSize: narrow ? 13 : 14, textAlign: "right", whiteSpace: "nowrap" };
  const th = (h, i, left) => <th key={h + i} style={{ ...PH, fontSize: 12, color: "#555", textAlign: left ? "left" : "right", padding: narrow ? "3px 4px" : "4px 6px", borderBottom: "2px solid #d6cc9c" }}>{h}</th>;
  const recs = career.recLines || [];
  const colS = (career.college?.seasons || []).filter((s) => !s.redshirt);
  /* the time he missed: his injuries (kept on the career) and his suspensions (kept at retirement) */
  const tmR = timeMissed(career, { incidents: R.incidents || [], lostPay: R.lostPay || 0 }), nMiss = tmR.rows.length;
  const tabs = [["team", `By team (${clubs.length})`], ["year", `Year by year (${seasons.length})`], ...(recs.length ? [["rec", `Records (${recs.length})`]] : []), ...(nMiss ? [["miss", `Time missed (${nMiss})`]] : []), ...(colS.length ? [["college", `College (${colS.length})`]] : [])];
  return (
    <div style={{ background: R.hof ? "linear-gradient(#fff8dc, #f5e6b0)" : "#fffdf2", boxShadow: `inset 0 0 0 4px ${R.hof ? "#d4a017" : "#d6cc9c"}`, padding: narrow ? 14 : 22 }}>
      {R.fate ? <FateCard career={career} T0={T0} narrow={narrow} /> : <div style={{ textAlign: "center" }}>
        <div style={{ ...PH, fontSize: narrow ? 13 : 15, letterSpacing: 2, color: R.hof ? "#8a5a00" : "#555" }}>{R.hof ? `PRO FOOTBALL HALL OF FAME · CLASS OF ${R.yr + 5}` : R.ended ? "CAREER OVER" : R.out ? "OUT OF THE LEAGUE" : "CAREER COMPLETE"}</div>
        <div style={{ ...CLUB, fontSize: narrow ? 28 : 36, marginTop: 6 }}>{career.name}</div>
        <div style={{ ...SERIF, fontSize: 16, color: "#444" }}>{CAREER_POS[career.key]?.label || career.key} · {career.startYr === R.yr ? R.yr : `${career.startYr} to ${R.yr}`} · {seasons.length} season{seasons.length === 1 ? "" : "s"}{clubs.length > 1 ? ` · ${clubs.length} clubs` : ""}</div>
          {R.ended && <div style={{ ...SERIF, fontSize: 15, color: "#b91c1c", marginTop: 6 }}>{R.ended}.</div>}
          {Array.isArray(R.presser) && R.presser[0] && <div style={{ ...SERIF, fontStyle: "italic", fontSize: 15, color: "#333", marginTop: 6, lineHeight: 1.4 }}>"{R.presser[0]}"</div>}
      </div>}
      <div style={{ display: "grid", gridTemplateColumns: narrow ? "auto 1fr" : "auto 1fr", gap: narrow ? 12 : 24, alignItems: "center", marginTop: 12 }}>
        <div style={{ display: "flex", justifyContent: "center" }}>{url && <span style={{ position: "relative", display: "inline-block", lineHeight: 0 }}><img src={url} alt={career.name} width={narrow ? 72 : 150} height={narrow ? 144 : 300} style={{ imageRendering: "pixelated" }} /><Sparkles gems={spriteGems(_app, teamColors(T0), "full")} px={(narrow ? 144 : 300) / 256} /></span>}</div>
        <div style={{ minWidth: 0 }}>
          {/* his legacy at his position */}
          <div style={{ display: "flex", alignItems: "center", gap: narrow ? 10 : 14 }}>
            <div style={{ textAlign: "center", flexShrink: 0, background: "#fff", padding: narrow ? "4px 8px" : "6px 12px", boxShadow: `inset 0 0 0 3px ${lc}, 3px 3px 0 #0a1f6b` }}><div style={{ ...PH, fontSize: 10, color: "#666", letterSpacing: 1 }}>LEGACY</div><div style={{ ...NUM, fontSize: narrow ? 32 : 42, color: lc, lineHeight: 1 }}>{L}</div></div>
            <div style={{ minWidth: 0 }}><div style={{ ...PH, fontSize: narrow ? 15 : 19, fontWeight: 700, color: lc, lineHeight: 1.2 }}>{tier}</div><div style={{ ...SERIF, fontSize: 13, color: "#555", marginTop: 2 }}>{R.verdict}{R.ended || R.out ? "" : ` · Hall of Fame case ${R.score} (85 gets in)`}{R.out ? <div style={{ color: "#b91c1c" }}>{R.out}.</div> : null}</div></div>
          </div>
          <div style={{ height: 8, background: "#e8e3c8", marginTop: 8, boxShadow: "inset 0 0 0 2px #d6cc9c" }}><div style={{ width: `${L}%`, height: "100%", background: lc }} /></div>
          <div style={{ ...SERIF, fontSize: 14, marginTop: 8, lineHeight: 1.45 }}>
            {rings > 0 && <div><b>{rings === 1 ? "Super Bowl champion" : `${rings}-time Super Bowl champion`}</b> ({ry.join(", ")})</div>}
            <div>Level {career.level}, peak OVR {peak}{owned.length > 0 ? ` · ${owned.map((x) => x.name).join(", ")}` : ""}</div>
            {career.earned > 0 && <div>Career earnings {cash(career.earned)}</div>}
          </div>
        </div>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: `repeat(${cols.length + 1}, minmax(0,1fr))`, gap: 6, marginTop: 12 }}>{stat(seasons.reduce((a, s) => a + (s.line?.gp || 0), 0), "Games")}{cols.map(([k, l]) => stat(tot[k], l))}</div>
      <div style={{ marginTop: 12 }}>{trophyShelf(won, caseFor(career), chipsOf(won), recs)}</div>
      {seasons.length > 0 && <>
        <div role="tablist" style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 14 }}>{tabs.map(([k, l]) => { const on = hView === k; return <button key={k} role="tab" aria-selected={on} className="ez-btn" onClick={() => setHView(k)} style={{ ...PH, fontSize: 13, padding: "6px 10px", minHeight: 32, border: 0, cursor: "pointer", color: on ? "#fff" : INK, background: on ? "#1d4ed8" : "#eef3ff", boxShadow: on ? "inset 0 -3px 0 #0b2a8f" : "inset 0 0 0 2px #c9d6f5" }}>{l}</button>; })}</div>
        {hView === "miss" ? <div style={{ marginTop: 8 }}><MissedList tm={tmR} narrow={narrow} /></div> : hView === "college" ? <div style={{ marginTop: 8 }}><CollegeRecord college={career.college} posKey={career.key} narrow={narrow} TH={th} TD={tdS} /></div> : hView === "rec" ? <div style={{ marginTop: 8 }}>{recList(recs)}</div> : <div style={{ overflowX: "auto", marginTop: 6 }}><table style={{ borderCollapse: "collapse", width: "100%", minWidth: 300 }}>
          {hView === "team" ? <>
            <thead><tr>{["Club", "Years", "Yrs", "G", ...cols.map((c) => c[1]), "SB"].map((h, i) => th(h, i, i < 2))}</tr></thead>
            <tbody>{clubs.map((g) => { const L2 = careerTotals(g.ss), rg = ry.filter((y) => g.ys.includes(y)).length; return <tr key={g.ab}>
              <td style={{ ...tdS, textAlign: "left" }}><span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}><Logo ab={g.ab} size={narrow ? 20 : 24} />{narrow ? g.ab : TEAMS.find((x) => x.ab === g.ab)?.name || g.ab}</span></td>
              <td style={{ ...tdS, textAlign: "left", whiteSpace: "normal", minWidth: 64 }}>{span(g.ys)}</td><td style={tdS}>{g.ys.length}</td><td style={tdS}>{L2.gp || 0}</td>
              {cols.map(([k]) => <td key={k} style={tdS}>{(L2[k] || 0).toLocaleString()}</td>)}<td style={{ ...tdS, color: rg ? "#b07a00" : "#999", fontWeight: rg ? 800 : 400 }}>{rg || "-"}</td></tr>; })}</tbody>
          </> : <>
            <thead><tr>{["Year", "Club", "OVR", "G", ...cols.map((c) => c[1])].map((h, i) => th(h, i, i < 2))}</tr></thead>
            <tbody>{seasons.map((s) => <tr key={s.yr}><td style={{ ...tdS, textAlign: "left" }}>{s.yr}{ry.includes(s.yr) ? " (SB)" : ""}</td><td style={{ ...tdS, textAlign: "left" }}>{abOf(s)}</td><td style={tdS}>{s.ovr}</td><td style={tdS}>{s.line?.gp || 0}</td>{cols.map(([k]) => <td key={k} style={tdS}>{(s.line?.[k] || 0).toLocaleString()}</td>)}</tr>)}</tbody>
          </>}
        </table></div>}
      </>}
      {(career.log || []).length > 0 && <div style={{ ...SERIF, fontSize: 13, color: "#555", marginTop: 10 }}>{career.log.map((x, i) => <div key={i}>{x.yr}: {x.text}</div>)}</div>}
      {footer}
    </div>
  );
}

// (his entry on any club's lists: after a move the shell's own club can lag behind where he is)
const findPro = (teams, pid) => { for (const t of teams || []) for (const l of ["roster", "ir", "ps"]) { const q = (t?.[l] || []).find((p) => p.id === pid); if (q) return q; } return null; };
export default function EasyShell({ onCareerCut = null, onCareerPaper = null, legacy = null, draftClass = null, retired = [], teams, TEAMS, ui, yr, wk, sp, sched, pb, log, msg, step, busy, onFull, onSave, onExport = null, onMenu, phaseLabel, depthOrder, ezPicks = {}, setEzPicks, awards, onResign, draft, onPick, trades, champs = [], seasonHistory = [], fa = [], faOpen = false, onSignFA, faMarket = null, onOffer = null, shop = null, canExt = null, extRoomFor = null, onExtend = null, devFocus = null, onDevFocus, powerRankings = [], ownerGoal = null, plan = null, career = null, onCareerUp = null, onCareerMoment = null, onCareerPresser = null, careerBiz = null, onCareerBiz = null, onNewCareer = null, onCareerLook = null, campDue = false, onCareerCamp = null, onCampSeen = null, mentorBeatDue = false }) {
  const [view, setView] = useState("home");
  const [sub, setSub] = useState(() => ({ team: "roster", stats: "pass", lineup: "offense", draft: "All", league: "leaders", lead: "pass", scope: "league", conf: teams[ui]?.c || "AFC", moves: sp === "draft" ? "draft" : sp === "freeagency" ? "fa" : "trade", fa: "All", scoreWk: null, board: "All" }));
  const [card, setCard] = useState(null);       // the player card open: { id, ti, p }
  const [upOpen, setUpOpen] = useState(false);  // Career Mode: the upgrades panel open
  const [retireAsk, setRetireAsk] = useState(false); // Career Mode: "are you sure?" before he retires
  const [clubLook, setClubLook] = useState(null); // Career Mode: an offering club's roster open, { ti, side, o }
  const [lookEd, setLookEd] = useState(null);   // Career Mode: the locker room open, { now: his look as he came in, draft: the change }
  const [slot, setSlot] = useState(null);       // the lineup spot being chosen
  const [devPick, setDevPick] = useState(null); // the development focus side being chosen
  const [walked, setWalked] = useState(() => new Set());
  const [gameBox, setGameBox] = useState(null); // a played game's box score, opened from its row
  const [cStat, setCStat] = useState("reg");
  const ut = teams[ui], T = TEAMS[ui];
  const narrow = MOBILE;
  // a phone on its side: the screen is short and wide, so the club, the tabs and Save go in a rail down the left
  // and the page gets the whole height (portrait and the desktop keep their own layouts)
  const landNow = () => MOBILE && typeof window !== "undefined" && window.innerWidth > window.innerHeight && window.innerHeight < 560;
  const [land, setLand] = useState(landNow);
  useEffect(() => { const f = () => setLand(landNow()); window.addEventListener("resize", f); window.addEventListener("orientationchange", f); return () => { window.removeEventListener("resize", f); window.removeEventListener("orientationchange", f); }; }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const games = (sched || []).filter((g) => g.played && (g.h === ui || g.a === ui)).sort((a, b) => (+b.wk || 0) - (+a.wk || 0));
  const poM = sp === "playoffs" && pb && pb.ch == null ? (pb.m || []).find(([h, a]) => h === ui || a === ui) : null;
  const next = sp === "regular" ? (sched || []).find((g) => g.wk === wk + 1 && !g.played && (g.h === ui || g.a === ui)) : poM ? { h: poM[0], a: poM[1], po: true } : null;
  /* who you play, in a line: the playoffs name the round and their seed; the Super Bowl is neutral ground */
  const nextLine = (opp) => { if (!opp) return ""; const oi = next.h === ui ? next.a : next.h, sl = next.po ? seedLabel(pb, oi) : "";
    if (next.po && (pb.seeds ? pb.rd === 4 : (pb.m || []).length === 1)) return `${yr ? sbName(sbNumber(yr)) : "The Super Bowl"} against the ${opp.city} ${opp.name}${sl ? ` (${sl})` : ""}.`;
    return `${next.h === ui ? "Home against" : "On the road at"} the ${opp.city} ${opp.name}${sl ? ` (${sl})` : ""}.`; };
  const res = (g) => { const home = g.h === ui, us = home ? g.hs : g.as, them = home ? g.as : g.hs; return { opp: home ? g.a : g.h, home, us, them, win: us > them, tie: us === them }; };
  const tabs = [["home", "Home"], ...(career ? [["career", "Career"]] : []), ["team", "Team"], ["schedule", "Schedule"], ["league", "League"], ["playoffs", "Playoffs"], ...(career ? [] : [["moves", "Moves"]])]; // (Career Mode: you play, you don't trade or sign: no Moves tab)
  const openCard = (p, ti = ui) => setCard({ id: p.id, ti, p });
  const setS = (k, v) => setSub((x) => ({ ...x, [k]: v }));

  // inside the white page: crisp sans headings, newspaper serif, blue names, a yellow highlighter
  const Face = ({ p, size = 36, res: r = 28, ti = ui }) => <PixelFace p={p} ab={TEAMS[ti]?.ab || T.ab} clr={ti < 0 ? "#6b7280" : TEAMS[ti]?.clr || T.clr} size={size} res={r} />;
  const Row = ({ children, style, onClick }) => <div className={onClick ? "ez-row ez-click" : "ez-row"} onClick={onClick} style={{ display: "flex", alignItems: "center", gap: narrow ? 10 : 14, padding: narrow ? "6px 4px" : "6px 10px", borderBottom: "2px solid #e4e4dc", ...style }}>{children}</div>;
  // Team and League, in the Playoffs tab's look: a page's views (and a stat pick) on one slim strip of equal
  // cells, the one you're on filled (a phone gets the short labels); a section's title on a ruled line;
  // a help note as one quiet line.
  const Seg = ({ items, on, set, mb = 12 }) => <div role="tablist" style={{ display: "grid", gridTemplateColumns: items.length > 5 ? items.map(() => "minmax(min-content,auto)").join(" ") : `repeat(${items.length}, minmax(0,1fr))`, background: "#f6f4ea", boxShadow: "inset 0 0 0 2px #1a1a1a, 3px 3px 0 #0a1f6b", marginBottom: mb }}>{items.map(([k, l, s], i) => { const a = on === k; return <button key={k} role="tab" aria-selected={a} title={l} className="ez-btn" onClick={() => set(k)} style={{ ...PH, fontSize: narrow ? 12 : 14, fontWeight: 700, padding: narrow ? "8px 1px" : "9px 6px", border: 0, minWidth: 0, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", background: a ? "#1d4ed8" : "transparent", color: a ? "#fff" : INK, boxShadow: [i ? "inset 2px 0 0 #1a1a1a" : "", a ? "inset 0 -3px 0 #0b2a8f, inset 0 2px 0 #1a1a1a" : ""].filter(Boolean).join(", ") || "none", cursor: "pointer" }}>{narrow && s ? s : l}</button>; })}</div>;
  const Sec = ({ children, right = null, mt = 0 }) => <div style={{ display: "flex", alignItems: "center", gap: 8, margin: `${mt}px 0 6px` }}><span style={{ ...PH, fontSize: 12, fontWeight: 700, letterSpacing: 1, color: "#444", textTransform: "uppercase", whiteSpace: "nowrap" }}>{children}</span><span style={{ flex: 1, height: 2, background: "#d6cc9c", minWidth: 12 }} />{right}</div>;
  const Hint = ({ children }) => <div style={{ ...SERIF, fontSize: 13, color: "#666", lineHeight: 1.4, margin: "0 0 8px" }}>{children}</div>;
  const Chips = ({ items, on, set }) => <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 12 }}>{items.map(([k, l]) => <button key={k} className="ez-btn" onClick={() => set(k)} style={{ fontSize: 14, padding: "6px 12px", background: on === k ? "#1d4ed8" : "#e8ecf5", color: on === k ? "#fff" : INK, boxShadow: on === k ? "0 3px 0 #0b2a8f" : "0 3px 0 #c5ccdc" }}>{l}</button>)}</div>;
  const roster = ut?.roster || [];

  const gameRow = (g, i) => { const r = res(g); return (
    <Row key={i} onClick={g.boxH || g.boxA ? () => setGameBox(g) : undefined}>
      {r.tie ? <span style={{ width: 16 }} /> : <Arrow up={r.win} />}
      <span style={{ ...PH, fontSize: 13, minWidth: narrow ? 50 : 70, whiteSpace: "nowrap", color: "#555" }}>{/^P/.test(String(g.wk)) ? "Playoff" : `Week ${g.wk}`}</span>
      <Logo ab={T.ab} size={narrow ? 28 : 32} />
      <span style={{ ...NUM, fontSize: narrow ? 18 : 21, flex: 1, textAlign: "center" }}>{r.us}-{r.them}</span>
      <span style={{ ...PH, fontSize: 13, color: "#555" }}>{r.home ? "vs" : "at"}</span>
      <Logo ab={TEAMS[r.opp]?.ab} size={narrow ? 28 : 32} />
    </Row>); };
  const divRows = (c, d) => teams.map((t, i) => ({ t, i })).filter((x) => x.t.c === c && x.t.d === d).sort((a, b) => pct(b.t) - pct(a.t) || (b.t.pf - b.t.pa) - (a.t.pf - a.t.pa)).map((x, k) => (
    <Row key={x.i} style={{ gap: 10, padding: "5px 4px", background: x.i === ui ? "#fff9c4" : undefined }}>
      <span style={{ ...PH, fontSize: 13, width: 16, color: "#666" }}>{k + 1}</span>
      <Logo ab={TEAMS[x.i].ab} size={26} />
      <span style={{ ...CLUB, fontSize: 15, flex: 1, minWidth: 0, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{TEAMS[x.i].name}</span>
      <span style={{ ...NUM, fontSize: 16 }}>{rec(x.t)}</span>
    </Row>));
  // (tags: small marks after the name, like the roster's rookie and injury tags)
  const playerRow = (p, extra, onClick = () => openCard(p), ti = ui, tags = null) => (
    <Row key={p.id} onClick={onClick} style={{ gap: 12 }}>
      <span style={{ ...PH, fontSize: 13, width: 36, color: "#555" }}>{p.pos}</span>
      <Face p={p} size={narrow ? 34 : 36} ti={ti} />
      {tags !== null ? <span style={{ flex: 1, minWidth: 0, display: "flex", alignItems: "center", gap: 5 }}><span style={{ ...CLUB, fontSize: 16, minWidth: 0, lineHeight: 1.15 }}>{p.name}</span>{tags}</span>
        : <span style={{ ...CLUB, fontSize: 16, flex: 1, minWidth: 0, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{p.name}</span>}
      {extra}
    </Row>);

  // ---- Home: this week and the one button; in the off-season, the decisions that are yours ----
  const expiring = roster.filter((p) => (p.contract || 0) <= 1 && !p.ext).sort((a, b) => b.ovr - a.ovr);
  const kept = roster.filter((p) => p.resigned?.yr === yr);
  const dealOf = (p) => { const yrs = Math.max(1, Math.min(maxYears(p), p.age <= 27 ? 4 : p.age <= 30 ? 3 : 2)); return { yrs, sal: yearlyAsk(p, yrs, "resign") }; };
  const room = ut ? capSpace(ut) : 0;
  const resignPanel = () => (
    <div style={{ marginTop: 18 }}>
      <div style={{ display: "flex", alignItems: "baseline", gap: 12, flexWrap: "wrap", marginBottom: 6 }}><Mark>Contracts ending</Mark><span style={{ ...SERIF, fontSize: 15 }}>Cap space: <b style={NUM}>${room.toFixed(1)}M</b></span></div>
      {!expiring.length && <div style={{ ...SERIF, fontSize: 16, padding: "6px 2px" }}>{kept.length ? "Everyone you wanted is signed." : "Nobody's contract is up this year."}</div>}
      <div style={{ maxHeight: narrow ? undefined : 300, overflowY: narrow ? undefined : "auto" }}>
        {expiring.map((p) => { const d = dealOf(p), gone = walked.has(p.id), afford = d.sal <= room; return playerRow(p, <>
          <span style={{ ...NUM, fontSize: 16, width: 30, textAlign: "right" }}>{p.ovr}</span>
          <span style={{ ...SERIF, fontSize: 14, width: narrow ? 74 : 110, textAlign: "right", color: gone ? "#999" : INK }}>{d.yrs} yr, ${d.sal}M</span>
          {gone ? <button className="ez-btn" onClick={(e) => { e.stopPropagation(); setWalked((s) => { const n = new Set(s); n.delete(p.id); return n; }); }} style={{ fontSize: 13, padding: "6px 10px", background: "#eee", color: "#666" }}>Leaving · undo</button> : <>
            <button className="ez-btn" disabled={!afford} title={afford ? "" : "Not enough cap space"} onClick={(e) => { e.stopPropagation(); onResign(p, d.sal, d.yrs); }} style={{ fontSize: 13, padding: "6px 10px", background: afford ? "#22a447" : "#b9c2b9", color: "#fff", boxShadow: "0 3px 0 #146b2c" }}>Re-sign</button>
            <button className="ez-btn" onClick={(e) => { e.stopPropagation(); setWalked((s) => new Set(s).add(p.id)); }} style={{ fontSize: 13, padding: "6px 10px", background: "#e8ecf5", color: INK, boxShadow: "0 3px 0 #c5ccdc" }}>Let walk</button></>}
        </>); })}
      </div>
      {kept.length > 0 && <div style={{ ...SERIF, fontSize: 14, marginTop: 8, color: "#444" }}>Re-signed: {kept.map((p) => p.name).join(", ")}</div>}
    </div>);

  // one club's offer: what they get, what you get, yes or no
  const offerCard = (o, yes, no) => { const t = TEAMS[o.fromTm] || {}; return (
    <div key={o.id} style={{ background: "#fff", boxShadow: "inset 0 0 0 3px #c9d6f5", padding: narrow ? "10px 8px" : "12px 14px", marginBottom: 12 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 6 }}><Logo ab={t.ab} size={30} /><span style={{ ...CLUB, fontSize: 17 }}>The {t.city} {t.name} offer</span></div>
      <div style={{ ...SERIF, fontSize: 14, color: "#555", margin: "2px 0" }}>They get</div>
      {playerRow(o.want, <><Stars v={o.want.ovr} size={narrow ? 12 : 14} />{!narrow && <span style={{ ...NUM, fontSize: 16, width: 30, textAlign: "right" }}>{o.want.ovr}</span>}</>)}
      <div style={{ ...SERIF, fontSize: 14, color: "#555", margin: "8px 0 2px" }}>You get</div>
      {o.give && playerRow(o.give, <><Stars v={o.give.ovr} size={narrow ? 12 : 14} />{!narrow && <span style={{ ...NUM, fontSize: 16, width: 30, textAlign: "right" }}>{o.give.ovr}</span>}</>, () => openCard(o.give, o.fromTm), o.fromTm)}
      {(o.givePicks || []).map((pk) => <div key={pk.id} style={{ ...CLUB, fontSize: 15, padding: "5px 4px" }}>{pk.yr ? `${pk.yr} ` : ""}round {pk.rd} draft pick{pk.overall ? ` (#${pk.overall})` : ""}</div>)}
      <div style={{ display: "flex", gap: 10, marginTop: 10 }}>
        <button className="ez-btn" onClick={() => yes(o)} style={{ fontSize: 15, padding: "8px 18px", background: "#22a447", color: "#fff", boxShadow: "0 3px 0 #157a32" }}>Yes, trade</button>
        <button className="ez-btn" onClick={() => no(o)} style={{ fontSize: 15, padding: "8px 18px", background: "#e8ecf5", color: INK, boxShadow: "0 3px 0 #c5ccdc" }}>No thanks</button>
      </div>
    </div>); };
  // trade deadline day: a few clubs call with offers (a player, draft picks or both, for one of yours);
  // yes makes the trade, no turns it down. Anything left unanswered lapses when the day ends.
  const tradePanel = () => (
    <div style={{ marginTop: 18 }}>
      <div style={{ marginBottom: 6 }}><Mark>Trade offers</Mark> <span style={{ ...SERIF, fontSize: 15 }}>Say yes or no to each. Offers left open expire when the day ends.</span></div>
      {!trades.offers.length && <div style={{ ...SERIF, fontSize: 16, padding: "6px 2px" }}>No offers left on the table.</div>}
      {trades.offers.map((o) => offerCard(o, trades.yes, trades.no))}
    </div>);

  const cur = draft?.picks?.[draft.idx];
  const myCall = !career && sp === "draft" && cur && cur.owner === ui && cur.rd <= 3; // (Career Mode: the front office makes the club's picks, so the draft never waits on you)
  const draftPanel = () => {
    const f = sub.draft, cls = (draft?.cls || []).filter((b) => f === "All" || grp(b.pos) === f).sort((a, b) => (b.pot * 0.6 + b.ovr * 0.4) - (a.pot * 0.6 + a.ovr * 0.4)).slice(0, 40);
    const mine = (draft?.log || []).filter((d) => d.owner === ui);
    return (<div style={{ marginTop: 16 }}>
      {cur && <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 10 }}><Logo ab={TEAMS[cur.owner]?.ab} size={30} /><span style={{ ...SERIF, fontSize: 16 }}><Mark>Round {cur.rd}, pick {cur.overall}:</Mark> {myCall ? "you're on the clock. Pick a player." : `the ${TEAMS[cur.owner]?.name} are picking.`}</span></div>}
      {myCall && <>
        <Chips items={["All", "QB", "RB", "WR", "TE", "OL", "DL", "LB", "CB", "S"].map((k) => [k, k])} on={f} set={(v) => setS("draft", v)} />
        <div style={{ display: "flex", ...PH, fontSize: 12, color: "#666", padding: "0 10px 4px", gap: 12 }}><span style={{ width: 36 }}>Pos</span><span style={{ flex: 1 }}>Prospect</span><span style={{ width: narrow ? 70 : 84 }}>Now</span><span style={{ width: narrow ? 70 : 84 }}>Potential</span><span style={{ width: 64 }} /></div>
        <div style={{ maxHeight: narrow ? undefined : 330, overflowY: narrow ? undefined : "auto" }}>
          {cls.map((b) => <Row key={b.id} style={{ gap: 12 }}>
            <span style={{ ...PH, fontSize: 13, width: 36, color: "#555" }}>{b.pos}</span>
            <span style={{ flex: 1, minWidth: 0 }}><span style={{ ...CLUB, fontSize: 15, display: "block", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{b.name}</span><span style={{ ...SERIF, fontSize: 13, color: "#666" }}>{b.college || b.school || ""}{b.age ? `${b.college || b.school ? ", " : ""}age ${b.age}` : ""}</span></span>
            <span style={{ width: narrow ? 70 : 84 }}><Stars v={b.ovr} size={narrow ? 12 : 15} /></span>
            <span style={{ width: narrow ? 70 : 84 }}><Stars v={b.pot} size={narrow ? 12 : 15} color="#1d4ed8" /></span>
            <button className="ez-btn" onClick={() => onPick(b)} style={{ width: 64, fontSize: 13, padding: "6px 0", background: "#ffb300", color: "#1a1000", boxShadow: "0 3px 0 #8a5a00" }}>Draft</button>
          </Row>)}
        </div></>}
      {mine.length > 0 && <div style={{ marginTop: 12 }}><Mark>Your picks</Mark>{mine.map((d) => <Row key={d.player?.id || d.overall} style={{ gap: 10 }}><span style={{ ...PH, fontSize: 13, width: 54, color: "#555" }}>Rd {d.rd}</span><span style={{ ...PH, fontSize: 13, width: 36 }}>{d.player?.pos}</span><span style={{ ...CLUB, fontSize: 15, flex: 1 }}>{d.player?.name}</span><Stars v={d.player?.pot} size={13} color="#1d4ed8" /></Row>)}</div>}
    </div>);
  };

  // ---- this week's game plan: the staff's pick, or yours (it lasts the week) ----
  const SHORT_PLAN = { run_stop: "Stack the box", coverage: "Coverage" };
  const planCard = () => {
    const row = (side, list) => { const cur = plan.cur?.[side], why = plan.opts?.[side]?.[cur]?.why; return (
      <div style={{ marginTop: 8 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
          <span style={{ ...PH, fontSize: 13, width: 62, color: "#555" }}>{side === "off" ? "Offense" : "Defense"}</span>
          {list.map((o) => { const on = cur === o.key, best = plan.best?.[side] === o.key; return <button key={o.key} className="ez-btn" onClick={() => plan.pick(side, o.key)} style={{ fontSize: 13, padding: "5px 10px", background: on ? "#1d4ed8" : "#e8ecf5", color: on ? "#fff" : INK, boxShadow: on ? "0 3px 0 #0b2a8f" : "0 3px 0 #c5ccdc" }}>{SHORT_PLAN[o.key] || o.label}{best ? " ★" : ""}</button>; })}
        </div>
        {why && <div style={{ ...SERIF, fontSize: 13, color: "#555", margin: "4px 0 0 70px" }}>{why.replace(/^\w/, (c) => c.toUpperCase())}.</div>}
      </div>); };
    return (<div style={{ marginTop: 12, padding: narrow ? "8px 8px 10px" : "10px 12px 12px", background: "#f6f8fd", boxShadow: "inset 0 0 0 2px #dbe3f5" }}>
      <div style={{ display: "flex", alignItems: "baseline", gap: 10, flexWrap: "wrap" }}><Mark>Game plan</Mark><span style={{ ...SERIF, fontSize: 14, color: "#555" }}>{plan.auto ? "The staff's pick for this opponent (★). Change it for this week if you like." : "Your call for this week."}</span>
        {!plan.auto && <button className="ez-btn" onClick={plan.staff} style={{ fontSize: 13, padding: "4px 10px", background: "#e8ecf5", color: INK, boxShadow: "0 3px 0 #c5ccdc" }}>Let the staff pick</button>}</div>
      {row("off", OFF_PLANS)}{row("def", DEF_PLANS)}
    </div>);
  };
  // ---- the week in review (Home): your game and your best in it, the league's players of the week, the
  // upset, the game of the week, the milestones (weekRecap.js). The last week played, or the last round. ----
  const recapCard = () => {
    let wkGames = null, title = "";
    const rounds = (pb?.res || []).filter((r) => r.hs != null);
    if (sp === "playoffs" && rounds.length) { const rd = Math.max(...rounds.map((r) => r.rd || 0)); wkGames = rounds.filter((r) => r.rd === rd); title = `${ROUND_NAMES[rd]} recap`; }
    else if (sp === "regular") {
      const reg = (sched || []).filter((g) => g.played && !/^P/.test(String(g.wk)) && g.hs != null);
      const last = reg.length ? Math.max(...reg.map((g) => +g.wk || 0)) : 0;
      if (last) { wkGames = reg.filter((g) => +g.wk === last); title = `Week ${last} recap`; }
    }
    const po = sp === "playoffs", r = wkGames && weekRecap(wkGames, teams, ui, { playoff: po });
    const offLine = () => { if (!po) return `The ${T.name} were off this week.`; const seeded = [...(pb?.seeds?.AFC || []), ...(pb?.seeds?.NFC || [])].includes(ui); if (!seeded) return `The ${T.name} aren't in the playoffs.`; return (pb?.res || []).some((x) => (x.h === ui || x.a === ui) && x.w !== ui) ? `The ${T.name}' season is over.` : `The ${T.name} had the bye.`; };
    if (!r) return null;
    const who = (x, label) => { if (!x) return null; const p = teams[x.ti]?.roster?.find((q) => String(q.id) === String(x.id));
      return <Row key={`${label}-${x.id}`} onClick={p ? () => openCard(p, x.ti) : undefined} style={{ gap: narrow ? 8 : 10, padding: "6px 4px", alignItems: "center" }}>
        {label && <span style={{ ...PH, fontSize: 11, color: "#7a5600", background: "#ffe08a", padding: "2px 5px", flexShrink: 0 }}>{label}</span>}
        {p ? <Face p={p} size={narrow ? 34 : 38} ti={x.ti} /> : <Logo ab={TEAMS[x.ti]?.ab} size={30} />}
        <span style={{ flex: 1, minWidth: 0 }}><Name size={15} me={x.ti === ui}>{x.name}</Name><span style={{ ...SERIF, fontSize: 13, color: "#555", display: "block", lineHeight: 1.3 }}>{x.pos}{x.ti !== ui ? `, ${TEAMS[x.ti]?.name}` : ""}{x.line ? `: ${x.line}` : ""}</span></span>
        {x.ti !== ui && <Logo ab={TEAMS[x.ti]?.ab} size={24} />}
      </Row>; };
    const nm = (i) => TEAMS[i]?.name, line = (g) => (g.as > g.hs ? `${nm(g.a)} ${g.as}, ${nm(g.h)} ${g.hs}` : `${nm(g.h)} ${g.hs}, ${nm(g.a)} ${g.as}`), /* (the winner first) */ box = (g) => (g.boxH || g.boxA ? () => setGameBox({ ...g, wk: g.rd ? ROUND_NAMES[g.rd] : g.wk }) : undefined);
    const item = (key, tag, txt, onClick) => <div key={key} className={onClick ? "ez-click" : undefined} onClick={onClick} style={{ ...SERIF, fontSize: 15, lineHeight: 1.4, padding: "6px 4px", borderBottom: "2px solid #e4e4dc" }}><b style={{ ...PH, fontSize: 12, color: "#1d4ed8", textTransform: "uppercase", letterSpacing: 0.4, marginRight: 6 }}>{tag}</b>{txt}</div>;
    return (<div style={{ marginBottom: 18 }}>
      <div style={{ marginBottom: 6, fontSize: 16 }}><Mark>{title}</Mark></div>
      {r.mine ? gameRow(r.mine.wk == null ? { ...r.mine, wk: `P${r.mine.rd || ""}` } : r.mine, "recap-mine") : <div style={{ ...SERIF, fontSize: 15, padding: "6px 4px" }}>{offLine()}</div>}
      {r.stars.length > 0 && <><div style={{ ...PH, fontSize: 12, color: "#555", textTransform: "uppercase", letterSpacing: 0.5, margin: "8px 4px 0" }}>Your best</div>{r.stars.map((x) => who(x))}</>}
      {(r.potw.off || r.potw.def) && <><div style={{ ...PH, fontSize: 12, color: "#555", textTransform: "uppercase", letterSpacing: 0.5, margin: "10px 4px 0" }}>Players of the week</div>{who(r.potw.off, "OFF")}{who(r.potw.def, "DEF")}</>}
      {(r.upset || r.gotw || r.milestones.length > 0) && <div style={{ ...PH, fontSize: 12, color: "#555", textTransform: "uppercase", letterSpacing: 0.5, margin: "10px 4px 0" }}>Around the league</div>}
      {r.upset && item("upset", "Upset", `The ${nm(r.upset.w)} (${rec(teams[r.upset.w])}) beat the ${nm(r.upset.l)} (${rec(teams[r.upset.l])}): ${line(r.upset.g)}.`, box(r.upset.g))}
      {r.gotw && item("gotw", "Game of the week", `${line(r.gotw)}${Math.abs(r.gotw.hs - r.gotw.as) <= 3 ? ", down to the wire" : ""}.`, box(r.gotw))}
      {r.milestones.map((m, i) => item(`m${i}`, "Milestone", `${m.text}.`, (() => { const p = teams[m.ti]?.roster?.find((q) => String(q.id) === String(m.id)); return p ? () => openCard(p, m.ti) : undefined; })()))}
    </div>);
  };
  // ---- Career Mode: your player, front and center (career.js) ----
  // his skill points and traits: spend a point on a position skill; every five levels, a trait
  const upgrades = (me, tight = false) => {
    const pts = pointsOf(career), slots = traitSlots(career), owned = (TRAITS[career.key] || []).filter((t) => (career.traits || []).includes(t.id)), nxt = nextTraitLevel(career);
    const skills = Object.entries(me.posAttrs || {}).filter(([, v]) => typeof v === "number");
    const bodyCaps0 = career.body ? bodyCaps(career.key, career.body.ht, career.body.wt) : null; // (his frame's ceilings: careerBody.js)
    return (
      <div style={{ marginTop: tight ? 8 : 10, padding: tight ? "6px 8px" : "8px 10px", background: "#fffdf2", boxShadow: "inset 0 0 0 2px #d6cc9c" }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, flexWrap: tight ? "nowrap" : "wrap" }}>
          <div style={{ ...SERIF, fontSize: 15, minWidth: 0, lineHeight: tight ? 1.2 : undefined }}><b style={{ color: pts ? "#15803d" : "#111" }}>{pts} skill point{pts === 1 ? "" : "s"}</b>{slots ? <b style={{ color: "#b45309" }}> · trait ready</b> : null}{tight ? <div style={{ color: "#666", fontSize: 12 }}>{isVet(me.age) ? "Banked, no more coming" : `${POINTS_PER_LEVEL} a level${!slots && nxt ? ` · next trait at level ${nxt}` : ""}`}</div> : <span style={{ color: "#666", fontSize: 13 }}> ({isVet(me.age) ? "banked, no more coming" : `${POINTS_PER_LEVEL} a level`})</span>}</div>
          {onCareerUp && <Btn kind="blue" onClick={() => setUpOpen((o) => !o)} style={tight ? { padding: "7px 10px", fontSize: 14, flex: "none" } : undefined}>{upOpen ? (tight ? "Close" : "Close upgrades") : tight && slots ? "Pick a trait" : pts ? "Spend points" : "Upgrades"}</Btn>}
        </div>
        {owned.length > 0 && <div style={{ display: "flex", flexWrap: "wrap", gap: tight ? 4 : 6, marginTop: tight ? 4 : 6 }}>{owned.map((t) => <span key={t.id} title={t.desc} style={{ ...PH, fontSize: tight ? 11 : 12, padding: tight ? "1px 6px" : "3px 7px", background: "#1d4ed8", color: "#fff" }}>{t.name}</span>)}</div>}
        {onCareerUp && slots > 0 && (!tight || upOpen) && <div style={{ marginTop: 8 }}>
          <div style={{ ...PH, fontSize: 12, color: "#b45309", textTransform: "uppercase", letterSpacing: 0.5 }}>Choose a trait</div>
          <div style={{ display: "grid", gridTemplateColumns: narrow ? "1fr" : "1fr 1fr", gap: 6, marginTop: 4 }}>{(TRAITS[career.key] || []).filter((t) => !(career.traits || []).includes(t.id)).map((t) => (
            <button key={t.id} className="ez-btn" onClick={() => onCareerUp({ kind: "trait", id: t.id })} style={{ textAlign: "left", background: "#fff", color: "#111", padding: "7px 9px", boxShadow: "inset 0 0 0 2px #1d4ed8, 0 3px 0 #0b2a8f" }}>
              <div style={{ ...PH, fontSize: 14, fontWeight: 700 }}>{t.name}</div>
              <div style={{ ...SERIF, fontSize: 13, color: "#444" }}>{t.desc}. {Object.entries(t.sk).map(([k, v]) => `+${v} ${PA_LABELS[k] || k}`).join(", ")}</div>
            </button>))}</div>
        </div>}
        {onCareerUp && upOpen && <div style={{ display: "grid", gridTemplateColumns: narrow ? "1fr 1fr" : "repeat(4, minmax(0,1fr))", gap: 6, marginTop: 8 }}>{skills.map(([k, v]) => {
          const cap = capOf(bodyCaps0, k), cost = skillCost(v), can = pts >= cost && v < cap;
          return (
            <div key={k} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 4, padding: "4px 6px", background: "#fff", boxShadow: "inset 0 0 0 2px #e8e3c8" }}>
              <div style={{ minWidth: 0 }}><div style={{ ...PH, fontSize: 12, color: "#555", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{PA_LABELS[k] || k}</div><div style={{ ...NUM, fontSize: 18 }}>{v}{(career.spent || {})[k] ? <span style={{ fontSize: 12, color: "#15803d" }}> +{career.spent[k]}</span> : null}{cap < 99 ? <span title="His frame's ceiling" style={{ fontSize: 11, color: v >= cap ? "#b91c1c" : "#888", fontWeight: 700 }}> max {cap}</span> : null}</div></div>
              <button className="ez-btn" aria-label={`Raise ${PA_LABELS[k] || k}`} disabled={!can} onClick={() => onCareerUp({ kind: "skill", attr: k })} style={{ minWidth: 40, height: 36, padding: 0, background: can ? "#ffb300" : "#ddd", color: "#1a1000", fontSize: 13, boxShadow: can ? "0 3px 0 #8a5a00" : "none", opacity: can ? 1 : 0.6 }}>{`+1${cost > 1 ? ` (${cost})` : ""}`}</button>
            </div>);
        })}</div>}
        {!tight && !slots && nxt && !isVet(me.age) && <div style={{ ...SERIF, fontSize: 13, color: "#666", marginTop: 4 }}>Next trait at level {nxt}.</div>}
      </div>
    );
  };
  // retiring: any time, from the Home tab or the Career tab ("are you sure?" first)
  const retireUI = () => {
    const B = careerBiz; if (!B || !onCareerBiz || B.finalDone || !B.canRetire) return null;
    return (retireAsk
          ? <div style={{ marginTop: 8 }}><div style={{ ...SERIF, fontSize: 14, marginBottom: 6 }}>Retire now? His career ends and the Hall of Fame votes on it.</div><div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}><Btn onClick={() => { setRetireAsk(false); onCareerBiz({ kind: "retire" }); }}>Yes, retire</Btn><Btn kind="dark" onClick={() => setRetireAsk(false)}>Keep playing</Btn></div></div>
          : <div style={{ marginTop: 8 }}><Btn kind="dark" onClick={() => setRetireAsk(true)}>Retire</Btn></div>);
  };
  // the business side: his deal (offers when it's up), a trade request, retirement
  /* cut for failed tests or arrests (careerCut.js): where he stands while he's off a roster */
  const cutLine = () => { if (career?.freeAgent) return "A free agent. The offers are in: sign with a club, or retire."; const K = career?.cut; if (!K) return null; if (!K.choice) return "Released. He has a choice to make: rehab, or keep playing.";
    return K.choice === "rehab" ? `In rehab for the rest of ${K.yr}. He signs with a club in the ${K.yr + 1} off-season.` : `Waiting by the phone: only a club that badly needs a ${K.p?.pos || "starter"} will call.${K.p?.suspWksLeft ? ` ${K.p.suspWksLeft} game${K.p.suspWksLeft === 1 ? "" : "s"} of his suspension left.` : ""}`; };
  const business = (land = false) => {
    const B = careerBiz; if (!B || !onCareerBiz) return null;
    const head = (s, c = "#555") => <div style={{ ...PH, fontSize: 12, color: c, textTransform: "uppercase", letterSpacing: 0.5 }}>{s}</div>;
    const ROLE = { starter: "Starter", rotation: "Rotation", backup: "Backup" };
    const club = (ti, right, sub) => (
      <div style={{ display: "flex", alignItems: "center", gap: 8, padding: "7px 8px", background: "#fff", boxShadow: "inset 0 0 0 2px #e8e3c8", marginTop: 6 }}>
        <Logo ab={TEAMS[ti].ab} size={30} />
        <div style={{ flex: 1, minWidth: 0 }}><div style={{ ...PH, fontSize: 14, fontWeight: 700 }}>{TEAMS[ti].city} {TEAMS[ti].name}</div><div style={{ ...SERIF, fontSize: 13, color: "#444" }}>{sub}</div></div>
        {right}
      </div>);
    const offers = career.offers?.yr === yr ? career.offers.list : null, suitors = career.suitors?.yr === yr ? career.suitors.list : null;
    /* a phone on its side: his contract, then Request a trade and Retire in one row, then as much news as fits */
    if (land && !B.dealDue && !suitors && !B.finalDone) {
      const canTrade = !career.tradeReq && B.trade?.ok, canRetire = B.canRetire && !retireAsk;
      return (
        <div style={{ marginTop: 8, padding: "6px 8px", background: "#fffdf2", boxShadow: B.mustRetire ? "inset 0 0 0 3px #b45309" : "inset 0 0 0 2px #d6cc9c", display: "flex", flexDirection: "column", flex: "1 1 0" }}>
          {(career.heat || 0) >= 1 && !career.tradeReq && <div style={{ ...PH, fontSize: 12, fontWeight: 700, color: career.heat >= 3 ? "#b91c1c" : "#b45309", textTransform: "uppercase", letterSpacing: 0.5, marginBottom: 3 }}>{career.heat >= 3 ? "On the trading block" : "Trade rumors"}</div>}
          {B.missing ? <div style={{ ...SERIF, fontSize: 13, lineHeight: 1.3 }}>{cutLine() || "He isn't on a club's roster right now. You can retire him; his career goes to the Hall of Fame vote."}</div>
            : <div style={{ ...SERIF, fontSize: 13, lineHeight: 1.3 }}>Contract: <b>signed through {B.through}</b>, ${B.salary}M a year{career.noTrade && career.noTrade.thru >= yr ? ", no-trade clause" : ""}</div>}
          {career.tradeReq && <div style={{ ...SERIF, fontSize: 13, marginTop: 3, lineHeight: 1.3 }}><b>Trade requested.</b> The front office picks where you go, and may keep you.</div>}
          {B.finalYr != null && <div style={{ ...SERIF, fontSize: 13, marginTop: 3, color: "#b45309" }}><b>Final season: {B.finalYr}.</b> He retires when it's over.</div>}
          {(canTrade || canRetire) && <div style={{ display: "flex", gap: 8, marginTop: 6, alignItems: "center" }}>
            {canTrade && <Btn kind="dark" onClick={() => onCareerBiz({ kind: "trade" })} style={{ padding: "6px 10px", fontSize: 14, flex: "none" }}>Request a trade</Btn>}
            {canRetire && <Btn kind="dark" onClick={() => setRetireAsk(true)} style={{ padding: "6px 10px", fontSize: 14, flex: "none" }}>Retire</Btn>}
            {canTrade && <span style={{ ...SERIF, fontSize: 12, color: "#666", lineHeight: 1.2, minWidth: 0 }}>{B.trade.choose ? "A trade: at 90+ you pick the club." : "A trade: the front office decides."} Costs a little trust.</span>}
          </div>}
          {!career.tradeReq && !B.trade?.ok && B.trade?.why && <div style={{ ...SERIF, fontSize: 12, color: "#666", marginTop: 4, lineHeight: 1.25 }}>{B.trade.why}</div>}
          {B.canRetire && retireAsk && <div style={{ marginTop: 6 }}><div style={{ ...SERIF, fontSize: 13, marginBottom: 5 }}>Retire now? His career ends and the Hall of Fame votes on it.</div><div style={{ display: "flex", gap: 8 }}><Btn onClick={() => { setRetireAsk(false); onCareerBiz({ kind: "retire" }); }} style={{ padding: "6px 10px", fontSize: 14 }}>Yes, retire</Btn><Btn kind="dark" onClick={() => setRetireAsk(false)} style={{ padding: "6px 10px", fontSize: 14 }}>Keep playing</Btn></div></div>}
          {(career.news || []).length > 0 && <FitNews items={[...career.news].reverse().slice(0, 6)} head={<div style={{ ...PH, fontSize: 12, color: "#555", textTransform: "uppercase", letterSpacing: 0.5, marginTop: 7 }}>In the news</div>}
            render={(n, i) => <div style={{ ...SERIF, fontSize: 13, marginTop: 2, lineHeight: 1.3, color: i ? "#555" : INK }}><span style={{ ...NUM, fontSize: 11, color: "#888" }}>{n.sp === "regular" ? `WK ${n.wk || 1}` : String(n.yr)} </span>{n.text}</div>} />}
        </div>);
    }
    return (
      <div style={{ marginTop: 10, padding: "8px 10px", background: "#fffdf2", boxShadow: B.dealDue || B.mustRetire ? "inset 0 0 0 3px #b45309" : "inset 0 0 0 2px #d6cc9c" }}>
        {(career.heat || 0) >= 1 && !career.tradeReq && <div style={{ ...PH, fontSize: 12, fontWeight: 700, color: career.heat >= 3 ? "#b91c1c" : "#b45309", textTransform: "uppercase", letterSpacing: 0.5, marginBottom: 4 }}>{career.heat >= 3 ? "On the trading block" : "Trade rumors"}</div>}
        {(career.news || []).length > 0 && <div style={{ marginBottom: 8 }}>
          <div style={{ ...PH, fontSize: 12, color: "#555", textTransform: "uppercase", letterSpacing: 0.5 }}>In the news</div>
          {[...career.news].reverse().slice(0, 3).map((n, i) => <div key={i} style={{ ...SERIF, fontSize: 14, marginTop: 3, color: i ? "#555" : INK }}><span style={{ ...NUM, fontSize: 12, color: "#888" }}>{n.sp === "regular" ? `WK ${n.wk || 1}` : String(n.yr)} </span>{n.text}</div>)}
        </div>}
        {B.missing && <div style={{ ...SERIF, fontSize: 14 }}>{cutLine() || "He isn't on a club's roster right now. You can retire him; his career goes to the Hall of Fame vote."}</div>}
        {!B.dealDue && !B.missing && <div style={{ ...SERIF, fontSize: 14 }}>Contract: <b>signed through {B.through}</b>, ${B.salary}M a year{career.noTrade && career.noTrade.thru >= yr ? ", with a no-trade clause" : ""}</div>}
        {B.dealDue && <>
          {head("Your contract is up", "#b45309")}
          {!offers ? <div style={{ marginTop: 6 }}><Btn onClick={() => onCareerBiz({ kind: "offers" })}>Hear the offers</Btn></div>
            : <>{/* why the price is what it is: his rating's market, his injuries, his age, his club's trust */}
              {(career.offers?.why || []).length > 0 && <div style={{ ...SERIF, fontSize: 13, color: "#555", marginTop: 4 }}><b style={{ color: INK }}>Your agent: </b>{career.offers.why.join(" ")}</div>}
              </>}
          {offers && offers.map((o, i) => club(o.ti, <div style={{ display: "flex", flexDirection: "column", gap: 4, flex: "none" }}>
              <Btn kind={o.own ? "gold" : "blue"} onClick={() => onCareerBiz({ kind: "sign", i })} style={{ padding: "8px 12px" }}>{o.own ? "Re-sign" : "Sign"}</Btn>
              <button className="ez-click" onClick={() => setClubLook({ ti: o.ti, side: CAREER_POS[career.key]?.side === "def" ? "defense" : "offense", o })} style={{ ...PH, fontSize: 12, background: "none", border: 0, padding: "2px 0", color: "#1d4ed8", textDecoration: "underline", cursor: "pointer" }}>Roster</button>
            </div>, <>{`${o.yrs} yr${o.yrs > 1 ? "s" : ""}, $${o.sal}M a year. ${o.perks?.some((k) => k.id === "start") ? "Starter (promised)" : `${ROLE[o.role]}${o.role !== "starter" && o.ahead ? ` behind ${o.ahead}` : ""}`}.${o.capped ? " All the cap room they have." : ""}`}
              {(o.perks || []).length > 0 && <span style={{ display: "flex", flexWrap: "wrap", gap: 4, marginTop: 3 }}>{o.perks.map((k) => <span key={k.id} style={{ ...PH, fontSize: 11, background: "#ffbf13", color: INK, padding: "1px 5px", boxShadow: "inset 0 0 0 1px #8a6400" }}>{perkText(k)}</span>)}</span>}</>))}
          {offers && offers.some((o) => (o.perks || []).length) && <div style={{ ...SERIF, fontSize: 12, color: "#666", marginTop: 4 }}>A promised job starts him. A signing bonus is paid now. A no-trade clause means the club can't trade him while the deal runs.</div>}
          {offers && !offers.some((o) => o.own) && <div style={{ ...SERIF, fontSize: 13, color: "#b91c1c", marginTop: 4 }}>{career.offers?.ownCap != null ? `Your club didn't make an offer: they have $${career.offers.ownCap}M in cap space, not enough for you.` : "Your club didn't make an offer: the staff lost faith."}</div>}
        </>}
        {suitors && <>
          <div style={{ marginTop: 8 }}>{head("Clubs that would trade for you", "#1d4ed8")}</div>
          {!suitors.length && <div style={{ ...SERIF, fontSize: 14, marginTop: 4 }}>No club can fit your contract under the cap right now.</div>}
          {suitors.map((s, i) => club(s.ti, <Btn kind="blue" onClick={() => onCareerBiz({ kind: "go", i })}>Go</Btn>, `${ROLE[s.role]}${s.role !== "starter" && s.ahead ? ` behind ${s.ahead}` : ""}.${s.back ? ` ${s.back.name} (${s.back.ovr}) comes back.` : ""}`))}
          <div style={{ marginTop: 6 }}><Btn kind="dark" onClick={() => onCareerBiz({ kind: "stay" })}>Stay put</Btn></div>
        </>}
        {!suitors && career.tradeReq && <div style={{ ...SERIF, fontSize: 14, marginTop: 8 }}><b>Trade requested.</b> The front office is shopping you; they pick where you go, and they may keep you.</div>}
        {!suitors && !career.tradeReq && B.trade?.ok && <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap", marginTop: 8 }}><Btn kind="dark" onClick={() => onCareerBiz({ kind: "trade" })}>Request a trade</Btn><span style={{ ...SERIF, fontSize: 13, color: "#666" }}>{B.trade.choose ? "At 90+ you pick from the clubs that call." : "The front office decides if and where."} Costs a little trust.</span></div>}
        {!suitors && !career.tradeReq && !B.trade?.ok && B.trade?.why && <div style={{ ...SERIF, fontSize: 13, color: "#666", marginTop: 8 }}>{B.trade.why}</div>}
        {B.finalYr != null && !B.finalDone && <div style={{ ...SERIF, fontSize: 14, marginTop: 6, color: "#b45309" }}><b>Final season: {B.finalYr}.</b> He retires when it's over.</div>}
        {B.finalDone && <div style={{ marginTop: 8 }}>{head("Time to say goodbye", "#b45309")}<div style={{ ...SERIF, fontSize: 14, margin: "4px 0 6px" }}>That was his final season, the one he chose.</div><Btn onClick={() => onCareerBiz({ kind: "retire" })}>Retire</Btn></div>}
        {retireUI()}
      </div>
    );
  };
  // ---- the Career tab: the whole player, head to toe, in his club's colours; his trophy case (the trophy
  // room's art as 8-bit pixels: the ones he can win at his position, lit once he has one); this season,
  // his career totals and his year-by-year line ----
  const careerTab = () => {
    if (!career) return null;
    const me = roster.find((p) => p.id === career.pid) || (ut?.ir || []).find((p) => p.id === career.pid) || (ut?.ps || []).find((p) => p.id === career.pid) || findPro(teams, career.pid);
    const R0 = career.retired, T0 = R0 ? TEAMS.find((x) => x.ab === R0.team) || T : T, pos = CAREER_POS[career.key]?.pos || career.key, cp = CAREER_POS[career.key];
    const seasons = career.seasons || [], cols = CAREER_LINE[pos] || [], now = !R0 && me?.ss?.gp ? me.ss : null;
    const all = careerTotals([...seasons, ...(now ? [{ line: now }] : [])]);
    const _app = appearanceFrom(career.look, { name: career.name, number: me?.num ?? R0?.num ?? 0, position: career.key }), url = spriteURL(_app, teamColors(T0), "full", 1);
    /* his Super Bowls: every one, this season's too once it's won */
    const rings = ringYears(career, champs, !R0 && sp === "playoffs" && pb?.ch != null && pb.ch === ui ? yr : null).length;
    const won = wonOf(career, rings, R0?.hof), caseList = caseFor(career), chips = chipsOf(won);
    const sw = narrow ? (land ? 66 : 84) : 172;
    const canLook = !R0 && !!onCareerLook, openLook = () => { const now = appearanceFrom(career.look, { name: career.name, number: me?.num ?? 0, position: career.key }); setLookEd({ now, draft: now, colors: teamColors(T0), team: T0?.ab || null }); };
    const head = (s) => <div style={{ ...PH, fontSize: 12, color: "#555", textTransform: "uppercase", letterSpacing: 0.5, margin: "0 0 4px" }}>{s}</div>;
    const tdS = { padding: narrow ? "3px 4px" : "4px 6px", borderBottom: "1px solid #e8e3c8", ...NUM, fontSize: narrow ? 13 : 14, textAlign: "right", whiteSpace: "nowrap" };
    const abOf = (s) => TEAMS[s.ti]?.ab || (typeof s.team === "string" ? s.team : TEAMS[s.team]?.ab) || "";
    const regRows = [...seasons.map((s) => ({ yr: s.yr, ab: abOf(s), ovr: s.ovr, line: s.line || {}, ring: s.ring })), ...(now ? [{ yr, ab: T.ab, ovr: me.ovr, line: now, cur: true }] : [])];
    /* the playoffs, year by year: the seasons he played in them (his line in each postseason), this one too once it's under way */
    const poNow = !R0 && me?.pss?.gp ? me.pss : null;
    const poRows = [...seasons.filter((s) => s.po?.gp).map((s) => ({ yr: s.yr, ab: abOf(s), ovr: s.ovr, line: s.po, ring: s.ring })), ...(poNow ? [{ yr, ab: T.ab, ovr: me.ovr, line: poNow, cur: true }] : [])];
    const po = cStat === "po" && poRows.length > 0, rows = po ? poRows : regRows, shown = rows; // (every season he played)
    /* his ratings: the body and every skill for his spot (the game uses all of them; nowhere else shows them all) */
    const att = cStat === "att" && !!me;
    const PHYS = [["spd", "Speed"], ["acc", "Acceleration"], ["agi", "Agility"], ["str", "Strength"], ["jmp", "Jumping"], ["end", "Stamina"]];
    const attC = (v) => (v >= 85 ? "#15803d" : v >= 70 ? "#1d4ed8" : v >= 55 ? "#b07a00" : "#b91c1c");
    const attRow = (k, l, v, plus) => <div key={k} style={{ minWidth: 0 }}>
      <div style={{ display: "flex", justifyContent: "space-between", gap: 4, ...PH, fontSize: 12, color: "#555" }}><span style={{ whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{l}</span><span style={{ ...NUM, fontSize: 15, color: attC(v) }}>{v}{plus ? <span style={{ fontSize: 11, color: "#15803d" }}> +{plus}</span> : null}</span></div>
      <div style={{ height: 8, background: "#e8e3c8", marginTop: 2, boxShadow: "inset 0 0 0 2px #d6cc9c" }}><div style={{ width: `${Math.max(3, Math.min(100, v))}%`, height: "100%", background: attC(v) }} /></div>
    </div>;
    const attGrid = { display: "grid", gridTemplateColumns: narrow ? "1fr 1fr" : "repeat(3, minmax(0,1fr))", gap: narrow ? "6px 12px" : "8px 18px" };
    const attView = att ? <div style={{ display: "flex", flexDirection: "column", gap: narrow ? 10 : 12 }}>
      <div>{head("Physical")}<div style={attGrid}>{PHYS.filter(([k]) => typeof me[k] === "number").map(([k, l]) => attRow(k, l, me[k]))}</div></div>
      <div>{head("Position skills")}<div style={attGrid}>{Object.entries(me.posAttrs || {}).filter(([, v]) => typeof v === "number").sort((a, b) => b[1] - a[1]).map(([k, v]) => attRow(k, PA_LABELS[k] || k, v, (career.spent || {})[k]))}</div></div>
      {(career.spent && Object.keys(career.spent).length > 0) && <div style={{ ...SERIF, fontSize: 12, color: "#777" }}>+N: skill points you've put in.</div>}
    </div> : null;
    const sum = po ? careerTotals(poRows) : all, nSeasons = regRows.length;
    /* time missed (timeMissed.js): every injury and suspension, newest first, why, and how long; the one he's out with now on top of its row */
    const tm = timeMissed(career, me), miss = cStat === "miss";
    const missView = miss ? <MissedList tm={tm} narrow={narrow} /> : null;
    /* his legacy (careerLegacy.js): for each stat his position chases, his club's single-season record and
       all-time leader, and the NFL's single-season and career records, each a bar to the mark; then the marks he's reached */
    const lgList = Object.entries(career.legacy || {}).map(([id, v]) => ({ id, ...v })).sort((a, b) => a.yr - b.yr);
    const recLines = legacy?.lines || career.recLines || [];
    const hasRec = !!(legacy?.rows?.length || lgList.length || recLines.length), recs = cStat === "rec" && hasRec;
    const club = legacy?.club || T0.name;
    const tile = (title, k, val, goal, line1, line2, mine) => { const f = goal > 0 ? Math.min(1, val / goal) : 0; return (
      <div key={title} style={{ minWidth: 0, padding: narrow ? "6px 8px" : "8px 10px", background: mine ? "#fff6d6" : "#f6f4ea", boxShadow: `inset 0 0 0 2px ${mine ? "#e6b800" : "#e4e0c8"}` }}>
        <div style={{ ...PH, fontSize: 11, color: "#555", textTransform: "uppercase", letterSpacing: 0.4 }}>{title}</div>
        <div style={{ display: "flex", alignItems: "baseline", gap: 4, flexWrap: "wrap", marginTop: 1 }}><span style={{ ...NUM, fontSize: narrow ? 17 : 19 }}>{lfmt(k, val)}</span>{goal > 0 && <span style={{ ...NUM, fontSize: 12, color: "#777" }}>/ {lfmt(k, goal)}</span>}</div>
        <div style={{ display: "flex", gap: 2, margin: "4px 0 3px" }}>{Array.from({ length: 10 }, (_, i) => <span key={i} style={{ flex: 1, height: 7, background: i < Math.round(f * 10) || (i === 0 && f > 0) ? (mine ? "#e6a100" : "#1d4ed8") : "#dcd8c4" }} />)}</div>
        <div style={{ ...SERIF, fontSize: 12, color: "#444", lineHeight: 1.3 }}>{line1}</div>
        {line2 && <div style={{ ...SERIF, fontSize: 12, color: "#777", lineHeight: 1.3 }}>{line2}</div>}
      </div>); };
    const held = (r) => (r ? (r.mine ? `Yours${r.yr ? ` (${r.yr})` : ""}` : `${r.name}${r.yr ? `, ${r.yr}` : ""}`) : "No mark yet");
    const recView = recs ? <div style={{ display: "flex", flexDirection: "column", gap: narrow ? 10 : 12 }}>
      {recLines.length > 0 && <div>{head("In the books")}{recList(recLines)}</div>}
      {(legacy?.rows || []).map((r) => { const cs = r.season.club, ns = r.season.nfl, cc = r.career.club, nc = r.career.nfl; return (
        <div key={r.key}>
          {head(r.label)}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: 6 }}>
            {tile(`${club} season`, r.key, r.season.clubVal ?? r.season.val, cs?.val || 0, `Record: ${held(cs)}`, null, !!cs?.mine)}
            {tile(`${club} all-time`, r.key, cc.val, cc.leader?.val || 0, cc.rank ? `#${cc.rank} in club history` : cc.tenth > cc.val ? `${lfmt(r.key, cc.tenth - cc.val)} to the club's top 10` : "Not on the board yet", cc.leader ? (cc.leader.mine ? "You lead the club" : cc.next ? `Next: ${cc.next.name}` : `Leader: ${cc.leader.name}`) : null, !!cc.leader?.mine)}
            {tile("NFL season", r.key, r.season.val, ns?.val || 0, `Record: ${held(ns)}`, null, !!ns?.mine)}
            {tile("NFL all-time", r.key, nc.val, nc.record?.val || 0, nc.rank ? `#${nc.rank} all-time` : nc.toList ? `${lfmt(r.key, nc.toList)} to the all-time top 25` : "Not on the board yet", nc.record ? (nc.record.mine ? "The record is yours" : nc.next ? `Next: ${nc.next.name}` : `Record: ${nc.record.name}`) : null, !!nc.record?.mine)}
          </div>
        </div>); })}
      <div>{head("His marks")}{lgList.length ? lgList.map((m) => <div key={m.id} style={{ ...SERIF, fontSize: 14, padding: "3px 0", borderBottom: "1px solid #e8e3c8" }}><span style={{ ...NUM, fontSize: 13, color: "#777", marginRight: 6 }}>{m.yr}</span>{m.text}</div>) : <div style={{ ...SERIF, fontSize: 14, color: "#555" }}>None yet. Club records, a place in the club's top 10 and the NFL's top 25 land here.</div>}</div>
    </div> : null;
    return (
      <div style={{ display: "grid", gridTemplateColumns: land ? "262px minmax(0,1fr)" : narrow ? "1fr" : `${sw + 40}px minmax(0,1fr)`, gap: land ? 12 : narrow ? 12 : 22 }}>
        {/* the player, head to toe, on his club's colours */}
        <div style={{ display: "flex", flexDirection: narrow ? "row" : "column", alignItems: land ? "flex-start" : "center", gap: land ? 10 : narrow ? 12 : 8 }}>
          <div style={{ background: `linear-gradient(180deg, ${T0.clr || "#1d4ed8"} 0 78%, #3f7f2f 78%)`, boxShadow: "inset 0 0 0 3px #111, 4px 4px 0 #0a1f6b", padding: narrow ? "8px 10px 6px" : "12px 18px 8px", lineHeight: 0, flexShrink: 0 }}>
            {url ? <span style={{ position: "relative", display: "block" }}><img src={url} alt={career.name} width={sw} height={sw * 2} style={{ imageRendering: "pixelated", display: "block" }} /><Sparkles gems={spriteGems(_app, teamColors(T0), "full")} px={(sw * 2) / 256} /></span> : <div style={{ width: sw, height: sw * 2 }} />}
            {canLook && <button className="ez-btn" onClick={openLook} style={{ ...PH, display: "block", width: "100%", marginTop: narrow ? 6 : 8, fontSize: narrow ? 11 : 13, fontWeight: 700, lineHeight: 1.2, padding: narrow ? "5px 2px" : "6px 4px", border: 0, cursor: "pointer", color: "#111", background: "#ffbf13", boxShadow: "inset 0 0 0 2px #111, inset 0 -3px 0 #b07a00" }}>Edit look</button>}
          </div>
          <div style={{ textAlign: narrow ? "left" : "center", minWidth: 0 }}>
            <div style={{ ...CLUB, fontSize: land ? 17 : narrow ? 20 : 22, color: INK, lineHeight: 1.1 }}>{career.name}</div>
            <div style={{ ...SERIF, fontSize: 14, color: "#555", marginTop: 2 }}>{cp?.label || career.key}{career.arch && archetypeOf(career.key, career.arch) ? ` · ${archetypeOf(career.key, career.arch).name}` : ""}{me?.num != null ? ` · #${me.num}` : ""}</div>
            <div style={{ ...SERIF, fontSize: 14, color: "#555" }}>{R0 ? `Retired ${R0.yr}` : `${T0.city} ${T0.name}`}</div>
            {me && <div style={{ ...SERIF, fontSize: 14, color: "#555" }}>Age {me.age}{me.ht_ ? ` · ${typeof me.ht_ === "number" ? `${Math.floor(me.ht_ / 12)}'${me.ht_ % 12}"` : me.ht_}` : ""}{me.wt ? ` · ${me.wt} lb` : ""}{career.body?.home ? ` · from ${career.body.home}` : ""}</div>}
            <div style={{ display: "flex", gap: land ? 8 : 14, justifyContent: narrow ? "flex-start" : "center", marginTop: 6 }}>
              <div><div style={{ ...PH, fontSize: 11, color: "#666" }}>OVR</div><div style={{ ...NUM, fontSize: land ? 21 : 26, color: "#b07a00" }}>{me?.ovr ?? R0?.ovr ?? "-"}</div></div>
              <div><div style={{ ...PH, fontSize: 11, color: "#666" }}>LEVEL</div><div style={{ ...NUM, fontSize: land ? 21 : 26, color: "#1d4ed8" }}>{career.level}</div></div>
              <div><div style={{ ...PH, fontSize: 11, color: "#666" }}>{land ? "YRS" : "SEASONS"}</div><div style={{ ...NUM, fontSize: land ? 21 : 26 }}>{seasons.length + (now ? 1 : 0)}</div></div>
              {rings > 0 && <div><div style={{ ...PH, fontSize: 11, color: "#666" }}>RINGS</div><div style={{ ...NUM, fontSize: land ? 21 : 26, color: "#b07a00" }}>{rings}</div></div>}
            </div>
            {career.draft && <div style={{ ...SERIF, fontSize: 13, color: "#666", marginTop: 4 }}>{career.draft.undrafted ? `Undrafted${career.college ? ` out of ${career.college.school}` : ""}, ${career.startYr}` : `Drafted ${career.startYr}, round ${career.draft.rd}, pick ${career.draft.num}${career.college ? `, out of ${career.college.school}` : ""}`}</div>}
            {(career.earned ?? 0) > 0 && <div style={{ ...SERIF, fontSize: 14, color: "#333", marginTop: 4 }}>Career earnings <b style={NUM}>{cash(career.earned)}</b>{me?.salary ? <span style={{ color: "#666" }}>{narrow ? ` · $${me.salary}M/yr` : ` · $${me.salary}M a year now`}</span> : null}</div>}
            {(() => { const tg = characterTags(career.character); return tg.length ? <div style={{ ...SERIF, fontSize: 13, color: "#b91c1c", marginTop: 4, lineHeight: 1.35 }} title={tg.map((x) => `${x[0]}: ${x[1]}`).join(" ")}><b>{tg.map((x) => x[0]).join(" · ")}</b>{!narrow || land ? <span style={{ color: "#666" }}>{` · ${tg.map((x) => x[1]).join(" ")}`}</span> : null}</div> : career.character ? <div style={{ ...SERIF, fontSize: 13, color: "#15803d", marginTop: 4 }}>Clean record off the field</div> : null; })()}
            {retireUI()}
          </div>
        </div>
        <div style={{ minWidth: 0, display: "flex", flexDirection: "column", gap: narrow ? 12 : 14 }}>
          {trophyShelf(won, caseList, chips, recLines)}
          {/* this season and the career (a phone: the table below has both, once there is one) */}
          {(!narrow || !rows.length) && <div style={{ display: "grid", gridTemplateColumns: narrow ? "1fr" : "1fr 1fr", gap: narrow ? 10 : 16 }}>
            <div>{head(R0 ? "Last season" : `${yr} season`)}<div style={{ display: "grid", gridTemplateColumns: `repeat(${cols.length + 1}, minmax(0,1fr))`, gap: 6 }}>{(() => { const L = R0 ? seasons.slice(-1)[0]?.line || {} : me?.ss || {}; return <>{stat(L.gp, "Games")}{cols.map(([k, l]) => stat(L[k], l))}</>; })()}</div></div>
            <div>{head("Career")}<div style={{ display: "grid", gridTemplateColumns: `repeat(${cols.length + 1}, minmax(0,1fr))`, gap: 6 }}>{stat(all.gp, "Games")}{cols.map(([k, l]) => stat(all[k], l))}</div></div>
          </div>}
          {/* year by year */}
          {(poRows.length > 0 || me || tm.rows.length > 0) && <div role="tablist" style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>{[["reg", `Regular season (${nSeasons})`], ...(poRows.length ? [["po", `Playoffs (${poRows.length})`]] : []), ...(me ? [["att", "Attributes"]] : []), ...(hasRec ? [["rec", "Records"]] : []), ...(me || tm.rows.length ? [["miss", `Time missed${tm.rows.length ? ` (${tm.rows.length})` : ""}`]] : [])].map(([k, l]) => { const on = miss ? k === "miss" : att ? k === "att" : recs ? k === "rec" : k !== "att" && k !== "rec" && k !== "miss" && (k === "po") === po; return <button key={k} role="tab" aria-selected={on} className="ez-btn" onClick={() => setCStat(k)} style={{ ...PH, fontSize: 13, padding: "6px 10px", minHeight: 32, border: 0, cursor: "pointer", color: on ? "#fff" : INK, background: on ? "#1d4ed8" : "#eef3ff", boxShadow: on ? "inset 0 -3px 0 #0b2a8f" : "inset 0 0 0 2px #c9d6f5" }}>{l}</button>; })}</div>}
          {attView}
          {recs && recView}
          {missView}
          {!att && !recs && !miss && rows.length > 0 && <div style={{ overflowX: "auto" }}><table style={{ borderCollapse: "collapse", width: "100%", minWidth: 300 }}>
            <thead><tr>{["Year", "Club", "OVR", "G", ...cols.map((c) => c[1])].map((h, i) => <th key={h + i} style={{ ...PH, fontSize: 12, color: "#555", textAlign: i < 2 ? "left" : "right", padding: narrow ? "3px 4px" : "4px 6px", borderBottom: "2px solid #d6cc9c" }}>{h}</th>)}</tr></thead>
            <tbody>
              {shown.map((s) => <tr key={s.yr} style={s.cur ? { background: "#fffbe6" } : null}><td style={{ ...tdS, textAlign: "left" }}>{s.yr}{s.ring ? " (SB)" : ""}{s.cur ? " *" : ""}</td><td style={{ ...tdS, textAlign: "left" }}>{s.ab}</td><td style={tdS}>{s.ovr}</td><td style={tdS}>{s.line.gp || 0}</td>{cols.map(([k]) => <td key={k} style={tdS}>{(s.line[k] || 0).toLocaleString()}</td>)}</tr>)}
              <tr><td colSpan={3} style={{ ...tdS, textAlign: "left", ...PH, borderBottom: "none" }}>{po ? "Playoffs" : "Career"} ({rows.length} season{rows.length === 1 ? "" : "s"})</td><td style={{ ...tdS, borderBottom: "none" }}>{sum.gp || 0}</td>{cols.map(([k]) => <td key={k} style={{ ...tdS, borderBottom: "none", fontWeight: 800 }}>{(sum[k] || 0).toLocaleString()}</td>)}</tr>
            </tbody>
          </table>{(po ? poNow : now) && <div style={{ ...SERIF, fontSize: 12, color: "#777", marginTop: 3 }}>* this {po ? "postseason" : "season"}, so far</div>}</div>}
          {!att && !recs && !miss && !rows.length && <div style={{ ...SERIF, fontSize: 15, color: "#555" }}>His first season starts soon. Every game he plays lands here.</div>}
        </div>
      </div>
    );
  };
  // his career's over: the induction (or the farewell), the full-body sprite in his last club's colours
  // where he stands: suspended, hurt or holding out; else starter, rotation or backup
  const roleLine = (me, dep, st) => !dep ? ((me.suspended || me.injured || me.holdout) && <div style={{ ...SERIF, ...st, color: "#b91c1c" }}><b>{me.suspended ? "Suspended" : me.injured ? "Injured" : "Holding out"}</b>{((n) => (n > 0 ? `: ${me.injured && !me.suspended ? "about " : ""}${n} more ${me.suspended ? "game" : "week"}${n === 1 ? "" : "s"}.` : "."))(me.suspended ? me.suspWksLeft || 0 : me.injured ? me.injWk || 0 : me.holdoutMax ? Math.max(1, me.holdoutMax - (me.holdoutWks || 0)) : 0)} {me.holdout && !me.suspended && !me.injured ? "He's off the depth chart until he reports." : "He's off the depth chart until he's back."}</div>)
    : <div style={{ ...SERIF, ...st }}>{dep.role === "starter" ? <><b>Starter</b>: every snap.{dep.rank > 1 ? ` (#${dep.rank} at ${career.key})` : ""}</> : dep.role === "rotation" ? <><b>Rotation</b>: about half the series, and his package: <b>{PACKAGES[career.key]?.name}</b> ({PACKAGES[career.key]?.when}). </> : <><b>Backup</b>, with a package: <b>{PACKAGES[career.key]?.name}</b> ({PACKAGES[career.key]?.when}){career.key === "QB" ? ", and a decided game" : ""}. </>}{dep.role !== "starter" && dep.ahead ? `${dep.ahead.name} (${dep.ahead.ovr}) is ahead of you.` : ""}</div>;
  // his injury risk, when it's up (careerDurability.js): the level and why
  const riskLine = (me, st) => { const r = career && me ? injuryRisk(me, career, yr) : null; if (!r || r.level === "Normal") return null; return <div style={{ ...SERIF, ...st, color: r.mult >= 1.45 ? "#b91c1c" : "#b45309" }}><b>Injury risk: {r.level.toLowerCase()}</b>{r.why.length ? ` (${whyText(r.why)})` : ""}.</div>; };
  // released and unsigned: no club, so no card; the phone, and the way out
  const unsignedCard = () => {
    if (!career || career.retired || !career.unsigned) return null;
    const d = career.derail;
    return <div style={{ padding: narrow ? "10px 12px" : "14px 16px", background: "#fffdf2", boxShadow: "inset 0 0 0 3px #b91c1c", marginBottom: 10 }}>
      <div style={{ ...PH, fontSize: 12, color: "#b91c1c", textTransform: "uppercase", letterSpacing: 0.5 }}>Unsigned</div>
      <div style={{ ...PH, fontSize: narrow ? 20 : 24, fontWeight: 900, marginTop: 2 }}>{career.name}</div>
      <div style={{ ...SERIF, fontSize: 15, marginTop: 4, lineHeight: 1.4 }}>No club has called{d?.why?.length ? `. They know about ${whyText(d.why)}` : ""}. He waits by the phone{sp === "regular" ? `: a club with an injury of its own may still call. If nobody does by the end of the regular season, he's out of the league.` : ". If nobody calls by the end of next season, he's out of the league."}</div>
      {onCareerBiz && <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap", marginTop: 8 }}><Btn kind="dark" onClick={() => onCareerBiz({ kind: "quit" })}>Hang them up</Btn><span style={{ ...SERIF, fontSize: 13, color: "#666" }}>Retire now instead of waiting.</span></div>}
    </div>;
  };
  const careerCard = ({ side = true } = {}) => { // (side: his skill points and contract inside the card; the desktop home puts them in its right column)
    if (!career) return null;
    const me = roster.find((p) => p.id === career.pid) || (ut?.ir || []).find((p) => p.id === career.pid) || (ut?.ps || []).find((p) => p.id === career.pid) || findPro(teams, career.pid);
    if (!me) return null;
    const cp = CAREER_POS[career.key], need = xpToNext(career.level), pctXP = Math.min(100, Math.round((career.xp / need) * 100));
    const trust = trustOf(career), dep = careerRole(roster, me.id, career.key, {}, trust), cols = CAREER_LINE[me.pos] || [];
    const tot = careerTotals(career.seasons), hof = hofScore(career), yrN = (career.seasons || []).length + 1;
    const lastSeason = (career.seasons || []).slice(-1)[0];
    return (
      <div style={{ marginBottom: side ? 16 : 0, padding: narrow ? "10px 10px 12px" : "12px 14px 14px", background: "#fffbe6", boxShadow: "inset 0 0 0 3px #f2d16b" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <span className="ez-click" onClick={() => openCard(me)}><Face p={me} size={narrow ? 52 : 60} /></span>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ ...CLUB, fontSize: narrow ? 19 : 22, color: INK, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{me.name}</div>
            <div style={{ ...SERIF, fontSize: 14, color: "#555" }}>{cp.label} · #{me.num ?? "-"} · age {me.age} · year {yrN}</div>
          </div>
          <div style={{ textAlign: "center" }}><div style={{ ...PH, fontSize: 11, color: "#666" }}>OVR</div><div style={{ ...NUM, fontSize: narrow ? 26 : 30, color: "#b07a00" }}>{me.ovr}</div></div>
          <div style={{ textAlign: "center" }}><div style={{ ...PH, fontSize: 11, color: "#666" }}>LEVEL</div><div style={{ ...NUM, fontSize: narrow ? 26 : 30, color: "#1d4ed8" }}>{career.level}</div></div>
        </div>
        {isVet(me.age) ? (narrow && !land ? null : <div style={{ ...SERIF, fontSize: 14, marginTop: 10, color: "#555", lineHeight: 1.35 }}><b style={{ color: INK }}>Veteran</b>: no more levels or skill points from 30. The years take a little more every offseason now.</div>) : <div style={{ marginTop: 10 }}>
          <div style={{ display: "flex", justifyContent: "space-between", ...PH, fontSize: 12, color: "#555" }}><span>XP to level {career.level + 1}</span><span style={NUM}>{career.xp} / {need}</span></div>
          <div role="progressbar" aria-valuemin={0} aria-valuemax={need} aria-valuenow={career.xp} style={{ height: 12, background: "#e8e3c8", marginTop: 3, boxShadow: "inset 0 0 0 2px #d6cc9c" }}><div style={{ width: `${pctXP}%`, height: "100%", background: "#22a447" }} /></div>
        </div>}
        {roleLine(me, dep, { fontSize: 15, marginTop: 10 })}
        {riskLine(me, { fontSize: 14, marginTop: 4 })}
        <div style={{ marginTop: 8 }}>
          <div style={{ display: "flex", justifyContent: "space-between", ...PH, fontSize: 12, color: "#555" }}><span>Coach trust</span><span style={NUM}>{Math.round(trust)} / 100{career.trustLast ? <span style={{ color: career.trustLast > 0 ? "#15803d" : "#b91c1c" }}>{` (${career.trustLast > 0 ? "+" : ""}${Math.round(career.trustLast)} last game)`}</span> : null}</span></div>
          <div role="progressbar" aria-label="Coach trust" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(trust)} style={{ height: 10, background: "#e8e3c8", marginTop: 3, boxShadow: "inset 0 0 0 2px #d6cc9c" }}><div style={{ width: `${trust}%`, height: "100%", background: "#1d4ed8" }} /></div>
          {!(narrow && !land) && <div style={{ ...SERIF, fontSize: 13, color: "#666", marginTop: 3 }}>{dep?.role === "starter" ? "Keep producing to keep the job." : "Make plays when you're in: trust moves you up the depth chart."}</div>}
        </div>
        {side && upgrades(me)}
        {side && business()}
        <div style={{ ...PH, fontSize: 12, color: "#555", textTransform: "uppercase", letterSpacing: 0.5, margin: "10px 0 4px" }}>This season</div>
        <div style={{ display: "grid", gridTemplateColumns: `repeat(${cols.length + 1}, minmax(0,1fr))`, gap: 6 }}>{stat(me.ss?.gp, "Games")}{cols.map(([k, l]) => stat(me.ss?.[k], l))}</div>
        {(career.seasons || []).length > 0 && <>
          <div style={{ ...PH, fontSize: 12, color: "#555", textTransform: "uppercase", letterSpacing: 0.5, margin: "10px 0 4px" }}>Career</div>
          <div style={{ display: "grid", gridTemplateColumns: `repeat(${cols.length + 1}, minmax(0,1fr))`, gap: 6 }}>{stat(tot.gp, "Games")}{cols.map(([k, l]) => stat(tot[k], l))}</div>
        </>}
        {lastSeason && (lastSeason.honors?.length > 0 || lastSeason.ring) && <div style={{ ...SERIF, fontSize: 14, marginTop: 8 }}>Last season: {[...(lastSeason.ring ? [(() => { const k = ringYears(career, champs).indexOf(lastSeason.yr) + 1; return k > 1 ? `Super Bowl champion (his ${ordn(k)} ring)` : "Super Bowl champion"; })()] : []), ...(lastSeason.honors || []).map((h) => HONOR_NAME[h])].join(", ")}.</div>}
        <div style={{ display: "flex", alignItems: "center", gap: 10, marginTop: 10 }}>
          <span style={{ ...PH, fontSize: 12, color: "#555", whiteSpace: "nowrap" }}>HALL OF FAME</span>
          <div style={{ flex: 1, height: 10, background: "#e8e3c8", boxShadow: "inset 0 0 0 2px #d6cc9c" }}><div style={{ width: `${Math.min(100, hof)}%`, height: "100%", background: hof >= 85 ? "#ffb300" : "#9aa7c7" }} /></div>
          <span style={{ ...SERIF, fontSize: 13, color: "#444", whiteSpace: "nowrap" }}>{hofVerdict(hof)}</span>
        </div>
      </div>);
  };
  // the buttons for this week (a game: play it, play the moments or sim it; otherwise the next step)
  const stepButtons = (tight = false) => { const B = tight ? { padding: "6px 8px", fontSize: 14 } : {}, BIG = tight ? { padding: "7px 12px", fontSize: 17 } : {}; return step && !myCall && (step.play || step.run || step.simAll || step.alt) && <div style={{ marginTop: tight ? 6 : 16, display: "flex", gap: tight ? 6 : 12, flexWrap: "wrap", alignItems: "center" }}>
    {step.play ? <>
      <Btn big onClick={step.play} disabled={busy} style={{ flex: narrow ? "1 1 100%" : "0 0 auto", ...BIG }}>▶ {step.playLabel || "Play"}</Btn>
      {step.moments && <Btn kind="blue" onClick={step.moments} disabled={busy} style={narrow ? { flex: "1 1 0", ...B } : undefined}>{tight ? "Moments" : "Play the moments"}</Btn>}
      <Btn kind="blue" onClick={step.run} disabled={busy} style={narrow ? { flex: "1 1 0", ...B } : undefined}>{busy ? <span style={{ animation: "ezBlink .6s steps(2) infinite" }}>Working…</span> : "Sim"}</Btn>
    </> : step.run && <Btn big onClick={step.run} disabled={busy} style={{ flex: narrow ? "1 1 100%" : "0 0 auto", ...BIG }}>{busy ? <span style={{ animation: "ezBlink .6s steps(2) infinite" }}>Working…</span> : <>▶ {step.label}</>}</Btn>}
    {step.simAll && <Btn kind="dark" onClick={step.simAll} disabled={busy} style={narrow ? { flex: "1 1 0", ...B } : undefined}>Sim the season</Btn>}
    {step.alt && <Btn kind="dark" onClick={step.alt.run} disabled={busy} style={narrow ? { flex: "1 1 0", ...B } : undefined}>{step.alt.label}</Btn>}
  </div>; };
  // ---- Career Mode's home on a computer: one screen, no scrolling. Left, his card; right, this week (the club,
  // the game and its buttons) on top, his points and his deal, then the news. His recent games sit under his card ----
  const sbCard = () => {
    if (!pb || !(sp === "playoffs" || sp === "combine")) return null;
    const fin = pb.ch != null ? [...(pb.res || [])].reverse().find((g) => g.hs != null && (g.w === pb.ch)) : null;
    const up = pb.ch == null && (pb.seeds ? pb.rd === 4 : (pb.m || []).length === 1) ? pb.m?.[0] : null;
    if (!fin && !up) return null;
    const title = yr ? sbName(sbNumber(yr)) : "Super Bowl", h = fin ? fin.h : up[0], a = fin ? fin.a : up[1];
    /* a scoreboard: one club a row, its score on the right (long names never run into the numbers) */
    const side = (i, s) => <div style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 4 }}>
      <Logo ab={TEAMS[i].ab} size={narrow ? 24 : 28} /><span style={{ ...PH, fontSize: 15, flex: 1, minWidth: 0, overflowWrap: "anywhere", fontWeight: fin && fin.w === i ? 800 : 600, color: i === ui ? "#1d4ed8" : INK }}>{TEAMS[i].name}</span>
      {s != null && <span style={{ ...NUM, fontSize: 20, flex: "none", opacity: fin.w === i ? 1 : 0.55 }}>{s}</span>}</div>;
    const box = fin && (fin.boxH || fin.boxA) ? () => setGameBox({ ...fin, wk: ROUND_NAMES[4] }) : undefined;
    const champ = fin && TEAMS[fin.w], mvp = fin ? (awards || []).find((x) => x.yr === yr)?.sbmvp || null : null;
    return <div className={box ? "ez-click" : undefined} onClick={box} style={{ marginTop: 12, padding: "8px 10px", background: "#fff6c2", boxShadow: "inset 0 0 0 2px #f2d16b" }}>
      <div style={{ ...PH, fontSize: 12, color: "#7a5600", textTransform: "uppercase", letterSpacing: 0.5 }}>{title}{fin ? ": final" : ""}</div>
      <div style={{ marginTop: 2 }}>{side(a, fin?.as)}{side(h, fin?.hs)}</div>
      <div style={{ ...SERIF, fontSize: 14, marginTop: 6, lineHeight: 1.35 }}>{fin ? `${fin.w === ui ? "Your " : "The "}${champ.city} ${champ.name} win ${title}${fin.w === ui ? "!" : "."}${box ? " Tap for the box score." : ""}` : up.includes(ui) ? `Your ${T.name} play for the title.` : `The ${TEAMS[a].name} and the ${TEAMS[h].name} play for the title.`}</div>
      {mvp && (() => { const mp = teams[mvp.ti]?.roster?.find((q) => String(q.id) === String(mvp.pid)); return (
        <div className={mp ? "ez-click" : undefined} onClick={mp ? (e) => { e.stopPropagation(); openCard(mp, mvp.ti); } : undefined} style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 8, paddingTop: 8, borderTop: "2px solid #f2d16b" }}>
          <span style={{ ...PH, fontSize: 11, color: "#7a5600", background: "#ffe08a", padding: "2px 5px", flexShrink: 0 }}>SB MVP</span>
          {mp ? <Face p={mp} size={narrow ? 32 : 36} ti={mvp.ti} /> : <Logo ab={TEAMS[mvp.ti]?.ab} size={28} />}
          <span style={{ flex: 1, minWidth: 0 }}><Name size={15} me={mp?.id === career?.pid || mvp.ti === ui}>{mvp.name}</Name><span style={{ ...SERIF, fontSize: 13, color: "#555", display: "block", lineHeight: 1.3 }}>{mvp.pos}, {TEAMS[mvp.ti]?.name}{mvp.stat ? `: ${mvp.stat}` : ""}</span></span>
        </div>); })()}
    </div>;
  };
  const careerHome = () => {
    const me = roster.find((p) => p.id === career.pid) || (ut?.ir || []).find((p) => p.id === career.pid) || (ut?.ps || []).find((p) => p.id === career.pid) || findPro(teams, career.pid);
    const opp = next ? TEAMS[next.h === ui ? next.a : next.h] : null, oppT = next ? teams[next.h === ui ? next.a : next.h] : null;
    /* a phone held upright: the same home in one column. His card, then this week and its buttons, his points and his deal, then his games and the news */
    const one = narrow && !land;
    const recent = <>
      <div style={{ marginTop: 14, marginBottom: 4, fontSize: 16 }}><Mark>Recent games</Mark></div>
      {games.length ? games.slice(0, one ? 3 : 4).map(gameRow) : <div style={{ ...SERIF, fontSize: 15, padding: "4px 2px" }}>No games played yet.</div>}
    </>;
    const week = <>
          <div style={{ display: "flex", alignItems: "center", gap: one ? 10 : 12, flexWrap: one ? "nowrap" : "wrap" }}>
            <Logo ab={T.ab} size={one ? 30 : 36} />
            <div style={{ ...CLUB, fontSize: one ? 20 : 23, lineHeight: 1.1, whiteSpace: one ? "nowrap" : undefined }}>{one ? T.name : `${T.city} ${T.name}`}: <span style={{ color: INK }}>{rec(ut)}</span></div>
            {opp && <div style={{ display: "flex", alignItems: "center", gap: 8, marginLeft: "auto", padding: "4px 10px", background: "#eef3ff", boxShadow: "inset 0 0 0 2px #c9d6f5" }}>
              <span style={{ ...PH, fontSize: 15 }}>{next.h === ui ? "vs" : "at"}</span><Logo ab={opp.ab} size={30} /><span style={{ ...NUM, fontSize: 15 }}>{oppT ? rec(oppT) : ""}</span>
            </div>}
          </div>
          <div style={{ marginTop: 8, fontSize: 17, lineHeight: 1.45 }}><Mark>{phaseLabel}:</Mark> <span style={SERIF}>{step?.note || nextLine(opp)}</span></div>
          {stepButtons()}
          {msg && <div style={{ ...SERIF, fontSize: 15, marginTop: 8, fontStyle: "italic" }}>{msg}</div>}
          {draftClass?.length > 0 && <div style={{ marginTop: 14 }}>
            <div style={{ marginBottom: 6, fontSize: 16 }}><Mark>The {T.name}' {yr - 1} draft class</Mark></div>
            <div style={{ display: "grid", gridTemplateColumns: one ? "1fr 1fr" : "repeat(4, minmax(0,1fr))", gap: 6 }}>{draftClass.map((e) => { const p = roster.find((q) => q.id === e.id); return (
              <div key={e.id || e.overall} className={p ? "ez-click" : undefined} onClick={p ? () => openCard(p) : undefined} style={{ display: "flex", alignItems: "center", gap: 6, padding: "5px 6px", background: "#eef3ff", boxShadow: "inset 0 0 0 2px #c9d6f5", minWidth: 0 }}>
                <span style={{ ...NUM, fontSize: 12, color: "#555", flex: "none" }}>R{e.rd}</span>
                <span style={{ ...NUM, fontSize: 12, color: "#fff", background: "#1d4ed8", padding: "1px 5px", flex: "none" }}>{e.pos}</span>
                <span style={{ ...SERIF, fontSize: 13, flex: 1, minWidth: 0, overflowWrap: "anywhere", lineHeight: 1.2 }}>{String(e.name || "").replace(/^(\S)\S*\s+/, "$1. ")}</span>
                <span style={{ ...NUM, fontSize: 13, flex: "none" }}>{e.ovr}</span>
              </div>); })}</div>
          </div>}
    </>;
    const rest = <>
          {sbCard()}
          {me && upgrades(me)}
          {business()}
          {one && recent}
    </>;
    /* a phone held sideways: one screen, no scrolling. Left, his card in short (name, ratings, the two bars, his
       line this year and for his career in one table, the Hall of Fame bar) and as many recent games as fit; right,
       this week and its buttons, his points and his deal, then as much news as fits */
    if (land && me) {
      const cp = CAREER_POS[career.key], need = xpToNext(career.level), vet = isVet(me.age);
      const trust = trustOf(career), dep = careerRole(roster, me.id, career.key, {}, trust), cols = CAREER_LINE[me.pos] || [];
      const tot = careerTotals(career.seasons), hof = hofScore(career), yrN = (career.seasons || []).length + 1, hasCar = (career.seasons || []).length > 0;
      const lastSeason = (career.seasons || []).slice(-1)[0];
      const bar = (label, val, pct, clr) => <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", columnGap: 4, ...PH, fontSize: 11, color: "#555", whiteSpace: "nowrap" }}><span>{label}</span><span style={{ ...NUM, marginLeft: "auto" }}>{val}</span></div>
        <div style={{ height: 8, background: "#e8e3c8", marginTop: 2, boxShadow: "inset 0 0 0 2px #d6cc9c" }}><div style={{ width: `${Math.min(100, pct)}%`, height: "100%", background: clr }} /></div></div>;
      const big = (l, v, c) => <span style={{ display: "inline-flex", alignItems: "baseline", gap: 4, marginRight: 12 }}><span style={{ ...PH, fontSize: 11, color: "#666" }}>{l}</span><span style={{ ...NUM, fontSize: 22, color: c, lineHeight: 1 }}>{v}</span></span>;
      const tiny = typeof window !== "undefined" && window.innerWidth < 760; // (an SE on its side: a narrower line table)
      const td = { ...NUM, fontSize: tiny ? 12 : 14, textAlign: "right", padding: tiny ? "1px 0 1px 3px" : "1px 0 1px 4px", whiteSpace: "nowrap" }, th = { ...PH, fontSize: tiny ? 9 : 10, color: "#666", textAlign: "right", fontWeight: 600, padding: tiny ? "0 0 1px 3px" : "0 0 1px 4px", whiteSpace: "nowrap" };
      const lineRow = (label, L) => <tr><td style={{ ...PH, fontSize: 11, color: "#555", padding: "1px 0", whiteSpace: "nowrap" }}>{label}</td><td style={td}>{(L.gp || 0).toLocaleString()}</td>{cols.map(([k]) => <td key={k} style={td}>{(L[k] || 0).toLocaleString()}</td>)}</tr>;
      const head = (s) => <div style={{ marginTop: 8, marginBottom: 2, fontSize: 15 }}><Mark>{s}</Mark></div>;
      const small = typeof window !== "undefined" && window.innerWidth < 760; // (an SE on its side: the club's logo makes room for the opponent)
      return (
        <div style={{ display: "grid", gridTemplateColumns: "minmax(0,1fr) minmax(0,1fr)", gap: 14, height: "100%" }}>
          <div style={{ display: "flex", flexDirection: "column", minHeight: 0 }}>
            <div style={{ flex: "none", padding: "8px 9px 9px", background: "#fffbe6", boxShadow: "inset 0 0 0 3px #f2d16b" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 9 }}>
                <span className="ez-click" onClick={() => openCard(me)}><Face p={me} size={56} /></span>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ ...CLUB, fontSize: 17, color: INK, lineHeight: 1.1, overflowWrap: "anywhere" }}>{me.name}</div>
                  <div style={{ ...SERIF, fontSize: 13, color: "#555", lineHeight: 1.25 }}>{cp.pos === "DL" ? "DE" : cp.pos} · #{me.num ?? "-"} · age {me.age} · year {yrN}</div>
                  <div style={{ marginTop: 2 }}>{big("OVR", me.ovr, "#b07a00")}{big("LEVEL", career.level, "#1d4ed8")}</div>
                </div>
              </div>
              <div style={{ display: "flex", gap: 10, marginTop: 7, alignItems: "flex-end" }}>
                {!vet && bar(`XP to lvl ${career.level + 1}`, `${career.xp}/${need}`, (career.xp / need) * 100, "#22a447")}
                {bar("Coach trust", <>{Math.round(trust)}/100{career.trustLast ? <span style={{ color: career.trustLast > 0 ? "#15803d" : "#b91c1c" }}>{` (${career.trustLast > 0 ? "+" : ""}${Math.round(career.trustLast)})`}</span> : null}</>, trust, "#1d4ed8")}
              </div>
              {roleLine(me, dep, { fontSize: 14, marginTop: 5, lineHeight: 1.3 })}
              {riskLine(me, { fontSize: 13, marginTop: 3, lineHeight: 1.3 })}
              <table style={{ width: "100%", borderCollapse: "collapse", marginTop: 4 }}>
                <thead><tr><th style={{ ...th, textAlign: "left", padding: 0 }} /><th style={th}>{tiny ? "G" : "Games"}</th>{cols.map(([k, l]) => <th key={k} style={th}>{tiny ? String(l).replace(/ yds$/i, "") : l}</th>)}</tr></thead>
                <tbody>{lineRow(String(yr), me.ss || {})}{hasCar && lineRow("Career", tot)}</tbody>
              </table>
              {lastSeason && lastSeason.ring && <div style={{ ...SERIF, fontSize: 13, marginTop: 3 }}>Last season: Super Bowl champion.</div>}
              <div style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 6 }}>
                <span style={{ ...PH, fontSize: 11, color: "#555", whiteSpace: "nowrap" }}>HALL OF FAME</span>
                <div style={{ flex: 1, minWidth: 28, height: 8, background: "#e8e3c8", boxShadow: "inset 0 0 0 2px #d6cc9c" }}><div style={{ width: `${Math.min(100, hof)}%`, height: "100%", background: hof >= 85 ? "#ffb300" : "#9aa7c7" }} /></div>
                <span style={{ ...SERIF, fontSize: 12, color: "#444", textAlign: "right", lineHeight: 1.15, minWidth: 0 }}>{hofVerdict(hof)}</span>
              </div>
            </div>
            {games.length ? <FitList items={games.slice(0, 6)} rowH={42} headH={27} head={head("Recent games")} render={(g, i) => { const r = res(g); return (
              <Row key={i} onClick={g.boxH || g.boxA ? () => setGameBox(g) : undefined} style={{ gap: 8, height: 42, boxSizing: "border-box" }}>
                {r.tie ? <span style={{ width: 16 }} /> : <Arrow up={r.win} />}
                <span style={{ ...PH, fontSize: 13, whiteSpace: "nowrap", color: "#555" }}>{/^P/.test(String(g.wk)) ? "Playoff" : `Week ${g.wk}`}</span>
                <span style={{ ...NUM, fontSize: 18, flex: 1, textAlign: "center", whiteSpace: "nowrap" }}>{r.us}-{r.them}</span>
                <span style={{ ...PH, fontSize: 13, color: "#555" }}>{r.home ? "vs" : "at"}</span>
                <Logo ab={TEAMS[r.opp]?.ab} size={26} />
              </Row>); }} />
              : <div>{head("Recent games")}<div style={{ ...SERIF, fontSize: 14, padding: "2px 2px" }}>No games played yet.</div></div>}
          </div>
          <div style={{ display: "flex", flexDirection: "column", minHeight: 0 }}>
            <div style={{ flex: "none" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                {!small && <Logo ab={T.ab} size={28} />}
                <div style={{ ...CLUB, fontSize: small ? 17 : 19, lineHeight: 1.1, whiteSpace: "nowrap" }}>{T.name}: <span style={{ color: INK }}>{rec(ut)}</span></div>
                {opp && <div style={{ display: "flex", alignItems: "center", gap: 6, marginLeft: "auto", padding: "2px 8px", background: "#eef3ff", boxShadow: "inset 0 0 0 2px #c9d6f5", flex: "none" }}>
                  <span style={{ ...PH, fontSize: 13 }}>{next.h === ui ? "vs" : "at"}</span><Logo ab={opp.ab} size={24} /><span style={{ ...NUM, fontSize: 13 }}>{oppT ? rec(oppT) : ""}</span>
                </div>}
              </div>
              <div style={{ marginTop: 6, fontSize: 15, lineHeight: 1.35 }}><Mark>{phaseLabel}:</Mark> <span style={SERIF}>{step?.note || nextLine(opp)}</span></div>
              {stepButtons(true)}
              {msg && <div style={{ ...SERIF, fontSize: 14, marginTop: 6, fontStyle: "italic" }}>{msg}</div>}
              {draftClass?.length > 0 && <div style={{ marginTop: 8 }}>
                <div style={{ marginBottom: 4, fontSize: 15 }}><Mark>The {T.name}' {yr - 1} draft class</Mark></div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 4 }}>{draftClass.map((e) => { const p = roster.find((q) => q.id === e.id); return (
                  <div key={e.id || e.overall} className={p ? "ez-click" : undefined} onClick={p ? () => openCard(p) : undefined} style={{ display: "flex", alignItems: "center", gap: 5, padding: "3px 5px", background: "#eef3ff", boxShadow: "inset 0 0 0 2px #c9d6f5", minWidth: 0 }}>
                    <span style={{ ...NUM, fontSize: 11, color: "#fff", background: "#1d4ed8", padding: "1px 4px", flex: "none" }}>{e.pos}</span>
                    <span style={{ ...SERIF, fontSize: 13, flex: 1, minWidth: 0, overflowWrap: "anywhere", lineHeight: 1.15 }}>{String(e.name || "").replace(/^(\S)\S*\s+/, "$1. ")}</span>
                    <span style={{ ...NUM, fontSize: 12, flex: "none" }}>{e.ovr}</span>
                  </div>); })}</div>
              </div>}
              {sbCard()}
              {upgrades(me, true)}
            </div>
            {business(true)}
          </div>
        </div>);
    }
    /* (a short phone, an SE: this week and its buttons go above his card, so Play is on the first screen) */
    if (one) {
      const short = typeof window !== "undefined" && window.innerHeight < 740;
      return (
        <div>
          {short && <div style={{ marginBottom: 14 }}>{week}</div>}
          {unsignedCard()}{careerCard({ side: false })}
          {!short && <div style={{ marginTop: 16 }}>{week}</div>}
          {rest}
        </div>);
    }
    return (
      <div style={{ display: "grid", gridTemplateColumns: "minmax(0,1fr) minmax(0,1fr)", gap: land ? 14 : 28, alignItems: "start" }}>
        <div>
          {unsignedCard()}{careerCard({ side: false })}
          {recent}
        </div>
        <div>
          {week}
          {rest}
        </div>
      </div>
    );
  };
  const home = () => {
    if (career?.retired?.out && !career.retired.presser && onCareerPresser) { const T0 = TEAMS.find((x) => x.ab === career.retired.team) || T; return <OutOfLeaguePaper career={career} team={T0} onNext={() => onCareerPresser([])} />; }
    if (career?.retired && !career.retired.presser && !career.retired.ended && onCareerPresser) { const T0 = TEAMS.find((x) => x.ab === career.retired.team) || T; return <PressConference career={career} champs={champs} team={T0} num={career.retired.num} onDone={onCareerPresser} />; }
    if (career?.retired) return <LegacyPage career={career} champs={champs} TEAMS={TEAMS} T={T} footer={<div style={{ textAlign: "center", marginTop: 16 }}>
      <SaveToHof career={career} champs={champs} />
      {onNewCareer && <><Btn big onClick={onNewCareer}>Start a new career</Btn><div style={{ ...SERIF, fontSize: 13, color: "#666", marginTop: 6 }}>This career stays in the league's history.</div></>}
    </div>} />;
    if (career) return careerHome();
    const opp = next ? TEAMS[next.h === ui ? next.a : next.h] : null, oppT = next ? teams[next.h === ui ? next.a : next.h] : null;
    const offseason = sp === "resign" || sp === "draft";
    return (
      <div style={{ display: "grid", gridTemplateColumns: narrow && !land ? "minmax(0,1fr)" : offseason ? "minmax(0,1.7fr) minmax(0,1fr)" : "minmax(0,1.1fr) minmax(0,1fr)", gap: land ? 16 : narrow ? 18 : 32, alignItems: "start" }}>
        <div>
          {unsignedCard()}{careerCard()}
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <Logo ab={T.ab} size={narrow ? 34 : 40} />
            <div style={{ ...CLUB, fontSize: narrow ? 21 : 26, lineHeight: 1.1 }}>{T.city} {T.name}: <span style={{ color: INK }}>{rec(ut)}</span></div>
          </div>
          <div style={{ marginTop: 12, fontSize: narrow ? 16 : 18, lineHeight: 1.5 }}><Mark>{phaseLabel}:</Mark> <span style={SERIF}>{step?.note || nextLine(opp)}</span></div>
          {opp && (
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-around", gap: 10, marginTop: 14, padding: narrow ? "10px 4px" : "12px 18px", background: "#eef3ff", boxShadow: "inset 0 0 0 3px #c9d6f5" }}>
              <div style={{ textAlign: "center" }}><Logo ab={T.ab} size={narrow ? 52 : 62} /><div style={{ ...NUM, fontSize: 16, marginTop: 4 }}>{rec(ut)}</div></div>
              <div style={{ ...PH, fontSize: narrow ? 18 : 22 }}>{next.h === ui ? "vs" : "at"}</div>
              <div style={{ textAlign: "center" }}><Logo ab={opp.ab} size={narrow ? 52 : 62} /><div style={{ ...NUM, fontSize: 16, marginTop: 4 }}>{oppT ? rec(oppT) : ""}</div></div>
            </div>
          )}
          {stepButtons()}
          {msg && <div style={{ ...SERIF, fontSize: 16, marginTop: 12, fontStyle: "italic" }}>{msg}</div>}
          {sbCard()}
          {(() => { // the playoff picture, in a line
            if (sp !== "regular" || !playedAny) return null;
            const seeds = seedsOf(ut.c), at = seeds.indexOf(ui), s7 = teams[seeds[6]];
            const back = s7 ? ((s7.w || 0) - (ut.w || 0) + (ut.l || 0) - (s7.l || 0)) / 2 : 0;
            const txt = at >= 0 ? `If the season ended today, you'd be the ${ut.c}'s #${at + 1} seed${at === 0 ? " (and the bye)" : ""}.` : back > 0 ? `${back} game${back === 1 ? "" : "s"} out of the last playoff spot in the ${ut.c}.` : `Tied for the last playoff spot in the ${ut.c}.`;
            return <div className="ez-click" title={ownerGoal ? `The owner wants ${ownerGoal} wins` : undefined} onClick={() => { setView("playoffs"); setS("conf", ut.c); }} style={{ ...SERIF, fontSize: 15, marginTop: 12, padding: "6px 8px", background: at >= 0 ? "#e7f6ea" : "#f3f4f6", boxShadow: `inset 3px 0 0 ${at >= 0 ? "#22a447" : "#9ca3af"}` }}>{txt}{ownerGoal ? ` The owner wants ${ownerGoal} wins (you have ${ut.w || 0}).` : ""} <span style={{ ...PH, fontSize: 13, color: LINK }}>Playoff picture</span></div>;
          })()}
          {narrow && <div style={{ marginTop: 16 }}>{recapCard()}</div>}
          {plan && planCard()}
          {!career && trades && tradePanel()}
          {!career && sp === "resign" && resignPanel()}
          {!career && sp === "freeagency" && faPanel()}
          {!career && sp === "draft" && draftPanel()}
          {!narrow && !offseason && <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 22, marginTop: 20 }}>
            <div><div style={{ marginBottom: 4, fontSize: 16 }}><Mark>{ut.c} {ut.d}</Mark></div>{divRows(ut.c, ut.d)}</div>
            <div><div style={{ marginBottom: 4, fontSize: 16 }}><Mark>Best players</Mark></div>
              {[...roster].sort((a, b) => b.ovr - a.ovr).slice(0, 4).map((p) => <Row key={p.id} onClick={() => openCard(p)} style={{ gap: 10, padding: "4px 4px" }}><Face p={p} size={34} /><span style={{ ...PH, fontSize: 13, width: 30, color: "#555" }}>{p.pos}</span><span style={{ ...CLUB, fontSize: 15, flex: 1, minWidth: 0, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{p.name}</span><span style={{ ...NUM, fontSize: 16 }}>{p.ovr}</span></Row>)}</div>
          </div>}
        </div>
        <div>
          {!narrow && recapCard()}
          <div style={{ marginBottom: 6, fontSize: 16 }}><Mark>Recent games</Mark></div>
          {games.length ? games.slice(0, narrow ? 3 : 4).map(gameRow) : <div style={{ ...SERIF, fontSize: 16, padding: "6px 2px" }}>No games played yet.</div>}
        </div>
      </div>
    );
  };

  const rosterView = () => {
    /* the whole club, injured reserve too: a rookie's R and the injury report's tag (Q, D, OUT, IR) after the name */
    const irIds = new Set((ut?.ir || []).map((p) => p.id));
    const ps = [...roster, ...(ut?.ir || [])].sort((a, b) => posRank(a.pos) - posRank(b.pos) || b.ovr - a.ovr);
    const tagsOf = (p) => { const r = isRookie(p, yr), st = injStatus(p, { ir: irIds.has(p.id), wk }); return r || st ? <span style={{ display: "inline-flex", alignItems: "center", gap: 4, flex: "none" }}>{r && <RookieDot size={narrow ? 15 : 16} />}{st && <InjTag st={st} style={{ marginLeft: 0 }} />}</span> : false; };
    const nHurt = ps.filter((p) => injStatus(p, { ir: irIds.has(p.id), wk })).length, nRook = ps.filter((p) => isRookie(p, yr)).length;
    return (<>
      <Hint>Tap a player for his card; set starters on Lineup.{nRook || nHurt ? ` ${[nRook ? `R: rookie (${nRook})` : "", nHurt ? `Q, D, OUT, IR: injured (${nHurt})` : ""].filter(Boolean).join(". ")}.` : ""}</Hint>
      <div style={{ display: "flex", ...PH, fontSize: 12, color: "#666", padding: "0 10px 6px", gap: 12 }}><span style={{ width: 36 }}>Pos</span><span style={{ width: narrow ? 34 : 36 }} /><span style={{ flex: 1 }}>Player</span><span style={{ width: 34, textAlign: "right" }}>Age</span><span style={{ width: 34, textAlign: "right" }}>OVR</span>{!narrow && <span style={{ width: 84 }}>Potential</span>}{!narrow && <span style={{ width: 120, textAlign: "right" }}>Contract</span>}</div>
      {ps.map((p) => playerRow(p, <>
        <span style={{ ...SERIF, fontSize: 15, width: 34, textAlign: "right" }}>{p.age}</span>
        <span style={{ ...NUM, fontSize: 16, width: 34, textAlign: "right" }}>{p.ovr}</span>
        {!narrow && <span style={{ width: 84 }}><Stars v={p.pot} size={14} color="#1d4ed8" /></span>}
        {!narrow && <span style={{ ...SERIF, fontSize: 14, width: 120, textAlign: "right" }}>{p.contract || 0} yr · ${(+p.salary || 0).toFixed(1)}M</span>}
      </>, undefined, ui, tagsOf(p)))}
    </>);
  };

  // ---- Lineup: your picks at the spots that matter; the staff set the rest by rating ----
  const able = roster.filter((p) => !p.injured && !p.holdout && !p.suspended);
  const starterAt = (pos, i) => depthOrderFor(able, depthOrder || {}, pos, null)[i];
  const choose = (pos, i, id) => { const n = { ...(ezPicks || {}) }; const arr = [...(n[pos] || [])].map((x) => (x === id ? null : x)); while (arr.length <= i) arr.push(null); arr[i] = id; n[pos] = arr; setEzPicks(n); setSlot(null); }; // (saved with the franchise; the staff fill around it)
  const lineupView = () => {
    const side = sub.lineup, list = SLOTS[side];
    const auto = side === "offense" ? [["Offensive line", ["LT", "LG", "C", "RG", "RT"]]] : [["Defensive tackles", ["DL"], [1, 2]], ["Other linebackers", ["LB"], [0, 2]], ["Second safety", ["S"], [1]]];
    return (<>
      <div style={{ maxWidth: 260 }}><Seg items={[["offense", "Offense"], ["defense", "Defense"]]} on={side} set={(v) => { setS("lineup", v); setSlot(null); }} /></div>
      <div style={{ display: "grid", gridTemplateColumns: narrow ? "minmax(0,1fr)" : "minmax(0,1.2fr) minmax(0,1fr)", gap: narrow ? 16 : 30, alignItems: "start" }}>
        <div>
          <Sec right={career ? <span style={{ ...SERIF, fontSize: 13, color: "#666" }}>set by the coaching staff</span> : <span style={{ ...SERIF, fontSize: 13, color: "#666" }}>tap a spot to change it</span>}>{career ? "Starters" : "Your starters"}</Sec>
          {list.map(([label, pos, i]) => { const p = starterAt(pos, i); const on = !career && slot && slot[0] === label; return (
            <Row key={label} onClick={career ? undefined : () => setSlot(on ? null : [label, pos, i])} style={{ gap: 12, background: on ? "#fff6c2" : career && p?.id === career.pid ? "#e6f6e9" : undefined }}>
              <span style={{ ...NUM, fontSize: 15, width: 48, color: "#1d4ed8" }}>{label}</span>
              {p ? <><Face p={p} size={38} /><span style={{ ...CLUB, fontSize: 16, flex: 1, minWidth: 0, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{p.name}</span><span style={{ ...NUM, fontSize: 16 }}>{p.ovr}</span></> : <span style={{ ...SERIF, flex: 1, color: "#888" }}>Nobody</span>}
              {!career && <span style={{ ...PH, fontSize: 13, color: "#1d4ed8", width: 54, textAlign: "right" }}>{on ? "Close" : "Change"}</span>}
            </Row>); })}
          <Sec mt={14} right={<span style={{ ...SERIF, fontSize: 13, color: "#666" }}>best rating at each spot</span>}>Set by the staff</Sec>
          {auto.map(([label, poses, idx]) => { const ps = idx ? poses.flatMap((pos, k) => (poses.length > 1 ? [starterAt(pos, idx[k])] : idx.map((j) => starterAt(pos, j)))).filter(Boolean) : poses.map((pos) => starterAt(pos, 0)).filter(Boolean); return (
            <div key={label} style={{ ...SERIF, fontSize: 15, padding: "6px 4px", borderBottom: "2px solid #e4e4dc" }}><b>{label}:</b> {ps.map((p) => `${p.name} (${p.ovr})`).join(", ")}</div>); })}
          {!career && <div style={{ marginTop: 12 }}><button className="ez-btn" onClick={() => { setEzPicks({}); setSlot(null); }} style={{ fontSize: 14, padding: "7px 12px", background: "#e8ecf5", color: INK, boxShadow: "0 3px 0 #c5ccdc" }}>Let the staff pick everyone</button></div>}
        </div>
        <div>
          {career ? <Hint>The coaching staff set the depth chart from who's playing best in practice and on Sundays. Play well and earn their trust to move up it.</Hint> : slot ? <>
            <Sec>Pick your {slot[0]}</Sec>
            {roster.filter((p) => p.pos === slot[1]).sort((a, b) => b.ovr - a.ovr).map((p) => { const now = starterAt(slot[1], slot[2])?.id === p.id; return playerRow(p, <><span style={{ ...NUM, fontSize: 16 }}>{p.ovr}</span>{now && <span style={{ ...PH, fontSize: 12, color: "#22a447" }}>Starting</span>}</>, () => choose(slot[1], slot[2], p.id)); })}
          </> : <Hint>{side === "offense" ? "You pick the QB, RB, two outside receivers, the slot and the TE. The staff set the line: the five best linemen, each where he helps most." : "You pick both ends, the middle linebacker, three corners (CB3 is the nickel, inside on passing downs) and a safety. The staff set the rest by rating."}</Hint>}
        </div>
      </div>
    </>);
  };

  // ---- Season: the schedule, and the standings as a broadcast table ----
  const schedule = () => {
    const mine = (sched || []).filter((g) => g.h === ui || g.a === ui).sort((a, b) => (+a.wk || 0) - (+b.wk || 0));
    if (!mine.length) return <div style={{ ...SERIF, fontSize: 17 }}>The schedule comes out when the new season starts.</div>;
    return mine.map((g, i) => g.played ? gameRow(g, i) : (
      <Row key={i}><span style={{ width: 16 }} /><span style={{ ...PH, fontSize: 13, width: narrow ? 50 : 70, color: "#555" }}>Week {g.wk}</span><Logo ab={T.ab} size={narrow ? 28 : 32} /><span style={{ flex: 1, textAlign: "center" }}>{g.wk === wk + 1 ? <Mark>Next</Mark> : <span style={{ ...NUM, color: "#aaa" }}>-</span>}</span><span style={{ ...PH, fontSize: 13, color: "#555" }}>{g.h === ui ? "vs" : "at"}</span><Logo ab={TEAMS[g.h === ui ? g.a : g.h]?.ab} size={narrow ? 28 : 32} /></Row>));
  };
  // ---- the player card ----
  const cardView = () => { const cti = card.ti ?? ui, Tc = cti >= 0 ? TEAMS[cti] || T : { name: "Free agent", clr: "#4b5563", ab: T.ab }, p = (cti >= 0 ? teams[cti]?.roster : fa)?.find((x) => x.id === card.id) || card.p; const bits = statBits(p);
    // his career: the seasons before this one, plus this one
    const career = (() => { const cs = { ...(p.cs || {}) }; for (const [k, v] of Object.entries(p.ss || {})) if (typeof v === "number") cs[k] = (cs[k] || 0) + v; return statBits({ ...p, ss: cs }); })();
    const won = (awards || []).flatMap((a) => AWARD.filter(([k]) => a[k]?.pid === p.id).map(([, l]) => `${a.yr} ${l}`));
    const row = (l, v) => <div style={{ display: "flex", justifyContent: "space-between", gap: 12, padding: "6px 0", borderBottom: "2px solid #e4e4dc" }}><span style={{ ...PH, fontSize: 14, color: "#555" }}>{l}</span><span style={{ ...SERIF, fontSize: 15, textAlign: "right" }}>{v}</span></div>;
    // The full game's card, retro: his number on the photo, his tags, the Overall and the stars across the
    // whole width (nothing squeezed off the edge), then his ratings as chunky block bars (the athletic ones
    // and his best position skills), then the facts in two columns.
    const ir = (ut?.ir || []).some((x) => x.id === p.id), st = injStatus(p, { ir, wk }), rook = isRookie(p, yr);
    const phys = [["Speed", p.spd], ["Accel", p.acc], ["Agility", p.agi], ["Strength", p.str]].filter(([, v]) => v != null);
    const skills = Object.entries(p.posAttrs || {}).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([k, v]) => [PA_LABELS[k] || k, v]);
    const bars = SPECIALIST_POS.has(p.pos) ? skills : [...phys, ...skills].slice(0, 8);
    const tone = (v) => (v >= 85 ? "#1f9d3a" : v >= 75 ? "#6aa312" : v >= 65 ? "#e6a100" : "#d9480f");
    const bar = ([l, v]) => (
      <div key={l} style={{ display: "flex", alignItems: "center", gap: 6, minWidth: 0 }}>
        <span style={{ ...PH, fontSize: narrow ? 12 : 13, color: "#555", width: narrow ? 62 : 74, flex: "none", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{l}</span>
        <span style={{ flex: 1, display: "flex", gap: 2, minWidth: 0 }}>{Array.from({ length: 10 }, (_, i) => <span key={i} style={{ flex: 1, height: 10, background: i < Math.round(((v || 0) - 40) / 6) ? tone(v) : "#e4e4dc" }} />)}</span>
        <span style={{ ...NUM, fontSize: 14, width: 22, textAlign: "right", color: tone(v) }}>{v}</span>
      </div>);
    const facts = [
      ["Contract", p.contract ? `${p.contract} yr${p.contract === 1 ? "" : "s"} · $${(+p.salary || 0).toFixed(1)}M` : "No contract"],
      p.dev && ["Development", String(p.dev).replace(/^\w/, (c) => c.toUpperCase())],
      p.college && ["College", p.college],
      p.draftYr && p.draftPk > 0 && ["Drafted", `${p.draftYr}, round ${Math.ceil(p.draftPk / 32)}, pick ${p.draftPk}`],
    ].filter(Boolean);
    const line = (l, v) => <div style={{ display: "flex", gap: 10, padding: "5px 0", borderTop: "2px solid #e4e4dc" }}><span style={{ ...PH, fontSize: 13, color: "#555", flex: "none", width: narrow ? 92 : 104 }}>{l}</span><span style={{ ...SERIF, fontSize: 14, minWidth: 0 }}>{v}</span></div>;
    const stat = (big, label) => <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "flex-end", gap: 3, minWidth: 0 }}>{big}<span style={{ ...H, fontSize: 11, letterSpacing: 1, textShadow: "none", color: "#dbe6ff" }}>{label}</span></div>;
    return (
      <div onClick={() => setCard(null)} style={{ position: "absolute", inset: 0, zIndex: 10, background: "#0a1f6bb3", display: "flex", alignItems: "center", justifyContent: "center", padding: narrow ? 10 : 16 }}>
        <div onClick={(e) => e.stopPropagation()} style={{ width: "min(560px, 100%)", maxHeight: "100%", overflowY: "auto", background: "#fbfbf8", border: "4px solid #111", boxShadow: "6px 6px 0 #061a5c", boxSizing: "border-box" }}>
          <div style={{ background: `linear-gradient(135deg, ${Tc.clr}, #0b2a8f)`, borderBottom: "4px solid #111" }}>
            <div style={{ height: 6, background: Tc.ac || "#ffb300" }} />
            <div style={{ display: "flex", gap: 14, alignItems: "center", padding: narrow ? "12px 12px 10px" : "14px 16px 12px" }}>
              <span style={{ position: "relative", flex: "none", border: "4px solid #fff", lineHeight: 0, background: "#000" }}>
                <Face p={p} size={narrow ? 84 : 104} res={40} ti={cti} />
                {p.num != null && <span style={{ position: "absolute", right: -8, bottom: -8, background: "#fff", color: "#111", border: "3px solid #111", ...NUM, fontSize: 14, lineHeight: 1, padding: "3px 5px" }}>#{p.num}</span>}
              </span>
              <div style={{ minWidth: 0, flex: 1 }}>
                <div style={{ ...H, fontSize: 11, letterSpacing: 1.5, textShadow: "none", color: "#ffffffc0" }}>{(cti >= 0 ? `${Tc.city ? Tc.city + " " : ""}${Tc.name}` : "FREE AGENT").toUpperCase()}</div>
                <div style={{ ...H, fontSize: narrow ? 22 : 27, lineHeight: 1.08, overflowWrap: "anywhere" }}>{p.name}</div>
                <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap", marginTop: 5 }}>
                  <span style={{ ...NUM, fontSize: 13, background: "#fff", color: "#111", padding: "2px 6px" }}>{p.pos}</span>
                  <span style={{ ...H, fontSize: 14, fontWeight: 600, textShadow: "none", color: "#dbe6ff" }}>Age {p.age}</span>
                  {rook && <RookieDot size={16} />}{st && <InjTag st={st} style={{ marginLeft: 0 }} />}
                </div>
              </div>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", alignItems: "end", background: "#00000033", padding: "8px 6px 7px" }}>
              {stat(<span style={{ ...GOLD, fontSize: narrow ? 30 : 34, lineHeight: 1 }}>{p.ovr}</span>, "OVERALL")}
              {stat(<Stars v={p.ovr} size={narrow ? 15 : 18} color="#ffb300" />, "NOW")}
              {stat(<Stars v={p.pot} size={narrow ? 15 : 18} color="#7fb2ff" />, "POTENTIAL")}
            </div>
          </div>
          <div style={{ padding: narrow ? "10px 12px 12px" : "12px 16px 16px" }}>
            {bars.length > 0 && <div style={{ display: "grid", gridTemplateColumns: narrow ? "1fr" : "1fr 1fr", columnGap: 18, rowGap: 6, marginBottom: 10 }}>{bars.map(bar)}</div>}
            <div style={{ display: "grid", gridTemplateColumns: narrow ? "1fr" : "1fr 1fr", columnGap: 18 }}>{facts.map(([l, v]) => <React.Fragment key={l}>{line(l, v)}</React.Fragment>)}</div>
            {line(`${yr}`, bits.length ? bits.join(" · ") : (p.ss?.gp ? `${p.ss.gp} games, ${p.ss.gs || 0} started` : "Hasn't played yet"))}
            {p.cs && Object.keys(p.cs).length > 0 && career.length > 0 && line("Career", career.join(" · "))}
            {won.length > 0 && line("Awards", won.join(", "))}
            <Btn kind="blue" onClick={() => setCard(null)} style={{ display: "block", width: "100%", marginTop: 10, fontSize: 16 }}>Close</Btn>
          </div>
        </div>
      </div>); };

  // ======== the whole league (League tab), and the moves you make (Moves tab) ========
  const ordinal = (n) => { const v = n % 100; return n + (v >= 11 && v <= 13 ? "th" : ["th", "st", "nd", "rd"][n % 10] || "th"); };
  const allPlayers = useMemo(() => teams.flatMap((t, ti) => (t.roster || []).map((p) => ({ p, ti }))), [teams]);
  const withIds = useMemo(() => teams.map((t, i) => ({ ...t, id: i })), [teams]);
  const seedsOf = (c) => nflSeeds(withIds, c);
  const races = useMemo(() => (view === "league" ? awardRaces(teams, yr, 5) : null), [teams, yr, view]);
  const playedAny = teams.some((t) => (t.w || 0) + (t.l || 0) + (t.t || 0) > 0);
  const Name = ({ children, size = 16, me }) => <span style={{ ...CLUB, fontSize: size, color: me ? INK : LINK, display: "block", lineHeight: 1.2, overflowWrap: "anywhere" }}>{children}</span>;
  const Head = ({ cols, lead = 0, gap = narrow ? 8 : 12 }) => <div style={{ display: "flex", ...PH, fontSize: 12, color: "#666", padding: narrow ? "0 4px 4px" : "0 10px 4px", gap }}><span style={{ flex: 1, paddingLeft: lead }}>Player</span>{cols.map(([l, , w]) => <span key={l} style={{ width: w ? (narrow ? w - 10 : w) : narrow ? 38 : 50, textAlign: "right" }}>{l}</span>)}</div>;
  const statCells = (s, cols) => cols.map(([l, f, w]) => <span key={l} style={{ ...NUM, fontSize: narrow ? 14 : 16, width: w ? (narrow ? w - 10 : w) : narrow ? 38 : 50, textAlign: "right", flexShrink: 0 }}>{f(s)}</span>);

  // ---- League > Leaders: the top players in the league (or your team) at each stat ----
  const LEAD_SHORT = { pass: "Pass", rush: "Rush", rec: "Rec", tkl: "Tkl", sack: "Sacks", int: "INT", kick: "Kick" };
  const LEAD = {
    pass: ["Passing", (s) => s.passYds || 0, [["Cmp/Att", (s) => `${s.comp || 0}/${s.att || 0}`, 74], ["Yds", (s) => s.passYds || 0], ["TD", (s) => s.passTD || 0, 40], ["INT", (s) => s.passInt || 0, 40]]],
    rush: ["Rushing", (s) => s.rushYds || 0, [["Car", (s) => s.rushAtt || 0, 44], ["Yds", (s) => s.rushYds || 0], ["Avg", (s) => (s.rushAtt ? (s.rushYds / s.rushAtt).toFixed(1) : "0.0"), 44], ["TD", (s) => s.rushTD || 0, 40]]],
    rec: ["Receiving", (s) => s.recYds || 0, [["Rec", (s) => s.rec || 0, 44], ["Yds", (s) => s.recYds || 0], ["TD", (s) => s.recTD || 0, 40]]],
    tkl: ["Tackles", (s) => (s.tkl || 0) + (s.ast || 0), [["Tkl", (s) => (s.tkl || 0) + (s.ast || 0)], ["Sacks", (s) => s.sacks || 0], ["INT", (s) => s.ints || 0, 40]]],
    sack: ["Sacks", (s) => s.sacks || 0, [["Sacks", (s) => s.sacks || 0], ["Tkl", (s) => (s.tkl || 0) + (s.ast || 0)]]],
    int: ["INTs", (s) => (s.ints || 0) * 100 + (s.pd || 0), [["INT", (s) => s.ints || 0, 40], ["PD", (s) => s.pd || 0, 40], ["Tkl", (s) => (s.tkl || 0) + (s.ast || 0)]]],
    kick: ["Kicking", (s) => (s.fgM || 0) * 3 + (s.xpM || 0), [["FG", (s) => `${s.fgM || 0}/${s.fgA || 0}`, 60], ["XP", (s) => `${s.xpM || 0}/${s.xpA || 0}`, 60], ["Pts", (s) => (s.fgM || 0) * 3 + (s.xpM || 0), 44]]],
  };
  // Seasons gone by: every season of this league (each player's season lines, retired players' too), and
  // before it the real NFL seasons from 2016 (the players who were in the league in 2026: realSeasons.json).
  const LEAGUE0 = 2026, REAL0 = 2016;
  const lyr = Math.min(yr, Math.max(REAL0, sub.lyr ?? yr));
  const [realS, setRealS] = useState(null);
  useEffect(() => { if (view === "league" && lyr < LEAGUE0 && !realS) import("./data/realSeasons.json").then((m) => setRealS(m.default || m)).catch(() => {}); }, [view, lyr, realS]);
  const pastPlayers = useMemo(() => {
    if (lyr >= yr || view !== "league") return null;
    const tiOf = (ab) => TEAMS.findIndex((x) => x.ab === ab);
    const pool = [], seen = new Set();
    const add = (p, cur) => { if (p && p.id != null && !seen.has(p.id)) { seen.add(p.id); pool.push({ p, cur }); } };
    teams.forEach((t, ti) => [...(t.roster || []), ...(t.ir || []), ...(t.ps || [])].forEach((p) => add(p, ti)));
    (fa || []).forEach((p) => add(p, -1)); (retired || []).forEach((r) => add(r.card || r, -2));
    if (lyr >= LEAGUE0) return pool.flatMap(({ p, cur }) => { const s = (p.sh || []).find((x) => x.y === lyr); return s ? [{ p: { ...p, ss: s }, ti: tiOf(s.tm), tm: s.tm, orig: p, cur }] : []; });
    if (!realS) return [];
    const byName = new Map(pool.map((x) => [normName(x.p.name), x]));
    const title = (n) => n.replace(/\b\w/g, (c) => c.toUpperCase());
    return Object.entries(realS).flatMap(([nm, gs]) => gs.flatMap((g) => g.s.filter((s) => s.y === lyr).map((s) => { const x = byName.get(nm); return { p: { ...(x?.p || { id: `real-${nm}`, name: title(nm) }), pos: x?.p?.pos || g.g, ss: s }, ti: tiOf(s.tm), tm: s.tm, orig: x?.p || null, cur: x?.cur ?? -3 }; })));
  }, [lyr, yr, view, teams, fa, retired, realS, TEAMS]);
  const leaderRow = ({ p, ti, tm, orig, cur }, k, cols) => (
    <Row key={`${ti}-${p.id}`} onClick={tm ? (orig && cur >= -1 ? () => openCard(orig, cur) : undefined) : () => openCard(p, ti)} style={{ gap: narrow ? 8 : 12, background: ti === ui ? "#fff9c4" : undefined }}>
      <span style={{ ...NUM, fontSize: 14, width: 22, color: "#666", textAlign: "right", flexShrink: 0 }}>{k + 1}</span>
      <Face p={p} ti={ti} size={narrow ? 32 : 36} />
      <span style={{ flex: 1, minWidth: 0 }}><Name size={narrow ? 15 : 16} me={ti === ui}>{p.name}</Name><span style={{ ...PH, fontSize: 12, color: "#666" }}>{p.pos} · {tm || TEAMS[ti]?.ab}</span></span>
      {statCells(p.ss || {}, cols)}
    </Row>);
  const raceBox = (title, list) => list?.length ? <div style={{ marginBottom: 16 }}><Sec>{title}</Sec>
    {list.slice(0, 5).map((x, k) => <Row key={x.pid} style={{ gap: 10, padding: "5px 4px", background: x.ti === ui ? "#fff9c4" : undefined }}><span style={{ ...NUM, fontSize: 14, width: 16, color: "#666" }}>{k + 1}</span><Logo ab={TEAMS[x.ti]?.ab} size={26} /><span style={{ flex: 1, minWidth: 0 }}><Name size={15} me={x.ti === ui}>{x.name}</Name><span style={{ ...SERIF, fontSize: 13, color: "#666" }}>{x.pos}, {x.team}{x.stat ? ` · ${x.stat}` : ""}</span></span></Row>)}</div> : null;
  const leadersView = () => {
    const [, key, cols] = LEAD[sub.lead], mine = sub.scope === "team", past = lyr < yr;
    const list = (past ? pastPlayers || [] : allPlayers).filter((x) => (!mine || x.ti === ui) && key(x.p.ss || {}) > 0).sort((a, b) => key(b.p.ss || {}) - key(a.p.ss || {})).slice(0, mine ? 15 : 25);
    const aw = past ? (awards || []).find((a) => a.yr === lyr) : [...(awards || [])].sort((a, b) => b.yr - a.yr)[0];
    const stepBtn = (d, label, off) => <button className="ez-btn" disabled={off} onClick={() => setS("lyr", lyr + d)} style={{ ...PH, fontSize: 15, minWidth: 40, minHeight: 34, border: 0, cursor: off ? "default" : "pointer", color: off ? "#aaa" : "#fff", background: off ? "#e4e4dc" : "#1d4ed8", boxShadow: off ? "none" : "inset 0 -3px 0 #0b2a8f" }}>{label}</button>;
    return (<div style={{ display: "grid", gridTemplateColumns: narrow ? "minmax(0,1fr)" : "minmax(0,1.6fr) minmax(0,1fr)", gap: narrow ? 18 : 30, alignItems: "start" }}>
      <div>
        <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 10 }}>
          {stepBtn(-1, "◀", lyr <= REAL0)}
          <span style={{ ...NUM, fontSize: 20, minWidth: 54, textAlign: "center" }}>{lyr}</span>
          {stepBtn(1, "▶", lyr >= yr)}
          {!narrow && <span style={{ ...SERIF, fontSize: 13, color: "#555", lineHeight: 1.25, minWidth: 0 }}>{lyr >= yr ? "This season" : lyr >= LEAGUE0 ? "Your league" : "The real NFL season (players who were in the league in 2026)"}</span>}
          {past && <button className="ez-btn" onClick={() => setS("lyr", yr)} style={{ ...PH, fontSize: 13, minHeight: 34, padding: "0 10px", border: 0, cursor: "pointer", color: INK, background: "#eef3ff", boxShadow: "inset 0 0 0 2px #c9d6f5", flex: "none" }}>Now</button>}
          <div style={{ marginLeft: "auto", width: narrow ? 150 : 220, flex: "none" }}><Seg mb={0} items={[["league", "Whole league", "League"], ["team", `${T.name} only`, T.name]]} on={sub.scope} set={(v) => setS("scope", v)} /></div>
        </div>
        <Seg items={Object.entries(LEAD).map(([k, v]) => [k, v[0], LEAD_SHORT[k]])} on={sub.lead} set={(v) => setS("lead", v)} />
        <Head cols={cols} lead={narrow ? 70 : 84} />
        {list.length ? list.map((x, k) => leaderRow(x, k, cols)) : <div style={{ ...SERIF, fontSize: 16, padding: 6 }}>{past ? (lyr < LEAGUE0 && !realS ? "Loading…" : "No stats for this season.") : "No stats yet this season."}</div>}
      </div>
      <div>
        {!past && races && sp === "regular" && playedAny && <>{raceBox("MVP race", races.mvp)}{raceBox("Defensive Player of the Year race", races.dpoy)}{raceBox("Offensive Rookie of the Year race", races.oroy)}</>}
        <Sec>{aw ? `${aw.yr} awards` : "Awards"}</Sec>
        {aw ? AWARD.filter(([k]) => aw[k]).map(([k, l]) => { const w = aw[k]; return <Row key={k} style={{ gap: 10, padding: "6px 4px", background: w.ti === ui ? "#fff9c4" : undefined }}><Logo ab={TEAMS[w.ti]?.ab} size={28} /><span style={{ flex: 1, minWidth: 0 }}><span style={{ ...PH, fontSize: 13, color: "#555", display: "block" }}>{l}</span><Name size={15} me={w.ti === ui}>{w.name}</Name><span style={{ ...SERIF, fontSize: 13, color: "#666" }}>{w.pos}, {w.team}</span></span></Row>; }) : <div style={{ ...SERIF, fontSize: 16, padding: 6 }}>Awards are handed out when the regular season ends.</div>}
      </div>
    </div>);
  };

  // ---- League > Standings: every division, a conference at a time, with the playoff seeds ----
  const standingsView = () => {
    const conf = sub.conf, seeds = playedAny ? seedsOf(conf) : [];
    const divs = [...new Set(teams.filter((t) => t.c === conf).map((t) => t.d))].sort((a, b) => (conf === ut.c && a === ut.d ? -1 : conf === ut.c && b === ut.d ? 1 : String(a).localeCompare(String(b))));
    const cols = narrow ? ["W", "L", "Diff", "Seed"] : ["W", "L", "T", "PF", "PA", "Diff", "Seed"];
    const cell = { display: "flex", alignItems: "center", justifyContent: "center" };
    const grid = { display: "grid", gridTemplateColumns: `${narrow ? 30 : 40}px ${narrow ? 46 : 60}px minmax(0,1fr)`, gap: 4 };
    const hd = { ...cell, background: "#ffb300", fontFamily: SANS, fontWeight: 800, fontSize: narrow ? 13 : 14, color: INK, padding: "6px 2px", lineHeight: 1.05, textAlign: "center" };
    return (<>
      <div style={{ maxWidth: 200 }}><Seg items={[["AFC", "AFC"], ["NFC", "NFC"]]} on={conf} set={(v) => setS("conf", v)} /></div>
      <div style={{ display: "grid", gridTemplateColumns: narrow ? "1fr" : "1fr 1fr", gap: narrow ? 14 : 22 }}>
        {divs.map((d) => <div key={d} style={{ background: BLUE, padding: 4, boxShadow: "4px 4px 0 #0a1f6b" }}>
          <div style={{ ...GOLD, fontSize: narrow ? 16 : 18, padding: "4px 6px 6px", textShadow: "2px 2px 0 #0a1f6b" }}>{conf} {d}</div>
          <div style={grid}><div style={hd}>Rk</div><div style={hd}>Team</div><div style={{ display: "grid", gridTemplateColumns: `repeat(${cols.length},1fr)`, gap: 4 }}>{cols.map((c) => <div key={c} style={hd}>{c}</div>)}</div></div>
          {teams.map((t, i) => ({ t, i })).filter((x) => x.t.c === conf && x.t.d === d).sort((a, b) => pct(b.t) - pct(a.t) || (b.t.pf - b.t.pa) - (a.t.pf - a.t.pa)).map((x, k) => {
            const sd = seeds.indexOf(x.i);
            const v = { W: x.t.w || 0, L: x.t.l || 0, T: x.t.t || 0, PF: x.t.pf || 0, PA: x.t.pa || 0, Diff: (x.t.pf || 0) - (x.t.pa || 0), Seed: sd >= 0 ? `#${sd + 1}` : "-" };
            const me = x.i === ui;
            return <div key={x.i} style={{ ...grid, marginTop: 4 }}>
              <div style={{ ...cell, background: "#ffb300", fontFamily: SANS, fontWeight: 800, fontSize: narrow ? 19 : 22, color: INK }}>{k + 1}</div>
              <div title={TEAMS[x.i].name} style={{ ...cell, background: TEAMS[x.i].clr || "#222", padding: "4px 0" }}><PixelLogo ab={TEAMS[x.i].ab} size={narrow ? 32 : 40} style={{ filter: "drop-shadow(2px 0 0 #fff) drop-shadow(-2px 0 0 #fff) drop-shadow(0 2px 0 #fff) drop-shadow(0 -2px 0 #fff)" }} /></div>
              <div style={{ display: "grid", gridTemplateColumns: `repeat(${cols.length},1fr)`, background: me ? "#fff6c2" : "#fbfbf8", boxShadow: me ? "inset 0 0 0 3px #ffb300" : "none" }}>
                {cols.map((c) => <div key={c} style={{ ...cell, fontFamily: SANS, fontWeight: c === "Seed" ? 800 : 600, fontSize: narrow ? 16 : 19, color: c === "Seed" && sd >= 0 ? "#1d4ed8" : INK, fontVariantNumeric: "tabular-nums" }}>{c === "Diff" && v[c] > 0 ? `+${v[c]}` : v[c]}</div>)}
              </div>
            </div>; })}
        </div>)}
      </div>
      <div style={{ ...SERIF, fontSize: 14, color: "#555", marginTop: 12 }}>Seed: where a club would be in the playoffs if the season ended today (seven from each conference; the top seed gets a bye).</div>
    </>);
  };

  // ---- a game in a list: away at home, the winner in bold, yours on yellow ----
  const scoreRow = (g, key, onClick) => {
    const done = g.hs != null && g.as != null && (g.played || g.w != null), aw = done && g.as > g.hs, hw = done && g.hs > g.as, mine = g.h === ui || g.a === ui;
    const side = (ti, won, right) => <span style={{ flex: 1, minWidth: 0, display: "flex", alignItems: "center", gap: narrow ? 6 : 10, flexDirection: right ? "row-reverse" : "row", textAlign: right ? "right" : "left" }}>
      <Logo ab={TEAMS[ti]?.ab} size={narrow ? 26 : 30} />
      <span style={{ ...CLUB, fontSize: narrow ? 14 : 15, color: ti === ui ? INK : LINK, fontWeight: won ? 800 : 600, lineHeight: 1.15 }}>{narrow ? TEAMS[ti]?.ab : TEAMS[ti]?.name}</span></span>;
    return (<Row key={key} onClick={onClick} style={{ gap: narrow ? 6 : 10, background: mine ? "#fff9c4" : undefined }}>
      {side(g.a, aw)}
      <span style={{ ...NUM, fontSize: narrow ? 17 : 19, width: 34, textAlign: "right", color: done && !aw ? "#888" : INK }}>{done ? g.as : ""}</span>
      <span style={{ ...PH, fontSize: 13, color: "#999", width: 22, textAlign: "center" }}>{done ? "-" : "at"}</span>
      <span style={{ ...NUM, fontSize: narrow ? 17 : 19, width: 34, color: done && !hw ? "#888" : INK }}>{done ? g.hs : ""}</span>
      {side(g.h, hw, true)}
    </Row>);
  };

  // ---- Playoffs: where you'd be if the season ended today, the seeds, and the playoff tree (the real
  // one once the playoffs start), the Super Bowl in 8-bit at its heart ----
  const playoffsTab = () => {
    const live = !!pb && sp !== "regular" && sp !== "preseason"; // the real bracket (and last season's, through the off-season)
    if (!live && !playedAny) return <div style={{ ...SERIF, fontSize: 17 }}>The playoff picture fills in once the season's first games are played: who'd be in if the season ended today, and the bracket they'd make.</div>;
    const B = live ? pb : makeBracket(seedsOf("AFC"), seedsOf("NFC"));
    const confOf = (id) => (B.seeds.AFC.includes(id) ? "AFC" : B.seeds.NFC.includes(id) ? "NFC" : TEAMS[id]?.c || teams[id]?.c);
    const seedNo = (id) => { const c = confOf(id), k = B.seeds[c]?.indexOf(id) ?? -1; return k >= 0 ? k + 1 : null; };
    // a round's games: played ones with their scores, the next round's matchups, later rounds empty
    const games = (rd, c) => {
      const done = (B.res || []).filter((r) => r.rd === rd && (!c || confOf(r.h) === c));
      if (done.length || B.rd !== rd || B.ch != null) return done;
      return (B.m || []).filter(([h]) => !c || confOf(h) === c).map(([h, a]) => ({ h, a }));
    };
    const nm = (id) => TEAMS[id]?.name, mineIn = [...B.seeds.AFC, ...B.seeds.NFC].includes(ui);
    // ---- the line at the top: where you stand ----
    const status = (() => {
      const me = T.name, c = ut.c;
      if (!live) {
        const k = B.seeds[c].indexOf(ui);
        if (k === 0) return { in: true, big: `#1 seed in the ${c}`, txt: `If the season ended today, the ${me} would be the ${c}'s top seed: the only bye, and home field all the way to the Super Bowl.` };
        if (k > 0) { const m = B.m.find(([h, a]) => h === ui || a === ui), opp = m && (m[0] === ui ? m[1] : m[0]), home = m && m[0] === ui;
          return { in: true, big: `#${k + 1} seed in the ${c}`, txt: `If the season ended today, the ${me} would be the ${c}'s #${k + 1} seed (${k < 4 ? "a division champion" : "a wild card"}): a Wild Card game ${home ? "at home against" : "at"} the #${seedNo(opp)} ${nm(opp)}.` }; }
        const s7 = teams[B.seeds[c][6]], gb = s7 ? ((s7.w || 0) - (ut.w || 0) + (ut.l || 0) - (s7.l || 0)) / 2 : 0;
        return { in: false, big: gb > 0 ? `${gb} game${gb === 1 ? "" : "s"} out` : "On the bubble", txt: gb > 0 ? `If the season ended today, the ${me} would miss the playoffs: ${gb} game${gb === 1 ? "" : "s"} behind the ${nm(B.seeds[c][6])}, the ${c}'s #7 seed, for the last spot.` : `The ${me} are level with the ${nm(B.seeds[c][6])} for the ${c}'s last playoff spot, but lose the tiebreak right now.` };
      }
      if (B.ch === ui) return { in: true, gold: true, big: "Super Bowl champions", txt: `The ${me} won ${yr ? sbName(sbNumber(yr)) : "the Super Bowl"}!` };
      if (!mineIn) return { in: false, big: "Missed the playoffs", txt: B.ch != null ? `The ${me} missed the playoffs. The ${nm(B.ch)} won the Super Bowl.` : `The ${me} missed the playoffs this year. Here's how the bracket is playing out.` };
      const out = (B.res || []).find((r) => (r.h === ui || r.a === ui) && r.w !== ui);
      if (out) { const opp = out.h === ui ? out.a : out.h, us = out.h === ui ? out.hs : out.as, them = out.h === ui ? out.as : out.hs;
        return { in: false, big: `Out in the ${ROUND_NAMES[out.rd]}`, txt: `The ${me}' season ended in the ${ROUND_NAMES[out.rd]}: ${them}-${us} ${out.h === ui ? "against" : "at"} the ${nm(opp)}.${B.ch != null ? ` The ${nm(B.ch)} won the Super Bowl.` : ""}` }; }
      const m = (B.m || []).find(([h, a]) => h === ui || a === ui);
      if (m) { const opp = m[0] === ui ? m[1] : m[0]; return { in: true, big: `${ROUND_NAMES[B.rd]} next`, txt: `${ROUND_NAMES[B.rd]}: the ${me} ${B.rd === 4 ? "play" : m[0] === ui ? "host" : "visit"} the ${nm(opp)}.` }; }
      return { in: true, big: "On the bye", txt: `The ${me} have the bye: they wait at home for the lowest seed left after the Wild Card round.` };
    })();
    const banner = <div style={{ display: "flex", alignItems: "center", gap: narrow ? 10 : 16, padding: narrow ? "10px 10px" : "12px 18px", marginBottom: 16, background: status.gold ? "#fff6c2" : status.in ? "#e7f6ea" : "#f3f4f6", boxShadow: `inset 0 0 0 3px ${status.gold ? "#ffb300" : status.in ? "#22a447" : "#9ca3af"}` }}>
      <Logo ab={T.ab} size={narrow ? 42 : 54} />
      <div style={{ minWidth: 0 }}>
        <div style={{ ...PH, fontSize: narrow ? 12 : 13, color: "#555", textTransform: "uppercase", letterSpacing: 0.6 }}>{live ? (B.ch != null && sp !== "playoffs" ? "Last season's playoffs" : "The playoffs") : `If the season ended today${wk ? ` (after week ${wk})` : ""}`}</div>
        <div style={{ ...CLUB, color: INK, fontSize: narrow ? 19 : 23, lineHeight: 1.15 }}>{status.big}</div>
        <div style={{ ...SERIF, fontSize: narrow ? 14 : 15, marginTop: 2 }}>{status.txt}</div>
      </div>
    </div>;

    // ---- a game in the tree ----
    const card = (g, { sb = false, key } = {}) => {
      const wrap = { background: "#fff", border: `${sb ? 3 : 2}px solid ${sb ? "#ffb300" : "#111"}`, boxShadow: sb ? "4px 4px 0 #8a5a00" : "3px 3px 0 #0a1f6b" };
      if (!g) return <div key={key} style={{ ...wrap, border: "2px dashed #9ca3af", boxShadow: "none", background: "#f6f6f1", ...PH, fontSize: 13, color: "#888", textAlign: "center", padding: narrow ? "16px 4px" : "17px 4px" }}>TBD</div>;
      const played = g.hs != null && g.as != null, open = played && (g.boxH || g.boxA);
      const row = (id, pts) => { const won = played && g.w === id, lost = played && g.w !== id, me = id === ui;
        return <div style={{ display: "flex", alignItems: "center", gap: narrow ? 4 : 5, padding: narrow ? "2px 5px" : "3px 6px", background: me ? "#fff9c4" : undefined, opacity: lost ? 0.55 : 1 }}>
          <span style={{ ...NUM, fontSize: 11, color: "#888", width: 9, textAlign: "right", flexShrink: 0 }}>{seedNo(id) || ""}</span>
          <Logo ab={TEAMS[id]?.ab} size={narrow ? 24 : 26} />
          <span style={{ ...CLUB, flex: 1, minWidth: 0, fontSize: narrow ? 13.5 : 14.5, color: me ? INK : LINK, fontWeight: won ? 800 : 700, whiteSpace: "nowrap" }}>{TEAMS[id]?.ab}</span>
          {played && <span style={{ ...NUM, fontSize: narrow ? 15 : 16, color: won ? INK : "#888", minWidth: 20, textAlign: "right", flexShrink: 0, marginLeft: 3 }}>{pts}</span>}
        </div>; };
      return <div key={key} className={open ? "ez-click" : undefined} onClick={open ? () => setGameBox({ ...g, wk: ROUND_NAMES[g.rd || 4] }) : undefined} title={open ? "Box score" : undefined} style={wrap}>
        {row(g.a, g.as)}<div style={{ height: 2, background: "#e4e4dc" }} />{row(g.h, g.hs)}
      </div>;
    };
    const bye = (c) => { const id = B.seeds[c][0], me = id === ui; return <div style={{ display: "flex", alignItems: "center", gap: narrow ? 4 : 6, padding: narrow ? "3px 5px" : "4px 7px", background: me ? "#fff9c4" : "#f6f6f1", border: "2px solid #111", boxShadow: "3px 3px 0 #0a1f6b" }}>
      {!narrow && <span style={{ ...NUM, fontSize: 11, color: "#888", width: 11, textAlign: "right" }}>1</span>}<Logo ab={TEAMS[id]?.ab} size={narrow ? 24 : 28} />
      <span style={{ ...CLUB, flex: 1, minWidth: 0, fontSize: narrow ? 13.5 : 15, color: me ? INK : LINK, whiteSpace: "nowrap" }}>{TEAMS[id]?.ab}</span>
      <span style={{ ...PH, fontSize: 10, color: "#7a5600", background: "#ffe08a", padding: "1px 3px", flexShrink: 0 }}>BYE</span></div>; };
    // ---- the tree: a column per round, joined by lines; AFC feeds right, NFC feeds left ----
    const GAP = narrow ? 8 : 16, LINE = "#111", SLOT = narrow ? 68 : 104;
    const colHead = (txt) => <div style={{ ...PH, fontSize: narrow ? 11.5 : 13, color: "#555", textAlign: "center", textTransform: "uppercase", letterSpacing: 0.5, height: 22, whiteSpace: "nowrap" }}>{txt}</div>;
    const column = (title, slots, feeds, { into = false, out = true } = {}) => {
      const toward = feeds === "right" ? "right" : "left", from = feeds === "right" ? "left" : "right";
      return <div style={{ minWidth: 0, display: "flex", flexDirection: "column" }}>
        {colHead(title)}
        <div style={{ position: "relative", flex: 1, display: "flex", flexDirection: "column" }}>
          {out && slots.length > 1 && <div aria-hidden style={{ position: "absolute", [toward]: -GAP / 2 - 1.5, top: `${50 / slots.length}%`, bottom: `${50 / slots.length}%`, width: 3, background: LINE }} />}
          {slots.map((x, i) => <div key={i} style={{ flex: 1, minHeight: SLOT, position: "relative", display: "flex", alignItems: "center" }}>
            {out && <div aria-hidden style={{ position: "absolute", top: "50%", marginTop: -1.5, [toward]: -GAP / 2, width: GAP / 2, height: 3, background: LINE }} />}
            {into && <div aria-hidden style={{ position: "absolute", top: "50%", marginTop: -1.5, [from]: -GAP / 2, width: GAP / 2, height: 3, background: LINE }} />}
            <div style={{ position: "relative", width: "100%" }}>{x}</div>
          </div>)}
        </div>
      </div>;
    };
    // a phone: the whole tree at once, a logo for each club (no switching conferences): the winner as
    // bright as ever, the loser faded, your club on yellow; a played game still opens its box score
    const mini = (g, { sb = false } = {}) => {
      const wrap = { background: "#fff", border: `${sb ? 3 : 2}px solid ${sb ? "#ffb300" : "#111"}`, boxShadow: sb ? "3px 3px 0 #8a5a00" : "2px 2px 0 #0a1f6b" };
      if (!g) return <div style={{ ...wrap, border: "2px dashed #9ca3af", boxShadow: "none", background: "#f6f6f1", height: 56 }} />;
      const played = g.hs != null && g.as != null, open = played && (g.boxH || g.boxA);
      const row = (id) => <div style={{ display: "flex", justifyContent: "center", padding: "2px 0", background: id === ui ? "#fff9c4" : undefined, opacity: played && g.w !== id ? 0.3 : 1 }}><Logo ab={TEAMS[id]?.ab} size={22} /></div>;
      return <div className={open ? "ez-click" : undefined} onClick={open ? () => setGameBox({ ...g, wk: ROUND_NAMES[g.rd || 4] }) : undefined} aria-label={`${TEAMS[g.a]?.name}${played ? ` ${g.as}` : ""} at ${TEAMS[g.h]?.name}${played ? ` ${g.hs}` : ""}`} style={wrap}>
        {row(g.a)}<div style={{ height: 2, background: "#e4e4dc" }} />{row(g.h)}
      </div>;
    };
    const miniBye = (c) => { const id = B.seeds[c][0]; return <div style={{ background: id === ui ? "#fff9c4" : "#f6f6f1", border: "2px solid #111", boxShadow: "2px 2px 0 #0a1f6b", display: "flex", flexDirection: "column", alignItems: "center", padding: "2px 0 1px" }}>
      <Logo ab={TEAMS[id]?.ab} size={22} /><span style={{ ...PH, fontSize: 9, color: "#7a5600", lineHeight: 1.2 }}>BYE</span></div>; };
    const confRounds = (c, feeds) => {
      const wc = games(1, c), dv = games(2, c), cf = games(3, c), cd = narrow ? mini : card;
      const cols = [
        column(narrow ? "WC" : "Wild card", [narrow ? miniBye(c) : bye(c), cd(wc[0]), cd(wc[1]), cd(wc[2])], feeds),
        column(narrow ? "Div" : "Divisional", [cd(dv[0]), cd(dv[1])], feeds, { into: true }),
        column(narrow ? "Conf" : "Conference", [cd(cf[0])], feeds, { into: true }),
      ];
      return feeds === "right" ? cols : cols.reverse();
    };
    const sbGame = games(4)[0];
    const confTitle = (c) => <div style={{ ...CLUB, color: INK, fontSize: narrow ? 16 : 20, textAlign: "center", borderBottom: "3px solid #111", paddingBottom: 4, marginBottom: 8 }}>{c}</div>;
    // AFC left to right, the Super Bowl in the middle under the Lombardi, NFC right to left (a phone too)
    const cols7 = narrow ? "repeat(3,minmax(0,1fr)) minmax(0,1.35fr) repeat(3,minmax(0,1fr))" : "repeat(3,minmax(0,1fr)) minmax(184px,1.15fr) repeat(3,minmax(0,1fr))";
    const tree = (<div>
      <div style={{ display: "grid", gridTemplateColumns: cols7, columnGap: GAP }}>
        <div style={{ gridColumn: "1 / 4" }}>{confTitle("AFC")}</div><div /><div style={{ gridColumn: "5 / 8" }}>{confTitle("NFC")}</div>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: cols7, columnGap: GAP, alignItems: "stretch" }}>
        {confRounds("AFC", "right")}
        {/* the Super Bowl: the 8-bit Lombardi over the game, the game level with the conference finals */}
        <div style={{ minWidth: 0, display: "flex", flexDirection: "column" }}>
          {colHead("")}
          <div style={{ position: "relative", flex: 1, display: "flex", alignItems: "center" }}>
            <div aria-hidden style={{ position: "absolute", top: "50%", marginTop: -1.5, left: -GAP / 2, width: GAP / 2, height: 3, background: LINE }} />
            <div aria-hidden style={{ position: "absolute", top: "50%", marginTop: -1.5, right: -GAP / 2, width: GAP / 2, height: 3, background: LINE }} />
            <div style={{ position: "relative", width: "100%" }}>
              <div style={{ position: "absolute", bottom: "100%", left: -20, right: -20, display: "flex", justifyContent: "center", paddingBottom: narrow ? 6 : 10 }}><PixelSB yr={yr} scale={narrow ? 1.9 : 3} /></div>
              {narrow ? mini(sbGame, { sb: true }) : card(sbGame, { sb: true })}
            </div>
          </div>
        </div>
        {confRounds("NFC", "left")}
      </div>
    </div>);

    // ---- the seeds, and who's chasing the last spot ----
    const seedLine = (i, label, tag, extra) => <Row key={i} style={{ gap: narrow ? 8 : 10, padding: "5px 4px", background: i === ui ? "#fff9c4" : undefined }}>
      <span style={{ ...NUM, fontSize: 14, width: 32, textAlign: "center", background: label ? (label === "#1" ? "#ffb300" : "#ffd166") : "#e8ecf5", padding: "3px 0", flexShrink: 0 }}>{label || "-"}</span>
      <Logo ab={TEAMS[i]?.ab} size={narrow ? 26 : 28} />
      <span style={{ flex: 1, minWidth: 0 }}><Name size={15} me={i === ui}>{narrow ? TEAMS[i]?.name : `${TEAMS[i]?.city} ${TEAMS[i]?.name}`}</Name></span>
      {tag && <span style={{ ...PH, fontSize: 11, padding: "2px 5px", flexShrink: 0, background: tag === "BYE" ? "#ffe08a" : tag === "DIV" ? "#d6e4ff" : "#ece3ff", color: tag === "BYE" ? "#7a5600" : tag === "DIV" ? "#1a3fc4" : "#5b21b6" }}>{tag}</span>}
      {extra && <span style={{ ...SERIF, fontSize: 13, color: "#555", flexShrink: 0 }}>{extra}</span>}
      <span style={{ ...NUM, fontSize: 15, minWidth: 46, textAlign: "right", flexShrink: 0, whiteSpace: "nowrap" }}>{rec(teams[i])}</span>
    </Row>;
    const seedsBlock = (c) => {
      const sd = B.seeds[c], s7 = teams[sd[6]], gb = (t) => ((s7.w || 0) - (t.w || 0) + (t.l || 0) - (s7.l || 0)) / 2;
      const hunt = live ? [] : teams.map((t, i) => ({ t, i })).filter((x) => x.t.c === c && !sd.includes(x.i)).sort((a, b) => pct(b.t) - pct(a.t)).slice(0, 4);
      return <div style={{ minWidth: 0 }}>
        <Sec>{c} seeds</Sec>
        {sd.map((i, k) => seedLine(i, `#${k + 1}`, k === 0 ? "BYE" : k < 4 ? "DIV" : "WC"))}
        {hunt.length > 0 && <><Sec mt={12}>In the hunt</Sec>{hunt.map((x) => seedLine(x.i, null, null, gb(x.t) > 0 ? `${gb(x.t)} back` : "tied"))}</>}
      </div>;
    };
    return (<>
      {banner}
      <div style={{ ...SERIF, fontSize: 14, color: "#555", marginBottom: 10 }}>{live ? "Tap a played game for its box score." : "The bracket these seeds would make. Seeds 1-4 win their divisions, 5-7 are wild cards; only the #1 seed gets a bye, and the bracket is reseeded after the Wild Card round."}</div>
      {tree}
      <div style={{ display: "grid", gridTemplateColumns: narrow ? "minmax(0,1fr)" : "minmax(0,1fr) minmax(0,1fr)", gap: narrow ? 16 : 30, marginTop: 24, alignItems: "start" }}>
        {seedsBlock("AFC")}{seedsBlock("NFC")}
      </div>
    </>);
  };

  // ---- League > Scores: every game, a week at a time ----
  const scoresView = () => {
    const weeks = [...new Set((sched || []).filter((g) => g.played && !/^P/.test(String(g.wk))).map((g) => +g.wk))].sort((a, b) => a - b);
    if (!weeks.length) return <div style={{ ...SERIF, fontSize: 17 }}>Scores show up here once the season's first games are played.</div>;
    const cur = weeks.includes(sub.scoreWk) ? sub.scoreWk : weeks[weeks.length - 1], at = weeks.indexOf(cur);
    const games = (sched || []).filter((g) => +g.wk === cur && g.played);
    const nav = (lbl, to) => <button className="ez-btn" disabled={to == null} onClick={() => setS("scoreWk", to)} style={{ fontSize: 14, padding: "6px 14px", background: "#e8ecf5", color: INK, boxShadow: "0 3px 0 #c5ccdc", opacity: to == null ? 0.4 : 1 }}>{lbl}</button>;
    return (<>
      <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 12 }}>{nav("◀ Earlier", at > 0 ? weeks[at - 1] : null)}<span style={{ ...PH, fontSize: 18, flex: 1, textAlign: "center" }}>Week {cur}</span>{nav("Later ▶", at < weeks.length - 1 ? weeks[at + 1] : null)}</div>
      <div style={{ display: "grid", gridTemplateColumns: narrow ? "minmax(0,1fr)" : "minmax(0,1fr) minmax(0,1fr)", columnGap: 30 }}>
        {games.map((g, i) => scoreRow(g, i, g.boxH || g.boxA ? () => setGameBox(g) : undefined))}
      </div>
      <div style={{ ...SERIF, fontSize: 14, color: "#555", marginTop: 10 }}>Tap a game for its box score.</div>
    </>);
  };

  // ---- League > History: every champion and MVP ----
  const leagueHistoryView = () => {
    const list = [...(champs || [])].sort((a, b) => b.yr - a.yr);
    if (!list.length) return <div style={{ ...SERIF, fontSize: 17 }}>The first champion of your league is crowned at this season's Super Bowl.</div>;
    return (<>
      <div style={{ display: "flex", ...PH, fontSize: 12, color: "#666", padding: "0 6px 4px", gap: 12 }}><span style={{ width: 44 }}>Year</span><span style={{ flex: 1 }}>Champion</span>{!narrow && <span style={{ flex: 1 }}>MVP</span>}</div>
      {list.map((c) => { const mvp = (awards || []).find((a) => a.yr === c.yr)?.mvp; return (
        <Row key={c.yr} style={{ gap: 12, background: c.ti === ui ? "#fff9c4" : undefined, alignItems: "flex-start" }}>
          <span style={{ ...NUM, fontSize: 16, width: 44 }}>{c.yr}</span>
          <span style={{ flex: 1, minWidth: 0, display: "flex", gap: 10, alignItems: "center" }}><Logo ab={TEAMS[c.ti]?.ab} size={30} /><span style={{ minWidth: 0 }}><Name size={15} me={c.ti === ui}>{c.t}</Name>{c.score && <span style={{ ...SERIF, fontSize: 13, color: "#666" }}>beat the {TEAMS[c.opp]?.name || "opponent"} {c.score}</span>}{narrow && mvp && <span style={{ ...SERIF, fontSize: 13, color: "#666", display: "block" }}>MVP: {mvp.name}, {mvp.team}</span>}</span></span>
          {!narrow && <span style={{ flex: 1, minWidth: 0 }}>{mvp ? <><Name size={15} me={mvp.ti === ui}>{mvp.name}</Name><span style={{ ...SERIF, fontSize: 13, color: "#666" }}>{mvp.pos}, {mvp.team}</span></> : <span style={{ ...SERIF, color: "#999" }}>-</span>}</span>}
        </Row>); })}
    </>);
  };
  // ---- League > Power rankings: the whole league, best to worst, with the week's movement ----
  const powerView = () => {
    const list = (powerRankings || []).length ? powerRankings : [...teams.map((t, i) => ({ ab: TEAMS[i]?.ab, rank: 0, trend: "", i }))].sort((a, b) => pct(teams[b.i]) - pct(teams[a.i])).map((x, k) => ({ ...x, rank: k + 1 }));
    const byAb = new Map(TEAMS.map((t, i) => [t.ab, i]));
    return (<>
      <div style={{ ...SERIF, fontSize: 15, color: "#444", marginBottom: 8 }}>Updated every week: record first, then how good each roster is.</div>
      <div style={{ display: "grid", gridTemplateColumns: narrow ? "minmax(0,1fr)" : "minmax(0,1fr) minmax(0,1fr)", columnGap: 30 }}>
        {list.map((x) => { const i = byAb.get(x.ab), up = x.trend === "▲", down = x.trend === "▽"; return <Row key={x.ab} style={{ gap: 10, padding: "5px 4px", background: i === ui ? "#fff9c4" : undefined }}>
          <span style={{ ...NUM, fontSize: 16, width: 28, textAlign: "right" }}>{x.rank}</span>
          <span style={{ width: 16, display: "inline-flex", justifyContent: "center" }}>{up ? <Arrow up size={12} /> : down ? <Arrow size={12} /> : <span style={{ color: "#bbb" }}>-</span>}</span>
          <Logo ab={x.ab} size={28} /><span style={{ flex: 1, minWidth: 0 }}><Name size={15} me={i === ui}>{TEAMS[i]?.city} {TEAMS[i]?.name}</Name></span>
          <span style={{ ...NUM, fontSize: 15 }}>{i != null ? rec(teams[i]) : ""}</span></Row>; })}
      </div>
    </>);
  };
  // ---- League > News: the league's wire (it used to sit at the foot of Home) ----
  const newsView = () => { const list = (log || []).filter((l) => career || !/INJUR|injur|placed on IR/.test(String(l))).slice(0, 40); return list.length
    ? <div>{list.map((l, i) => <div key={i} style={{ ...SERIF, fontSize: 15, lineHeight: 1.4, padding: "6px 2px", borderBottom: "2px solid #e4e4dc" }}>{String(l)}</div>)}</div>
    : <div style={{ ...SERIF, fontSize: 16, padding: "6px 2px" }}>No news yet. It comes in as the season goes.</div>; };
  const leagueView = () => (<>
    <Seg items={[["news", "News"], ["leaders", "Leaders"], ["standings", "Standings"], ["power", "Power rankings", "Power"], ["scores", "Scores"], ["history", "History", "Past"]]} on={sub.league} set={(v) => setS("league", v)} />
    {{ news: newsView, leaders: leadersView, standings: standingsView, power: powerView, scores: scoresView, history: leagueHistoryView }[sub.league]()}
  </>);

  // ---- Team > Stats: your players, and where your club ranks ----
  const ranks = useMemo(() => {
    const rows = teams.map((t, i) => { const gp = Math.max(1, (t.w || 0) + (t.l || 0) + (t.t || 0)), sum = (k) => (t.roster || []).reduce((a, p) => a + (p.ss?.[k] || 0), 0);
      return { i, pts: (t.pf || 0) / gp, ptsA: (t.pa || 0) / gp, pass: sum("passYds") / gp, rush: sum("rushYds") / gp, sacks: sum("sacks"), take: sum("ints") }; });
    const rankOf = (k, low) => { const sorted = [...rows].sort((a, b) => (low ? a[k] - b[k] : b[k] - a[k])); return sorted.findIndex((r) => r.i === ui) + 1; };
    const me = rows[ui] || {};
    return [["Points a game", me.pts?.toFixed(1), rankOf("pts")], ["Points allowed a game", me.ptsA?.toFixed(1), rankOf("ptsA", true)], ["Passing yards a game", Math.round(me.pass || 0), rankOf("pass")], ["Rushing yards a game", Math.round(me.rush || 0), rankOf("rush")], ["Sacks", me.sacks || 0, rankOf("sacks")], ["Interceptions", me.take || 0, rankOf("take")]];
  }, [teams, ui]);
  const teamStatsView = () => {
    const [, key, cols] = LEAD[sub.lead];
    const list = roster.filter((p) => key(p.ss || {}) > 0).sort((a, b) => key(b.ss || {}) - key(a.ss || {})).slice(0, 15);
    return (<>
      {(ut.w || 0) + (ut.l || 0) + (ut.t || 0) > 0 && <div style={{ display: "grid", gridTemplateColumns: narrow ? "repeat(3, minmax(0,1fr))" : "repeat(6, 1fr)", gap: narrow ? 6 : 8, marginBottom: 14 }}>
        {ranks.map(([l, v, r], i) => <div key={l} title={`${l}: ${ordinal(r)} of 32`} style={{ background: "#fff", boxShadow: "inset 0 0 0 2px #1a1a1a", padding: narrow ? "5px 7px" : "7px 10px", minWidth: 0 }}><div style={{ ...PH, fontSize: 11, color: "#555", textTransform: "uppercase", letterSpacing: 0.4, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{(narrow ? ["Points", "Allowed", "Pass yds", "Rush yds", "Sacks", "Picks"] : ["Points / game", "Allowed / game", "Pass yds / game", "Rush yds / game", "Sacks", "Interceptions"])[i]}</div><div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", gap: 4 }}><span style={{ ...NUM, fontSize: narrow ? 18 : 22 }}>{v}</span><span style={{ ...NUM, fontSize: 12, color: r <= 8 ? "#146b2c" : r >= 25 ? "#b42318" : "#777" }}>{ordinal(r)}</span></div></div>)}
      </div>}
      <Seg items={Object.entries(LEAD).map(([k, v]) => [k, v[0], LEAD_SHORT[k]])} on={sub.lead} set={(v) => setS("lead", v)} />
      <Head cols={cols} lead={narrow ? 70 : 84} />
      {list.length ? list.map((p, k) => leaderRow({ p, ti: ui }, k, cols)) : <div style={{ ...SERIF, fontSize: 16, padding: 6 }}>No stats yet this season.</div>}
    </>);
  };

  // ---- Team > Contracts: what you pay, what's left, who's up ----
  const contractsView = () => {
    const payroll = roster.reduce((a, p) => a + (+p.salary || 0), 0), ending = roster.filter((p) => (p.contract || 0) <= 1).sort((a, b) => b.ovr - a.ovr), big = [...roster].sort((a, b) => (+b.salary || 0) - (+a.salary || 0)).slice(0, 10);
    const tile = (l, v) => <div style={{ background: "#fff", boxShadow: "inset 0 0 0 2px #1a1a1a", padding: narrow ? "5px 8px" : "7px 12px" }}><div style={{ ...PH, fontSize: 11, color: "#555", textTransform: "uppercase", letterSpacing: 0.5, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{l}</div><div style={{ ...NUM, fontSize: narrow ? 19 : 22 }}>{v}</div></div>;
    const money = (p) => <span style={{ ...SERIF, fontSize: 14, textAlign: "right", flexShrink: 0 }}>{p.contract || 0} yr · ${(+p.salary || 0).toFixed(1)}M</span>;
    return (<>
      <div style={{ display: "grid", gridTemplateColumns: narrow ? "1fr 1fr 1fr" : "repeat(3, minmax(0, 220px))", gap: 8, marginBottom: 16 }}>{tile("Payroll", `$${payroll.toFixed(1)}M`)}{tile("Cap space", `$${room.toFixed(1)}M`)}{tile("Players", roster.length)}</div>
      <div style={{ display: "grid", gridTemplateColumns: narrow ? "minmax(0,1fr)" : "minmax(0,1fr) minmax(0,1fr)", gap: narrow ? 16 : 30, alignItems: "start" }}>
        <div><Sec>Biggest contracts</Sec>{big.map((p) => playerRow(p, money(p)))}</div>
        <div><Sec>Contracts ending this year</Sec>
          <Hint>Extend now at his asking price (it starts next season), or decide in re-sign week.</Hint>
          {ending.length ? ending.map((p) => { const d = dealOf(p), ok = canExt?.(p), afford = ok && d.sal <= (extRoomFor?.(p) ?? 0); return <Row key={p.id} onClick={() => openCard(p)} style={{ gap: narrow ? 8 : 12 }}>
            <span style={{ ...PH, fontSize: 13, width: 30, color: "#555", flexShrink: 0 }}>{p.pos}</span>
            <Face p={p} size={narrow ? 34 : 36} />
            <span style={{ flex: 1, minWidth: 0 }}><Name size={narrow ? 15 : 16}>{p.name}</Name><span style={{ ...SERIF, fontSize: 13, color: "#666" }}>{p.ext ? `Extended: ${p.ext.yrs} yr, $${p.ext.apy ?? p.ext.sal}M` : `${p.ovr} · age ${p.age} · asks ${d.yrs} yr, $${d.sal}M`}</span></span>
            {!p.ext && ok && <button className="ez-btn" disabled={!afford} title={afford ? "" : "Not enough cap room next season"} onClick={(e) => { e.stopPropagation(); onExtend?.(p, d.sal, d.yrs); }} style={{ flexShrink: 0, fontSize: 13, padding: "6px 10px", background: afford ? "#22a447" : "#b9c2b9", color: "#fff", boxShadow: "0 3px 0 #146b2c" }}>Extend</button>}
          </Row>; }) : <div style={{ ...SERIF, fontSize: 16, padding: 6 }}>Nobody's contract is up this year.</div>}</div>
      </div>
    </>);
  };

  // ---- Team > History: your seasons and your trophies ----
  const franchiseView = () => {
    const full = `${T.city} ${T.name}`, titles = (champs || []).filter((c) => c.ti === ui);
    const mine = (awards || []).flatMap((a) => AWARD.filter(([k]) => a[k]?.ti === ui).map(([k, l]) => ({ yr: a.yr, l, w: a[k] }))).sort((a, b) => b.yr - a.yr);
    const seasons = [...(seasonHistory || [])].sort((a, b) => b.yr - a.yr);
    const tile = (l, v) => <div style={{ background: "#fff", boxShadow: "inset 0 0 0 2px #1a1a1a", padding: narrow ? "5px 8px" : "7px 12px" }}><div style={{ ...PH, fontSize: 11, color: "#555", textTransform: "uppercase", letterSpacing: 0.5, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{l}</div><div style={{ ...NUM, fontSize: narrow ? 19 : 22 }}>{v}</div></div>;
    const wins = seasons.reduce((a, h) => a + (h.w || 0), 0) + (ut.w || 0), losses = seasons.reduce((a, h) => a + (h.l || 0), 0) + (ut.l || 0);
    return (<>
      <div style={{ display: "grid", gridTemplateColumns: narrow ? "1fr 1fr 1fr" : "repeat(3, minmax(0, 220px))", gap: 8, marginBottom: 16 }}>{tile("Seasons", seasons.length + 1)}{tile("Record", `${wins}-${losses}`)}{tile("Super Bowls", titles.length)}</div>
      <div style={{ display: "grid", gridTemplateColumns: narrow ? "minmax(0,1fr)" : "minmax(0,1fr) minmax(0,1fr)", gap: narrow ? 16 : 30, alignItems: "start" }}>
        <div><Sec>Season by season</Sec>
          <Row style={{ gap: 12 }}><span style={{ ...NUM, fontSize: 16, width: 44 }}>{yr}</span><span style={{ ...NUM, fontSize: 16, width: 56 }}>{rec(ut)}</span><span style={{ ...SERIF, fontSize: 14, color: "#555", flex: 1 }}>{phaseLabel || "This season"}</span></Row>
          {seasons.map((h) => { const won = h.champion === full; return <Row key={h.yr} style={{ gap: 12, background: won ? "#fff6c2" : undefined }}><span style={{ ...NUM, fontSize: 16, width: 44 }}>{h.yr}</span><span style={{ ...NUM, fontSize: 16, width: 56 }}>{h.w}-{h.l}</span><span style={{ ...SERIF, fontSize: 14, flex: 1 }}>{won ? <b>Won the Super Bowl</b> : h.div ? "Division champions" : ""}</span></Row>; })}
        </div>
        <div><Sec>Your award winners</Sec>
          {mine.length ? mine.map((m, i) => <div key={i} style={{ ...SERIF, fontSize: 15, padding: "6px 4px", borderBottom: "2px solid #e4e4dc" }}><b>{m.yr}</b> {m.l}: {m.w.name}</div>) : <div style={{ ...SERIF, fontSize: 16, padding: 6 }}>None yet. Awards are handed out when each regular season ends.</div>}
          {titles.length > 0 && <><Sec mt={16}>Super Bowl wins</Sec>{titles.map((c) => <div key={c.yr} style={{ ...SERIF, fontSize: 15, padding: "6px 4px", borderBottom: "2px solid #e4e4dc" }}><b>{c.yr}</b>{c.score ? ` beat the ${TEAMS[c.opp]?.name || "opponent"} ${c.score}` : ""}</div>)}</>}
        </div>
      </div>
    </>);
  };
  // ---- Team > Development: the one player on each side who gets extra coaching every week ----
  const devView = () => {
    const sides = [["off", "Offense", DEV_OFF], ["def", "Defense", DEV_DEF]];
    const gain = (p) => `+${perSeason(p).toFixed(1)} a season`;
    return (<div style={{ display: "grid", gridTemplateColumns: narrow ? "minmax(0,1fr)" : "minmax(0,1.1fr) minmax(0,1fr)", gap: narrow ? 16 : 30, alignItems: "start" }}>
      <div>
        <Sec>Development focus</Sec><Hint>One player on each side gets extra coaching every week; young, high-potential players grow fastest. The staff pick unless you do.</Hint>
        {sides.map(([k, label]) => { const p = roster.find((x) => String(x.id) === String(devFocus?.[k])), on = devPick === k; return (
          <Row key={k} onClick={() => setDevPick(on ? null : k)} style={{ gap: 12, background: on ? "#fff6c2" : undefined }}>
            <span style={{ ...NUM, fontSize: 15, width: 70, color: "#1d4ed8" }}>{label}</span>
            {p ? <><Face p={p} size={38} /><span style={{ flex: 1, minWidth: 0 }}><Name size={16}>{p.name}</Name><span style={{ ...SERIF, fontSize: 13, color: "#666" }}>{p.pos}, age {p.age} · {p.ovr} now · {gain(p)}</span></span></> : <span style={{ ...SERIF, flex: 1, color: "#888" }}>Nobody</span>}
            <span style={{ ...PH, fontSize: 13, color: "#1d4ed8", width: 54, textAlign: "right" }}>{on ? "Close" : "Change"}</span>
          </Row>); })}
      </div>
      <div>{devPick ? (() => { const pos = sides.find((x) => x[0] === devPick)[2], list = roster.filter((p) => pos.includes(p.pos) && p.ovr < 99).sort((a, b) => perSeason(b) - perSeason(a)).slice(0, 15); return <>
        <Sec>Who grows the most</Sec>
        {list.map((p) => playerRow(p, <><span style={{ ...SERIF, fontSize: 13, width: narrow ? 64 : 90, textAlign: "right" }}>{gain(p)}</span><Stars v={p.pot} size={narrow ? 11 : 13} color="#1d4ed8" /></>, () => { onDevFocus?.(devPick, p.id); setDevPick(null); }))}</>; })()
        : <Hint>Tap Change to see who would gain the most with the extra coaching.</Hint>}</div>
    </div>);
  };
  // ---- Team > Staff: your coaches ----
  const staffView = () => {
    const c = ut.coach || {}, roles = [["hc", "Head coach"], ["oc", "Offensive coordinator"], ["dc", "Defensive coordinator"], ["st", "Special teams coordinator"]];
    return (<div>
      <Sec>Coaching staff</Sec><Hint>Better coaches: better play and faster growth. The front office hires them for you.</Hint>
      {roles.map(([k, label]) => { const x = c[k]; return x ? <Row key={k} style={{ gap: 12 }}>
        <span style={{ flex: 1, minWidth: 0 }}><span style={{ ...PH, fontSize: 13, color: "#555", display: "block" }}>{label}</span><Name size={17}>{x.name}</Name><span style={{ ...SERIF, fontSize: 13, color: "#666" }}>{[x.scheme, x.trait, x.age ? `age ${x.age}` : null].filter(Boolean).join(" · ")}</span></span>
        <span style={{ textAlign: "right" }}><Stars v={x.rating} size={narrow ? 13 : 16} /><span style={{ ...NUM, fontSize: 15, display: "block" }}>{x.rating}</span></span>
      </Row> : null; })}
    </div>);
  };
  // (Career Mode: the GM and the staff run development, contracts and the depth chart, so a career shows the
  // depth chart read-only and no Dev or Money tabs)
  const teamView = () => { const t0 = career && (sub.team === "dev" || sub.team === "money") ? "roster" : sub.team; return (<>
    <Seg items={[["roster", "Roster"], ["lineup", career ? "Depth chart" : "Lineup", career ? "Depth" : "Lineup"], ["stats", "Stats"], ...(career ? [] : [["dev", "Development", "Dev"], ["money", "Contracts", "Money"]]), ["staff", "Staff"], ["history", "History", "Past"]]} on={t0} set={(v) => { setS("team", v); setSlot(null); setDevPick(null); }} />
    {{ roster: rosterView, lineup: lineupView, stats: teamStatsView, dev: devView, money: contractsView, staff: staffView, history: franchiseView }[t0]()}
  </>); };

  // ---- Moves > Trade block: shop a player, answer the offers ----
  const tradeBlockView = () => {
    if (!shop) return null;
    if (!shop.open) return (<div style={{ ...SERIF, fontSize: 17, lineHeight: 1.5 }}>
      {trades ? "It's trade deadline day: the offers are on the Home page." : sp === "regular" ? `The trade deadline (week ${shop.deadlineWk}) has passed. Trades open again after the season, in re-sign week.` : sp === "playoffs" ? "No trades during the playoffs. They open again in re-sign week." : "Trades are closed right now. They open in re-sign week, free agency, the preseason and the regular season up to the trade deadline."}
    </div>);
    if (shop.cur) return (<div>
      <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap", marginBottom: 10 }}><Mark>Offers for {shop.cur.name}</Mark><button className="ez-btn" onClick={shop.clear} style={{ fontSize: 14, padding: "6px 12px", background: "#e8ecf5", color: INK, boxShadow: "0 3px 0 #c5ccdc" }}>Shop someone else</button></div>
      {shop.cur.list.length ? shop.cur.list.map((o) => offerCard(o, shop.yes, shop.no)) : <div style={{ ...SERIF, fontSize: 16, padding: "6px 2px" }}>No club made an offer for him. Try someone else.</div>}
    </div>);
    const ps = [...roster].sort((a, b) => b.ovr - a.ovr);
    return (<div>
      <div style={{ ...SERIF, fontSize: 16, lineHeight: 1.5, marginBottom: 10 }}><Mark>Trade block:</Mark> pick a player to shop. Up to three clubs that need him will make an offer (a player, draft picks or both), and you say yes or no.</div>
      {ps.map((p) => playerRow(p, <><span style={{ ...NUM, fontSize: 16, width: 30, textAlign: "right" }}>{p.ovr}</span>{!narrow && <span style={{ ...SERIF, fontSize: 14, width: 110, textAlign: "right" }}>${(+p.salary || 0).toFixed(1)}M</span>}<button className="ez-btn" onClick={(e) => { e.stopPropagation(); shop.shop(p); }} style={{ fontSize: 13, padding: "6px 12px", background: "#ffb300", color: "#1a1000", boxShadow: "0 3px 0 #8a5a00" }}>Shop</button></>))}
    </div>);
  };

  // ---- Moves > Free agents ----
  // In season: sign anyone at his asking price. In the off-season's free agency, the market: clubs make
  // offers over a few days and each player takes the one he likes best on his day. Make him an offer at
  // his asking price and see where you stand, or pay 20% over it and he signs on the spot. (Depth
  // players, under 70, sign the first fair deal, as ever.)
  const faDeal = (p) => { const yrs = Math.max(1, Math.min(maxYears(p), p.age <= 27 ? 3 : p.age <= 31 ? 2 : 1)); return { yrs, sal: yearlyAsk(p, yrs, "fa") }; };
  const mkt = sp === "freeagency" && faMarket ? faMarket : null;
  const promised = mkt ? committed(mkt, ui) : 0;
  const marketOf = (p) => {
    if (!mkt || p.ovr < MARKET_MIN) return null;
    const list = bidsFor(mkt, p.id), mine = list.find((b) => b.team === ui) || null;
    return { mine, others: list.filter((b) => b.team !== ui).length, st: mine ? standing(p, mkt, teams, ui) : null, day: Math.max(mkt.day, decideDay(p, yr)) };
  };
  const faBtn = (label, on, can, color, title) => <button className="ez-btn" disabled={!can} title={title} onClick={(e) => { e.stopPropagation(); on(); }} style={{ flexShrink: 0, fontSize: 13, padding: "6px 10px", background: can ? color[0] : "#b9c2b9", color: color[2] || "#fff", boxShadow: `0 3px 0 ${color[1]}`, whiteSpace: "nowrap" }}>{label}</button>;
  const GREEN = ["#22a447", "#146b2c"], GOLDB = ["#ffb300", "#8a5a00", "#1a1000"], GREY = ["#e8ecf5", "#c5ccdc", INK];
  const faView = () => {
    const f = sub.fa, list = (fa || []).filter((p) => f === "All" || grp(p.pos) === f).sort((a, b) => b.ovr - a.ovr).slice(0, 40), full = sp === "regular" && roster.length >= 53;
    const free = room - promised; // (money you've promised in open offers can't be spent twice)
    const note = mkt ? `Free agency, day ${mkt.day} of ${FA_DAYS}. Offer a player his asking price and he weighs it against the other clubs' on the day he decides; offer 20% more and he signs on the spot. Players under 70 sign the first fair deal.`
      : !faOpen ? (sp === "resign" ? "Free agency opens after re-sign week. Here's who's out there so far." : "Free agency is closed until the off-season.") : full ? "Your roster is full (53 players): signing someone releases your lowest-rated player at his position (shown on each row)." : "Sign anyone you like at his asking price, if you have the cap space. The staff fill the rest of the roster.";
    return (<div>
      <div style={{ display: "flex", alignItems: "baseline", gap: 12, flexWrap: "wrap", marginBottom: 8 }}><Mark>Free agents</Mark><span style={{ ...SERIF, fontSize: 15 }}>Cap space: <b style={NUM}>${room.toFixed(1)}M</b>{promised > 0 && <> (${promised.toFixed(1)}M of it in open offers)</>}</span></div>
      <div style={{ ...SERIF, fontSize: 15, color: "#444", marginBottom: 10 }}>{note}</div>
      <Chips items={["All", "QB", "RB", "WR", "TE", "OL", "DL", "LB", "CB", "S", "K", "P"].map((k) => [k, k])} on={f} set={(v) => setS("fa", v)} />
      {list.length ? list.map((p) => {
        const d = faDeal(p), cut = full ? roster.filter((x) => grp(x.pos) === grp(p.pos) && x.ovr < p.ovr).sort((a, b) => a.ovr - b.ovr)[0] : null, m = marketOf(p);
        const nowSal = Math.ceil(d.sal * OVERPAY * 10) / 10, mineSal = m?.mine?.sal || 0;
        const can = faOpen && (!full || cut) && d.sal <= free + (cut ? +cut.salary || 0 : 0);
        const sub2 = m ? [`age ${p.age}`, m.others ? `${m.others} club${m.others === 1 ? "" : "s"} after him` : "no other offers yet", `decides day ${m.day}`].join(" · ") : `age ${p.age} · ${d.yrs} yr, $${d.sal}M${cut ? ` · cuts ${cut.name} (${cut.ovr})` : ""}`;
        return <Row key={p.id} onClick={() => openCard(p, -1)} style={{ gap: narrow ? 8 : 12, flexWrap: narrow && m ? "wrap" : "nowrap", background: m?.mine ? (m.st === "lead" ? "#e7f6ea" : "#fff3e0") : undefined }}>
          <span style={{ ...PH, fontSize: 13, width: 30, color: "#555", flexShrink: 0 }}>{p.pos}</span>
          <Face p={p} size={narrow ? 34 : 36} ti={-1} />
          <span style={{ flex: 1, minWidth: narrow ? "50%" : 0 }}><Name size={narrow ? 15 : 16}>{p.name}</Name><span style={{ ...SERIF, fontSize: 13, color: "#666" }}>{sub2}</span>
            {m?.mine && <span style={{ ...PH, fontSize: 12, display: "block", color: m.st === "lead" ? "#146b2c" : "#9a4a00" }}>Your offer: ${m.mine.sal}M for {m.mine.yrs} yr{m.mine.yrs === 1 ? "" : "s"}: {m.st === "lead" ? "he likes yours best so far" : "another club is ahead of you"}</span>}</span>
          <span style={{ ...NUM, fontSize: 16, width: 30, textAlign: "right", flexShrink: 0 }}>{p.ovr}</span>
          {m ? <span style={{ display: "flex", gap: 6, flexShrink: 0, marginLeft: narrow ? "auto" : 0 }}>
            {m.mine ? faBtn("Withdraw", () => onOffer?.(p, null), true, GREY) : faBtn(`Offer $${d.sal}M`, () => onOffer?.(p, d.sal, d.yrs), d.sal <= free, GREEN, d.sal <= free ? `${d.yrs} years at his asking price` : "Not enough cap space")}
            {faBtn(`Sign now $${nowSal}M`, () => onSignFA?.(p, nowSal, d.yrs), nowSal <= free + mineSal, GOLDB, nowSal <= free + mineSal ? `${d.yrs} years, 20% over his ask: he signs today` : "Not enough cap space")}
          </span> : faBtn("Sign", () => onSignFA?.(p, d.sal, d.yrs, cut?.id), can, GREEN, can ? "" : !faOpen ? "Free agency is closed" : full && !cut ? "Roster full: nobody at his position rated below him" : "Not enough cap space")}
        </Row>; }) : <div style={{ ...SERIF, fontSize: 16, padding: 6 }}>Nobody available{f !== "All" ? ` at ${f}` : ""}.</div>}
    </div>);
  };
  // ---- Home, in free agency: the day, your money, where the team is thinnest, your offers ----
  const NEED = { QB: 1, RB: 1, WR: 3, TE: 1, OL: 5, DL: 4, LB: 3, CB: 3, S: 2 };
  const needs = useMemo(() => {
    if (sp !== "freeagency") return [];
    const nth = (t, g) => (t.roster || []).filter((x) => grp(x.pos) === g && !x.injured).map((x) => x.ovr).sort((a, b) => b - a)[NEED[g] - 1] ?? 50;
    return Object.keys(NEED).map((g) => { const lg = teams.reduce((a, t) => a + nth(t, g), 0) / teams.length, me = nth(ut, g); return { g, me, lg: Math.round(lg), gap: lg - me }; }).sort((a, b) => b.gap - a.gap).slice(0, 3);
  }, [sp, teams, ut]); // eslint-disable-line react-hooks/exhaustive-deps
  const faPanel = () => {
    if (!mkt) return null;
    const mine = (fa || []).map((p) => ({ p, m: marketOf(p) })).filter((x) => x.m?.mine);
    const go = (g) => { setView("moves"); setS("moves", "fa"); setS("fa", g || "All"); };
    return (<div style={{ marginTop: 16, padding: narrow ? "10px 10px" : "12px 16px", background: "#eef3ff", boxShadow: "inset 0 0 0 3px #c9d6f5" }}>
      <div style={{ fontSize: 16, marginBottom: 6 }}><Mark>Free agency, day {mkt.day} of {FA_DAYS}</Mark></div>
      <div style={{ ...SERIF, fontSize: 15, marginBottom: 8 }}>Cap space ${room.toFixed(1)}M{promised > 0 ? `, $${promised.toFixed(1)}M of it promised in your offers` : ""}. The players decide over the next few days: offer a player his asking price and see if he picks you, or pay 20% more to sign him today.</div>
      {needs.length > 0 && <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center", marginBottom: 8 }}>
        <span style={{ ...PH, fontSize: 13, color: "#555" }}>Where you're thinnest:</span>
        {needs.map((n) => <button key={n.g} className="ez-btn" onClick={() => go(n.g)} title={`Your starters at ${n.g} run down to ${n.me}; the league's to ${n.lg}`} style={{ fontSize: 13, padding: "5px 10px", background: n.gap > 3 ? "#ffd6d6" : "#fff", color: INK, boxShadow: "0 3px 0 #c5ccdc" }}>{n.g} <span style={{ color: "#666" }}>({n.me} vs {n.lg})</span></button>)}
      </div>}
      {mine.length > 0 && <div style={{ marginBottom: 6 }}>{mine.map(({ p, m }) => <Row key={p.id} onClick={() => go(grp(p.pos))} style={{ gap: 10, padding: "5px 4px" }}>
        <Face p={p} size={30} ti={-1} /><span style={{ flex: 1, minWidth: 0 }}><Name size={14}>{p.name}</Name><span style={{ ...SERIF, fontSize: 13, color: "#555" }}>{p.pos} {p.ovr} · ${m.mine.sal}M for {m.mine.yrs} · decides day {m.day}</span></span>
        <span style={{ ...PH, fontSize: 12, color: m.st === "lead" ? "#146b2c" : "#9a4a00", textAlign: "right" }}>{m.st === "lead" ? "Leading" : "Behind"}</span></Row>)}</div>}
      <Btn kind="blue" onClick={() => go(needs[0]?.g)}>Shop free agents</Btn>
    </div>);
  };

  // ---- Moves > Draft: the class before draft day, the picks on it ----
  const draftBoardView = () => {
    if (sp === "draft") return draftPanel();
    const f = sub.board, cls = (draft?.cls || []).filter((b) => f === "All" || grp(b.pos) === f).sort((a, b) => (b.pot * 0.6 + b.ovr * 0.4) - (a.pot * 0.6 + a.ovr * 0.4)).slice(0, 40);
    return (<div>
      <div style={{ ...SERIF, fontSize: 16, lineHeight: 1.5, marginBottom: 10 }}><Mark>The {yr} draft class:</Mark> the best prospects, as your scouts see them. On draft day you make your picks in the first three rounds; the staff take the rest.</div>
      <Chips items={["All", "QB", "RB", "WR", "TE", "OL", "DL", "LB", "CB", "S"].map((k) => [k, k])} on={f} set={(v) => setS("board", v)} />
      <div style={{ display: "flex", ...PH, fontSize: 12, color: "#666", padding: "0 10px 4px", gap: 12 }}><span style={{ width: 36 }}>Pos</span><span style={{ flex: 1 }}>Prospect</span><span style={{ width: narrow ? 70 : 84 }}>Now</span><span style={{ width: narrow ? 70 : 84 }}>Potential</span></div>
      {cls.length ? cls.map((b) => <Row key={b.id} style={{ gap: 12 }}>
        <span style={{ ...PH, fontSize: 13, width: 36, color: "#555" }}>{b.pos}</span>
        <span style={{ flex: 1, minWidth: 0 }}><Name size={15}>{b.name}</Name><span style={{ ...SERIF, fontSize: 13, color: "#666" }}>{b.college || b.school || ""}{b.age ? `${b.college || b.school ? ", " : ""}age ${b.age}` : ""}</span></span>
        <span style={{ width: narrow ? 70 : 84 }}><Stars v={b.ovr} size={narrow ? 12 : 15} /></span>
        <span style={{ width: narrow ? 70 : 84 }}><Stars v={b.pot} size={narrow ? 12 : 15} color="#1d4ed8" /></span>
      </Row>) : <div style={{ ...SERIF, fontSize: 16, padding: 6 }}>The scouts are still putting this class together.</div>}
    </div>);
  };
  const movesView = () => (<>
    <Chips items={[["trade", "Trade block"], ["fa", "Free agents"], ["draft", "Draft"]]} on={sub.moves} set={(v) => setS("moves", v)} />
    {{ trade: tradeBlockView, fa: faView, draft: draftBoardView }[sub.moves]()}
  </>);

  const views = { home, career: careerTab, team: teamView, schedule: () => schedule(), league: leagueView, playoffs: playoffsTab, moves: movesView };
  const page = (views[career && view === "moves" ? "home" : view] || views.home)();
  const tabClick = (k) => { setView(k); setCard(null); if (k === "moves") setS("moves", sp === "draft" ? "draft" : sp === "freeagency" ? "fa" : sub.moves); };
  // ---- Career Mode, an offering club's roster: the whole team by position, his group marked, where he'd fit ----
  const clubView = () => {
    const { ti, side, o } = clubLook, t = teams[ti]; if (!t) return null;
    const mine = CAREER_POS[career.key] || {}, myPos = mine.mpos ? [mine.pos, mine.mpos] : [mine.pos];
    const OFF = ["QB", "RB", "FB", "WR", "TE", "LT", "LG", "C", "RG", "RT", "OL", "OT", "OG", "G", "T"];
    const all = (t.roster || []).filter((p) => !p.career && (side === "offense" ? OFF.includes(p.pos) : !OFF.includes(p.pos)));
    const groups = [...new Set(all.map((p) => p.pos))].sort((a, b) => POS_ORDER.indexOf(a) - POS_ORDER.indexOf(b)).map((pos) => [pos, all.filter((p) => p.pos === pos).sort((a, b) => b.ovr - a.ovr)]);
    const rec = t.w != null ? `${t.w || 0}-${t.l || 0}${t.t ? `-${t.t}` : ""}` : null, cols = narrow ? 2 : 4;
    return <div role="dialog" aria-label="Club roster" style={{ position: "fixed", inset: 0, zIndex: 60, background: "#000c", display: "flex", alignItems: "center", justifyContent: "center", padding: narrow ? "calc(8px + env(safe-area-inset-top)) 8px calc(8px + env(safe-area-inset-bottom))" : 20 }}>
      <div style={{ width: "100%", maxWidth: 920, background: "#fffdf2", boxShadow: "0 0 0 4px #111, 6px 6px 0 4px #0a1f6b", display: "flex", flexDirection: "column", minHeight: 0, maxHeight: "100%" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10, padding: narrow ? "8px 10px" : "12px 16px", background: "#1f2937", flex: "none" }}>
          <Logo ab={TEAMS[ti].ab} size={narrow ? 32 : 40} />
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ ...PH, color: "#ffbf13", fontSize: narrow ? 16 : 20, fontWeight: 900, textShadow: "2px 2px 0 #000" }}>{TEAMS[ti].city} {TEAMS[ti].name}</div>
            <div style={{ ...SERIF, color: "#e5e7eb", fontSize: 13 }}>{[rec && `${rec} last season`, `${o.yrs} yr${o.yrs > 1 ? "s" : ""} at $${o.sal}M`, o.perks?.some((k) => k.id === "start") ? "the job promised" : o.role === "starter" ? "he'd start" : o.ahead ? `behind ${o.ahead}` : null].filter(Boolean).join(" · ")}</div>
          </div>
          <Btn kind="gold" onClick={() => setClubLook(null)} style={{ padding: "8px 14px", flex: "none" }}>Close</Btn>
        </div>
        <div style={{ padding: narrow ? "8px 8px 10px" : "12px 16px 14px", display: "flex", flexDirection: "column", minHeight: 0, flex: "1 1 auto" }}>
          {/* a short switch, not a header over the columns (full width, its halves read as column titles) */}
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 8, flex: "none" }}>
            <div style={{ width: narrow ? 190 : 260, flex: "none" }}><Seg mb={0} items={[["offense", "Offense"], ["defense", "Defense"]]} on={side} set={(v) => setClubLook((c) => c && { ...c, side: v })} /></div>
            <span style={{ ...SERIF, fontSize: 13, color: "#666" }}>{side === "offense" ? "All offense" : "All defense"}</span>
          </div>
          <div style={{ columnCount: cols, columnGap: narrow ? 8 : 14, overflowY: "auto", minHeight: 0 }}>
            {groups.map(([pos, ps]) => { const me = myPos.includes(pos); return <div key={pos} style={{ breakInside: "avoid", marginBottom: 6, background: me ? "#fff3c4" : "#fff", boxShadow: me ? "inset 0 0 0 2px #b45309" : "inset 0 0 0 1px #e8e3c8", padding: "3px 6px" }}>
              <div style={{ ...PH, fontSize: 11, color: me ? "#b45309" : "#555", letterSpacing: 0.5 }}>{pos}{me ? " · HIS SPOT" : ""}</div>
              {ps.map((p) => <div key={p.id} style={{ display: "flex", gap: 4, fontFamily: SANS, fontSize: narrow ? 12 : 13, lineHeight: 1.35 }}><span style={{ flex: 1, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{p.name}{p.age >= 30 ? <span style={{ color: "#888" }}> {p.age}</span> : null}</span><b style={{ ...NUM, fontSize: narrow ? 12 : 13 }}>{p.ovr}</b></div>)}
            </div>; })}
          </div>
        </div>
      </div>
    </div>;
  };
  const lookView = () => {
    const tall = typeof window === "undefined" ? 800 : window.innerHeight, short = tall < 600 ? "tiny" : tall < 700;
    const setDraft = (f) => setLookEd((L) => (L ? { ...L, draft: typeof f === "function" ? f(L.draft) : f } : L));
    const changed = JSON.stringify(lookEd.draft) !== JSON.stringify(lookEd.now);
    const save = () => { if (changed) onCareerLook?.(lookEd.draft); setLookEd(null); };
    const bar = <div style={{ display: "flex", gap: 8, justifyContent: "flex-end", marginTop: 8, flex: "none" }}>
      <Btn kind="dark" onClick={() => setLookEd(null)} style={{ padding: "12px 16px", fontSize: 16 }}>Cancel</Btn>
      <Btn onClick={save} style={{ flex: narrow ? 1 : "0 0 auto", padding: "12px 18px", fontSize: 16 }}>{changed ? "Save his look" : "Done"}</Btn>
    </div>;
    const common = { app: lookEd.draft, setApp: setDraft, posKey: career.key, lookOnly: true, colors: lookEd.colors, team: lookEd.team, resetTo: lookEd.now };
    return <div role="dialog" aria-label="Edit his look" style={{ position: "fixed", inset: 0, zIndex: 60, background: "#1d4ed8", display: "flex", flexDirection: "column", padding: narrow ? (land ? "calc(6px + env(safe-area-inset-top)) calc(10px + env(safe-area-inset-right)) calc(6px + env(safe-area-inset-bottom)) calc(10px + env(safe-area-inset-left))" : "calc(8px + env(safe-area-inset-top)) 10px calc(8px + env(safe-area-inset-bottom))") : "18px 24px", overflowY: narrow ? "hidden" : "auto" }}>
      {narrow ? (!land && <div style={{ ...PH, color: "#ffbf13", fontSize: 16, fontWeight: 900, textAlign: "center", textShadow: "2px 2px 0 #0a1f6b", margin: "0 0 6px", flex: "none" }}>THE LOCKER ROOM</div>)
        : <div style={{ display: "flex", alignItems: "center", width: "100%", maxWidth: 1200, margin: "0 auto 12px", flex: "none" }}><div style={{ ...PH, color: "#ffbf13", fontSize: 22, fontWeight: 900, textShadow: "2px 2px 0 #0a1f6b", flex: 1 }}>THE LOCKER ROOM</div><div style={{ marginTop: -8 }}>{bar}</div></div>}
      <React.Suspense fallback={<div style={{ flex: 1 }} />}>
        {narrow ? <CareerDesigner {...common} compact short={short} land={land} footer={bar} />
          : <div style={{ width: "100%", maxWidth: 1200, margin: "0 auto", flex: 1, minHeight: 0, display: "flex" }}><CareerDesigner {...common} /></div>}
      </React.Suspense>
    </div>;
  };
  const meNow = career && !career.retired ? roster.find((p) => p.id === career.pid) || (ut?.ir || []).find((p) => p.id === career.pid) || (ut?.ps || []).find((p) => p.id === career.pid) : null;
  const careerQuiet = career && !career.retired && !(career.papers?.length > 0) && !(career.moments?.length > 0) && !careerBiz?.talk;
  const overlays = <>
    {lookEd && career && !career.retired && lookView()}
    {clubLook && career && !career.retired && clubView()}
    {/* his off-season program (when his season ends), and the camp report when the next one starts */}
    {/* the veteran: his offer in camp (after the agent's call), the moment mid-season, and the reply */}
    {careerQuiet && onCareerBiz && career.mentor?.yr === yr && (career.mentor.status === "offered" || career.mentor.reply || mentorBeatDue) && !(career.agentCall?.yr === yr && !career.agentCall.done) && (() => { const m = career.mentor, vet = [...roster, ...(ut?.ir || [])].find((p) => p.id === m.pid); return <MentorCard career={career} m={m} beat={mentorBeatDue && !m.reply} team={T} num={meNow?.num} vetPic={vet ? <PixelFace p={vet} size={narrow ? 56 : 64} /> : null} onAct={(act) => onCareerBiz({ kind: "mentor", act })} />; })()}
    {career && !career.retired && career.freeAgent && !(career.papers?.length > 0) && onCareerBiz && <FreeAgentOffers career={career} TEAMS={TEAMS} yr={yr} onSign={(i) => onCareerBiz({ kind: "faSign", i })} onRetire={() => onCareerBiz({ kind: "retire" })} />}
    {career && !career.retired && career.cut && !career.cut.choice && !(career.papers?.length > 0) && onCareerCut && <WakeUpCall career={career} team={TEAMS[career.cut.from] || T} yr={yr} onPick={onCareerCut} />}
    {careerQuiet && campDue && onCareerCamp && meNow && <OffseasonPlan career={career} team={T} num={meNow.num} age={meNow.age} onPick={onCareerCamp} />}
    {careerQuiet && !campDue && career.campRep && career.campRep.yr === yr && !career.campRep.seen && onCampSeen && <CampReport career={career} rep={career.campRep} team={T} num={meNow?.num} onClose={onCampSeen} />}
    {/* a milestone moment, the week he passes it */}
    {career && !career.retired && career.papers?.length > 0 && onCareerPaper && (() => { const me = roster.find((p) => p.id === career.pid) || (ut?.ir || []).find((p) => p.id === career.pid) || (ut?.ps || []).find((p) => p.id === career.pid) || findPro(teams, career.pid); return <CareerPaper paper={career.papers[0]} more={career.papers.length - 1} career={career} team={T} who={{ name: career.name, pos: CAREER_POS[career.key]?.label?.toLowerCase() || career.key, club: T.name, city: T.city, salary: me?.salary || 0, num: me?.num }} onClose={onCareerPaper} />; })()}
    {career && !career.retired && !(career.papers?.length > 0) && careerBiz?.talk && onCareerBiz && !(career.moments?.length > 0) && (() => { const me = roster.find((p) => p.id === career.pid) || (ut?.ir || []).find((p) => p.id === career.pid); const rings = ringYears(career, champs).length; return <GmOffice career={career} team={T} num={me?.num} age={careerBiz.age} seasons={(career.seasons || []).length + (sp !== "preseason" && !(career.seasons || []).some((s) => s.yr === yr) ? 1 : 0)} rings={rings} onRetire={() => onCareerBiz({ kind: "retire" })} onFinal={() => onCareerBiz({ kind: "final" })} />; })()}
    {/* his agent's camp call (a holdout only if you say so); after the paper, the moments and the GM */}
    {career && !career.retired && !(career.papers?.length > 0) && !(career.moments?.length > 0) && !careerBiz?.talk && career.agentCall?.yr === yr && !career.agentCall.done && onCareerBiz && (() => { const me = roster.find((p) => p.id === career.pid); return <AgentCall career={career} call={career.agentCall} team={T} num={me?.num} agent={agentOf(career)} onHold={() => onCareerBiz({ kind: "holdout", go: true })} onReport={() => onCareerBiz({ kind: "holdout", go: false })} onClose={() => onCareerBiz({ kind: "agentDone" })} />; })()}
    {career && !career.retired && !(career.papers?.length > 0) && career.moments?.length > 0 && onCareerMoment && (() => { const me = roster.find((p) => p.id === career.pid); return <MilestoneMoment career={career} moment={career.moments[0]} more={career.moments.length - 1} team={T} num={me?.num} onClose={onCareerMoment} />; })()}
    {card && cardView()}
    {gameBox && <div onClick={() => setGameBox(null)} style={{ position: "absolute", inset: 0, zIndex: 10, background: "#0a1f6bb3", display: "flex", alignItems: "center", justifyContent: "center", padding: 12 }}>
      <div onClick={(e) => e.stopPropagation()} style={{ width: "min(980px, 100%)", maxHeight: "100%", overflowY: "auto", background: "#fbfbf8", border: "4px solid #111", boxShadow: "8px 8px 0 #0a1f6b", padding: narrow ? 12 : 20 }}>
        <EasyBox home={TEAMS[gameBox.h]} away={TEAMS[gameBox.a]} hs={gameBox.hs} as={gameBox.as} boxH={gameBox.boxH} boxA={gameBox.boxA} title={`Week ${gameBox.wk} box score`} />
        <div style={{ marginTop: 14, textAlign: "right" }}><Btn kind="blue" onClick={() => setGameBox(null)}>Close</Btn></div>
      </div>
    </div>}
  </>;
  // ---- a phone on its side: the rail on the left (club, tabs, Save), the page filling the rest ----
  if (land) return (
    <div className="ez" style={{ position: "fixed", inset: 0, overflow: "hidden", display: "flex", gap: 0, padding: "max(6px, env(safe-area-inset-top)) max(8px, env(safe-area-inset-right)) max(6px, env(safe-area-inset-bottom)) max(8px, env(safe-area-inset-left))", background: `linear-gradient(180deg, #2457e6, ${BLUE} 40%, #1a44c4)` }}>
      <style>{FONTS}</style>
      <div aria-hidden style={{ position: "absolute", inset: 0, pointerEvents: "none", background: "repeating-linear-gradient(0deg, #0000 0 2px, #00000010 2px 3px)", zIndex: 4 }} />
      <aside style={{ position: "relative", zIndex: 3, width: 138, flex: "none", display: "flex", flexDirection: "column", minHeight: 0 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 7, padding: "2px 4px 8px 0" }}>
          <PixelLogo ab={T.ab} size={30} style={{ filter: "drop-shadow(1px 0 0 #fff) drop-shadow(-1px 0 0 #fff) drop-shadow(0 1px 0 #fff) drop-shadow(0 -1px 0 #fff) drop-shadow(2px 2px 0 #0a1f6b)" }} />
          <div style={{ minWidth: 0 }}>
            <div style={{ ...GOLD, fontSize: 14, lineHeight: 1.05, textShadow: "0 2px 0 #0a1f6b" }}>{T.name}</div>
            <div style={{ ...H, fontSize: 11, fontWeight: 600, marginTop: 2 }}>{yr}{career ? "" : " · Easy"}</div>
          </div>
        </div>
        <nav style={{ display: "flex", flexDirection: "column", gap: 3, flex: 1, minHeight: 0 }}>
          {tabs.map(([k, l]) => { const on = view === k, dot = k === "moves" && (sp === "freeagency" || myCall || (shop?.cur?.list?.length > 0)); return (
            <button key={k} onClick={() => tabClick(k)} aria-current={on ? "page" : undefined} style={{ flex: "1 1 0", maxHeight: 44, minHeight: 28, display: "flex", alignItems: "center", gap: 6, cursor: "pointer", fontFamily: SANS, fontWeight: 800, fontSize: 14, color: INK, textAlign: "left", padding: "0 10px", marginRight: on ? -3 : 3, border: "3px solid #111", borderRight: on ? "none" : "3px solid #111", background: on ? "#fbfbf8" : "linear-gradient(180deg, #8fb4e8, #5d87c9)", boxShadow: on ? "none" : "inset 0 2px 0 #ffffff55", position: "relative", zIndex: on ? 2 : 1 }}>
              {l}{dot && <span style={{ width: 9, height: 9, background: "#ffb300", boxShadow: "0 0 0 2px #111", marginLeft: "auto" }} />}
            </button>); })}
        </nav>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 5, paddingTop: 8, paddingRight: 6, paddingBottom: 4 }}>
          <Btn kind="dark" onClick={onSave} style={{ flex: 1, padding: "7px 4px", fontSize: 13 }}>Save</Btn>
          {onMenu && <Btn kind="dark" onClick={onMenu} style={{ flex: 1, padding: "7px 4px", fontSize: 13 }}>Menu</Btn>}
          {!career && <Btn kind="dark" onClick={onFull} style={{ flex: "1 0 100%", padding: "6px 4px", fontSize: 12 }}>Full mode</Btn>}
          {/* the save as a file, to move it to another device (Save itself stays on this one) */}
          {career && onExport && <Btn kind="dark" onClick={onExport} style={{ flex: "1 0 100%", padding: "6px 4px", fontSize: 12 }}>{typeof window !== "undefined" && window.innerHeight < 420 ? "Send save file" : "Save file for another device"}</Btn>}
        </div>
      </aside>
      <main style={{ position: "relative", zIndex: 3, flex: 1, minWidth: 0, minHeight: 0, overflowY: "auto", background: "#fbfbf8", border: "3px solid #111", boxShadow: "5px 5px 0 #0a1f6b, inset 0 0 40px #0000000d", padding: "10px 12px 12px" }}>
        {page}
      </main>
      {overlays}
    </div>
  );
  return (
    <div className="ez" style={{ position: "fixed", inset: 0, overflow: "hidden", display: "flex", flexDirection: "column", background: `linear-gradient(180deg, #2457e6, ${BLUE} 40%, #1a44c4)` }}>
      <style>{FONTS}</style>
      <div aria-hidden style={{ position: "absolute", inset: 0, pointerEvents: "none", background: "repeating-linear-gradient(0deg, #0000 0 2px, #00000010 2px 3px)", zIndex: 4 }} />
      <div aria-hidden style={{ position: "absolute", inset: 0, pointerEvents: "none", boxShadow: "inset 0 0 160px #0009", zIndex: 4 }} />
      <PixelLogo ab={T.ab} size={narrow ? 320 : 620} res={32} style={{ position: "absolute", left: "50%", top: "52%", transform: "translate(-50%,-50%)", opacity: 0.08, filter: "none", pointerEvents: "none" }} />
      <div style={{ position: "relative", zIndex: 3, display: "flex", alignItems: "center", justifyContent: "center", gap: 14, padding: narrow ? "calc(env(safe-area-inset-top) + 12px) 12px 8px" : "12px 20px 10px" }}>
        <PixelLogo ab={T.ab} size={narrow ? 38 : 46} style={{ filter: "drop-shadow(2px 0 0 #fff) drop-shadow(-2px 0 0 #fff) drop-shadow(0 2px 0 #fff) drop-shadow(0 -2px 0 #fff) drop-shadow(3px 3px 0 #0a1f6b)" }} />
        <div>
          <div style={{ ...GOLD, fontSize: narrow ? 23 : 32, lineHeight: 1.05, textShadow: "0 3px 0 #0a1f6b" }}>{T.city} {T.name}</div>
          <div style={{ ...H, fontSize: narrow ? 13 : 15, fontWeight: 600, marginTop: 4 }}>{yr} Season{career ? "" : " · Easy Mode"}</div>
        </div>
      </div>
      <div style={{ position: "relative", zIndex: 3, flex: 1, minHeight: 0, width: "100%", maxWidth: 1120, margin: "0 auto", padding: narrow ? "0 8px" : "0 24px", display: "flex", flexDirection: "column" }}>
        <nav style={{ display: "flex", alignItems: "flex-end" }}>
          {tabs.map(([k, l], i) => { const on = view === k, dot = k === "moves" && (sp === "freeagency" || myCall || (shop?.cur?.list?.length > 0)), tinyW = typeof window !== "undefined" && window.innerWidth < 360; /* (an SE: six tabs fit only in the smaller type) */ return <button key={k} onClick={() => { setView(k); setCard(null); if (k === "moves") setS("moves", sp === "draft" ? "draft" : sp === "freeagency" ? "fa" : sub.moves); }} aria-current={on ? "page" : undefined} style={{ flex: narrow ? "1 1 auto" : "0 0 auto", minWidth: 0, whiteSpace: "nowrap", cursor: "pointer", fontFamily: SANS, fontWeight: 800, fontSize: narrow ? (tabs.length > 6 || tinyW ? 11 : 13) : (tabs.length > 6 ? 17 : 18), color: INK, padding: narrow ? (tabs.length > 6 || tinyW ? "9px 1px 7px" : "9px 3px 7px") : (tabs.length > 6 ? "10px 18px 8px" : "10px 22px 8px"), background: on ? "#fbfbf8" : "linear-gradient(180deg,#6fa0cf,#4a7fb0)", border: "3px solid #111", borderBottom: on ? "3px solid #fbfbf8" : "3px solid #111", marginLeft: i ? -3 : 0, marginBottom: -3, position: "relative", zIndex: on ? 2 : 1, boxShadow: on ? "none" : "inset 0 2px 0 #ffffff55, inset 0 -3px 0 #0000002a" }}>{l}{dot && <span aria-label="needs you" style={{ display: "inline-block", width: 9, height: 9, background: "#ffb300", boxShadow: "0 0 0 2px #111", marginLeft: 6, verticalAlign: "middle" }} />}</button>; })}
        </nav>
        <main style={{ flex: 1, minHeight: 0, overflowY: "auto", background: "#fbfbf8", border: "3px solid #111", boxShadow: "6px 6px 0 #0a1f6b, inset 0 0 40px #0000000d", padding: narrow ? "14px 12px 16px" : "20px 28px 20px" }}>
          {page}
        </main>
      </div>
      <footer style={{ position: "relative", zIndex: 3, display: "flex", justifyContent: "center", gap: 10, padding: narrow ? "12px 8px calc(env(safe-area-inset-bottom) + 10px)" : "12px 10px 12px", flexWrap: "wrap" }}>
        <Btn kind="dark" onClick={onSave}>Save</Btn>
        {onMenu && <Btn kind="dark" onClick={onMenu}>Main menu</Btn>}
        {!career && <Btn kind="dark" onClick={onFull}>{narrow ? "Full mode" : "Switch to full mode"}</Btn>}
        {career && onExport && <Btn kind="dark" onClick={onExport}>{narrow ? "Send save file" : "Save file for another device"}</Btn>}
      </footer>
      {overlays}
    </div>
  );
}

// The live game in Easy Mode: the field as the hero, a broadcast-table score bug above it (gold
// cells, each club's logo on its colour), and the plays on a white page beside it.
const clockOf = (s) => `${Math.floor((s || 0) / 60)}:${String((s || 0) % 60).padStart(2, "0")}`;
const ORD = ["", "1st", "2nd", "3rd", "4th"];
export function EasyLive({ TEAMS, ui, live, log, field, paused, onPause, speed, onSpeed, onFinish, onBack, onDone, callMode = "watch", onCallMode, onSimQuarter, box = null, fullLog = null, career = false, sbMvp = null }) {
  const [tab, setTab] = useState(MOBILE ? "scoring" : "plays"), [boxOpen, setBoxOpen] = useState(false); // (on a phone the scoring opens first: every play fills the screen; Plays is a tap away)
  const narrow = MOBILE, INK = "#151515";
  // Full screen (a phone): the field's own box grows to cover the screen (the game inside isn't moved or
  // restarted; it fits itself to the box), turn the phone for the wide view. Where the browser has real
  // full screen (Android, a computer) it's used too; an iPhone's Safari doesn't offer it for a game.
  const [full, setFull] = useState(false);
  const goFull = (on) => {
    setFull(on);
    try {
      const d = document, el = d.documentElement;
      if (on && el.requestFullscreen && !d.fullscreenElement) el.requestFullscreen().catch(() => {});
      if (!on && d.fullscreenElement && d.exitFullscreen) d.exitFullscreen().catch(() => {});
    } catch { /* no full screen here: the box covers the screen anyway */ }
  };
  useEffect(() => { if (live.done && full) goFull(false); }, [live.done]); // eslint-disable-line react-hooks/exhaustive-deps
  // a phone held sideways: the field takes the whole screen on its own (no button to find), and the game's
  // controls move into the MENU in its score strip. Upright again, the page comes back.
  const landNow = () => MOBILE && typeof window !== "undefined" && window.innerWidth > window.innerHeight && window.innerHeight < 560;
  const [land, setLand] = useState(landNow);
  useEffect(() => { const f = () => setLand(landNow()); window.addEventListener("resize", f); window.addEventListener("orientationchange", f); return () => { window.removeEventListener("resize", f); window.removeEventListener("orientationchange", f); }; }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { const k = () => { if (!document.fullscreenElement) setFull(false); }; document.addEventListener("fullscreenchange", k); return () => document.removeEventListener("fullscreenchange", k); }, []);
  const H2 = { h: TEAMS[live.h], a: TEAMS[live.a] };
  const off = H2[live.poss], def = H2[live.poss === "h" ? "a" : "h"];
  const spot = live.yard == null ? "" : live.yard === 50 ? "the 50" : live.yard > 50 ? `${def?.ab} ${100 - live.yard}` : `${off?.ab} ${live.yard}`;
  const cell = { display: "flex", alignItems: "center", justifyContent: "center" };
  const tile = (t) => <div style={{ ...cell, background: t?.clr || "#222", width: narrow ? 52 : 74 }}><PixelLogo ab={t?.ab} size={narrow ? 34 : 50} style={{ filter: "drop-shadow(2px 0 0 #fff) drop-shadow(-2px 0 0 #fff) drop-shadow(0 2px 0 #fff) drop-shadow(0 -2px 0 #fff)" }} /></div>;
  const score = (side) => <div style={{ ...cell, flex: 1, gap: narrow ? 8 : 14, background: "#fbfbf8", padding: "0 10px", flexDirection: side === "a" ? "row-reverse" : "row", justifyContent: "space-between" }}>
    <span style={{ fontFamily: SANS, fontWeight: 800, fontSize: narrow ? 17 : 24, color: INK }}>{H2[side]?.ab}{!live.done && live.poss === side && <span style={{ color: "#e6a100" }}> ●</span>}</span>
    <span style={{ fontFamily: SANS, fontWeight: 800, fontSize: narrow ? 30 : 44, color: INK, fontVariantNumeric: "tabular-nums" }}>{side === "h" ? live.hs : live.as}</span></div>;
  const plays = [...(fullLog || log || [])].reverse();
  const scoring = plays.filter((e) => /^(td|fg|safety)$/i.test(e.type || "") || /touchdown|field goal is good|safety/i.test(e.text || ""));
  const list = tab === "plays" ? plays.slice(0, 60) : scoring;
  const B = (label, on, k = "dark", st) => <Btn kind={k} onClick={on} style={{ fontSize: narrow ? 14 : 15, padding: narrow ? "9px 10px" : "10px 14px", ...st }}>{label}</Btn>;
  const speeds = ["Slow", "Normal", "Fast"];
  const fs = full || (land && !!field && !live.done), menuCtl = fs; // (full screen either way: the controls are in the MENU)
  const controls = menuCtl ? [
    ...[["watch", "Watch"], ["snaps", "Play your snaps"], ...(career ? [] : [["moments", "Play the moments"]])].filter(([k]) => k !== callMode).map(([k, l]) => ({ k: `mode-${k}`, label: l, onClick: () => onCallMode?.(k) })),
    { k: "pause", label: paused ? "Resume" : "Pause", onClick: onPause },
    { k: "speed", label: `Speed: ${speed}`, keep: true, onClick: () => onSpeed(speeds[(speeds.indexOf(speed) + 1) % speeds.length] || "Normal") },
    ...(live.q < 4 && onSimQuarter ? [{ k: "simq", label: `Sim to end of Q${live.q}`, onClick: onSimQuarter }] : []),
    ...(box ? [{ k: "box", label: "Box score", onClick: () => setBoxOpen(true) }] : []),
    { k: "finish", label: "Finish game", onClick: onFinish },
    { k: "home", label: "Back to home", onClick: onBack },
    ...(full && !land ? [{ k: "exit", label: "Exit full screen", tone: "arm", onClick: () => goFull(false) }] : []),
  ] : null;
  const fieldEl = field && menuCtl && React.isValidElement(field) ? React.cloneElement(field, { full: true, controls }) : field;
  return (
    <div className="ez" style={{ position: "fixed", inset: 0, overflow: narrow ? "auto" : "hidden", display: "flex", flexDirection: "column", background: `linear-gradient(180deg, #2457e6, ${BLUE} 40%, #1a44c4)` }}>
      <style>{FONTS}</style>
      <div aria-hidden style={{ position: "fixed", inset: 0, pointerEvents: "none", background: "repeating-linear-gradient(0deg, #0000 0 2px, #00000010 2px 3px)", zIndex: 4 }} />
      <div style={{ position: "relative", zIndex: 3, width: "100%", maxWidth: 1360, margin: "0 auto", padding: narrow ? "calc(env(safe-area-inset-top) + 8px) max(8px, env(safe-area-inset-right)) max(8px, env(safe-area-inset-bottom)) max(8px, env(safe-area-inset-left))" : "12px 22px", display: "flex", flexDirection: "column", gap: narrow ? 8 : 12, flex: 1, minHeight: 0 }}>
        {/* the score bug */}
        <div style={{ background: BLUE, padding: 4, boxShadow: "4px 4px 0 #0a1f6b", border: "3px solid #111" }}>
          <div style={{ display: "flex", gap: 4, height: narrow ? 52 : 70 }}>
            {tile(H2.h)}{score("h")}
            <div style={{ ...cell, flexDirection: "column", background: "#ffb300", minWidth: narrow ? 74 : 120, fontFamily: SANS, color: INK }}>
              <span style={{ fontWeight: 800, fontSize: narrow ? 18 : 24, lineHeight: 1 }}>{live.done ? "Final" : clockOf(live.clock)}</span>
              {!live.done && <span style={{ fontWeight: 700, fontSize: narrow ? 12 : 14 }}>{live.q > 4 ? "OT" : `${ORD[live.q] || live.q} quarter`}</span>}
            </div>
            {score("a")}{tile(H2.a)}
          </div>
          {!live.done && <div style={{ marginTop: 4, background: "#fbfbf8", textAlign: "center", fontFamily: SANS, fontWeight: 700, fontSize: narrow ? 13 : 15, color: INK, padding: "3px 6px" }}>{off?.ab} ball · {ORD[live.down] || live.down} &amp; {live.toGo >= 100 - (live.yard || 0) ? "goal" : live.toGo}{spot ? ` · on the ${spot}` : ""}</div>}
        </div>
        <div style={{ display: narrow ? "flex" : "grid", flexDirection: "column", gridTemplateColumns: "minmax(0,2.3fr) minmax(300px,1fr)", gap: narrow ? 8 : 14, flex: 1, minHeight: 0 }}>
          {/* the field */}
          <div style={{ minWidth: 0, display: "flex", flexDirection: "column", gap: 10, ...(narrow ? {} : { overflowY: "auto", minHeight: 0 }) }}>
            {live.done || !field ? (() => { const won = (live.h === ui ? live.hs > live.as : live.as > live.hs), tie = live.hs === live.as; return (
              <div style={{ background: "#fbfbf8", border: "3px solid #111", boxShadow: "6px 6px 0 #0a1f6b", padding: narrow ? "18px 12px" : "34px 24px", textAlign: "center" }}>
                <div style={{ fontFamily: SANS, fontWeight: 800, fontSize: narrow ? 15 : 18, color: "#555" }}>{live.done ? "Final" : "Loading the field…"}</div>
                {live.done && <><div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: narrow ? 14 : 36, marginTop: 10 }}>
                  {["h", "a"].map((sd, k) => <React.Fragment key={sd}>{k === 1 && <span style={{ fontFamily: SANS, fontWeight: 800, fontSize: narrow ? 20 : 28, color: "#888" }}>-</span>}<div style={{ display: "flex", flexDirection: k ? "row-reverse" : "row", alignItems: "center", gap: narrow ? 10 : 18 }}><PixelLogo ab={H2[sd]?.ab} size={narrow ? 56 : 96} style={{ filter: "drop-shadow(3px 3px 0 #0002)" }} /><span style={{ fontFamily: SANS, fontWeight: 800, fontSize: narrow ? 40 : 64, color: INK, fontVariantNumeric: "tabular-nums" }}>{sd === "h" ? live.hs : live.as}</span></div></React.Fragment>)}
                </div>
                <div style={{ marginTop: 14, fontFamily: 'Georgia, serif', fontSize: narrow ? 17 : 20 }}><span style={{ background: tie ? "#e8ecf5" : won ? "#fff23a" : "#ffd6d6", fontWeight: 700, padding: "2px 8px" }}>{tie ? "A tie." : won ? `The ${TEAMS[ui]?.name} win!` : `The ${TEAMS[ui]?.name} lose.`}</span></div>
                {sbMvp && <div style={{ marginTop: 12, fontFamily: SANS, fontWeight: 700, fontSize: narrow ? 14 : 16, color: INK, lineHeight: 1.4 }}><span style={{ fontSize: narrow ? 11 : 12, color: "#7a5600", background: "#ffe08a", padding: "2px 6px", marginRight: 6 }}>SUPER BOWL MVP</span>{sbMvp.name}, {sbMvp.pos}, {TEAMS[sbMvp.ti]?.name}{sbMvp.stat ? <div style={{ fontFamily: "Georgia, serif", fontWeight: 400, fontSize: narrow ? 13 : 15, color: "#555" }}>{sbMvp.stat}</div> : null}</div>}</>}
              </div>); })() : <div style={fs ? { position: "fixed", inset: 0, zIndex: 20, background: "#0b0e14", lineHeight: 0 } : { border: "3px solid #111", boxShadow: "6px 6px 0 #0a1f6b", background: "#0b0e14", lineHeight: 0, ...(narrow ? { aspectRatio: "16 / 10", position: "relative" } : {}) }}>
                {/* full screen: the field's box is the safe area (clear of the Dynamic Island, the notch and the rounded
                    corners); the game runs its grass out under them on its own and keeps its scoreboard inside */}
                {fs ? <div style={{ position: "absolute", top: "env(safe-area-inset-top)", right: "env(safe-area-inset-right)", bottom: "env(safe-area-inset-bottom)", left: "env(safe-area-inset-left)" }}>{fieldEl}</div> : fieldEl}
                {/* (exit full screen: in the MENU, with the game's other controls) */}
                {full && !land && <><style>{"@media (orientation: landscape) { .ez-turn { display: none !important } }"}</style><style>{"@keyframes ezTurnFade { 0%, 80% { opacity: 1 } 100% { opacity: 0; visibility: hidden } }"}</style><div className="ez-turn" style={{ position: "fixed", zIndex: 21, left: 0, right: 0, top: "calc(env(safe-area-inset-top) + 18%)", textAlign: "center", pointerEvents: "none", animation: "ezTurnFade 3.5s forwards" }}><span style={{ fontFamily: SANS, fontWeight: 800, fontSize: 13, lineHeight: 1.2, padding: "6px 10px", background: "#ffb300", color: INK, border: "2px solid #111" }}>Turn your phone sideways for a bigger field</span></div></>}
              </div>}
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              {live.done ? <Btn big onClick={onDone} style={{ flex: narrow ? "1 1 100%" : "0 0 auto" }}>▶ Continue</Btn> : <>
                {/* watch it, or call and play your own snaps on the field */}
                <div style={{ display: "flex", border: "3px solid #111", background: "#0b2a8f" }}>{[["watch", "Watch"], ["snaps", "Play your snaps"], ...(career ? [] : [["moments", "Play the moments"]])].map(([k, l]) => <button key={k} className="ez-btn" onClick={() => onCallMode?.(k)} aria-pressed={callMode === k} style={{ fontSize: narrow ? 14 : 15, padding: narrow ? "8px 10px" : "9px 14px", background: callMode === k ? "#ffb300" : "transparent", color: callMode === k ? "#1a1000" : "#dbe6ff" }}>{l}</button>)}</div>
                {narrow && field && B("Full screen", () => goFull(true), "gold")}
                {B(paused ? "Resume" : "Pause", onPause, "gold")}
                {B(`Speed: ${speed}`, () => onSpeed(speeds[(speeds.indexOf(speed) + 1) % speeds.length] || "Normal"), "blue")}
                {live.q < 4 && onSimQuarter && B(`Sim to end of Q${live.q}`, onSimQuarter)}
                {box && B("Box score", () => setBoxOpen(true))}
                {B("Finish game", onFinish)}
                {B("Back to home", onBack)}</>}
            </div>
            {live.done && box && <div style={{ background: "#fbfbf8", border: "3px solid #111", boxShadow: "6px 6px 0 #0a1f6b", padding: narrow ? "12px 10px" : "18px 22px" }}><EasyBox home={H2.h} away={H2.a} hs={live.hs} as={live.as} boxH={box.h} boxA={box.a} scoring={[...scoring].reverse()} title="Final box score" /></div>}
          </div>
          {/* the plays */}
          <div style={{ minWidth: 0, minHeight: narrow ? 260 : 0, display: "flex", flexDirection: "column" }}>
            <nav style={{ display: "flex", alignItems: "flex-end" }}>
              {[["plays", "Plays"], ["scoring", "Scoring"]].map(([k, l], i) => { const on = tab === k; return <button key={k} onClick={() => setTab(k)} style={{ cursor: "pointer", fontFamily: SANS, fontWeight: 800, fontSize: narrow ? 14 : 16, color: INK, padding: "8px 20px 6px", background: on ? "#fbfbf8" : "linear-gradient(180deg,#6fa0cf,#4a7fb0)", border: "3px solid #111", borderBottom: on ? "3px solid #fbfbf8" : "3px solid #111", marginLeft: i ? -3 : 0, marginBottom: -3, position: "relative", zIndex: on ? 2 : 1 }}>{l}</button>; })}
            </nav>
            <div style={{ flex: 1, minHeight: 0, overflowY: "auto", background: "#fbfbf8", border: "3px solid #111", boxShadow: "6px 6px 0 #0a1f6b", padding: "8px 12px" }}>
              {list.length ? list.map((e, i) => { const big = /td|int|fumble|fg/i.test(e.type || ""); return (
                <div key={i} style={{ padding: "7px 2px", borderBottom: "2px solid #e4e4dc", fontFamily: 'Georgia, "Times New Roman", serif', fontSize: 15, lineHeight: 1.4, color: "#1d1d1d" }}>
                  <span style={{ fontFamily: SANS, fontWeight: 800, fontSize: 12, color: "#666", marginRight: 6 }}>Q{e.qtr}</span>
                  {big ? <span style={{ background: e.type === "td" || e.type === "fg" ? "#fff23a" : "#ffd6d6", fontWeight: 700, padding: "0 3px" }}>{e.text}</span> : e.text}
                </div>); }) : <div style={{ fontFamily: 'Georgia, serif', fontSize: 16, padding: 6 }}>{tab === "plays" ? "Kickoff is coming up." : "No points yet."}</div>}
            </div>
          </div>
        </div>
      </div>
      {boxOpen && box && <div onClick={() => setBoxOpen(false)} style={{ position: "fixed", inset: 0, zIndex: 30, background: "#0a1f6bb3", display: "flex", alignItems: "center", justifyContent: "center", padding: "calc(env(safe-area-inset-top) + 12px) max(12px, env(safe-area-inset-right)) max(12px, env(safe-area-inset-bottom)) max(12px, env(safe-area-inset-left))" }}>
        <div onClick={(e) => e.stopPropagation()} style={{ position: "relative", width: "min(980px, 100%)", maxHeight: "100%", overflowY: "auto", background: "#fbfbf8", border: "4px solid #111", boxShadow: "8px 8px 0 #0a1f6b", padding: narrow ? 12 : 20 }}>
          {/* (a close button that stays put at the top while the box scrolls) */}
          <div style={{ position: "sticky", top: 0, height: 0, zIndex: 2, display: "flex", justifyContent: "flex-end" }}><button className="ez-btn" onClick={() => setBoxOpen(false)} aria-label="Close the box score" style={{ fontFamily: SANS, fontWeight: 800, fontSize: 12, padding: "0 10px", border: "2px solid #111", background: "#ffb300", color: INK, height: 34, minHeight: 34, marginTop: narrow ? -6 : -12, lineHeight: "30px" }}>CLOSE</button></div>
          <EasyBox home={H2.h} away={H2.a} hs={live.hs} as={live.as} boxH={box.h} boxA={box.a} scoring={[...scoring].reverse()} />
          <div style={{ marginTop: 14, textAlign: "right" }}><Btn kind="blue" onClick={() => setBoxOpen(false)}>Close</Btn></div>
        </div>
      </div>}
    </div>
  );
}

// A big box score in the Easy look: each club's passing, rushing, receiving and defense, the
// score up top, and (from a game you watched) every scoring play.
const BOX_CATS = [
  ["Passing", (s) => s.att, (s) => s.passYds || 0, [["C/A", (s) => `${s.comp || 0}/${s.att || 0}`], ["Yds", (s) => s.passYds || 0], ["TD", (s) => s.passTD || 0], ["Int", (s) => s.passInt || 0]], 2],
  ["Rushing", (s) => s.rushAtt, (s) => s.rushYds || 0, [["Car", (s) => s.rushAtt || 0], ["Yds", (s) => s.rushYds || 0], ["TD", (s) => s.rushTD || 0]], 3],
  ["Receiving", (s) => s.rec, (s) => s.recYds || 0, [["Rec", (s) => s.rec || 0], ["Yds", (s) => s.recYds || 0], ["TD", (s) => s.recTD || 0]], 4],
  ["Defense", (s) => s.tkl || s.sacks || s.ints || s.pd, (s) => (s.tkl || 0) + (s.ast || 0) + (s.sacks || 0) * 3 + (s.ints || 0) * 5, [["Tkl", (s) => (s.tkl || 0) + (s.ast || 0)], ["Sk", (s) => s.sacks || 0], ["Int", (s) => s.ints || 0]], 4],
  ["Kicking", (s) => s.fgA || s.xpA, (s) => (s.fgM || 0) * 3, [["FG", (s) => `${s.fgM || 0}/${s.fgA || 0}`], ["XP", (s) => `${s.xpM || 0}/${s.xpA || 0}`]], 1],
];
export function EasyBox({ home, away, hs, as, boxH, boxA, scoring = null, title = "Box score" }) {
  const INK = "#151515", narrow = MOBILE;
  const Mark = ({ children }) => <span style={{ fontFamily: 'Georgia, "Times New Roman", serif', fontWeight: 700, background: "#fff23a", padding: "1px 5px" }}>{children}</span>;
  const team = (t, box, pts) => (
    <div style={{ minWidth: 0 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 10, background: BLUE, padding: 4, boxShadow: "3px 3px 0 #0a1f6b" }}>
        <span style={{ background: t?.clr || "#222", padding: "4px 6px", lineHeight: 0 }}><PixelLogo ab={t?.ab} size={narrow ? 30 : 38} style={{ filter: "drop-shadow(2px 0 0 #fff) drop-shadow(-2px 0 0 #fff) drop-shadow(0 2px 0 #fff) drop-shadow(0 -2px 0 #fff)" }} /></span>
        <span style={{ ...H, fontSize: narrow ? 16 : 19, flex: 1 }}>{t?.city} {t?.name}</span>
        <span style={{ ...GOLD, fontSize: narrow ? 24 : 30, padding: "0 8px", textShadow: "2px 2px 0 #0a1f6b" }}>{pts}</span>
      </div>
      {BOX_CATS.map(([cat, has, key, cols, n]) => {
        const rows = Object.values(box || {}).filter((s) => has(s)).sort((a, b) => key(b) - key(a)).slice(0, n);
        if (!rows.length) return null;
        return (<div key={cat} style={{ marginTop: 10 }}>
          <div style={{ display: "flex", alignItems: "baseline", fontSize: 15 }}><span style={{ flex: 1 }}><Mark>{cat}</Mark></span>{cols.map(([l]) => <span key={l} style={{ width: narrow ? 40 : 52, textAlign: "right", fontFamily: SANS, fontWeight: 700, fontSize: 12, color: "#666" }}>{l}</span>)}</div>
          {rows.map((s, i) => <div key={i} style={{ display: "flex", alignItems: "center", padding: "4px 2px", borderBottom: "2px solid #e4e4dc" }}>
            <span style={{ flex: 1, minWidth: 0, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", fontFamily: SANS, fontWeight: 700, fontSize: 15, color: "#1a3fc4" }}>{s.name}<span style={{ color: "#777", fontWeight: 600, fontSize: 12 }}> {s.pos}</span></span>
            {cols.map(([l, f]) => <span key={l} style={{ width: narrow ? 40 : 52, textAlign: "right", fontFamily: SANS, fontWeight: 800, fontSize: 15, color: INK, fontVariantNumeric: "tabular-nums" }}>{f(s)}</span>)}
          </div>)}
        </div>);
      })}
    </div>);
  return (
    <div>
      <div style={{ fontSize: 17, marginBottom: 10 }}><Mark>{title}</Mark></div>
      <div style={{ display: "grid", gridTemplateColumns: narrow ? "1fr" : "1fr 1fr", gap: narrow ? 18 : 28 }}>{team(away, boxA, as)}{team(home, boxH, hs)}</div>
      {scoring?.length > 0 && <div style={{ marginTop: 16 }}>
        <Mark>Scoring</Mark>
        {scoring.map((e, i) => <div key={i} style={{ padding: "6px 2px", borderBottom: "2px solid #e4e4dc", fontFamily: 'Georgia, "Times New Roman", serif', fontSize: 15, lineHeight: 1.4 }}><b style={{ fontFamily: SANS, fontSize: 12, color: "#666", marginRight: 6 }}>Q{e.qtr}</b>{e.text}</div>)}
      </div>}
    </div>);
}
