// The V64 Scouting Combine drills (event64.js in the handoff), as an engine the career combine screen drives:
// one canvas, the drill's scene and its player, and callbacks for the readout (onHud), the timing meter
// (onMeter), the Loft button (onLob) and the result (onFinish). The handoff's numbers are rescaled to the
// player's position and build (careerCombine.js), so a lineman's forty, a receiver's bench and everyone's
// three-cone read like a real combine line.
import { jointFrame55 } from "./combineMotion64.js";
import { passing60, passTap, gauntlet60, catchTap } from "./practice64.js";
import { pixText } from "./arcade/pixfont.js";
import { createFortyTiming, fortyActionLabel } from "./fortyTiming.js";
import { newThreeCone56, stepThreeCone56, bindJoystick56, GATES56 } from "./threeCone64.js";
import { dash59, drawThreeCone56 } from "./eventsView64.js";
import { venue } from "./venue64.js";
import { createCombineRig, drawCombineAthlete, drawBenchAthlete, prewarmCombine56 } from "./combineAnimation64.js";
import { fortyFor, benchSpec, vertFor, coneFor } from "./careerCombine.js";

// the combine kit: the venue's blue with the lime trim
export const KIT64 = { jerseyHex: "#254bfd", numberHex: "#ffffff", stripeHex: "#c5ff48", pantsHex: "#121e30" };
export const rig64 = (cfg) => createCombineRig(null, { ...cfg, ...KIT64 });

// The course's time (a clean run is about 5.6 s, a good one 6.5 to 7.5, a sloppy one 10 or more) read as a
// real three-cone: the same spread the old drill gave (class average, plus or minus 0.35 s, plus his build).
export const coneFromCourse = (pos, build, raw) => { const q = Math.max(0, Math.min(1, (raw - 6) / 5)); return coneFor(pos, build, 720 - (1 - q) * 450); };

