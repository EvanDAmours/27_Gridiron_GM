import test from "node:test";
import assert from "node:assert/strict";
import { hofFile, hofFromFile, hofFileName } from "../src/myHof.js";
import { packSave, unpackJson } from "../src/saveTransfer.js";

const man = (name, retired = { team: "SF", num: 52, yr: 2036 }) => ({ id: name + "|RB", savedAt: 1, career: { name, key: "RB", retired, seasons: [] } });

test("a Hall of Fame file round-trips and keeps only retired players", async () => {
  const back = hofFromFile(await unpackJson(await packSave(hofFile([man("Dre Maddox"), man("Not Retired", null)]))));
  assert.equal(back.length, 1);
  assert.equal(back[0].career.name, "Dre Maddox");
});

test("a file with no players in it, or a franchise save, is not a Hall of Fame file", () => {
  assert.equal(hofFromFile({ kind: "ggm-my-hof", v: 1, entries: [] }), null);
  assert.equal(hofFromFile({ teams: [{}], yr: 2030 }), null);
});

test("file names: one man by name, the whole hall by date", () => {
  assert.equal(hofFileName([man("Dre Maddox")]), "Hall-of-Fame-Dre-Maddox.gmhof");
  assert.match(hofFileName([man("A"), man("B")]), /^My-Hall-of-Fame-\d{4}-\d\d-\d\d\.gmhof$/);
});
