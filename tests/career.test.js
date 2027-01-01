import test from "node:test";
import assert from "node:assert/strict";
import { presserLines, rehabClub } from "../src/career.js";
import { draftSpot, careerize, gameXP, addXP, xpToNext, ovrAfter, agePenalty, honorsFor, hofScore, hofVerdict, newMilestones, newCareer, depthSpot, careerTotals, CAREER_POS, careerKey, rookieSalary } from "../src/career.js";

const seeded = (s) => () => ((s = (s * 16807) % 2147483647) / 2147483647);

test("the draft sends him somewhere, later rounds more often, the rating matching the round", () => {
  const R = seeded(7), rounds = Array(8).fill(0);
  for (let i = 0; i < 2000; i++) { const d = draftSpot(R); rounds[d.rd]++; assert.ok(d.team >= 0 && d.team < 32); assert.ok(d.num >= 1 && d.num <= 32); assert.equal(d.overall, (d.rd - 1) * 32 + d.num); assert.ok(d.ovr >= 52 && d.ovr <= 68, `ovr ${d.ovr}`); }
  assert.ok(rounds[1] < rounds[5], "first-rounders are rarer than fifth-rounders");
});

test("careerize makes him a rookie at his spot, an edge rusher a DL on the outside", () => {
  const de = careerize({ id: "x", name: "Gen", pos: "LB", ovr: 70 }, { name: "Sam Hill", key: "DE", ovr: 60, yr: 2026, spot: { rd: 3, num: 5, overall: 69 } });
  assert.equal(de.pos, "DL"); assert.equal(de.mpos, "EDGE"); assert.equal(de.name, "Sam Hill"); assert.equal(de.ovr, 60); assert.equal(de.age, 21); assert.ok(de.career);
  assert.equal(de.draftPk, 69); assert.equal(de.cy, 2030); assert.equal(careerKey(de), "DE");
  assert.ok(rookieSalary(1) > rookieSalary(200));
});

test("XP comes from the stat line, with playing, starting, winning and the playoffs on top", () => {
  const qb = gameXP("QB", { passYds: 300, passTD: 3, passInt: 1, comp: 24 }, { started: true, won: true });
  assert.equal(qb, Math.round(30 + 60 - 10 + 12 + 10 + 15 + 15));
  assert.equal(gameXP("QB", { passYds: 300, passTD: 3, passInt: 1, comp: 24 }, { started: true, won: true, playoff: true }), Math.round(qb * 1.5));
  assert.ok(gameXP("DL", { sacks: 2, tkl: 4, tfl: 2 }) > gameXP("DL", { tkl: 4 }));
  assert.ok(gameXP("QB", { passInt: 5 }, { played: true }) >= 0, "never negative");
  assert.equal(gameXP("WR", {}, { played: false }), 0);
});

test("levels cost more each time, a point of OVR each, never past 99", () => {
  assert.equal(xpToNext(1), 100); assert.equal(xpToNext(2), 120); assert.equal(xpToNext(40), 450, "capped");
  const c = addXP({ level: 1, xp: 0 }, 230);
  assert.equal(c.level, 3); assert.equal(c.xp, 10); assert.equal(c.ups, 2); assert.equal(c.total, 230);
  assert.equal(ovrAfter(98, 3), 99);
});

test("the body takes something back from 30 on", () => {
  assert.equal(agePenalty(25, () => 0), 0);
  assert.ok(agePenalty(31, () => 0.9) < 0);
  assert.ok(agePenalty(36, () => 0.9) < agePenalty(31, () => 0.9));
});

test("honors read from a season's awards", () => {
  const aw = { mvp: { pid: "me" }, dpoy: { pid: "x" }, honors: { ap1: [{ pid: "me" }], ap2: [], pb: { AFC: [{ pid: "me" }], NFC: [] } } };
  assert.deepEqual(honorsFor("me", aw), ["mvp", "ap1", "pb"]);
  assert.deepEqual(honorsFor("nobody", aw), []);
});

test("the Hall of Fame case: honors, production, longevity", () => {
  const great = { key: "QB", seasons: Array.from({ length: 15 }, (_, i) => ({ yr: 2026 + i, line: { passYds: 4200, passTD: 30 }, honors: i % 3 === 0 ? ["mvp", "ap1", "pb"] : ["pb"], ring: i === 4 || i === 9 })) };
  const journeyman = { key: "QB", seasons: Array.from({ length: 6 }, (_, i) => ({ yr: 2026 + i, line: { passYds: 1200, passTD: 6 }, honors: [] })) };
  assert.ok(hofScore(great) >= 100, `great ${hofScore(great)}`);
  assert.ok(hofScore(journeyman) < 45, `journeyman ${hofScore(journeyman)}`);
  assert.equal(hofVerdict(120), "First-ballot Hall of Famer");
  assert.equal(careerTotals(great.seasons).passYds, 63000);
});

