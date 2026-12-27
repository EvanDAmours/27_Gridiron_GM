// Career Mode's combine: what you do in the drills becomes the numbers the league already uses (the forty,
// the bench, the vertical, the broad jump, the three-cone and the shuttle, league.js genCombine's shape),
// those set his speed, strength, agility and spring (combToPhys), and the whole workout, with the
// position drill, grades the prospect: his starting rating and where he goes in the draft.
import { CA } from "./league.js";
import { BUILD_FX } from "./careerLook.js";

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const r2 = (v) => Math.round(v * 100) / 100;
const base = (pos) => CA[pos] || CA.WR;
const fx = (build) => BUILD_FX[build] || BUILD_FX.standard;

// The forty from how fast you tap (taps a second): 3 a second is a slow day, 10 a burner. Steady state:
// the field shows him running at 40 / this many yards a second.
export const fortyFor = (pos, build, rate) => r2(base(pos).f + 0.32 - clamp((rate - 3) / 7, 0, 1) * 0.62 + fx(build).forty);
// The bench: the reps you made, give or take the build (the drill itself is tuned by position, benchSpec)
export const benchSpec = (pos, build) => { const B = Math.max(8, base(pos).b + fx(build).bench); return { B, w0: 0.34, shrink: 1 / (B * 1.55), speed0: 1.0, speedUp: 0.03 }; };
// The vertical from the power you jumped with (0 to 1)
export const vertFor = (pos, build, power) => Math.round((base(pos).v - 6 + clamp(power, 0, 1) * 11 + fx(build).vert) * 2) / 2;
// The three-cone and shuttle from your reaction (ms, averaged, misses counted as slow)
export const coneFor = (pos, build, ms) => r2(base(pos).t + 0.35 - clamp((720 - ms) / 450, 0, 1) * 0.7 + fx(build).cone);
export const shuttleFor = (pos, cone) => r2(base(pos).s + (cone - base(pos).t) * 0.55);
export const broadFor = (pos, vert) => Math.round(base(pos).br + (vert - base(pos).v) * 1.6);

// the full combine line, league.js shape
export function combineLine(pos, build, { rate, reps, power, ms }) {
  const fortyYd = fortyFor(pos, build, rate), vert = vertFor(pos, build, power), threeCone = coneFor(pos, build, ms);
  return { fortyYd, bench: Math.max(0, Math.round(reps)), vert, broad: broadFor(pos, vert), threeCone, shuttle: shuttleFor(pos, threeCone) };
}

// How athletic, against the rest of the class at his position (0 to 1, a half is average), and how much
// the drills count against the position work at each spot (a quarterback is his arm more than his forty)
const ATH_W = { QB: 0.35, RB: 0.6, WR: 0.6, TE: 0.5, LB: 0.55, DL: 0.6 };
export function athleticScore(pos, c) {
  const a = base(pos), n = (v) => clamp(v, -1, 1);
  const parts = [n((a.f - c.fortyYd) / 0.25), n((c.bench - a.b) / 7), n((c.vert - a.v) / 5), n((a.t - c.threeCone) / 0.3)];
  return clamp(0.5 + parts.reduce((s, v) => s + v, 0) / parts.length / 2, 0, 1);
}
// skill: the position drill, 0 to 1
export function prospectGrade(pos, c, skill) {
  const w = ATH_W[pos] ?? 0.55;
  return clamp(athleticScore(pos, c) * w + clamp(skill, 0, 1) * (1 - w), 0, 1);
}
// his rating coming out: 54 for the bottom of the class, 68 for the top
export const startOvr = (grade) => Math.round(54 + clamp(grade, 0, 1) * 14);
export const gradeLabel = (g) => (g >= 0.85 ? "First-round talent" : g >= 0.7 ? "Day-two pick" : g >= 0.5 ? "Mid-round prospect" : g >= 0.3 ? "Late-round flyer" : "Fighting for a spot");
// the scouts' word on him before the draft: the rounds they see him in
export function projection(grade) {
  const o = 1 + Math.pow(1 - clamp(grade, 0, 1), 1.6) * 240, rd = Math.ceil(o / 32);
  return grade < 0.12 ? "Projected: undrafted" : rd <= 1 ? "Projected: Round 1" : `Projected: Rounds ${Math.max(1, rd - 1)}-${Math.min(7, rd + 1)}`;
}
// Draft day: where he actually goes (the board has its own ideas: a dozen picks either way), and to whom.
// Below the seventh round he goes undrafted (rd 0) and signs with a club that calls. team: 0-31.
export function draftFromGrade(grade, R = Math.random) {
  const g = clamp(grade, 0, 1), team = Math.floor(R() * 32);
  if (g < 0.12 && R() < 0.5) return { rd: 0, num: 0, overall: 0, team, undrafted: true };
  const overall = clamp(Math.round(1 + Math.pow(1 - g, 1.6) * 240 + (R() - 0.5) * 24), 1, 256), rd = Math.ceil(overall / 32);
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
