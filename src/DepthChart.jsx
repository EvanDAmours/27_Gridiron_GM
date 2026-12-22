// The depth chart drawn on a field: every starter where he lines up, the offense in the personnel
// grouping you pick to look at (11, 12, 21...), the defense with its SAM, MIKE and WILL and the
// nickel back, and the kicker. Tap a spot to choose who starts there.
import React, { useState } from "react";
import { C, oC, pC, inkOn, Btn, Face, Segments, Sheet, Row, Chips, quietPill } from "./ui.jsx";
import { MOBILE } from "./mobile.js";
import { DL_SLOTS, slotKind, dlOvrAt, naturalDL, posTag, arrangeDL } from "./dline.js";

export { STARTERS, byDepth, depthOrderFor, depthSlots } from "./depth.js";
import { STARTERS as STARTERS0, depthOrderFor } from "./depth.js";
import { retRating } from "./special.js";
import { positionSnaps, snapBudget, SNAP_SLOTS } from "./snaps.js";
import { SplitBars, PhoneSnaps, snapColor } from "./SnapBars.jsx";
import { ROLE_SLOTS, roleOvr, naturalRole, ROLE_WANTS, ROLE_NAME, roleKind, arrangeRoles } from "./roles.js";
import { pickFB } from "./gamesim.js";
import { viewFor, DEF_SETS } from "./personnel.js";
import { SPEC_ROLES, SPEC_KEYS, isSpec, specFit, resolveSpecs } from "./specialists.js";
import DepthDesk from "./DepthDesk.jsx";
import { NameTags, isRookie } from "./PlayerTags.jsx";
import { devOf } from "./scouting.js";

// The field view opens on what your team lines up in most (viewFor) and keeps the grouping you
// last looked at until you change your identity or lean in Strategy.
let VIEW = { key: null, form: "11", pkg: "nickel" };
// open the depth chart on a side (the list view's Specialists tab sends you to the field's)
let SIDE0 = null;
export const openDepthSide = (k) => { SIDE0 = k; };

// Kick and punt returners: any receiver, back or defensive back, rated as a returner.
const RET = { KR: "kick returner", PR: "punt returner" };
const POS_TITLE = { QB: "Quarterbacks", RB: "Running backs", WR: "Wide receivers", TE: "Tight ends", LT: "Left tackle", LG: "Left guard", C: "Center", RG: "Right guard", RT: "Right tackle", DL: "Defensive line", LB: "Linebackers", CB: "Cornerbacks", S: "Safeties" };
const STARTERS = { ...STARTERS0, KR: 1, PR: 1, ...Object.fromEntries(SPEC_KEYS.map((k) => [k, 1])) };
// Situational specialists (specialists.js): one man each, rated for the job (no snap sliders: the
// downs he plays decide his snaps)
const SPEC_TAG = { PWHB: "PWHB", RB3D: "3DRB", RLE: "RLE", RDT: "RDT", RRE: "RRE", SUBLB: "SUBLB" };
const single = (pos) => !!RET[pos] || isSpec(pos);
const shown = (p, pos) => (RET[pos] ? retRating(p) : isSpec(pos) ? specFit(p, pos) : p.ovr);
const colorOf = (pos) => pC(pos === "KR" || pos === "PR" ? "WR" : SPEC_ROLES[pos]?.pos || pos);

// Spots on the field (x, y in % of the field). Offense drives up the screen; the defense faces it.
// A spot (circle, badge and name) is about 68px tall, so spots in the same column sit at least
// 17% apart and keep clear of the edges; every grouping and package is laid out that way.
const LINE = [["LT", 0, 33, 36], ["LG", 0, 41.5, 36], ["C", 0, 50, 36], ["RG", 0, 58.5, 36], ["RT", 0, 67, 36]];
// The offense in each personnel grouping (FB: the back the fullback role goes to).
const FORMS = {
  11: [["WR", 0, 5, 36], ["TE", 0, 77, 37], ["WR", 2, 86, 53], ["WR", 1, 95, 36], ["QB", 0, 50, 55], ["RB", 0, 63, 55]],
  12: [["WR", 0, 5, 36], ["TE", 1, 23, 37], ["TE", 0, 77, 37], ["WR", 1, 95, 36], ["QB", 0, 50, 55], ["RB", 0, 63, 55]],
  21: [["WR", 0, 5, 36], ["TE", 0, 77, 37], ["WR", 1, 95, 36], ["QB", 0, 50, 54], ["FB", 0, 40, 71], ["RB", 0, 50, 88]],
  10: [["WR", 0, 5, 36], ["WR", 3, 15, 53], ["WR", 2, 85, 53], ["WR", 1, 95, 36], ["QB", 0, 50, 55], ["RB", 0, 63, 55]],
  13: [["WR", 0, 5, 36], ["TE", 1, 23, 37], ["TE", 0, 77, 37], ["TE", 2, 86, 53], ["QB", 0, 50, 55], ["RB", 0, 63, 55]],
};
// The defense in each package: base (3 linebackers), nickel (the SAM off, a nickel back on), dime
// (one linebacker, two extra defensive backs). The front four, the outside corners and the safeties
// are the same in all three.
const DEF_CORE = [["CB", 0, 6, 62], ["DL", 0, 35, 62], ["DL", 1, 45, 62], ["DL", 2, 55, 62], ["DL", 3, 65, 62], ["CB", 1, 94, 62], ["S", 0, 46, 13], ["S", 1, 74, 27]]; // FS deep in the middle, SS rolled down on the strong (SAM) side
const DEF_FORMS = {
  base: [["LB", 0, 70, 39], ["LB", 1, 50, 37], ["LB", 2, 30, 39]],
  nickel: [["LB", 1, 58, 38], ["LB", 2, 38, 38], ["CB", 2, 82, 44]],
  dime: [["LB", 1, 50, 38], ["CB", 2, 82, 44], ["CB", 3, 18, 44]],
};
const SETS = {
  offense: { label: "Offense", los: 36, spots: [...FORMS[11], ...LINE] },
  defense: { label: "Defense", los: 62, spots: [...DEF_CORE, ...DEF_FORMS.base, ["CB", 2, 82, 44]] },
  // (a phone, which shows only the rows in use, stands the kickers and returners closer to the ball)
  special: { label: "Special teams", short: "Special", los: 46, spots: MOBILE ? [["K", 0, 40, 66], ["P", 0, 60, 66], ["KR", 0, 35, 24], ["PR", 0, 65, 24]] : [["K", 0, 40, 70], ["P", 0, 60, 70], ["KR", 0, 35, 18], ["PR", 0, 65, 18]] },
  // the rush package and the sub linebacker over the ball, the specialist backs behind it
  specialists: { label: "Specialists", short: "Subs", los: 50, spots: [["SUBLB", 0, 50, 14], ["RLE", 0, 22, 38], ["RDT", 0, 50, 38], ["RRE", 0, 78, 38], ["PWHB", 0, 35, 76], ["RB3D", 0, 65, 76]] },
};

