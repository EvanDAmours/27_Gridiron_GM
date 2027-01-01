// Career Mode: one player, a whole career. You're drafted somewhere at random, you play only him, and
// what he does on the field (yards, touchdowns, picks, sacks, tackles) earns XP. XP buys levels and
// levels make him better. The league around him runs itself: the staff of whatever club he's on make
// every call. The goal: rings, and a bust in Canton.
//
// This file is the career's own book-keeping, kept free of the rest of the app so it can be tested on
// its own: the positions you can play, the draft that sends you somewhere, XP from a game's stat line,
// levels, the age curve, a season's summary, milestones and the Hall of Fame case.

import { depthOrderFor, STARTERS as DEPTH_STARTERS } from "./depth.js";
import { PRONE_XP, earnedCheck } from "./careerCharacter.js";

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

// The positions you can play, and what each is in the league's own terms (an edge rusher is a DL who
// lines up outside: mpos "EDGE")
export const CAREER_POS = {
  QB: { pos: "QB", label: "Quarterback", side: "off" },
  RB: { pos: "RB", label: "Running Back", side: "off" },
  WR: { pos: "WR", label: "Wide Receiver", side: "off" },
  TE: { pos: "TE", label: "Tight End", side: "off" },
  LB: { pos: "LB", label: "Linebacker", side: "def" },
  DE: { pos: "DL", mpos: "EDGE", label: "Defensive End", side: "def" },
};
export const CAREER_KEYS = Object.keys(CAREER_POS);
// which career position a league player is (for one already in the book)
export const careerKey = (p) => (p?.pos === "DL" ? "DE" : CAREER_POS[p?.pos] ? p.pos : null);

// ---------- the draft ----------
// Where he goes: a round (later rounds more likely: you start near the bottom), a pick in it, and the
// rating that goes with it. A first-rounder starts around 66, a seventh-rounder around 55.
export const ROUND_OVR = [0, 66, 64, 62, 60, 58, 57, 55];
export function draftSpot(rand = Math.random) {
  const w = [0, 6, 10, 14, 17, 18, 18, 17], tot = w.reduce((a, b) => a + b, 0);
  let u = rand() * tot, rd = 7;
  for (let r = 1; r <= 7; r++) { u -= w[r]; if (u <= 0) { rd = r; break; } }
  const num = 1 + Math.floor(rand() * 32), team = Math.floor(rand() * 32);
  const ovr = ROUND_OVR[rd] + Math.round((rand() - 0.5) * 3);
  return { rd, num, overall: (rd - 1) * 32 + num, team, ovr };
}

// Turn a generated league player into the career player: his name, his spot, a rookie's age and a
// rating to start from. The league's own yearly development leaves him alone (career: true); he grows
// through XP instead.
// combine: his combine line; phys: the ratings it makes (combToPhys); look and kit: his design and the
// club's colours (careerLook.js); ht and wt: by his build.
export function careerize(p, { name, key, ovr, yr, spot, num, combine = null, phys = null, look = null, kit = null, ht = null, wt = null, age = 21, college = null }) {
  const cp = CAREER_POS[key] || CAREER_POS.QB, und = !spot || spot.undrafted;
  return {
    ...p, name: name || p.name, pos: cp.pos, ...(cp.mpos ? { mpos: cp.mpos } : {}),
    age, ovr, trueOvr: ovr, pot: 99, truePot: 99, scoutedOvr: ovr, scoutedPot: 99, scoutLvl: 3,
    career: true, contract: und ? 3 : 4, cy: yr + (und ? 3 : 4), salary: und ? 0.8 : rookieSalary(spot.overall),
    draftYr: yr, draftPk: und ? 0 : spot.overall, draftRd: und ? 0 : spot.rd, pk: und ? undefined : { yr, rd: spot.rd, num: spot.num, overall: spot.overall },
    num: num ?? p.num, injured: false, injWk: 0, holdout: false, want: "ring",
    ...(phys || {}), ...(combine ? { combine } : {}), ...(ht ? { ht_: ht } : {}), ...(wt ? { wt } : {}),
    ...(look ? { face: { ...(p.face || {}), career: look, kit, pid: undefined, espn: undefined } } : {}),
    ...(college ? { bio: { ...(p.bio || {}), college } } : {}),
  };
}
// a rookie deal by where he went: about $10M a year at the top of the draft, down to under a million
export const rookieSalary = (overall) => Math.round(clamp(10.5 - Math.log2(Math.max(1, overall)) * 1.25, 0.8, 10.5) * 100) / 100;

// ---------- XP ----------
// XP for one game, from his stat line (the league's own keys) and how it went. Every position has its
// own currency: yards and touchdowns for the skill players, tackles, pressure and takeaways for the
// defense. Bad plays cost a little. Playing, starting and winning count too, a playoff game half again,
// and the Super Bowl twice over.
const RATE = {
  QB: { passYds: 0.1, passTD: 20, passInt: -10, comp: 0.5, rushYds: 0.15, rushTD: 20, fum: -8, sk: -1 },
  RB: { rushYds: 0.15, rushTD: 20, rushAtt: 0.3, rec: 3, recYds: 0.15, recTD: 20, fum: -10 },
  WR: { rec: 4, recYds: 0.2, recTD: 20, rushYds: 0.15, rushTD: 20, fum: -10 },
  TE: { rec: 5, recYds: 0.2, recTD: 22, fum: -10 },
  LB: { tkl: 5, ast: 2, tfl: 8, sacks: 20, ints: 25, ff: 15, pd: 6, qbH: 4 },
  DL: { tkl: 5, ast: 2, tfl: 10, sacks: 25, qbH: 6, ff: 15, pd: 6, ints: 25 },
};
// (played, started and won may be counts, for several games at once)
export function gameXP(pos, line = {}, { started = false, won = false, playoff = false, superBowl = false, played = true } = {}) {
  const r = RATE[pos] || {};
  let xp = 0;
  for (const [k, v] of Object.entries(r)) xp += (line[k] || 0) * v;
  xp = Math.max(xp, -15); // (a rough day costs a little, never a season)
  xp += 10 * Number(played) + 15 * Number(started) + 15 * Number(won);
  const mult = superBowl ? 2 : playoff ? 1.5 : 1;
  return Math.round(Math.max(0, xp * mult));
}
// A week of practice: a little XP for everyone, more for a backup grinding for his chance
export const practiceXP = (starter) => (starter ? 10 : 18);
// season-end bonuses: honors and titles
export const BONUS_XP = { mvp: 400, opoy: 250, dpoy: 250, oroy: 150, droy: 150, ap1: 200, ap2: 120, pb: 80, ring: 300, sbmvp: 200 };

// ---------- levels ----------
// Each level costs more than the last (100 XP for level 2, then 20 more each time, topping out at 450)
// and is worth a point of OVR, up to 99. A solid starter (about 1,400 XP a season) gains seven or eight
// levels as a rookie and three or four a year once they cost the most: a 60 out of the draft is in the
// high 80s by his sixth or seventh season, if he plays like a starter.
export const xpToNext = (level) => Math.min(450, 100 + 20 * (level - 1));
export function addXP(c, xp, vet = false) {
  let { level = 1, xp: have = 0 } = c;
  have += xp;
  let ups = 0;
  while (!vet && have >= xpToNext(level)) { have -= xpToNext(level); level++; ups++; }
  return { ...c, level, xp: have, total: (c.total || 0) + xp, ups };
}
// What a level-up does to his rating: a point a level, never past 99
export const ovrAfter = (ovr, ups, cap = 99) => (ovr >= cap ? ovr : clamp(ovr + ups, 30, cap)); // (injury prone: a lower cap, PRONE_CAP)

