// The player creator's own pictures of him (V31 rev 2): the front-facing card (src/v26/frontPortrait.js), with
// the revised curly top, afro and braids, side locks behind the ears, shaped studs, and a Helmet on/off view in
// the field helmet, cage and visor. Used by the creator only; the rest of the game keeps careerAppearance.js.
// The same 128 x 256 card and 88 x 88 head crop as the V4.1 sprites, so his diamonds twinkle in the same places.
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
      const cv = kind === "portrait" ? formatFrontPortrait(make, front, 88) : front;
      /* (where his stones sit: the V4.1 sprite's own list, the same layout; under a helmet, only what's below it) */
      const old = kind === "portrait" ? R.createPortrait(a, 1) : R.createCanvas(a, 1);
      const gems = (old.gems || []).filter(([, y]) => !helmetOn || y > 56);
      e = { url: cv.toDataURL("image/png"), gems };
    } catch { return null; }
    if (cache.size > 160) cache.delete(cache.keys().next().value);
    cache.set(k, e);
  }
  return e;
}
export const creatorURL = (app, colors, kind = "full", helmetOn = false, team = null) => entry(app, colors, kind, helmetOn, team)?.url || null;
export function creatorGems(app, colors, kind = "full", helmetOn = false, team = null, n = 5) {
  const g = entry(app, colors, kind, helmetOn, team)?.gems || [], w = kind === "portrait" ? 88 : 128, h = kind === "portrait" ? 88 : 256;
  const pick = g.length <= n ? g : Array.from({ length: n }, (_, i) => g[Math.floor(((i + 0.5) * g.length) / n)]);
  return pick.map(([x, y]) => [(x + 0.5) / w, (y + 0.5) / h]);
}
