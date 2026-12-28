// The Lombardi Trophy art (assets/lombardi.webp, the one the trophy shelves and the bracket use), as an
// 8-bit sprite: the same sprite stands over Easy Mode's playoff tree and is handed over at the trophy
// ceremony. (A URL, not an import, so the arcade still loads under Node for its tests.)
const LOMBARDI_ART = new URL("../assets/lombardi.webp", import.meta.url).href;
// The Lombardi Trophy in pixels, the arcade's Super Bowl sprite: the trophy ceremony on the field
// (retro.js) and the Super Bowl at the heart of Easy Mode's playoff tree (EasyShell.jsx). On its own
// so a screen can draw it without pulling in the field. A silver football on a tapered stand, standing
// on (x, y) bottom-centre; u is the size of one unit in pixels.
let sbReady = null; // (the sprite, once made)
// standing on (x, y) bottom-centre, about 13 units tall (u: one unit in pixels), drawn with no smoothing
export function drawLombardi(ctx, x, y, u) {
  if (!sbReady && typeof document !== "undefined") { if (!sbReady) trophySprite().then((sp) => { if (sp) sbReady = sp; }); }
  if (sbReady) { const h = Math.round(13 * u), w = Math.round((sbReady.width * h) / sbReady.height), s = ctx.imageSmoothingEnabled; ctx.imageSmoothingEnabled = false; ctx.drawImage(sbReady, Math.round(x - w / 2), Math.round(y - h), w, h); ctx.imageSmoothingEnabled = s; return; }
  // (until it's loaded: a plain silver trophy in rectangles)
  const R = (dx, dy, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x + dx * u), Math.round(y - dy * u), Math.max(1, Math.round(w * u)), Math.max(1, Math.round(h * u))); };
  R(-3, 2, 6, 2, "#2b2f36"); R(-3, 2, 6, 0.5, "#9aa3ad"); // the base
  for (let i = 0; i < 6; i++) { const w = 3.2 - i * 0.35; R(-w / 2, 3 + i, w, 1.05, i % 2 ? "#cfd5dc" : "#e5e9ee"); } // the stand, tapering up
  R(-0.3, 8.6, 0.6, 1.2, "#f8fafc");
  // the ball, tipped back, with its laces
  ctx.save(); ctx.translate(Math.round(x + 0.4 * u), Math.round(y - 10.6 * u)); ctx.rotate(-0.55);
  ctx.fillStyle = "#c7cdd4"; ctx.beginPath(); ctx.ellipse(0, 0, 2.6 * u, 1.6 * u, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#eef2f6"; ctx.beginPath(); ctx.ellipse(-0.5 * u, -0.5 * u, 1.6 * u, 0.7 * u, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#8a939e"; ctx.fillRect(Math.round(-1.2 * u), Math.round(-0.15 * u), Math.round(2.4 * u), Math.max(1, Math.round(0.3 * u)));
  for (let i = -1; i <= 1; i++) ctx.fillRect(Math.round(i * 0.7 * u - 0.1 * u), Math.round(-0.45 * u), Math.max(1, Math.round(0.25 * u)), Math.max(1, Math.round(0.9 * u)));
  ctx.restore();
  // a glint that comes and goes
  const g = (performance.now() / 600) % 3; if (g < 0.5) { ctx.fillStyle = "rgba(255,255,255,.9)"; const a = g * 2; ctx.fillRect(Math.round(x - 1.2 * u), Math.round(y - (11.5 + a) * u), Math.max(1, Math.round(0.5 * u)), Math.max(1, Math.round(0.5 * u))); }
}
export const SB_TROPHY_H = 56, SB_RAMP = [[52, 58, 72], [98, 108, 124], [150, 159, 173], [198, 205, 215], [236, 240, 246], [255, 255, 255]];
let sbSprite = null;
export function trophySprite() {
  return (sbSprite ||= new Promise((ok) => {
    const im = new Image();
    im.onerror = () => ok(null);
    im.onload = () => { try {
      // the art's own box (its transparent margins trimmed)
      const fw = im.naturalWidth, fh = im.naturalHeight, f = document.createElement("canvas"); f.width = fw; f.height = fh;
      const fc = f.getContext("2d"); fc.drawImage(im, 0, 0); const fd = fc.getImageData(0, 0, fw, fh).data;
      let x0 = fw, y0 = fh, x1 = 0, y1 = 0;
      for (let y = 0; y < fh; y++) for (let x = 0; x < fw; x++) if (fd[(y * fw + x) * 4 + 3] > 20) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
      if (x1 < x0) return ok(null);
      const H = SB_TROPHY_H, W = Math.max(8, Math.round(((x1 - x0 + 1) * H) / (y1 - y0 + 1)));
      const cv = document.createElement("canvas"); cv.width = W + 2; cv.height = H + 2; const c = cv.getContext("2d");
      c.imageSmoothingEnabled = true; c.imageSmoothingQuality = "high"; c.drawImage(im, x0, y0, x1 - x0 + 1, y1 - y0 + 1, 1, 1, W, H);
      const d = c.getImageData(0, 0, W + 2, H + 2), a = d.data, n = (W + 2) * (H + 2), solid = new Uint8Array(n), lum = (o) => 0.3 * a[o] + 0.59 * a[o + 1] + 0.11 * a[o + 2];
      // the ramp's steps fall at the trophy's own shades (it's mostly bright: fixed steps would wash it out)
      const ls = []; for (let i = 0; i < n; i++) if (a[i * 4 + 3] > 120) ls.push(lum(i * 4)); ls.sort((p, q) => p - q);
      const cut = [0.12, 0.3, 0.52, 0.75, 0.93].map((q) => ls[Math.floor(q * (ls.length - 1))]);
      for (let i = 0; i < n; i++) { const o = i * 4; if (a[o + 3] > 120) { const L = lum(o), k = cut.filter((v) => L > v).length, [r, g, b] = SB_RAMP[k]; a[o] = r; a[o + 1] = g; a[o + 2] = b; a[o + 3] = 255; solid[i] = 1; } else a[o + 3] = 0; }
      // a one-pixel dark outline, like a sprite
      const w2 = W + 2;
      for (let i = 0; i < n; i++) { if (solid[i]) continue; const x = i % w2; if ((x > 0 && solid[i - 1]) || (x < w2 - 1 && solid[i + 1]) || solid[i - w2] || solid[i + w2]) { const o = i * 4; a[o] = 10; a[o + 1] = 16; a[o + 2] = 40; a[o + 3] = 255; } }
      c.putImageData(d, 0, 0); ok(cv);
    } catch { ok(null); } };
    im.src = LOMBARDI_ART;
  }));
}
