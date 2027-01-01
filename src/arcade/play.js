// The on-field play: 22 men moving with real acceleration, the throw you aim, the catch, the run
// after it and the tackle, all decided on the field. Units are yards: x from the offense's own
// goal line (0) toward the far goal line (100), y across the field (-26.65 near sideline .. 26.65).
//
// The engine (playsim.js) still books every play: once the field knows what happened, bridge.js
// asks it for a play of that kind gaining about those yards, so the box score, grades, clock and
// log are the engine's, and the field never shows something the box score contradicts.
import { resolvePlay, rebookInt } from "./bridge.js";

// Calibration: the knobs that set how hard the field is, tuned so an average player's numbers come
// out where the engine's own do for the same matchup (scripts/arcade-playtest.mjs against
// scripts/arcade-baseline.mjs). Better play beats them; worse play falls short. rush: seconds added
// to how long the line holds; lag/trail: how far a cover man plays off his receiver (1 = as built);
// open: yards of separation that count as open at the catch; yac: the chance a carrier breaks or
// jukes a tackle on a run (1 = as built), yacCatch right on the catch (he hasn't got his feet under him), yacOpen once
// he has (half a second on), jukeCatch a juke after a catch; turn: how long the coverage takes to turn and chase
// a man who caught it (1 = as built); hands: the catch chance (1 = as built); spread: how far a throw strays from
// where it's aimed (1 = as built; the aim's arc shows it); lobTouch: a lob's spread against a throw's (under 1:
// placed better, it hangs and he drops it in); lbMan: how much a linebacker in man gives up to a tight end or a
// back (0 = nothing, 1 = as built).
export const CAL = { spread: 1, lobTouch: 0.85, lbMan: 1.5, rush: 0.55, lag: 0.8, trail: 1, open: 0, yac: 1.15, yacCatch: 0.35, yacOpen: 0.38, jukeCatch: 0.45, turn: 0.35, hands: 0.87, escort: 0.2, plant: 1 };
// Difficulty (the arcade's ROOKIE / PRO / ALL-PRO): on your snaps, how loose the computer's coverage is (lag), how
// much room counts as open (open) and how long your line holds (rush, seconds); on theirs, how often their
// quarterback misses (miss) and how much help your defender gets tackling (tackle: reach in yards; lunge: chance).
// Your snaps only: deep (how much harder a covered man's catch gets on a long throw) and yac (your carrier's
// chance to break or juke a tackle, x). Shown as EASY / MEDIUM / HARD: on HARD the coverage sits on your
// receivers, the rush comes quicker, the long ball into coverage rarely comes down and yards after contact are hard.
export const DIFF = {
  // (read: how long their defenders take to read a throw on your snaps, 1 = as built; lower is quicker)
  rookie: { lag: 1.35, open: 0.5, rush: 0.5, catch: 0.1, miss: 0.1, tackle: 0.25, lunge: 0.08, deep: -0.15, yac: 1.12, read: 1.2 },
  // (MEDIUM on your snaps: a touch looser than the as-built coverage, a covered star wins a few more; on theirs it stays as built: PRO0)
  pro: { lag: 1.22, open: 0.35, rush: 0, catch: 0.05, miss: 0, tackle: 0, lunge: 0, deep: 0, yac: 1, read: 1 },
  // (ALL-PRO on your snaps: tighter coverage, a quicker rush, defenders who read the throw sooner, more contested
  // catches and fewer broken tackles: a perfect read to the open man went from 84 to 80 in 100 caught, 10.1 to 8.8
  // yards a throw. cpu: what their snaps use (dLvCpu), kept as it was, so their offense against you is unchanged)
  // (fill: how long their run defenders take to read a run, 1 = as built; zone: yards more of reach and anticipation
  // for their underneath zone men, who read the quarterback and sit in the throwing lanes sooner)
  allpro: { lag: 0.47, open: -0.8, rush: -0.3, catch: -0.16, miss: -0.07, tackle: -0.12, lunge: -0.06, deep: 0.28, yac: 0.6, read: 0.52, fill: 0.7, zone: 1.5,
    cpu: { lag: 0.62, open: -0.55, rush: -0.15, catch: -0.1, miss: -0.07, tackle: -0.12, lunge: -0.06, deep: 0.22, yac: 0.7 } },
};
// (yards after contact: on your snaps the difficulty's own number; on theirs it works the other way round, so
// on EASY their runners go down easier and on HARD they're harder to bring down)
const dYac = (S) => (S.userOff ? dLv(S).yac : S.userOff === false ? (dLvCpu(S).yac >= 1 ? 2 - dLvCpu(S).yac : 1 + (1 - dLvCpu(S).yac) * 0.5) : 1), dDeep = (S) => (S.userOff ? dLv(S).deep : 0);
// (on your snaps the coverage and line levers work for you; on theirs they flip round: a ROOKIE's computer
// teammates cover tighter and rush faster, an ALL-PRO's give their quarterback more time and room)
const dLv = (S) => DIFF[S.dlv] || DIFF.pro;
// (their run fits and zone reads on your snaps; as built on theirs)
const dFill = (S) => (S.userOff ? dLv(S).fill ?? 1 : 1), dZone = (S) => (S.userOff ? dLv(S).zone ?? 0 : 0);
const PRO0 = { lag: 1, open: 0, rush: 0, catch: 0, miss: 0, tackle: 0, lunge: 0, deep: 0, yac: 1 }, dLvCpu = (S) => (DIFF[S.dlv] && S.dlv !== "pro" ? DIFF[S.dlv].cpu || DIFF[S.dlv] : PRO0);
// (on their snaps HARD loosens your defense at under a third of what it does for their coverage on yours: a full
// turn of it had the computer completing four in five and scoring 30 a game)
const dW = (S) => (S.dlv === "allpro" ? 0.3 : 1);
const dOff = (S, k) => (S.userOff ? dLv(S)[k] : S.userOff === false ? (k === "lag" ? 1 / (1 - (1 - dLvCpu(S).lag) * dW(S)) : -dLvCpu(S)[k] * dW(S)) : PRO0[k]), dDef = (S, k) => (S.userOff === false ? dLvCpu(S)[k] * dW(S) : PRO0[k]);
export const diffDef = dDef;
import * as K from "./ratings.js";

export const FIELD_W = 53.3, HALF = FIELD_W / 2;
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const hyp = (dx, dy) => Math.hypot(dx, dy);
const rnd = (S) => (S.g?.rand || Math.random)(); // the game's own RNG, so a seeded game replays the same

// Yards per second at full speed from a speed rating (a 60 jogs ~6.3, a 99 flies ~9.8), and how
// hard he accelerates (yd/s²) from his acceleration rating. Linemen are capped: they don't sprint.
// (a player's form this season and any playing-hurt penalty shift these too, at a third of the rate)
export const topSpeed = (p) => 6.3 + (clamp((p?.spd ?? 70) + (p?.form || 0) / 3, 40, 99) - 60) / 39 * 3.5;
const accelOf = (p) => (9 + (clamp((p?.acc ?? 70) + (p?.form || 0) / 3, 40, 99) - 60) / 39 * 9) * 1.2; // (a touch quicker than real life: arcade cuts)

// Pre-snap spots: [yards behind the line (-), lateral]. The offense's right is +y.
const OFF_SPOTS = { LT: [-1, -7.2], LG: [-1, -3.6], C: [-1, 0], RG: [-1, 3.6], RT: [-1, 7.2], TE: [-1.2, 10.8], X: [-1, -18], Z: [-1, 18], SLOT: [-2.5, -11.5], QB: [-5, 0], RB: [-7, 1.8] };
const DEF_SPOTS = { DL0: [1.6, -5.8], DL1: [1.6, -1.8], DL2: [1.6, 1.8], DL3: [1.6, 5.8], LB0: [5.5, 5], LB1: [5.5, -4], CB0: [6, -18], CB1: [6, 18], CB2: [5, -11.5], S0: [15, 0], S1: [10, 9] };
const OL_VS = { DL0: "LT", DL1: "LG", DL2: "RG", DL3: "RT" };
export const ELIGIBLE = ["X", "Z", "SLOT", "TE", "RB"];
const LINE = ["LT", "LG", "C", "RG", "RT"];

// Routes: legs of [yards up the field, yards sideways], sideways +1 toward the middle (the same
// route mirrors on either side). `stop` ends in a settle; otherwise he keeps running the last leg.
// `more`: how far he keeps running his last leg before he eases up and looks back for the ball
const ROUTES = {
  slant: { legs: [[1.5, 0], [4.5, 4.5]], more: 16, flat: true }, hitch: { legs: [[5, 0], [-1, 0.5]], stop: true }, out: { legs: [[6, 0], [0.5, -7]], more: 3 },
  dig: { legs: [[12, 0], [0, 10]], more: 6 }, deepout: { legs: [[11, 0], [-0.5, -7]], more: 2 }, curl: { legs: [[9, 0], [-1.5, 1]], stop: true }, comeback: { legs: [[14, 0], [-2.5, -2]], stop: true }, corner: { legs: [[10, 0], [8, -7]], more: 8 },
  post: { legs: [[10, 0], [14, 8]], more: 12 }, go: { legs: [[45, 0]], more: 40 }, seam: { legs: [[4, 0], [30, 1.5]], more: 15 }, drag: { legs: [[2, 0], [2, 16]], more: 5 },
  stick: { legs: [[6, 0], [0, 1]], stop: true }, spot: { legs: [[6, 0], [-1, 2.5]], stop: true }, qin: { legs: [[6, 0], [0, 8]], more: 4 },
  arrow: { legs: [[1, 0], [4, -8]], more: 3 }, fade: { legs: [[30, -2]], more: 15 }, xing: { legs: [[8, 0], [12, 16]], more: 8 },
  wheel: { legs: [[-1, -4], [3, -3], [25, 0]], more: 10 }, angle: { legs: [[2, -3], [4, 5]], more: 4 },
  sluggo: { legs: [[1.5, 0], [2.5, 2.5], [26, -1.5]], more: 15 }, outup: { legs: [[6, 0], [0.5, -3.5], [24, 0]], more: 12 },
  whip: { legs: [[4, 0], [0.5, 3], [0, -6]], more: 2 }, bench: { legs: [[10, 0], [0.5, -8]], more: 2 },
  flat: { legs: [[0.5, 0], [2, -9]], more: 3 }, swing: { legs: [[-1, -3], [3, -8]], more: 4 }, check: { legs: [[4, 0], [1, 0]], stop: true, delay: 0.9 },
};
// NFL pass concepts (X wide left, SLOT inside left, TE inline right, Z wide right, RB behind
// the QB; "check" = the back stays in to block unless nobody comes). Each is filed under the
// engine's play family (quick / medium / deep), which drives the drop and the engine's odds.
export const CONCEPTS = {
  slant_flat: { cat: "pass_quick", name: "SLANT-FLAT", routes: { X: "slant", SLOT: "flat", TE: "stick", Z: "slant", RB: "check" }, reads: ["X", "Z", "SLOT", "TE"] },
  stick: { cat: "pass_quick", name: "STICK", routes: { X: "fade", SLOT: "stick", TE: "stick", Z: "hitch", RB: "swing" }, reads: ["SLOT", "TE", "RB", "Z", "X"] },
  snag: { cat: "pass_quick", name: "SNAG", routes: { X: "spot", SLOT: "corner", TE: "flat", Z: "slant", RB: "check" }, reads: ["X", "SLOT", "TE", "Z"] },
  quick_outs: { cat: "pass_quick", name: "QUICK OUTS", routes: { X: "out", SLOT: "out", TE: "flat", Z: "out", RB: "check" }, reads: ["X", "Z", "SLOT", "TE"] },
  hitch_seam: { cat: "pass_quick", name: "HITCH-SEAM", routes: { X: "hitch", SLOT: "seam", TE: "seam", Z: "hitch", RB: "check" }, reads: ["X", "Z", "SLOT", "TE"] },
  curl_flat: { cat: "pass_medium", name: "CURL-FLAT", routes: { X: "curl", SLOT: "arrow", TE: "flat", Z: "curl", RB: "check" }, reads: ["X", "SLOT", "Z", "TE"] },
  dagger: { cat: "pass_medium", name: "DAGGER", routes: { X: "dig", SLOT: "seam", TE: "drag", Z: "go", RB: "check" }, reads: ["X", "TE", "SLOT", "Z"] },
  smash: { cat: "pass_medium", name: "SMASH", routes: { X: "hitch", SLOT: "corner", TE: "corner", Z: "hitch", RB: "swing" }, reads: ["SLOT", "X", "TE", "Z", "RB"] },
  levels: { cat: "pass_medium", name: "LEVELS", routes: { X: "dig", SLOT: "qin", TE: "drag", Z: "go", RB: "check" }, reads: ["X", "SLOT", "TE", "Z"] },
  mesh: { cat: "pass_medium", name: "MESH", routes: { X: "corner", SLOT: "drag", TE: "drag", Z: "dig", RB: "angle" }, reads: ["SLOT", "TE", "Z", "X", "RB"] },
  flood: { cat: "pass_medium", name: "FLOOD", routes: { X: "post", SLOT: "dig", TE: "deepout", Z: "go", RB: "swing" }, reads: ["TE", "Z", "RB", "SLOT", "X"] },
  four_verts: { cat: "pass_deep", name: "FOUR VERTS", routes: { X: "go", SLOT: "seam", TE: "seam", Z: "go", RB: "check" }, reads: ["SLOT", "TE", "X", "Z"] },
  mills: { cat: "pass_deep", name: "MILLS", routes: { X: "post", SLOT: "dig", TE: "drag", Z: "go", RB: "check" }, reads: ["X", "SLOT", "Z", "TE"] },
  yankee: { cat: "pass_deep", name: "YANKEE", routes: { X: "xing", SLOT: "flat", TE: "check", Z: "post", RB: "check" }, reads: ["Z", "X", "SLOT"] },
  post_wheel: { cat: "pass_deep", name: "POST-WHEEL", routes: { X: "fade", SLOT: "post", TE: "corner", Z: "fade", RB: "wheel" }, reads: ["SLOT", "RB", "TE", "X"] },
  shot: { cat: "pass_deep", name: "GO-POST", routes: { X: "go", SLOT: "corner", TE: "seam", Z: "post", RB: "check" }, reads: ["X", "Z", "TE", "SLOT"] },
  // more from the NFL playbook
  spacing: { cat: "pass_quick", name: "SPACING", routes: { X: "hitch", SLOT: "spot", TE: "stick", Z: "out", RB: "swing" }, reads: ["SLOT", "TE", "X", "RB", "Z"] },
  dbl_slants: { cat: "pass_quick", name: "DOUBLE SLANTS", routes: { X: "slant", SLOT: "slant", TE: "flat", Z: "slant", RB: "check" }, reads: ["SLOT", "X", "Z", "TE"] },
  texas: { cat: "pass_quick", name: "TEXAS", routes: { X: "go", SLOT: "hitch", TE: "seam", Z: "hitch", RB: "angle" }, reads: ["RB", "SLOT", "Z", "TE"] },
  whip: { cat: "pass_quick", name: "WHIP", routes: { X: "slant", SLOT: "whip", TE: "stick", Z: "go", RB: "check" }, reads: ["SLOT", "TE", "X", "Z"] },
  drive: { cat: "pass_medium", name: "DRIVE", routes: { X: "go", SLOT: "drag", TE: "check", Z: "dig", RB: "swing" }, reads: ["SLOT", "Z", "RB", "X"] },
  shallow: { cat: "pass_medium", name: "SHALLOW CROSS", routes: { X: "dig", SLOT: "drag", TE: "seam", Z: "go", RB: "check" }, reads: ["SLOT", "X", "TE", "Z"] },
  sail: { cat: "pass_medium", name: "SAIL", routes: { X: "go", SLOT: "deepout", TE: "flat", Z: "post", RB: "check" }, reads: ["SLOT", "TE", "X", "Z"] },
  curls: { cat: "pass_medium", name: "ALL CURLS", routes: { X: "curl", SLOT: "curl", TE: "curl", Z: "curl", RB: "flat" }, reads: ["SLOT", "TE", "X", "Z", "RB"] },
  bench: { cat: "pass_medium", name: "BENCH", routes: { X: "bench", SLOT: "qin", TE: "drag", Z: "bench", RB: "check" }, reads: ["X", "Z", "SLOT", "TE"] },
  y_cross: { cat: "pass_deep", name: "Y-CROSS", routes: { X: "post", SLOT: "flat", TE: "xing", Z: "go", RB: "check" }, reads: ["TE", "X", "SLOT", "Z"] },
  scissors: { cat: "pass_deep", name: "SCISSORS", routes: { X: "post", SLOT: "corner", TE: "drag", Z: "comeback", RB: "check" }, reads: ["SLOT", "X", "Z", "TE"] },
  sluggo: { cat: "pass_deep", name: "SLUGGO", routes: { X: "sluggo", SLOT: "seam", TE: "flat", Z: "sluggo", RB: "check" }, reads: ["X", "Z", "SLOT", "TE"] },
  out_up: { cat: "pass_deep", name: "OUT-AND-UP", routes: { X: "outup", SLOT: "dig", TE: "flat", Z: "outup", RB: "check" }, reads: ["X", "Z", "SLOT", "TE"] },
  // the runs, each its own scheme on the field: where the hole is, when the handoff comes, who pulls,
  // and how much the number of men in the box matters (box) and what each front does to it (vs)
  iz: { cat: "run_inside", name: "INSIDE ZONE", run: { lane: 4.2, hand: 0.7, box: 0.3, vs: { cover: 0.15 } } },
  duo: { cat: "run_inside", name: "DUO", run: { lane: 2.5, hand: 0.7, box: 0.3, base: 0.6, vs: { blitz: 0.1, cover: 0.4 } } },
  dive: { cat: "run_inside", name: "DIVE", run: { lane: 1.6, hand: 0.45, box: 0.35, base: 0.6, vs: { blitz: 0.3, cover: 0.5 } } },
  power: { cat: "run_inside", name: "POWER", run: { lane: 5.5, hand: 0.8, box: 0.25, pull: true, vs: { box: 0.3 } } },
  counter: { cat: "run_inside", name: "COUNTER", run: { lane: 5.5, hand: 0.95, box: 0.25, pull: true, vs: { blitz: 0.3 } } },
  draw: { cat: "run_inside", name: "DRAW", run: { lane: 2.5, hand: 1.2, box: 0.3, base: 0.5, vs: { blitz: 0.7, cover: 0.45, box: -0.4 } } },
  stretch: { cat: "run_outside", name: "OUTSIDE ZONE", run: { lane: 13, hand: 0.65, box: 0.1, vs: { box: 0.5, cover: -0.15 } } },
  toss: { cat: "run_outside", name: "TOSS", run: { lane: 12, hand: 0.4, box: 0.05, base: 0.3, vs: { box: 1.0, blitz: 0.2, cover: -0.25 } } },
};
export const RUN_PLAYS = Object.keys(CONCEPTS).filter((k) => CONCEPTS[k].run);
// a few concepts from each family, picked fresh for the play card screen
export function conceptChoices(rand = Math.random) {
  const by = (cat) => Object.keys(CONCEPTS).filter((k) => CONCEPTS[k].cat === cat).sort(() => rand() - 0.5);
  const q = by("pass_quick"), m = by("pass_medium"), d = by("pass_deep"), r = RUN_PLAYS.slice().sort(() => rand() - 0.5);
  // three calls a down, like a play sheet in a coordinator's hand: a quick pass, a longer one (an
  // intermediate concept, or now and then a shot downfield) and a run; anything else costs an audible
  return [q[0], rand() < 0.35 ? d[0] : m[0], r[0]];
}
const ROUTES_OF = (call) => PLAYS[call] || {};
const PLAYS = {
  pass_quick: { X: "slant", Z: "hitch", SLOT: "drag", TE: "flat", RB: "check" },
  pass_medium: { X: "dig", Z: "deepout", SLOT: "curl", TE: "drag", RB: "swing" },
  pass_deep: { X: "go", Z: "post", SLOT: "corner", TE: "seam", RB: "check" },
};
// A play's diagram for the play card: each receiver's route from his spot, in yards (x up the
// field from the line, y across), and an arrow for a run.
export function playDiagram(call) {
  const lines = [];
  const plan = CONCEPTS[call]?.routes || PLAYS[call];
  if (plan) for (const r of ELIGIBLE) {
    const R = ROUTES[plan[r]], [dx, dy] = OFF_SPOTS[r], inward = dy < 0 ? 1 : -1;
    let x = dx, y = dy; const pts = [{ x, y }];
    for (const [up, side] of R.legs) { x += up; y = clamp(y + side * inward, -25, 25); pts.push({ x, y }); }
    if (!R.stop && R.more) { const a = pts[pts.length - 2], b = pts[pts.length - 1], d = hyp(b.x - a.x, b.y - a.y) || 1; pts.push({ x: b.x + (b.x - a.x) / d * R.more * 0.5, y: clamp(b.y + (b.y - a.y) / d * R.more * 0.5, -HALF + 2, HALF - 2) }); } // (a flat or an out keeps going, but stays in bounds)
    lines.push({ who: r, pts, stop: !!R.stop });
  } else if (CONCEPTS[call]?.run) { const R = CONCEPTS[call].run, L_ = R.lane; lines.push({ who: "RB", pts: L_ > 10 ? [{ x: -7, y: 1.8 }, { x: -4, y: L_ * 0.6 }, { x: 0, y: L_ }, { x: 8, y: L_ + 1 }] : [{ x: -7, y: 1.8 }, { x: -1, y: L_ }, { x: 8, y: L_ }], run: true }); }
  else if (call === "run_inside") lines.push({ who: "RB", pts: [{ x: -7, y: 1.8 }, { x: -1, y: 3.5 }, { x: 8, y: 3.5 }], run: true });
  else if (call === "run_outside") lines.push({ who: "RB", pts: [{ x: -7, y: 1.8 }, { x: -4, y: 9 }, { x: 0, y: 14 }, { x: 8, y: 15 }], run: true });
  return { lines, spots: OFF_SPOTS };
}
export const playName = (k) => CONCEPTS[k]?.name || PLAY_NAMES[k]?.toUpperCase() || "";
export const PLAY_NAMES = { pass_quick: "Quick", pass_medium: "Medium", pass_deep: "Deep", run_inside: "Inside run", run_outside: "Outside run" };

const mk = (key, p, side, x, y) => ({ key, p, side, x, y, vx: 0, vy: 0, face: side === "off" ? 1 : -1, top: topSpeed(p), acc: accelOf(p), mode: "idle", path: null, down: 0 });

