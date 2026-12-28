// Diamonds that catch the light: a small pixel four-point star over a few of his stones (spriteGems), each
// flashing in turn, frame by frame like an old game (steps, no smooth fade). Off when the device asks for less motion.
import React from "react";

const CSS = `@keyframes ggmGlint {
  0% { transform: translate(-50%, -50%) scale(0); opacity: 0 }
  52% { transform: translate(-50%, -50%) scale(.45); opacity: 1 }
  60% { transform: translate(-50%, -50%) scale(1); opacity: 1 }
  72% { transform: translate(-50%, -50%) scale(.7); opacity: 1 }
  80% { transform: translate(-50%, -50%) scale(1); opacity: 1 }
  88% { transform: translate(-50%, -50%) scale(.45); opacity: 1 }
  94% { transform: translate(-50%, -50%) scale(0); opacity: 0 }
  100% { transform: translate(-50%, -50%) scale(0); opacity: 0 }
}
@media (prefers-reduced-motion: reduce) { .ggm-glint { animation: none !important; opacity: 0 !important } }`;

// gems: [fx, fy] fractions of the image; px: the size of one art pixel on screen
export default function Sparkles({ gems, px = 1 }) {
  if (!gems?.length) return null;
  const s = Math.max(10, Math.round(11 * px));
  return (
    <>
      <style>{CSS}</style>
      {gems.map(([x, y], i) => (
        <svg key={i} className="ggm-glint" aria-hidden viewBox="0 0 7 7" width={s} height={s} shapeRendering="crispEdges"
          style={{ position: "absolute", left: `${x * 100}%`, top: `${y * 100}%`, pointerEvents: "none", transform: "translate(-50%, -50%) scale(0)", opacity: 0, filter: "drop-shadow(0 0 1px #bfefff)",
            animation: `ggmGlint ${2.2 + (i % 3) * 0.45}s steps(1, end) ${-(i * 0.83) % 2.2}s infinite` }}>
          <rect x="3" y="0" width="1" height="7" fill="#d8f6ff" />
          <rect x="0" y="3" width="7" height="1" fill="#d8f6ff" />
          <rect x="3" y="1" width="1" height="5" fill="#fff" />
          <rect x="1" y="3" width="5" height="1" fill="#fff" />
          <rect x="2" y="2" width="3" height="3" fill="#fff" opacity=".55" />
        </svg>))}
    </>);
}