// The years: from 30 he stops leveling (no OVR from XP, no new skill points) and the body takes
// something back every offseason, a little at first and more from 32, until he retires. Returns the
// OVR change for the birthday.
export const VET_AGE = 30;
export const isVet = (age) => (age || 0) >= VET_AGE;
export function agePenalty(age, rand = Math.random) {
  if (age < 30) return 0;
  const base = age < 32 ? 1 : age < 34 ? 3 : age < 36 ? 4 : 6;
  return -(base + (rand() < 0.4 ? 1 : 0));
}
// ---------- injuries that last ----------
// A serious injury (four weeks or more) takes something for good, and more the older he is: a sprain at 24
// heals clean, a torn ACL at 34 takes ten-plus OVR and can end it (he plays out the season, then he's done).
// wks: the weeks out. Returns { ovr: the OVR lost for good (0 or below), ending }.
export function injuryToll(age, wks, rand = Math.random) {
  if (!(wks >= 4)) return { ovr: 0, ending: false };
  const sev = wks >= 10 ? 3 : wks >= 6 ? 2 : 1;
  const ageK = age < 27 ? 0.4 : age < 30 ? 1 : age < 32 ? 1.8 : age < 34 ? 2.8 : 4;
  const ovr = -Math.round(sev * ageK * (0.75 + rand() * 0.5));
  const ending = sev === 3 && age >= 33 && rand() < (age >= 35 ? 0.7 : 0.45);
  return { ovr, ending };
}
// His injury history as clubs read it when his deal is up: the serious injuries (four weeks or more) of the
// last three seasons. Each takes money off (a long one more), and a long one or two shorter ones shorten
// the deal. hist: career.injHist ([{ yr, type, wks }]).
export function injuryDiscount(c, yr) {
  const all = c?.injHist || [], recent = all.filter((h) => (h.wks || 0) >= 4 && (h.yr || 0) >= yr - 2);
  const major = recent.filter((h) => h.wks >= 10).length, mid = recent.length - major;
  const off = Math.min(0.35, major * 0.12 + mid * 0.05 + (all.length >= 5 ? 0.05 : 0));
  return { off, yrsOff: major >= 2 ? 2 : major || mid >= 2 ? 1 : 0, recent, many: all.length >= 5 };
}
// How long the body can go: he's asked about retiring past this, and over the top he has to
export const careerEnd = (key) => ({ QB: 40, RB: 33, WR: 36, TE: 36, LB: 35, DE: 36 }[key] || 36);

// ---------- seasons ----------
// A season's line for the career book, from the league's season stats (ss) and the awards
export function seasonEntry(p, { yr, team, ovr0, level, award = null, playoff = null, ring = false }) {
  const ss = p.ss || {}, line = {};
  for (const [k, v] of Object.entries(ss)) if (typeof v === "number" && v) line[k] = v;
  return { yr, team, ovr0, ovr: p.ovr, level, line, award, playoff, ring };
}
// His honors in a season, from the season's awards entry ({ mvp: { pid }, ..., honors: { ap1: [...] } })
export function honorsFor(pid, aw) {
  if (!aw) return [];
  const out = [];
  for (const k of ["mvp", "opoy", "dpoy", "oroy", "droy", "cpoy", "sbmvp"]) if (aw[k]?.pid === pid) out.push(k);
  const h = aw.honors;
  if (h) {
    if ((h.ap1 || []).some((e) => e.pid === pid)) out.push("ap1");
    else if ((h.ap2 || []).some((e) => e.pid === pid)) out.push("ap2");
    if ([...(h.pb?.AFC || []), ...(h.pb?.NFC || [])].some((e) => e.pid === pid)) out.push("pb");
  }
  return out;
}
export const HONOR_NAME = { mvp: "MVP", opoy: "Offensive Player of the Year", dpoy: "Defensive Player of the Year", oroy: "Offensive Rookie of the Year", droy: "Defensive Rookie of the Year", cpoy: "Comeback Player of the Year", sbmvp: "Super Bowl MVP", ap1: "First-team All-Pro", ap2: "Second-team All-Pro", pb: "Pro Bowl", ring: "Super Bowl champion" };

// Career totals: every season's line added up
export function careerTotals(seasons = []) {
  const t = {};
  for (const s of seasons) for (const [k, v] of Object.entries(s.line || {})) if (k !== "rate") t[k] = (t[k] || 0) + v;
  return t;
}

// ---------- the Hall of Fame ----------
// His case, in points: honors count most (an MVP is worth 30, a ring 12), then career production
// against what a Hall of Famer at his spot puts up, then longevity. 100 is a lock; 70 gets him on the
// ballot with a chance.
const HOF_HONOR = { mvp: 30, opoy: 18, dpoy: 18, sbmvp: 10, ap1: 9, ap2: 5, pb: 3, oroy: 4, droy: 4, cpoy: 3, ring: 12 };
const HOF_LINE = {
  QB: [["passYds", 50000], ["passTD", 350]],
  RB: [["rushYds", 11000], ["rushTD", 90]],
  WR: [["recYds", 12000], ["recTD", 90]],
  TE: [["recYds", 8500], ["recTD", 70]],
  LB: [["tkl", 1300], ["sacks", 40], ["ints", 20]],
  DL: [["sacks", 120], ["tkl", 600]],
};
export function hofScore(c, ringN = null) {
  const seasons = c.seasons || [], tot = careerTotals(seasons), pos = CAREER_POS[c.key]?.pos || "QB";
  let honors = 0;
  for (const s of seasons) for (const h of s.honors || []) honors += HOF_HONOR[h] || 0;
  honors += (ringN ?? seasons.filter((s) => s.ring).length) * HOF_HONOR.ring;
  const marks = HOF_LINE[pos] || [];
  const prod = marks.length ? (marks.reduce((a, [k, v]) => a + Math.min(1.3, (tot[k] || 0) / v), 0) / marks.length) * 45 : 0;
  const years = Math.min(15, seasons.length) * 1.2;
  return Math.round(honors + prod + years);
}
// His Super Bowl wins, by year: the seasons booked with a ring, any season his club is on the league's
// list of champions (champs: [{ yr, ti }]), and this one (nowYr) once it's won and not yet booked
const REG_GAMES = 17;
// A save from before the late-join rule: a ring (or this season's title) with a club he signed with after
// its regular season, found in his news (which keeps the phase). name(ti): the club's full name.
const LATE_SP = ["playoffs", "combine", "resign", "freeagency", "draft"];
export function lateRings(c, name) {
  if (!c || c.lateFix) return c;
  const joinedLate = (yr, ti) => (c.news || []).some((n) => n.yr === yr && LATE_SP.includes(n.sp) && /(?<!re-)signs\b[^.:]{0,40}?with the /.test(n.text || "") && name(ti) && (n.text || "").includes(name(ti)));
  const seasons = (c.seasons || []).map((s) => (s.ring || !s.late) && joinedLate(s.yr, s.ti) ? { ...s, ring: false, late: true } : s);
  const snap = c.snap && !c.snap.late && joinedLate(c.snap.yr, c.snap.ti) ? { ...c.snap, late: true } : c.snap;
  return { ...c, seasons, snap, lateFix: 1 };
}
export function ringYears(c, champs = [], nowYr = null) {
  const ys = new Set();
  for (const s of c?.seasons || []) if (s.ring || (!s.late && (champs || []).some((x) => x && typeof x === "object" && x.yr === s.yr && x.ti === s.ti))) ys.add(s.yr);
  if (nowYr != null && !c?.retired && !(c?.snap?.yr === nowYr && c.snap.late)) ys.add(nowYr);
  return [...ys].sort((a, b) => a - b);
}
// His legacy at his position, 30 to 99. Production counts most: his career totals against the Hall of
// Fame marks for his position (up to about 55); then honors and rings (up to 28), his years (up to 12)
// and his peak (up to 10). A Hall of Fame career at any position lands in the low 80s.
export function legacyRating(c, ringN = null) {
  const seasons = c?.seasons || [], tot = careerTotals(seasons), marks = HOF_LINE[CAREER_POS[c?.key]?.pos || "QB"] || [];
  const prod = marks.length ? marks.reduce((a, [k, v]) => a + Math.min(1.3, (tot[k] || 0) / v), 0) / marks.length : 0;
  let honors = (ringN ?? seasons.filter((s) => s.ring).length) * HOF_HONOR.ring;
  for (const s of seasons) for (const h of s.honors || []) honors += HOF_HONOR[h] || 0;
  const peak = Math.max(c?.retired?.ovr || 0, ...seasons.map((s) => s.ovr || 0));
  const pts = 10 + prod * 42 + Math.min(28, honors * 0.25) + Math.min(15, seasons.length) * 0.8 + clamp((peak - 60) / 39, 0, 1) * 10;
  return clamp(Math.round(pts), 30, 99);
}
export function legacyTier(r, key) {
  const g = `${key}s`;
  return r >= 95 ? `One of the greatest ${g} ever` : r >= 88 ? `A first-ballot Hall of Fame ${key}` : r >= 80 ? `A Hall of Fame ${key}` : r >= 70 ? `One of the best ${g} of his time` : r >= 55 ? `A productive starting ${key}` : r >= 40 ? "A solid pro" : "A journeyman";
}
export const hofVerdict = (score) => (score >= 100 ? "First-ballot Hall of Famer" : score >= 85 ? "Hall of Famer" : score >= 70 ? "On the ballot" : score >= 45 ? "A fine career" : "Still building");