test("milestones are earned once", () => {
  const c = { ...newCareer({ name: "A", key: "RB", pid: "me", yr: 2026 }), level: 11, seasons: [{ line: { gp: 17, gs: 10, rushYds: 5200 } }] };
  const got = newMilestones(c, { ovr: 82 });
  for (const id of ["debut", "starter", "lvl10", "ovr80", "rush5k"]) assert.ok(got.includes(id), id);
  assert.ok(!got.includes("rush10k"));
  const again = newMilestones({ ...c, milestones: Object.fromEntries(got.map((id) => [id, 2030])) }, { ovr: 82 });
  assert.deepEqual(again, []);
});

test("milestone moments: firsts, big seasons, and this season counts as it goes", () => {
  const c = { ...newCareer({ name: "A", key: "WR", pid: "me", yr: 2026 }), seasons: [{ yr: 2026, line: { gp: 17, rec: 60, recYds: 820, recTD: 4 } }] };
  const got = newMilestones(c, { ovr: 70 });
  assert.ok(got.includes("td1") && !got.includes("rec1k") && !got.includes("sack1"));
  // a 1,000-yard season: one season's line, not two added up
  const two = { ...c, seasons: [...c.seasons, { yr: 2027, line: { gp: 17, recYds: 900 } }] };
  assert.ok(!newMilestones(two, {}).includes("rec1k"));
  assert.ok(newMilestones(two, {}, { gp: 12, recYds: 1004 }).includes("rec1k"), "this season's line, as it goes");
  assert.ok(newCareer({ name: "B", key: "QB", pid: "x", yr: 2026 }).msV === 1, "a new career's moments show");
});

test("the farewell press conference: answers from how his career went", () => {
  const base = { ...newCareer({ name: "A", key: "RB", pid: "me", yr: 2026 }), retired: { yr: 2030, score: 50 } };
  const champ = presserLines({ ...base, seasons: [{ yr: 2026, ti: 3, ring: true }, { yr: 2027, ti: 3, ring: true }, { yr: 2028, ti: 9 }] });
  assert.match(champ.a[0][0], /2 rings/);
  assert.match(champ.a[0][1], /2 clubs/);
  const none = presserLines({ ...base, seasons: [{ yr: 2026, ti: 3 }] });
  assert.match(none.a[0][0], /got away/);
  assert.match(none.a[0][1], /one uniform/);
  assert.equal(none.q.length, 2);
  assert.equal(none.a[1].length, 3);
});

test("the farewell press conference: back from rehab, he can thank the club that signed him", () => {
  const base = { ...newCareer({ name: "A", key: "QB", pid: "me", yr: 2026 }), retired: { yr: 2036, score: 50 }, seasons: [{ yr: 2026, ti: 6 }, { yr: 2032, ti: 20 }] };
  assert.equal(presserLines(base).a[0].length, 3, "no rehab, no thank-you");
  assert.match(presserLines({ ...base, rehab: { yr: 2031, ti: 20, club: "Pittsburgh Steelers" } }).a[0][3], /Pittsburgh Steelers.*rehab.*Thank you/);
  // a career that signed before the club was kept: the first club in his log after the rehab year
  const old = { ...base, character: { rehab: 2031 }, log: [{ yr: 2026, text: "Signed with the Cleveland Browns" }, { yr: 2032, text: "Signed with the Seattle Seahawks" }, { yr: 2034, text: "Signed with the Denver Broncos" }] };
  assert.equal(rehabClub(old), "Seattle Seahawks");
});

test("the depth chart: where he stands at his spot", () => {
  const roster = [{ id: "a", pos: "WR", ovr: 85 }, { id: "b", pos: "WR", ovr: 80 }, { id: "c", pos: "WR", ovr: 75 }, { id: "x", pos: "WR", ovr: 72 }, { id: "me", pos: "WR", ovr: 70 }, { id: "q", pos: "QB", ovr: 90 }];
  const d = depthSpot(roster, "me", "WR");
  assert.equal(d.rank, 4, "first off the bench, ahead of a better backup"); assert.equal(d.starter, false); assert.equal(d.ahead.id, "c");
  assert.equal(Object.keys(CAREER_POS).length, 6);
});

