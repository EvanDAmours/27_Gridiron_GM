// A trophy, as 8-bit art: the trophy room's artwork drawn small, its colours cut down to an 8-bit palette
// (eight levels a channel) and blown up with no smoothing, like PixelLogo does for club logos. One not won
// yet is a dark silhouette: you can see what you're playing for.
import React, { useEffect, useRef } from "react";

export default function PixelTrophy({ src, res = 30, height = 72, lit = true, label, style }) {
  const ref = useRef(null);
  useEffect(() => {
    const cv = ref.current; if (!cv || !src) return;
    let live = true;
    const im = new Image(); im.src = src;
    im.onload = () => {
      if (!live) return;
      const k = res / im.naturalHeight, w = Math.max(1, Math.round(im.naturalWidth * k));
      cv.width = w; cv.height = res;
      const c = cv.getContext("2d"); if (!c) return;
      c.clearRect(0, 0, w, res); c.imageSmoothingEnabled = true; c.drawImage(im, 0, 0, w, res);
      const d = c.getImageData(0, 0, w, res), p = d.data;
      for (let i = 0; i < p.length; i += 4) {
        p[i + 3] = p[i + 3] > 110 ? 255 : 0; // (hard edges: pixels, not a blur)
        if (lit) for (let j = 0; j < 3; j++) p[i + j] = Math.round(p[i + j] / 36.43) * 36.43; // (8 levels a channel)
        else { const g = (p[i] + p[i + 1] + p[i + 2]) / 3; p[i] = p[i + 1] = p[i + 2] = 40 + g * 0.18; } // (not won: a dark shape)
      }
      c.putImageData(d, 0, 0);
      cv.style.width = `${Math.round((w / res) * height)}px`;
    };
    return () => { live = false; };
  }, [src, res, height, lit]);
  return <canvas ref={ref} width={1} height={res} role="img" aria-label={label} style={{ height, width: Math.round(height * 0.5), imageRendering: "pixelated", flexShrink: 0, filter: lit ? "drop-shadow(3px 3px 0 #0a1f6b)" : "none", opacity: lit ? 1 : 0.55, ...style }} />;
}
