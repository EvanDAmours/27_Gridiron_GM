// Every fictional player in Easy and Career Mode (the draft classes the game makes up, year after year)
// gets a face from the same 16-bit creator your career player is built in (playerSpriteRenderer.js),
// instead of a photo. It's drawn from his id, so it's his for life: the same look on every screen, every
// season, on any club. His skin and hair follow the heritage his name and portrait were chosen with
// (portraits.js), his build follows his position, and jewelry is the exception: the skill players
// (QB, RB, WR, TE) and the stars wear it, most linemen and defenders keep it plain.
import { PORTRAITS, nameFit } from "./portraits.js";

const HERITAGE = Object.fromEntries(PORTRAITS.map((p) => [p.id, p.tags]));
// a small seeded generator (mulberry32), so a player's look never changes
function seeded(str) {
  let h = 1779033703 ^ String(str).length;
  for (let i = 0; i < String(str).length; i++) { h = Math.imul(h ^ String(str).charCodeAt(i), 3432918353); h = (h << 13) | (h >>> 19); }
  let a = h >>> 0;
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
// pick from [value, weight] pairs
const wpick = (r, pairs) => { const tot = pairs.reduce((s, [, w]) => s + w, 0); let x = r() * tot; for (const [v, w] of pairs) { x -= w; if (x <= 0) return v; } return pairs[pairs.length - 1][0]; };

const SKIN = {
  black: [["brown", 4], ["deep", 4], ["medium", 1]],
  white: [["porcelain", 4], ["light", 5], ["medium", 0.5]],
  latino: [["olive", 4], ["light", 3], ["medium", 2], ["brown", 0.5]],
  asian: [["porcelain", 3], ["light", 5], ["olive", 0.5]],
  pacific: [["brown", 4], ["olive", 3], ["medium", 1]],
  mena: [["olive", 4], ["medium", 3], ["light", 1]],
};
const HAIR = {
  black: [["short-fade", 4], ["buzz-cut", 2], ["waves", 2], ["braids", 2], ["dreadlocks", 2], ["twists", 2], ["afro", 1], ["shaved", 1], ["curly-top", 1], ["mohawk", 0.5]],
  white: [["crew-cut", 4], ["side-part", 3], ["buzz-cut", 3], ["short-fade", 2], ["long", 1.5], ["shaved", 1], ["mohawk", 0.5]],
  latino: [["short-fade", 4], ["crew-cut", 2], ["buzz-cut", 2], ["curly-top", 2], ["side-part", 1], ["long", 1]],
  asian: [["side-part", 3], ["crew-cut", 3], ["short-fade", 2], ["buzz-cut", 2], ["long", 1]],
  pacific: [["long", 3], ["short-fade", 2], ["buzz-cut", 2], ["curly-top", 2], ["dreadlocks", 1], ["shaved", 1]],
  mena: [["short-fade", 3], ["crew-cut", 3], ["curly-top", 2], ["buzz-cut", 2]],
};
const HAIR_COLOR = {
  white: [["brown", 4], ["darkBrown", 3], ["blonde", 3], ["black", 1], ["auburn", 1]],
  latino: [["black", 5], ["darkBrown", 3]], asian: [["black", 1]], pacific: [["black", 5], ["darkBrown", 1]],
  mena: [["black", 4], ["darkBrown", 2]], black: [["black", 10], ["darkBrown", 1], ["blonde", 0.3]],
};
const SKILL = new Set(["QB", "RB", "FB", "WR", "TE"]);
const LEAN = new Set(["WR", "CB", "S", "FS", "SS", "K", "P"]);
const POWER = new Set(["LT", "LG", "C", "RG", "RT", "OL", "OT", "OG", "G", "T", "DT", "DL", "NT"]);

// His heritage: the portrait he was given, else what his name suggests, else the league's makeup.
function heritageOf(p, r) {
  const tags = HERITAGE[p.face?.pid], fit = nameFit(p.name), pk = r();
  const best = Object.entries(fit).sort((a, b) => b[1] - a[1])[0];
  if (best && best[1] >= 2) return best[0]; // a name that says it plainly (Ryo Chan, Sione Leiataua)
  if (tags?.length) return tags[Math.floor(pk * tags.length)];
  if (best) return best[0];
  return wpick(r, [["black", 6], ["white", 3], ["latino", 0.5], ["pacific", 0.4], ["asian", 0.2]]);
}

// Does he wear jewelry: skill players and stars often do, everyone else rarely.
export const blingLevel = (p) => ((p.ovr || 0) >= 88 ? 2 : SKILL.has(String(p.pos).toUpperCase()) ? 1 : 0);

// A player's sprite look (a partial creator config; appearanceFrom fills in the rest).
export function spriteLook(p) {
  const r = seeded(`look:${p.id ?? p.name}`), pos = String(p.pos || "").toUpperCase();
  const her = heritageOf(p, r);
  const hairStyle = wpick(r, HAIR[her] || HAIR.black), hairColor = wpick(r, HAIR_COLOR[her] || HAIR_COLOR.black);
  const beard = wpick(r, [["none", 5], ["stubble", 2], ["goatee", 2], ["short-beard", 1.5], ["full-beard", pos.match(/^(OL|LT|LG|C|RG|RT|DT|DL|LB|EDGE|DE)$/) ? 2 : 0.7], ["mustache", 0.4]]);
  // the jewelry rolls come first and always in the same order, so a player who becomes a star keeps
  // his face and only adds to it
  const rolls = Array.from({ length: 8 }, () => r());
  const lvl = blingLevel(p), odds = [0.12, 0.45, 0.75][lvl];
  const chains = ["silver", "gold-cuban", "cuban", "rope", "tennis", "gold-tennis", "diamond"];
  const necklace = rolls[0] < odds ? chains[Math.floor(rolls[1] * chains.length)] : "none";
  const necklace2 = lvl >= 1 && necklace !== "none" && rolls[2] < (lvl === 2 ? 0.45 : 0.18) ? chains[Math.floor(rolls[3] * chains.length)] : "none";
  const pendant = necklace !== "none" && rolls[4] < (lvl === 2 ? 0.5 : 0.25) ? ["cross", "number", "diamond", "medallion"][Math.floor(rolls[5] * 4)] : "none";
  const ear = rolls[6] < odds * 0.8 ? ["round", "princess", "round", "hoop", "cross"][Math.floor(rolls[7] * 5)] : "none";
  const grill = lvl === 2 && rolls[1] < 0.18 ? ["gold", "silver", "white-diamond", "gold-diamond"][Math.floor(rolls[3] * 4)] : "none";
  return {
    build: POWER.has(pos) ? "power" : LEAN.has(pos) ? wpick(r, [["lean", 3], ["balanced", 1]]) : wpick(r, [["balanced", 3], ["power", 1], ["lean", 1]]),
    skinTone: wpick(r, SKIN[her] || SKIN.black), faceShape: wpick(r, [["square", 2], ["oval", 2], ["angular", 1]]),
    hairStyle, hairColor, facialHair: beard, facialHairColor: hairColor,
    headband: r() < 0.12 ? "on" : "none", headbandColor: wpick(r, [["white", 3], ["black", 2], ["red", 1], ["blue", 1], ["gold", 1]]),
    wristbands: wpick(r, [["none", 3], ["both", 2], ["left", 1], ["right", 1]]), wristbandColor: wpick(r, [["white", 3], ["black", 2]]),
    gloves: wpick(r, [["white", 2], ["black", 2], ["none", 1]]), eyeBlack: r() < 0.3,
    necklace, necklace2, necklace3: "none", pendant, earrings: "none", leftEarring: ear, rightEarring: ear !== "none" && r() < 0.6 ? ear : "none", grill, grillCoverage: "upper",
  };
}
// The number on his jersey: his own if he has one, else one that suits his position, the same every time.
const NUMS = { QB: [1, 19], RB: [20, 39], FB: [40, 49], WR: [10, 19], TE: [80, 89], OL: [60, 79], DL: [90, 99], EDGE: [90, 99], LB: [40, 59], CB: [20, 39], S: [20, 39], K: [1, 9], P: [1, 9] };
const GROUP = { LT: "OL", LG: "OL", C: "OL", RG: "OL", RT: "OL", OT: "OL", OG: "OL", G: "OL", T: "OL", DT: "DL", NT: "DL", DE: "EDGE", LE: "EDGE", RE: "EDGE", MLB: "LB", OLB: "LB", ILB: "LB", FS: "S", SS: "S" };
export function spriteNumber(p) {
  if (p.num != null) return p.num;
  const pos = String(p.pos || "").toUpperCase(), [a, b] = NUMS[GROUP[pos] || pos] || [1, 99], r = seeded(`num:${p.id ?? p.name}`);
  return a + Math.floor(r() * (b - a + 1));
}
// Does he get a sprite: anyone without a real photo (real players keep their ESPN headshot).
export const usesSprite = (p) => !!p && !p.face?.espn && !p.face?.career;
