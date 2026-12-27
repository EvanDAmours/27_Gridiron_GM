import test from "node:test";
import assert from "node:assert/strict";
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
  assert.equal(xpToNext(1), 100); assert.equal(xpToNext(2), 125);
  const c = addXP({ level: 1, xp: 0 }, 230);
  assert.equal(c.level, 3); assert.equal(c.xp, 5); assert.equal(c.ups, 2); assert.equal(c.total, 230);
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

test("the depth chart: where he stands at his spot", () => {
  const roster = [{ id: "a", pos: "WR", ovr: 85 }, { id: "b", pos: "WR", ovr: 80 }, { id: "c", pos: "WR", ovr: 75 }, { id: "me", pos: "WR", ovr: 70 }, { id: "q", pos: "QB", ovr: 90 }];
  const d = depthSpot(roster, "me", "WR");
  assert.equal(d.rank, 4); assert.equal(d.starter, false); assert.equal(d.ahead.id, "c");
  const e = depthSpot([{ id: "x", pos: "DL", mpos: "EDGE", ovr: 70 }, { id: "y", pos: "DL", mpos: "DT", ovr: 90 }, { id: "me", pos: "DL", mpos: "EDGE", ovr: 65 }], "me", "DE");
  assert.equal(e.rank, 2); assert.equal(e.starter, true, "the DT doesn't count against an edge rusher");
  assert.equal(Object.keys(CAREER_POS).length, 6);
});