// ---------- milestones ----------
// The career's milestones, each earned once: { id: yr }. Returns the new ones for this check.
// test(t, c, p, best): t his career totals, c the career, p the player, best(k) his best single season at k.
export const MILESTONES = [
  { id: "debut", label: "Made his NFL debut", test: (t) => (t.gp || 0) >= 1 },
  { id: "td1", label: "First NFL touchdown", test: (t) => (t.passTD || 0) + (t.rushTD || 0) + (t.recTD || 0) >= 1 },
  { id: "sack1", label: "First NFL sack", test: (t) => (t.sacks || 0) >= 1 },
  { id: "int1", label: "First NFL interception", test: (t, c) => ["LB", "DE"].includes(c.key) && (t.ints || 0) >= 1 },
  { id: "pass4k", label: "A 4,000-yard passing season", test: (t, c, p, best) => best("passYds") >= 4000 },
  { id: "rush1k", label: "A 1,000-yard rushing season", test: (t, c, p, best) => best("rushYds") >= 1000 },
  { id: "rec1k", label: "A 1,000-yard receiving season", test: (t, c, p, best) => best("recYds") >= 1000 },
  { id: "sacks10", label: "A double-digit sack season", test: (t, c, p, best) => best("sacks") >= 10 },
  { id: "tkl100", label: "A 100-tackle season", test: (t, c, p, best) => best("tkl") >= 100 },
  { id: "td50", label: "50 career touchdowns", test: (t) => (t.passTD || 0) + (t.rushTD || 0) + (t.recTD || 0) >= 50 },
  { id: "gp100", label: "100 career games", test: (t) => (t.gp || 0) >= 100 },
  { id: "pb", label: "First Pro Bowl", test: (t, c) => (c.seasons || []).some((s) => (s.honors || []).includes("pb")) },
  { id: "ap1", label: "First-team All-Pro", test: (t, c) => (c.seasons || []).some((s) => (s.honors || []).includes("ap1")) },
  { id: "starter", label: "Named the starter", test: (t, c) => (t.gs || 0) >= 1 || c.starter },
  { id: "lvl10", label: "Reached level 10", test: (t, c) => c.level >= 10 },
  { id: "lvl25", label: "Reached level 25", test: (t, c) => c.level >= 25 },
  { id: "ovr80", label: "Rated 80 or better", test: (t, c, p) => (p?.ovr || 0) >= 80 },
  { id: "ovr90", label: "Rated 90 or better", test: (t, c, p) => (p?.ovr || 0) >= 90 },
  { id: "ovr99", label: "Rated 99", test: (t, c, p) => (p?.ovr || 0) >= 99 },
  { id: "pass10k", label: "10,000 career passing yards", test: (t) => (t.passYds || 0) >= 10000 },
  { id: "pass40k", label: "40,000 career passing yards", test: (t) => (t.passYds || 0) >= 40000 },
  { id: "rush5k", label: "5,000 career rushing yards", test: (t) => (t.rushYds || 0) >= 5000 },
  { id: "rush10k", label: "10,000 career rushing yards", test: (t) => (t.rushYds || 0) >= 10000 },
  { id: "rec5k", label: "5,000 career receiving yards", test: (t) => (t.recYds || 0) >= 5000 },
  { id: "rec10k", label: "10,000 career receiving yards", test: (t) => (t.recYds || 0) >= 10000 },
  { id: "sack50", label: "50 career sacks", test: (t) => (t.sacks || 0) >= 50 },
  { id: "sack100", label: "100 career sacks", test: (t) => (t.sacks || 0) >= 100 },
  { id: "tkl500", label: "500 career tackles", test: (t) => (t.tkl || 0) >= 500 },
  { id: "int10", label: "10 career interceptions", test: (t) => (t.ints || 0) >= 10 },
  { id: "ring", label: "Won the Super Bowl", test: (t, c) => (c.seasons || []).some((s) => s.ring) },
  { id: "rings3", label: "Three Super Bowl rings", test: (t, c) => (c.seasons || []).filter((s) => s.ring).length >= 3 },
  { id: "mvp", label: "Won MVP", test: (t, c) => (c.seasons || []).some((s) => (s.honors || []).includes("mvp")) },
  { id: "hof", label: "A Hall of Fame career", test: (t, c) => hofScore(c) >= 85 },
];
export function newMilestones(c, p, live = {}) {
  const lines = [...(c.seasons || []).map((s) => s.line || {}), ...(live && Object.keys(live).length ? [live] : [])];
  const t = careerTotals(lines.map((line) => ({ line }))), had = c.milestones || {}, best = (k) => Math.max(0, ...lines.map((l) => l[k] || 0));
  return MILESTONES.filter((m) => !had[m.id] && m.test(t, c, p, best)).map((m) => m.id);
}
export const milestoneLabel = (id) => MILESTONES.find((m) => m.id === id)?.label || id;

// ---------- a new career ----------
export function newCareer({ name, key, pid, yr, spot }) {
  return { v: 1, msV: 1, key, pid, name, startYr: yr, draft: spot, level: 1, xp: 0, total: 0, seasons: [], milestones: {}, games: {}, log: [], tradeReq: null, retired: null, trust: startTrust(spot), points: START_POINTS, traits: [], earned: 0 };
}