// "Michael Schmidt Jr" -> "Schmidt": the name that fits under a spot
// "John Michael Schmitz Jr" -> "Schmitz", but "Amon-Ra St. Brown" -> "St. Brown"
const lastName = (n) => { const w = String(n || "").split(" ").filter((x) => !/^(jr\.?|sr\.?|ii|iii|iv|v)$/i.test(x)); if (w.length < 2) return w[0] || ""; const k = w.length - 2; return k >= 1 && /^(st\.?|de|del|la|le|van|von|da|di)$/i.test(w[k]) ? w.slice(k).join(" ") : w[w.length - 1]; };
const narrow = () => typeof window !== "undefined" && window.innerWidth < 700;
// Phones show only the rows the spots use (an offense lines up in the top half of the field), so
// the field isn't half empty grass. The rows stand a little further apart than on the old full
// field, so a spot's name never runs under the circle of the spot below it.
const cropOf = (spots) => { if (!MOBILE) return [0, 100]; const ys = spots.map((s) => s[3]); return [Math.max(0, Math.min(...ys) - 16), Math.min(100, Math.max(...ys) + 16)]; };
function Field({ los, crop = [0, 100], children }) {
  const [y0, y1] = crop, at = (y) => ((y - y0) / (y1 - y0)) * 100;
  const lines = [];
  for (let i = 0; i <= 10; i++) { const t = at(i * 10); if (t < 0 || t > 100) continue; lines.push(<div key={i} style={{ position: "absolute", left: 0, right: 0, top: `${t}%`, borderTop: `1px solid rgba(255,255,255,${MOBILE ? (i % 2 ? 0.08 : 0.16) : i % 2 ? 0.03 : 0.07})` }} />); }
  return (
    <div style={{ overflowX: "auto" }}>
      <div style={{ position: "relative", width: "100%", maxWidth: MOBILE ? 540 : "none", margin: "0 auto", minWidth: narrow() ? 340 : 0, aspectRatio: MOBILE ? `1 / ${(1.05 * (y1 - y0)) / 100}` : narrow() ? "1 / 1.08" : "16 / 8.6", borderRadius: MOBILE ? 10 : 16, overflow: "hidden", border: "1px solid #14532d2e", background: MOBILE ? "repeating-linear-gradient(180deg,#166534 0 10%,#15803d 10% 20%)" : "radial-gradient(ellipse at 50% 40%,#166534,#0f3a22 75%)" }}>
        {lines}
        {[25, 75].map((x) => <div key={x} style={{ position: "absolute", top: 0, bottom: 0, left: `${x}%`, borderLeft: "2px dashed rgba(255,255,255,0.12)" }} />)}
        <div title="Line of scrimmage" style={{ position: "absolute", left: 0, right: 0, top: `${at(los + 4.5)}%`, borderTop: "2px solid #60a5fa" }} />
        {children}
      </div>
    </div>
  );
}

