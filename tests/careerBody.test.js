import test from "node:test";
import assert from "node:assert/strict";
import { BODY, bodyDefault, clampBody, bodyCaps, capBody, capOf, bodyNote, HOMETOWNS, isHometown, htText } from "../src/careerBody.js";
import { CAREER_KEYS } from "../src/career.js";
import { TEAMS } from "../src/league.js";

test("every position has a range, and the usual frame caps nothing", () => {
  for (const k of CAREER_KEYS) { const b = BODY[k], d = bodyDefault(k); assert.ok(b.ht[0] < d.ht && d.ht < b.ht[1] && b.wt[0] < d.wt && d.wt < b.wt[1], k); assert.deepEqual(bodyCaps(k, d.ht, d.wt), {}, k); }
  assert.deepEqual(clampBody("WR", 90, 400), { ht: 78, wt: 225 }); assert.equal(clampBody("WR", 70, 193).wt, 195);
  assert.equal(htText(75), `6'3"`);
});

test("heavier: slower, stronger; lighter: quicker, weaker; taller: slower cuts, the high point", () => {
  const heavy = bodyCaps("RB", 70, 235), light = bodyCaps("RB", 70, 185), tall = bodyCaps("WR", 78, 198), short = bodyCaps("WR", 68, 198);
  assert.ok(heavy.spd < 99 && !heavy.str && light.str < 99 && !light.spd);
  assert.ok(heavy.posAttrs.elusiveness < 99 && !heavy.posAttrs.breakTkl && light.posAttrs.breakTkl < 99);
  assert.ok(tall.agi < 99 && !tall.jmp && short.jmp < 99 && !short.agi);
  assert.ok(short.posAttrs.catchTraffic < 99 && !tall.posAttrs?.catchTraffic);
  for (const c of [heavy, light, tall, short]) for (const v of [...Object.values(c).filter((x) => typeof x === "number"), ...Object.values(c.posAttrs || {})]) assert.ok(v >= 80 && v < 99);
});

test("ceilings hold a player down, and leave the rest alone", () => {
  const caps = bodyCaps("WR", 68, 198), p = { spd: 95, jmp: 97, posAttrs: { catchTraffic: 99, routeRun: 99 } };
  const q = capBody(p, caps);
  assert.equal(q.spd, 95); assert.equal(q.jmp, caps.jmp); assert.equal(q.posAttrs.catchTraffic, caps.posAttrs.catchTraffic); assert.equal(q.posAttrs.routeRun, 99);
  assert.equal(capBody(p, {}), p); assert.equal(capOf(caps, "routeRun"), 99); assert.equal(capOf(caps, "jmp"), caps.jmp);
  assert.match(bodyNote("WR", 68, 198), /Ceilings: /); assert.match(bodyNote("WR", 73, 198), /nothing capped/);
});

test("hometowns: every club named is a real club, and the hometown kid", () => {
  const abs = new Set(TEAMS.map((t) => t.ab));
  for (const [place, clubs] of HOMETOWNS) { assert.match(place, /, /); for (const ab of clubs) assert.ok(abs.has(ab), `${place}: ${ab}`); }
  assert.ok(isHometown("Detroit, Michigan", "DET") && !isHometown("Detroit, Michigan", "GB") && !isHometown("Lagos, Nigeria", "DET") && !isHometown(null, "DET"));
});
