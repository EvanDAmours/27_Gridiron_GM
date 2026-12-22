// Holiday games: the right weeks, Detroit and Dallas host on Thanksgiving, three Christmas games.
import test from "node:test";
import assert from "node:assert/strict";
import { holidayWeeks, tagHolidays, kickoff } from "../src/holidays.js";

test("holiday weeks follow the calendar", () => {
  assert.deepEqual(holidayWeeks(2026), { halloween: 8, thanksgiving: 12, christmas: 16, newyear: 17 });
  assert.equal(new Date(kickoff(2026)).toISOString().slice(0, 10), "2026-09-10");
});

test("tagging a generated schedule", () => {
  const AB = Array.from({ length: 32 }, (_, i) => (i === 3 ? "DET" : i === 9 ? "DAL" : `T${i}`));
  const sched = [];
  for (let wk = 1; wk <= 18; wk++) for (let i = 0; i < 16; i++) sched.push({ wk, h: (i * 2 + wk) % 32, a: (i * 2 + 1 + wk) % 32 });
  const teams = AB.map(() => ({ roster: [] }));
  const out = tagHolidays(sched, 2027, teams, (i) => AB[i]);
  const w = holidayWeeks(2027);
  const tg = out.filter((g) => g.holiday === "thanksgiving");
  assert.ok(tg.every((g) => g.wk === w.thanksgiving));
  assert.ok(tg.some((g) => AB[g.h] === "DET") && tg.some((g) => AB[g.h] === "DAL"));
  assert.equal(out.filter((g) => g.holiday === "christmas").length, 3);
  assert.equal(out.filter((g) => g.holiday === "halloween").length, 1);
  const homes = (t, s) => s.filter((g) => g.h === t).length;
  assert.ok(Math.abs(homes(3, out) - homes(3, sched)) <= 1);
});

test("New Year's: Eve and Day in the week of January 1; tagging again adds nothing", async () => {
  const AB = Array.from({ length: 32 }, (_, i) => (i === 3 ? "DET" : i === 9 ? "DAL" : `T${i}`));
  const sched = [];
  for (let wk = 1; wk <= 18; wk++) for (let i = 0; i < 16; i++) sched.push({ wk, h: (i * 2 + wk) % 32, a: (i * 2 + 1 + wk) % 32 });
  const teams = AB.map(() => ({ roster: [] }));
  const once = tagHolidays(sched, 2027, teams, (i) => AB[i]);
  const w = holidayWeeks(2027);
  assert.deepEqual(once.filter((g) => g.holiday === "nye" || g.holiday === "nyd").map((g) => [g.wk, g.holiday]), [[w.newyear, "nye"], [w.newyear, "nyd"]].sort((a, b) => once.findIndex((g) => g.holiday === a[1]) - once.findIndex((g) => g.holiday === b[1])));
  const twice = tagHolidays(once, 2027, teams, (i) => AB[i]);
  assert.equal(twice.filter((g) => g.holiday).length, once.filter((g) => g.holiday).length);
});

test("a generated season gets the league's calendar", () => {
  const AB = Array.from({ length: 32 }, (_, i) => (i === 3 ? "DET" : i === 9 ? "DAL" : `T${i}`));
  const sched = [];
  for (let wk = 1; wk <= 18; wk++) for (let i = 0; i < 16; i++) sched.push({ wk, h: (i * 2 + wk) % 32, a: (i * 2 + 1 + wk) % 32 });
  const teams = AB.map((_, i) => ({ roster: Array.from({ length: 22 }, () => ({ ovr: 60 + i })) }));
  const out = tagHolidays(sched, 2027, teams, (i) => AB[i]);
  assert.ok(out.every((g) => g.date), "every game has a kickoff");
  const ny = (g) => new Intl.DateTimeFormat("en-US", { timeZone: "America/New_York", weekday: "short", month: "numeric", day: "numeric", hour: "numeric", minute: "2-digit" }).format(new Date(g.date));
  assert.match(ny(out.filter((g) => g.wk === 1).sort((a, b) => a.date.localeCompare(b.date))[0]), /Thu, 9\/9.*8:20/); // the opener: the Thursday after Labor Day
  const tg = out.filter((g) => g.holiday === "thanksgiving").sort((a, b) => a.date.localeCompare(b.date));
  assert.deepEqual(tg.slice(0, 2).map((g) => AB[g.h]), ["DET", "DAL"]);
  assert.ok(tg.every((g) => /11\/25/.test(ny(g))));
  assert.ok(out.filter((g) => g.holiday === "christmas").every((g) => /12\/25/.test(ny(g))));
  // night games are spread round: five at most for a club, never two weeks running
  const night = {};
  for (const g of out) { const hr = +new Intl.DateTimeFormat("en-US", { timeZone: "America/New_York", hour: "numeric", hour12: false }).format(new Date(g.date)); if (hr >= 19 && !g.holiday) for (const i of [g.h, g.a]) (night[i] ||= []).push(g.wk); }
  for (const wks of Object.values(night)) { assert.ok(wks.length <= 5); wks.sort((a, b) => a - b).forEach((w, k) => k && assert.ok(w - wks[k - 1] > 1)); }
  // run again (a later tag version): nothing moves
  const again = tagHolidays(out.map((g) => ({ ...g, holTag: 0 })), 2027, teams, (i) => AB[i]);
  assert.deepEqual(again.map((g) => [g.date, g.holiday]), out.map((g) => [g.date, g.holiday]));
});
