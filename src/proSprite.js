// Every picture of your pro outside the game itself (the Career tab, the newspaper, the moments, the Hall of Fame,
// the roster faces) comes from the locker room's own painter (creatorSprite.js), so he looks the same everywhere:
// the same kit trim, socks, shoes, hair and ice as the preview you dressed him in. Same signatures as
// careerAppearance.js's spriteURL / spriteGems (a 128 x 256 card, an 88 x 88 head; scale is a pixel-exact blow-up).
import { creatorURL, creatorGems } from "./creatorSprite.js";
import { spriteURL as oldURL, spriteGems as oldGems } from "./careerAppearance.js";

const big = new Map();
function scaled(url, kind, scale) {
  const k = scale + "|" + url; let e = big.get(k); if (e !== undefined) return e;
  const w = kind === "portrait" ? 88 : 128, h = kind === "portrait" ? 88 : 256;
  e = null;
  const im = new Image();
  im.src = url;
  /* (a data: URL decodes at once in every browser we run in; if it hasn't, show the 1x picture this time) */
  if (im.complete && im.naturalWidth) {
    const cv = Object.assign(document.createElement("canvas"), { width: w * scale, height: h * scale }), g = cv.getContext("2d");
    g.imageSmoothingEnabled = false; g.drawImage(im, 0, 0, w * scale, h * scale); e = cv.toDataURL("image/png");
    if (big.size > 60) big.delete(big.keys().next().value);
    big.set(k, e);
  }
  return e;
}
export function spriteURL(app, colors = null, kind = "full", scale = 1) {
  const url = creatorURL(app, colors, kind);
  if (!url) return oldURL(app, colors, kind, scale);
  return scale > 1 ? scaled(url, kind, scale) || url : url;
}
export function spriteGems(app, colors = null, kind = "full", n = 5) {
  return creatorURL(app, colors, kind) ? creatorGems(app, colors, kind, false, null, n) : oldGems(app, colors, kind, n);
}
