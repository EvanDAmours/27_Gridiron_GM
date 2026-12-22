// A covered catch is a duel: every rating in it, height and speed included, moves it the right way.
import test from "node:test";
import assert from "node:assert/strict";
import { catchDuel } from "../src/arcade/play.js";

const wr = (o = {}) => ({ p: { pos: "WR", ovr: 80, ht: 73, jmp: 80, spd: 88, posAttrs: { catching: 80, catchTraffic: 80, bodyCtrl: 80, routeRun: 80, deepSpd: 88, ...o.pa }, ...o.p } });
const cb = (o = {}) => ({ p: { pos: "CB", ovr: 80, ht: 72, jmp: 80, spd: 88, posAttrs: { ballSkills: 78, manCov: 78, playRec: 78, recovery: 80, deepSpd: 88, ...o.pa }, ...o.p } });
const total = (r, d, f, longK = 0) => { const k = catchDuel(r, d, f, longK); return k.skill + k.size + k.speed; };
const bullet = { bullet: true }, lob = { bullet: false };

test("receiver ratings: hands in traffic, sure hands, body control and route running each help", () => {
  for (const key of ["catchTraffic", "catching", "bodyCtrl", "routeRun"]) assert.ok(total(wr({ pa: { [key]: 95 } }), cb(), bullet) > total(wr({ pa: { [key]: 65 } }), cb(), bullet), key);
});
test("defender ratings: ball skills, coverage and instincts each hurt the catch", () => {
  for (const key of ["ballSkills", "manCov", "playRec"]) assert.ok(total(wr(), cb({ pa: { [key]: 95 } }), bullet) < total(wr(), cb({ pa: { [key]: 60 } }), bullet), key);
});
test("height and leaping: a taller, springier receiver wins more, most of all on a lob", () => {
  const tall = wr({ p: { ht: 77, jmp: 92 } }), short = wr({ p: { ht: 69, jmp: 70 } });
  assert.ok(total(tall, cb(), bullet) > total(short, cb(), bullet));
  assert.ok(total(tall, cb(), lob) - total(short, cb(), lob) > total(tall, cb(), bullet) - total(short, cb(), bullet));
  assert.ok(total(wr(), cb({ p: { ht: 76 } }), lob) < total(wr(), cb({ p: { ht: 69 } }), lob), "a taller defender takes it back");
});
test("speed: a faster receiver wins more of a deep ball, and a fast recovering defender takes it back", () => {
  const fast = wr({ p: { spd: 97 }, pa: { deepSpd: 97 } }), slow = wr({ p: { spd: 82 }, pa: { deepSpd: 82 } });
  assert.ok(total(fast, cb(), lob, 1) > total(slow, cb(), lob, 1));
  assert.ok(total(fast, cb(), lob, 1) - total(slow, cb(), lob, 1) > total(fast, cb(), lob, 0) - total(slow, cb(), lob, 0), "it counts most on a long throw");
  assert.ok(total(wr(), cb({ p: { spd: 96 }, pa: { recovery: 95, deepSpd: 96 } }), lob, 1) < total(wr(), cb({ p: { spd: 82 }, pa: { recovery: 65, deepSpd: 82 } }), lob, 1));
});