// ---------- coach trust ----------
// What the staff think of him, 0 to 100. A high pick starts with some (they spent a pick on him), an
// undrafted man with little. It moves with every game: a productive day for his role earns it, a quiet or
// sloppy one costs it, and the plays you make yourself on the field count on top (a timed catch, a drop, a
// sack, a missed tackle: tickTrust's live part). Trust is what puts him on the field: the staff rank him by
// his rating plus their trust (careerDepth), and a man off the bench plays only a share of the snaps.
export const startTrust = (spot) => (!spot || spot.undrafted ? 35 : [0, 60, 55, 50, 46, 44, 41, 40][spot.rd] ?? 40);
export const trustOf = (c) => clamp(c?.trust ?? 50, 0, 100);
export const trustBoost = (trust) => (clamp(trust, 0, 100) - 50) * 0.25; // (rating points the staff add or take off: about 12 either way)
// a game's worth of trust from his stat line (per game played), and the week's practice (a backup grinding
// earns a little just by being there)
export function trustFromGames(pos, line = {}, games = 0, weeks = 0, starter = false) {
  let d = 0;
  if (games > 0) {
    const perGame = gameXP(pos, line, { played: 0, started: 0, won: 0 }) / games;
    const par = starter ? 22 : 6; // (what the staff expect from a game in his role: a backup has few chances)
    d += clamp((perGame - par) / 4, -5, 6) * games;
  }
  d += weeks * (starter ? 0.3 : 0.8);
  return d;
}
// His role, from where the staff have him and how far they trust him: a starter plays every snap; a man
// first off the bench they trust rotates in for about half the series; one they don't, a quarter (a backup
// quarterback only mops up a game that's decided)
export const ROLE_NAME = { starter: "Starter", rotation: "Rotation", backup: "Backup" };
export function careerRole(roster, pid, key, depthOrder = {}, trust = 50) {
  const d = depthSpot(roster, pid, key, trust, depthOrder);
  if (!d) return null;
  const role = d.starter ? "starter" : trust >= 55 ? "rotation" : "backup";
  return { ...d, role, share: role === "starter" ? 1 : key === "QB" ? 0 : role === "rotation" ? 0.5 : 0.25 };
}

// ---------- his package ----------
// A man off the bench has a job: the situations the staff always want him on the field for (the third-down
// back, the slot on third and long, the goal-line tight end, the nickel linebacker, the pass-rush end, the
// short-yardage quarterback). A backup plays his package (and a decided game); a rotation player plays it
// and about half the series besides. sit: { down, toGo, toGoal } for the side with the ball.
export const PACKAGES = {
  QB: { name: "Short-yardage package", short: "SHORT YARDAGE", when: "third or fourth and 1, and goal to go inside the 3" },
  RB: { name: "Third-down back", short: "THIRD-DOWN BACK", when: "every third down" },
  WR: { name: "Slot receiver in three-wide sets", short: "THREE-WIDE SET", when: "third and 4 or more, and inside the 20" },
  TE: { name: "Two-tight-end and goal-line sets", short: "TWO-TIGHT-END SET", when: "first and 10, and inside the 10" },
  LB: { name: "Nickel linebacker", short: "NICKEL PACKAGE", when: "second or third and 5 or more" },
  DE: { name: "Pass-rush specialist", short: "PASS-RUSH PACKAGE", when: "second or third and 6 or more" },
};
export function inPackage(key, { down = 1, toGo = 10, toGoal = 50 } = {}) {
  switch (key) {
    case "QB": return (down >= 3 && toGo <= 1) || (toGoal <= 3 && toGoal === toGo);
    case "RB": return down === 3;
    case "WR": return (down === 3 && toGo >= 4) || toGoal <= 20;
    case "TE": return (down === 1 && toGo >= 10) || toGoal <= 10;
    case "LB": return down >= 2 && down <= 3 && toGo >= 5;
    case "DE": return down >= 2 && down <= 3 && toGo >= 6;
    default: return false;
  }
}

// ---------- the depth chart ----------
// Where he stands on his club's depth chart at his spot (the order the games use, careerDepth): 1 is
// the top. An edge rusher is counted along the whole line (four start).
export const STARTERS = { QB: 1, RB: 1, WR: 3, TE: 1, LB: 3, DE: 4 };
export function depthSpot(roster = [], pid, key, trust = 50, depthOrder = {}) {
  const cp = CAREER_POS[key]; if (!cp) return null;
  const me0 = roster.find((p) => p.id === pid); if (!me0 || me0.injured || me0.holdout || me0.suspended) return null; // (out: no snaps)
  const order = careerDepth(roster, pid, key, depthOrder, { trust })[cp.pos] || [], i = order.indexOf(pid);
  if (i < 0) return null;
  const need = DEPTH_STARTERS[cp.pos] || 1, byId = (id) => roster.find((p) => p.id === id);
  return { rank: i + 1, of: order.length, starter: key === "DE" ? i === 0 || i === 3 : i < need, ahead: i > 0 ? byId(order[i - 1]) : null, need };
}

// The staff give him a look: their order at his spot stands, except that they rank him by his rating plus
// their trust in him (trustBoost), and he's never deeper than first off the bench (a late-rounder buried at
// WR7 would never see the field to earn anything). On the line he's an end: the line's order is by spot
// (end, tackle, tackle, end), so he takes the weaker end's spot when he wins it, and waits first in line
// behind the four when he doesn't. Returns the depth order with his spot set.
export function careerDepth(roster = [], pid, key, depthOrder = {}, { trust = 50 } = {}) {
  const cp = CAREER_POS[key], me = roster.find((p) => p.id === pid);
  if (!cp || !me || me.injured || me.holdout || me.suspended) return depthOrder;
  const pos = cp.pos, others = depthOrderFor(roster, depthOrder, pos).filter((p) => p.id !== pid), ids = others.map((p) => p.id);
  const mine = (me.ovr || 0) + trustBoost(trust);
  if (key === "DE") {
    const ends = [0, 3].filter((i) => others[i]), weak = ends.sort((a, b) => (others[a].ovr || 0) - (others[b].ovr || 0))[0];
    if (weak != null && mine > (others[weak].ovr || 0)) { const out = ids[weak]; ids[weak] = pid; ids.splice(4, 0, out); }
    else ids.splice(Math.min(4, ids.length), 0, pid);
    return { ...depthOrder, [pos]: ids };
  }
  const above = others.filter((p) => !p.injured && (p.ovr || 0) > mine).length;
  ids.splice(Math.min(above, DEPTH_STARTERS[pos] || 1), 0, pid);
  return { ...depthOrder, [pos]: ids };
}