test("careerTick: XP from what's new since the last look, practice for every club game, the season booked when the year turns", async () => {
  const { careerTick } = await import("../src/career.js");
  const c0 = newCareer({ name: "A", key: "WR", pid: "me", yr: 2026 });
  const p = { id: "me", pos: "WR", ovr: 60, ss: { gp: 1, gs: 1, rec: 5, recYds: 80, recTD: 1 } };
  const t1 = careerTick(c0, p, { w: 1, l: 0 }, 3, 2026);
  assert.equal(t1.xp, 20 + 16 + 20 + 10 + 15 + 15 + 10, "the game plus a week of practice as a starter");
  assert.equal(careerTick(t1.career, p, { w: 1, l: 0 }, 3, 2026), null, "nothing new, nothing earned");
  const p2 = { ...p, ss: { gp: 1, gs: 1, rec: 5, recYds: 80, recTD: 1 } };
  const t2 = careerTick(t1.career, p2, { w: 1, l: 1 }, 3, 2026);
  assert.equal(t2.xp, 10, "inactive for a game: practice only");
  const p3 = { id: "me", pos: "WR", ovr: 64, ss: {} };
  const t3 = careerTick(t2.career, p3, { w: 0, l: 0 }, 3, 2027, { awards: [{ yr: 2026, champ: 3, honors: { pb: { AFC: [{ pid: "me" }], NFC: [] } } }] });
  assert.equal(t3.closed.yr, 2026); assert.ok(t3.closed.ring); assert.deepEqual(t3.closed.honors, ["pb"]);
  assert.equal(t3.closed.bonus, 80 + 300);
  assert.equal(t3.career.seasons.length, 1); assert.equal(t3.career.seasons[0].line.recYds, 80);
  assert.equal(t3.career.total, t1.xp + 10 + 380);
});

test("a ring only for the run he was part of: joining the champion after its regular season earns none", async () => {
  const { careerTick, ringYears, lateRings } = await import("../src/career.js");
  const aw = [{ yr: 2032, champ: 20 }];
  const c0 = { ...newCareer({ name: "A", key: "QB", pid: "me", yr: 2026 }), snap: { yr: 2032, ti: 6, ss: { gp: 4 }, pss: {}, tg: 10, w: 5, lost: 0 } };
  const p = { id: "me", pos: "QB", ovr: 80, ss: { gp: 4 }, pss: {} };
  // signed by the champion in Super Bowl week (its 17 games played)
  const late = careerTick(c0, p, { w: 13, l: 4 }, 20, 2032);
  assert.equal(late.career.snap.late, true);
  assert.deepEqual(ringYears(late.career, [], 2032), [], "no ring in the live count either");
  const next = careerTick(late.career, { ...p, ss: {} }, { w: 0, l: 0 }, 20, 2033, { awards: aw });
  assert.equal(next.closed.ring, false); assert.equal(next.closed.late, true);
  assert.deepEqual(ringYears(next.career, [{ yr: 2032, ti: 20 }]), [], "the champions list doesn't hand it back");
  assert.equal(next.career.snap.late, undefined, "a new season with them: he's part of it");
  // traded there at the deadline: his run too
  const mid = careerTick(c0, p, { w: 7, l: 3 }, 20, 2032);
  assert.equal(mid.career.snap.late, undefined);
  assert.equal(careerTick(mid.career, { ...p, ss: {} }, { w: 0, l: 0 }, 20, 2033, { awards: aw }).closed.ring, true);
  // his club wins it all, then he signs elsewhere before the year turns: the ring stays his
  const full = { ...c0, snap: { yr: 2032, ti: 6, ss: { gp: 17 }, pss: { gp: 3 }, tg: 17, w: 12, lost: 0 } };
  const gone = careerTick(full, { ...p, ss: { gp: 17 }, pss: { gp: 3 } }, { w: 9, l: 8 }, 20, 2032);
  assert.equal(gone.career.snap.ti, 6); assert.equal(gone.career.snap.now, 20); assert.equal(gone.career.snap.late, undefined);
  assert.equal(careerTick(gone.career, { ...p, ss: { gp: 17 }, pss: { gp: 3 } }, { w: 9, l: 8 }, 20, 2032), null, "settled: nothing new each look");
  const won = careerTick(gone.career, { ...p, ss: {} }, { w: 0, l: 0 }, 20, 2033, { awards: [{ yr: 2032, champ: 6 }] });
  assert.equal(won.closed.ti, 6); assert.equal(won.closed.ring, true);
  // an old save: the ring he got by signing in Super Bowl week comes off
  const old = { ...c0, snap: null, seasons: [{ yr: 2032, ti: 20, ring: true }], news: [{ yr: 2032, wk: 18, sp: "playoffs", text: "A signs with the Pittsburgh Steelers: 1 yr, $5M a year" }] };
  const fx = lateRings(old, (i) => (i === 20 ? "Pittsburgh Steelers" : "Other"));
  assert.equal(fx.seasons[0].ring, false); assert.deepEqual(ringYears(fx, [{ yr: 2032, ti: 20 }]), []);
  const kept = lateRings({ ...old, news: [{ yr: 2031, wk: 0, sp: "freeagency", text: "A signs with the Pittsburgh Steelers: 1 yr" }] }, () => "Pittsburgh Steelers");
  assert.equal(kept.seasons[0].ring, true, "signed the off-season before: his ring");
  assert.equal(lateRings({ ...old, news: [{ yr: 2032, sp: "freeagency", text: "A re-signs with the Pittsburgh Steelers: 3 yrs" }] }, () => "Pittsburgh Steelers").seasons[0].ring, true, "re-signing with his champions isn't joining late");
});

