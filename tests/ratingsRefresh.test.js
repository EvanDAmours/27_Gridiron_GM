import test from "node:test";
import assert from "node:assert/strict";
import { applyRatingsRefresh, RATINGS_REFRESH } from "../src/rosterUpdates.js";
import { realPlayer } from "../src/league.js";
import M27 from "../src/data/madden27.json" with { type: "json" };
import SPECIAL from "../src/data/special.json" with { type: "json" };

const R = { id: "t-wk", yr: 2026, label: "Week 9", list: [["Ann Able", "WR", 80, 84], ["Bo Bell", "CB", 88, 83], ["Cy Cole", "QB", 70, 70]] };
const data = { "Ann Able|WR": { attrs: { catching: 90, routeRun: 88 }, spd: 93, xf: "Double Me", arch: "Deep Threat" }, "Bo Bell|CB": { attrs: { manCov: 80 } }, "Cy Cole|QB": { attrs: { armStr: 91 } } };
const find = (n, p) => data[`${n}|${p}`] || null;
const pl = (o) => ({ src: "m27", dev: "normal", pot: 85, truePot: 85, ...o });

test("a player still at the old rating takes EA's new ratings as they are", () => {
  const a = pl({ name: "Ann Able", pos: "WR", ovr: 80, trueOvr: 80, posAttrs: { catching: 80, routeRun: 80, yac: 70 }, spd: 90 });
  const d = { yr: 2026, teams: [{ roster: [a], ps: [], ir: [] }], fa: [] };
  const lines = applyRatingsRefresh(d, R, find);
  assert.equal(a.ovr, 84); assert.equal(a.trueOvr, 84);
  assert.deepEqual(a.posAttrs, { catching: 90, routeRun: 88, yac: 70 });
  assert.equal(a.spd, 93); assert.equal(a.xf, "Double Me"); assert.equal(a.dev, "superstar", "a new X-Factor makes him a Superstar");
  assert.match(lines[0], /1 real players re-rated \(1 up, 0 down\)/);
  assert.deepEqual(applyRatingsRefresh(d, R, find), [], "once only");
  assert.equal(a.ovr, 84);
});

test("a player who has changed in your league moves by the same amount EA moved him", () => {
  const b = pl({ name: "Bo Bell", pos: "CB", ovr: 90, posAttrs: { manCov: 92, press: 99 } }); // grew +2 in this save
  const c = pl({ name: "Cy Cole", pos: "QB", ovr: 73, posAttrs: { armStr: 88 } }); // EA held him: nothing moves
  const d = { yr: 2026, teams: [{ roster: [b], ps: [], ir: [] }], fa: [c] };
  applyRatingsRefresh(d, R, find);
  assert.equal(b.ovr, 85); assert.deepEqual(b.posAttrs, { manCov: 87, press: 94 });
  assert.equal(c.ovr, 73); assert.deepEqual(c.posAttrs, { armStr: 88 });
});

test("only the season it's for, only real players", () => {
  const a = pl({ name: "Ann Able", pos: "WR", ovr: 80 });
  applyRatingsRefresh({ yr: 2027, teams: [{ roster: [a] }] }, R, find);
  assert.equal(a.ovr, 80);
  const g = { name: "Ann Able", pos: "WR", ovr: 80, src: "gen" };
  applyRatingsRefresh({ yr: 2026, teams: [{ roster: [g] }] }, R, find);
  assert.equal(g.ovr, 80);
});

test("a new franchise starts from the new ratings and never gets the refresh again", () => {
  const all = [...M27.teams.flatMap((t) => t.roster), ...M27.fa];
  const [name, pos, , to] = RATINGS_REFRESH.list.find(([n, p, f, t]) => f !== t && all.some((x) => x.name === n && x.pos === p));
  const p = realPlayer(all.find((x) => x.name === name && x.pos === pos));
  assert.equal(p.ovr, to);
  assert.deepEqual(applyRatingsRefresh({ yr: 2026, teams: [{ roster: [p] }] }), []);
  assert.equal(p.ovr, to);
});

test("the refresh list matches the ratings the game ships", () => {
  const cur = new Map([...M27.teams.flatMap((t) => [...t.roster, ...(t.ps || [])]), ...M27.fa, ...SPECIAL.punters].map((x) => [`${x.name}|${x.pos}`, x.ovr]));
  assert.ok(RATINGS_REFRESH.list.length > 100);
  for (const [n, p, , to] of RATINGS_REFRESH.list) assert.equal(cur.get(`${n}|${p}`), to, `${n} ${p}`);
});
