import test from "node:test";
import assert from "node:assert/strict";
import { releaseOffers, freeAgentRecord } from "../src/careerRelease.js";
import { newCareer } from "../src/career.js";
import { cutCheck } from "../src/careerDurability.js";
import { capCompliance, openFreeAgency } from "../src/offseason.js";

const qb = (id, ovr, extra = {}) => ({ id, name: `QB ${id}`, pos: "QB", ovr, age: 27, salary: 1, contract: 2, ...extra });
const club = (ab, ovrs) => ({ ab, roster: ovrs.map((o, i) => qb(`${ab}${i}`, o)) });
const seeded = () => { let s = 7; return () => ((s = (s * 16807) % 2147483647) / 2147483647); };

test("released: offers from the clubs that want him, never his old club, and you choose", () => {
  const c = { ...newCareer({ name: "Von Witten", key: "QB", pid: "me", yr: 2026 }), trust: 60 };
  const me = qb("me", 80, { age: 29, career: true });
  const teams = [club("SEA", [85]), club("DET", [70]), club("LAC", [90, 72]), club("NYJ", [65])];
  const o = releaseOffers(c, me, teams, 0, { room: () => 40, min: 0.8, yr: 2033, rand: seeded() });
  assert.ok(o.length >= 1 && o.length <= 3);
  assert.ok(o.every((x) => x.ti !== 0 && !x.own), "not the club that let him go");
  assert.ok(o.every((x) => x.sal > 0 && x.yrs >= 1 && x.role), "each with a price, years and a role");
  assert.ok(Array.isArray(o.why));
  // nobody calls (the injuries): the best fit still does, so there's a choice to make
  const none = releaseOffers(c, me, teams, 0, { room: () => 40, min: 0.8, yr: 2033, rand: seeded(), keep: () => false });
  assert.equal(none.length, 1);
  assert.notEqual(none[0].ti, 0);
  const K = freeAgentRecord({ ...me, salary: 12, contract: 1, cutFor: "derailed" }, 0, { yr: 2033, sp: "preseason" });
  assert.equal(K.list, null); assert.equal(K.p.salary, 0); assert.equal(K.p.cutFor, undefined); assert.equal(K.from, 0);
});

test("released after a poor year: a big salary for a man who doesn't start", () => {
  const c = { ...newCareer({ name: "A", key: "QB", pid: "me", yr: 2026 }), trust: 50 };
  const me = { ovr: 79, salary: 12.11, contract: 1, age: 28 };
  const k = cutCheck(c, me, { role: "backup", yr: 2032, mkt: 6, rand: () => 0 });
  assert.equal(k.cut, true); assert.equal(k.pay, true); assert.match(k.why[0], /12\.1M a year for a backup/);
  assert.equal(cutCheck(c, me, { role: "starter", yr: 2032, mkt: 6, rand: () => 0 }).cut, false, "the starter stays");
  assert.equal(cutCheck(c, { ...me, salary: 7 }, { role: "backup", yr: 2032, mkt: 6, rand: () => 0 }).pay, undefined, "paid about right: no");
});

test("AI cap cuts never take the Career Mode player: his club's call on him is his story's", () => {
  const me = qb("me", 60, { career: true, salary: 30, age: 33 });
  const t = { ab: "SEA", roster: [me, ...Array.from({ length: 52 }, (_, i) => qb(`x${i}`, 70 + (i % 20), { salary: 5 }))] };
  const pool = [];
  capCompliance([t], pool, -1, { capSpace: (x) => 100 - x.roster.reduce((s, p) => s + (p.salary || 0), 0), yr: 2033 });
  assert.ok(t.roster.some((p) => p.id === "me"), "still on the roster");
  assert.ok(!pool.some((p) => p.id === "me"));
});

test("his deal runs out: no club re-signs him for you, and his own club can offer on the card", () => {
  const me = qb("me", 88, { career: true, contract: 1, salary: 5, age: 27 });
  const t = { ab: "PIT", roster: [me, ...Array.from({ length: 45 }, (_, i) => qb(`p${i}`, 60, { pos: i % 2 ? "WR" : "LB", contract: 3 }))] };
  for (let k = 0; k < 20; k++) {
    const r = openFreeAgency([JSON.parse(JSON.stringify(t))], -1, 2033, () => 0.01);
    assert.ok(!r.teams[0].roster.some((p) => p.id === "me"), "not re-signed, optioned or tagged by the AI");
    assert.ok(r.pool.some((p) => p.id === "me"), "he's a free agent: the offers card picks it up");
  }
  const c = { ...newCareer({ name: "A", key: "QB", pid: "me", yr: 2026 }), trust: 70 };
  const o = releaseOffers(c, me, [club("PIT", [60]), club("DET", [70]), club("NYJ", [65])], 0, { room: () => 40, yr: 2033, rand: seeded(), own: true });
  assert.ok(o.some((x) => x.own && x.ti === 0), "his club's offer is there");
  assert.ok(!releaseOffers(c, me, [club("PIT", [60]), club("DET", [70])], 0, { room: () => 40, yr: 2033, rand: seeded() }).some((x) => x.ti === 0), "a release: not the club that cut him");
});