test("careerDepth: never deeper than first off the bench, a starter once he's better", async () => {
  const { careerDepth } = await import("../src/career.js");
  const wr = (id, ovr) => ({ id, pos: "WR", ovr });
  const roster = [wr("a", 85), wr("b", 80), wr("c", 78), wr("d", 74), wr("e", 72), wr("f", 70), wr("me", 66)];
  assert.equal(careerDepth(roster, "me", "WR").WR.indexOf("me"), 3, "WR4: first off the bench");
  const better = roster.map((p) => (p.id === "me" ? { ...p, ovr: 79 } : p));
  assert.equal(careerDepth(better, "me", "WR").WR.indexOf("me"), 2, "past the WR3: he starts");
  const hurt = roster.map((p) => (p.id === "me" ? { ...p, injured: true } : p));
  assert.deepEqual(careerDepth(hurt, "me", "WR", { QB: ["q"] }), { QB: ["q"] });
});

test("coach trust: it moves his spot, an edge rusher only ever takes an end's spot, and his role follows", async () => {
  const { careerDepth, careerRole, trustFromGames, startTrust } = await import("../src/career.js");
  const wr = (id, ovr) => ({ id, pos: "WR", ovr });
  const roster = [wr("a", 85), wr("b", 80), wr("c", 72), wr("d", 70), wr("me", 66)];
  assert.equal(careerDepth(roster, "me", "WR", {}, { trust: 50 }).WR.indexOf("me"), 3, "first off the bench");
  assert.equal(careerDepth(roster, "me", "WR", {}, { trust: 90 }).WR.indexOf("me"), 2, "trusted: WR3 over a 72");
  assert.equal(careerRole(roster, "me", "WR", {}, 90).role, "starter");
  assert.equal(careerRole(roster, "me", "WR", {}, 60).role, "rotation");
  assert.equal(careerRole(roster, "me", "WR", {}, 30).role, "backup");
  assert.equal(careerRole(roster, "me", "WR", {}, 30).share, 0.25);
  const dl = (id, ovr, mpos) => ({ id, pos: "DL", ovr, mpos });
  const line = [dl("le", 80, "EDGE"), dl("dt1", 85, "DT"), dl("dt2", 82, "DT"), dl("re", 70, "EDGE"), dl("b1", 66, "EDGE"), dl("me", 64, "EDGE")];
  const won = careerDepth(line, "me", "DE", { DL: ["le", "dt1", "dt2", "re", "b1"] }, { trust: 90 }).DL;
  assert.equal(won.indexOf("me"), 3, "the weaker end's spot"); assert.equal(won[4], "re");
  assert.equal(careerDepth(line, "me", "DE", { DL: ["le", "dt1", "dt2", "re", "b1"] }, { trust: 40 }).DL.indexOf("me"), 4, "first behind the four");
  assert.ok(trustFromGames("WR", { rec: 7, recYds: 110, recTD: 1 }, 1, 1, false) > 4, "a big game earns it");
  assert.ok(trustFromGames("WR", { rec: 0 }, 1, 1, true) < -3, "a starter's empty game costs it");
  assert.ok(startTrust({ rd: 1 }) > startTrust({ rd: 7 }) && startTrust({ undrafted: true }) < startTrust({ rd: 7 }));
});