// ---------- setting up ----------
export function setupPlay(g, L, call, opts = {}) {
  const concept = CONCEPTS[call] ? call : null; if (concept) call = CONCEPTS[concept].cat; // a named concept plays as its family
  const los = g.yard, ents = {};
  for (const [k, [dx, dy]] of Object.entries(OFF_SPOTS)) { const p = L.off[k]; if (p) ents[k] = mk(k, p, "off", los + dx, dy); }
  const dl = L.def.DL, lb = L.def.LB, cb = L.def.CB, s = L.def.S;
  const defList = { DL0: dl[0], DL1: dl[1], DL2: dl[2], DL3: dl[3], LB0: lb[0], LB1: lb[1], CB0: cb[0], CB1: cb[1], CB2: cb[2], S0: s[0], S1: s[1] };
  // (near the goal line the secondary can't line up as deep: everyone fits in front of the end line)
  for (const [k, p] of Object.entries(defList)) { const [dx, dy] = DEF_SPOTS[k]; if (p) ents[k] = mk(k, p, "def", Math.min(los + dx, 106.5 - (k === "S0" ? 0 : 2)), dy); }
  for (const k of [...LINE, "DL0", "DL1", "DL2", "DL3"]) if (ents[k]) { ents[k].top *= 0.72; ents[k].acc *= 0.8; }
  { const W = wxField(g), snow = W.snow || 0, rain = W.rain || 0; if (snow || rain) for (const e of Object.values(ents)) { e.top *= 1 - 0.035 * snow - 0.01 * rain; e.acc *= 1 - 0.12 * snow - 0.05 * rain; } } // bad footing
  // Inertia affects starts, stops and cuts, not straight-line top speed.
  for(const e of Object.values(ents)){
    const weight=Number(e.p?.wt)||({power:295,lean:185}[e.p?.appearance?.build]||215);
    e.mobility=clamp(Math.sqrt(215/weight),.83,1.09);
    e.acc*=e.mobility;
  }
  // man assignments: the engine's cover man for each receiver, if he's out there
  const cover = {};
  for (const r of ELIGIBLE) { const cm = L.cover[r]; const k = cm && Object.keys(defList).find((d) => defList[d]?.id === cm.id); if (k) cover[r] = k; }
  // one man, one receiver: nobody covers two, and a wideout left without a man gets the next free defensive back
  { const used = new Set(); for (const r of ["X", "Z", "SLOT", "TE", "RB"]) { const k = cover[r]; if (!k) continue; if (used.has(k)) delete cover[r]; else used.add(k); }
    for (const r of ["X", "Z", "SLOT"]) if (ents[r] && !cover[r]) { const free = ["CB0", "CB1", "CB2", "S1", "LB1", "LB0"].find((k) => ents[k] && !used.has(k)); if (free) { cover[r] = free; used.add(free); } } }
  for (const r of ["X", "Z", "SLOT"]) { const k = cover[r]; if (k && ents[k] && ents[r]) ents[k].y = ents[r].y + (ents[r].y < 0 ? 1 : -1) * 0.8; }
  if (ents[cover.TE] && ents.TE && cover.TE.startsWith("LB")) ents[cover.TE].y = ents.TE.y;
  // the routes, laid out now so the field can show them before the snap
  const routes = concept ? CONCEPTS[concept].routes : PLAYS[call];
  if (routes) for (const r of ELIGIBLE) if (ents[r]) layRoute(ents[r], routes[r]);
  const S = {
    g, L, call, concept, routes: concept ? CONCEPTS[concept].routes : PLAYS[call], los, firstDown: Math.min(100, los + g.toGo), t: 0, phase: "presnap", ents, cover,
    ball: { x: ents.QB.x, y: 0, h: 0, holder: "QB", flight: null },
    runSide: 1, // (a run goes to the strong side, the tight end's, unless the play is flipped)
    aim: null, steer: null, slideTo: null, text: "", ev: null, result: null, pick: null, shed: {}, pressureAt: 0, thrownAt: 0, endAt: 0, lane: 0, handoffAt: 0, tackler: null, broke: 0, log: [],
  };
  S.base0 = Object.fromEntries(Object.entries(ents).filter(([, e]) => e.side === "def").map(([k, e]) => [k, [e.x, e.y]])); S.cover0 = { ...cover };
  presnapLook(S, opts.scheme);
  return S;
}

// a receiver's route from where he stands (sideways legs mirror toward the middle from either side)
function layRoute(e, name) {
  const Rt = ROUTES[name]; if (!Rt) return;
  const inward = e.y < 0 ? 1 : -1; let x = e.x, y = e.y; const pts = [];
  for (const [up, side] of Rt.legs) { x = Math.min(107, x + up); y = clamp(y + side * inward, -HALF + 2.5, HALF - 2.5); pts.push({ x, y }); }
  e.path = pts; e.stop = !!Rt.stop; e.delay = Rt.delay || 0; e.more = Rt.more || 0; e.flatten = !!Rt.flat;
}

// ---------- at the line: flipping the play ----------
// Flip the play: the formation and every route the other way round (and a run to the other side). The
// defense lines up to the new strength, though now and then the safety walked down into the box
// doesn't rotate over with it.
export function flipPlay(S) {
  if (S.phase !== "presnap" || S.kind) return false;
  const s1 = S.ents.S1 && { y: S.ents.S1.y };
  for (const e of Object.values(S.ents)) { e.y = -e.y; if (e.path) for (const q of e.path) q.y = -q.y; } // (the defense lines up to the new strength)
  S.runSide = -(S.runSide || 1); S.flipped = !S.flipped;
  const { ents, cover } = S;
  for (const r of ["X", "Z", "SLOT"]) { const k = cover[r]; if (k && ents[k] && ents[r]) ents[k].y = ents[r].y + (ents[r].y < 0 ? 1 : -1) * 0.8; }
  if (ents[cover.TE] && ents.TE && cover.TE.startsWith("LB")) ents[cover.TE].y = ents.TE.y;
  if (S.dcall === "box" && s1 && rnd(S) < 0.35) ents.S1.y = s1.y; // (now and then the safety walked down doesn't rotate over: run away from him)
  S.box = boxCount(S);
  return true;
}

// ---------- the defense's call ----------
// The schemes: man or zone, how many deep, who comes. dcall is the family the rest of the field reads (the
// rush, the run fits); zones: each zone player's area (y across the field toward the offense's right, d
// yards off the ball, w half its width; deep ones play over the top of the deepest man in it).
export const DEF_SCHEMES = {
  cover1: { name: "COVER 1", dcall: "base", desc: "MAN, ONE DEEP" },
  cover2: { name: "COVER 2", dcall: "cover", desc: "ZONE, TWO DEEP", zone: { S0: { y: -11, d: 15, w: 13, deep: true }, S1: { y: 11, d: 15, w: 13, deep: true }, CB0: { y: -19, d: 3, w: 6 }, CB1: { y: 19, d: 3, w: 6 }, CB2: { y: -11, d: 9, w: 5 }, LB1: { y: -4, d: 9, w: 5 }, LB0: { y: 5, d: 9, w: 5 } } },
  cover3: { name: "COVER 3", dcall: "base", desc: "ZONE, THREE DEEP", zone: { CB0: { y: -17, d: 13, w: 9, deep: true }, CB1: { y: 17, d: 13, w: 9, deep: true }, S0: { y: 0, d: 14, w: 8, deep: true }, CB2: { y: -15, d: 6, w: 7 }, S1: { y: 14, d: 6, w: 7 }, LB1: { y: -5, d: 7.5, w: 6 }, LB0: { y: 5, d: 7.5, w: 6 } } },
  man2: { name: "2-MAN", dcall: "cover", desc: "MAN UNDER, TWO DEEP" },
  blitz: { name: "BLITZ", dcall: "blitz", desc: "A LINEBACKER COMES" },
  allout: { name: "ALL-OUT BLITZ", dcall: "blitz", allOut: true, desc: "BOTH LINEBACKERS COME" },
  runstop: { name: "RUN STOP", dcall: "box", desc: "EIGHT IN THE BOX" },
};
export const SCHEME_KEYS = Object.keys(DEF_SCHEMES);
// A defensive coordinator's call for the down and distance, leaning the way his team does (dStyle: how
// often it blitzes, loads the box, sits back in coverage)
export function pickScheme(S) {
  const g = S.g, st = S.g.sides?.a?.dStyle || { blitz: 0.22, box: 0.2, cover: 0.2 }, toGo = g.toGo ?? 10, down = g.down ?? 1, goal = (g.yard ?? 50) >= 92;
  let w = down >= 3 && toGo >= 7 ? { cover3: 30, cover2: 25, man2: 20, blitz: 13, allout: 7, cover1: 5 }
    : toGo <= 2 || goal ? { runstop: 40, cover1: 25, blitz: 20, allout: 10, cover3: 5 }
    : down === 1 ? { cover3: 30, cover1: 28, runstop: 15, cover2: 14, blitz: 10, man2: 3 }
    : { cover1: 28, cover3: 25, blitz: 18, cover2: 14, runstop: 10, man2: 5 };
  const lean = { blitz: st.blitz / 0.22, allout: (st.blitz / 0.22) * (st.allOut ? 2 : 1), runstop: st.box / 0.2, cover2: st.cover / 0.2, cover3: st.cover / 0.2, man2: st.cover / 0.2 };
  // (and what this offense has been doing: a team that keeps running sees the box loaded, one that keeps
  // throwing sees more men back)
  const T = S.tend, n = (T?.run || 0) + (T?.pass || 0), r = n >= 4 ? T.run / n : 0.45, run = clamp((r - 0.45) * 2.2, -0.6, 0.9);
  if (n >= 4) lean.runstop = (lean.runstop ?? 1) * (1 + run);
  if (n >= 4) for (const k of ["cover2", "cover3", "man2"]) lean[k] = (lean[k] ?? 1) * (1 - run * 0.6);
  w = Object.fromEntries(Object.entries(w).map(([k, v]) => [k, v * (lean[k] ?? 1)]));
  let u = rnd(S) * Object.values(w).reduce((a, b) => a + b, 0);
  for (const [k, v] of Object.entries(w)) { u -= v; if (u <= 0) return k; }
  return "cover1";
}
// A defensive call's diagram for its play card: where the eleven line up (yards off the ball, across), its
// zones (deep ones and the ones underneath), its blitzers, and whether the rest play man
export function defDiagram(scheme) {
  const sc = DEF_SCHEMES[scheme]; if (!sc) return null;
  const pos = Object.fromEntries(Object.entries(DEF_SPOTS).map(([k, [x, y]]) => [k, { x, y }]));
  const at = (k, x, y) => { if (pos[k]) { pos[k].x = x; if (y != null) pos[k].y = y; } };
  if (scheme === "cover2") { at("CB0", 2.2, -18); at("CB1", 2.2, 18); at("S0", 14, -11); at("S1", 14, 11); }
  if (scheme === "cover3") { at("CB0", 9, -17.2); at("CB1", 9, 17.2); at("S0", 14, 0); at("S1", 6, 9); }
  if (scheme === "man2") { at("S0", 14, -11); at("S1", 14, 11); }
  if (scheme === "runstop") at("S1", 4.5, 4.5);
  const blitz = scheme === "allout" ? ["LB1", "LB0"] : scheme === "blitz" ? ["LB1"] : [];
  for (const k of blitz) pos[k].x = 2.8;
  const zones = Object.entries(sc.zone || {}).map(([k, z]) => ({ k, x: z.d, y: z.y, w: z.w, deep: !!z.deep }));
  return { pos, zones, blitz, man: !sc.zone, name: sc.name, desc: sc.desc };
}
// Line the defense up in a scheme (from its base alignment, so a call can be changed before the snap)
export function applyScheme(S, scheme) {
  const sc = DEF_SCHEMES[scheme] || DEF_SCHEMES.cover1, { ents, los } = S, sg = S.flipped ? -1 : 1;
  for (const [k, [x, y]] of Object.entries(S.base0 || {})) if (ents[k]) { ents[k].x = x; ents[k].y = y * sg; }
  S.cover = { ...(S.cover0 || S.cover) };
  for (const r of ["X", "Z", "SLOT"]) { const k = S.cover[r]; if (k && ents[k] && ents[r]) ents[k].y = ents[r].y + (ents[r].y < 0 ? 1 : -1) * 0.8; }
  if (ents[S.cover.TE] && ents.TE && S.cover.TE.startsWith("LB")) ents[S.cover.TE].y = ents.TE.y;
  S.scheme = scheme; S.dcall = sc.dcall; S.allOut = !!sc.allOut; S.zone = null;
  const at = (k, x, y) => { const e = ents[k]; if (e) { e.x = Math.min(106.5, x); if (y != null) e.y = y * sg; } };
  if (sc.zone) {
    // zone: nobody has a man; everyone in the scheme drops to an area
    S.zone = { ...sc.zone };
    // a pair of mirrored zones goes to the men already on those sides (not across the formation: a linebacker
    // lined up right takes the right hook, the corner lined up on the right the deep right third; the corners
    // line up over whichever receivers they were matched with, so the left one can be either)
    for (const [a_, b_] of [["LB0", "LB1"], ["CB2", "S1"], ["CB0", "CB1"], ["S0", "S1"]]) { const za = S.zone[a_], zb = S.zone[b_], ea = ents[a_], eb = ents[b_]; if (za && zb && !!za.deep === !!zb.deep && Math.abs(za.y + zb.y) < 0.5 && ea && eb && (za.y * sg - zb.y * sg) * (ea.y - eb.y) < 0) { S.zone[a_] = zb; S.zone[b_] = za; } }
    for (const r of Object.keys(S.cover)) if (S.zone[S.cover[r]]) delete S.cover[r];
    if (scheme === "cover2") { for (const k of ["CB0", "CB1"]) { const e = ents[k]; if (e) e.x = los + 2.2; } at("S0", los + 14, -11); at("S1", los + 14, 11); } // (the corners up, rolled to the flats; two deep)
    if (scheme === "cover3") { for (const k of ["CB0", "CB1"]) { const e = ents[k]; if (e) e.x = los + 9; } at("S0", los + 14, 0); at("S1", los + 6, 9); } // (the corners off, bailing to the deep thirds; the strong safety down)
  }
  if (scheme === "man2") { at("S0", los + 14, -11); at("S1", los + 14, 11); }
  if (scheme === "runstop" && ents.S1) at("S1", los + 4.5, 4.5);
  if (scheme === "blitz") { const b = ents.LB1 || ents.LB0; if (b) b.x = Math.min(b.x, los + 2.8); }
  if (scheme === "allout") for (const k of ["LB1", "LB0"]) { const b = ents[k]; if (b) b.x = Math.min(b.x, los + 2.8); }
  if(['cover1','man2','allout'].includes(scheme)){
    for(const k of ['X','Z','SLOT']){
      const db=ents[S.cover[k]],wr=ents[k];
      if(db&&wr&&db.key.startsWith('CB')&&K.press(db.p)>=K.release(wr.p)-12)
        db.x=los+(k==='SLOT'?1.35:.86);
    }
  }
  S.box = boxCount(S);
}
// The defense's call shows before the snap: eight in the box (the strong safety walks down), two deep
// (both safeties back and wide), corners off in a three-deep shell, or linebackers creeping up to blitz.
// Read it and pick the play that beats it.
// (the call is made before the offense picks its play, from the down, the distance and what it's seen: the
// field shows it while the play is being picked, and a quarterback who doesn't like it can audible)
function presnapLook(S, scheme) { applyScheme(S, DEF_SCHEMES[scheme] ? scheme : pickScheme(S)); }
// What the quarterback reads from the defense's alignment: the shell (one safety deep or two), whether
// the corners are pressed or off, who's walked up, and the men in the box
export const SHELL_LOOK = { cover1: "1-HIGH, PRESS MAN", cover2: "2-HIGH, CORNERS SQUAT", cover3: "1-HIGH, CORNERS OFF", man2: "2-HIGH, PRESS MAN", blitz: "LINEBACKER WALKED UP", allout: "ZERO - BOTH BACKERS UP", runstop: "SAFETY WALKED DOWN" };
export const lookText = (S) => `THEY SHOW: ${SHELL_LOOK[S.scheme] || "BASE"} - ${S.box ?? boxCount(S)} IN BOX`;
// A look that isn't what it seems: now and then (more against a tougher defense) the shell rotates at the
// snap: two high spins to one deep, one high rolls to two, a walked-up linebacker bluffs and drops back out
const DISGUISE = { cover1: ["cover3", "cover2"], cover3: ["cover1", "cover2"], cover2: ["cover3", "cover1"], man2: ["cover3", "cover1"], blitz: ["cover3", "cover1"], allout: ["cover1"], runstop: ["cover1"] };
export function disguiseFor(S, scheme, dlv) {
  const p = dlv === "allpro" ? 0.24 : dlv === "pro" ? 0.13 : 0, opts = DISGUISE[scheme];
  return opts && rnd(S) < p ? opts[Math.floor(rnd(S) * opts.length)] : null;
}
function rotate(S, scheme) {
  const at = Object.fromEntries(Object.values(S.ents).filter((e) => e.side === "def").map((e) => [e.key, [e.x, e.y]]));
  const box = S.box; applyScheme(S, scheme); S.box = box;
  for (const [k, [x, y]] of Object.entries(at)) { S.ents[k].x = x; S.ents[k].y = y; } // (from where they stood: they move to the new call after the snap)
}
// men in the box: inside the tight ends and within seven yards of the line
export const boxCount = (S) => Object.values(S.ents).filter((e) => e.side === "def" && e.x - S.los < 7.5 && Math.abs(e.y) < 9.5).length;

export function snap(S) {
  if (S.disguise && S.disguise !== S.scheme && !S.kind) { S.shown = S.scheme; rotate(S, S.disguise); }
  const { ents, call } = S;
  S.phase = "live"; S.t = 0;
  const isPass = call.startsWith("pass");
  for (const r of ELIGIBLE) { const e = ents[r]; if (!e) continue; e.mode = isPass ? "route" : r === "RB" ? "back" : "block"; }
  // who blocks which lineman: the man over him, except on an outside run, where the center takes over the
  // play-side tackle (a combo, the way zone teams run it) and frees the play-side guard to climb to the
  // linebacker: he starts a step nearer him and is already moving his way
  const outside = !isPass && (CONCEPTS[S.concept]?.run?.lane ?? 0) > 10, ps = S.runSide || 1;
  S.olVs = outside ? { ...OL_VS, [ps > 0 ? "DL2" : "DL1"]: "C" } : OL_VS;
  if (isPass) for (const r of ["X", "Z", "SLOT", "TE"]) {
    const e = ents[r], c = ents[S.cover[r]]; if (!e) continue;
    // a corner up on him jams him at the line: his release against the corner's press costs (or saves) a beat
    if (c && c.key.startsWith('CB') && hyp(c.x-e.x,c.y-e.y)<2.65){
      const jam=clamp(.17+(K.press(c.p)-K.release(e.p))*.009,.07,.35);
      e.delay=Math.max(e.delay||0,jam);
      e.jam={other:c.key,until:jam+.12};c.jam={other:r,until:jam+.12};
    }
    e.deepTop = topSpeed({ ...e.p, spd: K.deepSpeed(e.p) }); // his speed once he's into his stride downfield
  }
  for (const k of LINE) if (ents[k]) ents[k].mode = "block";
  // the defense's call, from its own tendencies (the coordinator's scheme and game plan, as the engine uses them)
  const st = S.g.sides?.a?.dStyle || { blitz: 0.22, box: 0.2, cover: 0.2 }, u = rnd(S);
  if (S.dcall == null) S.allOut = !!st.allOut;
  if (S.dcall == null) S.dcall = u < st.blitz ? "blitz" : u < st.blitz + st.box ? "box" : u < st.blitz + st.box + st.cover ? "cover" : "base";
  S.drive = {}; S.flash = [];
  for (const k of ["DL0", "DL1", "DL2", "DL3"]) {
    const d = ents[k], o = ents[S.olVs[k]]; if (!d) continue;
    if (isPass) {
      // his best move against the part of the lineman's game that answers it: a swim against his hands,
      // a spin against his feet, a bull rush against his anchor
      const MOVES = [["swim", "handUse", "SWIM"], ["spin", "footwork", "SPIN"], ["bullRush", "anchor", "BULL RUSH"]];
      const [move, counter, label] = MOVES.reduce((b, m) => ((d.p.posAttrs?.[m[0]] ?? 0) > (d.p.posAttrs?.[b[0]] ?? 0) ? m : b));
      // half his pass-rush grade (and get-off), half his best move against the lineman's answer to it
      const rush = K.skill(d.p, [["passRush", 0.75], ["getOff", 0.25], ["blitzing", 1]], 0.15) * 0.5 + K.skill(d.p, [[move, 1]], 0.1) * 0.5;
      const blk = o ? K.passBlock(o.p) * 0.55 + K.skill(o.p, [[counter, 1]], 0.1) * 0.45 : 50;
      // (a blitz brings games up front too: twists and slants free a rusher a beat sooner; dropping eight gives the line time)
      // (the gap between them: a tenth of a second a point up to 10 points, less after that, so a mismatch on paper
      // is a man who wins quicker, not one who's on the quarterback the instant the ball's snapped every time)
      const gap = blk - rush, gapT = Math.abs(gap) <= 10 ? gap * 0.1 : Math.sign(gap) * (1 + (Math.abs(gap) - 10) * 0.04);
      S.shed[k] = clamp((S.userOff ? 1.65 : 1.85) + CAL.rush + dOff(S, "rush") + gapT - K.edge(K.getOff(d.p)) * 0.02 + rnd(S) * 1.5 + (S.dcall === "cover" ? 0.35 : S.dcall === "blitz" ? -0.15 - Math.min(0.8, Math.max(0, rush - 60) * 0.035) : 0), 1.15, 6.5); // (on a blitz a great rusher is on the quarterback much sooner)
      d.move = label;
    } else {
      // the run: who wins at the point of attack, and by how much: the line drives him back, or he walks it into the backfield
      const rush = K.runStop(d.p), blk = o ? K.runBlock(o.p) : 50;
      S.shed[k] = clamp(1.5 + (blk - rush) * 0.06 + rnd(S) * 1.8 - (S.dcall === "box" ? 0.25 : 0), 0.5, 5);
      S.drive[k] = clamp((blk - rush) * 0.12 + (rnd(S) - 0.5) * 0.8 - 0.45, -2.5, 2.4); // yards a second the pile moves
      d.penetrating = S.drive[k] < -0.7; // he's walking his man into the backfield: he can make the play from there
    }
    d.mode = "rush";
  }
  for (const k of ["LB0", "LB1", "CB0", "CB1", "CB2", "S0", "S1"]) if (ents[k]) ents[k].mode = "cover";
  if (S.dcall === "box" && !isPass && ents.S1) ents.S1.mode = "box"; // the eighth man down in the box
  // run blocking assignments: the uncovered center climbs to the MIKE, the tight end takes the SAM;
  // everyone else has the man over him, then climbs to whoever's next
  if (!isPass) { if (ents.C) ents.C.assign = ents.LB1 ? "LB1" : "LB0"; if (ents.TE) ents.TE.assign = ents.LB0 ? "LB0" : "S1"; }
  // the blitz: the MIKE (or SAM) comes; the safety takes his man; the back picks him up if he can
  if (S.dcall === "blitz" && isPass) {
    const bk = ents.LB1 ? "LB1" : ents.LB0 ? "LB0" : null;
    if (bk) {
      const bl = ents[bk]; bl.mode = "blitz"; bl.x = Math.min(bl.x, S.los + 2.5); // he walked up to the line
      for (const r of Object.keys(S.cover)) if (S.cover[r] === bk) S.cover[r] = ents.S1 ? "S1" : bk;
      const rb = ents.RB, staysIn = rb && (S.routes || ROUTES_OF(S.call)).RB === "check";
      if (staysIn && rnd(S) < clamp(0.65 + K.edge(K.passBlock(rb.p)) * 0.012, 0.3, 0.95)) { rb.mode = "protect"; rb.path = []; S.pickup = bk; }
      S.flash.push({ key: bk, text: "BLITZ", until: 1.2 });
      // an all-out call: the other linebacker comes too (the corners are on an island)
      const bk2 = bk === "LB1" ? "LB0" : null, b2 = bk2 && ents[bk2];
      if (S.allOut && b2) { b2.mode = "blitz"; b2.x = Math.min(b2.x, S.los + 2.5); for (const r of Object.keys(S.cover)) if (S.cover[r] === bk2) S.cover[r] = ents.S0 && S.cover[r] !== "S1" ? "S0" : bk2; S.flash.push({ key: bk2, text: "BLITZ", until: 1.2 }); }
    }
  }
  // A recognised overload slides the centre to the unassigned rusher.
  if(isPass && (S.scheme==='blitz'||S.scheme==='allout') && K.qbPoise(ents.QB.p)>=76)
    S.slideC=true;
  ents.QB.mode = isPass ? "dropback" : "handoff";
  if (!isPass) {
    const R = CONCEPTS[S.concept]?.run, side = S.runSide || 1;
    S.handoffAt = R?.hand ?? 0.7; S.lane = R ? side * R.lane : call === "run_outside" ? side * 14 : side * 4.2;
    if (R) {
      // the box: a light box (five) helps the run, a loaded one (six, seven) hurts it (more for runs between the
      // tackles); then the scheme against the front it sees (a counter against a blitz, a toss against eight in the box...)
      const adj = (5.5 - (S.box ?? 5.5)) * R.box + (R.base || 0) + (R.vs?.[S.dcall] || 0);
      for (const k of ["DL0", "DL1", "DL2", "DL3"]) { if (S.shed[k] != null) S.shed[k] = clamp(S.shed[k] + adj, 0.4, 5.5); if (S.drive[k] != null) S.drive[k] = clamp(S.drive[k] + adj * 0.6, -2.5, 2.6); }
      S.runAdj = adj;
      // a power or counter: the backside guard pulls across and leads through the hole on the linebacker
      // an outside run (a stretch, a toss): the play is won or lost at the edge. The tight end reaches the man
      // who sets it (the outermost man in the box on that side) and the center climbs to the linebacker inside
      // him, instead of the inside run's blocks that leave the edge man free to make the play in the backfield
      if (R.lane > 10) {
        const front = ["LB0", "LB1", "S1", "CB2"].map((q) => ents[q]).filter((q) => q && q.x - S.los < 7.5 && q.mode !== "blitz" && Math.abs(q.y) < 14);
        const edge = front.filter((q) => q.y * side > 2).sort((a, b) => b.y * side - a.y * side)[0];
        const inside = ["LB0", "LB1"].map((q) => ents[q]).filter((q) => q && q !== edge).sort((a, b) => Math.abs(a.y - side * 3) - Math.abs(b.y - side * 3))[0];
        if (edge && ents.TE) ents.TE.assign = edge.key;
        if (ents.C) ents.C.assign = null; // (he has the tackle: see olVs)
        const pg = side > 0 ? ents.RG : ents.LG; if (pg && inside) pg.assign = inside.key;
        // the play-side receiver cracks back on the force (a safety or nickel down around the tight end, between
        // him and the receiver), the man who'd otherwise turn the run in; with nobody there he takes the corner
        const wr = side > 0 ? ents.Z : ents.X;
        if (wr) { const force = ["S1", "S0", "CB2", "LB0", "LB1"].map((q) => ents[q]).filter((q) => q && q !== edge && q !== inside && q.x - S.los < 8 && q.y * side > Math.abs(ents.TE?.y ?? 9) - 3 && q.y * side < Math.abs(wr.y) - 1).sort((a, b) => a.x - b.x)[0];
          wr.assign = force ? force.key : null; }
      }
      if (R.pull) { const g_ = side > 0 ? ents.LG : ents.RG, lb = side > 0 ? (ents.LB0 ? "LB0" : "LB1") : (ents.LB1 ? "LB1" : "LB0"); if (g_) { g_.assign = lb; g_.pull = true; } }
    }
  }
}

