// Career Mode, how your player looks: the V4.1 character creator's appearance object (playerSpriteRenderer.js)
// is the one record of it. It's what the creator edits, what the save keeps (never a picture), and what every
// portrait and full-body preview is drawn from, in his club's uniform colours once he has a club.
//
// Older records still load: a V3 or V4 creator config, or its exported wrapper ({ schemaVersion, player }),
// goes through the renderer's own normalize; a look from the first Career Mode designer ({ skin: 0-5, hair:
// "fade", ... }) is translated. The combine draws this same full body, moved in pieces (CareerCombine.jsx);
// legacyLook still turns it into the old small sprites careerLook.js draws.
import R from "./playerSpriteRenderer.js";
import { uniformFor } from "./teamUniforms.js";

export { R as PlayerSpriteRenderer };
export const SPRITE_W = R.WIDTH, SPRITE_H = R.HEIGHT, PORTRAIT = 88;

// The creator's own starting player (its approved reference look): braids, three stacked chains, a diamond
// pendant, studs and a grill.
export const STARTER = Object.freeze({ ...R.DEFAULT_CONFIG, hairStyle: "braids", jerseyColor: "royal", necklace: "diamond", necklace2: "cuban", necklace3: "tennis", pendant: "diamond", grill: "white-diamond", leftEarring: "princess", rightEarring: "round" });

// the first Career Mode designer's choices, both ways
const SKIN_KEYS = Object.keys(R.palettes.SKIN_TONES); // porcelain .. deep, light to dark like the old six
const OLD_HAIR = { buzz: "buzz-cut", short: "crew-cut", fade: "short-fade", afro: "afro", locs: "dreadlocks", braids: "braids", mohawk: "mohawk", long: "long", bald: "shaved" };
const TO_OLD_HAIR = { shaved: "bald", "buzz-cut": "buzz", "short-fade": "fade", "crew-cut": "short", "curly-top": "afro", afro: "afro", waves: "buzz", braids: "braids", dreadlocks: "locs", twists: "locs", mohawk: "mohawk", "side-part": "short", long: "long" };
const OLD_HAIR_COLOR = { black: "black", brown: "brown", auburn: "auburn", blond: "blonde", red: "auburn", gray: "gray" };
const TO_OLD_HAIR_COLOR = { black: "black", darkBrown: "brown", brown: "brown", blonde: "blond", auburn: "auburn", gray: "gray" };
const OLD_BEARD = { none: "none", stubble: "stubble", mustache: "mustache", goatee: "goatee", beard: "full-beard" };
const TO_OLD_BEARD = { none: "none", stubble: "stubble", mustache: "mustache", goatee: "goatee", "short-beard": "beard", "full-beard": "beard" };
export const OLD_BUILD = { lean: "lean", standard: "balanced", power: "power" };
export const TO_OLD_BUILD = { lean: "lean", balanced: "standard", power: "power" };

const isOldLook = (l) => l && typeof l === "object" && typeof l.skin === "number" && !("skinTone" in l);

// Any saved look (V4, V3, a creator export, or the first designer's) as a full V4 appearance.
export function appearanceFrom(look, extra = {}) {
  if (!look || typeof look !== "object") return R.normalize({ ...STARTER, ...extra });
  if (isOldLook(look)) {
    return R.normalize({
      ...R.DEFAULT_CONFIG, necklace: "none", earrings: "none", wristbands: "none", gloves: "white",
      skinTone: SKIN_KEYS[Math.max(0, Math.min(5, look.skin))], hairStyle: OLD_HAIR[look.hair] || "short-fade", hairColor: OLD_HAIR_COLOR[look.hairColor] || "black",
      facialHair: OLD_BEARD[look.beard] || "none", facialHairColor: OLD_HAIR_COLOR[look.hairColor] || "black", eyeBlack: !!look.eyeBlack, build: OLD_BUILD[look.build] || "balanced", ...extra,
    });
  }
  const raw = look.player && typeof look.player === "object" ? look.player : look; // (an exported wrapper)
  const c = { ...raw, ...extra };
  if (c.headband && c.headband !== "none" && c.headband !== "on") { c.headbandColor = c.headband; c.headband = "on"; } // (an old headband colour value, as the creator's setConfig reads it)
  return R.normalize(c);
}

// The same design as the combine's small animated sprites read it (careerLook.js)
export function legacyLook(app) {
  const a = appearanceFrom(app);
  return { skin: Math.max(0, SKIN_KEYS.indexOf(a.skinTone)), hair: TO_OLD_HAIR[a.hairStyle] || "short", hairColor: TO_OLD_HAIR_COLOR[a.hairColor] || "black", beard: TO_OLD_BEARD[a.facialHair] || "none", eyeBlack: !!a.eyeBlack, build: TO_OLD_BUILD[a.build] || "standard" };
}

// A club's uniform as the renderer's overrides: jersey, its numbers, the sleeve stripes and the pants.
export function teamColors(team) {
  if (!team) return null;
  try { const u = uniformFor(team); if (u?.jersey) return { jerseyHex: u.jersey, numberHex: u.number, stripeHex: u.sleeve, pantsHex: u.pants }; } catch { /* a club without a uniform entry */ }
  return team.clr ? { jerseyHex: team.clr, numberHex: team.ac && team.ac !== team.clr ? team.ac : undefined } : null;
}
// his saved kit (careerize's face.kit) as colours: the club's full uniform when it's there, else its two colours
export function kitColors(kit) {
  if (!kit) return null;
  if (kit.uni) return kit.uni;
  return kit.clr ? { jerseyHex: kit.clr, numberHex: kit.ac && kit.ac !== kit.clr ? kit.ac : undefined } : null;
}

// Drawn once per look and kept (the creator's advice: never rebuild a sprite every frame).
const cache = new Map();
const spriteEntry = (app, colors, kind, scale) => {
  if (typeof document === "undefined") return null;
  const a = { ...appearanceFrom(app), ...(colors || {}) }, k = JSON.stringify([kind, scale, a]);
  let e = cache.get(k);
  if (!e) {
    try { const cv = kind === "portrait" ? R.createPortrait(a, scale) : R.createCanvas(a, scale); e = { url: cv.toDataURL("image/png"), gems: cv.gems || [] }; } catch { return null; }
    if (cache.size > 160) cache.delete(cache.keys().next().value);
    cache.set(k, e);
  }
  return e;
};
export function spriteURL(app, colors = null, kind = "full", scale = 1) { return spriteEntry(app, colors, kind, scale)?.url || null; }
// where his diamonds sit, as fractions of the image (at most n, spread across his chains, pendant, ears and grill), to twinkle
export function spriteGems(app, colors = null, kind = "full", n = 5) {
  const g = spriteEntry(app, colors, kind, 1)?.gems || [], w = kind === "portrait" ? PORTRAIT : SPRITE_W, h = kind === "portrait" ? PORTRAIT : SPRITE_H;
  const pick = g.length <= n ? g : Array.from({ length: n }, (_, i) => g[Math.floor(((i + 0.5) * g.length) / n)]);
  return pick.map(([x, y]) => [(x + 0.5) / w, (y + 0.5) / h]);
}
