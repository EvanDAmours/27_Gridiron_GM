import test from "node:test";
import assert from "node:assert/strict";
import { injuryRisk, injuryScar, applyScar, cutCheck, landChance, callChance, baggage, whyText } from "../src/careerDurability.js";

const sturdy = { str: 75, end: 80, posAttrs: { toughness: 80 } };
const frail = { str: 40, end: 45, posAttrs: { toughness: 50 } };

test("risk: a frail frame and a fresh injury list raise it; a sturdy, healthy one is normal", () => {
  assert.equal(injuryRisk(sturdy, {}, 2027).mult, 1);
  const f = injuryRisk(frail, {}, 2027); assert.ok(f.mult > 1.4 && f.why.includes("low strength") && f.why.includes("low stamina"));
  const acl = injuryRisk(sturdy, { injHist: [{ yr: 2026, type: "Torn ACL", wks: 30 }] }, 2027); assert.ok(acl.mult > 1.4 && /ACL/.test(acl.why[0]));
  assert.equal(injuryRisk(sturdy, { injHist: [{ yr: 2023, type: "Torn ACL", wks: 30 }] }, 2027).mult, 1, "an old one has healed");
  assert.ok(injuryRisk({ ...frail }, { injHist: [{ yr: 2026, type: "Torn ACL", wks: 30 }, { yr: 2027, type: "Torn ACL", wks: 30 }] }, 2027).mult <= 2.6);
});

test("damage: a torn ACL takes his explosion; the same one twice takes nearly double; an upper-body one doesn't", () => {
  const one = injuryScar("Torn ACL", 30, [], () => 0.5), two = injuryScar("Torn ACL", 30, [{ type: "Torn ACL", wks: 30 }], () => 0.5);
  assert.ok(one.phys.acc < 0 && one.phys.spd < 0 && !one.again && two.again && two.phys.acc < one.phys.acc * 1.5);
  assert.equal(injuryScar("Broken collarbone", 7, []), null); assert.equal(injuryScar("Hamstring strain", 2, []), null);
  const p = applyScar({ acc: 90, spd: 88, agi: 85, str: 70, posAttrs: { burst: 85, vision: 80 } }, two);
  assert.ok(p.acc < 90 && p.spd < 88 && two.ovr < 0 && p.str === 70 && p.posAttrs.burst < 85 && p.posAttrs.vision === 80);
});

test("the club's call: a hurt, late-round backup with baggage goes; a star or a high pick stays", () => {
  const hurt = { draft: { rd: 6 }, seasons: [1], injHist: [{ yr: 2026, type: "Torn ACL", wks: 30 }, { yr: 2027, type: "Torn ACL", wks: 30 }], mentor: { yr: 2027, status: "feud" }, trust: 30 };
  const k = cutCheck(hurt, { ovr: 61, salary: 0.9, age: 23 }, { role: "backup", yr: 2027, rand: () => 0 });
  assert.ok(k.cut && k.odds >= 0.6 && k.why.some((w) => /serious injuries/.test(w)) && k.why.includes("a locker-room fight"));
  assert.equal(cutCheck(hurt, { ovr: 86, salary: 20 }, { role: "starter", yr: 2027, rand: () => 0 }).cut, false, "a star stays");
  assert.equal(cutCheck({ ...hurt, draft: { rd: 1 } }, { ovr: 61, salary: 6 }, { role: "backup", yr: 2027, rand: () => 0 }).cut, false, "a first-rounder on his rookie deal");
  const healthy = cutCheck({ draft: { rd: 6 }, seasons: [1] }, { ovr: 61, salary: 0.9 }, { role: "backup", yr: 2027, rand: () => 0 });
  assert.ok(healthy.odds <= 0.2, "no injuries: rarely");
});

test("after the release: a good player lands, a hurt marginal one may wait; the weekly call is smaller", () => {
  const hurt = { injHist: [{ yr: 2026, type: "Torn ACL", wks: 30 }, { yr: 2027, type: "Torn ACL", wks: 30 }] };
  assert.ok(landChance(hurt, { ovr: 60 }, 2027) < 0.15 && landChance({}, { ovr: 78 }, 2027) > 0.8);
  assert.ok(callChance(hurt, { ovr: 60 }, 2027) < landChance(hurt, { ovr: 60 }, 2027));
  assert.deepEqual(baggage({ trust: 70 }, 2027), []); assert.equal(whyText(["a", "b", "c"]), "a, b and c");
});
