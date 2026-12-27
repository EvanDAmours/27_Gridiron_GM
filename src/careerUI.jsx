// Career Mode's shared pieces, in Easy Mode's look: the pixel lettering, the chunky buttons, the palette.
import React from "react";
import { pixText, pixWidth } from "./arcade/pixfont.js";

export const SANS = '"Segoe UI", "Open Sans", system-ui, sans-serif';
export const SERIF = 'Georgia, "Times New Roman", serif';
export const BLUE = "#1d4ed8", DEEP = "#0b2a8f", INK = "#151515";
export const H = { fontFamily: SANS, fontWeight: 800, color: "#fff", textShadow: "2px 2px 0 #0a1f6b" };
export const GOLD = { fontFamily: SANS, fontWeight: 800, color: "#ffb300", textShadow: "2px 2px 0 #3a2200" };
export const ORD = ["", "first", "second", "third", "fourth", "fifth", "sixth", "seventh"];
export const nth = (n) => `${n}${["th", "st", "nd", "rd"][(n % 100 > 10 && n % 100 < 14) ? 0 : n % 10 < 4 ? n % 10 : 0] || "th"}`;

export function Pix({ text, px = 3, color = "#fff", shadow = "#0a1f6b" }) {
  const ref = React.useRef(null), w = pixWidth(text, px) + px, h = px * 8;
  React.useEffect(() => { const c = ref.current; if (!c) return; const x = c.getContext("2d"); x.clearRect(0, 0, w, h); if (shadow) pixText(x, text, px, px, px, shadow); pixText(x, text, 0, 0, px, color); }, [text, px, color, shadow, w, h]);
  return <canvas ref={ref} width={w} height={h} aria-label={text} role="img" style={{ display: "block", imageRendering: "pixelated", maxWidth: "100%" }} />;
}
export const Btn = ({ children, onClick, disabled, kind = "gold", style }) => (
  <button className="ez-btn" onClick={onClick} disabled={disabled} style={{ fontFamily: SANS, fontWeight: 800, fontSize: 18, padding: "14px 26px", border: 0, cursor: disabled ? "default" : "pointer", opacity: disabled ? 0.55 : 1,
    background: kind === "gold" ? "#ffb300" : kind === "dark" ? "#0b1d63" : "#fff", color: kind === "gold" ? "#1a1000" : kind === "dark" ? "#fff" : DEEP, boxShadow: kind === "gold" ? "0 4px 0 #8a5a00" : kind === "dark" ? "0 4px 0 #050d33" : "0 4px 0 #9fb2e8", ...style }}>{children}</button>);

