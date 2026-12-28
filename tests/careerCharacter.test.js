// Career Mode character: rolled once, then off-field trouble week by week (careerCharacter.js), and his pay.
import test from "node:test";
import assert from "node:assert/strict";
import { rollCharacter, characterWeek, characterTags, isClean, birthOf, DRUGS, PRONE_CAP } from "../src/careerCharacter.js";
import { careerTick, newCareer, ovrAfter, retireCareer } from "../src/career.js";

const seq = (...xs) => { let i = 0; return () => (i < xs.length ? xs[i++] : 0.99); };
const T = { city: "Houston", name: "Texans" };
const guy = (character, extra = {}) => ({ id: "c1", name: "Dre Maddox", pos: "QB", age: 24, salary: 1.7, career: true, character, ...extra });

test("most players roll a clean record; each trait shows up sometimes", () => {
  let r = 1; const rand = () => ((r = (r * 16807) % 2147483647) / 2147483647);
  const n = 4000, rolls = Array.from({ length: n }, () => rollCharacter(rand));
  const share = (f) => rolls.filter(f).length / n;
  assert.ok(share(isClean) > 0.5, "clean is the most common");
  for (const [k, lo, hi] of [["prone", 0.12, 0.24], ["drug", 0.09, 0.19], ["felon", 0.06, 0.14]]) { const s = share((c) => !!c[k]); assert.ok(s > lo && s < hi, `${k}: ${s}`); }
  assert.ok(rolls.every((c) => !c.drug || DRUGS[c.drug]), "a known drug");
  assert.equal(characterTags({}).length, 0); assert.equal(characterTags({ prone: true, drug: "heroin", felon: true }).length, 3);
});

test("failed tests: a suspension that grows each time, and the third gets him released", () => {
  const p = guy({ drug: "marijuana" });
  // (no overdose roll for marijuana: od 0 means the first draw is the test)
  const e1 = characterWeek(p, T, { yr: 2026, wk: 3, rand: seq(0.99, 0.0, 0.0) });
  assert.equal(e1.k, "drug"); assert.ok(p.suspended && p.suspWksLeft >= 1); assert.ok(!e1.release);
  assert.equal(characterWeek(p, T, { yr: 2026, wk: 4, rand: seq(0.0, 0.0) }), null, "nothing new while he's serving it");
  p.suspended = false; p.suspWksLeft = null;
  const e2 = characterWeek(p, T, { yr: 2026, wk: 8, rand: seq(0.99, 0.0, 0.99) });
  assert.ok(e2.wks >= e1.wks, "longer the second time"); assert.ok(!e2.release);
  p.suspended = false; p.suspWksLeft = null;
  const e3 = characterWeek(p, T, { yr: 2026, wk: 12, rand: seq(0.99, 0.0, 0.99) });
  assert.ok(e3.release, "three strikes"); assert.equal(p.cutFor, "drugs"); assert.equal(p.drugStrikes, 3);
});

test("an overdose ends it; marijuana never does", () => {
  const p = guy({ drug: "heroin" });
  const e = characterWeek(p, T, { yr: 2027, wk: 5, rand: seq(0.0) });
  assert.equal(e.k, "overdose"); assert.ok(e.died); assert.equal(p.died, "overdose");
  assert.equal(characterWeek(p, T, { yr: 2027, wk: 6, rand: seq(0.0) }), null, "nothing after");
  const q = guy({ drug: "marijuana" });
  for (let i = 0; i < 200; i++) { const r = characterWeek(q, T, { yr: 2027, wk: 1, rand: Math.random }); assert.ok(!r || r.k !== "overdose"); q.suspended = false; q.cutFor = null; q.drugStrikes = 0; }
});

test("arrests: domestic violence and assault are a couple of games; murder bans him", () => {
  const p = guy({ felon: true });
  const dv = characterWeek(p, T, { yr: 2026, wk: 2, rand: seq(0.0, 0.3, 0.0) });
  assert.equal(dv.k, "dv"); assert.ok(dv.wks >= 2 && dv.wks <= 3, `${dv.wks}`);
  p.suspended = false; p.suspWksLeft = null;
  const as = characterWeek(p, T, { yr: 2026, wk: 9, rand: seq(0.0, 0.8, 0.0) });
  assert.equal(as.k, "assault"); assert.ok(as.wks >= 2 && as.wks <= 4, "a second arrest costs a game more");
  const q = guy({ felon: true });
  const m = characterWeek(q, T, { yr: 2026, wk: 2, rand: seq(0.0, 0.01) });
  assert.equal(m.k, "murder"); assert.ok(q.banned);
});

test("injury prone: less XP and a lower ceiling", () => {
  const team = { w: 1, l: 0 }, c = { ...newCareer({ name: "X", key: "QB", pid: "c1", yr: 2026, spot: { rd: 1 } }), snap: { yr: 2026, ti: 0, ss: {}, pss: {}, tg: 0, w: 0 } };
  const line = { ss: { gp: 1, gs: 1, passYds: 250, passTD: 2 } };
  const a = careerTick(c, { ...guy(null), ...line }, team, 0, 2026), b = careerTick(c, { ...guy({ prone: true }), ...line }, team, 0, 2026);
  assert.ok(b.xp < a.xp || b.career.total < a.career.total, "slower to develop");
  assert.equal(ovrAfter(PRONE_CAP, 3, PRONE_CAP), PRONE_CAP); assert.equal(ovrAfter(80, 3), 83);
});

test("earnings: a check a game, none for a suspended one", () => {
  const c = { ...newCareer({ name: "X", key: "QB", pid: "c1", yr: 2026, spot: { rd: 1 } }), snap: { yr: 2026, ti: 0, ss: {}, pss: {}, tg: 0, w: 0, lost: 0 } };
  const p = guy(null, { salary: 17, ss: { gp: 2 } });
  const r = careerTick(c, p, { w: 2, l: 0 }, 0, 2026);
  assert.equal(r.career.earned, 2, "two games of a $17M deal: $2M");
  const r2 = careerTick(r.career, { ...p, ss: { gp: 3 }, lostPay: 1 }, { w: 2, l: 1 }, 0, 2026);
  assert.equal(r2.career.earned, 2, "a third game, but suspended for it: nothing more");
});

test("a career that ends off the field: no Hall of Fame, and the card knows how", () => {
  const c = newCareer({ name: "X", key: "QB", pid: "c1", yr: 2026, spot: { rd: 1 } });
  const b = birthOf("c1", 25, 2030), b2 = birthOf("c1", 25, 2030);
  assert.deepEqual(b, b2, "the same every time"); assert.match(b.date, /^[A-Z][a-z]+ \d+(st|nd|rd|th), 20\d\d$/);
  const d = retireCareer(c, { age: 25, ovr: 80, num: 16 }, 2030, "HOU", [], { text: "Died of an accidental drug overdose", fate: "died", born: b.date, home: b.home });
  assert.equal(d.retired.fate, "died"); assert.equal(d.retired.hof, false); assert.equal(d.retired.born, b.date);
  const j = retireCareer(c, { age: 25 }, 2030, "HOU", [], { text: "Convicted of murder", fate: "jail" });
  assert.equal(j.retired.fate, "jail"); assert.equal(j.retired.verdict, "Banned from the league");
});
