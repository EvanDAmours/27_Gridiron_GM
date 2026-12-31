// The arcade field inside the franchise's live game screen (App.jsx). It shows the same engine game
// the broadcast view does: watch it (the computer plays both offenses on the field) or take your
// own snaps (the live game's "Call plays"), and switch between the two at any snap. Every play is
// handed to the app as it's booked, so the score, the drives, the box score and the season are the
// live game's own. Loaded lazily: none of the arcade is in the GM app's first load.
import { useEffect, useRef, useState } from "react";
import { ArcadeGame, DEF_NAME } from "./game.js";
import { toggleMute, isMuted } from "./sfx.js";
import { Pix } from "./PixTiles.jsx";
import { hybrid } from "../hybrid-paint.js";

const SPEED = { Slow: 0.75, Normal: 1, Fast: 2, Condensed: 3 };
// a menu item in the arcade's own look: its label in the 5x7 pixel font on a dark tile, a coloured bar along
// the bottom (like the BULLET / LOB and MENU chips the game draws on the field), square corners
const TONE = { stop: "#ff8a7a", go: "#9be29b", arm: "#ffd166" };
function MenuTile({ label, tone, onClick, title, center = false }) {
  const c = TONE[tone] || "#fff";
  return (
    <button type="button" role="menuitem" aria-label={label} title={title} onClick={onClick}
      style={{ display: "flex", alignItems: "center", justifyContent: center ? "center" : "flex-start", width: "100%", minHeight: 40, padding: "0 10px", boxSizing: "border-box", border: 0, borderRadius: 0, cursor: "pointer", background: tone ? "rgba(26,34,52,.98)" : "rgba(8,10,16,.92)", boxShadow: `inset 0 -3px 0 ${tone ? c : "#3b4656"}`, WebkitTapHighlightColor: "transparent" }}>
      <Pix text={String(label).toUpperCase()} color={c} />
    </button>
  );
}

