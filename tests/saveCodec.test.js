import { test } from "node:test";
import assert from "node:assert/strict";
import LZString from "lz-string";
import { encodeSave, decodeSaveText, FZ } from "../src/saveCodec.js";

const save = { teams: Array.from({ length: 32 }, (_, i) => ({ id: i, name: `Team ${i}`, roster: Array.from({ length: 53 }, (_, j) => ({ n: `Player ${i}-${j}`, ovr: (i * 7 + j * 13) % 99, note: "e\u0301 \u00e9 \u2605 \u4e2d" })) })), yr: 2031, wk: 7 };

test("a save comes back exactly as it went in", () => {
  const s = encodeSave(save);
  assert.ok(s.startsWith(FZ));
  assert.deepEqual(JSON.parse(decodeSaveText(s)), save);
});

test("the stored text has no surrogate or control characters (storage keeps it as written)", () => {
  const s = encodeSave(save);
  for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); assert.ok(c >= 32 && (c < 0xd800 || c > 0xdfff), `char ${i}: ${c}`); }
});

test("it is no bigger than the old format", () => {
  const json = JSON.stringify(save);
  assert.ok(encodeSave(save).length <= LZString.compressToUTF16(json).length * 1.15);
});

test("saves from before still load: lz-string and plain JSON", () => {
  assert.deepEqual(JSON.parse(decodeSaveText("lz1:" + LZString.compressToUTF16(JSON.stringify(save)))), save);
  assert.deepEqual(JSON.parse(decodeSaveText(JSON.stringify(save))), save);
});

test("odd lengths and empty values survive the packing", () => {
  for (const v of [null, 0, "", "a", [1], { a: "x".repeat(1) }, "\u{1F3C8}"]) assert.deepEqual(JSON.parse(decodeSaveText(encodeSave(v))), v);
});
