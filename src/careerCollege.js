// Career Mode: the college years. You pick the school; the rest is the dice: how good he really is (his
// talent, 0 to 1, which grows every year), whether he starts as a freshman or waits his turn (harder at a
// national power), his team's record, his stats season by season, the honors (all-conference, All-America,
// the position award, the Heisman), and when he declares for the draft (after three years at the earliest,
// four seasons at the most, five with a redshirt year). What he did there and where he did it becomes his
// draft pedigree; the combine then moves it up or down (careerCombine.js).
import { levelOf } from "./data/colleges.js";

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
function gauss(R) { let u = 0, v = 0; while (!u) u = R(); while (!v) v = R(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }

// How good a season was at each position: about 0.9 a solid starter, 1.4 a great year (all-conference),
// 1.8 an All-American, 2.3 and up a Heisman year (Burrow 2019 about 3.0, Derrick Henry 2015 2.3, DeVonta
// Smith 2020 2.4, Mac Jones 2020 1.9, a finalist)
export function seasonScore(key, s = {}) {
  const v = (k) => s[k] || 0;
  switch (key) {
    case "QB": return v("passYds") / 4500 + v("passTD") / 40 + v("rushYds") / 1500 + v("rushTD") / 20 - v("passInt") / 25;
    case "RB": return v("rushYds") / 2000 + v("rushTD") / 25 + v("recYds") / 1500;
    case "WR": return v("recYds") / 1600 + v("recTD") / 18;
    case "TE": return v("recYds") / 900 + v("recTD") / 12;
    case "LB": return v("tkl") / 160 + v("tfl") / 30 + v("sacks") / 16 + v("ints") / 6;
    default: return v("sacks") / 16 + v("tfl") / 30 + v("tkl") / 120; // (DE)
  }
}
// the award for the best player at each position, and the Heisman's pull for each (a quarterback wins it
// most years; a great receiver now and then; a defender almost never)
export const POS_AWARD = { QB: "Davey O'Brien Award", RB: "Doak Walker Award", WR: "Biletnikoff Award", TE: "John Mackey Award", LB: "Butkus Award", DE: "Ted Hendricks Award" };
const HEIS_PULL = { QB: 1, RB: 0.98, WR: 1.01, TE: 1.0, LB: 0.9, DE: 0.9 };
// the bar a season has to clear to win it (the rest of the country's best that year, give or take)
export const HEIS_FIELD = 2.12;
// what each Heisman he already has adds to that bar: voters want someone new, so a repeat is rare (one two-time
// winner in the trophy's history, Archie Griffin; nobody has won three)
export const HEIS_REPEAT = 0.8;
export const HONOR_LABEL = { heisman: "Heisman Trophy", heisFinal: "Heisman finalist", aa: "All-American", allconf: "All-Conference", pos: "Position award", payton: "Walter Payton Award", buchanan: "Buck Buchanan Award", natty: "National champion", confChamp: "Conference champion" };

// one season's line: per-game rates from his talent (t), his share of the snaps and the level of play
function seasonLine(key, t, share, gp, level, mobile, R) {
  const n = (x, sd = 0.12) => Math.max(0, x * (1 + gauss(R) * sd));
  const cf = 1.07 - 0.14 * level, g = gp * share, L = {}; // (small-school defenses give up more; the SEC gives up less)
  if (key === "QB") {
    const att = n(26 + t * 10) * g, pct = clamp(0.55 + t * 0.15 + gauss(R) * 0.025, 0.45, 0.76), ypa = n(6.2 + t * 3.4, 0.08) * cf;
    Object.assign(L, { comp: Math.round(att * pct), att: Math.round(att), passYds: Math.round(att * ypa), passTD: Math.round(n(0.6 + t * 2.4) * g * cf), passInt: Math.round(n(1.15 - t * 0.75, 0.25) * g), rushYds: Math.round(n((t * 30 + 4) * mobile, 0.3) * g * cf), rushTD: Math.round(n((0.05 + t * 0.3) * mobile, 0.4) * g) });
  } else if (key === "RB") {
    const car = n(12 + t * 10) * g, ypc = n(4.3 + t * 2.6, 0.08) * cf, rec = n(1 + t * 2, 0.25) * g;
    Object.assign(L, { rushAtt: Math.round(car), rushYds: Math.round(car * ypc), rushTD: Math.round(n(0.45 + t * 1.4, 0.2) * g * cf), rec: Math.round(rec), recYds: Math.round(rec * n(8, 0.2)) });
  } else if (key === "WR" || key === "TE") {
    const te = key === "TE", rec = n(te ? 2 + t * 3.2 : 3 + t * 4.6) * g, ypr = n(te ? 10 + t * 3.5 : 11.5 + t * 5.5, 0.08) * cf;
    Object.assign(L, { rec: Math.round(rec), recYds: Math.round(rec * ypr), recTD: Math.round(n(te ? 0.15 + t * 0.55 : 0.25 + t * 0.95, 0.22) * g * cf) });
  } else if (key === "LB") {
    Object.assign(L, { tkl: Math.round(n(4 + t * 5) * g), tfl: Math.round(n(0.25 + t * 0.75, 0.2) * g * cf), sacks: Math.round(n(0.05 + t * 0.35, 0.3) * g * cf * 2) / 2, ints: Math.round(n(t * 0.16, 0.6) * g) });
  } else {
    Object.assign(L, { tkl: Math.round(n(2.5 + t * 2.8) * g), tfl: Math.round(n(0.3 + t * 1.1, 0.18) * g * cf), sacks: Math.round(n(0.12 + t * 0.85, 0.22) * g * cf * 2) / 2, ff: Math.round(n(t * 0.2, 0.6) * g) });
  }
  return { gp, ...L };
}

// The whole college career. key: QB RB WR TE LB DE; school: from data/colleges.js; draftYr: his draft;
// build: "lean"/"balanced"/"power" (a lean quarterback runs more). Talent can be passed in (tests).
export function simCollege({ key, school, draftYr = 2026, build = "balanced", talent = null, R = Math.random }) {
  const level = levelOf(school), fbs = school.div === "FBS", mobile = key === "QB" ? (build === "lean" ? 1.5 : build === "power" ? 0.6 : 1) : 1;
  let t = talent ?? clamp(0.56 + gauss(R) * 0.14, 0.15, 0.93); // (how good he really is: you get what you get, and he's usually a good one)
  const t0 = t, raw = [];
  let year = 0, played = 0, redshirt = false, declared = false;
  while (!declared) {
    year++;
    // where he stands on the depth chart: harder to start early at a power (more stars ahead of him)
    const need = 0.32 + 0.34 * level - (year - 1) * 0.09;
    const role = t >= need ? "starter" : t >= need - 0.14 ? "rotation" : "backup";
    if (year === 1 && role === "backup" && R() < 0.65) { redshirt = true; raw.push({ year, redshirt: true, t }); t = clamp(t + 0.07 + gauss(R) * 0.025, 0, 0.99); continue; }
    played++;
    // his team: the program's strength, the year's luck, and him (a quarterback moves the needle most)
    const lift = role === "starter" ? (t - 0.5) * (key === "QB" ? 0.4 : 0.15) : 0, ts = level + gauss(R) * 0.14 + lift;
    let w = Math.round(clamp(12 / (1 + Math.exp(-(ts - 0.55) * 6)) + gauss(R) * 1.1, 1, 12)), l = 12 - w, post = 0, natty = false, confChamp = false;
    if (w >= 10 && R() < (level >= 0.85 ? 0.55 : 0.3)) { confChamp = true; w++; post++; }
    if (fbs && w >= 11 && R() < 0.75) { let r = 0; const pw = clamp(0.45 + (ts - 0.95) * 1.5, 0.2, 0.8); while (r < 4 && R() < pw) { r++; w++; } if (r < 4) l++; else natty = true; post += r + (r < 4 ? 1 : 0); }
    else if (w >= 6) { if (R() < 0.55) w++; else l++; post++; }
    const share = role === "starter" ? 1 : role === "rotation" ? 0.5 : 0.16;
    const gp = Math.min(12 + post, Math.max(4, Math.round((12 + post) * (role === "backup" ? 0.75 : 1))));
    const line = seasonLine(key, t, share, gp, level, mobile, R);
    raw.push({ year, role, w, l, line, t, natty, confChamp });
    t = clamp(t + 0.045 + gauss(R) * 0.03, 0, 0.99);
    // after the season: the draft (three years out of high school at the earliest; the NFL takes a junior who'd
    // go early), or another year (four seasons is all he gets)
    const grade = pedigree(key, raw, level).grade;
    if ((year >= 3 && grade >= 0.62 && R() < 0.8) || played >= 4) declared = true;
  }
  // the honors, season by season (the Heisman against the rest of the country's best that year)
  let pi = 0, won = 0; // (won: Heismans so far; voters want someone new, so a repeat needs a better year)
  const seasons = raw.map((s, i) => {
    const yr = draftYr - raw.length + i, cls = s.redshirt ? "RS" : (redshirt ? "RS " : "") + ["FR", "SO", "JR", "SR"][Math.min(3, pi++)];
    if (s.redshirt) return { yr, cls: "RS", redshirt: true, honors: [] };
    const sc = seasonScore(key, s.line), honors = [];
    if (s.natty) honors.push("natty"); else if (s.confChamp) honors.push("confChamp");
    if (fbs) {
      const hs = sc * (HEIS_PULL[key] ?? 0.5) + (s.w >= 12 ? 0.2 : s.w >= 11 ? 0.12 : s.w <= 8 ? -0.25 : 0) + (level - 0.8) * 0.3, field = HEIS_FIELD + won * HEIS_REPEAT + gauss(R) * 0.12;
      if (s.role === "starter" && hs > field) { honors.push("heisman"); won++; } else if (s.role === "starter" && hs > field - 0.2) honors.push("heisFinal");
      if (sc >= 1.85 && s.role === "starter") honors.push("pos");
      if (sc >= 1.75) honors.push("aa"); else if (sc >= 1.3) honors.push("allconf");
    } else {
      if (sc >= 2.0 && s.role === "starter") honors.push(["LB", "DE"].includes(key) ? "buchanan" : "payton");
      if (sc >= 1.75) honors.push("aa"); else if (sc >= 1.3) honors.push("allconf");
    }
    return { yr, cls, role: s.role, w: s.w, l: s.l, line: s.line, honors, score: Math.round(sc * 100) / 100 };
  });
  const p = pedigree(key, raw, level, seasons);
  return {
    school: school.name, ab: school.ab, espn: school.espn || null, conf: school.conf, div: school.div, colors: { clr: school.clr, ac: school.ac, jersey: school.jersey, num: school.num },
    seasons, years: raw.length, redshirt, age: 18 + raw.length, talent: Math.round(t * 100) / 100, talent0: Math.round(t0 * 100) / 100,
    heisman: seasons.filter((s) => s.honors.includes("heisman")).length, grade: p.grade, early: raw.length - (redshirt ? 1 : 0) < 4,
  };
}

// The draft pedigree (0 to 1, his place in the class before the combine): what the tape shows (his talent),
// what he produced in his best two seasons, how strong the competition was, and the hardware.
export function pedigree(key, raw, level, seasons = null) {
  const played = raw.filter((s) => !s.redshirt), last = raw[raw.length - 1]?.t ?? 0.4;
  const best = played.map((s) => seasonScore(key, s.line)).sort((a, b) => b - a).slice(0, 2), prod = best.length ? best.reduce((a, b) => a + b, 0) / best.length : 0;
  const lv = 0.7 + 0.3 * level, honors = (seasons || []).flatMap((s) => s.honors || []);
  const bonus = (honors.includes("heisman") ? 0.1 : 0) + (honors.includes("aa") ? 0.05 : 0) + (honors.includes("pos") ? 0.03 : 0);
  return { grade: clamp((0.55 * last + 0.45 * clamp((prod - 0.5) / 1.5, 0, 1)) * lv + bonus, 0, 1) };
}
// His draft grade: the college pedigree and the combine together (the combine moves him, it doesn't make him)
export const COLLEGE_W = 0.6;
export const draftGrade = (college, combineGrade) => (college ? clamp(COLLEGE_W * college.grade + (1 - COLLEGE_W) * combineGrade, 0, 1) : combineGrade);
// the totals of the college line
export function collegeTotals(seasons = []) { const t = {}; for (const s of seasons) for (const [k, v] of Object.entries(s.line || {})) t[k] = (t[k] || 0) + v; return t; }