export function createCombine64(canvas, { me, pos, build, onHud, onMeter, onLob, onFinish }) {
  const c = canvas.getContext("2d"), P = pos === "DE" ? "DL" : pos;
  // a stronger position (or build) tires later: the bar's window narrows and speeds up as the reps add up, and
  // closes at 27 of these "raw" reps (18 / B each, B his position and build's average: 1.5 times B at most)
  const benchK = 18 / benchSpec(P, build).B;
  let k = null, s = null, game = null, ready = false, paused = false, done = false, last = performance.now(), clock = 0, enabled = false, pointer = null, raf = 0, dead = false, stick = null;
  const hud = (live, cue, label, can) => { enabled = can && !paused; onHud?.({ live, cue: paused ? "PAUSED" : cue, label: paused ? "Paused" : label, can: enabled }); };
  const gauge = (p, t, r) => onMeter?.({ p, t, r });
  function select(kind) {
    cancel(); k = kind; paused = done = ready = enabled = false; clock = 0; stick?.clear(); onLob?.(null); onMeter?.(null);
    const res = k === "forty" ? 4 : 3;
    if (canvas.width !== 320 * res) { canvas.width = 320 * res; canvas.height = 168 * res; }
    c.setTransform(res, 0, 0, res, 0, 0);
    game = k === "forty" ? createFortyTiming({ fastTime: fortyFor(P, build, 10), slowTime: fortyFor(P, build, 3) }) : null;
    s = game?.state || (k === "cone" ? newThreeCone56() : { age: 0, reps: 0, miss: 0, started: false, busy: 0, load: 0, values: [], powers: [], note: "" });
  }
  function finish(v, note) {
    if (done) return; done = true; enabled = false; stick?.clear(); onLob?.(null); onMeter?.(null);
    onFinish?.(v, note);
  }
  function cancel() {
    pointer = null;
    if (!game && s) { if (s.hold) s.load = 0; s.hold = false; s.drag = false; }
  }
  function down(e) {
    if (!enabled || paused || done || !ready || pointer !== null) return;
    if (game) { game.press(clock * 1000); enabled = false; return; }
    if (k === "cone") return;
    if (k === "passing") { passTap(s); enabled = false; return; }
    if (k === "gauntlet") { catchTap(s); enabled = false; return; }
    if (k === "bench") {
      if (!s.started) { s.started = true; s.age = 0; enabled = false; return; }
      s.ok = Math.abs(s.load - 0.5) <= s.window; s.note = s.ok ? "Pressing" : "Miss";
      s.duration = s.ok ? 0.8 + 0.014 * s.reps : 0.46; s.busy = s.duration; enabled = false; return;
    }
    pointer = e?.pointerId ?? -1; s.hold = true; s.downTime = performance.now(); s.load = 0; s.note = "";
  }
  function up(e) {
    if (pointer === null || pointer !== (e?.pointerId ?? -1) || paused || done) return;
    pointer = null; enabled = false;
    s.load = Math.max(0, (performance.now() - s.downTime) / 1000) * 1.36; s.hold = false;
    // the vertical: how close to the gold he let go is his power, and his position and build turn it into inches
    const error = Math.min(1, Math.abs(s.load - 0.8) / 0.45);
    s.height = vertFor(P, build, 1 - error);
    s.flight = Math.sqrt(8 * s.height * 0.0254 / 9.81); s.duration = s.flight + 0.38;
    s.values.push(s.height); s.busy = s.duration;
  }
  const lob = () => { if (k === "passing" && s.live && enabled && !done && !paused) passTap(s, true); };
  function pause(on = !paused) { if (done || on === paused) return; cancel(); paused = on; stick?.clear(); last = performance.now(); }
  const vis = () => { if (document.hidden) pause(true); };
  document.addEventListener("visibilitychange", vis);
  const key = (e) => { if (e.code !== "Space") return; e.preventDefault(); if (e.type === "keydown") { if (!e.repeat) down(null); } else up(null); };
  window.addEventListener("keydown", key); window.addEventListener("keyup", key); window.addEventListener("blur", cancel);

  function draw(now) {
    const dt = Math.max(0, Math.min(0.15, (now - last) / 1000)); last = now;
    if (done || !k) return;
    const warm = ready ? { ready: true } : prewarmCombine56(me, k); ready = warm.ready;
    const h = paused || !ready ? 0 : dt; clock += h;
    if (game && k === "forty" && !s.tuned) { s.tuned = true; for (let j = 0; j < 4; j++) { s.plan[j].duration *= 0.8 - j * 0.064; s.plan[j].perfect *= 0.78 - j * 0.07; s.plan[j].good *= 0.74 - j * 0.06; } }
    if (game) game.advance(clock * 1000);
    if (!ready) { venue(c, k); if (warm.done > 0 && k !== "bench") drawCombineAthlete(c, me, 136, 56, "stand", 0, { scale: 0.235 }); onMeter?.(null); hud("WARMING UP", warm.error || Math.round(100 * warm.done / Math.max(1, warm.total)) + "%", "Getting ready", false); return; }
    if (k === "cone" || k === "passing" || k === "gauntlet" || (k === "forty" ? !s.gate : s.busy)) onMeter?.(null);
    if (k === "cone") {
      if (h) stepThreeCone56(s, h, stick?.input || { x: 0, y: 0 });
      drawThreeCone56(c, me, s);
      hud((s.time + s.penalty).toFixed(2) + "s", s.gateFlash > 0 ? "GATE CLEARED" : (s.gate + 1) + "/7  " + (GATES56[s.gate]?.label || ""), "", false);
      if (s.result) finish({ cone: coneFromCourse(P, build, s.result.cone), course: s.result.cone, penalty: s.result.penalty }, `Seven gates in ${s.result.cone.toFixed(2)} s on the course${s.result.penalty ? ` (cone hits +${s.result.penalty.toFixed(1)} s)` : ""}.`);
    } else if (k === "gauntlet") gauntlet60(c, me, s, h, hud, (v, note) => finish(v / 100, note));
    else if (k === "passing") { passing60(c, me, s, h, hud, (v, note) => finish(v / 100, note)); onLob?.(s.live && !done ? { can: enabled } : null); }
    else if (k === "forty") {
      dash59(c, me, s);
      const g = s.gate;
      if (s.phase !== "ready") {
        c.fillStyle = "#0e2234"; c.fillRect(117, 5, 86, 27);
        pixText(c, s.t.toFixed(2), 160, 7, 2, "#fff", "center");
        pixText(c, s.phase === "set" ? "SET" : s.phase === "done" ? "FINISH" : g ? "HIT GOLD" : s.feedback?.label || "SPRINT", 160, 23, 1, "#c5ff48", "center");
      }
      const coast = s.phase === "done" ? Math.min(1, s.finishAge / 0.85) : 0;
      if (s.yd >= 10 && s.split == null) s.split = s.t.toFixed(2);
      if (s.split) { c.fillStyle = "#0a1625e0"; c.fillRect(4, 4, 82, 14); pixText(c, "10 YD  " + s.split, 9, 8, 1, "#c5ff48"); }
      if (g) gauge(Math.min(1, g.elapsed / g.duration), g.center, g.perfect / g.duration);
      hud(s.t.toFixed(2) + "s", g ? g.name.toUpperCase() + " - HIT GOLD" : s.feedback?.label || Math.floor(s.yd) + " / 40 YD", fortyActionLabel(s), s.phase === "ready" || !!g);
      if (s.phase === "done" && coast === 1) finish(Math.round(s.t * 100) / 100, s.results.filter((r) => r.grade === "perfect").length + " of 4 perfect strides. 10 yards in " + s.split + " s.");
    } else {
      venue(c, k);
      const was = s.busy; s.age += h; s.busy = Math.max(0, s.busy - h);
      const n = s.values.length;
      if (k === "bench") {
        const r = s.reps * benchK;
        /* the gold narrows rep by rep and closes for good near his ceiling (about 1.5 times his position's average: 21 to 24 for a receiver, about 30 for a quarterback, 36 to 40 for a lineman) */
        s.window = Math.max(0, (0.136 - 0.0035 * r) * Math.min(1, (27 - r) / 8));
        if (was && !s.busy) { if (s.ok) s.reps++; else s.miss++; s.age = 0; }
        s.load = 1 - Math.abs((s.age * (1.13 + 0.076 * r)) % 2 - 1);
        const q = s.busy ? 1 - s.busy / s.duration : 0;
        // as fatigue builds, more of the rep is spent fighting the sticking point
        const fatigue = Math.min(1, r / 22), bottom = s.ok ? 0.53 - 0.1 * fatigue : 0.48, push = Math.max(0, (q - bottom) / (1 - bottom));
        const lift = q < bottom ? 1 - q / bottom : s.ok ? push - 0.048 * fatigue * Math.sin(2 * Math.PI * push) : push - 0.11 * Math.sin(2 * Math.PI * push);
        drawBenchAthlete(c, me, s.ok ? lift : 0.37 + 0.63 * lift);
        if (s.started && !s.busy) gauge(s.load, 0.5, s.window);
        hud(s.reps + (s.reps === 1 ? " rep" : " reps"), "225 LB  -  " + s.miss + "/2 MISSES", !s.started ? "Start the set" : s.busy ? s.note : "Press", !s.busy);
        if (s.miss === 2) finish(s.reps, "Two failed reps. Set complete.");
      } else if (k === "vert") {
        if (s.hold) s.load = Math.min(1.4, (now - s.downTime) * 0.00136);
        const t = s.busy ? s.duration - s.busy : 0, q = s.busy ? Math.max(0, Math.min(1, (t - 0.12) / s.flight)) : 0;
        const scale = 0.246, px = scale * 256 / 1.78, inch = px * 0.0254, rise = 4 * q * (1 - q) * (s.height || 0) * inch, baseline = 148 - 1.93 * px;
        c.fillStyle = "#cddbe8"; c.fillRect(178, baseline - 42 * inch, 2, 148 - baseline + 42 * inch); c.fillRect(170, 148, 18, 2);
        for (let j = 0; j < 22; j++) { c.fillStyle = j % 2 ? "#ffae37" : "#fff"; c.fillRect(178 - (n && ((s.busy && q >= 0.5) || (!s.busy && !s.hold)) && j * 2 <= s.height ? 0 : 23), baseline - j * 2 * inch, 23, 1.5); }
        const pose = s.hold ? "crouch" : !s.busy ? "stand" : t < 0.12 ? "crouch" : q < 1 ? "jump" : "land", load = Math.min(1, s.load / 0.8);
        drawCombineAthlete(c, me, 134, 60 - rise, pose, q, { amount: pose === "land" ? 1 - s.busy / 0.26 : s.hold ? load : load + (1 - load) * t / 0.12, scale, shadowY: 148 });
        if (!s.busy) gauge(Math.min(1, s.load), 0.8, 0.055);
        hud(n ? Math.max(...s.values) + '"' : "-", n + "/3  -  " + (n ? "LAST " + s.values.at(-1) + '"' : "BEST HEIGHT"), s.busy ? "Jumping" : s.hold ? "Let go" : "Hold to load", !s.busy);
        if (n === 3 && !s.busy) finish(Math.max(...s.values), s.values.join('"  /  ') + '".');
      }
    }
  }
  const frame = () => { if (dead) return; try { draw(performance.now()); } catch (e) { console.warn("combine", e); } raf = requestAnimationFrame(frame); };
  raf = requestAnimationFrame(frame);
  return {
    select, down, up, lob, pause, cancel,
    get paused() { return paused; },
    get state() { return s; }, get kind() { return k; },
    bindStick(el) { stick?.dispose(); stick = el ? bindJoystick56(el, { enabled: () => k === "cone" && ready && !paused && !done }) : null; },
    face: () => jointFrame55(me, "stand", 0),
    destroy() { dead = true; cancelAnimationFrame(raf); stick?.dispose(); document.removeEventListener("visibilitychange", vis); window.removeEventListener("keydown", key); window.removeEventListener("keyup", key); window.removeEventListener("blur", cancel); },
  };
}
