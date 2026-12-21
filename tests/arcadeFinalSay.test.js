// The arcade field has the final say: a play played on the field is booked as exactly what happened there
// (want.force), with no engine dice on the outcome and no flag the field never threw; an interception is
// spotted where the return ended, and a return all the way is a pick-six.
import test from "node:test";
import assert from "node:assert/strict";
import { newGame, resolvePlay, rebookInt } from "../src/arcade/bridge.js";

const fresh = (i, yard = 40) => { const { g } = newGame(i % 32, (i * 7 + 3) % 32, {}); g.koNext = false; g.poss = "h"; g.yard = yard; g.down = 1; g.toGo = 10; g.qtr = 1; g.clock = 600; return g; };

test("every outcome the field shows is the one booked, every time (no re-rolls, no flags)", () => {
  const cases = [["pass_medium", "pass", 12], ["pass_medium", "inc", null], ["pass_deep", "int", null], ["pass_quick", "sack", -6], ["run_inside", "run", 4], ["run_outside", "run", -2]];
  for (const [call, type, yards] of cases) for (let i = 0; i < 40; i++) {
    const g = fresh(i), pick = type === "sack" ? { sackLoss: 6 } : type === "int" ? { intAt: 55 } : {};
    const r = resolvePlay(g, call, { types: [type], force: true, ...(yards != null && type !== "sack" ? { yards } : {}) }, pick);
    assert.equal(r.ev.type, type, `${call} ${type} #${i}: booked ${r.ev.type} (${r.ev.text})`);
    if (yards != null) assert.equal(r.ev.yards, yards, `${call} ${type} #${i}: ${r.ev.yards} yards`);
  }
});

test("a drop is a drop only when the field shows one", () => {
  for (let i = 0; i < 30; i++) {
    const g = fresh(i), tgt = g.sides.h.receivers[0][0].id;
    assert.ok(resolvePlay(g, "pass_medium", { types: ["inc"], force: true }, { target: tgt, drop: true }).ev.drop, "the field's drop is booked");
    const g2 = fresh(i);
    assert.ok(!resolvePlay(g2, "pass_medium", { types: ["inc"], force: true }, { target: tgt, drop: false }).ev.drop, "no drop the field didn't show");
  }
});

test("an interception is spotted where the field's return ended; all the way is six", () => {
  const g = fresh(1, 40);
  const r = resolvePlay(g, "pass_medium", { types: ["int"], force: true }, { intAt: 60 });
  assert.equal(g.poss, "a"); assert.equal(g.yard, 40, "caught at the offense's 60: the new offense's 40");
  rebookInt(g, r.ev, 58); assert.equal(g.yard, 58, "returned 18 yards"); assert.equal(g.down, 1);
  const g2 = fresh(2, 40), before = g2.score.a;
  const r2 = resolvePlay(g2, "pass_medium", { types: ["int"], force: true }, { intAt: 50 });
  rebookInt(g2, r2.ev, 100);
  assert.ok(g2.score.a >= before + 6, "a pick-six scores"); assert.equal(r2.ev.retTD, "a");
});

test("a field goal the field saw go through is good; one it saw miss is no good", () => {
  for (let i = 0; i < 20; i++) {
    const g = fresh(i, 70); g.down = 4; assert.equal(resolvePlay(g, "fg", { types: ["fg"], force: true }).ev.type, "fg");
    const g2 = fresh(i, 70); g2.down = 4; assert.equal(resolvePlay(g2, "fg", { types: ["fg_miss"], force: true }).ev.type, "fg_miss");
  }
});