// Man coverage on one receiver: on his hip, shaded inside; a better cover man stays tighter and reads the break
// sooner (a zone defender with a man in his area plays him the same way)
function manCover(S, d, r, dt) {
  const cov = K.coverMan(d.p);
  // a linebacker in man on a tight end or a back is the mismatch: a step slower out of every break and further off
  // him (he's a run defender turning and running), and a faster man runs away from him
  const lbMan = d.p?.pos === "LB", fast = clamp((r.top - d.top) / 1.2, 0, 1);
  const q = clamp(0.96 + (cov - 78) * 0.003, 0.87, 1.02), trail = ((r.mode === "settle" ? 0.8 : 1.25) + clamp(85 - cov, 0, 30) * 0.025 + (lbMan ? CAL.lbMan * 0.6 : 0) + fast * 0.4) * CAL.trail, in_ = r.y > 0 ? -0.7 : 0.7;
  // he reads the receiver's moves a beat late (later for a lesser cover man): what he mirrors is a smoothed
  // copy of the receiver's velocity, so a sharp cut opens a window before he reacts. Leverage: shaded inside,
  // he's already there for a break inside (a slant, a dig) and a step late on one outside (an out, a corner)
  // (a sharp route runner still wins the inside break against a lesser cover man: the slant against man)
  const lever = r.vy * in_ > 1 ? clamp(0.55 + (K.routeSkill(r.p) - cov) * 0.025, 0.5, 1.2) : r.vy * in_ < -1 ? 1.25 : 1;
  const under = r.x - S.los < 9 ? 0.75 : 1; // (underneath he's squatting on the short stuff: he reacts quicker)
  // (on every other break too, a sharp route runner against a lesser cover man buys a step; a great cover man takes it back)
  const craft = r.vy * in_ > 1 ? 1 : clamp(1 + (K.routeSkill(r.p) - cov) * 0.012, 0.85, 1.3);
  const lag = (0.36 + Math.max(0, 90 - cov) * 0.012) * lever * craft * CAL.lag * under * dOff(S, "lag") * (lbMan ? 1 + CAL.lbMan * 0.35 : 1), k = Math.min(1, dt / lag);
  if (d.rvFor !== r.key) { d.rv = { vx: d.vx, vy: d.vy }; d.rvFor = r.key; } // (a new man: he starts from his own feet)
  d.rv.vx += (r.vx - d.rv.vx) * k; d.rv.vy += (r.vy - d.rv.vy) * k;
  // a man running across the field: he takes the angle that cuts him off, a step ahead, rather than chasing
  const crossing = Math.abs(r.vy) > Math.abs(r.vx) * 1.3 && Math.abs(r.vy) > 3;
  // (a good cover man takes the angle a step ahead of a crosser; a linebacker on a tight end or a back, or anyone on a
  // faster man, chases him across from behind: the drag and the flat are how a tight end beats a linebacker)
  const chase = crossing ? (lbMan ? CAL.lbMan * 1.1 : 0) + fast * 0.9 : 0;
  const lx = r.x - r.vx * 0.05, ly = crossing ? r.y + r.vy * clamp(0.12 + (cov - 60) * 0.004, 0.06, 0.26) - Math.sign(r.vy) * chase : r.y - r.vy * 0.05;
  const beaten = r.x > d.x + 1 ? 1 + (K.recovery(d.p) - 75) * 0.003 : 1; // beaten: his recovery speed closes it back up
  const sp_ = hyp(r.vx, r.vy), along = sp_ > 1 ? clamp(Math.abs(r.vx) / sp_, 0.35, 1) : 1;
  mirror(d, r, lx - trail * along, ly + (crossing ? 0 : in_), dt, q * beaten, crossing ? 1.2 : r.mode === "settle" ? 1.8 : 0.9, d.rv); // (a man who's stopped: he drives on him)
}
// A zone defender: a deep one stays over the top of the deepest receiver in his area (his range and
// instincts give him his cushion); one underneath drops to his spot and walls off the man who comes into it,
// sitting in his throwing lane (his zone coverage, awareness, play recognition and instincts set how far he
// reaches and how soon he sees it)
function zoneDrop(S, d, z, dt) {
  const { ents } = S, sg = S.flipped ? -1 : 1, zy = z.y * sg, zx = Math.min(106, S.los + z.d);
  const recv = ELIGIBLE.map((r) => ents[r]).filter((e) => e && e.mode !== "block" && e.mode !== "protect" && e.mode !== "back" && !(e.delay && S.t < e.delay));
  if (z.deep) {
    // over the top of the deepest man in his area; with nobody deep he comes down on what's in front of him
    // (his third, his half: the man in it, not one in the next; the middle man's area takes in both seams, a step
    // either side of it, since nobody else is deep there)
    const area = z.w + (Math.abs(zy) < 4 ? 4.5 : 0);
    let deep = null; for (const e of recv) if (Math.abs(e.y - zy) < area && e.x > S.los + 3 && (!deep || e.x > deep.x)) deep = e;
    // two going deep in his area (both seams in the middle; the outside man and the seam in a half): he stays deeper
    // than both and splits them, reading the quarterback, so he can get to either throw (the ball in the air sends him to it)
    const twins = recv.filter((e) => Math.abs(e.y - zy) < area && e.x > S.los + 5 && e.vx > 1.5);
    if (twins.length >= 2) { const sr2 = safetyRange(d.p), dx2 = Math.max(...twins.map((e) => e.x + Math.max(0, e.vx) * 0.45)), my = twins.reduce((a, e) => a + e.y, 0) / twins.length; steer(d, Math.min(106, Math.max(zx, dx2 + 2 + sr2.cushion * 0.7)), my, dt, Math.min(1.02, sr2.pace + 0.06)); return; }
    // a man past the underneath zones in his area: he's his, played over the top (man coverage, from depth)
    if (deep && deep.x > S.los + 9 && Math.abs(deep.x - d.x) < 9) { const cov = K.coverMan(d.p), q = clamp(0.96 + (cov - 78) * 0.003, 0.88, 1.02); if (d.rvFor !== deep.key) { d.rv = { vx: d.vx, vy: d.vy }; d.rvFor = deep.key; } const k_ = Math.min(1, dt / (0.4 + Math.max(0, 90 - cov) * 0.01)); d.rv.vx += (deep.vx - d.rv.vx) * k_; d.rv.vy += (deep.vy - d.rv.vy) * k_; mirror(d, deep, deep.x + 3.2 + clamp(cov - 70, 0, 25) * 0.03 + Math.max(0, deep.vx) * 0.18, deep.y + (deep.y > zy ? -0.4 : 0.4), dt, q, 1.1, d.rv); return; } // (with a cushion: on top of him, not level)
    // (a man still running up the field keeps him at his depth or deeper: nobody gets behind a deep defender; he
    // only comes down once the route has broken off in front of him)
    const sr = safetyRange(d.p), floor = deep ? (deep.vx > 1.5 ? Math.max(zx, deep.x + Math.max(0, deep.vx) * 0.4 + 2 + sr.cushion * 0.5) : Math.max(S.los + 8, Math.min(zx, deep.x + 3.5))) : zx;
    const tx = Math.min(106, Math.max(floor, deep ? deep.x + 1.2 + sr.cushion * 0.6 + Math.max(0, deep.vx) * sr.anticip * 0.3 : zx)), ty = deep ? zy + clamp(deep.y - zy, -z.w, z.w) * 0.8 : zy;
    steer(d, tx, ty, dt, Math.min(1, sr.pace + 0.03)); return;
  }
  // underneath: a match zone. He drops; a man who comes into his area he picks up and stays on (in his throwing
  // lane, a step inside and underneath) until he leaves it; then back to his spot
  const zs = zoneSkill(d.p), reach = z.w + 2.5 + (zs - 60) * 0.05 + dZone(S), lead = clamp(0.2 + (zs - 55) * 0.01 + dZone(S) * 0.08, 0.1, 0.75), pace = clamp(0.92 + (zs - 60) * 0.004, 0.88, 1.04);
  if (S.t < 0.1 + clamp((80 - zs) * 0.008, 0, 0.3)) { steer(d, zx, zy, dt, 0.9); return; } // (his drop, while he reads it)
  let m = d.zm && ents[d.zm];
  const sink = z.d <= 6 ? 7.5 : 5; // (a curl/flat man sinks under the out and the corner; a hook man hands off sooner)
  // the seam carry: an inside man running straight up the field (the slot or tight end on a seam) isn't handed off
  // at the sticks: the man on him walls him and carries him up the field, so the deep men aren't left with two in
  // their area (cover 3: the hook and curl men carry the seams to the free safety's depth; cover 2: the middle
  // linebacker runs with a seam all the way down the middle, between the safeties, the Tampa 2 way)
  const seam = (e) => e.vx > 2.5 && Math.abs(e.vy) < 2.4 && Math.abs(e.y) < 14 && e.x - S.los > 3;
  const carry = S.scheme === "cover2" && Math.abs(zy) < 7 ? 26 : z.d <= 6 ? 10 : 12;
  // (a cover 2 corner with nobody in his flat sinks under the outside man going deep (a cloud corner's re-route and
  // carry), so the safety over the top can stay between him and the seam)
  const cloud = (e) => S.scheme === "cover2" && z.d <= 4 && e.vx > 2.5 && Math.abs(e.y - zy) < z.w + 2 && !recv.some((o) => o !== e && Math.abs(o.y - zy) < z.w + 3 && o.x - S.los < 7 && o.vx < 2.5);
  const lets = (e) => (seam(e) ? carry : cloud(e) ? 12 : sink);
  if (m && (Math.abs(m.y - zy) > z.w + 2.5 + (seam(m) ? 2 : 0) || m.x - zx > lets(m) || m.mode === "block")) m = d.zm = null; // (a crosser who's left his area is the next man's) // (he's run out of the area, or up the field into a deep zone: hand him off)
  // the man to take: the most urgent one in his area (the shorter threat first: a man in the flat before one going
  // deep), checked all the time; he switches only to a clearly more urgent man
  // (a curl/flat man plays inside-out: a man breaking inside, away from his sideline, is the hook man's; he widens to the flat)
  // (a curl/flat man reads the inside receiver: with a man in the flat he widens to it and gives the inside break
  // to the hook man; with nobody there he walls the slant off, carrying it inside)
  { const flatZone = z.d <= 6, out = Math.sign(zy) || 1, inFlat = (o) => Math.abs(o.y - zy) < z.w && o.x - S.los < 6 && o.vy * out > -1;
    const score = (e) => Math.abs(e.y - zy) + Math.max(0, e.x - zx) * 1.2 + Math.max(0, zx - e.x) * 0.4 + (flatZone && e.vy * out < -1.5 && recv.some((o) => o !== e && inFlat(o)) ? 6 : 0);
    let best = null, bs = 1e9; for (const e of recv) { const dy = Math.abs(e.y - zy), dx = e.x - zx; if (dy > reach || dx > lets(e) || dx < -8) continue; if (Object.values(ents).some((o) => o !== d && o.zm === e.key)) continue; const sc = score(e); if (sc < bs) { bs = sc; best = e; } }
    if (best && (!m || score(best) < score(m) - 5)) m = best; d.zm = m?.key || null; }
  // a hook man (not the curl/flat man) with a man breaking inside toward him, short: he gets into the throwing lane
  // between the quarterback and where the receiver's going (robbing the slant), the sooner the better he reads it
  const qb = ents.QB;
  if (!m && qb && z.d > 6) {
    for (const e of recv) {
      if (Object.values(ents).some((o) => o !== d && o.zm === e.key)) continue;
      const inward = e.vy * -Math.sign(e.y || 1);
      if (inward > 1.5 && e.x - S.los < 10 && Math.abs(e.y - zy) < z.w + 7 + dZone(S) && Math.abs(e.y) > Math.abs(zy) - 1) { m = e; d.zm = e.key; break; }
    }
  }
  if (m && qb && z.d > 6 && m.x - S.los < 10 && m.vy * -Math.sign(m.y || 1) > 1.5) {
    const look = 0.3 + clamp((zs - 60) * 0.006, 0, 0.25) + dZone(S) * 0.06, lx = m.x + m.vx * look, ly = m.y + m.vy * look, k = 0.72;
    steer(d, qb.x + (lx - qb.x) * k, qb.y + (ly - qb.y) * k, dt, pace);
    return;
  }
  if (m) manCover(S, d, m, dt);
  else steer(d, zx, zy, dt, 0.9);
}
// zone coverage (a linebacker with no man): zone coverage, awareness, play recognition, instincts
const zoneSkill = (p) => K.skill(p, [["zoneCov", 0.6], ["zoneAwr", 0.5], ["playRec", 0.4], ["instincts", 0.3], ["coverage", 0.3]], 0.2);
// a deep safety: range and instincts keep him on top of the deep man; a poor one gives up the cushion
const safetyRange = (p) => { const r = K.skill(p, [["range", 0.7], ["zoneCov", 0.4], ["instincts", 0.3], ["playRec", 0.3], ["spd", 0.3]], 0.2), u = clamp((r - 55) / 40, 0, 1.1); return { cushion: 0.5 + u * 2.5, anticip: 0.3 + u * 0.6, pace: clamp(0.88 + u * 0.13, 0.86, 1.02), read: u }; };

import {receptionGeometry,landingRecovery} from '../interaction45.js';
// ---------- movement ----------
// Accelerate toward a point: velocity bends toward the target at his acceleration, capped at his
// top speed (`mult` scales it). Returns the distance still to go.
// the run after a catch: right on the catch a man is easy to bring down; half a second on he has his feet
// under him and runs like a back (a touch less)
const yacK = (S) => (S.catchAt == null ? CAL.yac : S.t - S.catchAt < 0.5 ? CAL.yacCatch : CAL.yacOpen);
// a man who hasn't turned yet: carried on by his momentum, slowing as he plants to turn
function drift(e, dt) { const k = Math.max(0, 1 - 3 * dt); e.vx *= k; e.vy *= k; e.x += e.vx * dt; e.y += e.vy * dt; }
function steer(e, tx, ty, dt, mult = 1, through = false) {
  const dx = tx - e.x, dy = ty - e.y, d = hyp(dx, dy), top = e.top * mult;
  if (d < 0.08) { if (!through) brake(e, dt); else { e.x += e.vx * dt; e.y += e.vy * dt; } return 0; }
  const want = through ? top : Math.min(top, d / Math.max(dt, 0.001) * 0.5 + 1.5); // ease in as he arrives (unless he's running through it)
  let wx = (dx / d) * want, wy = (dy / d) * want;
  // Brake on the outside foot before redirecting momentum. Avoid re-triggering
  // a plant on each tick of one sustained change of direction.
  const speed2=e.vx*e.vx+e.vy*e.vy;
  if(speed2>20 && want>2 && (e.vx*wx+e.vy*wy)<.69*Math.sqrt(speed2)*want){
    if(!e.plantLock){e.plantLock=.26;e.plant=.095/(e.mobility||1);e.outside=e.vx*wy-e.vy*wx>0?-1:1}
    if(e.plant>0){wx*=.64;wy*=.64}
  }
  const ax = wx - e.vx, ay = wy - e.vy, a = hyp(ax, ay), cap = e.acc * dt;
  if (a <= cap) { e.vx = wx; e.vy = wy; } else { e.vx += (ax / a) * cap; e.vy += (ay / a) * cap; }
  const sp = hyp(e.vx, e.vy); if (sp > top) { e.vx *= top / sp; e.vy *= top / sp; }
  e.x += e.vx * dt; e.y += e.vy * dt;
  if (Math.abs(e.vx) > 0.8) e.face = e.vx > 0 ? 1 : -1;
  return hyp(tx - e.x, ty - e.y);
}
// Mirror a moving man: run at his velocity, bending toward a point on him (his hip), so a cover
// man stays in step instead of settling on a spot and watching him run by.
function mirror(e, r, px, py, dt, mult = 1, gain = 2.2, rv = r) {
  const top = e.top * mult;
  let wx = rv.vx + (px - e.x) * gain, wy = rv.vy + (py - e.y) * gain;
  const w = hyp(wx, wy); if (w > top) { wx *= top / w; wy *= top / w; }
  // a cover man who has to reverse (out of his backpedal to drive on a comeback, or turning to run with a man
  // who's gone by) plants his outside foot first, the same as anyone changing direction: a shorter plant for
  // a better cover man (his hips). The art holds the planted stride for it.
  const sp2 = e.vx * e.vx + e.vy * e.vy, ww = hyp(wx, wy);
  if (sp2 > 16 && ww > 2 && e.vx * wx + e.vy * wy < 0.3 * Math.sqrt(sp2) * ww) {
    if (!e.plantLock) { e.plantLock = 0.3; e.plant = clamp(0.1 - (K.coverMan(e.p) - 75) * 0.002, 0.05, 0.12) / (e.mobility || 1); e.outside = e.vx * wy - e.vy * wx > 0 ? -1 : 1; }
    if (e.plant > 0) { wx *= 1 - 0.18 * CAL.plant; wy *= 1 - 0.18 * CAL.plant; }
  }
  const ax = wx - e.vx, ay = wy - e.vy, a = hyp(ax, ay), cap = e.acc * dt;
  if (a <= cap) { e.vx = wx; e.vy = wy; } else { e.vx += (ax / a) * cap; e.vy += (ay / a) * cap; }
  e.x += e.vx * dt; e.y += e.vy * dt;
  if (Math.abs(e.vx) > 0.8) e.face = e.vx > 0 ? 1 : -1;
}
function brake(e, dt) { const k = Math.max(0, 1 - 12 * dt*(e.mobility||1)); e.vx *= k; e.vy *= k; e.x += e.vx * dt; e.y += e.vy * dt; }
const aheadOf = (e, T) => ({ x: e.x + e.vx * T, y: clamp(e.y + e.vy * T, -HALF + 0.5, HALF - 0.5) });
// Where a receiver will be in T seconds: along what's left of his route at his pace, through his breaks (a slant
// thrown as he plants is thrown to the slant, not up the field he was running a moment ago); a route that sits
// down stays sat, one that runs on keeps going the way its last leg went.
export function routeAhead(S, e, T) {
  if (e.mode !== "route" || !e.path?.length) return aheadOf(e, T);
  const v = Math.max(hyp(e.vx, e.vy), e.top * 0.85);
  let x = e.x, y = e.y, px = e.last?.x ?? e.x - 1, py = e.last?.y ?? e.y, d = v * Math.max(0, T - Math.max(0, (e.delay || 0) - S.t));
  for (const q of e.path) { const L = hyp(q.x - x, q.y - y); if (L >= d) return { x: x + ((q.x - x) * d) / (L || 1), y: clamp(y + ((q.y - y) * d) / (L || 1), -HALF + 0.5, HALF - 0.5) }; d -= L; px = x; py = y; x = q.x; y = q.y; }
  if (e.stop) return { x, y };
  const L = hyp(x - px, y - py) || 1; return { x: Math.min(107, x + ((x - px) / L) * d), y: clamp(y + ((y - py) / L) * d, -HALF + 0.5, HALF - 0.5) };
}
// where to run to meet a moving man: the point he reaches when the chaser, at full speed, can
// be there too (the usual quadratic); if he can't be caught, cut off his lane up the field
function intercept(d, c, lead = 1) {
  const rx = c.x - d.x, ry = c.y - d.y, v = Math.max(d.top * 0.98, 1);
  if (hyp(rx, ry) < 3.5) return { x: c.x + c.vx * 0.15, y: c.y + c.vy * 0.15 }; // on him: go get him
  const a = c.vx * c.vx + c.vy * c.vy - v * v, b = 2 * (rx * c.vx + ry * c.vy), cc = rx * rx + ry * ry;
  let T;
  if (Math.abs(a) < 1e-6) T = -cc / (b || -1);
  else { const disc = b * b - 4 * a * cc; if (disc < 0) T = -1; else { const q = Math.sqrt(disc), t1 = (-b - q) / (2 * a), t2 = (-b + q) / (2 * a); T = Math.min(...[t1, t2].filter((t) => t > 0)); } }
  if (!(T > 0) || !Number.isFinite(T)) T = clamp(hyp(rx, ry) / v, 0, 2.5) + 0.4; // can't get there: aim ahead of him anyway
  T = Math.min(T, 3) * lead;
  return { x: c.x + c.vx * T, y: clamp(c.y + c.vy * T, -HALF, HALF) };
}
// The day's weather on the field (g.wxE from weather.js; g.wind set by the arcade): snow takes the
// footing, rain the grip, and the wind carries the ball. The teams change ends every quarter, so
// a wind at your back in the first quarter is in your face in the second.
export const wxField = (g) => g?.wxE || {};
export function windNow(g) {
  const w = g?.wind; if (!w || !w.mph) return { x: 0, y: 0, mph: 0 };
  const flip = g.qtr % 2 === 0 ? -1 : 1; // (overtime keeps the fourth quarter's ends)
  return { x: w.x * flip, y: w.y * flip, mph: w.mph };
}
export const separation = (S, r) => { const e = S.ents[r], c = S.ents[S.cover[r]]; if (c) return hyp(e.x - c.x, e.y - c.y); let best = 9; for (const d of Object.values(S.ents)) if (d.side === "def" && d.mode !== "rush" && d.down <= 0) best = Math.min(best, hyp(e.x - d.x, e.y - d.y) - hyp(d.vx, d.vy) * 0.25); return Math.max(0, best * 0.6); }; // (zone: the nearest man who could make a play, and he closes on the throw: a window is tighter than it looks)
// the nearest defender who could make a play (a lineman still tied up with his blocker can't)
const nearestDef = (S, x, y, skip = null) => { let best = null, bd = 99; for (const k of Object.keys(S.ents)) { const d = S.ents[k]; if (d.side !== "def" || d.down > 0 || k === skip || (d.mode === "rush" && !d.penetrating) || d.heldUntil > S.t) continue; const dd = hyp(d.x - x, d.y - y); if (dd < bd) { bd = dd; best = d; } } return [best, bd]; };

