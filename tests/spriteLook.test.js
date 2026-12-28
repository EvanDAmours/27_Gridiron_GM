// Made-up players' faces in Easy and Career Mode: the career creator's sprites, the same for life,
// with jewelry mostly on the skill players and the stars.
import test from "node:test";
import assert from "node:assert/strict";
import { spriteLook, spriteNumber, usesSprite } from "../src/spriteLook.js";
import R from "../src/playerSpriteRenderer.js";

const chainRate = (pos, ovr) => { let n = 0; for (let i = 0; i < 500; i++) if (spriteLook({ id: `${pos}${ovr}-${i}`, pos, ovr }).necklace !== "none") n++; return n / 500; };

test("a made-up player's look is his for life, and every value is one the creator knows", () => {
  const p = { id: "abc123", name: "Malik McLean", pos: "DT", ovr: 70 };
  assert.deepEqual(spriteLook(p), spriteLook({ ...p }));
  const L = spriteLook(p);
  for (const [k, v] of Object.entries(L)) if (R.options[k] && typeof v === "string") assert.ok(R.options[k].includes(v), `${k}=${v}`);
  const star = spriteLook({ ...p, ovr: 92 });
  assert.equal(star.skinTone, L.skinTone); assert.equal(star.hairStyle, L.hairStyle);
  assert.equal(spriteNumber(p), spriteNumber({ ...p })); assert.ok(spriteNumber(p) >= 90);
  assert.equal(spriteNumber({ ...p, num: 77 }), 77);
});

test("jewelry: the skill players and stars wear it, linemen and defenders mostly don't", () => {
  assert.ok(chainRate("DT", 70) < 0.2 && chainRate("LB", 72) < 0.2 && chainRate("LT", 74) < 0.2);
  assert.ok(chainRate("WR", 72) > 0.35 && chainRate("QB", 72) > 0.35);
  assert.ok(chainRate("DT", 91) > 0.6, "a star wears it whatever his position");
});

test("real players keep their photo, everyone else gets a sprite", () => {
  assert.ok(!usesSprite({ face: { espn: 123 } }));
  assert.ok(!usesSprite({ face: { career: {} } }));
  assert.ok(usesSprite({ face: { pid: "DL_03" } }) && usesSprite({}));
});
