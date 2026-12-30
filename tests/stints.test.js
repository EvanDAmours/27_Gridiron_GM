import test from "node:test";
import assert from "node:assert/strict";
import { stampStints, seasonWith, shWith } from "../src/stints.js";
import { teamCareer } from "../src/history.js";
import { updateFranchiseRecords } from "../src/records.js";

const play = (p, yds) => { p.ss = { ...p.ss, gp: (p.ss.gp || 0) + 1, recYds: (p.ss.recYds || 0) + yds }; };

test("a man traded mid-season: each club gets only his games for it", () => {
  const p = { id: "x", name: "Dre Maddox", pos: "WR", ss: { gp: 0 } };
  const kc = { ab: "KC", roster: [p] }, mia = { ab: "MIA", roster: [] };
  for (let w = 0; w < 6; w++) { stampStints([kc, mia]); play(p, 100); }
  kc.roster = []; mia.roster = [p];
  for (let w = 0; w < 4; w++) { stampStints([kc, mia]); play(p, 50); }
  assert.equal(seasonWith(p, "KC", "MIA").recYds, 600);
  assert.equal(seasonWith(p, "MIA", "MIA").recYds, 200);
  assert.equal(teamCareer(p, "KC", "MIA").recYds, 600);
  assert.equal(teamCareer(p, "MIA", "MIA").recYds, 200);
  // filed at season's end, split the same way
  const sh = { y: 2030, tm: "MIA", gp: 10, recYds: 800, sp: p.stint.by };
  assert.equal(shWith(sh, "KC").recYds, 600); assert.equal(shWith(sh, "MIA").recYds, 200);
  assert.equal(teamCareer({ name: "Dre Maddox", sh: [sh], ss: {} }, "MIA", "MIA").recYds, 200);
  assert.equal(shWith({ y: 2029, tm: "KC", recYds: 900 }, "KC").recYds, 900, "an unsplit season, as before");
});

test("his new club's record counts only what he did there", () => {
  const p = { id: "x", name: "Dre Maddox", pos: "WR", ss: { gp: 0 } };
  const kc = { ab: "KC", roster: [p] }, mia = { ab: "MIA", roster: [] };
  for (let w = 0; w < 9; w++) { stampStints([kc, mia]); play(p, 150); }
  kc.roster = []; mia.roster = [p];
  stampStints([kc, mia]); play(p, 40);
  const book = { franchise: { KC: {}, MIA: { recYds: { val: 1500, name: "Old Guy", pid: "o", yr: 1990 } } } };
  const r = updateFranchiseRecords(book, [kc, mia], 2030);
  assert.ok(!r.broken.some((b) => b.team === "MIA"), "1,390 yards for both clubs doesn't take Miami's 1,500 record");
  assert.equal(r.book.franchise.MIA.recYds.val, 1500);
});

test("a new season (stats reset) starts a fresh stint", () => {
  const p = { id: "x", name: "A", ss: { gp: 12, recYds: 900 }, stint: { tm: "KC", off: { gp: 3, recYds: 100 } } };
  p.ss = { gp: 0 }; stampStints([{ ab: "KC", roster: [p] }]);
  assert.deepEqual(p.stint, { tm: "KC", off: null });
});

test("his lines in the books: each club he played for, and the NFL's, biggest first", async () => {
  const { recordLines } = await import("../src/careerLegacy.js");
  const me = { id: "me", name: "Zed Quarrington", pos: "WR", ss: {}, sh: [{ y: 2030, tm: "KC", gp: 17, rec: 60, recYds: 900, recTD: 5 }, ...[2031, 2032, 2033, 2034, 2035, 2036, 2037, 2038].map((y) => ({ y, tm: "GB", gp: 17, rec: 125, recYds: 1750, recTD: 15 }))] };
  const teams = [{ ab: "GB", roster: [me] }, { ab: "KC", roster: [] }];
  const book = { franchise: { GB: { recYds: { val: 1750, name: me.name, pid: "me", yr: 2036 } } } };
  const L = recordLines(me, "WR", "GB", book, { teams, others: [], retired: [] }, (ab) => ({ GB: "Green Bay Packers", KC: "Kansas City Chiefs" }[ab]));
  const txt = L.map((l) => l.text);
  assert.ok(txt.includes("Green Bay Packers all-time leader, receiving yards"), txt.join(" | "));
  assert.ok(txt.some((t) => /^Green Bay Packers single-season record, receiving yards \(1,750, 2036\)$/.test(t)), txt.join(" | "));
  assert.ok(!txt.some((t) => /Kansas City/.test(t)), "one 900-yard season isn't a Chiefs top-10 career");
  assert.ok(L.findIndex((l) => l.scope === "nfl") <= 0, "the NFL's lines come first");
});