// The pocket closing: once the rush is into him, a pass blocker gives ground (about two thirds of a yard a second, more
// to a bull rush, less for a lineman who anchors), so the man who finally beats him is a few steps from the quarterback.
function pocketPush(S, dl) {
  if (!dl || dl.mode !== "rush" || S.t < 0.7) return 0;
  const bull = dl.move === "BULL RUSH" ? 1.3 : 1;
  return Math.min(3.2, (S.t - 0.7) * 0.65 * bull);
}
// A blocker on a defender: he's tied up for a spell set by his run blocking against the
// defender's shedding, then gets off and can't be caught by the same man again for a moment.
function block(S, b, d) {
  const bl = K.runBlock(b.p), sh = K.runStop(d.p);
  // (an outside run takes about twice as long to get to the edge as an inside one takes to hit the line: the blocks
  // out on the perimeter, the tight end's and the receivers', are sustained until the back's gone by)
  d.heldUntil = S.t + clamp(0.9 + (S.olVs !== OL_VS && S.olVs && S.userOff && !LINE.includes(b.key) ? 0.6 : 0) + (bl - sh) * 0.05 + rnd(S) * 0.6 + (S.careerKey === b.key ? S.cPunch || 0 : 0), 0.25, 3.6); // (Career Mode: your timed punch holds him longer, a late one less)
  d.heldBy = b.key; d.freeOf = { key: b.key, until: d.heldUntil + 1.0 }; // (a man who sheds him is free of him for a second: this sat inside the comment above, so it never ran)
  if (b.mode === "escort") d.heldUntil = S.t + (d.heldUntil - S.t) * CAL.escort; // (a receiver's block in the open, after the catch: a shove that slows a man, not a lineman's drive)
  b.blocking = d.key;
}
const canBlock = (S, b, d) => d.side === "def" && d.down <= 0 && d.mode !== "rush" && !(d.heldUntil > S.t) && !(d.freeOf && d.freeOf.key === b.key && d.freeOf.until > S.t);

