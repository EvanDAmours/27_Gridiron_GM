// The player creator's own pictures of him (V31 rev 2): the front-facing card (src/v26/frontPortrait.js), with
// the revised curly top, afro and braids, side locks behind the ears, shaped studs, and a Helmet on/off view in
// the field helmet, cage and visor. Used by the creator only; the rest of the game keeps careerAppearance.js.
// The same 128 x 256 card and 88 x 88 head crop as the V4.1 sprites; his diamonds twinkle on his own ice.
import { renderFrontPortrait, formatFrontPortrait } from "./v26/frontPortrait.js";
import { normalize } from "./v26/appearance.js";
import { PlayerSpriteRenderer as R, appearanceFrom } from "./careerAppearance.js";

const make = (w, h) => Object.assign(document.createElement("canvas"), { width: w, height: h });
const cache = new Map();
// colours: his club's (jerseyHex, numberHex, stripeHex, pantsHex) once he has one; before that his picked jersey
// and pants. team: the club for the helmet's shell and decal; without one the helmet takes the jersey colour.
function entry(app, colors, kind, helmetOn, team) {
  if (typeof document === "undefined") return null;
  const a = { ...appearanceFrom(app), ...(colors || {}) }, k = JSON.stringify([kind, helmetOn, team || "", a]);
  let e = cache.get(k);
  if (!e) {
    try {
      const jersey = a.jerseyHex || R.palettes.JERSEY_COLORS[a.jerseyColor], num = a.numberHex || "#ffffff";
      const look = normalize({ ...a, stripeHex: a.stripeHex || num });
      const front = renderFrontPortrait(make, look, { team: team || { clr: jersey, ac: num }, kit: "home", customKit: true, helmetOn });
      const fmt = (c) => (kind === "portrait" ? formatFrontPortrait(make, c, 88) : c), cv = fmt(front);
      /* (where his stones sit: this picture's own ice, found by drawing him again without it and keeping the
         bright pixels that changed, so a twinkle is always on the chain, the stud or the grill) */
      const bare = fmt(renderFrontPortrait(make, normalize({ ...a, stripeHex: a.stripeHex || num, necklace: "none", necklace2: "none", necklace3: "none", pendant: "none", earrings: "none", leftEarring: "none", rightEarring: "none", grill: "none" }), { team: team || { clr: jersey, ac: num }, kit: "home", customKit: true, helmetOn }));
      const gems = iceAt(cv, bare);
      e = { url: cv.toDataURL("image/png"), gems };
    } catch { return null; }
    if (cache.size > 160) cache.delete(cache.keys().next().value);
    cache.set(k, e);
  }
  return e;
}
// the bright pixels of his jewellery (in the picture, not the one without it), thinned to one per few pixels
function iceAt(cv, bare) {
  const w = cv.width, h = cv.height, A = cv.getContext("2d").getImageData(0, 0, w, h).data, B = bare.getContext("2d").getImageData(0, 0, w, h).data, out = [], step = w > 100 ? 4 : 3, taken = new Set();
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * 4; if (A[i + 3] < 200) continue;
    if (Math.abs(A[i] - B[i]) + Math.abs(A[i + 1] - B[i + 1]) + Math.abs(A[i + 2] - B[i + 2]) < 40) continue;
    if (A[i] * 0.3 + A[i + 1] * 0.59 + A[i + 2] * 0.11 < 175) continue;
    const cell = `${Math.floor(x / step)},${Math.floor(y / step)}`; if (taken.has(cell)) continue; taken.add(cell); out.push([x, y]);
  }
  return out.sort((p, q) => p[0] - q[0]);
}
export const creatorURL = (app, colors, kind = "full", helmetOn = false, team = null) => entry(app, colors, kind, helmetOn, team)?.url || null;
export function creatorGems(app, colors, kind = "full", helmetOn = false, team = null, n = 5) {
  const g = entry(app, colors, kind, helmetOn, team)?.gems || [], w = kind === "portrait" ? 88 : 128, h = kind === "portrait" ? 88 : 256;
  const pick = g.length <= n ? g : Array.from({ length: n }, (_, i) => g[Math.floor(((i + 0.5) * g.length) / n)]);
  return pick.map(([x, y]) => [(x + 0.5) / w, (y + 0.5) / h]);
}
