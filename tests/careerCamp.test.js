import test from "node:test";
import assert from "node:assert/strict";
import { campResult, applyCamp, campReport, campScale, staffCamp, CAMPS } from "../src/careerCamp.js";

const seq = (v) => () => v; // a fixed roll
const wr = (age, extra = {}) => ({ age, pos: "WR", ovr: 75, spd: 88, acc: 86, agi: 84, str: 60, end: 80, posAttrs: { routeRun: 80, catching: 82, separation: 85, deepSpd: 90, catchTraffic: 70, yac: 78 }, ...extra });

test("the off-season: the young gain most, the old buy a year", () => {
  const young = campResult(wr(22), "speed", { rand: seq(0.5) }), old = campResult(wr(33), "speed", { rand: seq(0.5) });
  assert.ok(young.ovr >= 2, `young +${young.ovr}`);
  assert.ok(old.ovr <= 1, `old +${old.ovr}`);
  assert.ok(young.phys.spd > old.phys.spd);
  assert.ok(campScale(22) > campScale(27) && campScale(27) > campScale(31) && campScale(31) > campScale(34));
  assert.ok(campScale(22, true) < campScale(22), "injury prone: a bit less");
});

test("each program grows its own part of his game", () => {
  const sp = campResult(wr(23), "speed", { rand: seq(0.5) }), pw = campResult(wr(23), "power", { rand: seq(0.5) }), fm = campResult(wr(23), "film", { rand: seq(0.5) });
  assert.deepEqual(Object.keys(sp.phys).sort(), ["acc", "agi", "spd"]);
  assert.ok("separation" in sp.attrs && "deepSpd" in sp.attrs && !("routeRun" in sp.attrs));
  assert.deepEqual(Object.keys(pw.phys).sort(), ["end", "str"]);
  assert.ok("catchTraffic" in pw.attrs && !("separation" in pw.attrs));
  assert.ok("routeRun" in fm.attrs && "catching" in fm.attrs && fm.trust > 0 && !Object.keys(fm.phys).length);
});

test("rest and rehab: half the years' toll, and a bad injury heals some", () => {
  const r = campResult(wr(32), "rest", { yr: 2030, injHist: [{ yr: 2030, wks: 8 }], rand: seq(0.2) });
  assert.equal(r.decline, 0.5); assert.ok(r.heal >= 1); assert.equal(r.ovr, 0);
  const fine = campResult(wr(32), "rest", { yr: 2030, injHist: [{ yr: 2029, wks: 8 }, { yr: 2030, wks: 2 }], rand: seq(0.2) });
  assert.equal(fine.heal, 0, "an old or a light injury: nothing to heal");
  assert.equal(staffCamp(31), "rest"); assert.equal(staffCamp(25), "film");
});

test("the camp's bumps never pass 99, and the report lists the biggest", () => {
  const p = wr(22, { spd: 98, posAttrs: { deepSpd: 99, separation: 90 } });
  const r = campResult(p, "speed", { rand: seq(0.99) });
  assert.ok(!("deepSpd" in r.attrs), "already 99"); assert.equal(r.phys.spd, 1);
  const q = applyCamp(p, r); assert.equal(q.spd, 99); assert.ok(q.posAttrs.separation <= 99);
  const rep = campReport(r, { yr: 2027, ovr0: 75, ovr1: 78, age: 23 });
  assert.equal(rep.id, "speed"); assert.ok(rep.gains.length > 0 && rep.gains[0][1] >= rep.gains.at(-1)[1]);
  assert.equal(CAMPS.length, 4);
});