test("skill points buy position skills (dearer at the top), traits unlock every five levels", async () => {
  const { spendPoint, pickTrait, traitSlots, traitWin, pointsOf, skillCost, newCareer: nc } = await import("../src/career.js");
  const c = nc({ name: "A B", key: "WR", pid: "me", yr: 2026, spot: { rd: 2 } }), p = { id: "me", posAttrs: { catching: 70, routeRun: 91 } };
  assert.equal(pointsOf(c), 3, "a rookie starts with three");
  const r = spendPoint(c, p, "catching"); assert.equal(r.posAttrs.catching, 71); assert.equal(r.career.points, 2); assert.equal(r.career.spent.catching, 1);
  assert.equal(skillCost(91), 2); assert.equal(spendPoint({ ...c, points: 1 }, p, "routeRun"), null, "two points past 85");
  assert.equal(spendPoint(c, p, "nope"), null);
  assert.equal(pointsOf({ level: 6 }), 13, "an old save gets what its levels earned");
  assert.equal(traitSlots(c), 0); assert.equal(pickTrait(c, p, "hands"), null);
  const c5 = { ...c, level: 5 }; assert.equal(traitSlots(c5), 1);
  const t = pickTrait(c5, p, "hands"); assert.deepEqual(t.career.traits, ["hands"]); assert.equal(t.posAttrs.catching, 72);
  assert.equal(traitSlots(t.career), 0); assert.equal(pickTrait(t.career, p, "routes"), null, "one trait a slot");
  assert.equal(traitWin("WR", ["hands"], "catch"), 1.25); assert.equal(traitWin("WR", [], "catch"), 1); assert.equal(traitWin("DE", ["getoff"], "getoff"), 1.3);
});

test("the business side: offers when his deal is up, trade suitors, retirement into the book", async () => {
  const { contractOffers, tradeSuitors, canRetire, mustRetire, retireCareer, marketPay, NEW_CLUB_TRUST } = await import("../src/career.js");
  const mk = (id, ovr, extra = {}) => ({ id, name: `P${id}`, pos: "WR", ovr, age: 25, ...extra });
  const teams = [{ roster: [mk("a", 90), mk("b", 85), mk("c", 80), mk("me", 70)] }, { roster: [mk("d", 90), mk("e", 60)] }, { roster: [mk("f", 75)] }, { roster: [] }];
  const c = { key: "WR", pid: "me", trust: 50, seasons: [] }, me = teams[0].roster[3], R = seeded(3);
  const o = contractOffers(c, me, teams, 0, R);
  assert.equal(o.length, 4); assert.ok(o[0].own && o[0].ti === 0); assert.equal(o[0].role, "backup"); assert.equal(o[0].ahead, "Pc");
  assert.ok(o.slice(1).every((x) => x.ti !== 0 && x.yrs >= 1 && x.sal >= 0.8));
  assert.equal(o.find((x) => x.ti === 3)?.role ?? "starter", "starter", "an empty room starts him");
  assert.equal(contractOffers({ ...c, trust: 10 }, me, teams, 0, R)[0].own, false, "no offer from a club that's lost faith");
  assert.ok(marketPay("QB", 95) > marketPay("WR", 95) && marketPay("WR", 95) > marketPay("WR", 70));
  const s = tradeSuitors(c, me, teams, 0, R); assert.equal(s.length, 2, "a club with nobody at his spot to send back can't deal"); const sd = s.find((x) => x.ti === 1); if (sd) assert.equal(sd.back.id, "e", "the man nearest his rating comes back");
  const vet = { ...c, seasons: [{ yr: 2026, line: { gp: 17, recYds: 900 } }] };
  assert.ok(canRetire(vet, "combine")); assert.ok(canRetire(vet, "regular"), "any time, mid-season too"); assert.ok(canRetire(c, "playoffs")); assert.ok(!canRetire({ ...vet, retired: { yr: 2027 } }, "combine")); assert.ok(mustRetire(vet, 38)); assert.ok(!mustRetire(vet, 33));
  const done = retireCareer({ ...vet, snap: { yr: 2027, ti: 0, ss: { gp: 16, recYds: 1000 }, pss: {} } }, me, 2027, "GB", []);
  assert.equal(done.seasons.length, 2, "the last season goes into the book"); assert.equal(done.retired.team, "GB"); assert.ok(done.retired.verdict); assert.equal(NEW_CLUB_TRUST, 45);
});

