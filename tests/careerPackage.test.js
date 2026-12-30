import test from "node:test";
import assert from "node:assert/strict";
import { PACKAGES, inPackage, CAREER_KEYS } from "../src/career.js";

test("every position has a package with words for the Career tab", () => {
  for (const k of CAREER_KEYS) { assert.ok(PACKAGES[k]?.name && PACKAGES[k].short && PACKAGES[k].when, k); assert.ok(!/[a-z]/.test(PACKAGES[k].short), "short is caps for the field float"); }
});

test("the package's situations", () => {
  assert.ok(inPackage("RB", { down: 3, toGo: 8 }) && !inPackage("RB", { down: 2, toGo: 3 }));
  assert.ok(inPackage("WR", { down: 3, toGo: 7, toGoal: 60 }) && inPackage("WR", { down: 1, toGo: 10, toGoal: 18 }) && !inPackage("WR", { down: 3, toGo: 2, toGoal: 60 }));
  assert.ok(inPackage("TE", { down: 1, toGo: 10, toGoal: 70 }) && inPackage("TE", { down: 3, toGo: 4, toGoal: 6 }) && !inPackage("TE", { down: 2, toGo: 6, toGoal: 40 }));
  assert.ok(inPackage("QB", { down: 4, toGo: 1, toGoal: 40 }) && inPackage("QB", { down: 1, toGo: 2, toGoal: 2 }) && !inPackage("QB", { down: 3, toGo: 3, toGoal: 40 }));
  assert.ok(inPackage("LB", { down: 3, toGo: 9 }) && !inPackage("LB", { down: 1, toGo: 10 }) && !inPackage("LB", { down: 3, toGo: 2 }));
  assert.ok(inPackage("DE", { down: 2, toGo: 8 }) && !inPackage("DE", { down: 2, toGo: 4 }));
});

test("a package is a real share of the snaps, not every snap", () => {
  const snaps = [];
  for (let down = 1; down <= 3; down++) for (const toGo of [1, 2, 3, 5, 7, 10, 14]) for (const toGoal of [5, 15, 35, 60, 80]) snaps.push({ down, toGo, toGoal });
  for (const k of CAREER_KEYS) { const f = snaps.filter((s) => inPackage(k, s)).length / snaps.length; assert.ok(f > 0.04 && f < 0.6, `${k} ${f.toFixed(2)}`); }
});
