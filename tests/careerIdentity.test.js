import test from "node:test";
import assert from "node:assert/strict";
import { randomName, randomNumber, ARCHETYPES, applyArchetype, archetypeOf, FAMILY_NAMES } from "../src/careerIdentity.js";
import { CAREER_KEYS } from "../src/career.js";

const seeded = (s) => () => ((s = (s * 16807) % 2147483647) / 2147483647);

test("random names and numbers fit", () => {
  const r = seeded(7);
  let fam = 0;
  for (let i = 0; i < 400; i++) {
    const n = randomName(r);
    assert.ok(n.first.length >= 2 && n.last.length >= 2);
    if (FAMILY_NAMES.includes(n.last)) fam++;
  }
  assert.ok(fam > 40 && fam < 200, `families now and then (${fam} of 400)`);
  for (let i = 0; i < 50; i++) { const k = randomNumber("TE", r); assert.ok(k >= 80 && k <= 89); }
});

test("every position has archetypes that lean its ratings their way", () => {
  for (const k of CAREER_KEYS) assert.ok((ARCHETYPES[k] || []).length >= 2, k);
  const p = { posAttrs: { vision: 60, elusiveness: 60, breakTkl: 60, passBlock: 60, receiving: 60, burst: 60, balance: 60, stiffArm: 60 }, spd: 70, str: 70, agi: 70 };
  const power = applyArchetype(p, "RB", "power"), shifty = applyArchetype(p, "RB", "elusive");
  assert.ok(power.posAttrs.breakTkl > shifty.posAttrs.breakTkl);
  assert.ok(shifty.posAttrs.elusiveness > power.posAttrs.elusiveness);
  assert.ok(power.str > shifty.str);
  assert.equal(power.arch, "power");
  assert.equal(p.posAttrs.breakTkl, 60, "the original isn't touched");
  assert.equal(archetypeOf("WR", "nope").id, ARCHETYPES.WR[0].id, "an unknown one falls back to the first");
  // every archetype only names skills its position has
  const PA = { QB: ["armStr", "accuracy", "pocketAwr", "decisions", "mobility", "touch", "readDef"], RB: Object.keys(p.posAttrs), WR: ["routeRun", "catching", "separation", "release", "bodyCtrl", "yac", "deepSpd", "catchTraffic"], TE: ["blocking", "receiving", "routeRun", "redZone", "passBlock", "yac", "seaming", "toughness"], LB: ["tackling", "coverage", "blitzing", "runFit", "instincts", "pursuit", "shedBlock", "zoneAwr"], DE: ["passRush", "runStop", "handUse", "motor", "getOff", "bullRush", "swim", "spin"] };
  for (const k of CAREER_KEYS) for (const a of ARCHETYPES[k]) for (const s of Object.keys(a.pa)) assert.ok(PA[k].includes(s), `${k} ${a.id}: ${s}`);
});
