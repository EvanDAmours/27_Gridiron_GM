import test from "node:test";
import assert from "node:assert/strict";
import { timeMissed } from "../src/timeMissed.js";

test("time missed: injuries and suspensions, newest first, with why and what's left", () => {
  const career = { injHist: [{ yr: 2026, wk: 4, type: "Hamstring strain", wks: 2 }, { yr: 2027, type: "Torn ACL", wks: 14, ir: true, rd: 2, toll: -3 }] };
  const me = { injured: false, suspended: true, suspWksLeft: 1, lostPay: 1.25, incidents: [{ yr: 2026, wk: 9, k: "drug", drug: "cocaine", wks: 3 }, { yr: 2027, wk: 16, k: "drug", drug: "cocaine", wks: 5 }] };
  const t = timeMissed(career, me);
  assert.deepEqual(t.rows.map((r) => r.key), ["i1", "s1", "s0", "i0"]);
  assert.equal(t.injWks, 16); assert.equal(t.suspGames, 8); assert.equal(t.lostPay, 1.25);
  const acl = t.rows[0];
  assert.equal(acl.when, "Divisional round"); assert.match(acl.why, /injured reserve/); assert.match(acl.after, /-3 OVR/); assert.equal(acl.now, null);
  assert.match(t.rows[1].why, /cocaine \(strike 2\)/); assert.equal(t.rows[1].now, "Serving now: 1 game left");
  assert.equal(t.rows[2].now, null);
  assert.equal(t.rows[3].when, "Week 4"); assert.equal(t.rows[1].when, "Week 16");
});

test("time missed: the injury he's out with now, and an empty record", () => {
  const t = timeMissed({ injHist: [{ yr: 2026, wk: 3, type: "Ankle sprain", wks: 3 }] }, { injured: true, injType: "Ankle sprain", injWk: 2 });
  assert.equal(t.rows[0].now, "Out now: about 2 more weeks");
  assert.deepEqual(timeMissed({}, {}).rows, []);
});
