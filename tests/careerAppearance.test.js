import { test } from "node:test";
import assert from "node:assert/strict";
import { appearanceFrom, legacyLook, teamColors, kitColors, STARTER, PlayerSpriteRenderer as R } from "../src/careerAppearance.js";

test("V4.1 renderer: native 128 x 256, every option list intact", () => {
  assert.equal(R.WIDTH, 128); assert.equal(R.HEIGHT, 256);
  assert.equal(R.options.hairStyle.length, 13); assert.equal(R.options.skinTone.length, 6);
  assert.deepEqual(R.options.necklace, ["none", "silver", "diamond", "tennis", "cuban", "gold-cuban", "rope", "gold-tennis"]);
  assert.deepEqual(R.options.grill, ["none", "silver", "gold", "white-diamond", "gold-diamond"]);
  assert.deepEqual(R.options.build, ["lean", "balanced", "power"]);
});

test("appearanceFrom: V4 config, V3 partial config, the exported wrapper, and bad values", () => {
  const v4 = appearanceFrom({ ...STARTER, hairStyle: "twists", necklace2: "rope", grill: "gold-diamond", grillCoverage: "lower" });
  assert.equal(v4.hairStyle, "twists"); assert.equal(v4.necklace2, "rope"); assert.equal(v4.grillCoverage, "lower");
  const v3 = appearanceFrom({ skinTone: "deep", hairStyle: "afro", facialHair: "full-beard" }); // (a V3 config: partial, same field names)
  assert.equal(v3.skinTone, "deep"); assert.equal(v3.build, "balanced"); assert.equal(v3.necklace, R.DEFAULT_CONFIG.necklace);
  const wrapped = appearanceFrom({ schemaVersion: 4, renderer: "PlayerSpriteRenderer", spriteSize: { width: 128, height: 256 }, player: { skinTone: "olive", pendant: "cross" } });
  assert.equal(wrapped.skinTone, "olive"); assert.equal(wrapped.pendant, "cross");
  assert.equal(appearanceFrom({ hairStyle: "spiky", number: 140 }).hairStyle, R.DEFAULT_CONFIG.hairStyle);
  assert.equal(appearanceFrom({ number: 140 }).number, 99);
  const hb = appearanceFrom({ headband: "red" }); assert.equal(hb.headband, "on"); assert.equal(hb.headbandColor, "red"); // (an old headband colour value)
});

test("the first Career Mode look loads, and the combine sprites read the V4 design", () => {
  const old = { skin: 4, hair: "locs", hairColor: "blond", beard: "beard", eyeBlack: true, build: "power" };
  const a = appearanceFrom(old);
  assert.equal(a.skinTone, "brown"); assert.equal(a.hairStyle, "dreadlocks"); assert.equal(a.hairColor, "blonde"); assert.equal(a.facialHair, "full-beard"); assert.equal(a.build, "power"); assert.equal(a.eyeBlack, true);
  assert.deepEqual(legacyLook(a), { skin: 4, hair: "locs", hairColor: "blond", beard: "beard", eyeBlack: true, build: "power" });
  assert.equal(legacyLook({ ...STARTER, build: "balanced" }).build, "standard");
});

test("team colours: a club's uniform, and the renderer keeps only real hex overrides", () => {
  const c = teamColors({ ab: "DET", name: "Lions", clr: "#0076b6" });
  assert.match(c.jerseyHex, /^#[0-9a-f]{6}$/i); assert.ok(c.numberHex && c.pantsHex && c.stripeHex);
  assert.deepEqual(kitColors({ clr: "#111111", ac: "#eeeeee" }), { jerseyHex: "#111111", numberHex: "#eeeeee" });
  assert.equal(kitColors({ uni: c }), c);
  const n = R.normalize({ jerseyHex: "#123abc", pantsHex: "red" });
  assert.equal(n.jerseyHex, "#123abc"); assert.equal(n.pantsHex, undefined);
});
