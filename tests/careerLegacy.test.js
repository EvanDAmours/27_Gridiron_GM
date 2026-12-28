// Career Mode's legacy and endings: the record-book moments, the GM's office (never an automatic
// retirement), the final season, the morning paper, and clubs paying to keep their good players.
import test from "node:test";
import assert from "node:assert/strict";
import { legacyEvents, LEGACY_KEYS } from "../src/careerLegacy.js";
import { gmTalkDue, finalSeasonOver } from "../src/career.js";
import { paperArticle } from "../src/careerPaper.js";
import { keepChance } from "../src/offseason.js";

const row = (o = {}) => ({ key: "recYds", label: "Receiving yards", season: { val: 1900, club: null, nfl: null, ...o.season }, career: { club: { val: 5000, rank: null, leader: null, ...o.club }, nfl: { val: 5000, rank: null, record: null, ...o.nfl } } });

test("legacy moments: each mark is news once, a club record once a season", () => {
  const r = row({ season: { club: { val: 1900, name: "Me", yr: 2030, mine: true } }, club: { rank: 1, leader: { mine: true } }, nfl: { rank: 20 } });
  const ev = legacyEvents([r], {}, { yr: 2030, ab: "GB", club: "Packers" });
  const ids = ev.map((e) => e.id);
  assert.ok(ids.includes("cs:GB:recYds:2030") && ids.includes("c10:GB:recYds") && ids.includes("c1:GB:recYds") && ids.includes("n25:recYds"));
  assert.ok(!ids.includes("n10:recYds"));
  assert.match(ev.find((e) => e.id === "c1:GB:recYds").text, /Packers' all-time leader in receiving yards/);
  const had = Object.fromEntries(ids.map((id) => [id, 2030]));
  assert.equal(legacyEvents([r], had, { yr: 2030, ab: "GB", club: "Packers" }).length, 0, "nothing twice");
  assert.ok(LEGACY_KEYS.QB.includes("passYds") && LEGACY_KEYS.DE.includes("sacks"));
});

test("the GM's office: an aging player is asked once an off-season, never retired for him; his final season ends in goodbye", () => {
  const c = { key: "QB", seasons: [{ yr: 2040 }] };
  assert.ok(gmTalkDue(c, { age: 40, ovr: 85 }, 2041), "past a QB's usual end");
  assert.ok(gmTalkDue(c, { age: 38, ovr: 68 }, 2041), "close to it and fading");
  assert.ok(!gmTalkDue(c, { age: 38, ovr: 85 }, 2041), "close to it but still good");
  assert.ok(!gmTalkDue({ ...c, talkYr: 2041 }, { age: 41, ovr: 80 }, 2041), "once a year");
  assert.ok(!gmTalkDue({ ...c, finalYr: 2042 }, { age: 41, ovr: 80 }, 2041), "his last season is set");
  const f = { ...c, finalYr: 2042 };
  assert.ok(!finalSeasonOver(f, 2041, "draft") && !finalSeasonOver(f, 2042, "preseason") && !finalSeasonOver(f, 2042, "regular"));
  assert.ok(finalSeasonOver(f, 2042, "combine"), "the off-season after his final year");
});

test("the morning paper says why he's suspended and how long he's hurt", () => {
  const who = { name: "Jace Holloway", pos: "wide receiver", club: "Packers", city: "Green Bay", salary: 17 };
  const s = paperArticle({ kind: "drug", yr: 2030, wk: 6, wks: 4, why: "Failed drug test: cocaine", text: "x", strike: 2 }, who);
  assert.match(s.head, /HOLLOWAY SUSPENDED 4 GAMES/);
  assert.deepEqual(s.facts.find((f) => f[0] === "Why"), ["Why", "Failed drug test: cocaine"]);
  assert.ok(s.facts.some((f) => f[0] === "Pay lost" && f[1] === "$4.0M"));
  const i = paperArticle({ kind: "injury", yr: 2030, wk: 3, wks: 5, type: "Torn hamstring" }, who);
  assert.match(i.head, /HOLLOWAY OUT 5 WEEKS/);
  assert.ok(i.facts.some((f) => f[0] === "Injury" && f[1] === "Torn hamstring") && i.facts.some((f) => f[0] === "Back" && f[1] === "Around week 9"));
});

test("clubs pay to keep good players in their prime", () => {
  assert.ok(keepChance({ pos: "WR", ovr: 85, age: 27 }) >= 0.95, "an 85 at 27 stays");
  assert.ok(keepChance({ pos: "CB", ovr: 81, age: 26 }) >= 0.85, "a solid young starter stays");
  assert.ok(keepChance({ pos: "LB", ovr: 78, age: 25 }) >= 0.65);
  assert.ok(keepChance({ pos: "S", ovr: 84, age: 33 }) <= 0.2, "the aging go to market");
  assert.equal(keepChance({ pos: "WR", ovr: 70, age: 28 }), 0, "depth walks");
});