// ---------- the tick ----------
export function tick(S, dt) {
  if (S.phase === "presnap" || S.phase === "done") return false;
  S.t += dt;
  const { ents, ball } = S, qb = ents.QB, isPass = S.call.startsWith("pass");
  const carrier = ball.holder ? ents[ball.holder] : null;
  const over = S.phase === "tackle" || S.phase === "fall";

  // men on the ground get up after a moment; nobody runs out the back of the end zone or off the sideline
  for (const e of Object.values(ents)) {
    if(e.plantLock>0){e.plantLock-=dt;e.plant-=dt;if(e.plantLock<=0)e.plantLock=0}
    if (e.down > 0) {
      e.down -= dt;
      if(e.recoil&&e.down>0){e.x+=e.vx*dt;e.y+=e.vy*dt;const decay=Math.exp(-5*dt);e.vx*=decay;e.vy*=decay}
      else{e.recoil=null;brake(e,dt)}
    }
    if (e.x > 108.5) { e.x = 108.5; e.vx = Math.min(0, e.vx); } if (e.x < -8.5) { e.x = -8.5; e.vx = Math.max(0, e.vx); }
    if (e.y > HALF - 0.2 && e.key !== ball.holder) { e.y = HALF - 0.2; e.vy = Math.min(0, e.vy); } if (e.y < -HALF + 0.2 && e.key !== ball.holder) { e.y = -HALF + 0.2; e.vy = Math.max(0, e.vy); }
  }

  if (S.phase === "loose") return looseBall(S, dt);

  // receivers run their routes, then keep going; a settled man waits for the ball
  for (const r of ELIGIBLE) {
    const e = ents[r]; if (!e || e.down > 0) continue;
    // Career Mode: the man you play goes where you steer him, whatever the play asked of him (his route, his
    // block on a run, staying in to protect). Hands off the stick and he plays it on his own: on a pass he
    // keeps on the line you put him on; on a run, or once someone else has the ball, he blocks the nearest man.
    if (r === S.userRoute && ball.holder !== r && !over && ["route", "stride", "settle", "user", "block", "back", "protect", "escort"].includes(e.mode)) {
      if (S.t < (e.delay || 0) && !S.uIn) { brake(e, dt); continue; }
      if (S.uIn) {
        if (e.mode !== "user") { const h = e.blocking && ents[e.blocking]; if (h && h.heldBy === r) h.heldUntil = S.t; e.blocking = null; e.mode = "user"; e.path = []; e.delay = 0; } /* (he lets go of his man) */
        steer(e, S.uIn.x, S.uIn.y, dt, clamp(S.uIn.k ?? 1, 0.3, 1)); continue;
      }
      if (e.mode === "user" && (!isPass || S.phase === "carry")) e.mode = isPass ? "escort" : "block"; /* (from where you took him) */
      else if (e.mode === "user") { const sp = hyp(e.vx, e.vy); if (sp > 1) steer(e, Math.min(107, e.x + (e.vx / sp) * 6), clamp(e.y + (e.vy / sp) * 6, -HALF + 1.5, HALF - 1.5), dt, 1); else brake(e, dt); continue; }
    }
    if (e.mode === "route") {
      if (S.t < e.delay) { brake(e, dt); continue; }
      if (e.path.length) {
        const burst = e.cutAt != null && S.t - e.cutAt < 0.4 ? 1.3 + (K.routeSkill(e.p) - 50) * 0.016 : 1; // out of his break
        const a=e.path[0],b=e.path[1],sp=hyp(e.vx,e.vy),left0=hyp(a.x-e.x,a.y-e.y);
        let corner=1;
        if(b&&sp>2){const x=b.x-a.x,y=b.y-a.y,n=hyp(x,y)||1,cos=(e.vx*x+e.vy*y)/(sp*n),bend=clamp((1-cos)*.6,0,.7),distance=sp*sp/Math.max(8,e.acc*2);
          if(left0<distance+.7)corner=1-bend*clamp(1-left0/Math.max(.8,distance+.7),0,1);
        }
        const acc0 = e.acc; e.acc *= burst;
        const left = steer(e, e.path[0].x, e.path[0].y, dt, e.deepTop && e.x - S.los > 10 ? e.deepTop / e.top * corner : corner); e.acc = acc0;
        if (left < 0.7) { e.last = e.path.shift(); e.cutAt = S.t; if (!e.path.length) { e.mode = e.stop ? "settle" : "stride"; e.strideFrom = { x: e.x, y: e.y }; } }
      }
    } else if (e.mode === "stride") {
      const l = e.last || { x: e.x - 1, y: e.y }, dx = e.x - l.x || 1, dy = e.y - l.y, d = hyp(dx, dy);
      const fl = e.flatten ? 0.6 : 1; // (a slant flattens out as it crosses the field, underneath the safeties)
      steer(e, Math.min(107, e.x + (dx / d) * 6 * fl), clamp(e.y + (dy / d) * 6, -HALF + 1.5, HALF - 1.5), dt, e.deepTop && e.x - S.los > 10 ? e.deepTop / e.top : 1);
      if (e.x > 105 || hyp(e.x - e.strideFrom.x, e.y - e.strideFrom.y) > e.more) e.mode = "settle";
    } else if (e.mode === "settle") { brake(e, dt); if (Math.abs(e.vx) < 0.5) e.face = 1; }
    else if (e.mode === "adjust") {
      // get to the spot as the ball does: flat out if it's far, otherwise pace it and run through it
      const left = ball.flight ? Math.max(0.05, ball.flight.t0 + ball.flight.T - S.t) : 0.05;
      if (ball.flight && left < Math.max(0.6, ball.flight.T * 0.6)) { e.tx = ball.flight.to.x; e.ty = ball.flight.to.y; } // he's read where it's really coming down
      const flight=ball.flight;
      if(flight?.boundary)e.ty=clamp(e.ty,-HALF+.54,HALF-.54);
      if(flight?.comeback&&left<flight.T*.82){
        e.tx=flight.to.x;e.face=-1;

      }
      const far = hyp(e.tx - e.x, e.ty - e.y);
      const need = far / left,ctrl=flight?.comeback||flight?.boundary;
      const saved=e.acc;
      if(ctrl)e.acc*=clamp(1+(K.bodyCtrl(e.p)-60)*.014,1,1.55);
      steer(e,e.tx,e.ty,dt,clamp(need/e.top,ctrl?.32:.75,1),!ctrl);e.acc=saved; // never pulls up: he catches it running
    }
    else if (e.mode === "block") { if (isPass) brake(e, dt); }
  }

  // held defenders are driven by their blocker
  for (const d of Object.values(ents)) if (d.side === "def" && d.heldUntil > S.t && !over) { const b = ents[d.heldBy]; if (b) { steer(d, b.x + 0.9 * (d.x > b.x ? 1 : -1), b.y + (d.y > b.y ? 0.4 : -0.4), dt, 0.5); } }
  // blockers: the line keeps its pocket on a pass; on a run it drives, then climbs to the next man
  for (const k of LINE) {
    const o = ents[k]; if (!o || o.mode !== "block") continue;
    const mine = ["DL0", "DL1", "DL2", "DL3"].find((d) => (S.olVs || OL_VS)[d] === k), dl = mine && ents[mine];
    if (isPass) {
      // the center slides to the blitzer: his pass block against the linebacker's rush decides how long he holds him
      // (only when the protection slid his way: half the time he's turned the other way and the blitzer is the back's, or nobody's)
      if (k === "C" && S.slideC == null) S.slideC = rnd(S) < 0.5;
      const bz = k === "C" && S.slideC && Object.values(ents).find((q) => q.mode === "blitz" && q.key!==S.pickup && !q.pickedUp && !(q.heldUntil > S.t));
      if (bz && hyp(bz.x - o.x, bz.y - o.y) < 1.6) { bz.pickedUp = true; bz.heldUntil = S.t + clamp(0.45 + (K.passBlock(o.p) - K.passRush(bz.p)) * 0.03 + rnd(S) * 0.6, 0.2, 1.6); bz.heldBy = "C"; }
      else if (bz && S.t > 0.2) { steer(o, (bz.x + ents.QB.x) / 2, (bz.y + ents.QB.y) / 2, dt, 0.8); continue; }
      steer(o, S.los - 2.0 - pocketPush(S, dl) + (k === "C" ? 0.3 : 0), OFF_SPOTS[k][1] * 1.15, dt, 0.6); continue; /* (a short set: he meets the rush a yard and a half off the ball, not three; then the rush walks him back into the pocket) */
    }
    if (o.assign && !mine) { seekBlock(S, o, dt, 14); continue; }
    // winning at the point of attack: he washes his man out of the play and climbs to the next level
    if (dl && dl.mode === "rush" && !o.climbed && (S.drive[mine] || 0) > 0 && S.t > 1.9 - (S.drive[mine] || 0) * 0.6) {
      o.climbed = true; dl.mode = "free"; dl.heldUntil = S.t + 0.5 + (S.drive[mine] || 0) * 0.35; dl.heldBy = k;
      // the most dangerous man still free: the one nearest the back's path
      const rb = ents.RB, lane = { x: S.los + 3, y: S.lane };
      const next = ["LB0", "S1", "LB1", "S0", "CB2"].map((q) => ents[q]).filter((q) => q && canBlock(S, o, q)).sort((p1, p2) => hyp(p1.x - lane.x, p1.y - lane.y) + hyp(p1.x - o.x, p1.y - o.y) * 0.5 - hyp(p2.x - lane.x, p2.y - lane.y) - hyp(p2.x - o.x, p2.y - o.y) * 0.5)[0];
      if (next) o.assign = next.key;
    }
    if (o.climbed) { seekBlock(S, o, dt, 12); continue; }
    if (dl && dl.mode === "rush") { const drv = S.drive[mine] || 0; steer(o, S.los + 0.6 + clamp(drv * S.t, -3.5, 4), OFF_SPOTS[k][1] * 1.05, dt, 0.7); continue; } // driving him (or being driven)
    seekBlock(S, o, dt, 10);
  }
  if (!isPass && !over) for (const r of ELIGIBLE) { const e = ents[r]; if (e && e.mode === "block") seekBlock(S, e, dt, 9); }
  // after the catch: everyone else who went out for a pass turns blocker for the man with the ball (they used to
  // keep running their routes). A man ahead of the play takes the nearest defender in front of him; one left
  // behind it just trails along. (Not on a scramble: the quarterback may still throw.)
  if (isPass && !over && S.phase === "carry") { const h = ball.holder && ents[ball.holder];
    if (h && h.side === "off" && h.key !== "QB") for (const r of ELIGIBLE) { const e = ents[r]; if (!e || e === h || e.mode === "protect" || (r === S.userRoute && S.uIn)) continue;
      if (e.mode !== "escort") { e.mode = "escort"; e.blocking = null; continue; } // (from the next frame: his route already moved him on this one)
      if (e.x >= h.x - 2 && hyp(e.x - h.x, e.y - h.y) < 12) seekBlock(S, e, dt, 7); // (a man near the play; one far across the field just runs to it)
      else if (e.x >= h.x - 2) steer(e, h.x + 3, e.y + (h.y - e.y) * 0.4, dt, 0.85); else steer(e, h.x - 1, e.y + (h.y - e.y) * 0.3, dt, 0.8); } }

  // the quarterback: drops, sets, throws; on a run he hands off and watches
  // the drop: a quick game from about five yards, a regular one from about seven and a half, and never
  // quite the same spot twice (so a sack isn't always the same loss)
  if (qb.mode === "dropback") { S.dropD ??= (S.call === "pass_quick" ? 4.8 : 6.6) + rnd(S) * 1.8; if (steer(qb, S.los - S.dropD, 0, dt, 0.85) < 0.3) qb.mode = "set"; }
  else if(qb.mode==='set'&&!over&&ball.holder==='QB'){
    const [rush,range]=nearestDef(S,qb.x,qb.y);
    qb.readSide=Math.sign(S.aim?.y??(S.t%1.6<.8?-1:1));
    qb.braced=!!rush&&range<2.7;
    if(rush&&range<4.4&&range>1.45&&qb.x<S.los-3.3){
      // Stay behind the protection. A free edge invites a step up.
      const edge=Math.abs(rush.y-qb.y)>1.25;
      const sign=Math.sign(qb.y-rush.y)||qb.readSide;
      const poise=clamp((K.qbPoise(qb.p)-55)/40,.15,1);
      steer(qb,Math.min(S.los-3,qb.x+(edge?1.1:.12)),clamp(qb.y+sign*.85,-2.15,2.15),dt,.14+.16*poise);
    }else brake(qb,dt);
  }else if(qb.mode==='set'||qb.mode==='watch')brake(qb,dt);
  else if (qb.mode === "handoff") { brake(qb, dt); const rb = ents.RB; if (rb.mode === "back" && (hyp(rb.x - qb.x, rb.y - qb.y) < 2.0 || S.t >= Math.min(0.65, S.handoffAt ?? 0.65))) handoff(S); } // (a toss is pitched to him early, out in space) // (an early, clean exchange: the ball is the back's before he hits the line)
  // (an outside run: he gets width first, flat along the line, not downhill)
  if (ents.RB.mode === "back") { if (Math.abs(S.lane) > 10) steer(ents.RB, S.los - 3.5, S.lane * 0.8, dt, 1); else steer(ents.RB, S.los + 1, S.lane * 0.6, dt, 0.95); }
  if (ents.RB.mode === "protect") {
    const rb = ents.RB, bl = ents[S.pickup];
    if (bl && bl.mode === "blitz" && !(bl.heldUntil > S.t) && !bl.pickedUp) {
      if (hyp(bl.x - rb.x, bl.y - rb.y) < 1.2) { bl.pickedUp = true; bl.heldUntil = S.t + clamp(0.9 + (K.passBlock(rb.p) - K.passRush(bl.p)) * 0.03 + rnd(S) * 0.6, 0.3, 2.4); bl.heldBy = "RB"; S.flash.push({ key: "RB", text: "PICKED UP", until: S.t + 0.9 }); }
      else steer(rb, (bl.x + qb.x) / 2, (bl.y + qb.y) / 2, dt, 0.95);
    } else brake(rb, dt);
  }

  // the rush: engaged with his man until he sheds him, then after the ball
  for (const k of ["DL0", "DL1", "DL2", "DL3"]) {
    const d = ents[k]; if (!d || d.down > 0 || d === carrier || d.heldUntil > S.t || S.wrap?.d === d) continue; // (the man wrapped up on the runner moves with him: wrapTick)
    const o = ents[(S.olVs || OL_VS)[k]];
    if (d.mode === "rush" && !o) d.mode = "free"; // (nobody across from him: he's through)
    if (d.mode === "rush") {
      if (S.t < S.shed[k]) {
        // the get-off: on a pass he fires off the ball and is into his man in a few steps (a quick first step, his
        // get-off grade), rather than jogging up to a lineman who's already set
        const fire = isPass && S.t < 0.6, a0 = d.acc; if (fire) d.acc *= clamp(2 + K.edge(K.getOff(d.p)) * 0.015, 1.6, 2.5);
        steer(d, o.x + (isPass ? 1.0 : 1.1), o.y + (d.y > o.y ? 0.5 : -0.5), dt, fire ? 1 : 0.8, fire && hyp(d.x - o.x, d.y - o.y) > 1.35); d.acc = a0; /* (no easing in on the way: he runs through his man) */
      }
      else { d.mode = "free"; d.freeAt = S.t; if (isPass && ball.holder === "QB" && d.move) S.flash.push({ key: k, text: d.move, until: S.t + 1.0 }); }
    }
    if (d.mode === "free" && k === S.userDef && S.uIn && !over) { userSteer(S, d, dt); continue; } // (the man you're playing: where you send him)
    if (d.mode === "free") {
      const burst = isPass && d.freeAt != null && S.t - d.freeAt < 0.6, a0 = d.acc; if (burst) d.acc *= 1.6; /* (out of his move: he explodes past the blocker) */
      // a free rusher on the quarterback runs through him at full tilt: he never eases up as he gets close
      const onQB = isPass && carrier?.key === "QB" && S.phase === "live";
      if (carrier && !over) steer(d, ...xy(intercept(d, carrier)), dt, onQB ? clamp(1.08 + K.edge(K.pursuit(d.p)) * 0.002, 1.03, 1.12) : clamp(1 + K.edge(K.pursuit(d.p)) * 0.002, 0.95, 1.04), onQB); else brake(d, dt); d.acc = a0;
    }
  }
  // the pass rush gets home: a sack
  if (S.phase === "live" && isPass && ball.holder === "QB") {
    const [d, dd] = nearestDef(S, qb.x, qb.y);
    if (dd < 2.8 && !S.pressureAt) S.pressureAt = S.t;
    if (dd < 1.25 && d && (d.mode === "free" || d.mode === "blitz" || d.key === S.userDef)) { sack(S, d); return true; }
  }

  // coverage: man trails his receiver; the safeties sit deep and break on the ball; once the ball's
  // out everyone nearby goes to where it's coming down; with a runner loose, everyone pursues
  for (const k of ["LB0", "LB1", "CB0", "CB1", "CB2", "S0", "S1"]) {
    const d = ents[k]; if (!d || d.down > 0 || d === carrier || d.heldUntil > S.t || S.wrap?.d === d) continue; // (the man wrapped up on the runner moves with him: wrapTick)
    const mine = Object.keys(S.cover).find((r) => S.cover[r] === k);
    if (over) { brake(d, dt); continue; }
    if (k === S.userDef && S.uIn) { userSteer(S, d, dt); continue; } // (the man you're playing: where you send him; let go and he plays his assignment)
    if (d.mode === "blitz") { if (S.t > 0.12) { const tgt = carrier || qb; steer(d, ...xy(intercept(d, tgt)), dt, 1); } continue; } // straight at the quarterback
    if (d.mode === "box" && !ball.flight) { if (S.t > 0.45 * dFill(S)) { const tgt = carrier || ents.RB; steer(d, ...xy(intercept(d, tgt)), dt, 0.95); } else steer(d, S.los + 4, 5, dt, 0.8); continue; }
    if (ball.flight) {
      const f = ball.flight, near = hyp(f.to.x - d.x, f.to.y - d.y), left = f.t0 + f.T - S.t;
      // a cover man stays in his coverage (same lag, same trail) until the ball is nearly down,
      // then lunges for it; anyone else close enough breaks on the spot once he's seen it
      const tgt = f.target && ents[f.target];
      // (rd: how quickly the computer's defenders read a throw on your snaps: the difficulty's read; quicker on ALL-PRO)
      const rd = S.userOff ? dLv(S).read ?? 1 : 1;
      // a short throw to his man: once he's read it (his ball skills and instincts) he drives on the catch point
      if (mine && mine === f.target && f.T < 0.95 && S.t - f.t0 > clamp(0.16 - K.edge(K.ballRead(d.p)) * 0.004, 0.04, 0.32) * rd) { const a0 = d.acc; d.acc *= 1.4; steer(d, f.to.x, f.to.y, dt, 1.04, true); d.acc = a0; continue; }
      if (mine && ents[mine] && left > clamp(0.3 + K.edge(K.ballRead(d.p)) * 0.006 + (f.bullet ? 0 : 0.35), 0.12, 0.85) / rd) { // (a lob he can read and play sooner) // a sharp reader breaks on it sooner
        const r = ents[mine], cov = K.coverMan(d.p), lag = (0.36 + Math.max(0, 90 - cov) * 0.012) * CAL.lag, kk = Math.min(1, dt / lag);
        d.rv ||= { vx: 0, vy: 0 }; d.rv.vx += (r.vx - d.rv.vx) * kk; d.rv.vy += (r.vy - d.rv.vy) * kk;
        // (a loose grip on him now: if he slows for the ball, his man is carried past him)
        mirror(d, r, r.x - 0.8, r.y + (r.y > 0 ? -0.6 : 0.6), dt, 1, 0.45, d.rv); continue;
      }
      // an underneath zone man is facing the quarterback: a quick throw into his area (a slant into the hook
      // and curl defenders), he sees it out of the hand and drives on it
      if (S.zone?.[k] && !S.zone[k].deep && f.T < 1.15 / rd && near < 7.5 / rd && S.t - f.t0 > clamp(0.2 - K.edge(K.ballRead(d.p)) * 0.004, 0.06, 0.35) * rd) { const a0 = d.acc; d.acc *= 1.35; steer(d, f.to.x, f.to.y, dt, 1.03, true); d.acc = a0; continue; }
      if (S.t - f.t0 < clamp(0.6 - K.edge(K.ballRead(d.p)) * 0.01, 0.2, 0.85) * (S.zone?.[k] ? 0.6 : 1) * rd) { if (S.zone?.[k]) zoneDrop(S, d, S.zone[k], dt); else brake(d, dt); continue; } // seeing it (his play recognition / instincts; a zone man keeps working his area while he does)
      if (left <= 0.3 || near < left * d.top * 0.9 + 1.0) steer(d, f.to.x, f.to.y, dt, 1);
      else if (tgt) steer(d, tgt.x + tgt.vx * 0.25, tgt.y + tgt.vy * 0.25, dt, 0.9);
      else brake(d, dt);
      continue;
    }
    if (carrier && carrier.key === "QB" && S.scrambled && carrier.x < S.los - 0.3 && coverRead(S, d) > 0) { /* (still on his man, eyes coming round) */ }
    // a catch: the men around him close at once; the rest of the coverage (backs turned, carrying their men)
    // has to see it and turn first (a quick-reading man turns sooner)
    else if (carrier && carrier.side === "off" && S.catchAt != null && S.t - S.catchAt < clamp(0.34 - K.edge(K.ballRead(d.p)) * 0.004, 0.12, 0.5) * CAL.turn && hyp(d.x - carrier.x, d.y - carrier.y) > 3.5) { drift(d, dt); continue; }
    else if (carrier && (carrier.key !== "QB" || S.scrambled)) {
      // (a quarterback on the run is the one ball carrier a defense isn't built to chase: the men who were
      // in coverage come up at him and take too flat an angle, a poor pursuer more so, for the first moments)
      const lead = carrier.key === "QB" && S.t - S.scrambleAt < 1.6 ? clamp(0.6 + K.edge(K.pursuit(d.p)) * 0.012, 0.4, 1) : 1;
      let [tx, ty] = xy(intercept(d, carrier, lead)), pace = clamp(1 + K.edge(K.pursuit(d.p)) * 0.002, 0.95, 1.04);
      // (the secondary on a run: a safety or a corner reads it first, run or pass, before he comes up; until then he
      // keeps his drop. A quick reader sees it sooner. The man the defense walked down into the box is already up.)
      const wide = !isPass && S.olVs && S.olVs !== OL_VS; // (an outside run)
      if (wide && carrier.key === "RB" && (k.startsWith("S") || k.startsWith("CB")) && d.mode !== "box" && S.t < (S.handoffAt ?? 0.6) + clamp(0.55 - K.edge(K.ballRead(d.p)) * 0.006, 0.3, 0.8) * dFill(S) && d.x - S.los > 7) { brake(d, dt); continue; }
      if (wide && carrier.key === "RB" && S.catchAt == null) {
        // a run to the outside: the men off the ball scrape along the line, over the top of the blocks (inside-out,
        // so he can't cut back), and meet him where he turns up the field: they don't knife through a line of
        // blockers into the backfield
        if (carrier.x < S.los && !k.startsWith("DL") && d.mode !== "blitz") { tx = Math.max(tx, S.los + 0.7); pace *= 1; } // (shuffling, square to the line, until he's committed up the field)
        // the wash at the line: a man going through the bodies there (a blocker locked on someone) wades through it
        if (Math.abs(d.x - S.los) < 2.2 && LINE.some((q) => { const o = ents[q]; return o && o !== d && hyp(o.x - d.x, o.y - d.y) < 1.3; })) pace *= 0.55;
      }
      steer(d, tx, ty, dt, pace); continue;
    }
    if (!isPass) { // the run: linebackers read it, then fill; the secondary comes late
      const read = k.startsWith("LB") ? 0.7 : k.startsWith("S") ? 1.0 : 1.4;
      if (S.t < read * dFill(S)) { brake(d, dt); continue; }
      const tgt = carrier || ents.RB; const T = intercept(d, tgt); steer(d, T.x, T.y, dt, k.startsWith("LB") ? 0.95 : 0.9); continue;
    }
    if (S.zone?.[k] && d.mode === "cover") { zoneDrop(S, d, S.zone[k], dt); continue; } // (zone: his area, from the snap)
    if (S.t < 0.22) { brake(d, dt); continue; } // the read
    // (a man whose receiver stays in to block has nobody to cover: he drops into the hook zone and rallies)
    if (mine && ents[mine] && ents[mine].mode !== "protect" && ents[mine].mode !== "block") {
      manCover(S, d, ents[mine], dt);
    } else if (k === "S0" && S.dcall === "cover") { // two deep: he takes the other half
      let deep = null; for (const r of ELIGIBLE) { const e = ents[r]; if (e && e.mode !== "block" && e.mode !== "back" && e.y < 4 && (!deep || e.x > deep.x)) deep = e; }
      const sr = safetyRange(d.p); steer(d, Math.min(106, Math.max(S.los + 13, deep ? deep.x + 2.5 + sr.cushion + Math.max(0, deep.vx) * sr.anticip : 0)), deep ? Math.min(-4, deep.y * 0.8) : -11, dt, sr.pace);
    } else if (k === "S0") {
      // the single-high free safety: deeper than the deepest route, but he stays in the middle of
      // the field so he can get to either sideline once the ball's in the air
      // (the middle of the field is his: an inside man going deep (a seam) comes first; the outside go routes are the
      // corners', with the sideline to help them)
      let deep = null; for (const r of ELIGIBLE) { const e = ents[r]; if (e && e.mode !== "block" && e.mode !== "back" && e.x > S.los + 4 && (!deep || e.x + (Math.abs(e.y) < 12 ? 3 : 0) > deep.x + (Math.abs(deep.y) < 12 ? 3 : 0))) deep = e; }
      const sr = safetyRange(d.p), dx = deep ? Math.max(deep.x + 3.5 + sr.cushion + Math.max(0, deep.vx) * (sr.anticip + 0.2), S.los + 13) : S.los + 14, dy = deep ? clamp(deep.y * (0.3 + sr.read * 0.4), -12, 12) : 0; // (a sharp one leans toward the deep threat's side sooner)
      steer(d, Math.min(106, dx), dy, dt, sr.pace);
    } else if (k === "S1" && S.dcall === "cover") { // two deep: he takes his half
      let deep = null; for (const r of ELIGIBLE) { const e = ents[r]; if (e && e.mode !== "block" && e.mode !== "back" && e.y > -4 && (!deep || e.x > deep.x)) deep = e; }
      const sr = safetyRange(d.p); steer(d, Math.min(106, Math.max(S.los + 13, deep ? deep.x + 2.5 + sr.cushion + Math.max(0, deep.vx) * sr.anticip : 0)), deep ? Math.max(4, deep.y * 0.8) : 11, dt, sr.pace);
    } else if (k === "S1") {
      // the strong safety: with two men going deep he takes the second over the top; otherwise a
      // robber in the middle, jumping anything that comes through his zone
      const deepMen = ELIGIBLE.map((r) => ents[r]).filter((e) => e && e.mode !== "block" && e.mode !== "back" && e.x > S.los + 10).sort((a, b) => b.x - a.x);
      if (deepMen.length >= 2 && deepMen[1].x > S.los + 12) { const m = deepMen[1]; steer(d, Math.min(106, m.x + 2.5 + Math.max(0, m.vx) * 0.3), m.y * 0.85, dt, 1); continue; }
      let near = null, nb = 7; for (const r of ELIGIBLE) { const e = ents[r]; if (!e) continue; const dd = hyp(e.x - d.x, e.y - d.y); if (dd < nb) { nb = dd; near = e; } }
      if (near) steer(d, near.x - 0.6, near.y, dt, 0.95); else steer(d, Math.min(105, S.los + 10), 6, dt, 0.75);
    } else { // an unassigned linebacker: a short zone, driving on anyone who crosses it
      // a good zone player sees routes coming sooner, covers more ground and sits in the throwing lane;
      // a poor one is slow to react and chases a step behind
      const zs = zoneSkill(d.p), reach = clamp(5 + (zs - 60) * 0.09, 3.5, 9), lead = clamp(0.1 + (zs - 55) * 0.009, 0, 0.55), pace = clamp(0.84 + (zs - 60) * 0.004, 0.8, 1.02);
      if (S.t < 0.22 + clamp((80 - zs) * 0.012, 0, 0.45)) { brake(d, dt); continue; } // the read: dropping into the zone
      let near = null, nb = reach; for (const r of ELIGIBLE) { const e = ents[r]; if (!e || e.mode === "protect" || e.mode === "block") continue; const dd = hyp(e.x - d.x, e.y - d.y); if (dd < nb) { nb = dd; near = e; } }
      if (near) steer(d, near.x + near.vx * lead - 0.6, near.y + near.vy * lead, dt, pace); else steer(d, S.los + 5.5 + (zs - 60) * 0.03, DEF_SPOTS[k][1] * 0.8, dt, 0.8);
    }
  }

  // the throw in the air
  if (ball.flight) {
    const f = ball.flight;
    // a bullet stays low: a defender standing in its lane can get a hand to it (a lob goes over him)
    if (f.bullet && !f.kick && !f.tipped && S.t - f.t0 > 0.12 && S.t - f.t0 < f.T - 0.12) {
      for (const d of Object.values(ents)) {
        if (d.side !== "def" || d.down > 0 || d.heldUntil > S.t) continue;
        // at the line the ball is still up where it left his hand, over the linemen's heads: one with his hands
        // up can bat it now and then (a tall, springy one more often), never the way a man downfield in its
        // path plays it. Engaged or free, a rusher gets one try.
        const lineman = d.mode === "rush" || ["DL", "DE", "DT", "EDGE"].includes(d.p?.pos) || d.x < S.los + 2;
        if (lineman) {
          if (!(f.tried ||= {})[d.key] && hyp(d.x - ball.x, d.y - ball.y) < 0.8) { f.tried[d.key] = true; if (rnd(S) < clamp(0.04 + ((d.p?.ht ?? 75) - 76) * 0.012 + ((d.p?.jmp ?? 70) - 70) * 0.002, 0.02, 0.15)) { f.tipped = true; f.to = { x: ball.x, y: ball.y }; f.T = S.t - f.t0; S.log.push("batted at the line"); S.flash.push({ key: d.key, text: "BATTED!", until: S.t + 0.8 }); break; } }
          continue;
        }
        // (in between, not on the man: a cover man on the catch point plays it there)
        // (one chance each to get a hand on it: a rope gets by most of the time)
        // (an underneath zone man is reading the quarterback, facing the throw: a ball through his area, like a slant
        // into the hooks, he gets a hand on far more often than a cover man turned to run)
        const zu = S.zone?.[d.key] && !S.zone[d.key].deep;
        const uu = clamp((S.t - f.t0) / f.T, 0, 1), inLane = (f.lane ?? f.arc) * 4 * uu * (1 - uu); // (its height for a man in its path)
        if (inLane < 1.0 && S.t - f.t0 < f.T * 0.8 && hyp(d.x - f.to.x, d.y - f.to.y) > 1.8 && hyp(d.x - ball.x, d.y - ball.y) < (zu ? 1.05 : 0.55) + (K.ballSkills(d.p) - 70) * 0.006 && !(f.tried ||= {})[d.key] && (f.tried[d.key] = true) && rnd(S) < clamp((zu ? 0.42 : 0.3) + (K.ballSkills(d.p) - 70) * 0.01, 0.12, 0.6)) { f.tipped = true; f.to = { x: ball.x, y: ball.y }; f.T = S.t - f.t0; S.log.push("in the lane"); break; }
      }
    }
    laneJump(S, f, ball);
    const u = clamp((S.t - f.t0) / f.T, 0, 1);
    ball.x = f.from.x + (f.to.x - f.from.x) * u; ball.y = f.from.y + (f.to.y - f.from.y) * u; ball.h = f.arc * 4 * u * (1 - u);
    if (u >= 1) { arrive(S); return S.phase !== "done"; }
  }

  // a loose ball on the turf bounces once and settles
  if (!ball.holder && !ball.flight && ball.h > -1) { ball.vh = (ball.vh ?? 4) - 30 * dt; ball.h += ball.vh * dt; if (ball.h < 0) { ball.h = 0; ball.vh = ball.vh < -2 ? -ball.vh * 0.35 : 0; } ball.x += 1.5 * dt; }

  // the man with the ball: a back or a receiver runs with your steering, and gets tackled
  if (carrier && S.wrap && !over) wrapTick(S, carrier, dt);
  else if (carrier && (carrier.key !== "QB" || S.scrambled) && carrier.side === "off" && !over) {
    const cutting = S.jukeUntil > S.t;
    // a scramble with no thumb on him: he looks for the open grass himself (a fresh look every so often)
    if (S.scrambled && !S.cDir && !cutting && S.t >= (S.laneAt ?? 0)) { S.steer = openLane(S, carrier); S.laneAt = S.t + 0.45; }
    if (S.jukeTo != null && !cutting) { if (S.steer != null) S.steer += S.jukeTo - (S.jukeFrom ?? S.jukeTo); S.jukeTo = null; }
    const wantY = cutting ? S.jukeTo : S.steer != null ? S.steer : S.lane != null && !isPass ? S.lane : carrier.y;
    // the man you're playing: get to him and he's down (a wider reach than the computer's men, and only the
    // odd broken tackle, the runner's elusiveness and power against his tackling)
    { const u = S.userDef && ents[S.userDef]; if (u && u.down <= 0 && !(u.heldUntil > S.t)) { const du = hyp(u.x - carrier.x, u.y - carrier.y);
      if (du < 1.55 + dDef(S, "tackle")) { const el = Math.max(K.power(carrier.p), K.afterCatch(carrier.p)), tk = K.tackling(u.p);
        if (!u.brokenBy && rnd(S) < clamp((0.05 + (el - tk) * 0.004) * (S.catchAt != null ? yacK(S) * 1.6 : CAL.yac) * dYac(S), 0.02, 0.18)) { u.brokenBy = true; u.down = 0.45; S.broke++; breakMove(S, carrier, u); }
        else { S.diveTackle = du > 1.1; tackle(S, u); return true; } } } }
    const [d, dd] = nearestDef(S, carrier.x, carrier.y);
    // a loose runner leans away from a tackler in his path when you aren't steering
    const lean = S.steer == null && d && dd < 4 && d.x > carrier.x - 0.5 ? (carrier.y > d.y ? 2 : -2) * clamp((K.vision(carrier.p) - 45) / 40, 0.3, 1.3) : 0;
    // a receiver secures the catch before he's at full stride
    const fresh = S.catchAt != null ? Math.min(S.t-S.catchAt<.35?.8:1,landingRecovery(S.catchGeometry,S.t-S.catchAt)) : 1, stagger = S.stagger > S.t ? 0.7 : S.recoverUntil>S.t ? 1-Math.min(.18,(S.recoverUntil-S.t)*.57) : 1, burst = S.burstUntil > S.t ? S.burstK ?? 1.12 : 1;
    { const a0 = carrier.acc; carrier.acc *= cutting ? 3 : 1.35; // (the man with the ball cuts sharper than anyone chasing him)
      // (S.cDir: the thumbstick, which way he goes and how hard; let go and he holds the line he's on)
      const u = !cutting && S.cDir, roll = !u && S.scrambled && carrier.key === "QB" && carrier.x < S.los - 0.5 && Math.abs(wantY - carrier.y) > 2.5; // (a quarterback out of the pocket: across first, then up)
      // (an outside run left to the play: he presses the edge flat, behind the line, until he's outside the tight
      // end's block, then turns up the field)
      const sg_ = Math.sign(S.lane || 1), edgeY = Math.abs(ents.TE?.y ?? 9) + 1.2;
      const press = !isPass && S.catchAt == null && carrier.key === "RB" && S.steer == null && Math.abs(S.lane ?? 0) > 10 && carrier.x < S.los + 0.5 && carrier.y * sg_ < edgeY;
      const tx = u ? carrier.x + u.x * 8 : carrier.x + (roll ? 1.6 : press ? 2.2 : 8), ty = u ? carrier.y + u.y * 8 : wantY + lean;
      steer(carrier, tx, clamp(ty, -HALF - 1.5, HALF + 1.5), dt, 0.94 * fresh * stagger * burst * (u ? 0.82 + 0.18 * (u.k ?? 1) : 1)); carrier.acc = a0; } // (steer him over the sideline and he goes out: the clock stops) // (a man with the ball tucked is a step slower than running free)
    if (carrier.x >= 100) { score(S); return true; }
    if (Math.abs(carrier.y) >= HALF) { outOfBounds(S); return true; }
    const closing = d ? ((d.vx - carrier.vx) * (carrier.x - d.x) + (d.vy - carrier.vy) * (carrier.y - d.y)) / Math.max(0.1, dd) : 0; // yards/s he's gaining
    const dSpeed = d ? hyp(d.vx, d.vy) : 0;
    if (d && dd < 1.1 + clamp(closing, 0, 4) * 0.1 + (dSpeed > 5 ? 0.45 : 0)) { // a man at full stride can lay out for him
      // the tackle, or a broken one: elusiveness against his tackling, and a man can't be broken twice
      const el = Math.max(K.power(carrier.p), K.afterCatch(carrier.p)), tk = K.tackling(d.p);
      // (a man who just caught it hasn't got his feet under him; a broken tackle still knocks him off stride)
      const pBreak = d.missed ? 0 : clamp((0.085 + (el - tk) * 0.005 + (S.broke ? -0.05 : 0)) * yacK(S) * dYac(S), 0.03, 0.35);
      if (rnd(S) < pBreak) { d.down = 0.7; d.missed = true; S.broke++; breakMove(S, carrier, d); }
      else { tackle(S, d); return true; }
    } else if (d && dd < 2.3 && dSpeed > 6 && closing < 0.4 && !d.dove && !d.missed && /* (only when he isn't running him down anyway) */ (d.x - carrier.x) * Math.sign(carrier.vx || 1) < 0.3) { // (from behind or alongside: a man in front just tackles him)
      // a man closing from behind at full speed lays out for him: a shoestring tackle, or he's on the turf
      d.dove = true; const el = Math.max(K.power(carrier.p), K.afterCatch(carrier.p)), tk = K.tackling(d.p);
      if (rnd(S) < clamp(0.42 + (tk - el) * 0.006 - (S.broke ? 0.05 : 0), 0.15, 0.65)) { S.diveTackle = true; tackle(S, d); return true; }
      // (laid out on the turf: he slides on a little, then it takes a real moment to get back up and after it)
      d.down = 1.45 + rnd(S) * 0.3; d.recoil = "dive"; d.vx *= 0.55; d.vy *= 0.55; d.missed = true; S.log.push(`${d.p.name} dives and misses`);
    }
  }
  // an interception return, played out: he runs for the end zone, weaving away from the nearest man, with
  // the offense chasing; where he's brought down (or steps out) is where the ball is, and all the way is
  // six (rebookInt books it from here)
  if (carrier && carrier.side === "def" && !over) {
    const offs = Object.values(ents).filter((e) => e.side === "off" && e !== carrier && e.down <= 0).map((e) => [e, hyp(e.x - carrier.x, e.y - carrier.y)]).sort((a, b) => a[1] - b[1]);
    const [o, od] = offs[0] || [];
    const user = carrier.key === S.userDef && S.uIn && hyp(S.uIn.x - carrier.x, S.uIn.y - carrier.y) > 1; // (your man: you run it back, with his stick; a thumb resting still lets him run on his own)
    const weave = o && od < 5 && o.x < carrier.x + 1 ? (carrier.y > o.y ? 3.5 : -3.5) : 0;
    const fresh = S.t - S.pickAt < 0.4 ? 0.75 : 1;
    if (user) steer(carrier, S.uIn.x, clamp(S.uIn.y, -HALF - 1.5, HALF + 1.5), dt, 0.95 * fresh * (0.82 + 0.18 * (S.uIn.k ?? 1)));
    else steer(carrier, carrier.x - 8, clamp(carrier.y + weave, -HALF + 1.5, HALF - 1.5), dt, 0.95 * fresh);
    for (const e of Object.values(ents)) if (e.side === "off" && e.down <= 0) steer(e, ...xy(intercept(e, carrier)), dt, e.key === "QB" ? 0.85 : 0.95);
    const end = (how, tk) => { S.tackler = tk || null; const spot = 100 - Math.round(carrier.x); rebookInt(S.g, S.ev, spot); S.result = S.ev; S.text = S.ev?.text || ""; if (spot >= 100) S.pickSix = true; endAt(S, S.ev, how, spot >= 100 ? 1.8 : 1.2); };
    if (carrier.x <= 0) { end("fall"); return true; }
    if (Math.abs(carrier.y) >= HALF) { end("fall"); return true; }
    if (o && od < 1.15 && S.t - S.pickAt > 0.3) {
      // the tackle, or he slips it (his elusiveness against the tackler's tackling)
      if (!o.missed && rnd(S) < clamp(0.12 + (K.elusive(carrier.p) - K.tackling(o.p)) * 0.004, 0.04, 0.3)) { o.missed = true; o.down = 0.7; S.broke++; }
      else { end("tackle", o); return true; }
    }
    if (S.t - S.pickAt > 12) { end("tackle", o); return true; }
  }

  // brought down: he slides to a stop (to the engine's spot when it differs by a yard or two)
  if (over && carrier) { brake(carrier, dt); if (S.slideTo != null) { const k = Math.min(1, dt * 3); carrier.x += (S.slideTo - carrier.x) * k; if (S.tackler) S.tackler.x += (carrier.x - 0.6 - S.tackler.x) * k; } }
  if (over && S.t >= S.endAt) { S.phase = "done"; return false; }
  // the quarterback holds it too long
  if (S.phase === "live" && isPass && ball.holder === "QB" && S.t > 7) forcedThrow(S);
  if (carrier && !ball.flight) { ball.x = carrier.x; ball.y = carrier.y; ball.h = 0; }
  return true;
}
const xy = (p) => [p.x, p.y];
// where a blocker meets a defender: a step in front of him, on his line to the ball carrier
function cutOff(S, d) {
  const c = (S.ball.holder && S.ents[S.ball.holder]) || S.ents.RB || S.ents.QB;
  const dx = c.x - d.x, dy = c.y - d.y, n = hyp(dx, dy) || 1;
  // (on an outside run the men he's after are flowing sideways: he takes an angle to where the man is going)
  const lead = S.olVs && S.olVs !== OL_VS ? 0.45 : 0.15;
  return [d.x + (dx / n) * 1.2 + d.vx * lead, d.y + (dy / n) * 1.2 + d.vy * lead];
}
// a blocker with nobody to block looks for the nearest free defender ahead of him and ties him up
function seekBlock(S, b, dt, range) {
  const { ents } = S;
  const held = b.blocking && ents[b.blocking];
  if (held && held.heldUntil > S.t) { steer(b, held.x - 0.6, held.y, dt, 0.7); return; }
  b.blocking = null;
  const a = b.assign && S.ents[b.assign];
  if (a && canBlock(S, b, a) && a.down <= 0) { const ad = hyp(a.x - b.x, a.y - b.y); const c = (S.ball.holder && S.ents[S.ball.holder]) || S.ents.RB, between = c && hyp(c.x - b.x, c.y - b.y) < hyp(c.x - a.x, c.y - a.y);
    if (ad < 2.2 || (ad < (S.olVs && S.olVs !== OL_VS ? 3.6 : 3.2) && between && S.t > 0.5)) { block(S, b, a); b.assign = null; } else { const [px, py] = cutOff(S, a); steer(b, px, py, dt, 1); } return; }
  let best = null, bd = range;
  for (const d of Object.values(ents)) { if (!canBlock(S, b, d) || d.x < b.x - 1.5) continue; const dd = hyp(d.x - b.x, d.y - b.y); if (dd < bd) { bd = dd; best = d; } }
  if (!best) { brake(b, dt); return; }
  if (bd < 1.8) block(S, b, best); else { const [px, py] = cutOff(S, best); steer(b, px, py, dt, 0.95); } // get in his path to the ball
}