// The name of a spot: LE/DT1, SAM/MIKE/WILL, CB1/CB2/NB, X/Z/SLOT, else WR4, TE2...
export const spotName = (pos, idx) => (SPEC_TAG[pos] ? SPEC_TAG[pos] : pos === "DL" && idx < 4 ? DL_SLOTS[idx] : ROLE_SLOTS[pos]?.[idx] ? ROLE_SLOTS[pos][idx] : pos === "FB" ? "FB" : STARTERS[pos] > 1 || idx > 0 ? `${pos}${idx + 1}` : pos);
// His rating at a spot: linemen as edge or tackle, linebackers, corners and receivers at their role.
export const spotOvr = (p, pos, idx) => (!p ? null : pos === "DL" && idx < 4 ? dlOvrAt(p, slotKind(idx)) : ROLE_SLOTS[pos]?.[idx] ? roleOvr(p, ROLE_SLOTS[pos][idx]) : single(pos) ? shown(p, pos) : p.ovr);
// a small mark on a phone spot for a standout development trait (the menu spells it out)
const DEV_DOT = { generational: "#f472b6", superstar: "#f5c542", star: "#60a5fa", late: "#c4b5fd" };
function Spot({ p: p0, pos, idx, x, y, on, onClick, share, yr }) {
  const sm = narrow();
  if (!MOBILE && !sm) return <WideSpot p={p0} pos={pos} idx={idx} x={x} y={y} on={on} onClick={onClick} share={share} />;
  const label = spotName(pos, idx);
  const p = p0 ? { ...p0, ovr: spotOvr(p0, pos, idx) } : p0;
  return (
    <button onClick={onClick} title={p ? `${label}: ${p.name} (${p.ovr})` : `${label}: empty`} style={{ position: "absolute", left: `${x}%`, top: `${y}%`, transform: "translate(-50%,-50%)", display: "flex", flexDirection: "column", alignItems: "center", gap: 2, background: "transparent", border: 0, cursor: "pointer", padding: 0, width: sm ? (["LT", "LG", "C", "RG", "RT", "DL"].includes(pos) ? 52 : MOBILE ? 74 : 62) : 70 }}>
      <span style={{ width: sm ? 30 : 36, height: sm ? 30 : 36, borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", background: p ? "#0b1220" : "#0b122099", border: `3px solid ${on ? "#facc15" : p?.injured ? C.rd : colorOf(pos)}`, boxShadow: on ? "0 0 0 3px #facc1566" : "0 2px 6px #0008", color: p ? oC(p.ovr) : C.mt, fontWeight: 900, fontSize: sm ? 12 : 14 }}>{p ? p.ovr : "—"}</span>
      {p && isRookie(p0, yr) && <span title="Rookie" aria-label="Rookie" style={{ position: "absolute", top: -3, left: "50%", marginLeft: sm ? -20 : -23, width: 13, height: 13, borderRadius: "50%", background: "#0b0f17", border: "1.5px solid #fbbf24", color: "#fbbf24", fontSize: 8, fontWeight: 900, lineHeight: "10px", textAlign: "center" }}>R</span>}
      {p && DEV_DOT[devOf(p0)] && <span title={`${devOf(p0)} development`} style={{ position: "absolute", top: -2, left: "50%", marginLeft: sm ? 9 : 12, width: 10, height: 10, borderRadius: "50%", background: DEV_DOT[devOf(p0)], border: "1.5px solid #0b0f17" }} />}
      <span style={{ fontSize: 12, fontWeight: 800, color: inkOn(colorOf(pos)), background: colorOf(pos), borderRadius: 3, padding: "0 4px", lineHeight: "15px" }}>{label}</span>
      {!(sm && ["LT", "LG", "C", "RG", "RT", "DL"].includes(pos)) && <span style={{ fontSize: 12, fontWeight: 700, color: "#fff", textShadow: "0 1px 2px #000", maxWidth: MOBILE ? 72 : sm ? 62 : ["LT", "LG", "C", "RG", "RT"].includes(pos) ? 46 : 70, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{p ? lastName(p.name) : "Empty"}</span>}
    </button>
  );
}

// A spot on the desktop field: his rating in a ring that fills with his share of the snaps, the
// spot's badge, and his last name in full.
function WideSpot({ p: p0, pos, idx, x, y, on, onClick, share }) {
  const label = spotName(pos, idx);
  const p = p0 ? { ...p0, ovr: spotOvr(p0, pos, idx) } : p0;
  const r = 24, c = 2 * Math.PI * r, v = share == null ? 100 : share;
  const ol = ["LT", "LG", "C", "RG", "RT"].includes(pos);
  return (
    <button onClick={onClick} title={p ? `${label}: ${p.name} (${p.ovr})${share != null ? ` · ${share}% of the snaps` : ""}` : `${label}: empty`} style={{ position: "absolute", left: `${x}%`, top: `${y}%`, transform: "translate(-50%,-50%)", display: "flex", flexDirection: "column", alignItems: "center", gap: 3, background: "transparent", border: 0, cursor: "pointer", padding: 0, width: ol ? 84 : 110 }}>
      <svg width="56" height="56" viewBox="0 0 56 56" style={{ filter: "drop-shadow(0 2px 6px #0009)" }}>
        <circle cx="28" cy="28" r={r} fill="#0b1220" stroke="#ffffff1f" strokeWidth="4" />
        {p && <circle cx="28" cy="28" r={r} fill="none" stroke={on ? "#facc15" : "#22c55e"} strokeWidth="4" strokeLinecap="round" strokeDasharray={`${(c * v) / 100} ${c}`} transform="rotate(-90 28 28)" />}
        <text x="28" y="33.5" textAnchor="middle" fontWeight="900" fontSize="17" fill={p ? oC(p.ovr) : C.mt}>{p ? p.ovr : "—"}</text>
      </svg>
      <span style={{ fontSize: 10, fontWeight: 900, color: "#fff", background: colorOf(pos), borderRadius: 4, padding: "0 5px", lineHeight: "15px" }}>{label}</span>
      <span style={{ fontSize: ol ? 12 : 13, fontWeight: 800, color: "#fff", textShadow: "0 1px 3px #000", whiteSpace: "nowrap" }}>{p ? lastName(p.name) : "Empty"}</span>
    </button>
  );
}

// Tackles and guards play either side: LT and RT share one pool, LG and RG another.
export const PARTNER = { LT: "RT", RT: "LT", LG: "RG", RG: "LG" };

// Corners and safeties can change position: a corner listed under a safety spot moves to safety
// (his rating is re-figured for the new spot) and starts there.
// Players from these positions can be moved into a spot (re-rated for it): corners and safeties,
// and tackles, guards and centers along the line (left/right swaps go through PARTNER instead).
const CROSS = { CB: ["S"], S: ["CB"], LT: ["LG", "RG", "C"], RT: ["LG", "RG", "C"], LG: ["LT", "RT", "C"], RG: ["LT", "RT", "C"], C: ["LG", "RG", "LT", "RT"] };

export default function DepthChart({ roster, depthOrder, setDepthOrder, setSel, onAutoFill, setPositions, snaps, setSnaps, onMovePos, previewPos, gamePlan, shape, personnel, team, onList, viewToggle, locks, setLocks, yr }) {
  const leanKey = `${team?.personnel || "auto"}|${team?.defPkg || "auto"}|${team?.coach?.oc?.scheme}|${team?.coach?.dc?.scheme}`;
  if (VIEW.key !== leanKey) VIEW = { key: leanKey, ...viewFor(team) };
  const [side, setSide] = useState(() => { const k = SIDE0 || "offense"; SIDE0 = null; return k; });
  const [pick, setPick] = useState(null); // [pos, idx]
  const [opts, setOpts] = useState(false); // phones: the ⋯ sheet (auto-fill, formation, game plan)
  const [swapSel, setSwapSel] = useState(null); // phones: the player you tapped first (tap another to swap them)
  const [form, setForm0] = useState(VIEW.form);
  const setForm = (k) => { VIEW.form = k; setForm0(k); }; // the personnel grouping the offense field shows
  const set0 = SETS[side] || SETS.offense;
  const [pkg, setPkg0] = useState(VIEW.pkg);
  const setPkg = (k) => { VIEW.pkg = k; setPkg0(k); };
  // you changed your identity or lean in Strategy (or a coordinator changed): show that
  const [vk, setVk] = useState(leanKey);
  if (vk !== leanKey) { setVk(leanKey); setForm0(VIEW.form); setPkg0(VIEW.pkg); } // the package the defense field shows
  const set = side === "offense" ? { ...set0, spots: [...FORMS[form], ...LINE] } : side === "defense" ? { ...set0, spots: [...DEF_CORE, ...DEF_FORMS[pkg]] } : set0;
  // snap shares at a position, the way game day will hand them out (your personnel decides the shape)
  const shares = (pos) => positionSnaps(pos, depthList(pos).filter((p) => !p.injured), snaps || {}, shape);
  const resetShares = (pos) => clearSnaps(pos);
  const sidePositions = [...new Set(set.spots.map(([pos]) => (pos === "FB" ? "RB" : pos)))];
  const order0 = (pos) => depthOrderFor(roster, depthOrder, pos, snaps);
  // who actually comes on for whom (specialists.js), the way game day will play it
  const specNow = side === "specialists" ? (() => { const healthy = roster.filter((p) => !p.injured), o = (pos) => depthOrderFor(healthy, depthOrder, pos, snaps), r = resolveSpecs(o, o);
    const m = { PWHB: r.PWHB && [r.PWHB, r.rb1], RB3D: r.RB3D && [r.RB3D, r.rb1], SUBLB: r.subLB.nickel || r.subLB.dime, cur: r.cur };
    for (const [on, off, role] of r.rush) m[role] = [on, off];
    return m; })() : null;
  // who's out there for a specialist role on game day: the specialist, or the starter who stays on
  const specOn = (pos) => specNow?.[pos]?.[0] || specNow?.cur?.[pos] || null;
  // the fullback spot shows the back the 21 grouping would use
  const order = (pos) => { if (pos !== "FB") return order0(pos); const rb = order0("RB"), fb = pickFB(rb.slice(1)); return fb ? [fb] : []; };
  // The pick list keeps the depth chart's order while you drag a snap slider (the list view does the
  // same): ordered by snaps, the rows re-sorted under your finger and the slider jumped to someone else.
  const depthList = (pos) => depthOrderFor(roster, depthOrder, pos);
  // Choosing a starter here is your call: it clears snap shares you set at that position, so
  // the new order takes over.
  const clearSnaps = (...ps) => setSnaps && setSnaps((s) => { const n = { ...s }; for (const pos of ps) for (const p of roster) if (p.pos === pos) delete n[p.id]; return n; });
  // A swap moves only the two players: the one coming in takes over the spot's snap share you set
  // (and the one going out takes his), and everyone else at the position keeps his.
  const place = (pos, idx, player) => {
    const ids = order(pos).map((p) => p.id);
    const from = ids.indexOf(player.id);
    const other = ids[idx];
    [ids[idx], ids[from]] = [ids[from], ids[idx]];
    setDepthOrder((d) => ({ ...d, [pos]: ids }));
    if (setSnaps && other != null && other !== player.id) setSnaps((s0) => {
      const s = { ...(s0 || {}) }, a = s[player.id], b = s[other];
      delete s[player.id]; delete s[other];
      if (b != null) s[player.id] = b;
      if (a != null) s[other] = a;
      return s;
    });
  };
  // Start a lineman from the other side here: he flips over, and the starter he
  // replaces takes his old spot on the other side.
  const switchSide = (pos, player) => {
    const other = PARTNER[pos];
    const cur = order(pos)[0];
    const here = order(pos).map((p) => p.id).filter((id) => id !== cur?.id);
    const there = order(other).map((p) => (p.id === player.id ? cur?.id : p.id)).filter(Boolean);
    setPositions({ [player.id]: pos, ...(cur ? { [cur.id]: other } : {}) });
    setDepthOrder((d) => ({ ...d, [pos]: [player.id, ...here], [other]: there }));
    clearSnaps(pos, other);
  };
  // Move a corner to safety (or back) and start him at this spot.
  const moveIn = (pos, idx, player) => {
    const from = player.pos;
    onMovePos(player.id, pos);
    const ids = order(pos).map((p) => p.id);
    ids.splice(Math.min(idx, ids.length), 0, player.id);
    setDepthOrder((d) => ({ ...d, [pos]: ids, [from]: (d[from] || []).filter((id) => id !== player.id) }));
    clearSnaps(pos, from);
  };
  const rowLabel = (pos, i) => (isSpec(pos) ? SPEC_TAG[pos] : pos === "DL" && i < 4 ? DL_SLOTS[i] : ROLE_SLOTS[pos]?.[i] ? ROLE_SLOTS[pos][i] : i < STARTERS[pos] ? (STARTERS[pos] > 1 ? `${pos}${i + 1}` : `${pos}1`) : `${pos} #${i + 1}`);
  // Everyone who could line up here: for tackles and guards, both sides of the line.
  // who starts on game day (snap shares included), for the row labels
  const fieldOrder = (at) => order(at).filter((p) => !p.injured);
  // The spot you opened stays the spot while the menu is open: its role (SLOT, LE...) is fixed when
  // you open it, and so is the order of the rows, so changing snaps never retitles the menu or
  // slides a row out from under the pointer. pick[2] marks one opening (a fresh one re-reads).
  const pickedRef = React.useRef(null);
  if (!pick) pickedRef.current = null;
  else if (!pickedRef.current || pickedRef.current.key !== `${pick[0]}:${pick[2] ?? pick[1]}`) {
    const id0 = isSpec(pick[0]) ? specOn(pick[0])?.id : order(pick[0])[pick[1]]?.id;
    const i0 = fieldOrder(pick[0]).findIndex((p) => p.id === id0);
    pickedRef.current = { key: `${pick[0]}:${pick[2] ?? pick[1]}`, id: id0, role: i0 >= 0 ? i0 : pick[1], rows: null };
  }
  // "Here": whoever plays the opened spot now
  const pickedId = !pick ? undefined : isSpec(pick[0]) ? specOn(pick[0])?.id : single(pick[0]) ? pickedRef.current?.id : fieldOrder(pick[0])[pickedRef.current?.role]?.id ?? pickedRef.current?.id;
  const startsNow = (at) => new Set(isSpec(at) ? [specOn(at)?.id] : fieldOrder(at).slice(0, STARTERS[at] || 1).map((p) => p.id));
  // the spot you opened, by role (the injured are off the field, so it's counted among the healthy)
  const pickRole = pick ? pickedRef.current?.role ?? pick[1] : 0;
  // the rows in the order they had when the menu opened (new ones go last); each keeps its own index
  const freezeRows = (list) => { const r = pickedRef.current; if (!r) return list; const k = (c) => `${c.at}:${c.p.id}:${c.move ? "m" : c.wide ? "w" : c.back ? "b" : ""}`; if (!r.rows) r.rows = list.map(k); const n = new Map(r.rows.map((x, j) => [x, j])); return [...list].sort((a, b) => (n.get(k(a)) ?? 1e9) - (n.get(k(b)) ?? 1e9)); };
  const chosen = pick && freezeRows([...(single(pick[0]) ? depthList(pick[0]) : [...fieldOrder(pick[0]), ...depthList(pick[0]).filter((p) => p.injured)]).map((p, i) => ({ p, at: pick[0], i })), ...(PARTNER[pick[0]] && setPositions ? order(PARTNER[pick[0]]).map((p, i) => ({ p, at: PARTNER[pick[0]], i })) : []),
    ...(CROSS[pick[0]] && onMovePos ? CROSS[pick[0]].flatMap((x) => order(x).map((p, i) => ({ p, at: x, i, move: true }))) : []),
    // tight ends can split out to receiver (and come back): a lineup choice, not a position change
    ...(pick[0] === "WR" ? order0("TE").map((p, i) => ({ p, at: "TE", i, wide: true })) : []),
    ...(pick[0] === "TE" ? order0("WR").filter((p) => p.pos === "TE").map((p) => ({ p, at: "WR", i: order0("WR").indexOf(p), back: true })) : [])]);
  // Split a tight end out to this receiver spot; the receiver there moves down one.
  const splitOut = (idx, player) => {
    const ids = order0("WR").map((p) => p.id);
    ids.splice(Math.min(idx, ids.length), 0, player.id);
    setDepthOrder((d) => ({ ...d, WR: ids, TE: (d.TE || []).filter((id) => id !== player.id) }));
    clearSnaps("WR", "TE");
  };
  // Bring a split-out tight end back to the tight end spot.
  const backToTE = (idx, player) => {
    const ids = order0("TE").map((p) => p.id);
    ids.splice(Math.min(idx, ids.length), 0, player.id);
    setDepthOrder((d) => ({ ...d, WR: order0("WR").map((p) => p.id).filter((id) => id !== player.id), TE: ids }));
    clearSnaps("WR", "TE");
  };
  // the specialists at a position (desktop panel): who comes on in which situation
  const situations = (pos) => {
    if (!["RB", "DL", "LB"].includes(pos)) return [];
    const healthy = roster.filter((p) => !p.injured), o = (x) => depthOrderFor(healthy, depthOrder, x, snaps), r = resolveSpecs(o, o);
    if (pos === "RB") return r.rb1 ? [["Short yardage", (r.PWHB || r.rb1).name], ["3rd down", (r.RB3D || r.rb1).name]] : [];
    if (pos === "DL") return r.rush.length ? r.rush.map(([on, off, role]) => [`Pass rush (${SPEC_TAG[role]})`, `${on.name} for ${lastName(off.name)}`]) : [["Pass rush", "The starters stay on"]];
    const s = r.subLB.nickel || r.subLB.dime;
    return [["Sub linebacker", s ? `${s[0].name} for ${lastName(s[1].name)}` : "The starters stay on"]];
  };
  // desktop: the field fills the screen and the menu opens beside the player (DepthDesk.jsx)
  if (!MOBILE && !narrow()) return <DepthDesk api={{ roster, side, setSide, pick, setPick, form, setForm, pkg, setPkg, order, order0, depthList, fieldOrder, shares, pickedId, pickRole, chosen, place, switchSide, moveIn, splitOut, backToTE, situations, specOn, specNow, snaps, setSnaps, shape, setSel, onAutoFill, viewToggle, gamePlan, personnel, team, depthOrder, setDepthOrder, resetShares, previewPos, single, shown, lastName, spotName, spotOvr, STARTERS, locks, setLocks, yr, defLean: team ? (DEF_SETS.find((d) => d.key === (team.defPkg || "auto")) || DEF_SETS[0]).label : null }} />;
  const pickView = pick ? (
            <>
              <div style={{ fontSize: 16, fontWeight: 900, marginBottom: 6 }}>{spotName(pick[0], pickRole)} <span style={{ fontSize: 12, color: C.mt, fontWeight: 600 }}>· {pick[0] === "DL" ? (slotKind(pickRole) === "EDGE" ? "edge rusher" : "defensive tackle") : ROLE_SLOTS[pick[0]]?.[pickRole] ? ROLE_NAME[ROLE_SLOTS[pick[0]][pickRole]] : SPEC_ROLES[pick[0]] ? SPEC_ROLES[pick[0]].label.toLowerCase() : RET[pick[0]] ? RET[pick[0]] : `${STARTERS[pick[0]]} starter${STARTERS[pick[0]] > 1 ? "s" : ""}`}</span></div>
              {MOBILE && ROLE_SLOTS[pick[0]]?.[pickRole] && <div style={{ fontSize: 12, color: "#cbd5e1", background: C.bg, borderRadius: 6, padding: "5px 8px", marginBottom: 6, lineHeight: 1.4 }}><b style={{ color: C.gd }}>Wants:</b> {ROLE_WANTS[roleKind(ROLE_SLOTS[pick[0]][pickRole])]} The number is each player's rating here (his natural rating after the slash; ★ = his natural role).{pick[0] === "LB" && pickRole === 0 ? " Plays in base only (against two tight ends or a fullback)." : pick[0] === "CB" && pickRole === 2 ? " Plays in nickel and dime: most of the snaps in today's NFL." : pick[0] === "CB" && pickRole === 0 ? " Follows the other team's best outside receiver." : ""}</div>}
              {SPEC_ROLES[pick[0]] && <div style={{ fontSize: 12, color: "#cbd5e1", background: C.bg, borderRadius: 6, padding: "5px 8px", marginBottom: 6, lineHeight: 1.4 }}><b style={{ color: C.gd }}>{SPEC_ROLES[pick[0]].when}.</b> {SPEC_ROLES[pick[0]].wants} The number is each player's fit for the job. {(depthOrder || {})[pick[0]]?.length ? <button onClick={() => setDepthOrder((d) => { const n = { ...d }; delete n[pick[0]]; return n; })} style={{ background: "transparent", border: 0, color: "#7dd3fc", fontSize: 12, cursor: "pointer", padding: 0 }}>Leave it to the staff</button> : <span style={{ color: C.mt }}>The staff picks now (only someone clearly better at it than the starter).</span>}</div>}
              {!chosen.length && <div style={{ color: C.mt, fontSize: 13 }}>Nobody on the roster plays {SPEC_ROLES[pick[0]]?.pos || pick[0]}.</div>}
              {/* snap shares: one bar per spot on the field, split between who plays it (SnapBars.jsx) */}
              {!single(pick[0]) && setSnaps && depthList(pick[0]).some((p) => !p.injured) && <div style={{ background: C.bg, borderRadius: 12, padding: "8px 10px", margin: "0 0 8px" }}>
                <div style={{ display: "flex", alignItems: "baseline", gap: 8, flexWrap: "wrap" }}><b style={{ fontSize: MOBILE ? 15 : 13 }}>Snap shares</b><span style={{ fontSize: 12, color: C.mt }}>{MOBILE ? "5 snaps a tap; the others adjust, locked players stay put" : "drag a line to trade snaps"}</span></div>
                {/* phones: big steppers and locks, no dragging (SnapBars.jsx PhoneSnaps); desktop: the split bars */}
                {MOBILE ? <PhoneSnaps pos={pick[0]} players={order(pick[0])} overrides={snaps || {}} shape={shape} onChange={(next) => setSnaps(next)} laneName={(k) => spotName(pick[0], k)} locks={locks} setLocks={setLocks} onReset={() => resetShares(pick[0])} />
                  : <SplitBars pos={pick[0]} players={order(pick[0])} overrides={snaps || {}} shape={shape} mobile={MOBILE} onChange={(next) => setSnaps(next)} laneName={(k) => spotName(pick[0], k)} />}
              </div>}
              <div style={{ display: "flex", alignItems: "center", gap: 8, margin: "0 0 6px", flexWrap: "wrap" }}>
                <button onClick={() => setPick(null)} style={{ background: "transparent", border: 0, color: "#7dd3fc", fontSize: 13, cursor: "pointer", padding: 0 }}>← All positions</button>
                {!MOBILE && !single(pick[0]) && setSnaps && order(pick[0]).some((p) => snaps?.[p.id] != null) && <button onClick={() => resetShares(pick[0])} style={{ background: "transparent", border: "1px solid #ffffff10", color: "#cbd5e1", borderRadius: 6, padding: "2px 8px", fontSize: 12, cursor: "pointer" }}>Reset snaps to auto</button>}
                <details style={{ marginLeft: "auto", fontSize: 12, color: C.mt }}><summary style={{ cursor: "pointer", color: "#94a3b8" }}>How this works</summary><div style={{ marginTop: 4, maxWidth: 420 }}>
              {!MOBILE && ROLE_SLOTS[pick[0]]?.[pickRole] && <div style={{ marginBottom: 4 }}><b style={{ color: C.gd }}>{spotName(pick[0], pickRole)} wants:</b> {ROLE_WANTS[roleKind(ROLE_SLOTS[pick[0]][pickRole])]} The number is each player's rating here (his natural rating after the slash; ★ = his natural role).</div>}
              {PARTNER[pick[0]] && setPositions && <div style={{ marginBottom: 4 }}>Tackles and guards play either side. Starting a {PARTNER[pick[0]]} here swaps the two.</div>}
              {RET[pick[0]] && <div style={{ marginBottom: 4 }}>Any receiver, back or defensive back can return. The number is his return rating (speed, acceleration, agility and a knack for it). A great returner flips field position and breaks a long one now and then, and it doesn't have to be a starter: a fast backup is a weapon here.</div>}
              {pick[0] === "DL" && <div style={{ marginBottom: 4 }}>Any lineman can play {slotKind(pickRole) === "EDGE" ? "edge" : "tackle"} here. The number is his rating at this spot; edge rushers lose some inside and run stuffers lose some outside (his natural rating after the slash).</div>}
              {CROSS[pick[0]] && onMovePos && <div style={{ marginBottom: 4 }}>{["CB", "S"].includes(pick[0]) ? "Corners and safeties can switch." : "Linemen can move along the line."} Moving a player here changes his position; the Move button shows his rating at {pick[0]}. Moving him back restores his old rating.</div>}
                  {!single(pick[0]) && setSnaps && <div>Snap shares fill by depth on their own. Each bar is one spot on the field: drag the line between two players to trade snaps between them (the position's total never changes). "Rotate in" brings a bench player into the last spot. Reset hands it back to the staff.</div>}
                </div></details>
              </div>
              {chosen.map(({ p, at, i, move, wide, back }) => {
                const here = at === pick[0] && p.id === pickedId;
                const starter = startsNow(at).has(p.id);
                return (
                  <React.Fragment key={`${at}${p.id}`}>
                  <div style={{ display: "flex", alignItems: "center", gap: 7, padding: MOBILE ? "4px 4px" : "7px 4px", borderBottom: `1px solid ${C.bd}`, background: here ? "#facc1514" : "transparent", flexWrap: MOBILE ? "wrap" : "nowrap" }}>
                    {!MOBILE && !single(pick[0]) && <span style={{ width: 4, height: 30, borderRadius: 2, flexShrink: 0, background: (at === pick[0] && (shares(pick[0])[p.id] || 0) > 0 && snapColor(order(pick[0]), p.id)) || "transparent" }} />}
                    <span style={{ width: MOBILE ? 40 : 36, flexShrink: 0, fontSize: 12, fontWeight: 800, color: starter ? C.gn : C.mt }}>{at === pick[0] && !single(at) ? (p.injured ? "OUT" : starter ? spotName(at, i) : `#${i + 1}`) : at === pick[0] && !starter ? `#${i + 1}` : rowLabel(at, i)}</span>
                    <Face s={p.face} sz={22} />
                    <div style={{ flex: 1, minWidth: MOBILE ? 120 : 0 }}>
                      <div style={{ display: "flex", alignItems: "center", minWidth: 0 }}><span style={{ fontSize: 14, fontWeight: 700, cursor: "pointer", lineHeight: 1.25, minWidth: 0, ...(MOBILE ? { whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" } : {}) }} onClick={() => setSel(p)}>{p.name}</span><NameTags p={p} yr={yr} /></div>
                      <div style={{ fontSize: 11, color: C.mt }}>{single(pick[0]) && <b style={{ marginRight: 4 }}>{posTag(p)} {p.ovr}</b>}{!RET[pick[0]] && p.pos === "TE" && pick[0] === "WR" && <b style={{ color: "#67e8f9", marginRight: 4 }}>TE {p.ovr}{at === "WR" ? " · split out" : ""}</b>}{back && <b style={{ color: "#67e8f9", marginRight: 4 }}>playing WR</b>}{p.pos === "DL" && <b style={{ color: naturalDL(p) === "DT" ? "#fb923c" : "#f472b6", marginRight: 4 }}>{naturalDL(p)}</b>}{ROLE_SLOTS[p.pos] && p.posAttrs && <b style={{ color: "#a5b4fc", marginRight: 4 }}>{({ OUT: "OUTSIDE", NB: "NICKEL" })[naturalRole(p)] || naturalRole(p)}{ROLE_SLOTS[pick[0]]?.[pick[1]] && roleKind(ROLE_SLOTS[pick[0]][pick[1]]) === naturalRole(p) ? " ★" : ""}</b>}Age {p.age}{p.injured ? <span style={{ color: C.rd, fontWeight: 700 }}> · injured</span> : ""}</div>
                    </div>
                    {(() => { const v = (p.pos === pick[0] || (pick[0] === "WR" && p.pos === "TE" && !back)) && (pick[0] === "DL" || ROLE_SLOTS[pick[0]]) ? spotOvr(p, pick[0], pickRole) : shown(p, pick[0]); return <b title={RET[pick[0]] ? `Return rating (${posTag(p)} ${p.ovr} OVR)` : isSpec(pick[0]) ? `Fit as ${SPEC_ROLES[pick[0]].label.toLowerCase()} (${posTag(p)} ${p.ovr} OVR)` : v !== p.ovr ? `${p.ovr} at his natural spot` : undefined} style={{ fontSize: 16, color: oC(v), minWidth: 26, textAlign: "right" }}>{v}{v !== p.ovr && !single(pick[0]) && <span style={{ fontSize: 10, color: C.mt, fontWeight: 600 }}> /{p.ovr}</span>}</b>; })()}
                    {at === pick[0] && !single(pick[0]) && setSnaps && !p.injured && (() => { const v = shares(pick[0])[p.id] ?? 0; return <span title="Snap share (set it with the bars above)" style={{ fontSize: 12, fontWeight: 800, minWidth: 38, textAlign: "right", color: v ? (snaps?.[p.id] != null ? "#fde68a" : "#cbd5e1") : C.mt }}>{v}%</span>; })()}
                    {wide ? <Btn onClick={() => splitOut(pick[1], p)} bg="#0e7490" c="#cffafe" style={{ fontSize: 11, padding: "3px 6px", width: 56 }} title={`Split him out wide: ${spotOvr(p, "WR", pick[1])} at ${spotName("WR", pick[1])} (he leaves the tight end chart until you move him back)`}>Split {spotOvr(p, "WR", pick[1])}</Btn>
                      : back ? <Btn onClick={() => backToTE(pick[1], p)} bg="#0e7490" c="#cffafe" style={{ fontSize: 11, padding: "3px 6px", width: 56 }} title="Bring him back in as a tight end">Back TE</Btn>
                      : move ? <Btn onClick={() => moveIn(pick[0], pick[1], p)} bg="#7c3aed" c="#ede9fe" style={{ fontSize: 11, padding: "3px 6px", width: 56 }} title={`Move him to ${pick[0]}: ${previewPos ? previewPos(p, pick[0]) : "?"} OVR there`}>Move {previewPos ? previewPos(p, pick[0]) : ""}</Btn>
                      : here ? <span style={{ fontSize: 11, color: "#facc15", fontWeight: 700, width: 56, textAlign: "center" }}>Here</span>
                      : <Btn onClick={() => (at === pick[0] ? place(pick[0], pick[1], p) : switchSide(pick[0], p))} bg={C.bl} style={{ fontSize: 11, padding: "3px 8px", width: 56 }}>Start</Btn>}
                  </div>
                  </React.Fragment>
                );
              })}
              {!MOBILE && situations(pick[0]).length > 0 && <div style={{ marginTop: 14 }}>
                <div style={{ fontSize: 12, fontWeight: 800, letterSpacing: 1, color: C.mt, textTransform: "uppercase", marginBottom: 2 }}>Situations <span style={{ textTransform: "none", letterSpacing: 0, fontWeight: 600 }}>· set them under Specialists</span></div>
                {situations(pick[0]).map(([k, v]) => <div key={k} style={{ display: "flex", justifyContent: "space-between", gap: 10, padding: "7px 0", borderTop: `1px solid ${C.bd}`, fontSize: 14 }}><span style={{ color: C.mt }}>{k}</span><b style={{ textAlign: "right" }}>{v}</b></div>)}
              </div>}
            </>
  ) : null;
  // Phones: one position at a time, one list. The starters (each at his spot), the backups in order, then the
  // injured. Tap a player, then tap the one he should trade places with; Best lineup hands the order back to
  // the staff (by rating at each spot). Playing time and players from other positions sit below, folded.
  const phoneView = MOBILE && pick && !single(pick[0]) && pick[0] !== "FB" ? (() => {
    const P = pick[0], full = order(P), healthy = fieldOrder(P), n = STARTERS[P] || 1, sh = shares(P);
    const starters = healthy.slice(0, n), backups = healthy.slice(n), out = full.filter((q) => q.injured);
    const sel = swapSel && full.find((q) => q.id === swapSel);
    // the best lineup: by rating (a fullback behind the halfbacks: he's the blocker, not the RB2), each at the spot
    // he fits best (the same as Auto-fill by overall, for this position); playing time back to the staff
    const best = (() => { const ps = full.filter((q) => q.pos === P).sort((a, b) => (P === "RB" ? (a.mpos === "FB") - (b.mpos === "FB") : 0) || b.ovr - a.ovr); return (P === "DL" ? arrangeDL(ps) : ROLE_SLOTS[P] ? arrangeRoles(P, ps) : ps).map((q) => q.id); })();
    const wideTE = full.filter((q) => q.pos !== P).map((q) => q.id); // (a tight end split out stays out)
    const okIds = new Set(healthy.map((q) => q.id)), bestOk = best.filter((id) => okIds.has(id)); // (the injured sit out either way)
    const isBest = healthy.filter((q) => q.pos === P).every((q, i) => q.id === bestOk[i]) && !full.some((q) => snaps?.[q.id] != null);
    const custom = !isBest;
    const tap = (q) => {
      if (!sel) return setSwapSel(q.id);
      if (sel.id === q.id) return setSwapSel(null);
      place(P, full.findIndex((x) => x.id === q.id), sel); setSwapSel(null);
    };
    const rating = (q, i) => (i != null && i < n && (P === "DL" || ROLE_SLOTS[P]) ? spotOvr(q, P, i) : shown(q, P));
    const row = (q, label, i, lead) => {
      const on = sel?.id === q.id, v = rating(q, i), pct = q.injured ? null : sh[q.id] ?? 0;
      return (
        <button key={q.id} type="button" onClick={() => tap(q)} aria-pressed={on} style={{ display: "flex", alignItems: "center", gap: 10, width: "100%", minHeight: 58, padding: "8px 10px", margin: "0 0 6px", textAlign: "left", cursor: "pointer", borderRadius: 12, border: `2px solid ${on ? "#facc15" : sel ? "#ffffff1f" : "transparent"}`, background: on ? "#facc1522" : lead ? "#22c55e12" : "#ffffff08", color: "#e2e8f0" }}>
          <span style={{ width: 46, flexShrink: 0, fontSize: 12, fontWeight: 900, color: q.injured ? C.rd : lead ? C.gn : C.mt }}>{label}</span>
          <Face s={q.face} sz={28} />
          <span style={{ flex: 1, minWidth: 0 }}>
            <span style={{ display: "flex", alignItems: "center", minWidth: 0 }}><span style={{ fontSize: 15, fontWeight: 800, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{q.name}</span><NameTags p={q} yr={yr} /></span>
            <span style={{ display: "block", fontSize: 12, color: C.mt, marginTop: 1 }}>{q.pos !== P ? `${posTag(q)} · ` : ""}{q.pos === "DL" ? `${naturalDL(q)} · ` : ""}age {q.age}{pct ? ` · plays ${pct}%` : q.injured ? " · injured" : lead ? "" : " · not playing"}</span>
          </span>
          <b style={{ fontSize: 20, color: oC(v), minWidth: 30, textAlign: "right" }}>{v}</b>
        </button>
      );
    };
    const head = (txt, sub) => <div style={{ fontSize: 12, fontWeight: 900, letterSpacing: 1, color: C.mt, margin: "14px 2px 6px" }}>{txt}{sub && <span style={{ letterSpacing: 0, fontWeight: 600, marginLeft: 6 }}>{sub}</span>}</div>;
    const extras = (chosen || []).filter((c) => c.at !== P || c.move || c.wide || c.back);
    return (
      <div style={{ paddingBottom: sel ? 70 : 8 }}>
        <div style={{ fontSize: 14, color: "#cbd5e1", lineHeight: 1.45, margin: "0 2px 10px" }}>Tap a player, then tap the one he should swap with. The big number is his rating at that spot.</div>
        <button type="button" onClick={() => { setDepthOrder((d) => ({ ...d, [P]: [...best, ...wideTE] })); clearSnaps(P); setSwapSel(null); }} disabled={!custom} style={{ width: "100%", minHeight: 46, borderRadius: 12, border: 0, background: custom ? C.bl : "#ffffff0d", color: custom ? "#fff" : C.mt, fontSize: 15, fontWeight: 800, cursor: custom ? "pointer" : "default" }}>{custom ? "Best lineup (by rating)" : "Already your best lineup by rating"}</button>
        {head(n > 1 ? "STARTERS" : "STARTER")}
        {starters.map((q, i) => row(q, spotName(P, i), i, true))}
        {backups.length > 0 && head("BACKUPS", "in the order they come in")}
        {backups.map((q, i) => row(q, `#${n + i + 1}`, n + i, false))}
        {out.length > 0 && head("INJURED")}
        {out.map((q) => row(q, "OUT", null, false))}
        {setSnaps && healthy.length > 0 && <details style={{ marginTop: 14, background: "#ffffff08", borderRadius: 12, padding: "10px 12px" }}>
          <summary style={{ cursor: "pointer", fontSize: 15, fontWeight: 800 }}>Playing time <span style={{ fontSize: 13, color: C.mt, fontWeight: 600 }}>· {full.some((q) => snaps?.[q.id] != null) ? "you've set it" : "set by your staff"}</span></summary>
          <div style={{ fontSize: 13, color: C.mt, margin: "6px 0 8px", lineHeight: 1.45 }}>How much of the game each one plays. 5% a tap; the others adjust, and a locked player stays put.</div>
          <PhoneSnaps pos={P} players={full} overrides={snaps || {}} shape={shape} onChange={(next) => setSnaps(next)} laneName={(k) => spotName(P, k)} locks={locks} setLocks={setLocks} onReset={() => resetShares(P)} />
        </details>}
        {extras.length > 0 && <details style={{ marginTop: 10, background: "#ffffff08", borderRadius: 12, padding: "10px 12px" }}>
          <summary style={{ cursor: "pointer", fontSize: 15, fontWeight: 800 }}>From other positions <span style={{ fontSize: 13, color: C.mt, fontWeight: 600 }}>· {extras.length}</span></summary>
          <div style={{ fontSize: 13, color: C.mt, margin: "6px 0 4px", lineHeight: 1.45 }}>{PARTNER[P] ? "Tackles and guards play either side: starting one here swaps the two." : P === "WR" ? "A tight end can split out wide (he leaves the tight end list until you bring him back)." : CROSS[P] ? "Moving a player here changes his position (the number is his rating here). Moving him back restores it." : ""}</div>
          {extras.map(({ p: q, at, move, wide, back }) => {
            const act = wide ? ["Split out", () => splitOut(n, q), spotOvr(q, "WR", Math.min(n - 1, 2))] : back ? ["Back to TE", () => backToTE(0, q), q.ovr] : move ? ["Move here", () => moveIn(P, n, q), previewPos ? previewPos(q, P) : q.ovr] : ["Start here", () => switchSide(P, q), shown(q, at)];
            return <div key={`${at}${q.id}`} style={{ display: "flex", alignItems: "center", gap: 10, minHeight: 54, borderTop: `1px solid ${C.bd}` }}>
              <Face s={q.face} sz={26} />
              <span style={{ flex: 1, minWidth: 0 }}><span style={{ display: "block", fontSize: 15, fontWeight: 800, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{q.name}</span><span style={{ fontSize: 12, color: C.mt }}>{at}{back ? " (playing WR)" : ""} · {q.ovr} now</span></span>
              <b style={{ fontSize: 18, color: oC(act[2]) }}>{act[2]}</b>
              <Btn onClick={act[1]} bg={move ? "#7c3aed" : wide || back ? "#0e7490" : C.bl} style={{ fontSize: 13, padding: "8px 10px", minWidth: 92 }}>{act[0]}</Btn>
            </div>;
          })}
        </details>}
        {sel && <div style={{ position: "sticky", bottom: 0, marginTop: 10, display: "flex", alignItems: "center", gap: 10, padding: "10px 12px", borderRadius: 14, background: "#1f2937", border: "1px solid #facc1566", boxShadow: "0 -6px 20px #0008" }}>
          <span style={{ flex: 1, fontSize: 14, lineHeight: 1.35 }}><b style={{ color: "#facc15" }}>{lastName(sel.name)}</b> picked. Tap who he swaps with.</span>
          <button type="button" onClick={() => setSwapSel(null)} style={{ minHeight: 40, padding: "0 14px", borderRadius: 10, border: 0, background: "#ffffff14", color: "#e2e8f0", fontSize: 14, fontWeight: 800, cursor: "pointer" }}>Cancel</button>
        </div>}
      </div>
    );
  })() : null;
  return (
    <div>
      {MOBILE && <div style={{ display: "flex", gap: 8, alignItems: "flex-start" }}>
        <div style={{ flex: 1, minWidth: 0 }}><Segments items={Object.entries(SETS).map(([k, st]) => [k, st.short || st.label])} value={side} onChange={(k) => { setSide(k); setPick(null); }} /></div>
        <button onClick={() => setOpts(true)} aria-label="Depth chart options" style={{ width: 44, height: 44, flexShrink: 0, borderRadius: 10, border: 0, background: "#ffffff0f", color: "#e2e8f0", fontSize: 20, fontWeight: 900, cursor: "pointer" }}>⋯</button>
      </div>}
      {!MOBILE && <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 12, flexWrap: "wrap" }}>
        <Chips items={Object.entries(SETS).map(([k, st]) => [k, st.label])} value={side} onChange={(k) => { setSide(k); setPick(null); }} />
        <span style={{ marginLeft: "auto", display: "flex", gap: 8, alignItems: "center" }}>{viewToggle}<button onClick={onAutoFill} style={{ minHeight: 38, borderRadius: 999, border: 0, padding: "0 16px", background: "#ffffff12", color: "#e2e8f0", fontSize: 14, fontWeight: 800, cursor: "pointer" }}>Auto-fill by overall</button></span>
      </div>}
      <div style={{ display: "flex", gap: 12, flexWrap: "wrap", alignItems: "flex-start" }}>
        <div style={{ flex: MOBILE ? "3 1 480px" : "1 1 0", minWidth: 0, maxWidth: MOBILE ? 640 : "none" }}>
          {side === "offense" && !MOBILE && <div style={{ display: "flex", alignItems: "center", gap: 5, marginBottom: 6, flexWrap: "wrap" }}>
            <span style={{ fontSize: 13, fontWeight: 700, color: C.mt, marginRight: 2 }}>Personnel</span>
            {Object.keys(FORMS).map((k) => <button key={k} onClick={() => { setForm(k); setPick(null); }} title={{ 11: "1 back, 1 tight end, 3 receivers", 12: "1 back, 2 tight ends, 2 receivers", 21: "2 backs (a fullback), 1 tight end, 2 receivers", 10: "1 back, 4 receivers", 13: "1 back, 3 tight ends, 1 receiver" }[k]} style={quietPill(form === k)}>{k}</button>)}
            {personnel && <span style={{ marginLeft: "auto", fontSize: 12, color: C.mt }}>Your identity: <b style={{ color: "#e2e8f0" }}>{personnel}</b></span>}
          </div>}
          {side === "defense" && !MOBILE && <div style={{ display: "flex", alignItems: "center", gap: 5, marginBottom: 6, flexWrap: "wrap" }}>
            <span style={{ fontSize: 13, fontWeight: 700, color: C.mt, marginRight: 2 }}>Package</span>
            {Object.keys(DEF_FORMS).map((k) => <button key={k} onClick={() => { setPkg(k); setPick(null); }} title={{ base: "3 linebackers: against heavy sets", nickel: "2 linebackers and a nickel back: against 3 receivers", dime: "1 linebacker and 2 extra defensive backs: passing downs" }[k]} style={{ ...quietPill(pkg === k), textTransform: "capitalize" }}>{k}</button>)}
            {team && <span style={{ marginLeft: "auto", fontSize: 12, color: C.mt }}>Your lean: <b style={{ color: "#e2e8f0" }}>{(DEF_SETS.find((d) => d.key === (team.defPkg || "auto")) || DEF_SETS[0]).label}</b></span>}
          </div>}
          {(() => { const crop = cropOf(set.spots); return <Field los={set.los} crop={crop}>
            {set.spots.map(([pos, idx, x0, y0]) => {
              // on a phone the wide receivers and corners come in off the edges so their names show, and the
              // back beside the quarterback stands a step wider so their names don't run together
              const x = MOBILE ? Math.min(90, Math.max(10, pos === "RB" && x0 === 63 ? 66 : x0)) : x0, y = ((y0 - crop[0]) / (crop[1] - crop[0])) * 100;
              const full = order(pos), p = isSpec(pos) ? specOn(pos) : MOBILE ? full[idx] : full.filter((q) => !q.injured)[idx];
              const at = MOBILE || !p || isSpec(pos) ? idx : Math.max(0, full.indexOf(p));
              const sh = !MOBILE && p && !single(pos) && pos !== "FB" ? shares(pos)[p.id] ?? 0 : null;
              return <Spot key={`${pos}${idx}`} yr={yr} p={p} pos={pos} idx={idx} x={x} y={y} share={sh} on={pick && pick[0] === pos && pick[1] === at} onClick={() => { setSwapSel(MOBILE && p && !isSpec(pos) && pos !== "FB" ? p.id : null); setPick(pos === "FB" ? ["RB", Math.max(1, order0("RB").indexOf(order("FB")[0]))] : [pos, at]); }} />;
            })}
          </Field>; })()}
          {!MOBILE && (() => { const outs = roster.filter((p) => p.injured && sidePositions.includes(p.pos)); return <div style={{ display: "flex", gap: 16, fontSize: 12, color: C.mt, marginTop: 8, flexWrap: "wrap" }}><span>{side === "defense" ? "The SAM plays in base, the nickel back (NB) in nickel and dime. " : side === "specialists" ? "Each comes on in his situation for the starter who fits it worse. " : ""}The ring is his share of the snaps. Click a player to change who plays.</span>{outs.length > 0 && <span style={{ marginLeft: "auto", color: "#f87171", fontWeight: 800 }}>Out: {outs.map((p) => `${lastName(p.name)} (${p.pos})`).join(" · ")}</span>}</div>; })()}
        </div>
        <div style={{ flex: MOBILE ? "1 1 300px" : "0 0 400px", minWidth: 0, display: "flex", flexDirection: "column", gap: 12 }}>
        <div style={{ background: MOBILE ? "#ffffff0f" : "#111827", borderRadius: MOBILE ? 18 : 20, padding: MOBILE ? "12px 14px" : "14px 16px" }}>
          {!pick || MOBILE ? (
            <>
              <div style={{ fontSize: 16, fontWeight: 800, marginBottom: 6 }}>Who plays</div>
              {/* (a phone: what the numbers mean, once, in plain words) */}
              {MOBILE && <div style={{ fontSize: 13, color: "#94a3b8", lineHeight: 1.45, margin: "-2px 0 6px" }}>The big number is his rating (out of 99); the % is how much of the game he plays. Tap a position, or a player on the field, to change who starts.</div>}
              {sidePositions.map((pos) => {
                const o = order(pos), sh = single(pos) ? {} : shares(pos), n = STARTERS[pos] || 1;
                const rot = o.filter((p, i) => i >= n && (sh[p.id] || 0) > 0);
                return (
                  <button key={pos} onClick={() => { setSwapSel(null); setPick([pos, 0]); }} style={{ display: "flex", width: "100%", textAlign: "left", alignItems: MOBILE ? "center" : "flex-start", gap: 8, padding: MOBILE ? "10px 4px" : "8px 4px", minHeight: MOBILE ? 48 : undefined, background: "transparent", border: 0, borderBottom: "1px solid #ffffff0f", color: C.tx, cursor: "pointer" }}>
                    <span style={{ minWidth: 30, fontSize: MOBILE ? 12 : 11, fontWeight: 900, color: inkOn(colorOf(pos)), background: colorOf(pos), borderRadius: 4, textAlign: "center", padding: "1px 4px" }}>{SPEC_TAG[pos] || pos}</span>
                    <span style={{ flex: 1, minWidth: 0, fontSize: MOBILE ? 14 : 13, lineHeight: 1.45 }}>
                      {(isSpec(pos) ? [specOn(pos)].filter(Boolean) : o.slice(0, n)).map((p, i) => <span key={p.id} style={{ display: "inline-block", marginRight: 8, color: p.injured ? C.rd : "#e2e8f0", fontWeight: 700 }}>{(ROLE_SLOTS[pos] || pos === "DL") && <span style={{ fontSize: 10, color: "#94a3b8", fontWeight: 800, marginRight: 3 }}>{spotName(pos, i)}</span>}{lastName(p.name)}<NameTags p={p} yr={yr} gap={4} /> <span style={{ color: oC(spotOvr(p, pos, i)) }}>{spotOvr(p, pos, i)}</span>{!single(pos) && <span style={{ color: C.mt, fontWeight: 600 }}> {sh[p.id] ?? 0}%</span>}</span>)}
                      {isSpec(pos) && specNow && <span style={{ display: "block", fontSize: 12, color: C.mt }}>{(() => { const sp = specNow[pos]; return sp ? `In for ${lastName(sp[1].name)} · ${SPEC_ROLES[pos].when.toLowerCase()}` : `The starter stays on (he fits it best)${(depthOrder || {})[pos]?.length ? "" : " · auto"}`; })()}</span>}
                      {rot.length > 0 && <span style={{ display: "block", fontSize: 12, color: C.mt }}>Rotation: {rot.map((p) => `${lastName(p.name)} ${sh[p.id]}%`).join(" · ")}</span>}
                    </span>
                  </button>
                );
              })}
            </>
          ) : pickView}
        </div>
        {/* the schemes and personnel sit beside the field, under the players they're built for */}
        {gamePlan && !MOBILE && gamePlan}
        </div>
      </div>
      {MOBILE && pick && (phoneView ? <Sheet title={POS_TITLE[pick[0]] || pick[0]} onClose={() => { setPick(null); setSwapSel(null); }}>{phoneView}</Sheet> : <Sheet onClose={() => setPick(null)}>{pickView}<div style={{ height: 8 }} /></Sheet>)}
      {MOBILE && opts && (
        <Sheet title="Depth chart options" onClose={() => setOpts(false)}>
          <Row first label="Auto-fill by overall" onClick={() => { onAutoFill(); setOpts(false); }} />
          {onList && <Row label="Show as a list" onClick={() => { setOpts(false); onList(); }} />}
          {side === "offense" && <><div style={{fontSize: 13, fontWeight: 800, color: C.mt, margin: "14px 2px 6px" }}>Formation on the field{personnel ? ` · YOUR IDENTITY: ${personnel.toUpperCase()}` : ""}</div><Segments items={Object.keys(FORMS).map((k) => [k, k])} value={form} onChange={(k) => { setForm(k); setPick(null); }} /></>}
          {side === "defense" && <><div style={{fontSize: 13, fontWeight: 800, color: C.mt, margin: "14px 2px 6px" }}>Package on the field</div><Segments items={Object.keys(DEF_FORMS).map((k) => [k, k[0].toUpperCase() + k.slice(1)])} value={pkg} onChange={(k) => { setPkg(k); setPick(null); }} /></>}
          {gamePlan && <div style={{ marginTop: 10 }}>{gamePlan}</div>}
          <div style={{ height: 8 }} />
        </Sheet>
      )}
    </div>
  );
}
