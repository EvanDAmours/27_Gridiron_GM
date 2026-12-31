import test from "node:test";
import assert from "node:assert/strict";
import { mentorFor, mentorDue, mentorMood, mentorBeat, beatDue, mentorGains, sameName, offerText, beatEffect, effectLine } from "../src/careerMentor.js";

const me = { id: 1, name: "Darren Goff", age: 22, ovr: 70, pos: "QB", posAttrs: { readDef: 60, decisions: 62, pocketAwr: 64, armStr: 80 } };
const vet = { id: 2, name: "Jared Goff", age: 32, ovr: 86, pos: "QB" };
const fixed = (v) => () => v;

test("the veteran: a real one at his spot, on his club", () => {
  const roster = [me, vet, { id: 3, name: "Old Backup", age: 34, ovr: 66, pos: "QB" }, { id: 4, name: "Young Gun", age: 24, ovr: 80, pos: "QB" }, { id: 5, name: "Vet WR", age: 31, ovr: 88, pos: "WR" }];
  assert.equal(mentorFor(roster, me, "QB")?.id, 2);
  assert.equal(mentorFor([me, roster[2], roster[3]], me, "QB"), null, "too weak, or too young");
});

test("an offer once a camp, while he's young and early", () => {
  const c = { seasons: [], mentor: null };
  assert.ok(mentorDue(c, me, 2026, "preseason"));
  assert.ok(!mentorDue(c, me, 2026, "regular"));
  assert.ok(!mentorDue({ ...c, mentor: { yr: 2026 } }, me, 2026, "preseason"));
  assert.ok(!mentorDue({ seasons: [1, 2, 3] }, me, 2029, "preseason"), "three seasons in: on his own");
  assert.ok(!mentorDue(c, { ...me, age: 27 }, 2026, "preseason"));
});

test("warm or cold: a threat runs cold, a shared name makes it personal, a turned one stays warm", () => {
  assert.ok(sameName("Jared Goff", "Darren Goff") && !sameName("Jared Goff", "Darren Gough"));
  assert.equal(mentorMood({ ...vet, name: "Kirk Cousins" }, { ...me, ovr: 60 }, null, fixed(0.5)), "warm", "no threat yet");
  assert.equal(mentorMood({ ...vet, name: "Kirk Cousins", ovr: 78 }, { ...me, ovr: 80 }, null, fixed(0.5)), "cold", "the kid is after his job");
  assert.equal(mentorMood(vet, me, { pid: 2, mood: "cold", status: "turned" }, fixed(0.99)), "warm");
  assert.match(offerText(vet, me, "cold"), /No relation/);
});

test("the season's moment: warm helps; cold can turn, or blow up", () => {
  const m = { yr: 2026, name: "Jared Goff", vetOvr: 86, mood: "cold", status: "on" };
  assert.ok(beatDue({ mentor: m }, 2026, "regular", 7) && !beatDue({ mentor: m }, 2026, "regular", 6) && !beatDue({ mentor: { ...m, beat: true } }, 2026, "regular", 9));
  assert.equal(mentorBeat({ ...m, mood: "warm" }, null, me).status, "on");
  assert.equal(mentorBeat(m, "head", me).status, "off");
  assert.equal(mentorBeat(m, "confront", me, fixed(0.1)).status, "turned");
  const feud = mentorBeat(m, "confront", me, fixed(0.99)); assert.equal(feud.status, "feud"); assert.ok(feud.trust < 0);
});

test("what he learned shows at the birthday, more if he won a cold one over", () => {
  const skills = ["readDef", "decisions", "pocketAwr"];
  const warm = mentorGains({ yr: 2026, name: "Jared Goff", status: "on", beat: true }, me, skills, 2026, fixed(0));
  const turned = mentorGains({ yr: 2026, name: "Jared Goff", status: "turned", beat: true }, me, skills, 2026, fixed(0));
  assert.ok(warm.ovr >= 1 && turned.ovr > warm.ovr);
  assert.deepEqual(Object.keys(warm.attrs), skills); assert.ok(turned.attrs.readDef > warm.attrs.readDef);
  assert.equal(mentorGains({ yr: 2026, status: "feud", beat: true }, me, skills, 2026), null);
  assert.equal(mentorGains({ yr: 2026, status: "on" }, me, skills, 2026), null, "never got to the moment (cut, traded)");
  assert.equal(mentorGains({ yr: 2025, status: "on", beat: true }, me, skills, 2026), null);
});

test("the moment pays out there and then, and says what it did", () => {
  const skills = ["readDef", "decisions", "pocketAwr"];
  const warm = beatEffect("on", me, skills, fixed(0)), won = beatEffect("turned", me, skills, fixed(0)), feud = beatEffect("feud", me, skills, fixed(0)), off = beatEffect("off", me, skills);
  assert.deepEqual(Object.keys(warm.attrs), ["readDef", "decisions"]); assert.ok(warm.ovr > 0 && warm.trust > 0);
  assert.ok(won.ovr > warm.ovr && Object.keys(won.attrs).length === 3 && won.attrs.readDef > warm.attrs.readDef);
  assert.ok(feud.ovr < 0 && feud.trust < 0 && Object.values(feud.attrs).every((d) => d < 0));
  assert.deepEqual(off, { trust: 0, ovr: 0, attrs: {} });
  assert.equal(effectLine(warm, (k) => ({ readDef: "Read Def", decisions: "Decisions" })[k]), "+2 OVR, +2 Read Def, +2 Decisions, +3 coach trust");
  assert.match(effectLine(feud), /^-1 OVR, -2 readDef, -2 decisions, -8 coach trust$/);
  assert.match(effectLine(off), /No change/);
  assert.equal(mentorGains({ yr: 2026, name: "Jared Goff", status: "on", beat: true, paid: true }, me, skills, 2026), null, "not paid twice at the birthday");
});