// ---------- after every game ----------
// The league writes his games into his season line (ss) and his playoff line (pss). The career keeps a
// snapshot of both from the last look: what's new since is what he just did, whether that's one game or
// a whole simmed season. Every game his club plays is a week of practice too. When the year turns, the
// snapshot becomes the season's entry in the career book, with that year's honors and ring.
// Returns { career, ups, xp, closed } or null when nothing has happened since.
const NUM_KEYS = (o) => Object.keys(o || {}).filter((k) => typeof o[k] === "number" && k !== "rate" && k !== "snp");
const diff = (a = {}, b = {}) => { const o = {}; for (const k of NUM_KEYS(a)) { const v = a[k] - (b[k] || 0); if (v) o[k] = v; } return o; };
const copy = (a = {}) => { const o = {}; for (const k of NUM_KEYS(a)) o[k] = a[k]; return o; };
// the season in progress (his snapshot) into the book, with its honours and their bonus XP: when the
// year turns, or when he retires in the off-season
export function closeSeason(c, awards = [], vet = false) {
  let next = c, closed = null;
  const s = c?.snap; if (!s) return { career: c, closed };
  const aw = awards.find((a) => a.yr === s.yr), honors = honorsFor(c.pid, aw), ring = !s.late && aw?.champ != null && aw.champ === s.ti; // (late: he joined after its regular season, careerTick)
  if (s.ss?.gp || s.pss?.gp) {
    closed = { yr: s.yr, ti: s.ti, ovr: s.ovr, level: c.level, line: s.ss || {}, po: s.pss || {}, honors, ring, ...(s.late ? { late: true } : {}) };
    const bonus = honors.reduce((a, h) => a + (BONUS_XP[h] || 0), 0) + (ring ? BONUS_XP.ring : 0);
    next = { ...next, seasons: [...(next.seasons || []), closed] };
    if (bonus) { const r = addXP(next, bonus, vet); next = { ...r, ups: undefined }; closed.bonus = bonus; closed.ups = r.ups; }
  }
  return { career: { ...next, snap: null }, closed };
}
export function careerTick(c, p, team, ti, yr, { awards = [] } = {}) {
  if (!c || !p || !team) return null;
  // a new year: the last season goes into the book
  let next = c, closed = null;
  const vet = isVet(p.age);
  if (c.snap && c.snap.yr < yr) ({ career: next, closed } = closeSeason(c, awards, vet));
  const snap = next.snap && next.snap.yr === yr ? next.snap : { yr, ti, ss: {}, pss: {}, tg: 0, w: 0, lost: c.snap?.lost ?? (p.lostPay || 0) }; // (lost: the checks a suspension cost him that are already off his earnings)
  const tg = (team.w || 0) + (team.l || 0) + (team.t || 0);
  // a club he joins once its regular season is over (the playoffs, the Super Bowl, the off-season before
  // the year turns): that year's title isn't his. Kept with the season; a trade or signing in the season counts
  // A move once the season he played is done (he finished the regular season with them: snap.tg 17) leaves
  // that season, and its ring, with the club he played it for; "now" is the club he's with
  const cur = next.snap && next.snap.yr === yr ? next.snap : null, was = cur ? cur.now ?? cur.ti : null;
  const keep = cur && ti !== was && !cur.late && cur.ti === was && (cur.tg || 0) >= REG_GAMES ? cur.ti : cur?.keep ?? null;
  const same = cur && ti === was, late = keep != null ? false : same ? !!cur.late : tg >= REG_GAMES;
  const dr = diff(p.ss, snap.ss), dp = diff(p.pss, snap.pss), dt = Math.max(0, tg - snap.tg), dw = Math.max(0, (team.w || 0) - snap.w);
  if (!dr.gp && !dp.gp && !dt && !closed && ti === (snap.now ?? snap.ti)) return null;
  const pos = p.pos, starter = (p.ss?.gs || 0) > (p.ss?.gp || 0) / 2;
  let xp = 0;
  if (dr.gp) xp += gameXP(pos, dr, { played: dr.gp, started: dr.gs || 0, won: Math.min(dw, dr.gp) });
  if (dp.gp) xp += gameXP(pos, dp, { played: dp.gp, started: dp.gs || 0, playoff: true });
  xp += dt * practiceXP(starter);
  if (p.character?.prone) xp = Math.round(xp * PRONE_XP); // (injury prone: the time in the training room is time he isn't getting better)
  const r = addXP(next, xp, vet), ups = (r.ups || 0) + (closed?.ups || 0);
  const dTrust = trustFromGames(pos, { ...dr }, dr.gp || 0, dt, starter) + trustFromGames(pos, dp, dp.gp || 0, 0, starter) + (next.trustLive || 0);
  r.trust = Math.round(clamp(trustOf(next) + dTrust, 0, 100) * 10) / 10; r.trustLive = 0; r.trustLast = Math.round(dTrust * 10) / 10;
  if (ups) r.points = pointsOf(next) + ups * POINTS_PER_LEVEL;
  // his pay: a check for every game his club plays (a save from before this kept no count: his seasons at
  // today's salary), less the checks a suspension cost him
  const lost = p.lostPay || 0, earned0 = next.earned ?? ((next.seasons || []).length * (p.salary || 0) + (snap.tg || 0) * earnedCheck(p.salary));
  r.earned = Math.round((earned0 + dt * earnedCheck(p.salary) - Math.max(0, lost - (snap.lost || 0))) * 1000) / 1000;
  const out = { ...r, ups: undefined, snap: { yr, ti: keep ?? ti, ss: copy(p.ss), pss: copy(p.pss), tg, w: team.w || 0, ovr: p.ovr, lost, ...(late ? { late: true } : {}), ...(keep != null ? { keep, now: ti } : {}) } };
  return { career: out, ups, xp, closed };
}

// ---------- upgrades ----------
// A level is a point of OVR (every skill moves with it) and skill points to spend where you want him to
// grow: a point buys a point in one of his position skills, two once it's 85, three past 92. Every five
// levels (to 20) he picks a trait: a small bump to the skills it names, and a few widen a timing window.
export const POINTS_PER_LEVEL = 2, START_POINTS = 3, TRAIT_LEVELS = [5, 10, 15, 20];
// a save from before points: what his levels have earned
export const pointsOf = (c) => c?.points ?? START_POINTS + ((c?.level || 1) - 1) * POINTS_PER_LEVEL;
export const skillCost = (v) => (v >= 92 ? 3 : v >= 85 ? 2 : 1);
export function spendPoint(c, p, attr) {
  const v = p?.posAttrs?.[attr]; if (!c || typeof v !== "number" || v >= 99) return null;
  const cost = skillCost(v), have = pointsOf(c); if (have < cost) return null;
  return { career: { ...c, points: have - cost, spent: { ...(c.spent || {}), [attr]: ((c.spent || {})[attr] || 0) + 1 } }, posAttrs: { ...p.posAttrs, [attr]: v + 1 } };
}
export const TRAITS = {
  QB: [{ id: "release", name: "Quick Release", desc: "Gets it out fast", sk: { decisions: 3, pocketAwr: 2 } }, { id: "cannon", name: "Cannon", desc: "Throws through any window", sk: { armStr: 4 } }, { id: "surgeon", name: "Surgeon", desc: "Places it where only his man gets it", sk: { accuracy: 3, touch: 2 } }, { id: "escape", name: "Escape Artist", desc: "Extends plays on the move", sk: { mobility: 4, pocketAwr: 1 } }],
  RB: [{ id: "hole", name: "Hole Hitter", desc: "Wider window to hit the hole", sk: { vision: 2, burst: 1 }, win: { hole: 1.3 } }, { id: "ankles", name: "Ankle Breaker", desc: "Makes people miss", sk: { elusiveness: 4 } }, { id: "bruiser", name: "Bruiser", desc: "Runs through arm tackles", sk: { breakTkl: 3, stiffArm: 2 } }, { id: "thirddown", name: "Third-Down Back", desc: "Catches and protects", sk: { receiving: 3, passBlock: 2 } }],
  WR: [{ id: "hands", name: "Sure Hands", desc: "Wider catch window", sk: { catching: 2 }, win: { catch: 1.25 } }, { id: "routes", name: "Route Technician", desc: "Gets open on time", sk: { routeRun: 3, separation: 2 } }, { id: "deep", name: "Deep Threat", desc: "Runs past the coverage", sk: { deepSpd: 3, release: 2 } }, { id: "contested", name: "Contested Catch", desc: "Wins the 50-50 ball", sk: { catchTraffic: 4, bodyCtrl: 1 } }],
  TE: [{ id: "grader", name: "Road Grader", desc: "Wider window for the block punch", sk: { blocking: 3 }, win: { punch: 1.3 } }, { id: "hands", name: "Sure Hands", desc: "Wider catch window", sk: { receiving: 2 }, win: { catch: 1.25 } }, { id: "seam", name: "Seam Stretcher", desc: "Splits the safeties", sk: { seaming: 3, routeRun: 2 } }, { id: "redzone", name: "Red Zone Target", desc: "Big target near the goal line", sk: { redZone: 4, toughness: 1 } }],
  LB: [{ id: "film", name: "Film Junkie", desc: "Wider window for the read", sk: { instincts: 2, zoneAwr: 1 }, win: { read: 1.3 } }, { id: "thumper", name: "Thumper", desc: "Hits and holds on", sk: { tackling: 3, runFit: 2 } }, { id: "blitzer", name: "Edge Blitzer", desc: "Gets home on the blitz", sk: { blitzing: 4, shedBlock: 1 } }, { id: "cover", name: "Cover Backer", desc: "Runs with backs and tight ends", sk: { coverage: 3, zoneAwr: 2 } }],
  DE: [{ id: "getoff", name: "Lightning Get-Off", desc: "Wider window for the get-off", sk: { getOff: 3 }, win: { getoff: 1.3 } }, { id: "bull", name: "Bull Rusher", desc: "Walks the tackle back", sk: { bullRush: 4, motor: 1 } }, { id: "speed", name: "Speed Rusher", desc: "Wins around the edge", sk: { swim: 3, spin: 2 } }, { id: "stuffer", name: "Run Stuffer", desc: "Sets the edge against the run", sk: { runStop: 3, handUse: 2 } }],
};
export const traitSlots = (c) => Math.max(0, TRAIT_LEVELS.filter((l) => (c?.level || 1) >= l).length - (c?.traits || []).length);
export const nextTraitLevel = (c) => TRAIT_LEVELS.find((l) => (c?.level || 1) < l) ?? null;
export function pickTrait(c, p, id) {
  const t = (TRAITS[c?.key] || []).find((x) => x.id === id); if (!t || !p || traitSlots(c) < 1 || (c.traits || []).includes(id)) return null;
  const pa = { ...(p.posAttrs || {}) }; for (const [k, v] of Object.entries(t.sk)) if (typeof pa[k] === "number") pa[k] = clamp(pa[k] + v, 30, 99);
  return { career: { ...c, traits: [...(c.traits || []), id] }, posAttrs: pa };
}
// the timing window a trait widens (1: none)
export const traitWin = (key, traits = [], kind) => (TRAITS[key] || []).reduce((m, t) => (traits.includes(t.id) && t.win?.[kind] ? m * t.win[kind] : m), 1);

