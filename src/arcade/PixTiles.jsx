// The arcade's look for buttons outside the field: the 5x7 pixel font on a dark tile with a coloured
// bar along the bottom, like the BULLET / LOB and MENU chips drawn on the field itself. Used for the
// live game's controls on a phone held upright.
import React, { useEffect, useRef } from "react";
import { pixText, pixWidth } from "./pixfont.js";

// a line of pixel text, crisp on any screen
export function Pix({ text, color = "#fff", px = 2 }) {
  const ref = useRef(null), w = pixWidth(text, px), h = 7 * px;
  useEffect(() => {
    const c = ref.current; if (!c) return;
    const d = window.devicePixelRatio || 1;
    c.width = Math.ceil(w * d); c.height = Math.ceil(h * d);
    const ctx = c.getContext("2d"); ctx.setTransform(d, 0, 0, d, 0, 0); ctx.clearRect(0, 0, w, h);
    pixText(ctx, text, 0, 0, px, color);
  }, [text, color, px, w, h]);
  return <canvas ref={ref} aria-hidden="true" style={{ width: w, height: h, display: "block", imageRendering: "pixelated" }} />;
}

const tileBase = { flex: 1, minWidth: 0, minHeight: 46, padding: "0 6px", border: 0, borderRadius: 0, display: "flex", alignItems: "center", justifyContent: "center", gap: 6, cursor: "pointer", WebkitTapHighlightColor: "transparent" };

// one tile: its label in pixels, its colour along the bottom (lit when it's on)
export function PixTile({ label, color = "#fff", on = false, onClick, aria, grow = 1 }) {
  return (
    <button type="button" onClick={onClick} aria-label={aria || label} aria-pressed={on || undefined}
      style={{ ...tileBase, flex: grow, background: on ? "rgba(26,34,52,.98)" : "rgba(8,10,16,.9)", boxShadow: `inset 0 -3px 0 ${color}${on ? "" : "aa"}` }}>
      <Pix text={label} color={color} />
    </button>
  );
}

// two tiles as one switch (PLAY | WATCH): the chosen side lit in its colour
export function PixSwitch({ items, value, onPick, grow = 2, aria }) {
  return (
    <div role="radiogroup" aria-label={aria} style={{ flex: grow, minWidth: 0, display: "flex", background: "rgba(8,10,16,.9)" }}>
      {items.map((it) => { const on = it.key === value; return (
        <button key={it.key} type="button" role="radio" aria-checked={on} aria-label={it.aria || it.label} onClick={() => onPick(it.key)}
          style={{ ...tileBase, background: on ? "rgba(26,34,52,.98)" : "transparent", boxShadow: on ? `inset 0 -3px 0 ${it.color}` : "inset 0 -3px 0 #ffffff14" }}>
          <Pix text={it.label} color={on ? it.color : "#6b7385"} />
        </button>
      ); })}
    </div>
  );
}