// aspect: the box on the page (inside a stadium it takes the field's shape, so the stands fit round it).
// full: the field already fills the screen (a phone held sideways), so no full-screen item in its menu;
// controls: the live game's own controls (pause, speed, the box score...), in the menu when the app's
// control panel isn't on the screen. Each is { k, label, onClick, keep (the menu stays open), tone }.
export default function LiveArcade({ g, userSide, watch, moments = false, onClock = null, speed, paused, teams, onEvent, apiRef, fill = false, aspect = "16 / 9", maxH = null, night = false, ceremony = null, onCeremonyDone = null, onSim = null, full = false, controls = null, career = null, onCareer = null }) {
  const ref = useRef(null), game = useRef(null);
  const cb = useRef(onEvent); cb.current = onEvent;
  const cc = useRef(onCareer); cc.current = onCareer;
  const clk = useRef(onClock); clk.current = onClock; // (the clock running between plays, for the app's scoreboard)
  // the latest settings, for a game that starts once its art has loaded
  const live = useRef({}); live.current = { speed, paused, watch, moments };
  const [loading, setLoading] = useState(null), [ready, setReady] = useState(0);
  useEffect(() => {
    let a = null, dead = false, intro = null, look = 0;
    (async () => {
      /* the pregame flyover (fly38.js, V39): the stadium, the teams' field and crews while the art loads; it lifts
         once the walk-out or the field is on screen. Not for a watched game or the trophy ceremony. */
      if (!watch && !ceremony) { try { const { flyover } = await import("../fly38.js"); if (!dead) intro = flyover(teams.h, teams.a, { wx: g?.wxE || {}, night: !!night, host: ref.current?.parentElement || null }); } catch { intro = null; } }
      /* the two clubs' player art (hybrid-paint.js, V30), in the kits they wear today, before the first frame; if it can't load (offline, say) the game plays with the classic sprites */
      try { hybrid.set(true); setLoading([0, 1]); await hybrid.init((n, tot) => { intro?.report(n, tot); if (!dead) setLoading([n, tot]); }, [{ team: teams.h.ab, kit: "home" }, { team: teams.a.ab, kit: "away" }], () => intro?.people()); }
      catch (e) { hybrid.set(false); console.warn("V30 art unavailable, classic sprites", e); }
      /* Career Mode: your player's own frames (from the look you designed) before the first snap, so his walk-out is
         ready whenever he first gets in, even in the fourth quarter. Loaded from the browser in a moment; only the
         very first time (or a new look or number) are they made here, with the bar showing it. */
      const me = career?.player;
      if (!dead && me) { try { setLoading([0, 1, me.name]); await hybrid.prepareCareer(teams[userSide].ab, userSide === "h" ? "home" : "away", me, (n, tot) => { if (!dead) setLoading([n, tot, me.name]); }); } catch { /* he plays as a stand-in */ } }
      try { await intro?.finish(); } catch { intro?.cancel(); intro = null; }
      if (dead) { intro?.cancel(); return; } setLoading(null);
      const L = live.current;
      a = new ArcadeGame(ref.current, { skipMenu: true, live: { g, userSide, watch: L.watch, moments: L.moments, teams, night, fill, career, onCareer: (d, why) => cc.current?.(d, why), onEvent: (ev, off) => cb.current?.(ev, off), onClock: (c) => clk.current?.(c) } });
      hybrid.attach(a);
      a.speed = SPEED[L.speed] || 1; a.paused = !!L.paused;
      a.onMenu = (rect) => setMenu((m) => (m ? null : rect)); // (the MENU chip in the score strip: open or close)
      game.current = a; if (apiRef) apiRef.current = a;
      if (typeof window !== "undefined") window.arcadeGame = a; // (for playtesting)
      setReady((r) => r + 1);
      if (intro) { const watchFor = () => { if (dead || !intro) return; if (a.mode !== "loading" && (a.playerEntrance ? a.playerEntrance.age >= 0.34 : a.fade < 0.28)) { intro.reveal(); intro = null; return; } look = requestAnimationFrame(watchFor); }; look = requestAnimationFrame(watchFor); }
    })();
    return () => { dead = true; cancelAnimationFrame(look); intro?.cancel(); intro = null; if (!a) return; a.release(); a.destroy(); game.current = null; if (apiRef && apiRef.current === a) apiRef.current = null; };
  }, [g]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { game.current?.setWatch(watch); }, [watch, ready]);
  useEffect(() => { game.current?.setMoments(moments); }, [moments, ready]); // (play the moments: a few drives a quarter are yours)
  useEffect(() => { if (game.current) game.current.speed = SPEED[speed] || 1; }, [speed, ready]);
  useEffect(() => { if (game.current) game.current.paused = !!paused; }, [paused, ready]);
  // you won the Super Bowl: the trophy ceremony on the field
  useEffect(() => { if (ceremony && game.current) { game.current.paused = false; game.current.startCeremony(ceremony); } }, [ceremony?.winner, ready]); // eslint-disable-line react-hooks/exhaustive-deps
  /* a tap on the ceremony, once it has played a moment: the app moves on (out of full screen, to the final) */
  const cerDone = useRef(onCeremonyDone); cerDone.current = onCeremonyDone;
  useEffect(() => { const g = game.current; if (g) g.onCeremonyDone = onCeremonyDone ? () => cerDone.current?.() : null; }, [!!onCeremonyDone, game.current]); // eslint-disable-line react-hooks/exhaustive-deps
  /* the Super Bowl MVP is named once the result is booked (it can land just after the ceremony starts) */
  useEffect(() => { const g = game.current, m = ceremony?.mvp; if (!g || !m) return; if (g.ceremony) g.ceremony.mvp = m; if (g.cerNext) g.cerNext.mvp = m; }, [ceremony?.mvp]);
  // full screen: the field alone fills the screen (F on a keyboard, or the button in its corner).
  // Where the browser has no full screen for a page (an iPhone), the same button pins the field over
  // the whole screen instead, clear of the notch and the home bar, and the game resizes to fill it.
  const canFs = typeof document !== "undefined" && !!(document.fullscreenEnabled || document.webkitFullscreenEnabled);
  const [natFs, setFs] = useState(false), [pinned, setPinned] = useState(false), fs = natFs || pinned;
  /* (out of full screen for it: the page's Continue button sits under the field, and a pinned field covers it) */
  useEffect(() => { if (!ceremony) return; setPinned(false); if (natFs) game.current?.fullscreen(false); }, [ceremony?.winner, natFs]); // eslint-disable-line react-hooks/exhaustive-deps
  // the sim button asks once more before it ends the game (a stray tap shouldn't); the ask lapses after a few seconds
  const [simArm, setSimArm] = useState(false), [defCall, setDefCall] = useState("balanced"), [sound, setSound] = useState(() => !isMuted());
  const [menu, setMenu] = useState(null); // the menu open under the MENU chip: the chip's box on the canvas
  // how hard your snaps are (the arcade's setting, kept on this device): from the next snap on
  const [diff, setDiff] = useState(() => { try { return localStorage.getItem("arcade_diff") || "pro"; } catch { return "pro"; } });
  useEffect(() => { if (game.current) game.current.menuOpen = !!menu; if (!menu) setSimArm(false); }, [menu]);
  useEffect(() => { if (game.current?.defCall) setDefCall(game.current.defCall); }, [g, ready]);
  useEffect(() => { if (!simArm) return; const t = setTimeout(() => setSimArm(false), 3500); return () => clearTimeout(t); }, [simArm]);
  // turned sideways (or back): the menu was placed for the old screen, so it closes
  useEffect(() => { const shut = () => setMenu(null); window.addEventListener("resize", shut); window.addEventListener("orientationchange", shut); return () => { window.removeEventListener("resize", shut); window.removeEventListener("orientationchange", shut); }; }, []);
  useEffect(() => {
    if (!pinned) return;
    const key = (e) => { if (e.key === "Escape") setPinned(false); }, prev = document.body.style.overflow;
    document.body.style.overflow = "hidden"; window.addEventListener("keydown", key);
    // anything else pinned to the screen (the app's controls, its tab bar) steps out of the way, so
    // nothing can sit over the field however the page above it is stacked
    const mine = ref.current?.parentElement, hid = [];
    for (const n of document.body.querySelectorAll("*")) { if (n === mine || n.contains(mine) || mine?.contains(n)) continue; const cs = getComputedStyle(n); if (cs.position === "fixed" && cs.visibility !== "hidden") { hid.push([n, n.style.visibility]); n.style.visibility = "hidden"; } }
    return () => { document.body.style.overflow = prev; window.removeEventListener("keydown", key); for (const [n, v] of hid) n.style.visibility = v; };
  }, [pinned]);
  useEffect(() => {
    const on = () => setFs(!!(document.fullscreenElement || document.webkitFullscreenElement));
    document.addEventListener("fullscreenchange", on); document.addEventListener("webkitfullscreenchange", on);
    return () => { document.removeEventListener("fullscreenchange", on); document.removeEventListener("webkitfullscreenchange", on); };
  }, []);
  return (
    <div role="application" aria-label="Arcade field" style={pinned ? { position: "fixed", inset: 0, zIndex: 9500, boxSizing: "border-box", padding: "env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)", background: "#0b0e14", overflow: "hidden" } : fill ? { position: "absolute", inset: 0, background: "#0b0e14", overflow: "hidden" } : { position: "relative", width: "100%", aspectRatio: aspect, ...(maxH ? { maxHeight: maxH } : {}), background: "#0b0e14", borderRadius: 10, overflow: "hidden" }}>
      <canvas ref={ref} tabIndex={0} style={{ display: "block", touchAction: "none", imageRendering: "pixelated", outline: "none" }} />
      {loading && <div aria-live="polite" style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 10, background: "#0b1220", pointerEvents: "none" }}>
        <Pix text={`${teams.a.ab} AT ${teams.h.ab}`} color="#ffd166" />
        <div style={{ width: 160, height: 8, background: "#1f2a3d", boxShadow: "inset 0 0 0 2px #3b4656" }}><div style={{ width: `${Math.round(100 * loading[0] / Math.max(1, loading[1]))}%`, height: "100%", background: "#9be29b" }} /></div>
        <Pix text={loading[2] ? `SUITING UP ${String(loading[2]).split(/\s+/).filter((w) => !/^(jr|sr|ii|iii|iv|v)\.?$/i.test(w)).pop().toUpperCase()}` : "SUITING UP"} color="#cbd5e1" />
      </div>}
      {/* the menu (from the MENU chip the game draws in its score strip, so nothing sits on the field):
          your defense's call, sim the rest of the game out (a second tap to be sure), full screen */}
      {menu && !ceremony && (() => {
        const cv = ref.current, ox = cv?.offsetLeft || 0, oy = cv?.offsetTop || 0, close = () => setMenu(null);
        const many = !!controls?.length && (cv?.clientWidth || 0) >= 560; // (two columns of tiles where there's room; a narrow field: one)
        return (<>
          <div onPointerDown={close} style={{ position: "absolute", inset: 0, zIndex: 3 }} />
          <div role="menu" style={{ position: "absolute", zIndex: 4, top: oy + menu.y + menu.h + 4, right: Math.max(4, (cv?.parentElement?.clientWidth || cv?.clientWidth || 0) - (ox + menu.x + menu.w)), minWidth: 200, ...(many ? { display: "grid", gridTemplateColumns: "repeat(2, max-content)" } : { display: "flex", flexDirection: "column" }), maxWidth: "calc(100% - 8px)", maxHeight: `calc(100% - ${oy + menu.y + menu.h + 10}px)`, overflowY: "auto", boxSizing: "border-box", gap: 4, padding: 4, borderRadius: 0, background: "#06080e", boxShadow: "0 0 0 2px #2c3744, 4px 4px 0 2px #000c" }}>
            {controls?.length > 0 && controls.map((c) => <MenuTile key={c.k} center={many} label={c.label} tone={c.tone} onClick={() => { c.onClick(); if (!c.keep) close(); }} />)}
            <MenuTile label={`Defense: ${DEF_NAME[defCall] || "BALANCED"}`} title="Your defense: balanced, blitz heavy, coverage or stop the run" onClick={() => { const c = game.current?.cycleDef(); if (c) setDefCall(c); }} />
            {!career && <MenuTile label={`Difficulty: ${{ rookie: "Easy", pro: "Medium", allpro: "Hard" }[diff] || "Medium"}`} title="Easy: looser coverage and more time. Hard: tight coverage, a quick rush, and the long ball into coverage rarely comes down. From the next snap." onClick={() => { const d = game.current?.cycleDiff?.(); if (d) setDiff(d); }} />}
            {/* the crowd and the sounds of the game (a phone has no M key) */}
            <MenuTile label={`Sound: ${sound ? "On" : "Off"}`} onClick={() => setSound(!toggleMute())} />
            {onSim && <MenuTile label={simArm ? "Tap again to sim" : "Sim to the end"} tone={simArm ? "arm" : null} onClick={() => { if (simArm) { setSimArm(false); close(); setPinned(false); if (natFs) game.current?.fullscreen(false); onSim(); } else setSimArm(true); }} />}
            {!full && <MenuTile label={fs ? "Exit full screen" : "Full screen"} onClick={() => { close(); if (canFs) game.current?.fullscreen(!natFs); else setPinned((v) => !v); ref.current?.focus(); }} />}
          </div>
        </>);
      })()}
    </div>
  );
}