// ---------- the business side: contracts, trade requests, retirement ----------
// What a player at his rating is paid ($M a year): the minimum for a fringe man, up to the top of his
// position's market at 99.
const TOP_PAY = { QB: 55, RB: 14, WR: 32, TE: 17, LB: 20, DE: 30 };
export const marketPay = (key, ovr) => Math.round(clamp(0.8 + Math.pow(clamp((ovr - 60) / 39, 0, 1), 2.2) * (TOP_PAY[key] || 18), 0.8, 60) * 100) / 100;
const yearsFor = (age) => (age >= 33 ? 1 : age >= 30 ? 3 : 4);
// a club's projected role for him (he walks in with new-club trust; a club signs him for when he's back
// from an injury or a suspension)
export const NEW_CLUB_TRUST = 45;
export function roleAt(team, me, key) { const r = careerRole([...(team.roster || []).filter((p) => p.id !== me.id), { ...me, injured: false, suspended: false, holdout: false }], me.id, key, {}, NEW_CLUB_TRUST); return r ? { role: r.role, ahead: r.ahead?.name || null } : { role: "backup", ahead: null }; }
function otherClubs(teams, myTi, n, rand) { const ids = teams.map((_, i) => i).filter((i) => i !== myTi); for (let i = ids.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [ids[i], ids[j]] = [ids[j], ids[i]]; } return ids.slice(0, n); }
// ---- his rookie deal ----
// Four seasons for a draft pick (his draft year is his first), three for an undrafted man. He has
// signed nothing yet if he hasn't heard offers, re-signed, or had his option picked up.
export const rookieDealEnd = (me) => (me.draftYr || 0) + (me.draftPk > 0 ? 4 : 3) - 1;
export const neverSigned = (c, me) => !!c && !!me && c.dealYr == null && !me.resigned && !me.opt5;
// Free agency and the draft come after the year's contracts tick down, so a deal there runs a year
// past yr + contract - 1.
const POST_TICK = new Set(["freeagency", "draft"]);
export const dealThrough = (me, yr, sp) => yr + (me.contract || 0) - 1 + (POST_TICK.has(sp) ? 1 : 0);
// Saves from before 9.3 gave a career player three more years at his rookie pay as his deal ran out,
// without asking. The contract it should be (he hears offers at the end of his rookie deal), or null.
export function rookieDealFix(c, me, yr, sp) {
  if (!neverSigned(c, me) || !me.draftYr) return null;
  const end = rookieDealEnd(me);
  if (dealThrough(me, yr, sp) <= end) return null;
  const post = POST_TICK.has(sp);
  return { contract: Math.max(post ? 0 : 1, end - yr + 1 - (post ? 1 : 0)), cy: post ? yr + 1 : yr };
}
// The fifth-year option: a first-round pick finishing the fourth season of his rookie deal. His club
// picks it up (one more year at the option price) if he became a solid starter; if not, his deal is up
// and he hears offers from around the league.
export const OPTION_OVR = 74;
export const careerOptionDue = (c, me, yr) => neverSigned(c, me) && me.draftPk > 0 && me.draftPk <= 32 && rookieDealEnd(me) === yr && (me.ovr || 0) >= OPTION_OVR;