test("trade requests take leverage; a poor, overpaid player ends up on the block and the GM moves him", async () => {
  const { tradeAsk, gmTradeCheck, overpaid, withNews } = await import("../src/career.js");
  const vet = { key: "WR", pid: "me", trust: 50, seasons: [{ yr: 2026, line: { gp: 17 } }] }, rookie = { ...vet, seasons: [] };
  assert.equal(tradeAsk(rookie, { ovr: 85 }, 2027, "regular", 3, 8).ok, false, "a rookie can't ask");
  assert.match(tradeAsk(vet, { ovr: 70 }, 2027, "regular", 3, 8).why, /75/, "nor a low-rated player");
  assert.deepEqual(tradeAsk(vet, { ovr: 80 }, 2027, "regular", 3, 8), { ok: true, choose: false }, "80: the front office decides");
  assert.equal(tradeAsk(vet, { ovr: 92 }, 2027, "regular", 3, 8).choose, true, "90+: he picks");
  assert.equal(tradeAsk(vet, { ovr: 92 }, 2027, "playoffs", 0, 8).ok, false); assert.equal(tradeAsk({ ...vet, tradeYr: 2027 }, { ovr: 92 }, 2027, "regular", 1, 8).ok, false);
  const me = { name: "Jace", ovr: 70, salary: 12 }; assert.ok(overpaid("WR", me)); assert.ok(!overpaid("WR", { ovr: 90, salary: 12 }));
  const always = () => 0, never = () => 0.99, at = { sp: "regular", wk: 3, deadlineWk: 8 };
  let c = { ...vet, trust: 25 }, r = gmTradeCheck(c, me, "Packers", { ...at, rand: always });
  assert.equal(r.patch.heat, 2); assert.match(r.news[0], /taken calls/); assert.equal(r.trade, null, "a rumour first");
  c = { ...c, heat: 2 }; r = gmTradeCheck(c, me, "Packers", { ...at, rand: always }); assert.equal(r.patch.heat, 4); assert.match(r.news[0], /shopping/); assert.equal(r.trade, null, "then the block");
  c = { ...c, heat: 4 }; assert.equal(gmTradeCheck(c, me, "Packers", { ...at, rand: always }).trade, "gm", "then the deal");
  assert.equal(gmTradeCheck(c, me, "Packers", { ...at, wk: 9, rand: always }).trade, null, "not past the deadline");
  assert.equal(gmTradeCheck({ ...c, trust: 60 }, me, "Packers", { ...at, rand: always }).patch.heat, 3, "playing well cools it");
  assert.equal(gmTradeCheck({ ...vet, trust: 60 }, me, "Packers", { ...at, rand: always }).patch.heat, 0, "a man playing well is safe");
  assert.equal(gmTradeCheck({ ...rookie, trust: 10 }, me, "Packers", { ...at, rand: always }).trade, null, "a rookie is left alone");
  const req = { ...vet, tradeReq: { yr: 2027 } };
  assert.equal(gmTradeCheck(req, { ...me, ovr: 80 }, "Packers", { ...at, rand: always }).trade, "req"); assert.equal(gmTradeCheck(req, { ...me, ovr: 80 }, "Packers", { ...at, rand: never }).trade, null);
  r = gmTradeCheck(req, me, "Packers", { ...at, wk: 9, rand: always }); assert.equal(r.patch.tradeReq, null); assert.match(r.news[0], /deadline/);
  assert.equal(withNews({}, ["a", "b"], { yr: 1 }).news.length, 2);
});

test("his rookie deal runs four seasons (three undrafted), and its end brings offers or the option", async () => {
  const { rookieDealEnd, dealThrough, rookieDealFix, careerOptionDue } = await import("../src/career.js");
  const me = { draftYr: 2026, draftPk: 100, contract: 1, cy: 2029, ovr: 80 }, c = {};
  assert.equal(rookieDealEnd(me), 2029);
  assert.equal(rookieDealEnd({ draftYr: 2026, draftPk: 0 }), 2028);
  assert.equal(dealThrough({ contract: 1 }, 2028, "draft"), 2029, "after the year's tick, a deal runs a year past yr + contract - 1");
  assert.equal(dealThrough({ contract: 1 }, 2029, "resign"), 2029);
  assert.equal(rookieDealFix(c, me, 2028, "draft"), null, "a deal that ends on time is left alone");
  assert.deepEqual(rookieDealFix(c, { ...me, contract: 2 }, 2029, "draft"), { contract: 0, cy: 2030 }, "an old silent extension: his deal is up now");
  assert.deepEqual(rookieDealFix(c, { ...me, contract: 3 }, 2029, "regular"), { contract: 1, cy: 2029 }, "in season: up at this year's re-sign week");
  assert.equal(rookieDealFix({ dealYr: 2029 }, { ...me, contract: 3 }, 2029, "regular"), null, "a deal he signed himself is his");
  assert.equal(careerOptionDue(c, me, 2029), false, "no option for a fourth-rounder");
  assert.equal(careerOptionDue(c, { ...me, draftPk: 10 }, 2029), true, "a first-round starter: the club picks it up");
  assert.equal(careerOptionDue(c, { ...me, draftPk: 10, ovr: 70 }, 2029), false, "a first-rounder who didn't become a starter hits the market");
  assert.equal(careerOptionDue(c, { ...me, draftPk: 10 }, 2028), false);
});

