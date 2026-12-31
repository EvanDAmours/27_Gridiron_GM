// A club's logo, pixelated: drawn small, then blown up with no smoothing (like a 16-bit sprite). Easy Mode and
// Career Mode draw every club logo this way, to keep the retro look.
import React, { useEffect, useRef } from "react";
import { logoUrl } from "./ui.jsx";

// A small logo (a bracket, a list: 32px or less) is too small for the chunky grid, which smears at that size:
// it's drawn at the screen's own pixels instead, shrunk in halving steps so the marks stay clean, with the same
// hard edges.
export default function PixelLogo({ ab, size = 48, res: res0 = 22, style }) {
  const ref = useRef(null);
  const res = size <= 32 ? Math.round(size * Math.min(3, Math.max(1, (typeof window !== "undefined" && window.devicePixelRatio) || 1))) : res0;
  useEffect(() => {
    const cv = ref.current; if (!cv || !ab) return;
    const im = new Image(); im.src = logoUrl(ab);
    im.onload = () => { const c = cv.getContext("2d"); if (!c) return; c.clearRect(0, 0, res, res); const k = Math.min(res / im.naturalWidth, res / im.naturalHeight), w = im.naturalWidth * k, h = im.naturalHeight * k; c.imageSmoothingEnabled = true; c.imageSmoothingQuality = "high";
      let src = im, sw = im.naturalWidth, sh = im.naturalHeight;
      while (sw / 2 > w && typeof document !== "undefined") { const s = document.createElement("canvas"); s.width = Math.ceil(sw / 2); s.height = Math.ceil(sh / 2); const sc = s.getContext("2d"); if (!sc) break; sc.imageSmoothingQuality = "high"; sc.drawImage(src, 0, 0, s.width, s.height); src = s; sw = s.width; sh = s.height; }
      c.drawImage(src, 0, 0, sw, sh, (res - w) / 2, (res - h) / 2, w, h);
      // hard alpha, so the edges are pixels, not a blur
      const d = c.getImageData(0, 0, res, res); for (let i = 3; i < d.data.length; i += 4) d.data[i] = d.data[i] > 110 ? 255 : 0; c.putImageData(d, 0, 0); };
  }, [ab, res]);
  return <canvas ref={ref} width={res} height={res} aria-label={ab} style={{ width: size, height: size, imageRendering: "pixelated", flexShrink: 0, filter: "drop-shadow(3px 3px 0 #0a1f6b)", ...style }} />;
}