// His deal is up: his club's offer (more years and money the more they trust him; none if they've lost
// faith) and up to three others, each with the role he'd walk into. The cap rules like it does for
// anyone: room(t, own) is a club's cap space for him ($M; his own club's counts his expiring deal as
// gone), and nobody offers what they can't fit. A club with some room but not his price offers what it
// can, if that's close; if nobody can, the club with the most room offers him what it has (min: the
// league minimum), so a career never ends for want of a deal.
const r2 = (v) => Math.floor(v * 100) / 100;
// More than money: a club can promise him the job (he arrives with the trust that starts him), pay a
// signing bonus up front, or give him a no-trade clause (the GM can't move him while the deal runs; he can
// still ask out). A club that would start him anyway doesn't promise what it's giving.
export const START_TRUST = 72;
export const PERK_NAME = { start: "Starting job promised", bonus: "Signing bonus", notrade: "No-trade clause" };
export function offerPerks(o, me, rand = Math.random) {
  const perks = [];
  if (!o.own && o.role !== "starter" && rand() < 0.45) perks.push({ id: "start" });
  if (rand() < (o.own ? 0.35 : 0.5)) perks.push({ id: "bonus", amt: r2(Math.max(0.5, o.sal * (0.3 + rand() * 0.5))) });
  if ((me.ovr || 0) >= 78 && rand() < (o.own ? 0.4 : 0.3)) perks.push({ id: "notrade" });
  return perks;
}
export const perkText = (k) => (k.id === "bonus" ? `$${k.amt}M signing bonus` : PERK_NAME[k.id] || k.id);
export function contractOffers(c, me, teams, myTi, rand = Math.random, { room = () => Infinity, min = 0.8, yr = 0 } = {}) {
  if (!c || !me) return [];
  // (the price, and why: his rating, his age, his injuries; shown with the offers)
  const inj = injuryDiscount(c, yr), mkt = marketPay(c.key, me.ovr);
  const base = mkt * (1 - inj.off), maxY = Math.max(1, yearsFor(me.age || 25) - inj.yrsOff), trust = trustOf(c), out = [];
  out.why = offerWhy(c, me, mkt, maxY, inj, trust);
  const own = teams?.[myTi];
  if (own && trust >= 25) {
    const want = Math.max(min, base * (0.85 + trust / 400)), have = room(own, true), sal = Math.min(want, have);
    if (sal >= Math.max(min, want * 0.75)) out.push({ ti: myTi, own: true, yrs: Math.max(1, Math.min(maxY, trust >= 65 ? maxY : trust >= 45 ? 2 : 1)), sal: r2(sal), capped: sal < want, ...roleAt(own, me, c.key) });
    else out.ownCap = r2(Math.max(0, have));
  }
  const clubs = otherClubs(teams, myTi, teams.length, rand), picks = [];
  for (const ti of clubs) { if (picks.length >= 3) break; const want = Math.max(min, base * (0.9 + rand() * 0.3)), have = room(teams[ti], false); if (have >= want) picks.push({ ti, sal: want, capped: false }); }
  for (const ti of clubs) { if (picks.length >= 3) break; if (picks.some((x) => x.ti === ti)) continue; const want = Math.max(min, base * 0.9), have = room(teams[ti], false); if (have >= Math.max(min, want * 0.6) && have < want) picks.push({ ti, sal: have, capped: true }); }
  if (!out.length && !picks.length) { const ti = clubs.slice().sort((a, b) => room(teams[b], false) - room(teams[a], false))[0]; if (ti != null) picks.push({ ti, sal: Math.max(min, Math.min(base, room(teams[ti], false))), capped: true }); }
  for (const x of picks) out.push({ ti: x.ti, own: false, yrs: 1 + Math.floor(rand() * maxY), sal: r2(x.sal), capped: x.capped, ...roleAt(teams[x.ti], me, c.key) });
  for (const o of out) o.perks = offerPerks(o, me, rand);
  return out;
}
// The reasons behind the price, in a line each: the market for his rating, his injuries, his age, and his
// own club's trust.
function offerWhy(c, me, mkt, maxY, inj, trust) {
  const why = [`Market price for ${/^8/.test(String(me.ovr)) ? "an" : "a"} ${me.ovr} OVR ${c.key}: about $${Math.round(mkt * 10) / 10}M a year.`];
  if (inj.off > 0) {
    const what = inj.recent.slice(-3).map((h) => `${String(h.type || "injury").replace(/ \(.*\)$/, "").split(" ").map((w) => (/^[A-Z]{2,}$/.test(w) ? w : w.toLowerCase())).join(" ")} in ${h.yr}`);
    why.push(`${what.length ? `Injuries (${what.join(", ")})` : "A long injury history"}${inj.many && what.length ? ", and a long history" : ""}: clubs take about ${Math.round(inj.off * 100)}% off${inj.yrsOff ? " and keep the deal short" : ""}.`);
  }
  if ((me.age || 0) >= 30) why.push(`At ${me.age}, nobody offers more than ${maxY} year${maxY === 1 ? "" : "s"}.`);
  else if (inj.yrsOff) why.push(`Nobody offers more than ${maxY} year${maxY === 1 ? "" : "s"}.`);
  if (trust >= 65) why.push("Your club trusts you: its offer is over the market.");
  else if (trust < 45) why.push("Your club's trust is low: its offer is short, if it makes one.");
  return why;
}
// ---- the holdout: never by accident, only when his agent pitches it and he says yes ----
// In camp, his agent calls when there's a case: a star (85+) in the last year of a deal paying well
// under his market, or a good player (80+) the staff doesn't start. Once a year at most. role: his
// role on the depth chart now (careerRole). Returns { why: "pay" | "role", mkt } or null.
export const AGENTS = ["Drew Rosen", "Lou Castellano", "Rita Okafor", "Marcus Bell", "Sam Weiss", "Tess Moreau"];
export const agentOf = (c) => AGENTS[[...String(c?.name || "")].reduce((a, ch) => (a * 31 + ch.charCodeAt(0)) % 9973, 7) % AGENTS.length];
export function holdoutPitch(c, me, yr, sp, role) {
  if (!c || !me || c.retired || sp !== "preseason" || c.holdYr === yr || c.finalYr != null || me.holdout || me.injured || me.suspended) return null;
  const mkt = marketPay(c.key, me.ovr);
  if ((me.contract || 0) === 1 && (me.ovr || 0) >= 85 && (me.salary || 0) < mkt * 0.6) return { why: "pay", mkt: Math.round(mkt * 10) / 10 };
  if ((me.ovr || 0) >= 80 && role && role !== "starter") return { why: "role", mkt: Math.round(mkt * 10) / 10 };
  return null;
}
// He holds out: the better he is (and the more the club trusts him), the likelier they give in. Paid: a
// new deal at his market price (three or four years), a little trust spent. Role: the staff promise him
// the job (trust up to a starter's). Called: he sits out two to four weeks and the trust takes a hit,
// then he reports on the deal he has. Returns { ok, wks, trust, deal: { yrs, sal } | null }.
export function holdoutResult(c, me, why, rand = Math.random) {
  const trust = trustOf(c), p = clamp(0.3 + ((me.ovr || 0) - 82) * 0.04 + (trust - 50) / 200, 0.15, 0.85);
  if (rand() < p) {
    if (why === "pay") return { ok: true, wks: 0, trust: clamp(trust - 5, 0, 100), deal: { yrs: 3 + (rand() < 0.5 ? 1 : 0), sal: Math.round(marketPay(c.key, me.ovr) * 100) / 100 } };
    return { ok: true, wks: 0, trust: Math.max(trust, 70), deal: null };
  }
  return { ok: false, wks: 2 + Math.floor(rand() * 3), trust: clamp(trust - 12, 0, 100), deal: null };
}
// Cut: like any released player he lands where there's a role and the room (the best role he'd walk
// into, then the most cap space), on a one-year deal at his market price or what the club can fit.
export function cutLanding(c, me, teams, fromTi, { room = () => Infinity, min = 0.8 } = {}) {
  if (!c || !me) return null;
  const base = marketPay(c.key, me.ovr), rank = { starter: 0, rotation: 1, backup: 2 };
  const ok = teams.map((t, ti) => ({ ti, have: room(t, false) })).filter((x) => x.ti !== fromTi && x.have >= min);
  if (!ok.length) return null;
  const best = ok.map((x) => ({ ...x, r: rank[roleAt(teams[x.ti], me, c.key).role] ?? 3 })).sort((a, b) => a.r - b.r || b.have - a.have)[0];
  return { ti: best.ti, sal: r2(Math.max(min, Math.min(base, best.have))), yrs: 1 };
}
// He asks out: three clubs that would trade for him, each sending back the man at his position nearest
// his rating, and the role he'd have there.
// Like any trade it has to work under the cap on both sides (room(t): a club's cap space, $M): his new
// club takes on his salary and sends a man back, and his old club takes that man's.
export function tradeSuitors(c, me, teams, myTi, rand = Math.random, { room = () => Infinity } = {}) {
  if (!c || !me) return [];
  const pos = me.pos, mine = me.salary || 0, myRoom = teams[myTi] ? room(teams[myTi]) : Infinity, out = [];
  for (const ti of otherClubs(teams, myTi, teams.length, rand)) {
    if (out.length >= 3) break;
    const pool = (teams[ti].roster || []).filter((p) => p.pos === pos && !p.career && !p.injured && !p.suspended);
    const back = pool.filter((p) => room(teams[ti]) + (p.salary || 0) >= mine && myRoom + mine >= (p.salary || 0)).sort((a, b) => Math.abs(a.ovr - me.ovr) - Math.abs(b.ovr - me.ovr))[0];
    if (back) out.push({ ti, back: { id: back.id, name: back.name, ovr: back.ovr, salary: back.salary || 0 }, ...roleAt(teams[ti], me, c.key) });
  }
  return out;
}
// ---- trades ----
// The window: the regular season up to the deadline, and the off-season (not the playoffs).
export const tradeWindow = (sp, wk, deadlineWk) => (sp === "regular" && wk <= deadlineWk) || ["combine", "freeagency", "draft", "preseason"].includes(sp);
// Asking out takes leverage: no rookie (his first season) and nobody under 75 can. Under 90 the front
// office decides if and where he goes; at 90 and up he picks from the clubs that call. Once a season.
export const LEVERAGE_OVR = 75, CHOOSE_OVR = 90;
export const isRookie = (c) => !(c?.seasons || []).length;
export function tradeAsk(c, me, yr, sp, wk, deadlineWk) {
  if (!c || c.retired || !me || !tradeWindow(sp, wk, deadlineWk)) return { ok: false, why: null };
  if (c.tradeReq) return { ok: false, why: null };
  if (c.tradeYr === yr) return { ok: false, why: "You've already asked out this season." };
  if (isRookie(c)) return { ok: false, why: "Rookies have no leverage to ask for a trade." };
  if ((me.ovr || 0) < LEVERAGE_OVR) return { ok: false, why: `No leverage yet: it takes a ${LEVERAGE_OVR}+ rating to ask for a trade.` };
  return { ok: true, choose: (me.ovr || 0) >= CHOOSE_OVR };
}
// paid well past what his rating is worth on the market
export const overpaid = (key, me) => (me?.salary || 0) > Math.max(3, marketPay(key, me?.ovr || 60) * 1.3);
// Once a week in season (and once a phase in the off-season): a trade he asked for may go through, and
// the GM weighs moving him himself. Playing poorly (low trust) on a contract that's more than he's worth
// builds heat; the papers notice first (the rumours, then the club shopping him), and only once he's been
// on the block does the deal come, wherever the GM sends him. Playing his way back cools it. A rookie is
// left alone. Returns { patch (career fields), news (headlines), trade: null | "req" | "gm" }.
export function gmTradeCheck(c, me, club, { sp, wk, deadlineWk, yr = null, rand = Math.random }) {
  const out = { patch: {}, news: [], trade: null };
  if (!c || c.retired || !me) return out;
  const open = tradeWindow(sp, wk, deadlineWk), nm = me.name || c.name;
  if (c.tradeReq) {
    if (sp === "regular" && wk > deadlineWk) { out.patch.tradeReq = null; out.news.push(`The ${club} hold on to ${nm} past the trade deadline`); }
    else if (open && rand() < clamp(0.35 + ((me.ovr || 0) - LEVERAGE_OVR) * 0.02, 0.2, 0.7)) out.trade = "req";
    return out;
  }
  if (isRookie(c)) return out;
  const trust = trustOf(c), bad = overpaid(c.key, me) && trust < 40, h0 = c.heat || 0;
  const heat = bad ? Math.min(5, h0 + (trust < 30 ? 2 : 1)) : Math.max(0, h0 - 1);
  out.patch.heat = heat;
  if (heat >= 1 && h0 < 1) out.news.push(`Sources: the ${club} have taken calls about ${nm}`);
  if (heat >= 3 && h0 < 3) out.news.push(`The ${club} are shopping ${nm} and his contract, per league sources`);
  if (heat === 0 && h0 >= 1) out.news.push(`Trade talk around ${nm} has cooled`);
  if (heat >= 3 && h0 >= 3 && open && !(c.noTrade && yr != null && c.noTrade.thru >= yr) && rand() < 0.3) out.trade = "gm"; // (a no-trade clause: shopped, never sent)
  return out;
}
// headlines about him, newest last (the last eight kept)
export const withNews = (c, items, when) => (items.length ? { ...c, news: [...(c.news || []), ...items.map((text) => ({ ...when, text }))].slice(-8) } : c);
// he can call it a career in any off-season after his first year; past his position's usual end the
// body makes the call for him (forced)
// He can always call it a career: any week, any phase (mid-season too), whatever his contract says.
export const canRetire = (c) => !!c && !c.retired;
const OFF_SP = ["combine", "resign", "freeagency", "draft", "preseason"], played = (c) => (c?.seasons || []).length > 0 || !!c?.snap?.ss?.gp;
export const mustRetire = (c, age) => !!c && age >= careerEnd(c.key) + 2;
// The game never retires him on its own: an aging player (past his position's usual end, or close to it and
// fading) is called into the general manager's office once an off-season. Hang them up now, or one last
// season (finalYr), after which he says goodbye. yr: the league year (the season just played, until the
// preseason).
export const gmTalkDue = (c, me, yr) => !!c && !!me && !c.retired && c.finalYr == null && c.talkYr !== yr && ((me.age || 0) >= careerEnd(c.key) || ((me.age || 0) >= careerEnd(c.key) - 2 && (me.ovr || 0) < 72));
export const finalSeasonOver = (c, yr, sp) => c?.finalYr != null && canRetire(c) && OFF_SP.includes(sp) && played(c) && (sp === "preseason" ? yr > c.finalYr : yr >= c.finalYr);
export function retireCareer(c, me, yr, teamAb, awards = [], ended = null) {
  const { career: closed } = closeSeason(c, awards), score = hofScore(closed);
  // (it ended off the field: no Hall of Fame for that, whatever he did on it)
  // (ended: { text, fate: "died" | "jail", born, home }: how it ended off the field)
  if (ended) return { ...closed, retired: { yr, age: me?.age ?? null, team: teamAb, ovr: me?.ovr ?? null, num: me?.num ?? null, ...missedOf(me), score, verdict: ended.fate === "died" ? "Gone too soon" : "Banned from the league", hof: false, ended: ended.text, fate: ended.fate, born: ended.born || null, home: ended.home || null } };
  return { ...closed, retired: { yr, age: me?.age ?? null, team: teamAb, ovr: me?.ovr ?? null, num: me?.num ?? null, ...missedOf(me), score, verdict: score >= 45 ? hofVerdict(score) : "Made it to the league", hof: score >= 85 } };
}