test("veterans: no levels or skill points from 30, and the decline steepens from 32", async () => {
  const { careerTick, pointsOf } = await import("../src/career.js");
  const c0 = { ...newCareer({ key: "WR", pid: "me", name: "Vet", yr: 2026, spot: { round: 1, pick: 5 } }), level: 10, xp: xpToNext(10) - 1, points: 4 };
  const p = (age) => ({ id: "me", pos: "WR", age, ss: { gp: 1, gs: 1, rec: 9, recYds: 160, recTD: 2 } });
  const young = careerTick(c0, p(29), { w: 1, l: 0 }, 3, 2026);
  assert.ok(young.ups >= 1 && pointsOf(young.career) > 4, "a 29-year-old still levels");
  const old = careerTick(c0, p(30), { w: 1, l: 0 }, 3, 2026);
  assert.equal(old.ups, 0); assert.equal(old.career.level, 10); assert.equal(pointsOf(old.career), 4, "no new points at 30");
  assert.ok(old.career.total > c0.total, "the XP still counts in his total");
  assert.ok(agePenalty(32, () => 0.9) <= -3 && agePenalty(36, () => 0.9) <= -6);
});

test("rings and legacy: rings from the league's champions too, and production drives the legacy", async () => {
  const { ringYears, legacyRating, legacyTier } = await import("../src/career.js");
  const c = { key: "WR", seasons: [{ yr: 2026, ti: 3, ring: true }, { yr: 2027, ti: 3 }, { yr: 2028, ti: 9 }] };
  assert.deepEqual(ringYears(c, [{ yr: 2028, ti: 9 }, { yr: 2027, ti: 5 }]), [2026, 2028]);
  assert.deepEqual(ringYears(c, [], 2029), [2026, 2029], "this season, once won");
  const yrs = (n, line, extra = {}) => Array.from({ length: n }, (_, i) => ({ yr: 2026 + i, ti: 1, ovr: 80 + Math.min(i, 15), line, ...extra }));
  const hof = legacyRating({ key: "WR", seasons: yrs(12, { gp: 17, recYds: 1000, recTD: 7.5 }, { honors: ["pb"] }) });
  const tiny = legacyRating({ key: "WR", seasons: yrs(3, { gp: 4, recYds: 60, recTD: 0 }, { honors: ["mvp", "ap1"] }) });
  assert.ok(hof >= 78 && hof <= 90, `a 12,000-yard WR is near Hall of Fame (${hof})`);
  assert.ok(tiny < 55, `honors alone don't make a legacy (${tiny})`);
  assert.match(legacyTier(96, "QB"), /greatest QBs/);
});

test("the cap rules for him like anyone: offers, trades and a cut", async () => {
  const { contractOffers, tradeSuitors, cutLanding, marketPay } = await import("../src/career.js");
  const mk = (id, ovr, extra = {}) => ({ id, name: `P${id}`, pos: "WR", ovr, age: 26, salary: 5, ...extra });
  const teams = [0, 1, 2, 3, 4].map((i) => ({ i, roster: [mk(`w${i}`, 80, { salary: i === 4 ? 40 : 6 })] }));
  const me = { ...mk("me", 90, { salary: 3 }) }, c = { key: "WR", pid: "me", trust: 70, seasons: [] }, R = seeded(5);
  const want = marketPay("WR", 90);
  const room = (t) => ({ 0: 50, 1: 0.5, 2: want * 2, 3: want * 0.7, 4: 0.3 }[t.i]);
  const o = contractOffers(c, me, teams, 0, R, { room: (t) => room(t) });
  assert.ok(o.every((x) => x.sal <= room(teams[x.ti]) + 1e-9), "nobody offers more than they can fit");
  assert.ok(!o.some((x) => x.ti === 1 || x.ti === 4), "a capped-out club makes no offer");
  assert.ok(o.find((x) => x.ti === 3)?.capped, "a club close to his price offers what it can");
  const broke = contractOffers(c, me, teams, 0, R, { room: (t) => (t.i === 2 ? 2 : 0.1) });
  assert.ok(broke.length >= 1 && broke.every((x) => x.ti === 2 && x.sal <= 2), "with no room anywhere, the roomiest club offers what it has");
  const s = tradeSuitors(c, { ...me, salary: 20 }, teams, 0, R, { room: (t) => room(t) });
  assert.ok(s.every((x) => room(teams[x.ti]) + x.back.salary >= 20), "his new club can take on his salary");
  const land = cutLanding(c, me, teams, 0, { room: (t) => room(t) });
  assert.ok(land && land.ti !== 0 && land.sal <= room(teams[land.ti]));
});

