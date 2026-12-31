// The title page in Career Mode's retro look (careerUI.jsx): 8-bit art, chunky tiles, and on a phone a
// card asking you to add the game to the home screen (full screen, and it plays offline).
import React, { useEffect, useRef, useState } from "react";
import { SANS, SERIF } from "./careerUI.jsx";
import { trophySprite } from "./arcade/lombardi.js";

// Any picture as 8-bit art: shrunk to `res` pixels tall, its edges made hard and its colours stepped,
// then shown at `size` with no smoothing.
export function PixImg({ src, res = 28, size = 84, alt = "" }) {
  const ref = useRef(null);
  useEffect(() => {
    let dead = false; const im = new Image();
    im.onload = () => {
      if (dead || !ref.current) return;
      const w = Math.max(1, Math.round((im.naturalWidth * res) / im.naturalHeight)), c = ref.current; c.width = w; c.height = res;
      const x = c.getContext("2d"); x.imageSmoothingEnabled = true; x.drawImage(im, 0, 0, w, res);
      const d = x.getImageData(0, 0, w, res), p = d.data, step = (v) => Math.min(255, Math.round(v / 36) * 36);
      for (let i = 0; i < p.length; i += 4) { if (p[i + 3] < 110) { p[i + 3] = 0; continue; } p[i + 3] = 255; p[i] = step(p[i]); p[i + 1] = step(p[i + 1]); p[i + 2] = step(p[i + 2]); }
      x.putImageData(d, 0, 0);
    };
    im.src = src;
    return () => { dead = true; };
  }, [src, res]);
  return <canvas ref={ref} role="img" aria-label={alt} style={{ height: size, width: "auto", imageRendering: "pixelated", display: "block", filter: "drop-shadow(3px 3px 0 #0a1f6b)" }} />;
}

// The Lombardi Trophy, the arcade's own 8-bit sprite (the one handed over at the trophy ceremony)
export function PixLombardi({ size = 96 }) {
  const ref = useRef(null);
  useEffect(() => {
    let dead = false;
    trophySprite().then((sp) => { const c = ref.current; if (dead || !sp || !c) return; c.width = sp.width; c.height = sp.height; const x = c.getContext("2d"); x.imageSmoothingEnabled = false; x.drawImage(sp, 0, 0); });
    return () => { dead = true; };
  }, []);
  return <canvas ref={ref} role="img" aria-label="Lombardi Trophy" style={{ height: size, width: "auto", imageRendering: "pixelated", display: "block", filter: "drop-shadow(3px 3px 0 #0a1f6b)" }} />;
}

// A chunky tile: a title and a line under it. gold: the one to press first.
const SMALL = typeof window !== "undefined" && Math.min(window.innerWidth, window.innerHeight) < 500; // (a phone: tighter tiles, so the page fits without scrolling)
export const tileStyle = (kind) => ({
  display: "block", width: "100%", boxSizing: "border-box", textAlign: "center", fontFamily: SANS, cursor: "pointer", border: 0, padding: SMALL ? "8px 12px 7px" : "12px 16px 11px",
  background: kind === "gold" ? "#ffb300" : kind === "white" ? "#fff" : "#0b1d63", color: kind === "gold" ? "#1a1000" : kind === "white" ? "#0b2a8f" : "#fff",
  boxShadow: kind === "gold" ? "0 4px 0 #8a5a00" : kind === "white" ? "0 4px 0 #9fb2e8" : "0 4px 0 #050d33",
});
export function TileBody({ title, sub }) {
  return (<>
    <span style={{ display: "block", fontWeight: 800, fontSize: SMALL ? 16.5 : 18, letterSpacing: 0.5, lineHeight: 1.15 }}>{title}</span>
    {sub && <span style={{ display: "block", fontFamily: SERIF, fontSize: SMALL ? 13 : 13.5, fontWeight: 400, opacity: 0.85, marginTop: 3 }}>{sub}</span>}
  </>);
}
export function Tile({ title, sub, kind = "dark", onClick, style }) {
  return <button type="button" className="ez-btn" onClick={onClick} style={{ ...tileStyle(kind), ...style }}><TileBody title={title} sub={sub} /></button>;
}