// A broken tackle is a move, the one his game has: a shifty back spins off the tackler (a quick step away,
// keeping most of his speed), a powerful one stiff-arms him to the turf (barely slowed). Either way his
// balance decides how long it knocks him off stride. Only a tackle he actually breaks shows a move.
function breakMove(S, c, d) {
  const el = K.elusive(c.p), pw = K.power(c.p), bal = clamp(1 - K.edge(K.balance(c.p)) * 0.012, 0.5, 1.4);
  // (a truck: a back with the power for it, the tackler square in front of him, lowers his shoulder through him;
  // head-on, a back about as powerful as he is shifty takes him on rather than spinning)
  const truck=c.key==='RB'&&pw>=el-3&&Math.hypot(c.vx,c.vy)>1&&(c.vx*(d.x-c.x)+c.vy*(d.y-c.y))/Math.max(.01,Math.hypot(c.vx,c.vy)*Math.hypot(d.x-c.x,d.y-c.y))>.55;
  const spin = el > pw && !truck, side = Math.sign(c.y - d.y) || (rnd(S) < 0.5 ? -1 : 1);
  S.move = { kind: truck ? "truck" : spin ? "spin" : "stiff", at: S.t, side, key:c.key, defender:d.key };
  S.recoverUntil=S.t+(spin?.55:.28)+bal*.24;
  if (spin) { S.stagger = S.t + 0.22 * bal; c.vx *= 1 - 0.25 * bal; c.vy = side * Math.max(Math.abs(c.vy), 3.6); S.log.push(`${c.p.name} spins away from ${d.p.name}`); }
  else { S.stagger = S.t + 0.18 * bal; c.vx *= 1 - 0.15 * bal; c.vy *= 0.8; const edge=pw-K.tackling(d.p);
    const knock=edge>6;
    d.down=knock?.94:edge>0?.51:.32;
    d.recoil=knock?'down':edge>0?'shove':'redirect';
    d.vx=clamp((d.x-c.x)*3,-5,5);d.vy=-side*(knock?5:3.7); S.log.push(truck?`${c.p.name} trucks through ${d.p.name}`:`${c.p.name} stiff-arms ${d.p.name}`); }
}

// A deliberate spin shares the existing elusiveness/cooldown calculation.
export function spin(S,dir=0){
 const before=S.jukeAt;juke(S,dir);if(S.jukeAt===before)return false;
 const m=S.skillMove,c=S.ents[S.ball.holder];S.skillMove={...m,kind:'spin'};S.move={...S.skillMove};
 if(c)c.vx*=.88;return true;
}

// A juke (a quick flick while running): a burst, and the nearest tackler within reach may lunge
// at nothing, his tackling against the runner's elusiveness. One every so often.
// dir: +1 / -1 across the field (the way you swiped); 0 picks the side away from the nearest tackler
export function juke(S, dir = 0) {
  const c = S.ball.holder && S.ents[S.ball.holder]; if (!c || c.side !== "off" || S.phase !== "carry" || S.wrap) return false;
  if (S.jukeAt != null && S.t - S.jukeAt < 0.5) return false;
  S.jukeAt = S.t; S.burstUntil = S.t + 0.35; S.burstK = 1.12;
  // the cut itself: a hard plant and a quick step sideways (about two and a half yards), keeping his speed up the field
  { const [n] = nearestDef(S, c.x, c.y), side = dir || (n ? (c.y > n.y ? 1 : -1) : 1), q = clamp((K.elusive(c.p) - 40) / 50, 0.4, 1.2);
    S.skillMove={kind:"juke",at:S.t,side,key:c.key}; c.vy = side * (7 + 3 * q); S.jukeFrom = c.y; S.jukeTo = clamp(c.y + side * (2 + 1.2 * q), -HALF - 1, HALF + 1); S.jukeUntil = S.t + 0.28; }
  const [d, dd] = nearestDef(S, c.x, c.y);
  if (d && dd < 2.6 && !d.missed) {
    const el = K.elusive(c.p), tk = K.tackling(d.p);
    // a well-timed one works; each one after that on the same run is easier to read
    S.jukes = (S.jukes || 0) + 1;
    if (rnd(S) < clamp((0.3 + (el - tk) * 0.006 - (S.jukes - 1) * 0.08) * (S.catchAt != null ? CAL.jukeCatch : CAL.yac) * dYac(S), 0.05, 0.5)) { d.down = 0.6; d.missed = true; S.broke++; S.log.push(`${d.p.name} juked`); return true; }
    S.stagger = S.t + 0.3; // he bit on nothing: the cut costs the runner a step
  }
  return false;
}

// A dive: the runner gives himself up for the last yard or two (Retro Bowl's swipe forward).
// Up to ~2 yards, less with a tackler square in front of him; the play ends where he lands.
// Nobody open: the quarterback tucks it and runs (a run from here on: no throw once he's gone). Only once
// he's finished his drop and given his routes a second, and the defense isn't fooled for long: the cover men leave their men as soon as
// they read it, and a slow quarterback is a slow runner (his own speed).
export const canScramble = (S) => !!S && !S.kind && S.phase === "live" && S.ball.holder === "QB" && !S.ball.flight && S.call.startsWith("pass") && !S.scrambled && S.ents.QB.mode === "set" && S.t >= 1.0 && !S.booked;
export function scramble(S) {
  if (!canScramble(S)) return false;
  const qb = S.ents.QB; S.scrambled = true; S.scrambleAt = S.t; S.phase = "carry"; qb.mode = "carry"; S.cDir = null;
  // the line is still in its blocks: a rusher who hasn't beaten his man has to come off him and turn to chase
  // (a moment, and longer for the slower to react), and the one who has is close, so a quick, slippery
  // quarterback can make him miss on the way out (his speed and elusiveness against the rusher's)
  const spd = qb.p?.spd ?? 75, slip = K.skill(qb.p, [["mobility", 0.6], ["elusiveness", 0.4], ["agi", 0.3]]);
  const escapes = (d) => hyp(d.x - qb.x, d.y - qb.y) < 4.2 && rnd(S) < clamp(0.3 + (slip - 75) * 0.012 + (spd - 80) * 0.01 - K.edge(K.tackling(d.p)) * 0.006, 0.08, 0.7);
  for (const d of Object.values(S.ents)) {
    if (d.side !== "def" || d.down > 0) continue;
    if (d.mode === "rush" && S.shed?.[d.key] != null && S.t < S.shed[d.key]) S.shed[d.key] += clamp(0.65 - K.edge(K.pursuit(d.p)) * 0.008, 0.35, 0.95);
    else if ((d.mode === "free" || d.mode === "blitz") && escapes(d)) { d.down = 0.5; d.missed = true; S.flash.push({ key: d.key, text: "MISSED", until: S.t + 0.8 }); }
  }
  S.steer = openLane(S, qb); S.laneAt = S.t + 0.45; S.pick = { why: "scramble" };
  // the first steps out of the pocket: a quick quarterback is gone (longer and harder, by his speed)
  S.burstUntil = S.t + clamp(0.5 + (spd - 80) * 0.025, 0.3, 0.95); S.burstK = 1.12 + clamp((spd - 80) * 0.005, -0.05, 0.08);
  S.flash.push({ key: "QB", text: "SCRAMBLE", until: S.t + 0.8 }); S.log.push("scrambles");
  return true;
}
// where the most grass is for a man running from here: a spot a few yards past the line in each lane across
// the field, and how much sooner he gets there than the first defender who can (a race, in seconds). He
// keeps the lane he's in unless another is clearly better.
// a cover man's eyes are on his man (or his zone) when the quarterback takes off: how long until he's read it
// and comes up (his read of the play; a linebacker, facing the backfield, sees it sooner). 0: he's coming.
function coverRead(S, d) {
  if (!S.scrambled || !/^(LB|CB|S)/.test(d.key) || d.mode === "blitz") return 0;
  // (a man in coverage with his back to the quarterback, running with a receiver, sees it last; a zone man
  // facing the play sooner; and the longer the quarterback held it, the further downfield they all are)
  const man = Object.values(S.cover || {}).includes(d.key) && !S.zone?.[d.key], base = man ? 1.0 : 0.7;
  return Math.max(0, clamp(base - K.edge(K.ballRead(d.p)) * 0.006, 0.4, 1.25) * (d.key.startsWith("LB") ? 0.85 : 1) - (S.t - S.scrambleAt));
}
function openLane(S, c) {
  const back = c.key === "QB" && c.x < S.los - 0.5, defs = Object.values(S.ents).filter((d) => d.side === "def");
  // how long a man is tied up: on the ground, in a block (a rusher still engaged until he sheds), or (a cover
  // man, when the quarterback takes off) turned round with his receiver
  // (a man who hasn't seen him yet is no help to a runner who goes right past him: he's there to make the tackle anyway)
  const busy = (d, dd) => Math.max(0, d.down) + Math.max(0, (d.heldUntil ?? 0) - S.t) * 0.5 + (d.mode === "rush" ? Math.max(0, (S.shed?.[d.key] ?? 0) - S.t) * 0.7 : 0) + (back ? coverRead(S, d) * clamp((dd - 1.8) / 2.5, 0, 1) : 0);
  // his head start at a spot: how much sooner he's there than the nearest man who can get there
  const margin = (x, y, tq) => { let m = 9; for (const d of defs) { const dd = hyp(d.x - x, d.y - y); m = Math.min(m, (dd - 1.2) / d.top + busy(d, dd) - tq); } return m; };
  const race = (y) => {
    if (!back) { const sx = Math.max(c.x + 2, S.los + 1.5); return Math.min(margin(sx, y, hyp(sx - c.x, y - c.y) / c.top), 1.5); }
    // out of the pocket, the way a quarterback gets out: across to the lane at about his depth, then up
    // through the line. The lane is only as good as the worst spot on the way.
    const ex = c.x + 1, t1 = hyp(ex - c.x, y - c.y) / c.top, sx = S.los + 2, t2 = t1 + (sx - ex) / c.top;
    return Math.min(margin((c.x + ex) / 2, (c.y + y) / 2, t1 / 2), margin(ex, y, t1), margin(S.los, y, t1 + (S.los - ex) / c.top), margin(sx, y, t2), margin(sx + 5, y, t2 + 5 / c.top) + 0.3, 3); // (and the second level: room past the line, not just to it)
  };
  // (his vision: a sharp-eyed runner finds the best of it; a poor one sometimes settles for less)
  const fog = clamp((85 - (c.key === "QB" ? K.skill(c.p, [["mobility", 0.6], ["readDef", 0.4]]) : K.vision(c.p))) / 100, 0, 0.35); // (a quarterback: his feel for it, his mobility and his read of the defense)
  let best = S.steer ?? c.y, bs = race(best) + 0.15;
  for (let y = -22; y <= 22; y += 2) { const r = race(y) - rnd(S) * fog; if (r > bs) { bs = r; best = y; } }
  return best;
}
// a tap with the quarterback on the run: he gets down. Short of the line, or a stride or two short of the
// first down, he dives forward for it; otherwise he slides, gives himself up where he is, and takes no hit.
export function qbDown(S) {
  const c = S.ball.holder && S.ents[S.ball.holder];
  if (!c || c.key !== "QB" || !S.scrambled || S.phase !== "carry" || S.dived || S.wrap) return dive(S);
  const toGo = S.firstDown - c.x;
  if (c.x < S.los + 0.5 || (toGo > 0 && toGo < 2.6) || S.firstDown >= 100 && 100 - c.x < 2.6) return dive(S);
  S.dived = true; S.slid = true; c.x = Math.min(99.4, c.x + 0.4); c.vx = Math.min(c.vx, 2); c.vy *= 0.3;
  S.flash.push({ key: "QB", text: "SLIDE", until: S.t + 0.9 }); S.log.push("slides");
  book(S, Math.round(c.x - S.los), "fall", 0.9);
  return true;
}
export function dive(S) {
  const c = S.ball.holder && S.ents[S.ball.holder];
  if (S.wrap && c && !S.dived) { S.dived = true; S.log.push("dives"); endTackle(S, c, S.wrap.d, { ...S.wrap, mom: 0 }, 1.0); return true; } // (lunging forward out of the drag: the extra yard)
  if (!c || c.side !== "off" || c.key === "QB" && S.phase === "live" || S.phase !== "carry" || S.dived) return false;
  S.dived = true;
  let reach = 1.4 + clamp(hyp(c.vx, c.vy) / c.top, 0, 1) * 0.8; // a man at full speed goes further
  for (const d of Object.values(S.ents)) if (d.side === "def" && d.down <= 0 && d.x > c.x && d.x - c.x < reach + 0.5 && Math.abs(d.y - c.y) < 1.0) reach = Math.max(0.4, d.x - c.x - 0.3); // stopped by the man in front
  c.x = Math.min(101, c.x + reach); c.vx = Math.max(c.vx, 4); c.vy *= 0.3; S.log.push("dives");
  if (c.x >= 100) score(S); else book(S, Math.round(c.x - S.los), "fall", 1.1);
  return true;
}

// ---------- the throw ----------
// Two kinds of throw. A BULLET is fired flat and fast: it beats the coverage to a man underneath
// but can't get over a defender, and it gets wilder the further it goes. A LOB (touch pass) is
// lofted: slower, so the coverage closes, but it drops over the top and is the deep ball. AUTO
// picks a bullet inside BULLET_RANGE yards and a lob beyond it. passPlan is shared with the
// renderer, so the arc you see while aiming is the throw you get.
export const BULLET_RANGE = 18; // AUTO throws a bullet to a spot short of this many yards past the line
export const BULLET_MAX = 28; // ...and never one further than this; a bullet past it sprays
export const PASS_KINDS = ["auto", "bullet", "lob"];
export function passPlan(S, P, kind = "auto") {
  const qb = S.ents.QB, arm = K.qbArm(qb.p), reach = 38 + (arm - 70) * 0.55; // how far he can put it
  let land = { x: clamp(P.x, S.los - 12, 109), y: clamp(P.y, -HALF + 0.3, HALF - 0.3) };
  let dist = hyp(land.x - qb.x, land.y - qb.y);
  const short = dist > reach; // he can't get it there: it dies short of the spot
  if (short) { const k = reach / dist; land = { x: qb.x + (land.x - qb.x) * k, y: qb.y + (land.y - qb.y) * k }; dist = reach; }
  const bullet = kind === "bullet" || (kind === "auto" && land.x - S.los < BULLET_RANGE && dist < BULLET_MAX); // AUTO: a rope underneath, touch over the top
  const vel = bullet ? 27 + (arm - 70) * 0.2 : 22 + (arm - 70) * 0.15 - (dist < 12 ? 3 : 0); // yards a second (a short lob floats)
  const T = clamp(dist / vel, 0.22, 2.0);
  // how high it flies (in yards), like Retro Bowl's throws: every pass climbs and comes down on an arc you can see.
  // A bullet you chose stays low and flat; AUTO's quick throw underneath floats a little over the line (the
  // way a normal throw does there); a lob climbs high and hangs. lane: how high it really is for a defender
  // in its path (the rope a short throw is, so it's tipped as often as it ever was; the arc is the picture)
  const lane = bullet ? clamp(10.7 * T * T / 8, 0.15, 3) : clamp(dist / 12, 1.4, 4); // (g*T^2/8, in yards)
  const arc = kind === "bullet" ? lane : bullet ? clamp(0.6 + dist * 0.09, 0.9, 2.4) : clamp(dist / 8, 1.8, 6.5);
  // the wind carries it, a lob (up in it longer) far more than a rope; the aim shows where it'll come down
  // (a crosswind can carry it right over the sideline: out of bounds, incomplete)
  const wd = windNow(S.g), carry = (bullet ? 0.07 : 0.3) * T;
  if (wd.mph) land = { x: clamp(land.x + wd.x * carry, S.los - 12, 109), y: clamp(land.y + wd.y * carry, -HALF - 3, HALF + 3) };
  return { land, dist, bullet, T, arc, lane, short, reach, kind: bullet ? "bullet" : "lob", auto: kind === "auto" };
}
// How far a throw can stray from where you put it, the one number both the aim's arc and the throw itself use
// (so the arc can't promise more than the throw does): sig, the spread of his miss (his accuracy, and touch on a
// lofted ball; more on a long throw, more still on a long lob or a rope past BULLET_MAX, more in rain or snow);
// sail, how far a hurried throw sails besides (a man in his face as he lets it go: his poise); r90, the radius
// that holds 9 throws in 10; sure, how much of the arc is a sure thing (the part where even a miss would still be
// on his hands: 1 = all of it).
export const CATCH_TOL = 1.9;
export function throwSpread(S, plan, why = null) {
  const qb = S.ents.QB, { dist, bullet } = plan, W = wxField(S.g);
  const accu = K.qbAccuracy(qb.p, !bullet), wild = bullet && dist > BULLET_MAX ? 1 + (dist - BULLET_MAX) / 300 : 1;
  // a rope downfield is a little harder to place than a lob (past ~18 yards it strays a touch more with every yard:
  // about four tenths wider than a lob at 40); a lob, with touch on it, is dropped in (it hangs, and he places it)
  const cross=qb.vy*((plan.land?.y??qb.y)-qb.y)<-4;
  const moving=Math.abs(qb.vy)>1.05||qb.vx< -2.2;
  const platform=moving?(cross?'cross':'drift'):'set';
  const penalty=moving?clamp(1-(K.qbPoise(qb.p)-72)*.02,.48,1.4)*(cross?.34:.155):0;
  const sig = (1+penalty)*CAL.spread * (0.25 + Math.max(0, 95 - accu) * 0.05) * (0.5 + dist / 18) * wild * (bullet ? 1 + Math.max(0, dist - 18) / 150 : CAL.lobTouch) * (1 + 0.08 * ((W.rain || 0) + (W.snow || 0)));
  const [rusher, near] = nearestDef(S, qb.x, qb.y);
  const hurried = why || (rusher && near < 1.5 ? "hurried" : null); // a man in his face as he lets it go
  const sail = hurried ? (why === "late" ? 3 : 2) * clamp(1 + (80 - K.qbPoise(qb.p)) * 0.025, 0.45, 1.8) : 0;
  const r90 = Math.hypot(1.72 * sig, 0.9 * sail); // (his miss each way is about 0.8 sig, so nine in ten land within 1.72 sig)
  return { platform,sig, sail, hurried, r90, sure: clamp(CATCH_TOL / Math.max(0.01, r90), 0.12, 1) };
}
export function throwTo(S, P, why = null, kind = "auto", want = null) { // want: the man you meant it for (a tap on him)
  if (S.phase !== "live" || S.ball.holder !== "QB" || !S.call?.startsWith("pass")) return null; // (on a run he's handing it off: a tap or a flick then isn't a throw)
  const { ents } = S, qb = ents.QB;
  const plan = passPlan(S, P, kind);
  let { land } = plan; const { dist, bullet, T } = plan;
  const aimed = { ...land };
  // his accuracy (and touch, on a lofted ball): the ball drifts from the spot, more on a long throw
  // (a bullet fired a long way strays a little more than a lob dropped in)
  const spr = throwSpread(S, plan, why), { sig, hurried } = spr, g1 = () => (rnd(S) + rnd(S) + rnd(S) - 1.5) * 1.6;
  // (by the sideline a passer misses inside, where his man can still come back for it: most of the miss that
  // would carry it out of bounds stays in the field)
  let dy = g1() * sig; { const edge = HALF - Math.abs(land.y); if (edge < 4 && Math.sign(dy) === Math.sign(land.y)) dy *= 0.3 + Math.max(0, edge) * 0.15; }
  land = { x: clamp(land.x + g1() * sig, S.los - 12, 109), y: clamp(land.y + dy, -HALF - 3, HALF + 3) };
  let best = null, bestD = 99;
  for (const r of ELIGIBLE) {
    const e = ents[r]; if (!e || e.mode === "block" || e.mode === "back" || (e.delay && S.t < e.delay)) continue;
    const reach = e.top * T * 0.9, a = aheadOf(e, T * 0.6), d = Math.max(0, hyp(a.x - land.x, a.y - land.y) - reach * 0.5);
    if (d < bestD) { bestD = d; best = r; }
  }
  if (want && want !== best && ents[want]) { const e = ents[want], reach = e.top * T * 0.9, a = aheadOf(e, T * 0.6), d = Math.max(0, hyp(a.x - land.x, a.y - land.y) - reach * 0.5); if (d <= 5) { best = want; bestD = d; } } // (still his ball if he can get to it)
  if (bestD > 5) best = null; // nobody can get there: a throwaway, nobody chases it
  const tgt = best ? ents[best] : null;
  if (tgt) { tgt.mode = "adjust"; tgt.tx = aimed.x; tgt.ty = aimed.y; }
  S.platform=spr.platform;
  S.ball.holder = null; S.thrownAt = S.t; qb.mode = "watch";
  S.ball.flight = { from: { x: qb.x, y: qb.y }, to: land, t0: S.t, T, arc: plan.arc, lane: plan.lane, target: best, hurried, bullet };
  // a hurried or wild throw sails: the spot drifts
  // (how much it sails depends on his poise in the pocket)
  if (hurried) { const k = spr.sail; S.ball.flight.to = { x: land.x + (rnd(S) - 0.5) * k, y: clamp(land.y + (rnd(S) - 0.5) * k * 2, -HALF + 0.3, HALF - 0.3) }; }
  if(tgt){
    const f=S.ball.flight,dx=f.to.x-tgt.x;
    f.comeback=tgt.vx>2&&dx<tgt.vx*T*.43&&T>.45;
    f.backShoulder=!!f.comeback&&Math.abs(tgt.y)>9&&Math.abs(dx)<4.5;
    f.boundary=Math.abs(f.to.y)>HALF-1.35;
  }
  S.pick = { target: tgt?.p.id, sep: tgt ? +separation(S, best).toFixed(1) : null, why: hurried };
  return S.ball.flight;
}
function forcedThrow(S) {
  const { ents } = S, qb = ents.QB; let best = "RB", bs = -99;
  for (const r of ELIGIBLE) { const e = ents[r]; if (!e || e.mode === "block" || e.mode === "back") continue; const sc = separation(S, r) - hyp(e.x - qb.x, e.y - qb.y) * 0.15; if (sc > bs) { bs = sc; best = r; } }
  throwTo(S, aheadOf(ents[best], 0.5), "late");
}