// his suspensions (careerCharacter.js incidents) and the game checks they cost him, kept when he retires
// (the player record goes; the retirement page's Time missed reads these)
const missedOf = (me) => ((me?.incidents || []).length || me?.lostPay ? { incidents: (me.incidents || []).map((x) => ({ ...x })), lostPay: me.lostPay || 0 } : {});

// ---------- the farewell press conference ----------
// the club that signed him out of rehab (careerCut.js): kept on the career when he signs; a career that
// signed before it was kept finds it in his log, the first club he signed with after his rehab year
export function rehabClub(career) {
  if (career?.rehab?.club) return career.rehab.club;
  const y = career?.rehab?.yr ?? career?.character?.rehab; if (typeof y !== "number") return null;
  const e = (career.log || []).find((l) => l.yr > y && /^Signed with the /.test(l.text || ""));
  return e ? e.text.replace(/^Signed with the /, "") : null;
}
// What he can say, from how his career went: the rings (or the one that got away), his clubs, and the people.
export function presserLines(career, champs = []) {
  const ss = career.seasons || [], n = ss.length, rings = ringYears(career, champs).length, R = career.retired || {};
  const clubs = []; for (const s of ss) { const k = s.ti ?? s.team; if (k != null && !clubs.includes(k)) clubs.push(k); }
  const first = [
    rings >= 2 ? `Every one of those ${rings} rings. We built something that lasts.` : rings === 1 ? "Holding up that trophy. Nothing in this game beats it." : "I'd trade every stat for one ring. That's the one that got away.",
    clubs.length > 1 ? `Every locker room I was part of. ${clubs.length} clubs, and brothers in every one.` : `${n} year${n === 1 ? "" : "s"} in one uniform. I never wanted to wear another.`,
    "The fans. Every Sunday, every road game, every time you chanted my name. Thank you.",
  ];
  // back from rehab: the club that signed him when he came out gets its thanks
  const rb = rehabClub(career);
  if (rb) first.push(`The ${rb}. They signed me out of rehab when nobody knew what I had left. I owe them my second career. Thank you.`);
  const second = ["Family first. I've missed a lot of birthdays on Sundays.", "Coaching, some day. I want to give back to this game.", R.hof || (R.score || 0) >= 85 ? "Waiting by the phone for a call from Canton." : "Golf. A lot of golf."];
  return { q: [`${n} season${n === 1 ? "" : "s"}. What will you remember most?`, "What's next for you?"], a: [first, second] };
}