// ---- add to the home screen ----
// Chrome on Android offers its own install prompt: kept here when it comes, for the card's button.
let installEvt = null;
if (typeof window !== "undefined") window.addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); installEvt = e; });
const HINT_KEY = "gm_install_hint";
// A new player: this device first opened the game within the last day (marked on the first visit). Anyone who
// was here before then is a returning player, and the install card isn't for them.
const SEEN_KEY = "gm_first_seen";
// (Marked as the game loads, before anything else writes: a device that already holds the game's settings or
// saves from before there was a mark is a returning player's.)
if (typeof localStorage !== "undefined") try {
  if (!localStorage.getItem(SEEN_KEY)) { let old = false; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i) || ""; if (/^(gm_last_login|gm_autosave|gm_slot_|ggm_my_hof|arcade_)/.test(k)) { old = true; break; } /* (signs of an earlier visit: the last-login date every version since v34 keeps, saves, arcade settings) */ } localStorage.setItem(SEEN_KEY, String(old ? 1 : Date.now())); }
} catch { /* no storage */ }
export function newPlayer() {
  try { const t = +localStorage.getItem(SEEN_KEY); return !!t && Date.now() - t < 864e5; } catch { return false; }
}
export const installed = () => { try { return matchMedia("(display-mode: standalone)").matches || matchMedia("(display-mode: fullscreen)").matches || navigator.standalone === true; } catch { return false; } };
const isIOS = () => /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
// For a new player on a phone, in the browser (not opened from the home screen), until it's put away
export function InstallHint({ mobile, fresh = false, tight = false }) {
  const [shut, setShut] = useState(() => { try { return localStorage.getItem(HINT_KEY) === "1"; } catch { return false; } });
  const [, bump] = useState(0);
  useEffect(() => { const on = () => bump((n) => n + 1); window.addEventListener("beforeinstallprompt", on); return () => window.removeEventListener("beforeinstallprompt", on); }, []);
  if (!mobile || !fresh || shut || installed()) return null;
  const close = () => { try { localStorage.setItem(HINT_KEY, "1"); } catch { /* no storage */ } setShut(true); };
  const ios = isIOS(), steps = ios ? "In Safari, tap Share (the square with the arrow), then Add to Home Screen." : "Open the browser menu (the three dots), then Add to Home screen or Install app.";
  return (
    <div style={{ background: "#fff", boxShadow: "0 0 0 3px #0b2a8f, 5px 5px 0 3px #0a1f6b", padding: "10px 12px", margin: tight ? "4px 0 0" : "0 0 14px", textAlign: "left", fontFamily: SANS }}>
      <div style={{ display: "flex", alignItems: "flex-start", gap: 10 }}>
      <div style={{ flex: 1, minWidth: 0 }}>
      <div style={{ fontWeight: 800, fontSize: 16, color: "#0b2a8f" }}>Add the game to your home screen</div>
      <div style={{ fontFamily: SERIF, fontSize: 13.5, color: "#333", marginTop: 3, lineHeight: 1.35 }}>Full screen with no browser bars, and it plays offline. {installEvt ? "" : steps}</div>
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 6, flex: "none" }}>
        {installEvt && <button type="button" className="ez-btn" onClick={async () => { try { installEvt.prompt(); const r = await installEvt.userChoice; if (r?.outcome === "accepted") close(); } catch { /* the browser said no */ } installEvt = null; bump((n) => n + 1); }} style={{ ...tileStyle("gold"), width: "auto", padding: "9px 16px", fontWeight: 800, fontSize: 15 }}>Install</button>}
        <button type="button" className="ez-btn" onClick={close} style={{ ...tileStyle("dark"), width: "auto", padding: "9px 16px", fontWeight: 800, fontSize: 15 }}>{installEvt ? "Not now" : "Got it"}</button>
      </div>
      </div>
    </div>
  );
}
