// Career Mode's combine: what you do in the drills becomes the numbers the league already uses (the forty,
// the bench, the vertical, the broad jump, the three-cone and the shuttle, league.js genCombine's shape),
// those set his speed, strength, agility and spring (combToPhys), and the whole workout, with the
// position drill, grades the prospect: his starting rating and where he goes in the draft.
import { CA } from "./league.js";
import { BUILD_FX } from "./careerLook.js";

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const r2 = (v) => Math.round(v * 100) / 100;
// What the real NFL Combine looks like at each Career Mode position: the average of the players who tested
// there in recent years and how far a typical one sits from it (the spread, one standard deviation), for the
// forty, the bench (225 lb reps), the vertical (inches) and the three-cone. DL is Career Mode's defensive
// end: the edge rushers' numbers, not the tackles'. The broad jump and shuttle come along from the league's
// table (CA).
export const REAL = {
  QB: { f: 4.84, fs: 0.15, b: 20, bs: 4, v: 31.5, vs: 3, t: 7.12, ts: 0.2 },
  RB: { f: 4.54, fs: 0.1, b: 19, bs: 4, v: 34.5, vs: 3, t: 7.08, ts: 0.2 },
  WR: { f: 4.49, fs: 0.09, b: 14, bs: 3.5, v: 35.5, vs: 3, t: 6.96, ts: 0.18 },
  TE: { f: 4.71, fs: 0.12, b: 19.5, bs: 4, v: 33, vs: 3, t: 7.14, ts: 0.2 },
  LB: { f: 4.67, fs: 0.12, b: 21, bs: 4.5, v: 34, vs: 3, t: 7.1, ts: 0.2 },
  DL: { f: 4.78, fs: 0.13, b: 24, bs: 4.5, v: 33, vs: 3, t: 7.22, ts: 0.2 },
};
// How much each drill moves a scout at each position: a receiver or a back is his forty first; a quarterback
// is barely timed; an edge rusher is his get-off and bend (the forty and the three-cone) and his strength.
const DRILL_W = {
  QB: { f: 0.25, b: 0.05, v: 0.3, t: 0.4 },
  RB: { f: 0.5, b: 0.15, v: 0.15, t: 0.2 },
  WR: { f: 0.6, b: 0.05, v: 0.2, t: 0.15 },
  TE: { f: 0.4, b: 0.2, v: 0.2, t: 0.2 },
  LB: { f: 0.45, b: 0.2, v: 0.1, t: 0.25 },
  DL: { f: 0.4, b: 0.25, v: 0.1, t: 0.25 },
};
const base = (pos) => { const c = CA[pos] || CA.WR, r = REAL[pos]; return r ? { ...c, f: r.f, b: r.b, v: r.v, t: r.t } : c; };
// the share of a normal class below z (the normal curve)
const phi = (z) => { const x = Math.abs(z) / Math.SQRT2, k = 1 / (1 + 0.3275911 * x), e = 1 - (((((1.061405429 * k - 1.453152027) * k) + 1.421413741) * k - 0.284496736) * k + 0.254829592) * k * Math.exp(-x * x); return z >= 0 ? (1 + e) / 2 : (1 - e) / 2; };
const fx = (build) => BUILD_FX[build] || BUILD_FX.standard;

// The forty from how fast you tap (taps a second): 3 a second is a slow day, 10 a burner. Steady state:
// the field shows him running at 40 / this many yards a second.
export const fortyFor = (pos, build, rate) => r2(base(pos).f + 0.32 - clamp((rate - 3) / 7, 0, 1) * 0.62 + fx(build).forty);
// The bench: the reps you made, give or take the build (the drill itself is tuned by position, benchSpec)
export const benchSpec = (pos, build) => { const B = Math.max(8, base(pos).b + fx(build).bench); return { B, w0: 0.34, shrink: 1 / (B * 1.55), speed0: 1.0, speedUp: 0.03 }; };
// The vertical from the power you jumped with (0 to 1)
// (power cubed: a release short of the top costs a lot: 80% of the way is about average, the very top six inches over)
export const vertFor = (pos, build, power) => Math.round((base(pos).v - 6 + Math.pow(clamp(power, 0, 1), 3) * 12 + fx(build).vert) * 2) / 2;
// The three-cone and shuttle from your reaction (ms, averaged, misses counted as slow)
export const coneFor = (pos, build, ms) => r2(base(pos).t + 0.35 - clamp((720 - ms) / 450, 0, 1) * 0.7 + fx(build).cone);
export const shuttleFor = (pos, cone) => r2(base(pos).s + (cone - base(pos).t) * 0.55);
export const broadFor = (pos, vert) => Math.round(base(pos).br + (vert - base(pos).v) * 1.6);

