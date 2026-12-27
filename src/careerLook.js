// Career Mode: the player you design, as 8-bit sprites. A look is a handful of choices (skin, hair,
// hair colour, facial hair, eye black, build); from it come a head-and-shoulders bust (the player card,
// Home) and a full figure in uniform (draft day, the combine), drawn pixel by pixel on a grid and blown
// up with no smoothing, a dark outline round the figure like every sprite in the arcade.

export const SKINS = ["#f6d3b3", "#e8b48f", "#c98e63", "#a26a43", "#7a4a2c", "#4e2e1b"];
export const HAIR_COLORS = { black: "#1b1410", brown: "#4a2a17", auburn: "#7b3a1d", blond: "#d9b25a", red: "#b5502a", gray: "#9a9a9a" };
export const HAIRS = ["buzz", "short", "fade", "afro", "locs", "braids", "mohawk", "long", "bald"];
export const HAIR_NAMES = { buzz: "Buzz cut", short: "Short", fade: "High fade", afro: "Afro", locs: "Locs", braids: "Cornrows", mohawk: "Mohawk", long: "Long", bald: "Shaved" };
export const BEARDS = ["none", "stubble", "mustache", "goatee", "beard"];
export const BEARD_NAMES = { none: "Clean", stubble: "Stubble", mustache: "Mustache", goatee: "Goatee", beard: "Full beard" };
export const BUILDS = ["lean", "standard", "power"];
export const BUILD_NAMES = { lean: "Lean", standard: "Balanced", power: "Power" };
// what a build means at the combine and on the scale: lighter and quicker, or heavier and stronger
export const BUILD_FX = {
  lean: { wt: -14, ht: 1, forty: -0.06, bench: -3, vert: 1.5, cone: -0.07 },
  standard: { wt: 0, ht: 0, forty: 0, bench: 0, vert: 0, cone: 0 },
  power: { wt: 16, ht: 0, forty: 0.07, bench: 4, vert: -1.5, cone: 0.08 },
};
export const defaultLook = () => ({ skin: 2, hair: "short", hairColor: "black", beard: "none", eyeBlack: true, build: "standard" });
export function randomLook(R = Math.random) {
  const pick = (a) => a[Math.floor(R() * a.length)];
  return { skin: Math.floor(R() * SKINS.length), hair: pick(HAIRS), hairColor: pick(["black", "black", "brown", "brown", "auburn", "blond", "red"]), beard: pick(BEARDS), eyeBlack: R() < 0.5, build: "standard" };
}