test("injuries that last: worse with age, a long one late can end it, and clubs pay less for a history", async () => {
  const { injuryToll, injuryDiscount, contractOffers } = await import("../src/career.js");
  const avg = (age, wks) => { const R = seeded(11); let s = 0, end = 0; for (let i = 0; i < 400; i++) { const x = injuryToll(age, wks, R); s += x.ovr; end += x.ending ? 1 : 0; } return { ovr: s / 400, end: end / 400 }; };
  assert.equal(injuryToll(34, 3).ovr, 0, "a short one heals clean at any age");
  const young = avg(24, 30), old = avg(34, 30);
  assert.ok(young.ovr >= -2 && young.end === 0, `a torn ACL at 24: ${young.ovr}`);
  assert.ok(old.ovr <= -10, `a torn ACL at 34 takes ten-plus: ${old.ovr}`);
  assert.ok(old.end > 0.3 && old.end < 0.7, `and often ends it: ${old.end}`);
  assert.equal(avg(31, 30).end, 0, "not before 33");
  assert.equal(injuryDiscount({ injHist: [{ yr: 2026, type: "Torn ACL", wks: 30 }] }, 2030).off, 0, "an old injury is forgotten");
  const d = injuryDiscount({ injHist: [{ yr: 2029, type: "Torn ACL", wks: 30 }, { yr: 2030, type: "High ankle sprain", wks: 5 }] }, 2030);
  assert.ok(Math.abs(d.off - 0.17) < 1e-9 && d.yrsOff === 1);
  const mk = (id, ovr) => ({ id, name: `P${id}`, pos: "WR", ovr, age: 27 });
  const teams = [{ roster: [mk("me", 85)] }, { roster: [] }, { roster: [] }, { roster: [] }];
  const c = { key: "WR", pid: "me", trust: 50, seasons: [] }, me = teams[0].roster[0];
  const clean = contractOffers(c, me, teams, 0, seeded(5), { yr: 2030 }), hurt = contractOffers({ ...c, injHist: [{ yr: 2029, type: "Torn ACL", wks: 30 }] }, me, teams, 0, seeded(5), { yr: 2030 });
  assert.ok(hurt[0].sal < clean[0].sal * 0.9, "his own club pays less after a torn ACL");
  assert.ok(hurt.every((o) => o.yrs <= 3), "and nobody goes past three years");
  assert.match(clean.why[0], /Market price for an 85 OVR WR/);
  assert.ok(hurt.why.some((l) => /torn ACL in 2029.*12% off and keep the deal short/.test(l)), hurt.why.join(" | "));
});

test("a holdout is pitched by his agent in camp, only with a case, once a year", async () => {
  const { holdoutPitch, holdoutResult, agentOf, AGENTS } = await import("../src/career.js");
  const c = { key: "WR", name: "Dre Maddox", trust: 50 }, star = { ovr: 88, contract: 1, salary: 1.2 };
  assert.equal(holdoutPitch(c, star, 2028, "preseason", "starter").why, "pay", "an underpaid star in his contract year");
  assert.equal(holdoutPitch(c, star, 2028, "regular", "starter"), null, "only in camp");
  assert.equal(holdoutPitch({ ...c, holdYr: 2028 }, star, 2028, "preseason", "starter"), null, "once a year");
  assert.equal(holdoutPitch(c, { ...star, contract: 3 }, 2028, "preseason", "starter"), null, "not with years left on the deal");
  assert.equal(holdoutPitch(c, { ...star, salary: 30 }, 2028, "preseason", "starter"), null, "not when he's paid");
  assert.equal(holdoutPitch(c, { ovr: 81, contract: 3, salary: 5 }, 2028, "preseason", "rotation").why, "role", "a good player kept off the field");
  assert.equal(holdoutPitch(c, { ovr: 75, contract: 3, salary: 5 }, 2028, "preseason", "backup"), null);
  assert.equal(holdoutPitch(c, { ...star, injured: true }, 2028, "preseason", "starter"), null);
  assert.ok(AGENTS.includes(agentOf(c)) && agentOf(c) === agentOf({ ...c }), "the same agent every call");
  const R = seeded(9); let ok = 0;
  for (let i = 0; i < 200; i++) { const r = holdoutResult(c, star, "pay", R); if (r.ok) { ok++; assert.ok(r.deal.yrs >= 3 && r.deal.sal > 10 && r.wks === 0); } else assert.ok(r.wks >= 2 && r.wks <= 4 && r.trust === 38); }
  assert.ok(ok > 60 && ok < 140, `about half get paid: ${ok}`);
  const role = holdoutResult({ ...c, trust: 90 }, { ovr: 95 }, "role", () => 0);
  assert.ok(role.ok && role.trust >= 70 && role.deal === null);
});