// The ball comes down: a catch if the receiver's there and the defender isn't on it, a pick if
// the defender beat him to it, otherwise it falls. Then the engine books it.
// Jumping the throw: the man you're playing (a linebacker sitting in the throwing lane, most often) leaps
// when you tap as the ball is thrown over or past him. The leap is good for a short window from the tap
// (wider for a better player: his overall, how he reads the throw); the ball has to come by within his
// reach while he's up, low enough to get to (a lob sails over, a rope is low but quick). Timed to the
// middle of the window and close to him, he gets his hands on it more often; then it's a pick (his ball
// skills and hands) or a tip that falls incomplete. One try a throw; not at the catch point (that's the
// usual play on the ball when it arrives).
function laneJump(S, f, ball) {
  const d = S.userDef && S.ents[S.userDef];
  if (!d || f.kick || f.userTry || f.tipped || d.leapAt == null || d.leapAt < f.t0 - 0.25 || d.down > 0 || d.heldUntil > S.t) return;
  const ovr = d.p?.ovr ?? 70, read = K.ballRead(d.p), hawk = K.ballSkills(d.p), hops = K.skill(d.p, [["jmp", 0.7], ["agi", 0.3]], 0.2);
  const win = clamp(0.2 + (ovr - 70) * 0.003 + (read - 70) * 0.003, 0.12, 0.34), since = S.t - d.leapAt;
  if (since < 0 || since > win) return;
  const uu = clamp((S.t - f.t0) / f.T, 0, 1), h = (f.lane ?? f.arc) * 4 * uu * (1 - uu); // (how high it is going by him)
  const near = hyp(d.x - ball.x, d.y - ball.y), reach = 1.25 + (hops - 70) * 0.008, up = 1.7 + (hops - 70) * 0.012;
  if (near > reach || h > up || hyp(d.x - f.to.x, d.y - f.to.y) < 1.6) return;
  f.userTry = true;
  const q = 1 - Math.abs(since - win * 0.5) / (win * 0.5); // (1: the jump timed to the middle of the window)
  const pTouch = clamp(0.3 + q * 0.45 + (hawk - 70) * 0.008 - (near / reach) * 0.25 - (f.bullet ? 0.08 : 0) - Math.max(0, h - 1) * 0.25, 0.05, 0.9);
  if (rnd(S) >= pTouch) { S.flash.push({ key: d.key, text: "JUST MISSED", until: S.t + 0.7 }); return; }
  const hands = K.skill(d.p, [["ballSkills", 0.5], ["ballHawk", 0.5], ["catching", 0.4]], 0.3);
  const pick = rnd(S) < clamp(0.3 + (hands - 70) * 0.012 + q * 0.25 - (f.bullet ? 0.1 : 0), 0.12, 0.8);
  f.tipped = true; f.userPick = pick; f.userTip = !pick; f.to = { x: ball.x, y: ball.y }; f.T = Math.max(0.01, S.t - f.t0);
  S.log.push("in the lane"); S.flash.push({ key: d.key, text: pick ? "PICKED!" : "TIPPED!", until: S.t + 0.8 });
}
// A covered catch is a duel, and every rating in it counts. skill: the receiver's hands in traffic, sure hands,
// body control and route craft against the defender's ball skills, cover skill and instincts. size: height and
// leaping (worth more on a lob he can high-point than on a rope). speed: on a longer throw, the receiver's deep
// speed against the defender's speed to recover (who gets there first is in the positions too; this is the last step)
export function catchDuel(tgt, d, f, longK = 0) {
  if (!tgt || !d) return { skill: 0, size: 0, speed: 0 };
  const recv = K.contested(tgt.p) * 0.45 + K.hands(tgt.p) * 0.25 + K.bodyCtrl(tgt.p) * 0.15 + K.routeSkill(tgt.p) * 0.15;
  const defn = K.ballSkills(d.p) * 0.55 + K.coverMan(d.p) * 0.3 + K.ballRead(d.p) * 0.15;
  const skill = clamp((recv - defn) * 0.012, -0.2, 0.22);
  const lob = f && !f.bullet ? 1.8 : 1;
  const size = clamp((((tgt.p?.ht ?? 73) - (d.p?.ht ?? 72)) * 0.035 + ((tgt.p?.jmp ?? 70) - (d.p?.jmp ?? 70)) * 0.003) * lob, -0.2, 0.22);
  const speed = clamp((K.deepSpeed(tgt.p) - (K.deepSpeed(d.p) * 0.6 + K.recovery(d.p) * 0.4)) * 0.01, -0.12, 0.12) * (0.3 + 0.7 * longK);
  return { skill, size, speed };
}
// Career Mode, a receiver you play: how long before the ball gets to him (field seconds) a tap catches
// it. Sure hands, a sharp route runner and a better player get a wider window; a man on him at the catch
// narrows it (a contested ball wants a well-timed tap), less for one who wins in traffic.
export function catchWindow(S, tgt) {
  if (!tgt) return 0.15;
  const r = K.hands(tgt.p) * 0.45 + K.routeSkill(tgt.p) * 0.3 + (tgt.p?.ovr ?? 70) * 0.25;
  let w = clamp(0.22 + (r - 70) * 0.007, 0.12, 0.4);
  const at = S.ball.flight ? S.ball.flight.to : tgt, [, dD] = nearestDef(S, at.x, at.y);
  if (dD < 2.4) w *= clamp(0.5 + dD * 0.2 + (K.contested(tgt.p) - 70) * 0.006, 0.5, 0.95);
  return w * (S.catchMul || 1); // (Career Mode: a Sure Hands trait widens it)
}
function arrive(S) {
  const { ents, ball } = S, f = ball.flight, tgt = f.target ? ents[f.target] : null;
  const dR = tgt ? hyp(tgt.x - ball.x, tgt.y - ball.y) : 99;
  let [d, dD] = nearestDef(S, ball.x, ball.y);
  // your man leapt for it just as it got there: he's in on it
  { const u = S.userDef && ents[S.userDef]; if (u && u.lungeAt != null && S.t - u.lungeAt < 0.6 && u.down <= 0 && hyp(u.x - ball.x, u.y - ball.y) < 2.3) { d = u; dD = Math.min(hyp(u.x - ball.x, u.y - ball.y), 1.0); } }
  { const u = S.userDef && ents[S.userDef]; if (u && u.readJump && u.down <= 0 && hyp(u.x - ball.x, u.y - ball.y) < 3.0) { d = u; dD = Math.min(hyp(u.x - ball.x, u.y - ball.y), 0.9); } } // (Career Mode: you read it and jumped the throw)
  // (a receiver you play: did you tap for it in time?)
  let uGrade = null, uMiss = false;
  if (tgt && S.userRoute === tgt.key) { const W = catchWindow(S, tgt), arr = f.t0 + f.T, tap = S.catchTap; uGrade = S.catchBar || (tap == null ? "late" : tap < arr - W ? "early" : arr - tap < W * 0.4 ? "perfect" : "good"); S.catchGrade = uGrade; uMiss = uGrade === "early" || uGrade === "late"; } // (catchBar: the catch bar's grade, when it was up)
  const catchR = tgt ? 1.9 + (K.hands(tgt.p) - 70) * 0.015 + clamp(((tgt.p?.ht ?? 73) - 73) * 0.04, -0.2, 0.25) : 0, reachR = tgt ? 1.0 + (K.bodyCtrl(tgt.p) - 70) * 0.012 : 0; // a dive reaches further with body control
  S.catchGeometry=receptionGeometry(S,tgt,f);
  ball.flight = null; ball.h = 0;
  if (S.booked) { S.callout = { text: "THROWN AWAY", key: null }; endAt(S, S.ev, "fall", 0.8); S.log.push("thrown away"); return; }
  // it came down past the sideline (the wind took it, or it sailed): nobody can catch it in bounds
  const feetIn=tgt&&Math.abs(tgt.y)<HALF-.12;
  const toeRange=feetIn?clamp(.2+(K.bodyCtrl(tgt.p)-70)*.015,.12,.57):0;
  if (Math.abs(ball.y) > HALF + toeRange) {
    const r = resolvePlay(S.g, S.call, { types: ["inc"], force: true }, { target: S.pick?.target, open: false, defBy: null, drop: false });
    S.ev = r.ev; S.pick.oob = true; S.callout = { text: "OUT OF BOUNDS", key: tgt?.key }; endAt(S, r.ev, "fall", 0.8); S.log.push("out of bounds"); return;
  }
  S.pick = { ...S.pick, err: +dR.toFixed(1), def: +dD.toFixed(1), tight: !!(d && tgt && dD < dR + 0.6), defKey: d?.key, defCover: d && tgt ? S.cover[f.target] === d.key : null };
  // a defender chasing from behind (short of the catch along the throw, with the ball going over
  // his head to the man in front of him) can't play it unless he's right on him
  const ux = ball.x - f.from.x, uy = ball.y - f.from.y, un = hyp(ux, uy) || 1;
  const trailing = tgt && d && ((d.x - tgt.x) * ux + (d.y - tgt.y) * uy) / un < -0.6;
  // a deep lob hangs: a cover man in phase (even a step behind) gets to play it
  const deepLob = !f.bullet && hyp(f.to.x - f.from.x, f.to.y - f.from.y) > 18;
  const short = hyp(f.to.x - f.from.x, f.to.y - f.from.y) < 13; // (a short throw: a man within two yards is on him)
  // a long ball thrown into coverage is a long shot: past ~15 yards in the air, a covered man comes down with it
  // less and less often (about one in five at 35), and the man on him picks it more (throw it to the open man)
  const longK = clamp((hyp(f.to.x - f.from.x, f.to.y - f.from.y) - 15) / 20, 0, 1);
  // (a rangy ball hawk gets a hand in from a step further away; a stiff one needs to be right on him)
  const range = d ? clamp((K.ballSkills(d.p) * 0.4 + K.recovery(d.p) * 0.3 + K.ballRead(d.p) * 0.3 - 75) * 0.02 + ((d.p?.ht ?? 72) - (tgt?.p?.ht ?? 73)) * 0.04 + ((d.p?.jmp ?? 70) - 70) * 0.004, -0.45, 0.5) : 0;
  const open = dD > (deepLob ? 2.5 : short ? 1.9 : 1.6) + range + CAL.open - dOff(S, "open") || (trailing && !deepLob && dD > 0.9 + range * 0.5 + CAL.open);
  let want; const onHands = tgt && dR <= catchR + reachR;
  if (onHands) {
    // on his hands: an open man catches it (the odd drop); a covered one wins it on his hands
    // against the defender's ball skills, or it's knocked away
    const hands = K.hands(tgt.p);
    const dive = dR > catchR ? 1 - (dR - catchR) / Math.max(0.5, reachR) : 1; // one just out of reach: a dive, less likely the further
    const first = tgt && d && dR < dD - 0.4 ? (deepLob ? 0.05 : 0.12) : 0; // he got to it first
    const duel = catchDuel(tgt, d, f, longK); // (every rating that counts in a covered catch: his hands, size, speed against the man on him)
    const size = duel.size;
    // the window: a ball put on the side away from the man on him, the receiver's body between them, is his to
    // catch; a defender who has to reach through or around him to get to it rarely does. (A ball on the
    // receiver with the defender just as close to it is thrown into him, however true the throw.)
    // (your throws: the computer's passing is tuned as it is, and it doesn't aim for the window)
    const shield = d && S.userOff ? clamp((dD - dR - 0.35) * 0.3, 0, 0.3) * (dR <= catchR ? 1 : 0.5) : 0;
    // (the long ball into coverage is a long shot when the coverage is really there: a man on him at the
    // catch, not one a couple of steps off a ball put in the window; a lob hangs, so a man that far off still has a play on it)
    const tightK = d && S.userOff ? (f.bullet ? clamp((2.3 - dD) / 1.3, 0, 1) : clamp((3 - dD) / 1.6, 0.35, 1)) : 1;
    const pCatch = (open ? clamp(0.995 - (85 - hands) * 0.0025, 0.93, 0.997) / CAL.hands /* (an open, on-target ball: a drop is rare, 1 to 7 in 100 by his hands) */ : clamp((deepLob ? 0.44 : 0.7) + first + dOff(S, "catch") + duel.skill + duel.speed + size + (dD - 0.8) * (deepLob ? 0.1 : 0.22) - (dR > 1.2 ? 0.08 : 0) + shield, 0.18, 0.9 + shield * 0.25) * (1 - clamp(0.5 + dDeep(S), 0.2, 0.85) * longK * tightK * (1 - shield * 1.6)) * (1 + (1 / CAL.hands - 1) * (shield / 0.3))) * clamp(dive, 0, 1); // (and the ball in the window isn't a coin flip in traffic: the contested-catch tax comes off it)
    // (yours: timed right, an open ball is yours and a covered one far more likely; mistimed, it's off your hands)
    const pcU = !uGrade ? 0 : uGrade === "perfect" || uGrade === "good" ? (open ? 0.999 : clamp(pCatch + (uGrade === "perfect" ? 0.3 : 0.18), 0.3, 0.95)) : 0; // (mistimed: in the red, or no tap at all, it's off his hands every time)
    if (rnd(S) < (uGrade ? pcU : pCatch * CAL.hands) * (f.bullet ? 1 - clamp((hyp(f.to.x - f.from.x, f.to.y - f.from.y) - 34) * 0.01, 0, 0.12) : 1) * (1 - 0.035 * (wxField(S.g).rain || 0) - 0.02 * (wxField(S.g).snow || 0))) { // (a wet ball is a slippery one) // (a really long rope, 35 yards and up, is a harder ball to hang on to; a dig or an out to a wide man is not that)
      { const l = Math.min(dR > catchR ? 2.2 : 1.2, dR * 0.65) / Math.max(0.01, dR); tgt.x += (ball.x - tgt.x) * l; tgt.y = clamp(tgt.y + (ball.y - tgt.y) * l, -HALF + 0.3, HALF - 0.3); } // (he reaches for it, or lays out: the ball doesn't jump to him)
      ball.x = tgt.x; ball.y = tgt.y; ball.holder = f.target; tgt.mode = "carry"; S.catchAt = S.t; S.catchX = tgt.x; S.phase = "carry";
      if (d && dD < 2.5) { d.down = Math.max(d.down, clamp(0.4 - (dD < 0.8 ? 0.2 : 0) - K.edge(K.tackling(d.p)) * 0.005, 0.15, 0.6)); d.vx *= 0.3; d.vy *= 0.3; } // he played the ball, not the man
      if(f.boundary&&feetIn&&dR<=catchR&&Math.abs(ball.y)>HALF-1.8){
        S.toeAt=S.t;S.toeSide=Math.sign(tgt.y);
        tgt.vy*=.22;tgt.vx*=.65;
        S.flash.push({key:tgt.key,text:'TOE TAP',until:S.t+.65});
      }
      S.shoulderCatch=!!f.backShoulder;
      S.pick.open = open; S.log.push(`caught ${open ? "open" : "contested"}`); S.catchKind = dR > catchR ? "dive" : open ? "open" : "contested";
      // a diving catch is the end of the play: he's on the ground and someone is on him before he can get up
      // (unless nobody is anywhere near: then he gets up and goes)
      if (S.catchKind === "dive") {
        let near = 99; for (const e of Object.values(S.ents)) if (e.side === "def" && !(e.down > 0)) near = Math.min(near, hyp(e.x - tgt.x, e.y - tgt.y));
        if (near < 7) { S.dived = true; S.diveCatch = true; tgt.vx *= 0.2; tgt.vy *= 0.2; book(S, Math.round(tgt.x - S.los), "fall", 1.1); }
      }
      return;
    }
    // (one he had to stretch for: he lays out for it and comes up empty, and that's what it looks like: no drop
    // pinned on him for a ball that never reached his hands)
    if (dR > catchR) { const k = Math.min(1, (dR - catchR * 0.6) / Math.max(0.1, dR)), sp = Math.max(3, hyp(tgt.vx, tgt.vy)); tgt.vx = ((ball.x - tgt.x) / Math.max(0.1, dR)) * sp * k + tgt.vx * (1 - k); tgt.vy = ((ball.y - tgt.y) / Math.max(0.1, dR)) * sp * k + tgt.vy * (1 - k); tgt.down = Math.max(tgt.down || 0, 0.7); { const l = Math.min(1.0, dR - catchR * 0.5) / Math.max(0.1, dR); tgt.x += (ball.x - tgt.x) * l; tgt.y += (ball.y - tgt.y) * l; } if (open) { S.log.push("can't reach it"); S.callout = { text: "JUST MISSED", key: tgt.key }; } }
    else if (open || uMiss) { S.log.push("dropped"); S.pick.drop = true; S.callout = { text: "DROPPED", key: tgt.key }; } // (yours, mistimed: a drop, open or covered)
  }
  // on his hands and covered, and he didn't come down with it: the man on him got a hand in (never a ball
  // that just falls out of a covered man's arms for no reason you can see)
  const fought = onHands && !open && !S.pick.drop && d && dD < 2.6;
  if (d && !(uMiss && S.pick.drop) && (dD < 1.4 || fought) && (!tgt || dD < dR || !open)) {
    // the defender got there first: a pick if he makes the play on it (his ball skills) and the
    // engine agrees, a pass broken up if not
    const ballSk = K.ballSkills(d.p);
    // a lofted ball hangs for him; one he beat the receiver to is his to lose
    const pInt = clamp(0.03 + (ballSk - 70) * 0.006 + (f.bullet ? 0 : 0.07) + (deepLob ? 0.07 : 0) + (f.tipped ? 0.08 : 0) + (dD < dR ? 0.13 : 0) - (dD > 1 ? 0.04 : 0) - longK * 0.07 - dOff(S, "catch") * 0.4 - (tgt ? catchDuel(tgt, d, f, longK).size * 0.5 + catchDuel(tgt, d, f, longK).skill * 0.25 : 0), 0.02, 0.6);
    // (a ball that got to the receiver first, on his hands, is his or nobody's: the man on him can knock it
    // away, never come out of a catch with it. A pick there looked like a catch, a fumble and a recovery,
    // and went down as an interception)
    const hisFirst = onHands && tgt && dR < dD - 0.35 && dD > 0.75;
    want = { types: f.userPick && d.key === S.userDef ? ["int"] : f.userTip && d.key === S.userDef ? ["inc"] : dD < 1.4 && !hisFirst && rnd(S) < pInt ? ["int"] : ["inc"], force: true }; S.pick.open = false;
    const r = resolvePlay(S.g, S.call, want, { target: S.pick.target, open: false, defBy: d.p?.id ?? null, drop: false, intAt: Math.round(clamp(d.x, 1, 99)) }); // (the pick, or the breakup, to the man who made it; a pick where he caught it)
    S.ev = r.ev; S.mismatch = r.ev && !["int", "inc", "penalty"].includes(r.ev.type);
    if (r.ev?.type === "int") {
      ball.x = d.x; ball.y = d.y; ball.holder = d.key; d.mode = "carry"; S.pickAt = S.t; S.phase = "carry"; S.log.push("picked");
      for (const e of Object.values(ents)) if (e.side === "off") e.mode = "pursue"; // routes are over: everyone chases
      return; // (his return is played out: where he's brought down is the spot, rebookInt)
    }
    // (his own man, right on him: coverage that never gave him a chance)
    if(r.ev?.type==='inc'&&!r.ev.pen&&(want.types[0]==='int'||!hisFirst&&dD<.74&&dD<dR))S.dropPick={key:d.key,at:S.t};
    S.breakup = { key: d.key, at: S.t }; S.callout = { text: tgt && S.cover[tgt.key] === d.key && dD < 1.0 ? "BLANKETED BY" : "BROKEN UP BY", key: d.key };
    endAt(S, r.ev, "fall", 0.8); S.log.push("broken up"); return;
  }
  // it falls incomplete (the engine's call stays "inc"; a flag is accepted): out of his reach, past him or short of him
  S.pick.open = tgt ? open : false;
  if (tgt && !onHands) { const along = ((ball.x - tgt.x) * ux + (ball.y - tgt.y) * uy) / un; S.callout = { text: along > 1.2 ? "OVERTHROWN" : along < -1.2 ? "UNDERTHROWN" : "OUT OF REACH", key: tgt.key };
    // (a ball just past his fingertips at speed: he lays out for it and comes down on the turf, and it takes him a
    // moment to get back up; one well past him or short of him he just watches go)
    if (dR > catchR && dR < catchR + reachR + 1.1 && along > -1.2 && hyp(tgt.vx, tgt.vy) > 3 && !(tgt.down > 0)) { S.diveMiss = { key: tgt.key, at: S.t, x: ball.x, y: ball.y }; tgt.down = 1.35 + rnd(S) * 0.25; tgt.recoil = "layout"; tgt.vx *= 0.5; tgt.vy *= 0.5; } }
  else if (!tgt) S.callout = { text: "INCOMPLETE", key: null };
  const r = resolvePlay(S.g, S.call, { types: ["inc"], force: true }, { target: S.pick.target, open: false, defBy: null, drop: !!S.pick.drop }); // (nobody touched it: no breakup to credit; a drop if it was on his hands)
  S.ev = r.ev; S.mismatch = r.ev && !["inc", "penalty"].includes(r.ev.type); endAt(S, r.ev, "fall", 0.8); S.log.push("incomplete");
}

