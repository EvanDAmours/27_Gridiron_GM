import test from "node:test";
import assert from "node:assert/strict";
import { cutRecord, desperateClubs, cutCallChance, cutOffer, rehabPlayer, rehabCareer, playOnCareer, REHAB_OVR } from "../src/careerCut.js";
import { characterWeek } from "../src/careerCharacter.js";

const qb = (id, ovr, extra = {}) => ({ id, pos: "QB", ovr, ...extra });
const me = { id: "me", name: "Von Witten", pos: "QB", ovr: 99, age: 27, salary: 55.8, contract: 2, drugStrikes: 3, suspended: true, suspWksLeft: 4, cutFor: "drugs",
  posAttrs: { accuracy: 95, armStr: 99, touch: 90 }, character: { drug: "codeine" } };

test("cut: only clubs that badly need his position call, neediest first, never the club that cut him", () => {
  const teams = [
    { roster: [qb("a", 60)] }, // the club that cut him (would need him most)
    { roster: [qb("b", 95), qb("b2", 70)] }, // set at QB
    { roster: [qb("c", 71)] }, // needs one
    { roster: [qb("d", 92)] }, // 7 below him: needy enough
    { roster: [qb("e", 68), qb("e2", 97, { injured: 4 })] }, // the starter is hurt
  ];
  const got = desperateClubs(teams, me, 0, { room: () => 10, min: 0.8 });
  assert.deepEqual(got.map((x) => x.ti), [4, 2, 3]);
  assert.equal(desperateClubs(teams, me, 0, { room: (t) => (t === teams[4] ? 0 : 10), min: 0.8 }).some((x) => x.ti === 4), false, "no cap room, no call");
});

test("cut: the record holds him off the market, the call is slim early and better later, the offer well under market", () => {
  const K = cutRecord(me, 6, { yr: 2031, wk: 10, sp: "regular", why: "drugs" });
  assert.equal(K.from, 6); assert.equal(K.choice, null); assert.equal(K.p.cutFor, undefined); assert.equal(K.p.salary, 0);
  assert.ok(cutCallChance(K, 10) < cutCallChance(K, 16));
  assert.ok(cutCallChance(K, 40) <= 0.35);
  assert.equal(cutCallChance(K, 14, 2), cutCallChance(K, 14) / 2, "half while he still has games to serve");
  const o = cutOffer("QB", me, { ti: 3, have: 50 }, { min: 0.8 });
  assert.equal(o.ti, 3); assert.equal(o.yrs, 1); assert.ok(o.sal < 30 && o.sal >= 0.8);
  assert.equal(cutOffer("QB", me, { ti: 3, have: 2 }, { min: 0.8 }).sal, 2, "never more than the room they have");
});

test("rehab: 20 overall and his banked points gone, healthy, clean, back next year, still owing his games", () => {
  const p = rehabPlayer({ ...me, injured: 3, injType: "Hamstring" });
  assert.equal(p.ovr, 99 - REHAB_OVR);
  assert.deepEqual(p.posAttrs, { accuracy: 75, armStr: 79, touch: 70 });
  assert.equal(p.injured, 0);
  assert.equal(p.suspended, true); assert.equal(p.suspWksLeft, 4, "rehab doesn't wipe a suspension: he serves it with his next club");
  assert.equal(p.character.drug, undefined); assert.equal(p.character.rehab, true);
  const c = rehabCareer({ name: "Von Witten", points: 37, character: { drug: "codeine" }, cut: cutRecord(me, 6, { yr: 2031, wk: 10, sp: "regular" }) }, 2031);
  assert.equal(c.points, 0); assert.equal(c.cut.choice, "rehab"); assert.equal(c.cut.back, 2032);
  assert.equal(c.character.drug, undefined); assert.equal(c.cut.p.ovr, 79);
  // clean: no more failed tests after rehab
  const after = { ...c.cut.p, name: "Von Witten", pos: "QB", suspended: false };
  for (let i = 0; i < 200; i++) assert.equal(characterWeek(after, null, { yr: 2032, wk: 1, rand: () => 0.001 })?.k === "drug", false);
});

test("keep playing: the habit stays, and a little worse", () => {
  const c = playOnCareer({ points: 37, character: { drug: "codeine" }, cut: cutRecord(me, 6, { yr: 2031, wk: 10, sp: "regular" }) });
  assert.equal(c.cut.choice, "play"); assert.equal(c.points, 37);
  assert.equal(c.character.relapse, true); assert.equal(c.cut.p.character.relapse, true); assert.equal(c.cut.p.character.drug, "codeine");
  // a roll that would just miss without the relapse now fails the test
  const p = { ...c.cut.p, name: "Von Witten", suspended: false, drugStrikes: 0 };
  assert.equal(characterWeek(p, null, { yr: 2032, wk: 1, rand: (() => { const s = [0.99, 0.028]; let i = 0; return () => s[i++] ?? 0.99; })() })?.k, "drug");
});
