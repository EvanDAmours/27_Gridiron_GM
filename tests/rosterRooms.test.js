// Clubs build their 53 like real NFL front offices: no drafting a seventh receiver, no carrying
// thirteen of them, and a crowded room is where cut-down day starts (needs.js ROOM, league.js
// rankPicks, offseason.js cutCandidate / trimRooms).
import test from "node:test";
import assert from "node:assert/strict";
import { initTeams, calibrateLeague, genRealDC, aiBestPick, genPlayer } from "../src/league.js";
import { roomCounts, roomOf, crowdK, ROOM, ROOM_MAX } from "../src/needs.js";
import { fillRosters, cutCandidate, trimRooms } from "../src/offseason.js";

const league = () => { const T = initTeams(-1); calibrateLeague(T); return T; };
const wrs = (n, ovr = 70, age = 24) => Array.from({ length: n }, () => ({ ...genPlayer("WR", age, ovr), contract: 2 }));

test("a full room counts against one more; the line is one room", () => {
  assert.equal(crowdK(ROOM.WR - 1, "WR"), 1);
  assert.ok(crowdK(ROOM.WR, "WR") < 1 && crowdK(12, "WR") < crowdK(ROOM.WR, "WR"));
  assert.equal(roomOf({ pos: "LG" }), "OL"); assert.equal(roomOf({ pos: "WR" }), "WR");
  assert.equal(Object.values(ROOM).reduce((a, b) => a + b, 0), 53, "the usual rooms make a 53");
});

test("a club already loaded at receiver drafts everywhere else, all seven rounds", () => {
  const T = league(), cls = [...genRealDC(2026)];
  const t = T[5];
  t.roster = [...t.roster.filter((p) => p.pos !== "WR"), ...wrs(13, 72)];
  let tookWR = 0;
  for (let rd = 1; rd <= 7; rd++) {
    const bp = aiBestPick(t.roster, cls, t.gmStyle, { yr: 2026, rd });
    if (bp.pos === "WR") tookWR++;
    cls.splice(cls.indexOf(bp), 1);
    t.roster.push({ ...bp, draftYr: 2026, contract: 4, ovr: bp.trueOvr });
  }
  assert.equal(tookWR, 0, `took ${tookWR} receivers with 13 already`);
});

test("a whole simulated draft: no club loads up on one room (three at most, four linemen)", () => {
  const T = league(), cls = [...genRealDC(2026)];
  for (let rd = 1; rd <= 7; rd++) T.forEach((t) => {
    const bp = aiBestPick(t.roster, cls, t.gmStyle, { yr: 2026, rd });
    cls.splice(cls.indexOf(bp), 1);
    t.roster.push({ ...bp, draftYr: 2026, contract: 4, ovr: bp.trueOvr });
  });
  for (const t of T) { const by = {}; for (const p of t.roster.filter((q) => q.draftYr === 2026)) by[roomOf(p)] = (by[roomOf(p)] || 0) + 1; for (const [g, n] of Object.entries(by)) assert.ok(n <= (g === "OL" ? 4 : 3), `${t.ab} drafted ${n} at ${g}`); }
});

test("cut-down day: a room past its most loses the extras, the crowded room goes first, the career player stays", () => {
  const T = league(), t = T[3], pool = [];
  const me = { ...genPlayer("WR", 21, 55), career: true, contract: 4 };
  t.roster = [...t.roster.filter((p) => p.pos !== "WR"), ...wrs(12, 70), me];
  const cut = cutCandidate(t);
  assert.equal(roomOf(cut), "WR", `first cut from the crowded room, not ${cut.pos}`);
  trimRooms(t, pool, 3);
  assert.equal(roomCounts(t.roster).WR, ROOM_MAX.WR, "down to the most a club carries");
  assert.ok(t.roster.includes(me), "the career player is his own story");
  const T2 = league(), t2 = T2[3], pool2 = [];
  t2.roster = [...t2.roster.filter((p) => p.pos !== "WR"), ...wrs(13, 70)];
  fillRosters(T2, pool2, -1, { capSpace: () => 100, cy: 2027 });
  assert.ok(roomCounts(t2.roster).WR <= ROOM_MAX.WR, `${roomCounts(t2.roster).WR} receivers after cut-down`);
  assert.ok(t2.roster.length <= 53);
});