// the full combine line, league.js shape
export function combineLine(pos, build, { rate, reps, power, ms }) {
  const fortyYd = fortyFor(pos, build, rate), vert = vertFor(pos, build, power), threeCone = coneFor(pos, build, ms);
  return { fortyYd, bench: Math.max(0, Math.round(reps)), vert, broad: broadFor(pos, vert), threeCone, shuttle: shuttleFor(pos, threeCone) };
}

// How athletic, against a real combine class at his position: each drill as how many spreads from the
// average (better is plus), weighted for the position, as the share of the class he beat (0 to 1, a half is
// average). A slow forty at a speed position is a red flag scouts don't talk themselves out of: past one and
// a half spreads slow (a 4.63 receiver, a 4.69 back) the forty alone caps him.
export function athleticScore(pos, c) {
  const r = REAL[pos] || REAL.WR, w = DRILL_W[pos] || DRILL_W.WR, cl = (z) => clamp(z, -3, 3);
  const z = { f: cl((r.f - c.fortyYd) / r.fs), b: cl((c.bench - r.b) / r.bs), v: cl((c.vert - r.v) / r.vs), t: cl((r.t - c.threeCone) / r.ts) };
  const sum = w.f * z.f + w.b * z.b + w.v * z.v + w.t * z.t, norm = Math.sqrt(w.f ** 2 + w.b ** 2 + w.v ** 2 + w.t ** 2);
  let a = phi(sum / norm);
  if (pos !== "QB" && z.f < -1.5) a = Math.min(a, phi(z.f + 1));
  return clamp(a, 0, 1);
}
// The prospect's grade (0 to 1, his place in the class): the workout and the position drill (skill, 0 to 1),
// the drill counting for more at quarterback. A great position drill can't hide a bad workout: he grades at
// most a quarter of the class above his athletic score.
const ATH_W = { QB: 0.35, RB: 0.6, WR: 0.6, TE: 0.5, LB: 0.55, DL: 0.6 };
export function prospectGrade(pos, c, skill) {
  const a = athleticScore(pos, c), w = ATH_W[pos] ?? 0.55;
  return clamp(Math.min(a * w + clamp(skill, 0, 1) * (1 - w), a + 0.25), 0, 1);
}
// His rating coming out, as the real draft goes: a first- or second-round pick starts at 70 to 80 (the top of
// the class near 80, the second round near 70), a mid-rounder in the mid 60s, the bottom of the class in the
// 50s. The grade is the college pedigree and stats and the combine together (draftGrade), so all three count.
export const startOvr = (grade) => { const g = clamp(grade, 0, 1); return Math.round(g < 0.6 ? 52 + (g / 0.6) * 18 : 70 + ((g - 0.6) / 0.4) * 10); };
// The combine sets his body (league.js combToPhys: the forty his speed, the shuttle his acceleration, the
// three-cone his agility, the bench his strength, the vertical his spring), and the position drill moves the
// two skills it tests: up to 7 points either way from an average drill.
export const DRILL_SKILLS = { QB: ["accuracy", "touch"], RB: ["elusiveness", "burst"], WR: ["catching", "catchTraffic"], TE: ["receiving", "seaming"], LB: ["instincts", "runFit"], DL: ["getOff", "passRush"] };
export const drillBoost = (pos, skill) => { const d = Math.round((clamp(skill ?? 0.5, 0, 1) - 0.5) * 14); return d ? Object.fromEntries((DRILL_SKILLS[pos] || []).map((k) => [k, d])) : {}; };
export const withDrillBoost = (p, pos, skill) => { const b = drillBoost(pos, skill); if (!p?.posAttrs || !Object.keys(b).length) return p; const pa = { ...p.posAttrs }; for (const [k, d] of Object.entries(b)) if (typeof pa[k] === "number") pa[k] = clamp(pa[k] + d, 30, 99); return { ...p, posAttrs: pa }; };
// Where the grade puts him on the board: a combine class is about 330 players for 257 picks, so about a
// quarter of it isn't drafted. The league's draft is seven rounds of 32, so: a class of 300 for 224 picks.
// The top of the class goes first overall.
const CLASS = 300, PICKS = 224;
const boardSpot = (g) => 1 + Math.pow(1 - clamp(g, 0, 1), 1.7) * (CLASS - 1); // (a good grade climbs the board fast: the top rounds are within reach)
const roundOf = (spot) => Math.ceil(spot / 32);
// his place on the board (1 is the top of the class)
export const boardRank = (g) => Math.round(boardSpot(g));
export const gradeLabel = (g) => { const s = boardSpot(g); return s <= 32 ? "First-round talent" : s <= 96 ? "Day-two pick" : s <= 160 ? "Mid-round prospect" : s <= PICKS ? "Late-round flyer" : "Fighting for a spot"; };
// the scouts' word on him before the draft: the rounds they see him in
export function projection(grade) {
  const s = boardSpot(grade), lo = roundOf(Math.max(1, s - 10)), hi = roundOf(s + 10);
  if (s - 10 > PICKS) return "Projected: undrafted";
  if (hi > 7) return lo >= 7 ? "Projected: Round 7 or undrafted" : `Projected: Round ${lo} to undrafted`;
  return lo === hi ? `Projected: Round ${lo}` : `Projected: Rounds ${lo}-${hi}`;
}
// Draft day: where he actually goes (the board has its own ideas: ten picks either way), and to whom. Off the
// end of the board he goes undrafted (rd 0) and signs with a club that calls. team: 0-31.
export function draftFromGrade(grade, R = Math.random) {
  const team = Math.floor(R() * 32), spot = Math.round(boardSpot(grade) + (R() - 0.5) * 20);
  if (spot > PICKS) return { rd: 0, num: 0, overall: 0, team, undrafted: true };
  const overall = clamp(spot, 1, PICKS), rd = roundOf(overall);
  return { rd, num: overall - (rd - 1) * 32, overall, team };
}
// the drill at each position
export const POS_DRILL = {
  QB: { name: "TARGET THROWS", how: "Throw when the target crosses the crosshair." },
  RB: { name: "CUT DRILL", how: "Cut when the cone reaches the line." },
  WR: { name: "THE GAUNTLET", how: "Catch it: tap as the ball reaches your hands." },
  TE: { name: "SEAM CATCHES", how: "Catch it: tap as the ball reaches your hands." },
  LB: { name: "READ AND REACT", how: "Hit the bag as it crosses the line." },
  DL: { name: "GET-OFF", how: "Fire off the ball as it crosses the line." },
};
// the combine line from the drills as run: { forty: seconds, bench: reps, vert: inches, cone: { cone } }
export function lineFromDrills(pos, r) {
  const threeCone = r.cone?.cone ?? base(pos).t, vert = r.vert ?? base(pos).v;
  return { fortyYd: r.forty ?? base(pos).f, bench: r.bench ?? base(pos).b, vert, broad: broadFor(pos, vert), threeCone, shuttle: shuttleFor(pos, threeCone) };
}
// the position's class average, to read a number against
export const classAvg = (pos) => { const a = base(pos); return { fortyYd: a.f, bench: a.b, vert: a.v, broad: a.br, threeCone: a.t, shuttle: a.s }; };