// ---------- runs, tackles, the end of the play ----------
function handoff(S) { S.handAt = S.t; const rb = S.ents.RB; rb.acc *= clamp(1 + K.edge(K.burst(rb.p)) * 0.008, 0.8, 1.25); S.ball.holder = "RB"; rb.mode = "carry"; S.ents.QB.mode = "watch"; S.phase = "carry"; S.steer = S.steer ?? null; }
function sack(S, d) {
  const { ents } = S, qb = ents.QB, loss = Math.round(S.los - qb.x);
  const r = resolvePlay(S.g, S.call, { types: ["sack"], force: true }, { sackLoss: loss, defBy: null, ...(d?.side === "def" && d.p ? { sackBy: d.p.id } : {}) }); // (the loss the field shows; the sack to the man who got him)
  S.ev = r.ev; S.booked = true; S.mismatch = r.ev && !["sack", "fumble", "inc", "penalty"].includes(r.ev.type);
  if (r.ev && r.ev.type === "inc") {
    // the engine has him getting rid of it: a wobbler thrown away as he's hit, falling incomplete
    S.pick = { why: "hurried" }; const to = { x: clamp(qb.x + 6 + rnd(S) * 10, S.los - 10, 108), y: clamp(qb.y + (rnd(S) - 0.5) * 20, -HALF + 0.5, HALF - 0.5) };
    S.ball.holder = null; S.thrownAt = S.t; qb.mode = "watch"; qb.vx = qb.vy = 0; d.down = 0.6;
    S.ball.flight = { from: { x: qb.x, y: qb.y }, to, t0: S.t, T: 0.7, arc: 1.5, target: null, hurried: "hurried" };
    return;
  }
  S.impact = { sp: 14, x: qb.x, y: qb.y, n: (S.impact?.n || 0) + 1, sack: true }; // (for the field: a sack lands hard)
  S.tackler = d; d.vx = d.vy = 0; qb.vx = qb.vy = 0; S.pick = { why: "sacked" };
  endAt(S, r.ev, "tackle", 1.1);
}
// The tackle, the way it really goes: the ball can come out; a powerful back running downhill drags the first man
// forward until help arrives (or he wins the fight and goes down), and he falls forward for the extra yard; a
// big hit square on by a strong tackler stops him dead, or drives him back
function tackle(S, d) {
  const c = S.ents[S.ball.holder], hitSp = hyp(d.vx, d.vy); S.tackler = d;
  // for the field: how hard they met (how fast they closed on each other: head on is the big one, from behind a light one)
  S.impact = { sp: -((d.vx - c.vx) * (d.x - c.x) + (d.vy - c.vy) * (d.y - c.y)) / (hyp(d.x - c.x, d.y - c.y) || 1), x: (c.x + d.x) / 2, y: (c.y + d.y) / 2, n: (S.impact?.n || 0) + 1 };
  const head = (d.x - c.x) * Math.sign(c.vx || 1) > 0.2, mom = Math.max(0, c.vx), edge = K.power(c.p) - K.hitPower(d.p);
  d.vx = d.vy = 0;
  if (fumbles(S, c, d, hitSp)) return;
  // the drag: he's still going forward, with the power to keep his legs churning
  const pDrag = !S.diveTackle && c.side === "off" && mom > 3.5 ? clamp(0.06 + edge * 0.012 + (mom - 4) * 0.03, 0, 0.45) : 0;
  const drag = rnd(S) < pDrag ? clamp(0.3 + edge * 0.015 + mom * 0.04, 0.3, 1.0) : 0;
  if (drag > 0) { S.wrap = { d, start:S.t, until: S.t + drag, push: clamp(1.4 + edge * 0.05 + mom * 0.2, 1, 3.6), head, hitSp, edge, mom }; S.log.push(`${c.p.name} drags ${d.p.name}`); return; }
  endTackle(S, c, d, { head, hitSp, edge, mom });
}
// down: where he lands (falling forward with his momentum, or stopped and driven back by a big hit)
function endTackle(S, c, d, { head, hitSp, edge, mom }, extra = 0) {
  S.wrap = null;
  const lean = head && hitSp > 5 && edge < -6 ? -0.5 : clamp((mom - 3) * 0.08 + edge * 0.01 + (head ? -0.2 : 0.1), 0, 0.8); // (hit square at speed by a stronger man: driven back; otherwise he falls forward)
  // falling forward at the goal line: the ball, out in front of him, breaks the plane as he goes down (a
  // touchdown). It used to be capped at the half-yard line before the check, so the check never passed.
  // (V33: the tackler lets go on the score, and a stop short is never booked as a gain into the end zone.)
  const fell = c.x + lean + extra;
  if (fell + (lean > 0 ? 0.35 : 0) >= 100) { c.x = Math.max(c.x, Math.min(100.2, fell)); S.tackler = null; score(S); return; }
  c.x = Math.min(99.4, fell);
  book(S, Math.min(99 - S.los, Math.round(c.x - S.los)), "tackle");
}
// the drag, every frame: he churns forward with the tackler on him; a second man in on it ends it (a gang tackle)
function wrapTick(S, c, dt) {
  const w = S.wrap, d = w.d;
  const leverage=clamp(((c.p.wt||215)-(d.p.wt||215))/270,-.22,.22);
  c.vx = w.push*(1+leverage)*clamp(1-(S.t-w.start)*.56,.5,1); c.vy *= Math.pow(.8,dt*60); c.x += c.vx * dt; c.y += c.vy * dt;
  // the tackler stays wrapped on him: he closes onto him (not a jump) and is carried along
  { const tx = c.x - 0.7 * Math.sign(c.x - d.x || -1), px = d.x, py = d.y, step = (d.top || 7) * 0.9 * dt;
    const lim = step * 1.33, mx = clamp(tx - d.x, -lim, lim), my = clamp(c.y - d.y, -lim, lim), m = Math.hypot(mx, my), f = m > lim ? lim / m : 1; d.x += mx * f; d.y += my * f;
    d.vx = (d.x - px) / Math.max(dt, 1e-3); d.vy = (d.y - py) / Math.max(dt, 1e-3); }
  if (c.x >= 100) { S.wrap = null; S.tackler=null; score(S); return; }
  let help = null; for (const o of Object.values(S.ents)) if (o.side === "def" && o !== d && o.down <= 0 && !(o.heldUntil > S.t) && hyp(o.x - c.x, o.y - c.y) < 1.6) { help = o; break; }
  if (help) { S.assist = help; S.log.push(`${help.p.name} helps bring him down`); endTackle(S, c, d, { ...w, mom: w.mom * 0.4 }); return; }
  if (S.t >= w.until) endTackle(S, c, d, { ...w, mom: w.mom * 0.6 });
}
// The ball comes out: a hard hit on a man who doesn't hold it tight (his balance, strength, toughness,
// hands in traffic against the tackler's power), more on a big shot at full speed, on a man still
// securing a catch, on one already off balance from a broken tackle, and in the wet. About one tackle
// in a hundred; the defense comes up with it a little over half the time.
function fumbles(S, c, d, hitSp) {
  if (!c || c.side !== "off" || S.booked || c.x >= 100) return false;
  const sec = K.ballSecure(c.p), hit = K.hitPower(d.p);
  let p = 0.0095 + (hit - sec) * 0.00035;
  if (hitSp > 6) p *= 1.5; // a big shot
  if (S.catchAt != null && S.t - S.catchAt < 0.6) p *= 1.7; // hit as he catches it
  if (S.stagger > S.t || S.broke) p *= 1.25; // off balance, or a second man in on him
  p *= (S.g?.wxE?.fum || 1) * (1 + 0.15 * ((wxField(S.g).rain || 0) + (wxField(S.g).snow || 0)));
  if (rnd(S) >= clamp(p, 0.003, 0.045)) return false;
  // it squirts out the way he was going, bouncing
  const sp = Math.max(1, hyp(c.vx, c.vy)), a = Math.atan2(c.vy, c.vx) + (rnd(S) - 0.5) * 2.2, v = 3 + rnd(S) * 4;
  S.ball.holder = null; S.ball.flight = null; S.ball.h = 0.6; S.ball.vh = 3; S.ball.vx = Math.cos(a) * v * Math.min(1, sp / 4 + 0.4); S.ball.vy = Math.sin(a) * v;
  S.fumbler = c.key; S.fumAt = S.t; S.phase = "loose"; c.mode = "pursue"; c.down = 0.5; d.down = 0.45;
  S.log.push(`${c.p.name} fumbles`); // (the field shows FUMBLE! over it: no second label on the tackler)
  return true;
}
// A loose ball: it bounces and rolls; everybody near it goes after it, and the first man on it has it
// (two at once: the one with the stronger hands and body wins the scrum)
function looseBall(S, dt) {
  const { ents, ball } = S;
  ball.vh = (ball.vh ?? 3) - 30 * dt; ball.h = Math.max(0, ball.h + ball.vh * dt); if (ball.h === 0 && ball.vh < 0) { ball.vh = ball.vh < -2 ? -ball.vh * 0.45 : 0; ball.vx *= 0.7; ball.vy *= 0.7; }
  const fr = Math.max(0, 1 - 1.6 * dt); ball.vx *= fr; ball.vy *= fr; ball.x += ball.vx * dt; ball.y += ball.vy * dt;
  const cands = [];
  for (const e of Object.values(ents)) {
    if (e.down > 0) { brake(e, dt); continue; }
    if (e.heldUntil > S.t) { const b = ents[e.heldBy]; if (b) steer(e, b.x, b.y, dt, 0.4); continue; }
    const dd = hyp(e.x - ball.x, e.y - ball.y);
    if (e.key === S.userDef && S.uIn) userSteer(S, e, dt);
    else if (dd < 16 || S.t - S.fumAt > 0.9) steer(e, ball.x + ball.vx * 0.2, ball.y + ball.vy * 0.2, dt, LINE.includes(e.key) || e.key.startsWith("DL") ? 0.85 : 1, true);
    else brake(e, dt);
    if (dd < 0.9 && ball.h < 1.2 && S.t - S.fumAt > 0.25) cands.push([e, dd]);
  }
  // out of bounds: it's the offense's, where it went out
  if (Math.abs(ball.y) >= HALF || ball.x >= 110 || ball.x <= -10) { recover(S, ents[S.fumbler] || ents.QB, true); return true; }
  if (!cands.length && S.t - S.fumAt < 3.5) return true;
  if (!cands.length) { const near = Object.values(ents).filter((e) => e.down <= 0).sort((p, q) => hyp(p.x - ball.x, p.y - ball.y) - hyp(q.x - ball.x, q.y - ball.y))[0]; cands.push([near, 0]); }
  const grip = (e) => K.skill(e.p, [["str", 0.5], ["ballSkills", 0.4], ["ballHawk", 0.4], ["catching", 0.4], ["catchTraffic", 0.4]], 0.3) + rnd(S) * 30;
  const [w] = cands.sort((p, q) => grip(q[0]) - grip(p[0]))[0];
  recover(S, w);
  return true;
}
function recover(S, e, oob = false) {
  const { ball } = S, spot = clamp(Math.round((oob ? clamp(ball.x, 1, 99) : ball.x) - S.los), -S.los + 1, 99 - S.los);
  ball.holder = e.key; ball.x = e.x; ball.y = e.y; ball.h = 0; ball.vx = ball.vy = 0; e.vx *= 0.2; e.vy *= 0.2; e.down = 0.6;
  if (e.side === "def" && !oob) {
    // the defense has it: the engine books the fumble, lost where it was recovered
    S.log.push(`${e.p.name} recovers`); S.fumNote = `RECOVERED BY ${String(e.p.name || "").toUpperCase()}`;
    const r = resolvePlay(S.g, S.scrambled ? "scramble" : S.call, { types: [S.call.startsWith("pass") && !S.scrambled ? "pass" : "run"], force: true }, { fumble: true, fumYards: spot, ...(S.call.startsWith("pass") && !S.scrambled ? { target: S.pick?.target, open: true } : { carrier: (S.scrambled ? S.ents.QB : S.ents[S.fumbler] || S.ents.RB)?.p?.id }), inBounds: true, tackleBy: S.tackler?.side === "def" ? S.tackler.p?.id ?? null : null }); // (forced by the man who hit him)
    S.ev = r.ev; S.mismatch = r.ev && r.ev.type !== "fumble";
    S.tackler = null; endAt(S, r.ev, "fall", 1.6); return;
  }
  // the offense falls on it: the play stands where he did
  S.log.push(oob ? "out of bounds" : `${e.p.name} recovers`); S.fumNote = oob ? "FUMBLE - OUT OF BOUNDS, OFFENSE KEEPS IT" : "FUMBLE - THE OFFENSE RECOVERS";
  if (oob) S.oob = true;
  S.tackler = null; book(S, spot, "fall", 1.3);
}

// The man you're playing, where you send him (S.uIn: a spot, and k, how hard: a short drag jogs, a long
// one sprints). He answers the stick quicker than the computer's men turn, and steered at the ball carrier
// from close in he takes the angle that cuts him off rather than running at where he was.
function userSteer(S, d, dt) {
  const u = S.uIn, c = S.ball.holder && S.ents[S.ball.holder];
  let tx = u.x, ty = u.y;
  if (c && c.side === "off" && !S.ball.flight) {
    const dd = hyp(c.x - d.x, c.y - d.y);
    if (dd < 6 && dd > 0.01) {
      const ix = tx - d.x, iy = ty - d.y, il = hyp(ix, iy) || 1;
      if ((ix * (c.x - d.x) + iy * (c.y - d.y)) / (il * dd) > 0.3) { const I = intercept(d, c), w = clamp((6 - dd) / 3.5, 0, 1); tx += (I.x - tx) * w; ty += (I.y - ty) * w; }
    }
  }
  const a0 = d.acc; d.acc *= 1.7; steer(d, tx, ty, dt, clamp(u.k ?? 1, 0.3, 1)); d.acc = a0;
}

// The man you're playing makes a play (a tap):
// - locked up with a blocker (or a rusher still on his man): he fights to get off it, his shed (or pass
//   rush) against the blocker, and comes free sooner if he wins;
// - the ball in the air: he leaps for it (he's in on the catch if he's near where it comes down);
// - the ball carrier within about four yards: he dives at him, homing in, and wraps him up more often the
//   closer he is (his tackling against the runner's moves and power); a miss puts him down for a moment.
export function lunge(S) {
  const d = S.userDef && S.ents[S.userDef];
  if (!d || d.down > 0 || !["live", "carry"].includes(S.phase)) return false;
  if (d.lungeAt != null && S.t - d.lungeAt < 0.55) return false;
  d.lungeAt = S.t;
  const held = d.heldUntil > S.t, rushing = d.mode === "rush" && (S.shed?.[d.key] ?? 0) > S.t;
  if (held || rushing) {
    const b = held ? S.ents[d.heldBy] : S.ents[(S.olVs || OL_VS)[d.key]];
    const mine = rushing && S.call.startsWith("pass") ? K.passRush(d.p) : K.skill(d.p, [["shedBlock", 0.6], ["runStop", 0.4], ["passRush", 0.3], ["str", 0.3]], 0.25);
    const theirs = b ? (rushing && S.call.startsWith("pass") ? K.passBlock(b.p) : K.runBlock(b.p)) : 50;
    const won = rnd(S) < clamp(0.42 + (mine - theirs) * 0.012, 0.15, 0.8);
    if (held) d.heldUntil = won ? S.t : d.heldUntil - 0.1; else S.shed[d.key] = won ? S.t : S.shed[d.key] - 0.15;
    S.flash.push({ key: d.key, text: won ? "SHED!" : "HELD UP", until: S.t + 0.6 });
    return true;
  }
  const c = S.ball.holder && S.ents[S.ball.holder];
  if (S.ball.flight) { d.leapAt = S.t; const sp = hyp(d.vx, d.vy) || 1, k = Math.min(1.8, 1.2 / sp + 0.25); d.vx *= 1 + k * 0.3; d.vy *= 1 + k * 0.3; S.flash.push({ key: d.key, text: "LEAP", until: S.t + 0.6 }); return true; }
  if (!c || c.side !== "off") return false;
  const lead = { x: c.x + c.vx * 0.15, y: c.y + c.vy * 0.15 }, dd = hyp(lead.x - d.x, lead.y - d.y);
  if (dd < 3.9) {
    if (c.key === "QB" && S.phase === "live") { if (rnd(S) < clamp(0.7 + K.edge(K.passRush(d.p)) * 0.008 - Math.max(0, dd - 2) * 0.15, 0.3, 0.92)) { sack(S, d); return true; } }
    else {
      const el = Math.max(K.elusive(c.p), K.power(c.p)), tk = K.tackling(d.p);
      if (rnd(S) < clamp(0.87 + dDef(S, "lunge") + (tk - el) * 0.005 - Math.max(0, dd - 2.2) * 0.12 - (S.broke ? 0.03 : 0), 0.4, 0.97)) { S.diveTackle = true; d.x += (c.x - d.x) * 0.7; d.y += (c.y - d.y) * 0.7; tackle(S, d); return true; }
    }
  }
  // the dive comes up empty: he lays out toward him and is on the turf for a moment
  const n = dd || 1, reach = Math.min(dd, 2.5); d.x += ((lead.x - d.x) / n) * reach; d.y += ((lead.y - d.y) / n) * reach; d.vx = d.vy = 0; d.down = 0.45; d.missed = true;
  S.flash.push({ key: d.key, text: "MISSED", until: S.t + 0.6 });
  return true;
}
function outOfBounds(S) { const c = S.ents[S.ball.holder]; S.oob = true; S.log.push("out of bounds"); book(S, Math.round(c.x - S.los), "fall"); }
function score(S) { book(S, 100 - S.los, "fall", 1.5); }
// Who brought him down, for the box score: the man who made the tackle; a runner who dove, slid or was
// pushed out with nobody wrapped up on him, the nearest defender if one was right there; nobody, if he
// went down untouched (the engine used to roll its own tackler, so the credit could go to anyone).
function tackledBy(S, c) {
  if (S.tackler?.side === "def") return S.tackler.p?.id ?? null;
  if (!c) return null;
  let best = null, bd = 2.2;
  for (const e of Object.values(S.ents)) if (e.side === "def" && e.p) { const dd = hyp(e.x - c.x, e.y - c.y); if (dd < bd) { bd = dd; best = e; } }
  return best?.p?.id ?? null;
}
function book(S, yards, how, hold = 1.0) {
  // (a catch or run into the end zone is a completion or run of `room` yards: the engine caps it there and calls it the touchdown)
  const isPass = S.call.startsWith("pass") && !S.scrambled, td = S.los + yards >= 100;
  // the field decides whether it's a touchdown: into the end zone, the engine must call it one; down short
  // of the goal line, never (a 47-yard score is not "close enough" to a 42-yard catch-and-run)
  const types = td ? ["td"] : isPass ? ["pass"] : ["run"];
  if (!td) yards = Math.min(yards, 99 - S.los);
  const tol = td ? 0 : Math.max(1, Math.round(Math.abs(yards) * 0.1));
  const r = resolvePlay(S.g, S.scrambled ? "scramble" : S.call, { types, yards, force: true }, { ...(isPass ? { target: S.pick?.target, open: !!S.pick?.open, ...(S.catchX != null ? { yac: Math.round(S.los + yards - S.catchX) } : {}) } : { carrier: (S.scrambled ? S.ents.QB : S.ents.RB)?.p?.id }), oob: !!S.oob, inBounds: !S.oob, yards: td ? 100 - S.los : yards, tackleBy: td ? null : tackledBy(S, S.ents[S.ball.holder]), astBy: !td && S.assist?.side === "def" ? S.assist.p?.id ?? null : null }, isPass && S.catchAt != null ? 40 : td ? 30 : 12); // (yards: the engine books the spot the field shows, so the ball is spotted where he went down) // (out of bounds or down in the field of play: as it happened here, so the clock does what it should) // (a ball that was caught gets the rolls it needs to be booked a catch)
  S.ev = r.ev; S.exact = r.exact; S.mismatch = r.ev && !types.includes(r.ev.type) && r.ev.type !== "penalty";
  // the field follows the engine's number when it differs (a yard or two): the spot moves with it
  if (r.ev && (r.ev.type === "pass" || r.ev.type === "run" || r.ev.type === "td") && r.ev.yards !== yards && Math.abs(r.ev.yards - yards) <= 3) S.slideTo = S.los + r.ev.yards;
  endAt(S, r.ev, how, hold);
}
function endAt(S, ev, how, hold = 1.0) { S.result = ev; S.text = ev?.text || ""; S.phase = how; S.endAt = S.t + hold; const c = S.ball.holder && S.ents[S.ball.holder]; if (c) { c.vx *= 0.25; c.vy *= 0.25; } }

// (tests: book a play as if it ended here on the field)
export const __bookForTest = (S, yards, how = "tackle") => book(S, yards, how);
