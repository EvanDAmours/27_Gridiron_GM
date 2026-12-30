import test from "node:test";
import assert from "node:assert/strict";
import { offerPerks, perkText, gmTradeCheck, START_TRUST } from "../src/career.js";

test("perks: the job is only promised by a club that wouldn't start him anyway", () => {
  const lo = () => 0;
  const away = offerPerks({ own: false, role: "backup", sal: 5 }, { ovr: 80 }, lo).map((k) => k.id);
  assert.deepEqual(away, ["start", "bonus", "notrade"]);
  assert.ok(!offerPerks({ own: false, role: "starter", sal: 5 }, { ovr: 80 }, lo).some((k) => k.id === "start"));
  assert.ok(!offerPerks({ own: true, role: "backup", sal: 5 }, { ovr: 80 }, lo).some((k) => k.id === "start"), "his own club doesn't promise");
  assert.ok(!offerPerks({ own: false, role: "backup", sal: 5 }, { ovr: 70 }, lo).some((k) => k.id === "notrade"), "no-trade clauses are for good players");
  assert.deepEqual(offerPerks({ own: false, role: "backup", sal: 5 }, { ovr: 90 }, () => 0.99), []);
  const b = offerPerks({ own: false, role: "starter", sal: 10 }, { ovr: 70 }, lo).find((k) => k.id === "bonus");
  assert.ok(b.amt >= 0.5 && b.amt <= 8); assert.match(perkText(b), /signing bonus/);
  assert.ok(START_TRUST > 50);
});

test("a no-trade clause: shopped, never sent, while the deal runs", () => {
  const c = { key: "WR", heat: 3, trust: 10, seasons: [1, 2], name: "X" };
  const me = { ovr: 60, salary: 30, name: "X" };
  const opts = { sp: "regular", wk: 3, deadlineWk: 9, yr: 2028, rand: () => 0 };
  assert.equal(gmTradeCheck(c, me, "Club", opts).trade, "gm");
  assert.equal(gmTradeCheck({ ...c, noTrade: { thru: 2029 } }, me, "Club", opts).trade, null);
  assert.equal(gmTradeCheck({ ...c, noTrade: { thru: 2027 } }, me, "Club", opts).trade, "gm", "the clause ran out");
});
