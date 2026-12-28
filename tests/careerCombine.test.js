import test from "node:test";
import assert from "node:assert/strict";
import { fortyFor, vertFor, coneFor, combineLine, athleticScore, prospectGrade, startOvr, draftFromGrade, projection, drillBoost, withDrillBoost, boardRank } from "../src/careerCombine.js";
import { combToPhys } from "../src/league.js";

const seeded = (s) => () => ((s = (s * 16807) % 2147483647) / 2147483647);

test("faster tapping is a faster forty; a lean build quicker, a power build slower", () => {
  assert.ok(fortyFor("WR", "standard", 10) < fortyFor("WR", "standard", 5));
  assert.ok(fortyFor("WR", "lean", 7) < fortyFor("WR", "power", 7));
  assert.ok(fortyFor("WR", "standard", 10) >= 4.1 && fortyFor("WR", "standard", 3) <= 4.85);
  assert.ok(vertFor("WR", "standard", 1) > vertFor("WR", "standard", 0.2));
  assert.ok(coneFor("LB", "standard", 300) < coneFor("LB", "standard", 800));
});

test("the combine line reads like the league's, and becomes the body's ratings", () => {
  const c = combineLine("WR", "standard", { rate: 9, reps: 16, power: 0.9, ms: 380 });
  for (const k of ["fortyYd", "bench", "vert", "broad", "threeCone", "shuttle"]) assert.equal(typeof c[k], "number", k);
  const ph = combToPhys(c);
  assert.ok(ph.spd >= 85, `fast: ${ph.spd}`);
  const slow = combToPhys(combineLine("WR", "standard", { rate: 4, reps: 8, power: 0.2, ms: 800 }));
  assert.ok(slow.spd < ph.spd && slow.jmp < ph.jmp && slow.agi < ph.agi);
});

test("a great workout grades higher, starts higher and goes earlier", () => {
  const good = combineLine("DL", "power", { rate: 9.5, reps: 32, power: 0.95, ms: 330 }), bad = combineLine("DL", "lean", { rate: 4, reps: 12, power: 0.2, ms: 780 });
  assert.ok(athleticScore("DL", good) > 0.75 && athleticScore("DL", bad) < 0.3);
  const gG = prospectGrade("DL", good, 0.9), gB = prospectGrade("DL", bad, 0.2);
  assert.ok(startOvr(gG) >= 65 && startOvr(gB) <= 62);
  const R = seeded(3); let early = 0, late = 0;
  for (let i = 0; i < 300; i++) { early += draftFromGrade(gG, R).overall; late += draftFromGrade(0.35, R).overall || 256; }
  assert.ok(early / 300 < 40, `a top grade goes early: ${early / 300}`);
  assert.ok(late / 300 > 100, `a low grade goes late: ${late / 300}`);
  assert.equal(projection(0.95), "Projected: Round 1");
  const d = draftFromGrade(0.6, R); assert.equal(d.overall, (d.rd - 1) * 32 + d.num); assert.ok(d.team >= 0 && d.team < 32);
});

test("the draft reads the workout like real scouts: a slow forty at receiver isn't a day-two pick", () => {
  const line = (f, b, v, t) => ({ fortyYd: f, bench: b, vert: v, broad: 120, threeCone: t, shuttle: 4.2 });
  const slow = prospectGrade("WR", line(5.0, 10, 34, 7.0), 1); // (a five-second forty, perfect hands)
  const R = seeded(11);
  for (let i = 0; i < 200; i++) { const d = draftFromGrade(slow, R); assert.ok(d.undrafted || d.rd >= 5, `round ${d.rd}`); }
  const avg = prospectGrade("WR", line(4.49, 14, 35.5, 6.96), 0.5), fast = prospectGrade("WR", line(4.32, 16, 39, 6.8), 0.9);
  assert.ok(avg > slow && fast > avg);
  assert.match(projection(fast), /Round 1/);
  for (let i = 0; i < 100; i++) { const d = draftFromGrade(avg, R); assert.ok(d.rd >= 2 && d.rd <= 5, `average: round ${d.rd}`); }
});

test("a first- or second-round grade starts at 70 to 80, the top of the class near 80", () => {
  const firstLast = [0.74, 0.6]; // (about where the first round ends and the second round ends on the board)
  assert.ok(boardRank(0.74) <= 32 && boardRank(0.6) <= 64);
  assert.ok(startOvr(1) === 80 && startOvr(firstLast[0]) >= 73 && startOvr(firstLast[1]) === 70);
  assert.ok(startOvr(0.45) >= 62 && startOvr(0.45) <= 67, "a mid-rounder in the mid 60s");
  assert.ok(startOvr(0) <= 53);
});

test("the position drill moves the two skills it tests", () => {
  assert.deepEqual(drillBoost("QB", 1), { accuracy: 7, touch: 7 });
  assert.deepEqual(drillBoost("DL", 0), { getOff: -7, passRush: -7 });
  assert.deepEqual(drillBoost("WR", 0.5), {});
  const p = withDrillBoost({ posAttrs: { catching: 70, catchTraffic: 98, yac: 70 } }, "WR", 1);
  assert.deepEqual(p.posAttrs, { catching: 77, catchTraffic: 99, yac: 70 });
});
