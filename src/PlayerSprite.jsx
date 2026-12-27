// Your career player as the V4.1 renderer draws him (careerAppearance.js): the full 128 x 256 body or the
// 88 x 88 portrait, pixel for pixel (nearest-neighbour, never smoothed), at the height asked, in his club's
// colours when given them.
import React from "react";
import { spriteURL, SPRITE_W, SPRITE_H, PORTRAIT } from "./careerAppearance.js";

export default function PlayerSprite({ app, colors = null, kind = "full", height, style, alt = "" }) {
  const url = spriteURL(app, colors, kind);
  if (!url) return null;
  const w0 = kind === "portrait" ? PORTRAIT : SPRITE_W, h0 = kind === "portrait" ? PORTRAIT : SPRITE_H, h = height ?? h0;
  return <img src={url} alt={alt} draggable="false" width={Math.round((h * w0) / h0)} height={h} style={{ display: "block", imageRendering: "pixelated", flex: "none", ...style }} />;
}