const OUTLINE = "#0c1228";
const shade = (hex, k) => { const n = parseInt(hex.slice(1), 16), f = (v) => Math.max(0, Math.min(255, Math.round(v * k))); return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`; };

// a grid of colours (null is see-through), W x H
const grid = (W, H) => Array.from({ length: H }, () => Array(W).fill(null));
const put = (g, x, y, c) => { if (y >= 0 && y < g.length && x >= 0 && x < g[0].length) g[y][x] = c; };
const rect = (g, x, y, w, h, c) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) put(g, x + i, y + j, c); };

// The head, drawn into g with its top-left at (ox, oy): a 10 x 12 face with ears, hair over it.
function head(g, ox, oy, look) {
  const skin = SKINS[look.skin ?? 2] || SKINS[2], sk2 = shade(skin, 0.82), hair = HAIR_COLORS[look.hairColor] || HAIR_COLORS.black;
  const hair2 = shade(hair, 1.35);
  // face: rounded 10 x 12
  rect(g, ox + 1, oy + 1, 8, 11, skin); rect(g, ox, oy + 3, 10, 7, skin);
  put(g, ox + 1, oy + 1, null); put(g, ox + 8, oy + 1, null);
  rect(g, ox + 2, oy + 12, 6, 1, sk2); // the jaw's shadow
  put(g, ox - 1, oy + 5, skin); put(g, ox - 1, oy + 6, sk2); put(g, ox + 10, oy + 5, skin); put(g, ox + 10, oy + 6, sk2); // ears
  // eyes, brows, nose, mouth
  put(g, ox + 2, oy + 6, "#ffffff"); put(g, ox + 3, oy + 6, "#1a1a1a"); put(g, ox + 6, oy + 6, "#1a1a1a"); put(g, ox + 7, oy + 6, "#ffffff");
  rect(g, ox + 2, oy + 5, 2, 1, hair); rect(g, ox + 6, oy + 5, 2, 1, hair);
  put(g, ox + 4, oy + 8, sk2); put(g, ox + 5, oy + 8, sk2);
  rect(g, ox + 3, oy + 10, 4, 1, shade(skin, 0.6));
  if (look.eyeBlack) { rect(g, ox + 2, oy + 7, 2, 1, "#111"); rect(g, ox + 6, oy + 7, 2, 1, "#111"); }
  // facial hair
  const b = look.beard;
  if (b === "stubble") for (let y = 9; y <= 12; y++) for (let x = 1; x <= 8; x++) if ((x + y) % 2 === 0 && !(y === 10 && x >= 3 && x <= 6)) put(g, ox + x, oy + y, shade(hair, 1.15));
  if (b === "mustache" || b === "goatee" || b === "beard") rect(g, ox + 3, oy + 9, 4, 1, hair);
  if (b === "goatee") { rect(g, ox + 4, oy + 11, 2, 2, hair); }
  if (b === "beard") { rect(g, ox, oy + 7, 1, 4, hair); rect(g, ox + 9, oy + 7, 1, 4, hair); rect(g, ox + 1, oy + 9, 1, 3, hair); rect(g, ox + 8, oy + 9, 1, 3, hair); rect(g, ox + 2, oy + 11, 6, 2, hair); put(g, ox + 4, oy + 10, hair); put(g, ox + 5, oy + 10, hair); }
  // hair
  const h = look.hair;
  if (h === "buzz") { rect(g, ox + 1, oy, 8, 2, hair); put(g, ox + 1, oy, null); put(g, ox + 8, oy, null); for (let x = 1; x < 9; x += 2) put(g, ox + x, oy + 2, hair); }
  if (h === "short") { rect(g, ox + 1, oy - 1, 8, 3, hair); rect(g, ox, oy + 1, 1, 3, hair); rect(g, ox + 9, oy + 1, 1, 3, hair); put(g, ox + 2, oy - 1, hair2); put(g, ox + 3, oy - 1, hair2); }
  if (h === "fade") { rect(g, ox + 1, oy - 2, 8, 3, hair); rect(g, ox + 2, oy - 3, 6, 1, hair); put(g, ox + 3, oy - 3, hair2); for (let y = 1; y < 5; y++) { if (y % 2) { put(g, ox, oy + y, hair); put(g, ox + 9, oy + y, hair); } } }
  if (h === "afro") { rect(g, ox - 2, oy - 3, 14, 6, hair); rect(g, ox - 1, oy - 4, 12, 1, hair); rect(g, ox - 2, oy + 3, 2, 4, hair); rect(g, ox + 10, oy + 3, 2, 4, hair); put(g, ox - 2, oy - 3, null); put(g, ox + 11, oy - 3, null); put(g, ox + 2, oy - 3, hair2); put(g, ox + 3, oy - 3, hair2); }
  if (h === "locs") { rect(g, ox, oy - 2, 10, 4, hair); for (const x of [-1, 0, 9, 10]) for (let y = 1; y < 12; y++) if ((x + y) % 3 !== 0) put(g, ox + x, oy + y, y % 2 ? hair : hair2); }
  if (h === "braids") { rect(g, ox + 1, oy - 1, 8, 3, skin); for (const x of [1, 3, 5, 7]) rect(g, ox + x, oy - 1, 1, 3, hair); rect(g, ox, oy + 1, 1, 3, hair); rect(g, ox + 9, oy + 1, 1, 3, hair); }
  if (h === "mohawk") { rect(g, ox + 4, oy - 4, 2, 5, hair); put(g, ox + 4, oy - 4, hair2); for (let x = 1; x < 9; x += 2) if (x !== 5) put(g, ox + x, oy + 1, shade(hair, 1.2)); }
  if (h === "long") { rect(g, ox, oy - 2, 10, 4, hair); rect(g, ox - 1, oy + 1, 2, 12, hair); rect(g, ox + 9, oy + 1, 2, 12, hair); put(g, ox + 2, oy - 2, hair2); }
  if (h === "bald") { put(g, ox + 3, oy + 1, shade(skin, 1.18)); put(g, ox + 4, oy + 1, shade(skin, 1.18)); }
}

// a dark one-pixel outline round everything drawn
function outline(g) {
  const H = g.length, W = g[0].length, o = g.map((r) => r.slice());
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (!g[y][x] && ((x > 0 && g[y][x - 1]) || (x < W - 1 && g[y][x + 1]) || (y > 0 && g[y - 1][x]) || (y < H - 1 && g[y + 1][x]))) o[y][x] = OUTLINE;
  return o;
}

// Head and shoulders: 22 x 24. kit: { clr, ac } the jersey's colours.
export function bustGrid(look, kit = {}) {
  const g = grid(22, 24), clr = kit.clr || "#6b7280", ac = kit.ac || "#e5e7eb";
  const wide = look.build === "power" ? 1 : look.build === "lean" ? -1 : 0;
  rect(g, 3 - wide, 18, 16 + wide * 2, 6, clr); rect(g, 2 - wide, 20, 18 + wide * 2, 4, clr); // shoulders
  rect(g, 8, 17, 6, 2, SKINS[look.skin ?? 2]); rect(g, 8, 18, 6, 1, shade(SKINS[look.skin ?? 2], 0.8)); // neck
  rect(g, 8, 19, 6, 1, ac); put(g, 7, 18, ac); put(g, 14, 18, ac); // collar
  rect(g, 3 - wide, 21, 2, 1, ac); rect(g, 17 + wide, 21, 2, 1, ac); // shoulder stripes
  head(g, 6, 5, look);
  return outline(g);
}

// The full figure: 24 x 44, standing or mid-stride (frame: "stand" | "run1" | "run2" | "crouch" | "air").
// kit: { clr, ac, pants, num } (a number of up to two digits on the chest).
export function bodyGrid(look, kit = {}, frame = "stand") {
  const g = grid(24, 44), clr = kit.clr || "#6b7280", ac = kit.ac || "#e5e7eb", pants = kit.pants || "#e8e8e8";
  const skin = SKINS[look.skin ?? 2], sk2 = shade(skin, 0.82), wide = look.build === "power" ? 1 : look.build === "lean" ? -1 : 0;
  const dy = frame === "crouch" ? 4 : frame === "air" ? -2 : 0, top = 4 + dy;
  head(g, 7, top, look);
  const ty = top + 14; // the torso's top
  rect(g, 6 - wide, ty, 12 + wide * 2, 11, clr); rect(g, 5 - wide, ty + 1, 14 + wide * 2, 4, clr); // jersey
  rect(g, 10, ty, 4, 1, ac); // collar
  // sleeves and arms
  const armY = frame === "air" ? ty - 6 : ty + 1;
  if (frame === "air") { rect(g, 3 - wide, armY, 2, 7, skin); rect(g, 19 + wide, armY, 2, 7, skin); }
  else if (frame === "run1" || frame === "run2") { const f = frame === "run1" ? 1 : -1; rect(g, 3 - wide, ty + 2 - f, 2, 7, skin); rect(g, 19 + wide, ty + 2 + f, 2, 7, skin); rect(g, 3 - wide, ty + 1 - f, 2, 2, clr); rect(g, 19 + wide, ty + 1 + f, 2, 2, clr); }
  else { rect(g, 3 - wide, armY, 2, 9, skin); rect(g, 19 + wide, armY, 2, 9, skin); rect(g, 3 - wide, armY, 2, 3, clr); rect(g, 19 + wide, armY, 2, 3, clr); put(g, 3 - wide, armY + 8, sk2); put(g, 20 + wide, armY + 8, sk2); }
  // the number
  if (kit.num != null) { const s = String(kit.num).slice(0, 2), x0 = s.length === 1 ? 10 : 8; [...s].forEach((d, i) => digit(g, x0 + i * 4, ty + 4, d, ac)); }
  // pants, socks, cleats: the legs by frame
  const py = ty + 11;
  rect(g, 7 - wide, py, 10 + wide * 2, 4, pants); rect(g, 7 - wide, py, 10 + wide * 2, 1, shade(pants, 0.8)); // belt line
  const leg = (x, y, h) => { rect(g, x, y, 3, h, pants); rect(g, x, y + h, 3, 4, clr); rect(g, x, y + h + 1, 3, 1, ac); rect(g, x - 1, y + h + 4, 4, 2, "#141414"); };
  if (frame === "run1") { leg(7 - wide, py + 3, 3); rect(g, 14 + wide, py + 3, 4, 3, pants); rect(g, 16 + wide, py + 5, 3, 3, clr); rect(g, 17 + wide, py + 8, 3, 2, "#141414"); }
  else if (frame === "run2") { leg(14 + wide, py + 3, 3); rect(g, 6 - wide, py + 3, 4, 3, pants); rect(g, 5 - wide, py + 5, 3, 3, clr); rect(g, 4 - wide, py + 8, 3, 2, "#141414"); }
  else if (frame === "crouch") { leg(6 - wide, py + 3, 1); leg(15 + wide, py + 3, 1); }
  else if (frame === "air") { leg(7 - wide, py + 3, 2); leg(14 + wide, py + 3, 2); }
  else { leg(8 - wide, py + 3, 4); leg(13 + wide, py + 3, 4); }
  return outline(g);
}
// a 3 x 5 digit
const DIG = { 0: "111101101101111", 1: "010110010010111", 2: "111001111100111", 3: "111001111001111", 4: "101101111001001", 5: "111100111001111", 6: "111100111101111", 7: "111001010010010", 8: "111101111101111", 9: "111101111001111" };
function digit(g, x, y, d, c) { const b = DIG[d]; if (!b) return; for (let j = 0; j < 5; j++) for (let i = 0; i < 3; i++) if (b[j * 3 + i] === "1") put(g, x + i, y + j, c); }

// paint a grid onto a canvas context at (x, y), px pixels per cell
export function paintGrid(ctx, g, x = 0, y = 0, px = 4) {
  for (let j = 0; j < g.length; j++) for (let i = 0; i < g[j].length; i++) { const c = g[j][i]; if (c) { ctx.fillStyle = c; ctx.fillRect(x + i * px, y + j * px, px, px); } }
}
// a grid as an image (data URL), for an <img>; cached by its look
const CACHE = new Map();
export function gridURL(g, px = 1) {
  if (typeof document === "undefined") return null;
  const key = JSON.stringify(g) + px;
  if (CACHE.has(key)) return CACHE.get(key);
  const cv = document.createElement("canvas"); cv.width = g[0].length * px; cv.height = g.length * px;
  paintGrid(cv.getContext("2d"), g, 0, 0, px);
  const url = cv.toDataURL(); if (CACHE.size > 200) CACHE.clear(); CACHE.set(key, url); return url;
}
