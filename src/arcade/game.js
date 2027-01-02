import {drawPlayerEntrance,ENTRANCE_DURATION} from '../player-entrance.js';
// The arcade game on a canvas, with no framework: the title screen, the play call, the field, the
// result, the other team's drive, and the pause menu. Arcade.jsx mounts it; scripts/arcade-dev/
// loads it straight into a browser for playtesting.
//
// Two ways to play, picked by what you last touched it with:
//  - TOUCH (phones, tablets): touch the field to snap; tap a receiver to throw to him (or open
//    grass to throw there), or drag toward the spot (or pull back from it, like a slingshot) and
//    let go to throw; swipe up and down to steer a runner, flick to juke; flick up the field to kick.
//  - MOUSE + KEYBOARD (computers): click or Space to snap; the throw goes where the pointer is;
//    click to throw, right-click (or Shift-click) to lob; the runner follows the pointer (or W/S),
//    Space jukes; to kick, aim with the pointer and hold the button, let go at the top of the meter.
// Either way, the pass button (Q on a keyboard) switches AUTO / BULLET / LOB, and the arc you see
// while aiming is the throw you'll get.
import { traitWin, inPackage, PACKAGES } from "../career.js";
import { TEAMS, newGame, franchiseGame, lineups, runPlay, simOpponentDrive, situation, snapshot, restore, patWaiting, bookPat, flipSides } from "./bridge.js";
import { autoState, autoStep, autoCall } from "./autopilot.js";
import { backForSnap, defStyle, callTimeout } from "../playsim.js";
import {record,interlude,nextClip,strip} from '../broadcast37.js';
import {finale} from '../finals37.js';
import {monitorFrame,renderLimit} from "../light32.js";
import { setupPlay, HALF, snap, tick, catchWindow, throwTo, juke, spin, dive, qbDown, lunge, scramble, canScramble, flipPlay, applyScheme, pickScheme, disguiseFor, lookText, DEF_SCHEMES, SCHEME_KEYS, windNow, conceptChoices, playName, CONCEPTS, PLAY_NAMES, PASS_KINDS, passPlan, routeAhead, BULLET_RANGE, ELIGIBLE } from "./play.js";
import { setupKick, setupKickoff, kickFlick, tickKick, kickPlan, POSTS_X, kickMeter, kickAuto, meterZones, outOfRange, PUNT_AIMS, puntSweep, puntResult, puntFromMeter } from "./kick.js";
import { sbName, sbNumber } from "../data/superbowls.js";
const sbTitle = () => { const d = new Date(), season = d.getMonth() < 2 ? d.getFullYear() - 1 : d.getFullYear(); return sbName(sbNumber(season)); };
import { sfx, crowd, unlock, toggleMute, isMuted } from "./sfx.js";
// Career Mode: the overall at which a receiver or a back knows the playbook well enough to see every route (below it, only his own)
export const ROUTE_VET = 80;
import { pickMoment, driveLine, driveEnd } from "./moments.js";
import { FX } from "./fx.js";
import * as K from "./ratings.js";
import { rollWeather, WX, wxOf } from "../weather.js";
import { loadMyHof } from "../myHof.js";
import { STADIUMS } from "../stadiumData.js";
import { teamKey } from "../teamUniforms.js";
import { pixLogo, makeCamera, drawRetro, drawCatchBar, drawCallCard, drawLowerThird, drawNotice, NOTICE_LEN, drawHud, drawDownBox, drawBanner, drawPlayCards, drawChip, drawTags, chipSize, drawSwitch, drawHint, drawWeather, drawWxChip, drawBoxScore, pixWidth, drawMenu, drawReplayTag, drawCeremony, drawSbCard, perfStats, drawPause, preload, pixText, KIND_COLOR, uiPx } from "./retro.js";

const PULL = 3.2, SQUASH_ = 0.42; // (the field's depth on screen, as retro.js draws it) // touch: the throw goes this many times the pull-back, the other way, on the screen
const spotOf = (yard) => (yard === 50 ? "MIDFIELD" : yard < 50 ? `OWN ${yard}` : `OPP ${100 - yard}`);
const ordinal = (n) => ["1ST", "2ND", "3RD", "4TH"][n - 1] || `${n}TH`;
// quarter lengths on offer (minutes): short like Retro Bowl by default, up to a full NFL quarter
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const QMINS = [3, 5, 8, 15];
export const PLAY_PACE = 1; // Real time at normal playback speed.
const CATCH_GREEN = 0.2; // the catch bar's green, a fifth of the bar, for every receiver at every stage of his career
// the weather setting: AUTO rolls the home club's own city (a dome stays a dome)
// the wind for a day like this: a breeze most days, a real wind on a windy one (rough in a storm),
// none indoors; from any direction (yards a second along and across the field; 1 mph = 0.49 yd/s)
export function windFor(wx, R = Math.random) {
  const mph = wx === "dome" ? 0 : Math.round(wx === "wind" ? 16 + R() * 10 : /heavy/i.test(wx) ? 8 + R() * 10 : R() * 9), ang = R() * Math.PI * 2;
  return mph ? { mph, x: Math.cos(ang) * mph * 0.49, y: Math.sin(ang) * mph * 0.49 } : null;
}
const wxName = (k) => (k === "auto" ? "AUTO" : (WX[k]?.label || k).toUpperCase());
const DIFF_KEYS = ["rookie", "pro", "allpro"], DIFF_NAME = { rookie: "EASY", pro: "MEDIUM", allpro: "HARD" };
const DEF_CALLS = ["balanced", "blitz", "coverage", "run"], DEF_NAME = { balanced: "BALANCED", blitz: "BLITZ HEAVY", coverage: "COVERAGE", run: "STOP THE RUN" };
export { DEF_CALLS, DEF_NAME };
const WXPICKS = ["auto", "clear", "lightRain", "heavyRain", "lightSnow", "heavySnow", "wind", "frigid", "dome"];
const KICK_CYCLE = 1.1; // seconds for the kick meter to fill (then it falls back)
const inside = (p, b) => b && p.px >= b.x && p.px <= b.x + b.w && p.py >= b.y && p.py <= b.y + b.h;

// where the camera sits while the quarterback has the ball: the line of scrimmage 25% in from the left
// (a phone, your snap: the line sits 8 yards further in from the edge, clear of the thumb that aims)
const THUMB_ROOM = 8;
const holdX = (cam, P, phone = false) => (P.los ?? P.ball.x) + Math.max(cam.lead, 0.17 * cam.W / cam.s) - (phone && P.userOff && !P.kind ? THUMB_ROOM : 0);
// Who has already walked out, per game, while the app stays open (a game left and picked up again keeps it).
const ENTRY_SEEN = new Map();
export class ArcadeGame {
  // A franchise game (Play in Arcade): game is the prebuilt engine game (your club as "h"), teams
  // the two clubs (user, opp, and userAway when you're the visitors); locked keeps its weather and
  // length as they are (the real ones); onPlay(g) after every play (the app saves the game so a
  // reload picks it up); onFinish(g) when you leave the final box score; onSimRest() from the
  // pause menu (the rest of the game is played out by the engine and still counts).
  constructor(canvas, { userTi = 17, oppTi = 8, teams, onQuit, rand, skipMenu = false, game = null, locked = false, onPlay = null, onFinish = null, onSimRest = null, live = null } = {}) {
    this.cv = canvas; this.onQuit = onQuit; this.rand = rand;
    this.puntSet = { aim: "middle", spin: false, power: "boom" }; // (your punt: the last aim, spin and power you set)
    // live: the franchise's live game shown on this field (App.jsx): { g, userSide, watch, teams: { h, a },
    // onEvent(ev, offSide) } -- the engine game itself, the real way round between snaps
    this.live = live; this.speed = 1;
    // Career Mode (live.career = { key, pid }): you are one player. A quarterback calls and plays his snaps; anyone
    // else gets the staff's call and plays only himself (the ball in his hands on offense, his man on defense).
    // The snaps he isn't on the field for are simmed.
    this.career = live?.career ? { ...live.career, side: ["LB", "DE"].includes(live.career.key) ? "def" : "off" } : null;
    this.franchise = game; this.locked = locked || !!game || !!live; this.onPlay = onPlay; this.onFinish = onFinish; this.onSimRest = onSimRest;
    this.userTi = userTi; this.oppTi = oppTi; this.teams = teams || { user: TEAMS[userTi], opp: TEAMS[oppTi] };
    this.fx = new FX(); this.time = 0; this.hype = 0; this.fade = 1;
    this.sbMode = false; try { this.sbMode = localStorage.getItem("arcade_sb") === "1"; } catch { /* storage unavailable */ } this.wxPick = "auto"; try { const w = localStorage.getItem("arcade_wx"); if (WXPICKS.includes(w)) this.wxPick = w; } catch { /* storage unavailable */ } this.qMin = 5; try { const q = +localStorage.getItem("arcade_qmin"); if (QMINS.includes(q)) this.qMin = q; } catch { /* storage unavailable */ } this.passKind = "bullet"; try { const k = localStorage.getItem("arcade_pass2"); if (k === "bullet" || k === "lob") this.passKind = k; } catch { /* storage unavailable */ } this.input = matchMedia?.("(pointer: coarse)").matches ? "touch" : "mouse";
    // which way your offense drives across the screen: right to left on a phone (an easy swipe for a right
    // thumb), left to right with a mouse; the pause menu turns it round, and it's remembered
    // the standalone arcade's other picks: day or night (remembered), the stadium (the home club's until you
    // step it with the arrows; back to theirs when you change your club), and who you play as: your whole team,
    // or one of the retired pros you saved to My Hall of Fame, back for a game with your club
    this.nightPick = false; try { this.nightPick = localStorage.getItem("arcade_night") === "1"; } catch { /* storage unavailable */ }
    this.venueTi = null; this.hof = this.locked ? [] : loadMyHof(); this.legendI = -1;
    this.defCall = "balanced"; try { const d = localStorage.getItem("arcade_def"); if (DEF_CALLS.includes(d)) this.defCall = d; } catch { /* storage unavailable */ }
    // the defender you play on their snaps: kept from snap to snap (and game to game) until you let him go ("none")
    this.defPick = "LB1"; try { const d = localStorage.getItem("arcade_defpick"); if (d) this.defPick = d; } catch { /* storage unavailable */ }
    // difficulty: ROOKIE / PRO / ALL-PRO (remembered)
    this.diff = "pro"; try { const d = localStorage.getItem("arcade_diff"); if (DIFF_KEYS.includes(d)) this.diff = d; } catch { /* storage unavailable */ }
    if (this.career) this.diff = DIFF_KEYS.includes(this.career.diff) ? this.career.diff : "allpro"; // Career Mode: the difficulty chosen when the career began (Hard for one begun before there was a choice); it can't be changed mid-career
    // PLAY D: on, you play a defender on their snaps; off, the computer plays your whole defense (remembered)
    this.playD = true; try { this.playD = localStorage.getItem("arcade_playd") !== "0"; } catch { /* storage unavailable */ } if (this.career) this.playD = true;
    this.mirror = this.input === "touch"; try { const d = localStorage.getItem("arcade_dir"); if (d === "rtl" || d === "ltr") this.mirror = d === "rtl"; } catch { /* storage unavailable */ }
    this.touch = null; this.mouse = null; this.keys = new Set(); this.buttons = []; this.chips = {}; this.menuFocus = "user"; this.paused = false;
    this.S = null; this.g = null; this.mode = "menu"; this.banner = null; this.feed = { list: [], shown: 0, at: 0 };
    for (const n of ["onDown", "onMove", "onUp", "onKey", "onKeyUp", "fit", "noMenu"]) this[n] = this[n].bind(this);
    canvas.addEventListener("pointerdown", this.onDown); canvas.addEventListener("pointermove", this.onMove);
    canvas.addEventListener("pointerup", this.onUp); canvas.addEventListener("pointercancel", this.onUp);
    canvas.addEventListener("contextmenu", this.noMenu);
    window.addEventListener("keydown", this.onKey); window.addEventListener("keyup", this.onKeyUp); window.addEventListener("resize", this.fit); document.addEventListener("fullscreenchange", this.fit); document.addEventListener("webkitfullscreenchange", this.fit);
    // a phone turned on its side: iOS fires its resize before the new size has landed, so the game
    // also watches its own box (and looks again a few beats after a rotation) rather than trusting it
    this.ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(() => this.fit()) : null; this.ro?.observe(canvas.parentElement);
    this.onTurn = () => { for (const ms of [60, 250, 600]) setTimeout(this.fit, ms); };
    this.onVis = () => { if (document.hidden) crowd.set({ paused: true }); }; document.addEventListener("visibilitychange", this.onVis);
    window.addEventListener("orientationchange", this.onTurn); window.visualViewport?.addEventListener("resize", this.fit);
    this.fit();
    if (skipMenu) this.start();
    this.last = 0; this.raf = requestAnimationFrame((t) => this.loop(t));
  }
  destroy() {
    cancelAnimationFrame(this.raf); this.dead = true; // (a fit still queued from a rotation or full screen does nothing now)
    crowd.end(); document.removeEventListener("visibilitychange", this.onVis); /* (the bed fades; a roar at the final whistle rings out) */
    this.ro?.disconnect(); window.removeEventListener("orientationchange", this.onTurn); window.visualViewport?.removeEventListener("resize", this.fit);
    window.removeEventListener("resize", this.fit); document.removeEventListener("fullscreenchange", this.fit); document.removeEventListener("webkitfullscreenchange", this.fit); window.removeEventListener("keydown", this.onKey); window.removeEventListener("keyup", this.onKeyUp);
    for (const [n, f] of [["pointerdown", this.onDown], ["pointermove", this.onMove], ["pointerup", this.onUp], ["pointercancel", this.onUp], ["contextmenu", this.noMenu]]) this.cv.removeEventListener(n, f);
  }
  noMenu(e) { e.preventDefault(); }
  // ---- full screen ----
  // Desktop browsers and Android: the real thing (no tabs, no address bar), turned sideways on a
  // phone. iPhone Safari can't do it for a page; added to the Home Screen it opens with no browser.
  get fsState() {
    const d = document, on = !!(d.fullscreenElement || d.webkitFullscreenElement);
    if (on) return "on";
    if (d.fullscreenEnabled || d.webkitFullscreenEnabled) return "off";
    return navigator.standalone ? null : "ios";
  }
  async fullscreen(want = true) {
    const d = document, el = this.live && !this.live.solo ? this.cv.parentElement : d.documentElement; // (a live game: just the field, not the whole app)
    try {
      if (want && !(d.fullscreenElement || d.webkitFullscreenElement)) { await (el.requestFullscreen?.({ navigationUI: "hide" }) ?? el.webkitRequestFullscreen?.()); await screen.orientation?.lock?.("landscape").catch(() => {}); }
      else if (!want) await (d.exitFullscreen?.() ?? d.webkitExitFullscreen?.());
    } catch { /* not allowed here: carry on in the window */ }
    setTimeout(this.fit, 120);
  }
  get mobile() { return this.input === "touch"; }

  fit() {
    if (this.dead) return;
    const cv = this.cv, wrap = cv.parentElement; if (!wrap) return;
    // the page may be scaled (the app's display size sets a CSS zoom on the whole page: 0.92 on a
    // laptop window, 1.15 on a big monitor): the field is laid out in the page's units but shown at the
    // scaled size, so the picture is drawn for the size it's really shown at (sharp, not resampled)
    const zr = wrap.getBoundingClientRect(), z = wrap.offsetWidth > 0 && zr.width > 0 ? zr.width / wrap.offsetWidth : 1;
    this.renderCap=renderLimit();
    const dpr = Math.min(this.renderCap, Math.min(2, window.devicePixelRatio || 1) * (Math.abs(z - 1) < 0.01 ? 1 : z));
    // the box the game may use: its parent, less any padding (the arcade page pads round the iPhone's
    // notch and rounded corners in landscape, so nothing the game draws ends up under them)
    const cs = getComputedStyle(wrap), px = (k) => parseFloat(cs[k]) || 0;
    let W = Math.floor(wrap.clientWidth - px("paddingLeft") - px("paddingRight")), H = Math.floor(wrap.clientHeight - px("paddingTop") - px("paddingBottom"));
    if (!(W > 0 && H > 0)) return;
    // a phone on its side: the field runs edge to edge, under the notch and the rounded corners too (the
    // canvas reaches out over the padding); the score, the buttons and the words stay inside it (bleed)
    // (out to the screen's edges, past any padding round it: the app's or the arcade page's)
    const fill = this.mobile && W > H && W / H >= 1.7, vw = window.innerWidth || 0;
    const bl = fill ? Math.max(0, Math.round(zr.left / z + px("paddingLeft"))) : 0, br = fill ? Math.max(0, Math.round((vw - zr.right) / z + px("paddingRight"))) : 0;
    // (pinned to the screen there: a box round it that clips what spills out can't cut it off)
    Object.assign(cv.style, bl || br ? { position: "fixed", left: "0px", top: `${Math.round(zr.top / z + px("paddingTop"))}px` } : { position: "", left: "", top: "" }); W += bl + br;
    // on a desktop window the game sits in a 16:9 frame (at most ~1000 px wide) in the middle of the
    // page, like a console game in a browser; on a phone, or in full screen, it fills the screen
    const full = !!(document.fullscreenElement || document.webkitFullscreenElement);
    if (this.input === "mouse" && !full && (!this.live || this.live.solo)) { // (inside the live game screen it fills the box the app gives it)
      const fw = Math.min(1000, W * 0.9, (H * 0.9) * 16 / 9); W = Math.round(fw); H = Math.round(fw * 9 / 16);
      Object.assign(wrap.style, { display: "flex", alignItems: "center", justifyContent: "center" });
      cv.style.borderRadius = "6px"; cv.style.boxShadow = "0 0 0 2px #1d2433, 0 20px 60px rgba(0,0,0,.6)";
    } else { cv.style.borderRadius = ""; cv.style.boxShadow = ""; }
    const key = `${W}x${H}@${dpr}${this.mirror ? "r" : ""}${bl}/${br}`; if (key === this.fitKey && this.cam) return; this.fitKey = key; // (nothing changed: the canvas keeps its picture)
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); cv.style.width = W + "px"; cv.style.height = H + "px";
    // (a phone on its side: the arcade's wider frame, 66 yards across; 54 was too close on a phone)
    const cam = makeCamera(W, H, { span: this.live && !(this.mobile && W > H) ? 54 : 66, mirror: !!this.mirror, fill }); cam.bleedL = bl; cam.bleedR = br; this.hud = null; cam.camX = this.cam?.camX ?? (this.S ? this.S.ball.x : this.g?.yard ?? 25) + cam.lead; this.cam = cam;
  }
  // the scoreboard at the 50 shows the game as of the last booked play the app has (taken here, when
  // the play is handed over): the engine books a play at the tackle, before the runner is down, and the
  // board mustn't move on ahead of the app's
  // ---- the instant replay (a live game): every frame of a scrimmage play is kept (the players and the
  // ball as they were, and the camera); after a score, a turnover or a long gain the play runs again in
  // slow motion with a REPLAY tag. A click skips it.
  recFrame(P) {
    let r = this.rec; if (!r || r.S !== P) r = this.rec = { S: P, teams: this.teams, board: this.board, frames: [] };
    if (r.frames.length > 1200 || P.phase === "presnap") return;
    const ents = {}; for (const k in P.ents) ents[k] = { ...P.ents[k] };
    const top = {}; for (const k in P) { if (k === "ents" || k === "ball" || k === "g" || k === "L") continue; const v = P[k]; top[k] = Array.isArray(v) ? v.slice() : v; }
    r.frames.push({ top, ents, ball: { ...P.ball, flight: P.ball.flight ? { ...P.ball.flight } : null }, camX: this.cam.camX, time: this.time });
  }
  startReplay() { const r = this.pendingReplay; this.pendingReplay = null; if (!r) return this.advance(); const end = r.frames[r.frames.length - 1].time, frames = r.frames.filter((f) => f.time >= end - 3.6); this.replay = { ...r, frames, i: 0, clock: 0, t0: frames[0].time }; /* (the end of the play: the catch and the run, the score) */ this.banner = null; this.mode = "replay"; this.fade = Math.max(this.fade, 0.5); }
  stepReplay(dt) {
    const rp = this.replay; if (!rp) return this.endReplay();
    rp.clock += dt * (this.halfReel?1:0.6); const fr = rp.frames;
    while (rp.i < fr.length - 1 && fr[rp.i + 1].time - rp.t0 <= rp.clock) rp.i++;
    if (rp.i >= fr.length - 1 && rp.clock > fr[fr.length - 1].time - rp.t0 + 0.7) this.endReplay();
  }
  // halftime: the box score so far (the same card as the final), then the second half. A tap, or ten seconds.
  showHalf() {
    this.unflip(); this.refresh(); this.makeBox();
    this.box = { ...this.box, title: "HALFTIME", pog: null };
    this.S = null; this.auto = null; this.banner = null; this.replay = null; this.pendingReplay = null;
    this.halfAt = this.time; this.mode = "half"; this.fade = Math.max(this.fade, 0.5);
  }
  endHalf() { if (this.mode !== "half") return; this.box = null; this.mode = "result"; this.advance(); }
  endReplay() { this.replay = null; this.pendingReplay = null; if(this.halfReel&&nextClip(this))return; if (this.mode === "replay") { this.mode = "result"; this.fade = Math.max(this.fade, 0.5); this.advance(); } }
  // ---- the trophy ceremony (the app asks for it when you win the Super Bowl) ----
  startCeremony(c) { if (this.ceremony || this.cerNext) return; this.cerNext = c; this.cerAt = this.time + 2.4; }
  beginCeremony() {
    const c = this.cerNext; this.cerNext = null; this.held = false;this.playerEntrance=null;
    this.S = null; this.auto = null; this.replay = null; this.pendingReplay = null; this.rec = null; this.banner = null; this.unflip();
    this.ceremony = { ...c, t0: this.time, team: c.team || this.live.teams[c.winner], away: c.away ?? c.winner === "a", last: -1, handed: false };
    this.mode = "ceremony"; this.fade = 1; this.cam.camX = 50 - (this.cam.W * 0.08) / this.cam.s; this.push = 1;
    sfx.touchdown(); this.fx.flashScreen("#fff", 0.5);
    crowd.play("superBowlWin", { team: "home", playId: `sb-${this.time}` }); // (a neutral site: the whole stadium)
  }
  stepCeremony(dt) {
    const c = this.ceremony, t = this.time - c.t0, cam = this.cam; this.hype = 1;
    if(c.cast){
      if(t>=8.2&&!c.handed){c.handed=true;sfx.touchdown()}
      return;
    }
    const colors = [c.team.clr || "#1e3a8a", c.team.ac || "#ffffff", "#fbbf24", "#fde68a", "#ffffff"];
    const beat = Math.floor(t / 0.7); if (beat !== c.last && this.fx.parts.length < 1400) { c.last = beat; this.fx.confetti(cam.W, colors); }
    // the stage's cannons fire gold and white streamers every couple of seconds (screen space: through the
    // same close-in on the stage the picture has)
    const shot = Math.floor((t - 1) / 1.7); if (t > 1 && shot !== c.shot) { c.shot = shot; const k = 1 + 0.22 * Math.min(1, t / 3), [fx, fy] = cam.toScreen(50, -6);
      for (const x of [42.6, 57.4]) { const [px, py] = cam.toScreen(x, -6.3), sx = fx + (px - fx) * k, sy = fy + (py - cam.s * 1.1 - cam.s * 1.2 - fy) * k; this.fx.burst(sx, sy, { n: 26, colors: ["#fde68a", "#fbbf24", "#ffffff", c.team.clr || "#fff"], speed: 220, up: 260, size: 4, life: 1.4, grav: 260 }); } }
    if (t >= 8.2 && !c.handed) { c.handed = true; sfx.touchdown(); this.fx.flashScreen("#fff8dc", 0.45); this.fx.punch(1.05, 0.8); }
    cam.camX += (50 - (cam.W * 0.08) / cam.s - cam.camX) * Math.min(1, dt * 3); // (midfield in the middle of the screen)
  }
  refresh() { this.sit = situation(this.g); const g = this.g; this.board = g ? { score: { ...g.score }, to: g.to ? { ...g.to } : null, clock: g.clock, qtr: g.qtr, ot: g.ot, done: g.done, koNext: g.koNext, poss: g.poss, down: g.down, toGo: g.toGo, yard: g.yard } : null; }

  // ---- the flow ----
  start() {
    this.bestHalf=[];this.halfShown=false;this.halfReel=null;
    if (this.live) { const L = this.live; preload(L.teams.h); preload(L.teams.a); this.g = L.g; this.flipped = false; this.teams = this.viewTeams(); this.sit = situation(this.g); this.fade = 1; this.advance(); return; }
    if (this.franchise) { preload(this.teams.user); preload(this.teams.opp); this.g = this.franchise; this.sit = situation(this.g); this.fade = 1; this.advance(); return; }
    this.teams = { user: TEAMS[this.userTi], opp: TEAMS[this.oppTi] };
    preload(this.teams.user); preload(this.teams.opp);
    const R = this.rand || Math.random, pick = this.wxPick, venue = this.venueTeam(), legend = this.hof[this.legendI]?.career || null;
    const wx = pick === "auto" ? rollWeather(teamKey(venue), R) : pick; /* (the stadium's weather: a roofed one plays indoors) */
    this.career = null;
    this.wxNow = wx; // (the drone shot before kickoff shows the day's weather)
    this.sb = this.sbMode && !this.franchise ? sbTitle() : null; if (this.sb) this.sbCardAt = this.time;
    if (typeof this.wantsIntro === "function" ? this.wantsIntro() : this.wantsIntro) this.intro = performance.now() + 9000; // (the drone shot plays first: the field waits, dark, until it's done; a cap in case it never reports back)
    this.mode = "loading"; this.S = null; this.ceremony = null; this.cerNext = null; this.box = null; this.banner = null;
    const opts = { ...(this.rand ? { rand: this.rand } : {}), qLen: this.qMin * 60, wx, wind: windFor(wx, R), playoff: !!this.sb, legend }, seq = (this.startSeq = (this.startSeq || 0) + 1);
    franchiseGame(this.userTi, this.oppTi, opts).catch((e) => { console.error("arcade: franchise setup failed, using the plain rosters", e); return newGame(this.userTi, this.oppTi, opts).g; }).then((g) => {
      if (seq !== this.startSeq) return; // (started again meanwhile)
      // a Hall of Famer: you play him alone, as in Career Mode (a starter, at the difficulty you picked); his own
      // frames are made from his look before kickoff (prepLegend, Arcade.jsx), a stand-in if they can't be
      const star = g.legend && legend ? { key: legend.key, pid: g.legend.id, role: "starter", share: 1, traits: legend.traits || [], diff: this.diff, player: g.legend } : null;
      const go = () => {
        if (seq !== this.startSeq) return;
        this.loadNote = null;
        this.live = { solo: true, g, userSide: "h", watch: false, night: !!this.nightPick, venue: venue.ab !== TEAMS[this.userTi].ab ? venue : null, career: star, teams: { h: { ...TEAMS[this.userTi], isAway: false }, a: { ...TEAMS[this.oppTi], isAway: true } }, onEvent: null };
        this.career = star ? { ...star, side: ["LB", "DE"].includes(star.key) ? "def" : "off" } : null;
        this.g = g; this.flipped = false; this.teams = this.viewTeams(); this.sit = situation(g); this.refresh(); this.fade = 1; this.advance();
      };
      this.loadPct = 0; this.loadNote = star ? `${String(g.legend.name).toUpperCase()} IS SUITING UP...` : null;
      if (star && this.prepLegend) Promise.race([Promise.resolve(this.prepLegend(g.legend)).catch(() => {}), new Promise((r) => setTimeout(r, 90000))]).then(go); else go();
    });
  }
  // what happens next: the other team's drive (and any kickoff), or your next call
  advance() {
    if(interlude(this))return;
    if (this.live) return this.liveNext();
    const g = this.g; this.banner = null;
    if (this.onPlay && !this.two) try { this.onPlay(g); } catch { /* saving is best effort */ }
    if (patWaiting(g)) { this.S = null; this.mode = "pat"; this.fade = Math.max(this.fade, 0.6); this.refresh(); return; } // your try after a touchdown
    if (g.done) { this.refresh(); if (this.sb && this.sit.score.h > this.sit.score.a && !this.ceremony) { this.cerNext = { winner: "h", name: this.sb, team: this.teams.user, away: false }; this.beginCeremony(); return; } this.mode = "final"; this.endBanner(); return; }
    if (g.koNext || g.poss !== "h") {
      const before = { ...g.score };
      const evs = simOpponentDrive(g); if (this.onPlay) try { this.onPlay(g); } catch { /* best effort */ }
      const shown = evs.filter((e) => e.text).flatMap((e) => (e.note ? [e, { text: `-- ${e.note} --`, note: true }] : [e]));
      this.feed = { list: shown, shown: 0, at: performance.now(), scored: g.score.a > before.a };
      this.mode = "opp"; this.refresh(); return;
    }
    this.S = null; this.mode = "pick"; this.snapRB = backForSnap(g); this.fade = Math.max(this.fade, 0.6); this.refresh();
  }
  // Something went wrong mid-play: drop the play on the field (it hasn't been booked, so the game is as
  // it was before the snap) and carry on with the next one.
  recover(e) {
    console.error("arcade: recovered from", e);
    this.errors = (this.errors || 0) + 1;
    try { if (this.two) { restore(this.g, this.two.snap); this.two = null; } this.S = null; this.auto = null; if (this.live) { this.unflip(); this.mode = "idle"; this.liveNext(); } else { this.advance(); } } catch (e2) { console.error("arcade: recovery failed", e2); }
  }
  // ---- the franchise's live game ----
  // The team with the ball is always side h on this field (it drives left to right): for the other
  // team's snaps the game is turned round (flipSides) and turned back the moment the play is booked,
  // so between snaps it's always the real way round for the app.
  // the benches: your club near, theirs far, the whole game (never the field's way round for a snap)
  benchTeams() { const L = this.live; if (L?.teams) { const me = L.userSide || "h"; return { near: L.teams[me], far: L.teams[me === "h" ? "a" : "h"] }; } return this.teams ? { near: this.teams.user, far: this.teams.opp } : null; }
  viewTeams() { const t = this.live.teams; return this.flipped ? { user: t.a, opp: t.h } : { user: t.h, opp: t.a }; }
  flip() { flipSides(this.g); this.flipped = !this.flipped; this.teams = this.viewTeams(); this.refresh(); }
  unflip() { if (this.flipped) this.flip(); if (this.g) { this.g.patDefer = null; this.g.koDefer = null; } }
  emit(ev, off) { if (ev) try { this.live.onEvent?.(ev, off); } catch (e) { console.error(e); } }
  liveNext() {
    if(interlude(this))return;
    if (this.mode === "ceremony" || this.cerNext) { if (this.cerNext && this.g?.done) { this.S = null; this.mode = "idle"; } return; }
    const g = this.g, L = this.live; this.banner = null; this.auto = null;
    if (!g || this.held) return;
    if (g.done) { this.unflip(); this.S = null; this.mode = "idle"; this.refresh(); if (L.solo||L.titleGame) this.finishSolo(); return; }
    if (patWaiting(g)) { this.offReal = g.patPending.off; if (g.patPending.off !== "h") this.flip(); this.S = null; this.mode = "pat"; this.fade = Math.max(this.fade, 0.6); this.refresh(); return; } // your try after your touchdown
    this.unflip(); this.applyDef();
    // the side you're playing calls its own timeouts (the engine's coach still calls the other side's), and
    // runs the hurry-up when you've switched it on
    g.userClock = L.watch ? null : L.userSide || "h"; g.hurryUp = this.hurry && !L.watch ? L.userSide || "h" : null;
    if (this.simAfter) { this.simAfter = false; if (this.runOppDrive()) return; } // (SIM DRIVE, asked for during their last play)
    if (this.career && !L.watch) { g.patDefer = null; g.koDefer = null; if (this.careerSkip()) return; if (g.done) { this.liveNext(); return; } }
    // PLAY THE MOMENTS: the engine sims to the next drive the director gives you, then you play it
    if (L.moments && !L.watch) {
      const m = this.momentNow(g);
      if ((m.fresh || !this.mom?.play) && this.simToMoment()) return;
      if (g.done) { this.liveNext(); return; }
      if (this.momIntro) { const b = this.momIntro; this.momIntro = null; this.S = null; this.banner = { ...b, at: performance.now() }; this.mode = "result"; this.refresh(); return; }
    }
    if (g.koNext) { // the kickoff: the engine kicks it, the field plays it out (the kick, the catch, the return and the tackle)
      const off = g.poss; this.offReal = off; if (off !== "h") this.flip(); this.cRet = null;
      const L0 = lineups(g), ev = runPlay(g);
      if (ev && ev.type === "kickoff" && !ev.onside && ev.ko && !ev.ko.muff && !ev.ko.onside) { const P = setupKickoff(g, L0, ev); P.view = this.teams; P.cpu = true; this.seriesNote(); if (off !== L.userSide && !L.watch && !ev.ko.tb && !ev.ko.td && !ev.ko.squib) P.userRet = true; /* (their kick, your return: steer it) */ this.fade = 0.22; this.S = P; this.mode = "play"; this.meter = null; this.autoKick = null; this.cam.camX = P.ball.x + (this.cam.W * 0.2) / this.cam.s; this.refresh(); return; }
      this.unflip(); this.emit(ev, off); this.showEngine(ev); return; }
    const off = g.poss; this.offReal = off;
    if (off !== "h") this.flip();
    const mine = off === L.userSide && !L.watch;
    g.patDefer = mine && !this.career ? { h: true } : null;
    g.koDefer = L.watch || this.career ? null : mine ? { a: true } : { h: true }; // (their kickoff after a score: played on the field, your return)
    if (mine && this.career && this.career.key !== "QB") { this.careerOffSnap(); return; } // (your club's ball, and you're not the quarterback: the staff call it)
    if (mine) { this.seriesNote(); this.S = null; this.mode = "pick"; this.snapRB = backForSnap(g); this.fade = Math.max(this.fade, 0.6); this.refresh(); return; }
    // the computer's snap: the engine's coach makes the call (run or pass, or a kick, a kneel, a spike)
    const snap = snapshot(g), ev = runPlay(g);
    const k = ev?.k, scrim = ev && !ev.kneel && !ev.spike && ev.type !== "penalty" && ["run", "pass", "inc", "int", "sack"].includes(k);
    // a punt or a field goal: played out on the field (the engine kicks it again from the same spot)
    const cRet = this.cRet; this.cRet = null;
    if (ev && !ev.kneel && !ev.spike && ["punt", "fg", "fg_miss"].includes(ev.type) && this.career && !(cRet && ev.type === "punt" && this.careerReturn(ev))) { const o = this.offReal; this.unflip(); this.emit(ev, o); this.showEngine(ev); return; } // (career: kicks as the engine had them)
    if (ev && !ev.kneel && !ev.spike && ["punt", "fg", "fg_miss"].includes(ev.type)) { restore(g, snap); this.call(ev.type === "punt" ? "punt" : "fg"); this.S.cpu = true; if (ev.type === "punt" && off !== L.userSide && !L.watch) { this.S.userRet = true; this.seriesNote(); } /* (their punt, your return: field it or fair catch) */ this.meter = null; this.autoKick = { at: this.time + 1.3 / (this.speed || 1) }; return; }
    if (!scrim) { const o = this.offReal; this.unflip(); this.emit(ev, o); this.showEngine(ev); return; } // a kneel, a flag: as the engine called it
    restore(g, snap);
    this.snapRB = backForSnap(g);
    const c = autoCall((ev.style || k) === "run" ? "run" : "pass"); /* (the engine coach's call: a pass that became a scramble is still a pass) */
    this.call(c); if (Math.random() < 0.5) flipPlay(this.S); // (their strength, either side)
    const P = this.S, userD = !L.watch; P.cpuOff = true; P.userOff = userD ? false : null; // (their routes aren't drawn for you; their snap: the difficulty works on your defense)
    if (userD) P.userDef = this.career ? this.careerKeyOn(P, "def") : !this.playD || this.defPick === "none" ? null : [this.defPick, "LB1", "LB0", "S0"].find((k_) => k_ && P.ents[k_]) || null; // the man you play on defense: the one you picked, every snap, until you let him go (career: always you)
    if (this.career) P.careerKey = P.userDef;
    this.auto = { call: CONCEPTS[c]?.cat || c, state: autoState(), snapAt: this.time + (userD ? 2.4 : 1.5) / this.speed, userD };
    if (userD && this.career) { this.mode = "dpick"; this.callDef(Math.random() < 0.35 ? "auto" : SCHEME_KEYS[Math.floor(Math.random() * SCHEME_KEYS.length)]); this.staffNote(this.lastDef === "auto" ? "COACH'S CHOICE" : DEF_SCHEMES[this.lastDef]?.name, "DEFENSE", this.career.key === "DE" ? "BEAT YOUR MAN OFF THE SNAP" : "FIND THE BALL", this.auto?.snapAt); this.cRing = null; P.cRing = null; if (this.career.key === "DE" && P.careerKey) { const d = P.ents[P.careerKey]; this.ringNew("getoff", P.careerKey, this.auto.snapAt, clamp(0.12 + (K.getOff(d.p) * 0.5 + K.passRush(d.p) * 0.5 - 70) * 0.005, 0.07, 0.25)); } return; } // (career: the coordinator calls it)
    if (userD && this.playD) { this.mode = "dpick"; this.auto.snapAt = Infinity; } // (your call first: the defense's play cards)
  }
  // ---- play the moments ----
  // the possession about to start (or going on): whose it is, and whether it's a new one to decide on.
  // A kickoff starts the receiving team's drive; a moment runs until the ball changes hands.
  momentNow(g) {
    const owner = g.koNext ? (g.poss === "h" ? "a" : "h") : g.poss;
    return { owner, fresh: !this.mom || this.mom.owner !== owner || (g.koNext && this.mom.at !== g.plays) };
  }
  setMoments(on) {
    if (!this.live) return; const was = !!this.live.moments; this.live.moments = !!on;
    if (on && !was && this.g) { const { owner } = this.momentNow(this.g); this.mom = { owner, at: this.g.plays, play: true }; this.momLog ||= []; this.momLog.push({ q: this.g.qtr, play: true, mine: owner === (this.live.userSide || "h") }); } // (switched on mid-drive: this one's yours; the director takes over at the next)
  }
  // the engine plays on until a possession the director picks for you; the drives it played read out
  // one line each. True when it played any (the read-out is up, and the moment follows it).
  simToMoment() {
    const g = this.g, L = this.live, me = L.userSide || "h", them = me === "h" ? "a" : "h";
    this.finishRunoff();
    this.unflip(); this.S = null; this.auto = null; this.autoKick = null; this.meter = null; this.banner = null;
    this.momLog ||= [];
    const drives = []; let cur = null, n = 0, simmed = 0;
    while (!g.done && n++ < 700) {
      if (g.patPending) break;
      const { owner, fresh } = this.momentNow(g);
      if (fresh) {
        const sc = g.score, pk = pickMoment({ qtr: g.qtr, clock: g.clock, qLen: g.qLen, ot: g.ot, me: sc[me], them: sc[them], mine: owner === me, yard: g.koNext ? null : g.yard }, this.momLog);
        this.momLog.push({ q: g.qtr, play: pk.play, mine: owner === me });
        this.mom = { owner, at: g.plays, play: pk.play };
        if (pk.play) {
          const t = L.teams || {}, clock = `${Math.floor(g.clock / 60)}:${String(g.clock % 60).padStart(2, "0")}`;
          this.momIntro = { engine: true, wait: false, title: owner === me ? "YOUR BALL" : "YOUR DEFENSE", text: pk.why, sub: `${g.ot ? "OT" : `Q${g.qtr}`} ${clock} - ${t[me]?.ab || "YOU"} ${sc[me]}, ${t[them]?.ab || "THEM"} ${sc[them]}`.toUpperCase(), accent: "#ffd166" };
          break;
        }
      } else if (this.mom?.play) break;
      const off = g.poss, ev = runPlay(g); if (!ev) break; simmed++; this.emit(ev, off);
      // the read-out: a line a drive (the kickoff that starts one is part of it)
      if (!cur || cur.owner !== owner) { cur = { owner, plays: 0, yds: 0, end: null }; drives.push(cur); }
      if (ev.type !== "kickoff") { cur.plays++; if (!["punt", "fg", "fg_miss"].includes(ev.type)) cur.yds += +ev.yards || 0; }
      cur.end = driveEnd(ev) || cur.end || (/half/i.test(ev.note || "") ? "end of the half" : null);
    }
    if (!simmed) return false;
    const t = L.teams || {}, sc = g.score;
    const list = drives.filter((d) => d.plays > 0 || d.end).map((d) => ({ text: driveLine({ ...d, end: d.end || "still going" }, `${t[d.owner]?.name || (d.owner === me ? "You" : "Them")}`).toUpperCase(), td: d.end === "TOUCHDOWN" }));
    list.push({ text: `${g.done ? "FINAL" : g.ot ? "OT" : `Q${g.qtr}`}: ${t[me]?.ab || "YOU"} ${sc[me]}, ${t[them]?.ab || "THEM"} ${sc[them]}`, note: true });
    this.feed = { list, shown: 0, at: performance.now(), title: "WHILE YOU WERE AWAY", team: t[me] };
    this.mode = "opp"; this.refresh(); return true;
  }
  // a play the engine ran without the field (a kickoff, a punt, a field goal, a kneel): its result
  // a result card with a flag on it: the full call on a computer, the short one on a phone
  flagged(b, ev) { const f = withFlag(b, ev); return this.mobile ? phoneFlag(f, ev) : f; }
  showEngine(ev) { this.S = null; this.banner = ev ? this.flagged({ engine: true, wait: false, title: resultTitle(ev), text: ev.text || "", sub: [whyNote(ev), ev.note ? String(ev.note).toUpperCase() : null].filter(Boolean).join(" - ") || null, at: performance.now(), accent: ev.td || ev.type === "fg" ? "#ffd166" : "#fff" }, ev) : null; this.mode = "result"; this.refresh(); }
  // the app needs the game (Finish game, Sim to the end of the quarter): drop the play on the field
  // (it hasn't been booked) and hand the game back the real way round; resume() picks it up again
  release() { this.finishRunoff(); this.toQueued = false; if (this.two) { restore(this.g, this.two.snap); this.two = null; } this.S = null; this.auto = null; this.replay = null; this.pendingReplay = null; this.rec = null; this.unflip(); if (this.g) { this.g.userClock = null; this.g.hurryUp = null; } this.held = true; this.mode = "idle"; this.refresh(); }
  resume() { this.held = false; if (this.live && (this.mode === "idle" || this.mode === "result")) this.liveNext(); }
  setWatch(w) { if (this.live) this.live.watch = !!w; }
  // audibles this half: 2 to 5 by the quarterback's overall (a franchise passer reads more and gets more);
  // each one deals a fresh set of plays (three to a down: the only way to see others)
  audibles() {
    const g = this.g; if (!g) return 0;
    const half = g.ot ? 3 : g.qtr <= 2 ? 1 : 2, qb = g.sides?.h?.qb, ovr = qb?.ovr ?? 70, n = ovr >= 90 ? 5 : ovr >= 85 ? 4 : ovr >= 78 ? 3 : 2;
    if (!this.aud || this.aud.half !== half || this.aud.qb !== qb?.id) this.aud = { half, qb: qb?.id, left: this.aud?.half === half ? this.aud.left : n };
    return this.aud.left;
  }
  // which side you are in the game as it stands on the field right now (it's turned round for their snaps)
  mySide() { const real = this.live?.userSide || "h"; return this.flipped ? (real === "h" ? "a" : "h") : real; }
  // SIM DRIVE: the engine plays out the rest of their possession (and any kick to you) until your offense is
  // back on the field. Mid-play it waits for the play to end; the drive then reads out play by play.
  simDrive() {
    if (!this.auto?.userD || this.simAfter) return;
    if (this.mode === "dpick") { sfx.select?.(); this.runOppDrive(); return; }
    const P = this.S; if (P && this.mode === "play" && P.phase !== "presnap") { this.simAfter = true; sfx.select?.(); return; }
    sfx.select?.(); this.runOppDrive();
  }
  runOppDrive() {
    const g = this.g, L = this.live; if (!g || !L || L.watch || g.done) return false;
    this.finishRunoff();
    const me = L.userSide || "h"; this.unflip(); this.S = null; this.auto = null; this.autoKick = null; this.meter = null; this.banner = null;
    const evs = []; let n = 0;
    while (!g.done && n++ < 90) {
      if (g.patPending?.off === me) break; // (your own try: yours to play)
      if (g.poss === me && !g.koNext) break; // your ball: your drive
      const off = g.poss, ev = runPlay(g); if (!ev) break; evs.push(ev); this.emit(ev, off);
    }
    if (!evs.length) return false;
    const shown = evs.filter((e) => e.text).flatMap((e) => (e.note ? [e, { text: `-- ${e.note} --`, note: true }] : [e]));
    this.feed = { list: shown, shown: 0, at: performance.now(), team: L.teams[me === "h" ? "a" : "h"] };
    this.mode = "opp"; this.refresh(); return true;
  }
  // ---- Career Mode ----
  // the field key of the career player on this snap (on the side asked), or null if he isn't out there
  careerKeyOn(P, side) { const pid = this.career?.pid; if (pid == null) return null; return Object.keys(P.ents).find((k) => P.ents[k]?.side === side && String(P.ents[k].p?.id) === String(pid)) || null; }
  // the engine plays every snap he's not part of (the other unit's drives, the kicks, the tries) until the
  // side he plays is on the field; shown as a drive feed, like SIM DRIVE. True if anything was simmed.
  // Is he out there? A starter always. A man off the bench plays his package (career.js PACKAGES: the
  // third downs, the goal line, the passing downs his job is for) snap by snap; a rotation player also gets
  // about half the series (rolled once a series, when his unit takes the field); anyone plays a decided game.
  careerIn(g, want) {
    const c = this.career; if (!c) return true;
    if (g.poss !== this.cPoss) { this.cPoss = g.poss; this.cRoll = null; this.cPk = false; }
    if (g.poss !== want) return false;
    if (this.cRoll == null) {
      const decided = (g.qtr || 1) >= 4 && Math.abs((g.score?.h || 0) - (g.score?.a || 0)) >= 17;
      this.cRoll = c.role === "starter" || (c.share ?? 1) >= 1 ? true : decided || (c.role === "rotation" && c.key !== "QB" && Math.random() < (c.share ?? 0.5));
      if (this.cRoll && c.role && c.role !== "starter") this.cNote = decided ? (c.key === "QB" ? "MOP-UP DUTY: YOU'RE IN" : "THE GAME'S DECIDED: YOU'RE IN") : "IN FOR THIS SERIES";
    }
    if (this.cRoll) return true;
    const pk = !g.koNext && !g.patPending && inPackage(c.key, { down: g.down, toGo: g.toGo, toGoal: 100 - (g.yard ?? 50) });
    if (pk && !this.cPk && PACKAGES[c.key]) this.cNote = `${PACKAGES[c.key].short}: YOU'RE IN`;
    this.cPk = pk;
    return pk;
  }
  // a series he rotates in for: he takes the field in the spot he'd play (the slot receiver, the second
  // linebacker, an end), in place of the man there
  careerLineup(LU) {
    const c = this.career, g = this.g, L = this.live; if (!c || !L || L.watch || !LU) return LU;
    const mine = this.offReal === (L.userSide || "h"); if ((c.side === "off") !== mine) return LU;
    const pid = String(c.pid), on = [...Object.values(LU.off || {}), ...Object.values(LU.def || {}).flat()].some((p) => p && String(p.id) === pid); if (on) return LU;
    const side = g.sides?.[c.side === "off" ? "h" : "a"], pos = c.key === "DE" ? "DL" : c.key;
    const me = (side?.order?.(pos) || []).find((p) => p && String(p.id) === pid); if (!me) return LU;
    if (c.side === "off") { const k = { QB: ["QB"], RB: ["RB"], WR: ["SLOT", "Z", "X"], TE: ["TE"] }[c.key]?.find((s) => LU.off[s]); if (k) LU.off = { ...LU.off, [k]: me }; }
    else if (c.key === "LB") { const lb = [...(LU.def.LB || [])]; lb[Math.min(1, Math.max(0, lb.length - 1))] = me; LU.def = { ...LU.def, LB: lb }; }
    else { const dl = [...(LU.def.DL || [])]; dl[dl.length >= 4 ? 3 : Math.max(0, dl.length - 1)] = me; LU.def = { ...LU.def, DL: dl }; }
    return LU;
  }
  // ---- Career Mode timing moments ----
  // A ring on your man: "close" rings shrink to a moment (the snap for a get-off or a block punch, the hole
  // opening for a back) and want a tap as they close; a "react" ring opens on the throw or the handoff and
  // wants a tap before it's gone (a linebacker's read). W: the window in seconds, wider for better ratings.
  ringNew(kind, key, at, W, mode = "close") { const P = this.S; if (!P || !key) return; W *= traitWin(this.career?.key, this.career?.traits, kind); // (a trait can widen it)
    this.cRing = { kind, key, at, W, mode, tap: null, grade: null, applied: false }; P.cRing = { ...this.cRing, now: this.time }; }
  ringGrade(when) {
    const r = this.cRing; if (!r || r.grade) return;
    const d = when - r.at;
    r.grade = r.mode === "react" ? (d <= r.W * 0.5 ? "perfect" : d <= r.W ? "good" : "late")
      : d < -r.W * 0.5 ? "early" : d <= r.W * 0.4 ? "perfect" : d <= r.W ? "good" : "late";
    r.tap = when;
  }
  ringTap() { const r = this.cRing; if (!r || r.grade || (r.mode === "close" && r.at - this.time > 0.9)) return false; this.ringGrade(this.time); this.ringApply(); return true; }
  ringStep() {
    const r = this.cRing, P = this.S; if (!r || !P) return;
    if (!r.grade && this.time > r.at + r.W) { this.ringGrade(this.time); this.ringApply(); }
    P.cRing = { ...r, now: this.time };
    if (this.cBurst && P.t > this.cBurst.until) { const e = P.ents[this.cBurst.key]; if (e) { e.top = this.cBurst.top; e.acc = this.cBurst.acc; } this.cBurst = null; }
  }
  burst(P, key, k, secs) { const e = P.ents[key]; if (!e) return; if (this.cBurst) { e.top = this.cBurst.top; e.acc = this.cBurst.acc; } this.cBurst = { key, top: e.top, acc: e.acc, until: P.t + secs }; e.top *= k; e.acc *= k > 1 ? 1.5 : 0.7; }
  ringApply() {
    const r = this.cRing, P = this.S; if (!r || !r.grade || r.applied || !P) return;
    const g = r.grade, ok = g === "perfect" || g === "good", e = P.ents[r.key]; r.applied = true;
    const TXT = {
      getoff: { perfect: "GREAT GET-OFF", good: "GOOD JUMP", early: "JUMPED EARLY", late: "SLOW OFF THE BALL" },
      punch: { perfect: "SUCCESSFUL BLOCK", good: "SOLID BLOCK", early: "LUNGED EARLY", late: "LATE HANDS" },
      hole: { perfect: "HIT THE HOLE", good: "GOOD BURST", early: "TOO EARLY", late: "HESITATED" },
      read: { perfect: "GREAT READ", good: "GOOD READ", late: "LATE READ" },
    }[r.kind] || {};
    if (r.kind === "getoff" && P.shed && P.shed[r.key] != null) { const t0 = Math.max(P.t, 0); P.shed[r.key] = g === "perfect" ? Math.min(P.shed[r.key], t0 + 0.45) : g === "good" ? Math.min(P.shed[r.key], t0 + 0.85) : P.shed[r.key] + (g === "early" ? 0.6 : 0.35); }
    if (r.kind === "punch") P.cPunch = { perfect: 0.9, good: 0.5, early: -0.3, late: -0.4 }[g];
    if (r.kind === "hole" && e) this.burst(P, r.key, g === "perfect" ? 1.24 : g === "good" ? 1.16 : 0.85, ok ? 1.1 : 0.35);
    if (r.kind === "read" && e) {
      const f = P.ball.flight;
      if (ok && f) { e.readJump = g === "perfect" || Math.random() < 0.6; const dx = f.to.x - e.x, dy = f.to.y - e.y, n = Math.hypot(dx, dy) || 1, sp = e.top * 1.1; e.vx = (dx / n) * sp; e.vy = (dy / n) * sp; }
      else if (ok) this.burst(P, r.key, g === "perfect" ? 1.2 : 1.12, 1.0);
    }
    /* over his head, or under his feet when that would run into the scoreboard and the chips at the top (as the catch bar does); the text rises as it fades */
    if (this.cam && e && TXT[g]) { const cam = this.cam, [sx, sy] = cam.toScreen(e.x, e.y), k = uiPx(cam), rise = 20 * k, hudLow = Math.max(cam.H * 0.2, k * 26) + k * 9, over = sy - cam.s * 3.2;
      this.fx.float(TXT[g], sx, over - rise >= hudLow ? over : Math.min(cam.H - k * 4, sy + cam.s * 1.6 + k * 9 + rise), ok ? "#7dff9a" : "#ff7a7a", 0.75); }
    this.careerTrust({ perfect: 0.8, good: 0.4, early: -0.6, late: -0.5 }[g] || 0);
  }
  // each frame of a snap he's on: the moments that open (the handoff to your back; the throw or the
  // handoff your linebacker reads)
  careerMoments(P) {
    const c = this.career, me = P.careerKey; if (!c || !me || P.kind) return;
    const e = P.ents[me]; if (!e) return;
    if (c.key === "RB" && !P.cHole && P.phase === "carry" && P.ball.holder === me && !P.call.startsWith("pass")) { P.cHole = true; this.ringNew("hole", me, this.time + 0.55, clamp(0.13 + (K.vision(e.p) * 0.5 + K.burst(e.p) * 0.5 - 70) * 0.005, 0.08, 0.26)); }
    if (c.key === "LB" && !P.cRead && P.phase !== "presnap" && (P.ball.flight || (P.ball.holder && P.ball.holder !== "QB" && P.ents[P.ball.holder]?.side === "off"))) { P.cRead = true; this.ringNew("read", me, this.time, clamp(0.32 + (K.skill(e.p, [["ballRead", 0.5], ["pursuit", 0.3], ["zoneCov", 0.2]]) - 70) * 0.008, 0.2, 0.55), "react"); }
  }
  // Career Mode, his first snap at a position: a how-to-play card (once per position, remembered)
  tutCheck() {
    this.tutChecked = true;
    const key = this.career?.key; if (!key) return;
    try { if (localStorage.getItem(`ggm_career_tut_${key}`)) return; } catch { return; }
    const T = this.input === "touch" || this.mobile, tap = T ? "TAP" : "SPACE", drag = T ? "DRAG" : "ARROWS OR THE MOUSE";
    const L = {
      WR: [`${drag} TO STEER YOUR ROUTE`, `${T ? "QUICK TAP" : "SPACE"}: CALL FOR THE BALL`, `${tap} WHEN THE TICKER IS IN THE GREEN TO CATCH`, `WITH THE BALL: ${drag} TO RUN, ${tap} TO JUKE`],
      TE: [`RUNS: ${tap} AS THE GOLD RING CLOSES TO BLOCK`, `PASSES: ${drag} YOUR ROUTE, ${T ? "QUICK TAP" : "SPACE"} TO CALL FOR IT`, `${tap} WHEN THE TICKER IS IN THE GREEN TO CATCH`],
      RB: [`HANDOFF: ${tap} AS THE GOLD RING CLOSES`, `${drag} TO RUN, ${tap} TO JUKE`, `PASSES: ${tap} WHEN THE TICKER IS IN THE GREEN TO CATCH`],
      QB: [T ? "TAP A RECEIVER - OR DRAG TO AIM" : "AIM WITH THE MOUSE - CLICK TO THROW", "NOBODY OPEN: SCRAMBLE", `ON THE RUN: ${drag} TO RUN`],
      DE: [`SNAP: ${tap} AS THE GOLD RING CLOSES`, `BLOCKED: ${tap} TO SHED`, `FREE: ${drag} TO CHASE, ${tap} TO TACKLE`],
      LB: [`THROW OR HANDOFF: ${tap} FAST TO READ IT`, `${drag} TO RUN, ${tap} TO TACKLE OR LEAP`],
    }[key];
    if (!L) return;
    this.tut = { key, title: `HOW TO PLAY: ${({ WR: "RECEIVER", TE: "TIGHT END", RB: "RUNNING BACK", QB: "QUARTERBACK", DE: "DEFENSIVE END", LB: "LINEBACKER" })[key]}`, lines: [...L, this.live?.solo ? "YOU PLAY HIM ALONE - THE STAFF RUN THE REST" : "MAKE PLAYS TO EARN SNAPS"], at: performance.now() }; /* (a Hall of Famer in the arcade starts: nothing to earn) */
  }
  tutDone() { if (!this.tut || performance.now() - this.tut.at < 500) return; try { localStorage.setItem(`ggm_career_tut_${this.tut.key}`, "1"); } catch { /* private mode */ } this.tut = null; }
  drawTut(ctx) {
    const cam = this.cam, { W, H } = cam, tu = this.tut;
    ctx.fillStyle = "rgba(4,6,10,.9)"; ctx.fillRect(0, 0, W, H);
    // long lines wrap (never shrink to unreadable across a narrow phone), and the type steps down until
    // the whole card fits the field's height (a phone held upright has a short field)
    const lay = (px) => {
      const n = Math.max(12, Math.floor((W - px * 8) / (6 * px)));
      const wrap = (s) => { const out = []; let line = ""; for (const w of s.split(" ")) { if ((line + " " + w).trim().length > n && line) { out.push(line.trim()); line = w; } else line += " " + w; } if (line.trim()) out.push(line.trim()); return out; };
      const tp = pixWidth(tu.title, px + 1) <= W - px * 6 ? px + 1 : px, rows = tu.lines.map((s, i) => wrap(s).map((w) => ({ w, last: i === tu.lines.length - 1 })));
      const lh = px * 9, gap = px * 3, tot = tp * 12 + rows.reduce((a, r) => a + r.length * lh + gap, 0) + px * 10;
      return { px, tp, rows, lh, gap, tot };
    };
    let L = lay(uiPx(cam)); while (L.px > 1 && L.tot > H - 8) L = lay(L.px - 1);
    const { px, tp, rows, lh, gap, tot } = L; let y = Math.max(4, (H - tot) / 2);
    pixText(ctx, tu.title, W / 2, y, tp, "#ffd166", "center"); y += tp * 12;
    rows.forEach((r) => { r.forEach(({ w, last }) => { pixText(ctx, w, W / 2, y, px, last ? "#7dff9a" : "#fff", "center"); y += lh; }); y += gap; });
    pixText(ctx, this.input === "touch" || this.mobile ? "TAP TO START" : "SPACE OR CLICK TO START", W / 2, y + px, px, "rgba(255,255,255,.7)", "center");
  }
  // a play you made that the staff saw: their trust moves (App banks it into the career)
  careerTrust(d) { if (d && this.career) try { this.live?.onCareer?.(d); } catch { /* the app's gone */ } }
  careerSkip() {
    const g = this.g, L = this.live; if (!g || !L || g.done) return false;
    this.finishRunoff();
    const me = L.userSide || "h", them = me === "h" ? "a" : "h", want = this.career.side === "off" ? me : them;
    this.unflip(); this.S = null; this.auto = null; this.autoKick = null; this.meter = null; this.banner = null;
    const evs = []; let n = 0;
    if (this.cRet) return false; /* (the kick to you, found last time: it plays on the field now) */
    g.koDefer = { [them]: true }; /* (their kickoff after they score: its own play, so a kick to you can be yours to return) */
    while (!g.done && n++ < 150) {
      const on = this.careerIn(g, want); if (on && !g.koNext && !g.patPending) break;
      const off = g.poss, snap0 = off !== me ? snapshot(g) : null, ev = runPlay(g); if (!ev) break;
      const r = snap0 && this.careerReturn(ev); if (r) { restore(g, snap0); this.cRet = r; this.cNote = r === "ko" ? "KICK RETURN: YOU'RE BACK DEEP" : "PUNT RETURN: YOU'RE BACK DEEP"; break; } /* (their kick, and you're the returner: you field it) */
      evs.push(ev); this.emit(ev, off);
    }
    if (!evs.length) return false;
    const shown = evs.filter((e) => e.text).flatMap((e) => (e.note ? [e, { text: `-- ${e.note} --`, note: true }] : [e]));
    this.feed = { list: shown, shown: 0, at: performance.now(), team: L.teams[me], title: "ON THE SIDELINE", career: true };
    this.mode = "opp"; this.refresh(); return true;
  }
  // career: their kick, and your pro is the one back to field it (a ball he can catch: not a touchback, an
  // onside kick, a squib, a muff or a punt downed short of him)
  careerReturn(ev) {
    const pid = this.career?.pid; if (pid == null || !ev) return null;
    const me = (p) => p && String(p.id) === String(pid);
    if (ev.type === "kickoff" && ev.ko && !ev.onside && !ev.ko.onside && !ev.ko.muff && !ev.ko.tb && !ev.ko.td && !ev.ko.squib && me(ev.ko.kr)) return "ko";
    if (ev.type === "punt" && !ev.tb && !ev.muff && !ev.retTD && !ev.downed && !ev.blocked && me(ev.pr)) return "punt";
    return null;
  }
  // your club's snap with you at running back, receiver or tight end: the engine's coach picks run or pass
  // (a kick, a kneel or a flag stands as the engine had it), the staff pick the play, the quarterback runs
  // it, and the ball is yours to carry when it reaches you
  careerOffSnap() {
    const g = this.g, snap0 = snapshot(g), ev = runPlay(g), k = ev?.k;
    const scrim = ev && !ev.kneel && !ev.spike && ev.type !== "penalty" && !["punt", "fg", "fg_miss"].includes(ev.type) && ["run", "pass", "inc", "int", "sack"].includes(k);
    if (!scrim) { const o = this.offReal; this.unflip(); this.emit(ev, o); this.showEngine(ev); return; }
    restore(g, snap0);
    this.snapRB = backForSnap(g);
    const c = autoCall((ev.style || k) === "run" ? "run" : "pass"); /* (the engine coach's call: a pass that became a scramble is still a pass) */
    this.call(c); if (Math.random() < 0.5) flipPlay(this.S);
    const P = this.S; P.cpuOff = true; P.careerKey = this.careerKeyOn(P, "off"); P.favor = P.careerKey; P.userRoute = P.careerKey; this.cBar = null; P.seeRoutes = (P.ents[P.careerKey]?.p?.ovr || 0) >= ROUTE_VET; /* (the rest of the play's routes: a veteran's read of the playbook) */ P.callFor = null; P.catchTap = null; P.catchGrade = null;
    this.auto = { call: CONCEPTS[c]?.cat || c, state: { ...autoState(), fav: Math.random() < 0.3 }, snapAt: this.time + 1.8 / this.speed, userD: false, userC: P.careerKey };
    { const run = (ev.style || k) === "run", key = this.career?.key; this.staffNote(CONCEPTS[c]?.name || c, run ? "RUN" : "PASS", run ? (key === "RB" ? "TAKE THE HANDOFF" : "BLOCK FOR THE RUNNER") : "RUN YOUR ROUTE", this.auto.snapAt); }
    this.cRing = null; P.cRing = null; P.cPunch = 0; P.catchMul = traitWin(this.career?.key, this.career?.traits, "catch");
    { const m = P.ents[P.careerKey]; if (m && P.careerKey !== "RB" && !P.call.startsWith("pass")) this.ringNew("punch", P.careerKey, this.auto.snapAt, clamp(0.13 + (K.skill(m.p, [["runBlock", 0.5], ["passBlock", 0.3], ["blocking", 0.6], ["str", 0.2]]) - 70) * 0.005, 0.08, 0.25)); }
    this.careerHintN = (this.careerHintN || 0) + 1;
    if (c.startsWith("pass") && this.careerHintN <= 3 && this.cam) this.fx.float(this.input === "touch" ? "DRAG TO RUN YOUR ROUTE - TAP TO CALL FOR IT" : "ARROWS RUN YOUR ROUTE - SPACE CALLS FOR IT", this.cam.W / 2, this.cam.H * 0.66, "#fff", 0.8);
  }
  // Career Mode, your receiver: a tap calls for the ball (the quarterback comes to you once he can), and a
  // tap as it gets to you catches it (the window: catchWindow). With the ball, a tap jukes.
  careerTap(P, what = "all") { // what: "catch" (a finger landing: catch it, juke), "call" (a quick tap let go: call for it), "all" (a key)
    const me = P.ents[this.auto?.userC]; if (!me || P.kind) return false;
    if (what !== "call" && this.ringTap()) return true; // (a timing moment open: the tap is for it)
    const f = P.ball.flight, cam = this.cam;
    if (what !== "call" && this.cBar && !this.cBar.grade && this.cBar.key === me.key && f === this.cBar.f) { if (this.time >= this.cBar.start) this.cBarTap(P); return true; } // (the catch bar: before the ticker starts a tap does nothing)
    if (what !== "call" && f && !P.ball.holder && f.target === me.key && P.catchTap == null) { if (P.t >= f.t0) { P.catchTap = P.t; sfx.select?.(); } return true; }
    if (what !== "catch" && P.phase === "live" && P.ball.holder === "QB" && P.call?.startsWith("pass") && !P.callFor && !["block", "back"].includes(me.mode)) { P.callFor = { key: me.key, at: P.t }; sfx.select?.(); if (cam) { const [sx, sy] = cam.toScreen(me.x, me.y); this.fx.float("I'M OPEN!", sx, sy - cam.s * 3, "#ffd166", 0.8); } return true; }
    if (what !== "call" && P.phase === "carry" && P.ball.holder === me.key) { juke(P); return true; }
    return false;
  }
  // ---- the catch bar (Career Mode, a ball thrown to your man): a ticker slides across a bar once, in real time,
  // and you tap with it in the green in the middle. The green never changes; the ticker is quicker the rawer the
  // receiver (see below), so a rookie has to earn his catches. A man right on him still makes the catch itself
  // harder (play.js arrive). The field slows down for
  // it, just enough that the sweep is over before the ball gets there, so even a quick slant gives you time to
  // see it coming; once you've tapped (or the ticker has gone by) the field comes back up to speed. ----
  cBarNew(P, f, me) {
    // The green is the same for everyone, all career long: it's the ticker's speed that comes with the player. A
    // raw rookie's flies across (0.42s, about 0.08s in the green); a star's gives him the better part of a second.
    // Sure hands and a catch trait slow it a touch more. (READY varies a little, so it can't be timed by count.)
    const ovr = me.p?.ovr || 60, hands = K.hands(me.p);
    const lvl = clamp((ovr - 58) / 32, 0, 1) * 0.8 + clamp((hands - 60) / 35, 0, 1) * 0.2;
    const SWEEP = (0.42 + lvl * 0.56) * clamp(P.catchMul || 1, 1, 1.15), READY = 0.26 + Math.random() * 0.2;
    const rem = Math.max(0.05, f.t0 + f.T - P.t), need = READY + SWEEP + 0.2; // (rem: field seconds till it gets there)
    this.cBar = { f, key: me.key, start: this.time + READY, sweep: SWEEP, green: CATCH_GREEN, scale: clamp(rem / (PLAY_PACE * need), 0.06, 1), cur: 1, x: 0, grade: null, gone: null };
  }
  cBarTap(P) {
    const b = this.cBar, half = b.green / 2, d = Math.abs(b.x - 0.5);
    b.grade = d <= half * 0.4 ? "perfect" : d <= half ? "good" : b.x < 0.5 ? "early" : "late";
    P.catchBar = b.grade; P.catchTap = P.t; sfx.select?.();
  }
  cBarStep(P, dt) {
    const b = this.cBar; if (!b) return;
    const alive = P && P.ball.flight === b.f;
    if (!b.grade && alive) { b.x = Math.max(0, Math.min(1, (this.time - b.start) / b.sweep)); if (this.time > b.start + b.sweep) { b.grade = "late"; P.catchBar = "late"; } }
    if (!alive && b.gone == null) b.gone = this.time;
    const want = b.grade || !alive ? 1 : b.scale; b.cur += (want - b.cur) * Math.min(1, dt * (want < b.cur ? 14 : 8));
    if (P) P.cBarView = b.gone != null && this.time - b.gone > 0.5 ? null : { key: b.key, x: b.x, green: b.green, grade: b.grade, ready: this.time < b.start };
    if (b.gone != null && this.time - b.gone > 0.5) { this.cBar = null; if (P) P.cBarView = null; }
  }
  // the staff's call, shown over the field before the snap
  // Career Mode, before the snap: the staff's call on a card at the top of the field (RUN or PASS, the play, and
  // your job on it) that stays up until the ball is snapped
  staffNote(name, kind, job, until) { if (!name) return; this.callCard = { kind: kind || "CALL", name: String(name).toUpperCase(), job: job || "", until: until || this.time + 1.8 }; this.seriesNote(); }
  seriesNote() { if (this.cNote && this.cam) { this.fx.float(this.cNote, this.cam.W / 2, this.cam.H * 0.1, "#7dff9a", 0.9); this.cNote = null; } }
  // a timeout: yours to call, on offense between plays or on defense before their snap
  // The clock between plays: when a play ends in bounds with the clock running, only the play's own few
  // seconds come off at once; the rest runs off before your eyes (the result, the huddle, the call) until
  // the snap, and a timeout stops it where it is. Snap before it's done and the rest comes off then (the
  // game runs as long as it always has); a spike stops it where it is too.
  startRunoff() {
    const g = this.g, lr = g?.lastRun; this.runoff = null;
    if (!lr || !g.running) { if (this.toQueued) { this.toQueued = false; this.fx.float("CLOCK STOPPED: TIMEOUT SAVED", this.cam.W / 2, this.cam.H * 0.32, "#9be29b", 1.2); } return; } // (it stopped anyway: you keep the timeout)
    const from = Math.max(g.clock, lr.before - Math.min(lr.secs, 6));
    if (this.toQueued) { this.toQueued = false; if (callTimeout(g, this.mySide())) { sfx.whistle?.(); this.fx.float("TIMEOUT", this.cam.W / 2, this.cam.H * 0.32, "#ffd166", 1.3); return; } }
    this.runoff = { to: g.clock, cur: from }; g.clock = from;
  }
  stepRunoff(dt) {
    const r = this.runoff, g = this.g; if (!r || !g || r.cur <= r.to) return;
    r.cur = Math.max(r.to, r.cur - dt * 8 * (this.speed || 1));
    const c = Math.ceil(r.cur); if (c !== g.clock) { g.clock = c; this.refresh(); this.live?.onClock?.(c); }
  }
  // the snap (or the engine taking over): whatever's left of the runoff comes off now; spike: where it is
  finishRunoff(where = false) { const r = this.runoff, g = this.g; this.runoff = null; if (!r || !g) return; g.clock = where ? Math.ceil(r.cur) : r.to; if (g.lastRun) g.lastRun = null; this.refresh(); this.live?.onClock?.(g.clock); }
  timeout() {
    const g = this.g; if (!g) return false;
    const r = this.runoff, at = r ? Math.ceil(r.cur) : null;
    if (!callTimeout(g, this.mySide())) return false;
    if (r) { g.clock = at; this.runoff = null; } // (stopped where it is: the sooner you call it, the more it saves)
    this.live?.onClock?.(g.clock);
    sfx.whistle?.(); this.fx.float("TIMEOUT", this.cam.W / 2, this.cam.H * 0.32, "#ffd166", 1.3); this.refresh();
    if (this.auto) this.auto.snapAt = Math.max(this.auto.snapAt, this.time + 1.6 / (this.speed || 1)); // (their snap waits a beat)
    return true;
  }
  // the clock buttons over the play cards: what makes sense right now
  clockItems() {
    const g = this.g; if (!g || this.two) return [];
    const late = (g.qtr === 2 || g.qtr === 4 || g.ot) && g.clock <= 150, lead = (g.score?.h ?? 0) - (g.score?.a ?? 0), out = [];
    const to = g.to?.h ?? 0; if (to > 0) out.push(["timeout", `TIMEOUT (${to})`, "#ffd166"]);
    if (g.running && g.down <= 3) out.push(["spike", "SPIKE", "#7fe3ff"]);
    if (g.down <= 3 && (late && (g.qtr === 2 || lead > 0) || (g.qtr === 4 && lead > 0 && g.clock <= 240))) out.push(["kneel", "KNEEL", "#9be29b"]);
    out.push(["hurry", this.hurry ? "HURRY-UP: ON" : "HURRY-UP: OFF", this.hurry ? "#ff8a5a" : "#cbd5e1"]);
    return out;
  }
  // The defense's look while you pick a play: its call for the down (from the down and distance, its own
  // leanings and what you've been calling), lined up on the field across from your formation
  lookFor() {
    const g = this.g; if (!g || g.done) return null;
    const key = `${g.plays}|${this.two ? 2 : 0}|${g.yard}|${g.down}|${g.toGo}|${this.snapRB?.id ?? ""}`;
    if (this.look?.key === key && this.look.g === g) return this.look;
    const keep = this.look?.g === g && this.look?.base === `${g.plays}|${this.two ? 2 : 0}|${g.yard}|${g.down}|${g.toGo}` ? this.look.scheme : null; // (a different back in: the same call)
    let S = null; try { S = setupPlay(g, this.careerLineup(lineups(g, { rb: this.snapRB })), "run_inside", { scheme: keep || pickScheme({ g, tend: g.tendU }) }); } catch (e) { console.error(e); return null; }
    S.view = this.teams; S.userOff = !this.live?.watch;
    this.look = { g, key, base: key.split("|").slice(0, 5).join("|"), scheme: S.scheme, S, text: lookText(S) };
    if (this.cam) this.cam.camX = holdX(this.cam, S, this.mobile);
    return this.look;
  }
  // An audible at the line: three other calls (a quick pass, a longer one, a run), against the same look.
  // It costs one of the half's audibles.
  openAudible() {
    const P = this.S; if (!P || P.kind || P.phase !== "presnap" || this.auto || this.two || this.audibles() <= 0) return false;
    const pick = conceptChoices().filter((k) => k !== P.concept);
    this.audOpen = pick.length >= 3 ? pick.slice(0, 3) : pick; sfx.select?.(); return true;
  }
  audible(k) {
    const P = this.S; this.audOpen = null; if (!k || !P || P.phase !== "presnap" || !CONCEPTS[k] || this.audibles() <= 0) return;
    this.aud.left--;
    const N = setupPlay(this.g, lineups(this.g, { rb: this.snapRB }), k, { scheme: P.scheme });
    for (const f of ["dlv", "userOff", "view", "disguise"]) N[f] = P[f];
    if (P.flipped) flipPlay(N);
    if (this.g.tendU) { const T = this.g.tendU; T[P.call.startsWith("pass") ? "pass" : "run"]--; T[N.call.startsWith("pass") ? "pass" : "run"]++; }
    this.S = N; sfx.select?.(); this.fx.float(`AUDIBLE: ${playName(k)}`, this.cam.W / 2, this.cam.H * 0.3, "#ffd166", 1);
  }
  call(c) {
    this.audOpen = null; // (a new call: the last snap's audible cards, if any were left open, are gone)
    if (c === "timeout") { this.timeout(); return; }
    if (c === "hurry") { this.hurry = !this.hurry; const g = this.g; if (g) g.hurryUp = this.hurry ? "h" : null; sfx.select?.(); return; }
    if (c === "kneel" || c === "spike") { // the engine runs it (no play on the field to see): a knee, or the ball into the turf
      this.finishRunoff(c === "spike");
      const g = this.g; g.hurryUp = this.hurry ? "h" : null; const ev = runPlay(g, c), o = this.offReal; sfx.select?.();
      if (this.live) { this.unflip(); this.emit(ev, o); }
      this.showEngine(ev); return;
    }
    if (c === "audible") { if (this.audibles() > 0) { this.aud.left--; this.choices = conceptChoices(); sfx.select?.(); } return; }
    const g = this.g; this.fade = this.live ? 0.22 : 0.5; // (a live game: just a soft cut between snaps)
    if (this.live && !this.auto) g.hurryUp = this.hurry && !this.live.watch ? "h" : null; // (your snap: the hurry-up as you've set it)
    const look = this.mode === "pick" ? this.lookFor() : null; // (the defense already lined up: its call stands, whatever the play)
    const P = c === "xp" ? setupKick(g, lineups(g), "fg", { pat: true }) : c === "punt" || c === "fg" ? setupKick(g, lineups(g), c) : setupPlay(g, this.careerLineup(lineups(g, { rb: this.snapRB })), c, { scheme: look?.scheme });
    if (!Object.getOwnPropertyDescriptor(g, "fieldQb")) Object.defineProperty(g, "fieldQb", { value: null, writable: true, enumerable: false }); /* (not in the snapshots: a play rolled again keeps it) */
    g.fieldQb = this.career?.key === "QB" && !P.kind && P.ents.QB?.p && String(P.ents.QB.p.id) === String(this.career.pid) ? P.ents.QB.p : null; /* (career: your quarterback's throws are his in the book) */
    P.dlv = this.live?.watch ? null : this.diff; P.userOff = !this.live?.watch; // (the difficulty: yours on your snaps; liveNext marks theirs)
    if (!P.kind && P.userOff) { P.disguise = disguiseFor(P, P.scheme, P.dlv); const T = (g.tendU ||= { run: 0, pass: 0 }); T[P.call.startsWith("pass") ? "pass" : "run"]++; } // (and it keeps book on what you call)
    this.look = null; this.audOpen = null;
    P.view = this.teams; // (the field keeps this play's way round, uniforms and sidelines, until the next snap: the tackle hands the game back the real way round, and the picture mustn't flip with it)
    this.S = P; this.cam.camX = P.kind ? P.ball.x + this.cam.lead : holdX(this.cam, P, this.mobile); this.mode = "play"; this.kick = null; this.refresh();
    this.meter = P.kind ? { t: 0, stop: null } : null; this.autoKick = null; // (your kick: the meter starts sweeping)
    sfx.select?.();
  }
  // the weather setting: on the title screen it's for the next game; in the pause menu it changes
  // the game in progress on the spot (AUTO there rolls the home city again)
  // your defense's call (the computer's snaps): how often it blitzes, loads the box or drops into
  // coverage. It sets your side's tendencies, which the engine and the field both play from.
  cycleDef() { this.defCall = DEF_CALLS[(DEF_CALLS.indexOf(this.defCall) + 1) % DEF_CALLS.length]; try { localStorage.setItem("arcade_def", this.defCall); } catch { /* ignore */ } this.applyDef(); return this.defCall; }
  applyDef() {
    const g = this.g, L = this.live; if (!g?.sides || !L) return;
    const real = L.userSide || "h", side = g.sides[this.flipped ? (real === "h" ? "a" : "h") : real]; if (!side) return;
    side.dStyle0 ??= side.dStyle || defStyle(side.team, null);
    side.dStyle = this.defCall === "blitz" ? { blitz: 0.55, box: 0.12, cover: 0.06, allOut: true } : this.defCall === "coverage" ? { blitz: 0.05, box: 0.06, cover: 0.62 } : this.defCall === "run" ? { blitz: 0.12, box: 0.55, cover: 0.06 } : side.dStyle0;
  }
  cycleWx(now = false) {
    this.wxPick = WXPICKS[(WXPICKS.indexOf(this.wxPick) + 1) % WXPICKS.length];
    try { localStorage.setItem("arcade_wx", this.wxPick); } catch { /* ignore */ }
    sfx.select?.();
    if (now && this.g) { const R = this.rand || Math.random, wx = this.wxPick === "auto" ? rollWeather(teamKey(this.teams.user), R) : this.wxPick; this.g.wx = wx; this.g.wxE = wxOf(wx); this.g.wind = windFor(wx, R); }
  }
  // the try: kick it, or go for two (a real snap from the 2, played on a copy of the game)
  patChoice(k) {
    const g = this.g;
    if (k === "xp") return this.call("xp");
    this.two = { snap: snapshot(g) }; delete g.patPending; g.done = false; g.yard = 98; g.down = 1; g.toGo = 2;
    this.S = null; this.mode = "pick"; this.snapRB = backForSnap(g); this.refresh(); sfx.select?.();
  }
  // the final box score from the engine's own book of the game
  makeBox() {
    const g = this.g, T = g.stats || {}, h = T.h || {}, a = T.a || {}, lines = Object.values(g.box?.h || {});
    const tot = (t) => (t.passYds || 0) + (t.rushYds || 0), lead = (k) => lines.filter((l) => l[k]).sort((p, q) => q[k] - p[k])[0];
    const qb = lead("passYds"), rb = lead("rushYds"), wr = lead("recYds");
    const leaders = [];
    if (qb) leaders.push(["PASSING", `${qb.name.toUpperCase()} ${qb.comp || 0}/${qb.att || 0} ${qb.passYds} YD${qb.passTD ? `, ${qb.passTD} TD` : ""}${qb.passInt ? `, ${qb.passInt} INT` : ""}`]);
    if (rb) leaders.push(["RUSHING", `${rb.name.toUpperCase()} ${rb.rushAtt} CAR ${rb.rushYds} YD${rb.rushTD ? `, ${rb.rushTD} TD` : ""}`]);
    if (wr) leaders.push(["RECEIVING", `${wr.name.toUpperCase()} ${wr.rec} REC ${wr.recYds} YD${wr.recTD ? `, ${wr.recTD} TD` : ""}`]);
    // the player of the game: most yards plus twenty a touchdown, on your side
    const val = (l) => (l.passYds || 0) * 0.5 + (l.rushYds || 0) + (l.recYds || 0) + 20 * ((l.passTD || 0) + (l.rushTD || 0) + (l.recTD || 0)) - 25 * (l.passInt || 0);
    const pog = lines.slice().sort((p, q) => val(q) - val(p))[0];
    const st = this.sit, lead_ = st.score.h - st.score.a;
    this.box = {
      title: lead_ > 0 ? "YOU WIN!" : lead_ < 0 ? "YOU LOSE" : "TIE GAME", sub: `${this.teams.user.name.toUpperCase()} ${st.score.h} - ${st.score.a} ${this.teams.opp.name.toUpperCase()}`,
      rows: [["TOTAL YARDS", tot(h), tot(a)], ["PASSING", h.passYds || 0, a.passYds || 0], ["RUSHING", h.rushYds || 0, a.rushYds || 0], ["TURNOVERS", (h.ints || 0) + (h.fumLost || 0), (a.ints || 0) + (a.fumLost || 0)], ["SACKED", h.sacks || 0, a.sacks || 0]],
      leaders, pog: pog && val(pog) > 0 ? pog.name.toUpperCase() : null,
    };
  }
  endHint() { return this.franchise ? (this.mobile ? "TAP TO CONTINUE" : "CLICK OR ENTER TO CONTINUE") : this.mobile ? "TAP FOR A NEW GAME" : "CLICK OR ENTER FOR A NEW GAME"; }
  // leaving the final box score: a franchise game goes back to the season; otherwise the title screen
  leaveFinal() { if (this.franchise) { if (!this.left) { this.left = true; this.onFinish?.(this.g); } return; } this.mode = "menu"; this.S = null; if (this.live?.solo) this.live = null; }
  // the pause menu's SIM TO THE END: the engine plays out the rest (it counts), then the box score
  simRest() {
    const g = this.g; if (!g) return;
    if (this.two) { restore(g, this.two.snap); this.two = null; }
    if (this.live) this.unflip(); this.auto = null; this.replay = null; this.pendingReplay = null;
    g.userClock = null; g.hurryUp = null; // (the engine's coach runs both sides from here)
    this.S = null; let n = 0;
    while (!g.done && n++ < 900) runPlay(g);
    this.onPlay?.(g); this.refresh();
    if(this.live&&this.sb){this.finishSolo();this.onSimRest?.(g);return}
    if (this.sb && this.sit.score.h > this.sit.score.a && !this.ceremony) { this.cerNext = { winner: "h", name: this.sb, team: this.teams.user, away: false }; this.beginCeremony(); } else { this.mode = "final"; this.endBanner(); }
    this.onSimRest?.(g);
  }
  finishSolo() {
    if(this.sb&&this.sit.score.h!==this.sit.score.a&&!this.ceremony){
      const winner=this.sit.score.h>this.sit.score.a?'h':'a';
      const value=p=>(p.passTD||0)*4+(p.recTD||0)*6+(p.rushTD||0)*6+(p.ints||0)*6+(p.sacks||0)*3+(p.passYds||0)/45+((p.recYds||0)+(p.rushYds||0))/19;
      const star=Object.values(this.g.box?.[winner]||{}).sort((a,b)=>value(b)-value(a))[0];
      this.cerNext={winner,name:this.sb,team:this.live.teams[winner],away:winner==='a',mvp:star&&value(star)>0?star.name:null};
      this.beginCeremony();return;
    }

    this.mode = "final"; this.endBanner();
  }
  // out of the ceremony (the standalone arcade): the box score, as after any game
  leaveCeremony() { if(this.ceremony?.preview){this.ceremony.preview();return} if ((this.live && !this.live.solo&&!this.live.playtest) || this.mode !== "ceremony") return; this.mode = "final"; this.refresh(); this.endBanner(); this.banner.title = (this.ceremony.team.ab||"")+" WORLD CHAMPIONS!"; }
  endBanner() { this.makeBox(); const st = this.sit, lead = st.score.h - st.score.a; this.banner = { title: lead > 0 ? "YOU WIN!" : lead < 0 ? "YOU LOSE" : "TIE GAME", text: `${this.teams.user.name} ${st.score.h}, ${this.teams.opp.name} ${st.score.a}`, sub: null, at: performance.now(), hint: this.endHint() }; if (lead > 0) { this.fx.confetti(this.cam.W, [this.teams.user.clr, this.teams.user.ac, "#ffd166", "#fff"]); sfx.touchdown(); } }

  get perf() { return perfStats; }
  tryPlayerEntrance(){
    const source=this.live?.presentationPlayer||this.career;
    if(!source||this.playerEntrance||this.live?.watch||this.paused)return;
    // Reuse the exact formation drawn under the play picker (he walks out before the cards show), or the snap's
    // own; a reserve not in that formation waits for a real substitution.
    const P=this.mode==='pick'?this.lookFor()?.S:this.S;
    if(!source||!P||P.kind||P.phase!=='presnap'||this.paused||this.live?.watch)return;
    /* (by the game itself, not this screen: leave the game and come back to it and he's already out there) */
    const gk=this.g?.day?.h&&this.g.day.a?[this.g.day.h.o,this.g.day.a.o,this.g.day.h.d].join('|'):this.g;
    if(this.entryGame!==gk){this.entryGame=gk;this.entrySeen=ENTRY_SEEN.get(gk)||new Set();ENTRY_SEEN.set(gk,this.entrySeen);if(ENTRY_SEEN.size>40)ENTRY_SEEN.delete(ENTRY_SEEN.keys().next().value);this.entryS=null}
    const pid=String(source.pid??source.id),e=Object.values(P.ents).find(e=>String(e.p?.id)===pid);if(!e||this.entrySeen.has(pid))return;
    /* his walk-out is for his first snap of the game only: if his own frames aren't ready by then (a first bake), not mid-drive later */
    if(this.entryS&&this.entryS!==P){this.entrySeen.add(pid);return}this.entryS=P;
    const team=e.side==='off'?this.teams.user:this.teams.opp,kit=team.isAway?'away':'home';
    if(!globalThis.__hybridPaint?.canEnter?.(team.ab,kit,pid))return;
    this.entrySeen.add(pid);
    if(typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches)return;
    this.playerEntrance={wx:this.g?.wxE,wind:this.g?.wind,night:!!this.live?.night,dome:this.g?.wx==='dome',pid,team:team.ab,kit,name:e.p.name,number:e.p.num,role:source.key||source.role||e.p.pos||'WR',backup:source.role==='backup'||source.share<1,age:0,target:[e.y,e.x+10],side:e.side,homeName:(this.live?.venue||this.live?.teams?.h)?.name?.toUpperCase(),homeColor:(this.live?.venue||this.live?.teams?.h)?.clr,accent:(this.live?.venue||this.live?.teams?.h)?.ac,awayColor:this.live?.teams?.a?.clr,color:team.clr||'#e4ac43',homeSide:team.isAway?-1:1,los:P.los+10,p:e.p,key:e.key,cast:Object.values(P.ents).filter(a=>a!==e).map(a=>{const t=a.side==='off'?this.teams.user:this.teams.opp;return{pid:String(a.p.id),p:a.p,key:a.key,team:t.ab,kit:t.isAway?'away':'home',side:a.side,position:[a.y,a.x+10]}})};
  }
  // His walk-out is the first look at the field: until it plays, the sideline read-out (every drive he isn't in)
  // runs on a dark screen, so the first field you see is him running onto it. Only while his own frames are
  // ready (the walk-out can start), never once it has played or been passed over, never over a snap he's in,
  // and only over the read-out (a play-call screen or a snap with him in it starts the walk-out itself).
  entryHold(){
    const source=this.live?.presentationPlayer||this.career,L=this.live;
    if(!source||!L||L.watch||this.playerEntrance)return false;
    if(this.mode!=='opp'||this.g?.done)return false;
    const pid=String(source.pid??source.id);
    if(this.entryGame===this.g&&this.entrySeen?.has(pid))return false;
    const hp=globalThis.__hybridPaint;if(!hp?.canEnter||!['h','a'].some(s=>L.teams?.[s]&&hp.canEnter(L.teams[s].ab,s==='h'?'home':'away',pid)))return false;
    if(this.S&&Object.values(this.S.ents||{}).some(e=>String(e.p?.id)===pid))return false;
    return this.mode==='opp';
  }
  // ---- the loop ----
  loop(now) {
    const dt = Math.min(0.05, (now - (this.last || now)) / 1000); this.last = now;
    // the screen's pixel density changed without a resize (the window dragged to another monitor, the
    // browser zoomed): fit again, so the picture is redrawn sharp for it
    { const d = window.devicePixelRatio || 1; if (d !== this.dprSeen) { this.dprSeen = d; this.fit(); } }
    const t0 = performance.now();
    const held = this.intro && performance.now() < this.intro; // (under the drone shot: nothing moves, nothing shows)
    try { if (!held) this.advanceTime(dt, now); this.draw(); } catch (e) { this.recover(e); } // (one bad frame never freezes the field)
    if(!held&&!this.paused&&!document.hidden&&(this.S||this.mode==="ceremony"))monitorFrame(dt*1000,performance.now()-t0);
    (this.frameMs ||= []).push(performance.now() - t0); if (this.frameMs.length > 600) this.frameMs.shift();
    this.raf = requestAnimationFrame((t) => this.loop(t));
  }
  // the live game's speed: faster is more steps a frame (each the normal size, so a tackle is never
  // stepped over), slower is shorter steps
  advanceTime(dt, now = performance.now()) {
    this.tryPlayerEntrance();
    if(this.playerEntrance){if(!this.paused)this.playerEntrance.age+=dt;if(this.playerEntrance.age>=ENTRANCE_DURATION)this.playerEntrance=null;return;}

    const sp = this.live ? this.speed || 1 : 1;
    if (sp <= 1) return this.update(dt * sp, now);
    for (let i = 0, n = Math.round(sp); i < n; i++) this.update(dt, now);
  }
  // one step of the game (the browser loop and the playtest harness both use it)
  update(dt, now = performance.now()) {
    this.time += dt; this.fade = Math.max(0, this.fade - dt * 2.5); this.hype = Math.max(0, this.hype - dt * 0.5);
    // a phone: the field's box can move without changing size (the app's layout settling after a turn of
    // the phone), and the canvas pinned to the screen has to follow it; a look twice a second
    if (this.mobile && (this.refitT = (this.refitT || 0) + dt) > 0.5) { this.refitT = 0; this.fit(); }
    if (this.career && !this.tut && !this.tutChecked && this.S?.careerKey && this.S.phase === "presnap") this.tutCheck();
    if (this.tut) { this.time -= dt; this.fx.step(dt); return; } // (the clock holds while the how-to card is up: the snap and its timing ring wait for it)
    if (this.paused || this.mode === "menu" || this.mode === "loading") { this.fx.step(dt); return; }
    // Keep the turnover in the broadcast shot. Only ease sideways when the
    // passer would otherwise be outside the middle two thirds of the frame.
    if(this.mode==='result'&&this.S?.phase==='done'&&this.S.ents?.QB){
      const play=this.S,ev=play.result||play.ev;
      if((ev?.type==='int'||ev?.k==='int')&&!ev.pen?.accepted&&!play.pickSix){
        const camera=this.cam,dx=play.ents.QB.x-camera.camX,limit=camera.W*.24/camera.s;
        camera.camX+=Math.sign(dx)*Math.min(dt*5,Math.max(0,Math.abs(dx)-limit)*dt*2.3);
      }
    }
    if (this.mode === "replay") { this.fx.step(dt); this.stepReplay(dt); return; }
    if (this.mode === "half") { this.fx.step(dt); if (!this.paused && this.time - this.halfAt > 10) this.endHalf(); return; }
    if (this.cerNext && this.time >= this.cerAt) this.beginCeremony();
    if (this.mode === "ceremony") { this.fx.step(dt); this.stepCeremony(dt); return; }
    const live = this.fx.step(dt); // (hit-stop slows the field for a beat)
    this.crowdLevel();
    const P = this.S, cam = this.cam, m = this.mode;
    if (this.runoff) { if (m === "play" && P && P.phase !== "presnap") this.finishRunoff(); else if (!this.paused) this.stepRunoff(dt); }
    if (P && cam) {
      if (this.auto && !P.kind) { if (P.phase === "presnap" && this.time >= this.auto.snapAt) snap(P); if (this.auto.userC && P.ball.holder === this.auto.userC && P.phase !== "presnap") this.controls(P, dt); /* (career: the ball's yours) */ else { if (P.userRoute) this.careerRoute(P); autoStep(P, this.auto.call, this.auto.state); } if (this.auto.userD) this.defControls(P); if (this.career) { this.careerMoments(P); this.ringStep(); } } else if (this.cpuCarry(P)) { P.cDir = null; this.keySteer = null; autoStep(P, P.call || "pass_medium", { thrown: true }); } /* (career quarterback: the man he gave it to runs it on his own) */ else this.controls(P, dt);
      if (P.kind && this.autoKick && P.phase === "presnap" && this.time >= this.autoKick.at) { this.autoKick = null; try { kickAuto(P); } catch (e) { console.error(e); } }
      // Keep simulation substeps small even when a display frame arrives late.
      this.cBarStep(P, dt); let going = true; { const pd = live * PLAY_PACE * (this.cBar ? this.cBar.cur : 1), n = Math.max(1, Math.ceil(pd / (1 / 60) - 0.01)); for (let i = 0; i < n && going; i++) going = P.kind ? tickKick(P, pd / n) : tick(P, pd / n); }
      this.react(P);
      if (this.live && !P.kind && m === "play") this.recFrame(P);
      // the camera leads the ball a little; with a throw in the air it frames the ball and where it's going
      const f = P.ball.flight, over = P.phase === "tackle" || P.phase === "fall" || P.phase === "done";
      // until the ball leaves the quarterback's hands the camera holds still, with the line of
      // scrimmage a quarter of the way in, so the routes stay on screen as they develop; after
      // that it leads the runner, and with a throw in the air it frames the ball and its spot
      const qbHas = !P.kind && !over && (P.ball.holder === "QB" || Math.max(P.ball.x + cam.lead, 0) < holdX(cam, P, this.mobile)); // (a back behind the line too)
      // (before a field goal: the kicker and the posts both in the picture, if they fit)
      const kickView = P.kind === "ko" && P.ball.flight && P.t < P.ball.flight.t0 ? P.ball.x + (cam.W * 0.2) / cam.s : P.kind === "fg" && P.phase === "presnap" ? Math.min(P.ball.x - 4 + (cam.W * 0.42) / cam.s, Math.max(P.ball.x + cam.lead, POSTS_X + 5 - (cam.W * 0.58) / cam.s)) : null;
      // a punt or kickoff return: once he has it, the camera runs with the returner, looking ahead the way
      // HE's going (back up the field), all the way to the tackle (the kick's flight is over by then)
      const ret = (P.kind === "punt" || P.kind === "ko") && P.ball.holder === "S0";
      const want = kickView ?? (ret ? P.ball.x - (P.arrived != null ? 0 : (cam.W * 0.16) / cam.s) : f ? (P.ball.x + f.to.x) / 2 + 2 : qbHas ? holdX(cam, P, this.mobile) : P.ball.x + (over ? 0 : cam.lead));
      // (your defense: the picture keeps the man you're playing in it, along with the ball)
      let want_ = want; { const u = this.auto?.userD && !P.kind && P.userDef && P.ents[P.userDef]; if (u) { const lo = u.x - (cam.W * 0.58) / cam.s + 4, hi = u.x + (cam.W * 0.42) / cam.s - 4; if (lo < hi) want_ = Math.max(lo, Math.min(hi, want)); } }
      cam.camX += (want_ - cam.camX) * Math.min(1, dt * (ret ? 6 : f ? 3.5 : 5));
      cam.camX = Math.max(-21 + (cam.W * 0.42) / cam.s, Math.min(121 - (cam.W * 0.58) / cam.s, cam.camX)); // never far past the end zones: the goalposts and the crowd behind them stay in the picture
      if (!going && P.phase === "done" && m === "play") {
        let ev = P.result || P.ev;
        // a two-point try was played on a scratch copy of the game from the 2: put the game back and book the try
        if (this.two) { const good = !!ev?.td; restore(this.g, this.two.snap); this.two = null; ev = bookPat(this.g, true, good); P.text = ev?.text; P.pick = null; this.refresh(); }
        this.banner = this.flagged({ wait: false, title: resultTitle(ev), text: P.text || ev?.text || "", sub: [P.fumNote || (/^BROKEN UP BY /.test(whyNote(ev)) && /broken up by/i.test(P.text || ev?.text || "") ? null : whyNote(ev)), ev?.note ? String(ev.note).toUpperCase() : P.kind ? kickNote(P) : P.fumNote ? null : P.pick ? pickNote(P.pick, ev) : null].filter(Boolean).join(" - ").split(" - ").filter((x, i, all) => x && all.indexOf(x) === i).join(" - ") || null, at: now, accent: ev?.td || ev?.type === "fg" ? "#ffd166" : ev?.turnover || ev?.type === "int" || ev?.type === "fumble" ? "#ff8a7a" : ev?.firstDown ? "#ffd166" : "#fff" }, ev);
        record(this,P,ev);
        this.tipsDone(); this.startRunoff(); // (the clock: only the play's own seconds now; the rest runs off till the snap, or stops on a timeout)
        this.mode = "result"; this.refresh();
        // saved the moment it's booked, so leaving now can't take the play back
        if (this.onPlay && !this.two) try { this.onPlay(this.g); } catch { /* best effort */ }
        this.pendingReplay = this.live && this.rec?.S === P && (this.speed || 1) < 2 && this.rec.frames.length > 30 && (ev?.td || ev?.turnover || ev?.type === "int" || ev?.type === "fumble" || (Number.isFinite(ev?.yards) && ev.yards >= 30)) ? this.rec : null;
        if (this.live) { const o = this.offReal; this.unflip(); this.emit(ev, o); }
      }
    }
    if (m === "opp") { const f = this.feed; if (now - f.at > (f.career ? 380 : 600) && f.shown < f.list.length) { f.shown++; f.at = now; if (f.list[f.shown - 1]?.td) { sfx.turnover(); this.fx.hit(0.6); } } else if (f.shown >= f.list.length && now - f.at > 1100) this.advance(); }
    if ((m === "result") && this.banner && (!this.banner.wait || this.live?.watch || this.simAfter) && now - this.banner.at > (this.banner.stages ? this.banner.stages[0].dur * 1000 + 2600 : /TOUCHDOWN/.test(this.banner.title) ? 3400 : /INTERCEPT|FUMBLE|SACK|FIELD GOAL|NO GOOD|TWO POINTS|SAFETY/.test(this.banner.title || "") ? 2200 / (this.speed || 1) : 1300 / (this.speed || 1))) { if (this.pendingReplay) this.startReplay(); else this.advance(); }
  }

  // the crowd under the game (stadiumCrowd.js): a murmur, louder late in a close game and in the playoffs,
  // and with the hype; loudest when the road team is about to snap. The home crowd is partisan; a Super
  // Bowl is a neutral site (both fan bases)
  crowdLevel() {
    if (this.paused) { crowd.set({ paused: true }); return; }
    // the final whistle: the winners' crowd roars (a road win at a partisan stadium: a groan), once
    if (this.mode !== "final") this.crowdEnded = false;
    else if (!this.crowdEnded && this.g?.done) { this.crowdEnded = true; const s = this.g.score || {}, w = s.h > s.a ? "h" : s.a > s.h ? "a" : null; if (w && !this.ceremony) crowd.play(this.g.playoff ? "playoffWin" : "gameWin", { team: w === "h" ? "home" : "away", playId: `final-${this.g.plays}` }); }
    const g = this.g, on = !(this.mode === "menu" || this.mode === "loading" || this.mode === "final" || this.mode === "ceremony");
    const close = g && Math.abs((g.score?.h ?? 0) - (g.score?.a ?? 0)) <= 8 && (g.qtr >= 4 || g.ot);
    const P = this.S, live = !!P && P.phase !== "presnap" && P.phase !== "done";
    crowd.set({ on, excitement: Math.min(1, 0.16 + (close ? 0.1 : 0) + (this.sb || g?.playoff ? 0.06 : 0) + this.hype * 0.75), clutch: close ? (g.ot || g.qtr >= 4 ? 0.7 : 0.3) : 0, homeBias: this.neutralSite() ? 0.5 : 0.88, possession: (this.offReal || g?.poss || "h") === "h" ? "home" : "away", live });
  }
  neutralSite() { return !!(this.sb || this.g?.sb || this.g?.neutral || this.live?.neutral); }
  // a crowd reaction for this play: side "off" or "def" (who made the play) or "h"/"a"; one per play
  cheer(event, side, P = this.S, extra) {
    const offH = (this.offReal || (P && !P.cpuOff ? this.live?.userSide || "h" : (this.live?.userSide || "h") === "h" ? "a" : "h")) === "h";
    const home = side === "h" || side === "a" ? side === "h" : (side === "off") === offH;
    if (!home && event === "firstDown" && !this.neutralSite()) return; // (a home crowd sits on its hands at a road first down; a big road play still gets a groan)
    crowd.play(event, { team: home ? "home" : "away", playId: `${this.g?.plays ?? 0}.${this.crowdSeq || 0}`, ...extra });
  }

  // held keys and the pointer, every frame: the runner's steering, the mouse aim, the kick meter
  controls(P, dt) {
    const up = this.keys.has("w") || this.keys.has("arrowup"), down = this.keys.has("s") || this.keys.has("arrowdown");
    if ((P.phase === "carry" && P.ents[P.ball.holder]?.side === "off") || ((P.kind === "punt" || P.kind === "ko") && P.userRet && P.ball.holder === "S0")) {
      const c = P.ents[P.ball.holder];
      if (up || down) { this.keySteer = (this.keySteer ?? c.y) + (down ? 1 : -1) * 22 * dt; this.keySteer = Math.max(-28.5, Math.min(28.5, this.keySteer)); /* (far enough to step out of bounds) */ P.steer = this.keySteer; }
      else if (this.input === "mouse" && this.mouse) { this.keySteer = null; P.steer = this.cam.toField(this.mouse.px, this.mouse.py).y; }
      else this.runStick(P, c);
    } else { this.keySteer = null; P.cDir = null; }
    if (!P.kind && !this.auto?.userC && P.phase === "live" && P.ball.holder === "QB" && P.call?.startsWith("pass") && this.input === "mouse" && this.mouse) {
      const f = this.cam.toField(this.mouse.px, this.mouse.py), qb = P.ents.QB;
      P.aim = { x: Math.max(qb.x - 1, f.x), y: Math.max(-26, Math.min(26, f.y)) };
    }
    if (!P.kind && !this.auto?.userC && this.touch && this.touch.moved > 12 && P.phase === "live" && P.ball.holder === "QB" && P.call?.startsWith("pass")) this.slingAim(P, this.touch, dt);
    if (P.kind && this.kick?.charging) this.kick.t += dt;
    if (P.kind && this.meter && this.meter.stop == null && P.phase === "presnap") this.meter.t += dt;
  }

  // the runner's thumbstick (a phone): the finger's offset from where it went down is where he goes, the
  // same dead zone and reach as the defender's stick. Back or ahead, either way across (a returner only
  // steers across: he's running it back regardless). Inside the dead zone he holds his line.
  runStick(P, c) {
    const t = this.touch, cam = this.cam; if (!t || t.def || t.cx == null || !c) { P.cDir = null; return; }
    const dx = t.cx - t.px, dy = t.cy - t.py, L = Math.hypot(dx, dy), m = Math.min(cam.W, cam.H), dead = Math.max(9, m * 0.02);
    if (L <= dead) { if (P.cDir) { P.cDir = null; P.steer = c.y; } return; }
    const a = cam.toField(t.px, t.py), b = cam.toField(t.px + dx, t.py + dy), fx = b.x - a.x, fy = b.y - a.y, n = Math.hypot(fx, fy) || 1, k = clamp((L - dead) / Math.max(30, m * 0.12), 0.35, 1);
    if (P.kind) { P.steer = clamp(c.y + (fy / n) * 8 * k, -28.5, 28.5); return; }
    P.cDir = { x: fx / n, y: fy / n, k }; P.steer = c.y;
  }
  // sound and effects on what just happened on the field (compared with last frame)
  // a small tag over the man who made the play (see drawTags): one per man, the newest wins
  tag(P, key, label, color = "#ffd166", dur = 2.2) {
    const e = key && P.ents[key]; if (!e) return; const now = performance.now();
    const w = String(e.p?.name || "").trim().split(/\s+/), suf = /^(JR|SR|II|III|IV|V)\.?$/i.test(w[w.length - 1] || "") && w.length > 2;
    const name = (suf ? w.slice(-2).join(" ") : w[w.length - 1] || "").toUpperCase();
    // (the play's over: the move he made on the way is old news next to who brought him down)
    const done = /^(TACKLE|SACK)$/.test(label);
    this.tags = (this.tags || []).filter((g) => g.S === P && g.key !== key && now < g.until && !(done && g.move));  this.tags.push({ S: P, key, label, name, color, at: now, until: now + dur * 1000, move: /^(JUKE|SPIN|STIFF ARM|BROKEN TACKLE)$/.test(label) });
  }
  react(P) {
    const was = this.heard || {}, now = { phase: P.phase, flight: !!P.ball.flight, holder: P.ball.holder, broke: P.broke || 0, imp: P.impact?.n || 0 }, fx = this.fx, cam = this.cam;
    if (was.play !== P) { this.heard = { ...now, play: P }; return; }
    const at = (e) => cam.toScreen(e.x, e.y);
    const ours = !P.cpuOff; // (your ball: the crowd is with you; theirs: it groans when they hurt you)
    if (was.phase === "presnap" && now.phase !== "presnap") this.crowdSeq = (this.crowdSeq || 0) + 1; // (a new play: its own crowd reaction)
    if (was.phase === "presnap" && now.phase !== "presnap" && !P.kind) { sfx.hut(); sfx.snap(); this.audOpen = null; } // (a look that rotates at the snap says nothing: reading it is the quarterback's job)
    if (!was.flight && now.flight) { (P.kind ? sfx.kick : sfx.throw)(); this.throwX = P.ball.x; }
    // a hit, as hard as they met: the freeze, the shake, a ring where they collide; a big one gets the crowd
    if (now.imp > was.imp && P.impact) {
      const im = P.impact, pw = Math.max(0.35, Math.min(1.6, (im.sp - 6) / 8)), [x, y] = at(im); // (closing speed: about 7 from behind, 15 square, 17 and up head on at full tilt)
      sfx.hit(pw); fx.hit(pw); fx.stop = Math.max(fx.stop, 0.04 + 0.07 * pw); fx.ring(x, y - cam.s * 1.2, "#fff", 10 + pw * 10);
      if (im.sp >= 16.6 && !im.sack) { fx.punch(1.05, 0.35); this.cheer("bigHit", "def", P); this.hype = Math.max(this.hype, 0.55); }
    }
    // the ball carrier: past the line to gain (the line lights up, a chime), dust off his heels in the open,
    // and full speed all the way into the end zone
    const c = !P.kind && P.phase === "carry" ? P.ents[P.ball.holder] : null;
    if (c && c.side === "off") {
      if (P.firstDown < 100 && P.fdHit == null && c.x >= P.firstDown) { P.fdHit = P.t; sfx.firstDown(); this.cheer("firstDown", "off", P); const [x, y] = at(c); fx.sparkle(x, y - cam.s * 2, "#ffd166"); if (ours) this.hype = Math.max(this.hype, 0.45); }
      const sp = Math.hypot(c.vx, c.vy), near = Object.values(P.ents).reduce((m, d) => (d.side !== c.side && !d.down ? Math.min(m, Math.hypot(d.x - c.x, d.y - c.y)) : m), 99);
      if (sp > 6 && near > 4 && this.time - (this.dustAt || 0) > 0.09) { this.dustAt = this.time; const [x, y] = at(c); fx.burst(x - Math.sign(c.vx || 1) * cam.s * 0.5, y, { n: 3, colors: ["#c9b79c", "#8f7f66", "#5d8a3c"], speed: 35, up: 18, size: 2, life: 0.35, grav: 120 }); }
      if (ours && near > 4) this.hype = Math.max(this.hype, Math.min(0.85, (c.x - P.los) / 35));
      // (no slow motion into the end zone: the run plays at full speed all the way in)
    }
    if (now.phase === "loose" && was.phase !== "loose") { const [x, y] = at({ x: P.ball.x, y: P.ball.y }); sfx.turnover(); fx.hit(1.1); fx.slow(0.45, 0.4); void x; void y; this.tag(P, was.holder, "FUMBLE", "#ff8a7a", 2.4); this.cheer("fumbleRecovery", "def", P, { intensity: 0.85 }); this.hype = Math.max(this.hype, 0.6); }
    if (now.phase === "carry" && was.phase !== "carry") {
      const h = P.ents[now.holder], [x, y] = at(h);
      if (h.side === "def") { sfx.turnover(); fx.flashScreen(ours ? "#ff5a4a" : "#7fe3ff", 0.25); fx.hit(0.8); fx.slow(0.4, 0.5); this.tag(P, now.holder, "INTERCEPTED BY", ours ? "#ff8a7a" : "#7fe3ff", 2.6); this.cheer("interception", "def", P); this.hype = ours ? 0 : 0.8; }
      else if (P.scrambled && now.holder === "QB") { /* (the quarterback taking off: no catch to call; his flash says SCRAMBLE) */ }
      else if (P.call?.startsWith("pass")) {
        sfx.catch(); void x; void y; /* (no burst on the catch: the new frames show it) */
        const air = h.x - (this.throwX ?? h.x), tight = Object.values(P.ents).some((d) => d.side === "def" && !d.down && Math.hypot(d.x - h.x, d.y - h.y) < 1.6);
        if (air >= 22 || (tight && air >= 8) || P.catchKind === "dive") { fx.slow(0.45, 0.45); fx.punch(1.05, 0.4); this.cheer("bigCatch", "off", P, { intensity: air >= 22 ? 1 : 0.85 }); if (ours) this.hype = Math.max(this.hype, 0.6); }
        this.tag(P, now.holder, P.catchKind === "dive" ? "DIVING CATCH" : tight && P.catchKind === "contested" ? "TOUGH CATCH" : "CATCH", "#9be29b");
      }
    }
    if (now.broke > was.broke) { const h = P.ents[now.holder]; if (h) { const [x, y] = at(h); fx.burst(x, y, { n: 10, colors: ["#6aa84f", "#c9b79c", "#3f7f2f"], speed: 90 }); this.tag(P, now.holder, P.log[P.log.length - 1]?.includes("juked") ? "JUKE" : P.log[P.log.length - 1]?.includes("spins") ? "SPIN" : P.log[P.log.length - 1]?.includes("trucks through") ? "TRUCK" : P.log[P.log.length - 1]?.includes("stiff-arms") ? "STIFF ARM" : "BROKEN TACKLE", "#7fe3ff", 1.4); } sfx.juke(); this.hype = Math.max(this.hype, 0.4); }
    if ((now.phase === "tackle" || now.phase === "fall") && was.phase !== now.phase) {
      const ev = P.result, h = P.ents[P.ball.holder] || P.ents.QB, [x, y] = at(h), gain = ev?.yards;
      if (ev?.td) { sfx.touchdown(); fx.punch(1.07, 1.2); fx.flashScreen("#fff", 0.3); this.cheer("touchdown", "off", P); if (ours) { this.hype = 1; } else { this.hype = 0; } }
      else if (ev?.type === "fg") { sfx.good(); this.cheer("fieldGoal", "off", P); fx.sparkle(x, y, "#ffd166"); this.hype = 0.7; }
      else if (ev?.type === "fumble") { sfx.turnover(); fx.hit(1); }
      else if (now.phase === "tackle") {
        const big = ev?.type === "sack" ? 1.3 : 0.8; if (!P.impact) { sfx.tackle(); fx.hit(big); } fx.burst(x, y, { n: ev?.type === "sack" ? 18 : 12 });
        const tk = P.tackler?.key && P.ents[P.tackler.key] === P.tackler ? P.tackler.key : null;
        if (ev?.type === "sack") { this.tag(P, tk, "SACK", ours ? "#ff8a7a" : "#7fe3ff", 2.6); this.cheer("sack", "def", P); if (!ours) this.hype = Math.max(this.hype, 0.7); }
        else if (tk && (gain != null || P.kind === "ko" || P.kind === "punt")) this.tag(P, tk, "TACKLE", "#cbd5e1", 2.6);
        if (ev?.firstDown && P.fdHit == null) { setTimeout(sfx.firstDown, 300); this.cheer("firstDown", "off", P); }
        if (gain >= 15 && !P.call?.startsWith("pass") && !P.kind && ev?.type !== "sack") this.cheer("bigRun", "off", P, { intensity: gain >= 30 ? 1.1 : 0.9 });
        if (ev?.firstDown && P.fdHit == null) { if (ours) this.hype = Math.max(this.hype, 0.35); }
        if (gain >= 20) this.hype = Math.max(this.hype, 0.7);
      }
      else if (ev?.type === "inc" || ev?.type === "fg_miss") { sfx.incomplete(); if (ev.type === "fg_miss") this.cheer("missedFieldGoal", "off", P); fx.burst(x, y, { n: 6, colors: ["#8a4a22", "#c9b79c"], speed: 60 });
        // why it fell: dropped, broken up, blanket coverage, overthrown, underthrown, out of reach, out of bounds
        // (bad news for your offense in red; for theirs, your defense's win, in blue)
        if (P.callout && !P.kind && P.ents[P.callout.key]) this.tag(P, P.callout.key, P.callout.text.replace(/!$/, ""), ours ? "#ff8a7a" : "#7fe3ff", 2.8); }
      setTimeout(sfx.whistle, 450);
    }
    this.heard = { ...now, play: P };
  }

  // ---- drawing ----
  draw() {
    if(this.cam&&this.renderCap!==renderLimit())this.fit();
    const cv = this.cv, cam = this.cam; if (!cv || !cam) return;
    const ctx = cv.getContext("2d"); ctx.setTransform(cv.width / cam.W, 0, 0, cv.height / cam.H, 0, 0); ctx.imageSmoothingEnabled = false;
    this.fx.k = uiPx(cam); // effects scale with the screen
    this.buttons = []; this.chips = {};
    if(this.mode==='ceremony'&&this.ceremony&&finale(ctx,cam,this.ceremony,this.time-this.ceremony.t0,pixLogo(this.ceremony.team.ab,38),!this.live||this.live.solo||this.live.playtest,this.g?.score,this))return;
    this.tryPlayerEntrance();
    if(this.playerEntrance?.age<=3.55){drawPlayerEntrance(ctx,cam,this.playerEntrance,(ctx,cut)=>globalThis.__hybridPaint?.entranceActor?.(ctx,cut));return;}
    if(this.entryHold()){ctx.fillStyle="#0b0e14";ctx.fillRect(0,0,cam.W,cam.H);if(this.mode==="opp"&&this.feed?.list?.length)this.drawDrive(ctx);else{const px=uiPx(cam);pixText(ctx,`${this.live.teams.a.ab} AT ${this.live.teams.h.ab}`,cam.W/2,cam.H/2-px*6,px*1.5,"#ffd166","center");pixText(ctx,"PREGAME",cam.W/2,cam.H/2+px*4,px,"rgba(255,255,255,.7)","center")}return;}
    if (this.intro && performance.now() < this.intro) { ctx.fillStyle = "#0b0e14"; ctx.fillRect(0, 0, cam.W, cam.H); return; }
    if (this.mode === "menu") { // (inside the safe box, like the scoreboard: nothing under the notch)
      const hc = this.hudCam(cam), L = cam.bleedL || 0; if (L) { ctx.fillStyle = "#0b0e14"; ctx.fillRect(0, 0, cam.W, cam.H); } ctx.save(); ctx.translate(L, 0); this.buttons = drawMenu(ctx, hc, { teams: TEAMS, user: this.userTi, opp: this.oppTi, time: this.time, focus: this.menuFocus, mobile: this.mobile, fs: this.fsState, qMin: this.qMin, wxPick: wxName(this.wxPick), night: this.nightPick, stadium: this.venueName(), legend: this.hof.length ? this.legendLabel() : null, widest: this.menuWidest(), diff: DIFF_NAME[this.diff], sb: this.sbMode ? sbTitle() : null }); ctx.restore(); if (L) for (const b of this.buttons) b.x += L; this.fx.draw(ctx, cam.W, cam.H, pixText); return; }
    if (this.mode === "loading") { ctx.fillStyle = "#0b0e14"; ctx.fillRect(0, 0, cam.W, cam.H); const px = uiPx(cam); pixText(ctx, this.loadNote ? this.loadNote + (this.loadPct ? ` ${Math.round(this.loadPct * 100)}%` : "") : "SETTING UP THE GAME...", cam.W / 2, cam.H / 2 - px * 3, px, "rgba(255,255,255,.75)", "center"); return; }
    const m = this.mode, P = this.S, st = this.sit, teams = this.teams;
    // the field, with the shake and the zoom punch
    const [ox, oy] = this.fx.offset(), z = this.fx.zoom;
    ctx.save(); ctx.translate(cam.W / 2 + ox, cam.H / 2 + oy); ctx.scale(z, z); ctx.translate(-cam.W / 2, -cam.H / 2);
    const full = !!(typeof document !== "undefined" && (document.fullscreenElement || document.webkitFullscreenElement)) || !!this.live?.fill || !!this.live?.solo; // (full screen, or a phone's full-screen field: the page's scoreboard is out of sight)
    const rp = m === "replay" ? this.replay : null, fr = rp?.frames[rp.i];
    if (fr) cam.camX = fr.camX;
    const PP = fr ? { ...fr.top, ents: fr.ents, ball: fr.ball, g: this.g } : P || (m === "pick" ? this.lookFor()?.S : null), cer = m === "ceremony" ? this.ceremony : null;
    // the camera pushes in on a ball carrier in the open field and at the goal line (a live game)
    { const c = PP && !PP.kind && PP.ball?.holder && PP.ents?.[PP.ball.holder], open = c && ["carry", "tackle", "fall"].includes(PP.phase) && (PP.ball.x > 88 || !Object.values(PP.ents).some((d) => d.side !== c.side && !d.down && Math.hypot(d.x - c.x, d.y - c.y) < 6));
      const want = this.live && open ? (this.mobile ? 1.07 : 1.14) : this.live && !this.mobile && c && PP.phase === "carry" ? 1.05 : 1; this.push = (this.push ?? 1) + (want - (this.push ?? 1)) * (want > (this.push ?? 1) ? 0.03 : 0.06);
      if (cer) { const k = 1 + 0.22 * Math.min(1, (this.time - cer.t0) / 3), [fx, fy] = cam.toScreen(50, -6); ctx.translate(fx, fy); ctx.scale(k, k); ctx.translate(-fx, -fy); }
      else if (this.push > 1.002 && c) { const [bx, by] = cam.toScreen(c.x, c.y); const fx = Math.max(cam.W * 0.2, Math.min(cam.W * 0.8, bx)), fy = Math.max(cam.H * 0.3, Math.min(cam.H * 0.75, by)); ctx.translate(fx, fy); ctx.scale(this.push, this.push); ctx.translate(-fx, -fy); } }
    drawRetro(ctx, cam, cer ? null : PP, fr ? rp.teams : cer ? teams : PP?.view || teams, this.g, { dpr: cv.width / cam.W, bench: this.benchTeams(), boardTeams: fr ? rp.teams : teams, noBoard: (!this.live || full) && !cer, sb: this.sb, board: fr ? rp.board : this.board, ring: true, time: fr ? fr.time : this.time, hype: this.hype, passKind: this.passKind, wx: this.g?.wxE, night: !!this.live?.night, venue: this.live?.venue || null });
    if (cer) drawCeremony(ctx, cam, cer.team, cer.away, this.time - cer.t0, { sb: cer.name });
    if (PP && !fr && this.tags?.length) drawTags(ctx, cam, PP, this.tags, performance.now());
    if (PP && !fr && PP.cBarView) drawCatchBar(ctx, cam, PP);
    if (this.career && this.callCard && !fr && this.time < this.callCard.until + 0.45) drawCallCard(ctx, cam, this.callCard, clamp((this.callCard.until + 0.45 - this.time) / 0.45, 0, 1));
    ctx.restore();
    if (m === "play" && P && P.aim && this.touch?.moved > 12 && P.phase === "live") this.drawSling(ctx, this.touch);
    if (m === "play" && P && this.auto?.userD && this.touch?.def && (P.phase !== "presnap" || this.touch.moved >= 12) && P.userDef) this.drawStick(ctx, this.touch);
    if (m === "play" && P && !this.auto && this.input === "touch" && this.touch && !this.touch.def && this.touch.moved >= 12 && this.runnerMine(P)) this.drawStick(ctx, this.touch);
    if (m === "play" && P && this.careerStick(P) && this.touch && !this.touch.def && (this.touch.moved >= 12 || P.phase !== "presnap")) this.drawStick(ctx, this.touch); // (career: your man, your thumb)
    if (this.sb && this.sbCardAt != null && m !== "ceremony") { const a = this.time - this.sbCardAt; if (a < 3.6) drawSbCard(ctx, cam, this.sb, teams, a); }
    if (cer && (!this.live || this.live.solo || this.onCeremonyDone) && this.time - cer.t0 > 9) drawHint(ctx, cam, this.mobile ? "TAP TO CONTINUE" : "CLICK OR ENTER TO CONTINUE", cam.H * 0.4); // (above the caption along the bottom, clear of it)
    if (cer) { const t = this.time - cer.t0, MVP_AT = 14;
      /* the trophy, the champions, then (once it's known) the Super Bowl MVP */
      if (cer.mvp && t >= MVP_AT) drawLowerThird(ctx, cam, `${String(cer.name || "SUPER BOWL").toUpperCase()} MVP`, String(cer.mvp).toUpperCase(), cer.team.clr, { age: t - MVP_AT, accent: "#ffd166", center: true });
      else drawLowerThird(ctx, cam, `${String(cer.name || "SUPER BOWL").toUpperCase()} CHAMPIONS`, t < 8.2 ? "HERE COMES THE LOMBARDI TROPHY" : `THE ${String(cer.team.name || "").toUpperCase()} ARE WORLD CHAMPIONS`, cer.team.clr, { age: t, accent: "#ffd166", center: true }); }
    drawWeather(ctx, cam, { wx: this.g?.wxE, time: this.time, wind: windNow(this.g) });
    this.fx.draw(ctx, cam.W, cam.H, pixText);
    // the scoreboard, buttons and words: inside the safe box (a phone on its side: clear of the notch)
    const hc = this.hudCam(cam), L = cam.bleedL || 0; ctx.save(); ctx.translate(L, 0); this.cam = hc;
    try { this.drawLayer(ctx, hc, { m, P, st, teams, full, fr, cer }); } finally { this.cam = cam; ctx.restore(); }
    if (L) { const seen = new Set(); for (const o of [...(this.buttons || []), ...Object.values(this.chips), ...Object.values(this.chips.kinds || {})]) if (o && typeof o.x === "number" && !seen.has(o)) { seen.add(o); o.x += L; if (o.hit && typeof o.hit.x === "number") o.hit.x += L; } } // (and a button's wider tap area with it)
    if(fr&&this.halfReel)strip(ctx,cam.W,cam.H,'HALFTIME   /   Q'+rp.q+'   /   '+this.halfIndex+' OF '+this.halfReel.length,rp.name);
    if (this.fade > 0) { ctx.globalAlpha = this.fade; ctx.fillStyle = "#0b0e14"; ctx.fillRect(0, 0, cam.W, cam.H); ctx.globalAlpha = 1; }
  }
  // The how-to lines under the play: each shows on your first few snaps that need it, then goes (kept on
  // this device). tip(k): show it this snap; the count goes up once per play it was on the screen.
  tip(k) {
    if (!this.tips) { try { this.tips = JSON.parse(localStorage.getItem("arcade_tips") || "{}") || {}; } catch { this.tips = {}; } }
    if ((this.tips[k] || 0) >= 4) return false;
    (this.tipsNow ||= new Set()).add(k); return true;
  }
  tipsDone() {
    if (!this.tipsNow?.size) return;
    for (const k of this.tipsNow) this.tips[k] = (this.tips[k] || 0) + 1;
    this.tipsNow.clear(); try { localStorage.setItem("arcade_tips", JSON.stringify(this.tips)); } catch { /* ignore */ }
  }
  // a word from the franchise during the game (a milestone reached, a record broken): it waits its turn and
  // shows as a small retro card under the score strip. "MILESTONE: ..." and "RECORD! ..." get their kind
  // as the card's title.
  notice(text) {
    const s = String(text || "").trim(); if (!s) return;
    const m = s.match(/^(MILESTONE|RECORD)\s*[:!]\s*(.*)$/i);
    (this.notices ||= []).push({ title: m ? m[1].toUpperCase() : null, text: (m ? m[2] : s).replace(/!+$/, "").toUpperCase(), color: m && /^RECORD/i.test(m[1]) ? "#ff8a7a" : "#ffd166", at: null });
    if (this.notices.length > 4) this.notices.splice(0, this.notices.length - 4);
  }
  // the camera the scoreboard and buttons are drawn with: the safe box inside a field that runs under the notch
  hudCam(cam) {
    if (!cam.bleedL && !cam.bleedR) return cam;
    if (this.hud?.cam === cam) return this.hud.hc;
    const L = cam.bleedL, hc = Object.create(cam);
    Object.assign(hc, { W: cam.W - L - cam.bleedR, toScreen: (x, y) => { const [a, b] = cam.toScreen(x, y); return [a - L, b]; }, toField: (x, y) => cam.toField(x + L, y), x0: -L, x1: cam.W - L });
    this.hud = { cam, hc }; return hc;
  }
  drawLayer(ctx, cam, { m, P, st, teams, full, fr, cer }) {
    if (fr) drawReplayTag(ctx, cam, this.time);
    let hudOut = null;
    if (!this.live || (full && !fr)) { // (the scorebug stays put too: your club on the left all game, whoever has the ball)
      // (a kickoff in the air or being run back: the board says KICKOFF, not where the engine has it ending up)
      const sb = P?.kind === "ko" && m === "play" && P.arrived == null && st ? { ...st, koNext: true, poss: P.ev?.ko?.side || "h" } : st;
      const F = this.flipped && sb, fl = (v) => (v === "h" ? "a" : v === "a" ? "h" : v), to = this.g?.to;
      drawHud(ctx, cam, F ? { ...sb, score: { h: sb.score.a, a: sb.score.h }, poss: fl(sb.poss), yard: sb.yard } : sb, F ? { user: teams.opp, opp: teams.user } : teams, { to: F && to ? { h: to.a, a: to.h } : to, out: (hudOut = {}) });
    }
    // the franchise game's menu (your defense's call, sim to the end, full screen): one small button in a
    // gap in the score strip, or over the stands in a corner when there's no strip; never on the field
    this.chips.menu = null; this.chips.menuHit = null;
    if (this.live && !this.live.solo && this.onMenu && m !== "ceremony") {
      const px2 = uiPx(cam), label = "MENU", w = pixWidth(label, px2) + px2 * 6;
      let x = null, y = px2 * 2, h = px2 * 9;
      if (hudOut?.bar) {
        y = hudOut.top; h = hudOut.h;
        const lg = [hudOut.l + px2 * 2, hudOut.c0 - px2 * 2], rg = [hudOut.c1 + px2 * 2, hudOut.r - px2 * 2];
        // (a phone: never in the strip along the very top edge, where iOS takes a tap to bring its own toolbar back:
        // just under the strip, in the corner over the stands)
        if (!this.mobile && rg[1] - rg[0] >= w) x = Math.round(rg[1] - w); else if (!this.mobile && lg[1] - lg[0] >= w) x = Math.round(lg[0]);
        else { y = hudOut.bar + px2; h = Math.max(px2 * 9, 28); x = cam.W - w - px2 * 2; } // (no room in the strip: just under it, in the corner, over the stands)
      } else { h = Math.max(px2 * 9, 28); x = cam.W - w - px2 * 3; y = px2 * 2; } // (no strip: the top corner, over the stands)
      ctx.fillStyle = this.menuOpen ? "rgba(26,34,52,.95)" : "rgba(8,10,16,.82)"; ctx.fillRect(x, y, w, h);
      ctx.fillStyle = "#ffd166"; ctx.fillRect(x, y + h - px2, w, px2);
      pixText(ctx, label, x + w / 2, Math.round(y + (h - px2 * 7) / 2), px2, "#fff", "center");
      this.chips.menu = { x, y, w, h };
      if (this.mobile) this.chips.menuHit = { x: x - px2 * 4, y: y - px2 * 2, w: w + px2 * 6, h: h + px2 * 8 }; // (a thumb's worth of target around it)
    }
    // a timeout during the play, late in a half: it's taken the moment the play ends (the clock stops at the whistle);
    // and once the play is over with the clock running down (the result on the screen): TIMEOUT, and it stops right there
    this.chips.toLive = null;
    { const g = this.g, side = this.mySide(), n = g?.to?.[side] ?? 0, lateHalf = g && (g.ot || ((g.qtr === 2 || g.qtr === 4) && g.clock <= 300));
      const running = !!(this.runoff && this.runoff.cur > this.runoff.to) && m !== "play" && m !== "pick" && m !== "dpick" && !this.two; // (the cards have their own TIMEOUT)
      if (n > 0 && !this.two && (running || (m === "play" && P && !P.kind && P.phase !== "presnap" && P.phase !== "done" && lateHalf))) {
        const px3 = uiPx(cam), label = running ? `TIMEOUT (${n})` : this.toQueued ? "TIMEOUT CALLED" : `TIMEOUT AT WHISTLE (${n})`, short = running ? `TO (${n})` : this.toQueued ? "TO CALLED" : `TIMEOUT (${n})`;
        // in the score strip's other gap (between your score and the clock) when it fits, off the field; else under the strip
        // (a phone: always under it, like MENU: iOS takes a tap along the very top edge to bring its toolbar back)
        const lg = hudOut?.bar && !this.mobile ? [hudOut.l + px3 * 2, hudOut.c0 - px3 * 2] : null, fit = (t) => pixWidth(t, px3) + px3 * 6;
        const lab = lg && lg[1] - lg[0] >= fit(label) ? label : lg && lg[1] - lg[0] >= fit(short) ? short : null;
        if (lab) {
          const w = fit(lab), x = Math.round(lg[0]), y = hudOut.top, h = hudOut.h;
          ctx.fillStyle = this.toQueued ? "rgba(90,70,10,.95)" : "rgba(8,10,16,.82)"; ctx.fillRect(x, y, w, h); ctx.fillStyle = "#ffd166"; ctx.fillRect(x, y + h - px3, w, px3);
          pixText(ctx, lab, x + w / 2, Math.round(y + (h - px3 * 7) / 2), px3, this.toQueued ? "#ffd166" : "#fff", "center");
          this.chips.toLive = { x, y, w, h, now: running };
        } else if (this.mobile && this.chips.menu) {
          // (a phone: a small button the size of MENU, beside it over the stands, off the field)
          const mc = this.chips.menu, lab2 = this.toQueued && !running ? "TO CALLED" : `TIMEOUT ${n}`, w = pixWidth(lab2, px3) + px3 * 6, h = mc.h, y = mc.y, x = Math.round(mc.x - w - px3 * 3);
          ctx.fillStyle = this.toQueued && !running ? "rgba(90,70,10,.95)" : "rgba(8,10,16,.82)"; ctx.fillRect(x, y, w, h); ctx.fillStyle = "#ffd166"; ctx.fillRect(x, y + h - px3, w, px3);
          pixText(ctx, lab2, x + w / 2, Math.round(y + (h - px3 * 7) / 2), px3, "#ffd166", "center");
          this.chips.toLive = { x, y, w, h, now: running, hit: { x: x - px3 * 3, y: y - px3 * 2, w: w + px3 * 4 - px3 * 2, h: h + px3 * 8 } }; // (a thumb's worth of target around it, clear of MENU's)
        } else {
          const y = (this.chips.menu ? this.chips.menu.y + this.chips.menu.h : hudOut?.bar || px3 * 2) + px3 * 2;
          const c = drawChip(ctx, cam, cam.W - px3 * 3, y, label, { align: "right", big: this.mobile, color: "#ffd166", active: !running && !!this.toQueued });
          this.chips.toLive = { ...c, now: running, hit: this.mobile ? { x: c.x - px3 * 4, y: c.y - px3, w: c.w + px3 * 6, h: c.h + px3 * 5 } : null }; // (a thumb's worth of target around it)
        }
      } } // (a live game: the app's scoreboard, and the stadium's at the 50; in full screen, this strip) // (a live game: the app's scoreboard, and the stadium's at the 50)
    if (this.g && m !== "final") drawWxChip(ctx, cam, this.g.wxE, windNow(this.g));
    if (m === "play" && P && this.auto?.userD && !(this.touch?.def && (P.phase !== "presnap" || this.touch.moved >= 12)) && this.playD && P.userDef && !P.kind && P.phase !== "done" && (this.mobile || this.input === "touch")) this.drawRestStick(ctx, P);
    if (m === "play" && P && !this.auto && (this.mobile || this.input === "touch") && this.runnerMine(P) && !(this.touch && !this.touch.def && this.touch.moved >= 12)) this.drawRestStick(ctx, P, "RUN");
    if (m === "play" && P && this.careerStick(P) && !(this.touch && !this.touch.def && (this.touch.moved >= 12 || P.phase !== "presnap"))) this.drawRestStick(ctx, P, P.ball.holder === this.auto.userC ? "RUN" : "MOVE"); // (career: the stick is always there for your man) // (you've got the ball: a thumb anywhere is the stick)
    const px = uiPx(cam), hintY = cam.H - px * 9, overHint = hintY - (cam.W < 560 ? px * 10 : 0); // (overHint: the buttons over the hint, clear of a two-line one)
    if (m === "play" && P && P.kind && !this.auto) this.drawKick(ctx, P, hintY);
    else if (m === "play" && P && this.auto?.userD) { // their snap, your defense
      const cy_ = overHint - px * 4 - (this.mobile ? Math.max(px * 19, 48) : px * 11);
      // (a phone: the chips only until the snap, so a thumb steering your man can't land on SIM DRIVE or PLAY D)
      const top = this.mobile && P.phase === "presnap" && this.playD;
      const row = this.mobile && P.phase !== "presnap" && this.playD ? {} : this.chipRow(ctx, top ? this.topChipsY() : cy_, [["simDrive", this.simAfter ? "SIMMING..." : this.mobile ? "SIM DRIVE" : "SIM DRIVE (N)", { color: "#7fe3ff", active: !!this.simAfter }],
        ...(this.career ? [] : [["playD", this.playD ? "PLAY D: ON" : "PLAY D: OFF", { color: this.playD ? "#9be29b" : "#cbd5e1", active: this.playD }]]),
        ...(P.phase === "presnap" && (this.g?.to?.[this.mySide()] ?? 0) > 0 ? [["timeout", this.mobile ? `TIMEOUT ${this.g.to[this.mySide()]}` : `TIMEOUT (${this.g.to[this.mySide()]})`, { color: "#ffd166" }]] : [])], this.mobile, top, top && !this.career && this.defOnLeft(P)); /* (career: you always play your man, and the chips stay right, clear of his stick) */
      this.chips.simDrive = row.simDrive; this.chips.playD = row.playD; if (row.timeout) this.chips.timeout = row.timeout;
      const d = P.userDef && P.ents[P.userDef], nm = d ? `${String(d.p?.name || "").split(" ").pop().toUpperCase()} ${d.p?.pos || ""}` : "";
      if (!this.playD) drawHint(ctx, cam, "THE COMPUTER IS PLAYING YOUR DEFENSE", hintY);
      // (the how-to goes once you've played a few snaps; who you are stays)
      else if (this.career && d) drawHint(ctx, cam, P.phase === "presnap" ? (this.cRing && !this.cRing.grade ? `YOU: ${nm} - ${this.mobile ? "TAP" : "SPACE"} AS THE GOLD RING CLOSES` : `YOU: ${nm}`) : P.cRing?.kind === "read" && !P.cRing.grade ? (this.mobile ? "TAP NOW: READ IT AND JUMP IT" : "SPACE NOW: READ IT AND JUMP IT") : !this.tip("dlive") || !["live", "carry"].includes(P.phase) ? "" : this.mobile ? "DRAG TO RUN - TAP: TACKLE, LEAP, SHED" : "MOUSE OR WASD TO MOVE - SPACE: TACKLE, LEAP, SHED", hintY);
      else drawHint(ctx, cam, P.phase === "presnap" ? (d ? (this.mobile ? (this.tip("dpre") ? `YOU: ${nm} - HOLD A DIRECTION TO GET A JUMP - TAP ANOTHER MAN TO SWITCH` : `YOU: ${nm}`) : this.tip("dpre") ? `${DEF_SCHEMES[P.scheme]?.name || ""} - YOU: ${nm} - CLICK ANOTHER (OR TAB) TO SWITCH` : `${DEF_SCHEMES[P.scheme]?.name || ""} - YOU: ${nm}`) : this.mobile ? "TAP A DEFENDER TO PLAY HIM" : "CLICK A DEFENDER (OR TAB) TO PLAY HIM") : !d || !this.tip("dlive") || !["live", "carry"].includes(P.phase) ? "" : this.mobile ? "DRAG ANYWHERE TO RUN - TAP OR 2ND FINGER: TACKLE, LEAP, SHED" : "HOLD THE MOUSE OR WASD TO MOVE HIM - SPACE: TACKLE, LEAP OR SHED A BLOCK", hintY);
    }
    else if (m === "play" && P && !this.auto) {
      const toGo = st.toGo >= 100 - st.yard ? "GOAL" : st.toGo;
      if (P.phase === "presnap" || !cam.fill) drawDownBox(ctx, cam, P.phase === "presnap" ? `${ordinal(st.down)} & ${toGo} - ${playName(P.concept || P.call)}${P.box != null ? ` - ${P.box} IN THE BOX, ${P.scheme === "allout" ? "0" : P.scheme === "cover2" || P.scheme === "man2" ? "2" : "1"} HIGH` : ""}` : `${ordinal(st.down)} & ${toGo}`, P.phase === "presnap" ? "#fff" : "#ffd166", { left: !!this.live && !full });
      const throwing = P.phase === "live" && P.ball.holder === "QB" && P.call?.startsWith("pass"), isPass = P.call.startsWith("pass");
      // the pass type button: always there on a pass play, until the ball is thrown
      if (isPass && !this.auto && !this.audOpen && (P.phase === "presnap" || throwing)) { // (not on the computer's snaps)
        const big = this.mobile, ch = big ? Math.max(px * 19, 48) : px * 11;
        // BULLET (low and fast) or LOB (high, hanging): your call, from the snap (no pass type picks for you)
        const items = [{ key: "bullet", label: "BULLET", color: KIND_COLOR.bullet }, { key: "lob", label: "LOB", color: KIND_COLOR.lob }];
        // (a narrow phone: up a row, clear of the FLIP button on the right)
        const up = uiPx(cam), sw = (pixWidth("BULLET", up) + (big ? up * 10 : up * 6)) * items.length, roomy = sw + px * 3 + (big ? 110 : 90) < cam.W;
        const compact = big && cam.W > cam.H, kh = compact ? Math.max(40, Math.round(chipSize(cam, "", true).h * 0.84)) : ch;
        this.chips.kinds = drawSwitch(ctx, cam, px * 3, overHint - px * 4 - kh - (roomy || P.phase !== "presnap" ? 0 : ch + px * 3), items, this.passKind, { big, compact });
      }
      // before the snap: flip the play
      // nobody open: the quarterback can tuck it and run (once he's set, a beat after the snap)
      // (a phone: on the left, over the pass types, where the left thumb is; the right one is over the field aiming)
      if (!this.auto && canScramble(P)) { const ch = this.mobile ? Math.max(px * 19, 48) : px * 11, kt = this.mobile ? Math.min(...Object.values(this.chips.kinds || {}).map((b) => b.y), overHint - px * 4) : null;
        this.chips.scramble = this.mobile ? drawChip(ctx, cam, px * 3, kt - px * 3 - chipSize(cam, "SCRAMBLE", true).h, "SCRAMBLE", { big: true, color: "#ffd166" }) : drawChip(ctx, cam, cam.W - px * 3, overHint - px * 4 - ch, "SCRAMBLE (X)", { align: "right", color: "#ffd166" }); }
      if (P.phase === "presnap" && !this.two && !this.audOpen) { const ch = this.mobile ? Math.max(px * 19, 48) : px * 11; this.chips.flip = drawChip(ctx, cam, cam.W - px * 3, overHint - px * 4 - ch, this.mobile ? "FLIP" : "FLIP (R)", { align: "right", big: this.mobile, color: P.flipped ? "#ffd166" : "#fff", active: !!P.flipped });
        // the audible at the line: change the play against the look you see (one of the half's audibles)
        const na = this.auto ? 0 : this.audibles(); if (na > 0) this.chips.audible = drawChip(ctx, cam, cam.W - px * 3, this.chips.flip.y - px * 3 - ch, this.mobile ? `AUDIBLE ${na}` : `AUDIBLE ${na} (A)`, { align: "right", big: this.mobile, color: "#ffd166" }); }
      const hint = P.phase === "presnap" ? (!this.tip(isPass ? "snapP" : "snap") ? null : this.mobile ? "TOUCH THE FIELD TO SNAP" : "CLICK OR SPACE TO SNAP")
        : throwing ? (!this.tip("throw") ? null : this.mobile ? "TAP A RECEIVER - OR DRAG TO AIM" : "AIM - CLICK TO THROW - Q SWITCHES BULLET/LOB")
        : P.phase === "carry" && P.scrambled && P.ball.holder === "QB" && this.tip("scrambleRun") ? (this.mobile ? "DRAG TO RUN - TAP: SLIDE OR DIVE" : "STEER WITH MOUSE OR W/S - E: SLIDE OR DIVE")
        : P.phase === "carry" && P.ents[P.ball.holder]?.side === "off" && !this.cpuCarry(P) && !(P.scrambled && P.ball.holder === "QB") && this.tip("juke") ? (this.mobile ? "DRAG TO RUN - TAP: JUKE - 2ND FINGER: DIVE" : "STEER WITH MOUSE OR W/S - SPACE JUKES - E DIVES") : null;
      if (hint && !this.auto && !this.audOpen) drawHint(ctx, cam, hint, hintY);
      // the audible's three calls (and the one you had), over the field, the defense still showing above them
      if (this.audOpen && P.phase === "presnap" && !P.kind && !this.auto) { const items = [...this.audOpen.map((k) => [k, CONCEPTS[k].name, "play"]), ["keep", `KEEP ${playName(P.concept || P.call)}`, "play", P.concept || P.call]];
        this.audMenu = drawPlayCards(ctx, cam, `AUDIBLE - ${this.mobile ? "PICK A NEW PLAY" : "PICK A NEW PLAY (1-4)"}`, items, teams.user.clr, { keys: !this.mobile, sub: [[((a) => (pixWidth(a, px) <= cam.W - px * 10 ? a : a.replace(/^THEY SHOW: /, "")))(lookText(P)), "#7fe3ff"]] }); }
      else this.audMenu = null;
    }
    if (m === "pick") {
      // three calls, drawn fresh each down: a quick pass, a longer one, a run (an audible deals three more)
      const key = `${this.g.plays}|${this.two ? 2 : 0}`; if (this.choicesFor !== key) { this.choicesFor = key; this.choices = conceptChoices(); }
      const aud = this.audibles(), items = [...this.choices.map((k) => [k, CONCEPTS[k].name, "play"]), ...(aud > 0 && !this.two ? [["audible", `AUDIBLE x${aud}`, "audible"]] : [])]; if (st.down === 4) items.push(st.yard >= 58 ? ["fg", `FIELD GOAL ${100 - st.yard + 17}`, "kick"] : ["punt", "PUNT", "kick"]);
      else if (!this.two && st.yard >= 55 && (st.ot || ((st.qtr === 2 || st.qtr === 4) && st.clock <= 120))) items.push(["fg", `FIELD GOAL ${100 - st.yard + 17}`, "kick"]); // (late in a half, or overtime: kick it on any down)
      const hover = this.input === "mouse" && this.mouse ? this.lastButtons?.find((b) => inside(this.mouse, b))?.key : null;
      this.buttons = drawPlayCards(ctx, cam, this.two ? "TWO-POINT TRY - PICK A PLAY" : `${ordinal(st.down)} & ${st.toGo >= 100 - st.yard ? "GOAL" : st.toGo} - ${spotOf(st.yard)} - PICK A PLAY`, items, teams.user.clr, { keys: !this.mobile, hover, sub: ((lines) => { if (!(this.mobile && cam.W > cam.H) || lines.length < 2) return lines; const one = `${lines[0]}   ${lines[1][0]}`; return pixWidth(one, uiPx(cam)) <= cam.W - uiPx(cam) * 10 ? [[one, "#cbd5e1"]] : lines; })(((fit) => [this.snapRB ? fit(`IN THE BACKFIELD: ${String(this.snapRB.name || "").toUpperCase()}  ${this.snapRB.pos || "RB"} ${this.snapRB.ovr ?? ""}`, `BACK: ${String(this.snapRB.name || "").toUpperCase()} ${this.snapRB.ovr ?? ""}`) : null, this.lookFor() && !this.live?.watch ? [fit(this.look.text, this.look.text.replace(/^THEY SHOW: /, "")), "#7fe3ff"] : null].filter(Boolean))((a, b) => (!(this.mobile && cam.W > cam.H) && pixWidth(a, uiPx(cam)) <= cam.W - uiPx(cam) * 10 ? a : b))) });
      // the clock: timeouts, spike, kneel, hurry-up (over the cards, on the right)
      // (a phone held sideways: small, up under the MENU chip, off the field and the cards)
      { const cs = this.clockItems(), b0 = this.buttons[0]; if (cs.length && b0) { const land = this.mobile && cam.W > cam.H, big = this.mobile && !land, ch = big ? Math.max(px * 19, 48) : px * 11, y = land ? this.topChipsY() : Math.round(Math.min(...this.buttons.map((b) => b.y)) - px * 10 - px * 16 - ch - (this.buttons.head || 0));
        const row = this.chipRow(ctx, y, cs.map(([k, label, color]) => [k, land ? label.replace("HURRY-UP: ", "HURRY ").replace(/TIMEOUT \((\d)\)/, "TIMEOUT $1") : label, { color, active: k === "hurry" && this.hurry }]), big, land);
        for (const [k] of cs) this.buttons.push({ key: k, ...row[k], clock: true }); } }
      this.lastButtons = this.buttons;
    }
    if (m === "dpick" && P) {
      // three calls, like the offense: two of the schemes, drawn fresh each down, and the coach's choice (his call for the down)
      const dk = `${this.g?.plays}|${st.down}|${st.toGo}`; if (this.dchoicesFor !== dk) { this.dchoicesFor = dk; this.dchoices = SCHEME_KEYS.slice().sort(() => Math.random() - 0.5).slice(0, 2); }
      const items = [...this.dchoices.map((k) => [k, DEF_SCHEMES[k].name, "def"]), ["auto", "COACH'S CHOICE", "def"]], hover = this.input === "mouse" && this.mouse ? this.lastButtons?.find((b) => inside(this.mouse, b))?.key : null;
      this.buttons = drawPlayCards(ctx, cam, `THEIR BALL - ${ordinal(st.down)} & ${st.toGo >= 100 - st.yard ? "GOAL" : st.toGo} - CALL YOUR DEFENSE`, items, teams.opp?.clr || teams.user.clr, { keys: !this.mobile, hover: hover || null, sub: ((u) => (this.mobile && u ? `YOU: ${String(u.p?.name || "").split(" ").pop().toUpperCase()} ${u.p?.pos || ""} - TAP ANOTHER MAN TO SWITCH` : null))(P.userDef && P.ents[P.userDef]) || (this.lastDef && this.lastDef !== "auto" ? `LAST CALL: ${DEF_SCHEMES[this.lastDef]?.name || ""}` : null) });
      // the chips over the cards: SIM DRIVE, PLAY D, TIMEOUT
      { const big = this.mobile, ch = big ? Math.max(px * 19, 48) : px * 11, y = big ? this.topChipsY() : Math.round(Math.min(...this.buttons.map((b) => b.y)) - px * 10 - px * 16 - ch - (this.buttons.head || 0));
        const row = this.chipRow(ctx, y, [["simDrive", this.mobile ? "SIM DRIVE" : "SIM DRIVE (N)", { color: "#7fe3ff" }], ...(this.career ? [] : [["playD", "PLAY D: ON", { color: "#9be29b", active: true }]]),
          ...((this.g?.to?.[this.mySide()] ?? 0) > 0 ? [["timeout", this.mobile ? `TIMEOUT ${this.g.to[this.mySide()]}` : `TIMEOUT (${this.g.to[this.mySide()]})`, { color: "#ffd166" }]] : [])], big, big, big && !this.career && this.defOnLeft(P));
        this.chips.simDrive = row.simDrive; this.chips.playD = row.playD; if (row.timeout) this.chips.timeout = row.timeout; }
      this.lastButtons = this.buttons;
    }
    if (m === "pat") {
      const hover = this.input === "mouse" && this.mouse ? this.lastButtons?.find((b) => inside(this.mouse, b))?.key : null;
      this.buttons = drawPlayCards(ctx, cam, "TOUCHDOWN! - THE TRY", [["xp", "KICK THE PAT", "kick"], ["two", "GO FOR TWO", "play", "slant_flat"]], teams.user.clr, { keys: !this.mobile, hover });
      this.lastButtons = this.buttons;
    }
    if (m === "opp") this.drawDrive(ctx);
    if (m === "final" && this.box) { drawBoxScore(ctx, cam, this.box, teams, { time: this.time, hint: this.endHint() }); return; }
    if (m === "half" && this.box) { drawBoxScore(ctx, cam, this.box, teams, { time: this.time, hint: this.mobile ? "TAP FOR THE SECOND HALF" : "CLICK OR ENTER FOR THE SECOND HALF" }); return; }
    if ((m === "result" || (m === "final" && !this.live?.solo)) && this.banner && this.live) { const b = stageOf(this.banner), big = /TOUCHDOWN|INTERCEPT|FUMBLE|FIELD GOAL|NO GOOD|SAFETY|SACK|TWO POINTS|IT'S GOOD|FLAG|TURNOVER/.test(b.title || ""); if (big || b.engine || !this.live.watch) drawLowerThird(ctx, cam, b.title, b.text, teams.user.clr, { age: (performance.now() - b.at) / 1000, accent: b.accent || "#ffd166", sub: b.sub, hint: b.wait && !this.live?.watch && m === "result" ? (this.mobile ? "TAP TO CONTINUE" : "CLICK OR SPACE TO CONTINUE") : null }); }
    else if ((m === "result" || m === "final") && this.banner) { const b = stageOf(this.banner); drawBanner(ctx, cam, b.title, b.text, b.sub, teams.user.clr, { age: (performance.now() - b.at) / 1000, accent: b.accent || "#ffd166", hint: b.hint || (this.live && (this.live.watch || this.auto) ? "" : this.mobile ? "TAP TO CONTINUE" : "CLICK OR SPACE TO CONTINUE") }); }
    // the pause button, and the menu
    if (!this.paused && (!this.live || this.live.solo)) this.chips.pause = drawChip(ctx, cam, cam.W - px * 2, Math.round(px * 20.5), this.mobile ? "II" : "II  ESC", { align: "right", big: this.mobile });
    // a milestone or a record, under the score strip (one at a time, each for a few seconds)
    if (this.notices?.length && m !== "ceremony") {
      const n = this.notices[0], now = performance.now(); if (n.at == null) n.at = now;
      const age = (now - n.at) / 1000; if (age >= NOTICE_LEN) this.notices.shift();
      else { // (under the score strip, and under any chips hung from it: never over a button)
        let top = this.topChipsY(); const px = uiPx(cam);
        for (const o of Object.values(this.chips)) if (o && typeof o.y === "number" && o.h && o.y < cam.H * 0.3 && o !== this.chips.menuHit) top = Math.max(top, o.y + o.h + px * 2);
        drawNotice(ctx, cam, n, top, age);
      }
    }
    this.chips.spin=m==='play'&&this.userCarry(P)?drawChip(ctx,cam,cam.W-px*3,cam.H-px*22,this.mobile?'SPIN':'SPIN  R',{align:'right',big:this.mobile}):null; /* (only when the ball is yours to run with: not while you watch, nor for a career player's teammate) */
    if (this.tut) this.drawTut(ctx);
    if (this.paused && (!this.live || this.live.solo)) this.buttons = drawPause(ctx, cam, [["resume", "RESUME"], ["mute", isMuted() ? "SOUND: OFF" : "SOUND: ON"], ...(this.locked ? [] : [["wx", `WEATHER: ${wxName(this.wxPick)}`]]), ["def", `DEFENSE: ${DEF_NAME[this.defCall]}`],  ["playd", this.playD ? "PLAY D: ON" : "PLAY D: OFF (COMPUTER)"], ["diff", `DIFFICULTY: ${DIFF_NAME[this.diff]}`], ["dir", this.mirror ? "DRIVE: RIGHT TO LEFT" : "DRIVE: LEFT TO RIGHT"], ...(this.fsState && this.fsState !== "ios" ? [["fs", this.fsState === "on" ? "EXIT FULL SCREEN" : "FULL SCREEN"]] : []), ...(this.franchise || this.live?.solo ? [["sim", "SIM TO THE END"]] : []), ...(this.franchise ? [] : [["quit", "QUIT GAME"]])], { mobile: this.mobile });
    if(this.playerEntrance)drawPlayerEntrance(ctx,cam,this.playerEntrance,(ctx,cut)=>globalThis.__hybridPaint?.entranceActor?.(ctx,cut));
  }
  // a row of buttons from the right edge leftward; on a screen too narrow for them all, the rest go in a
  // row above (never off the screen's left edge). specs: [key, label, opts] in order from the right
  // down: a row hung from the top of the screen wraps downward (one over the field wraps up)
  chipRow(ctx, y, specs, big, down = false, left = false) {
    const cam = this.cam, px = uiPx(cam), out = {}; let x = left ? px * 3 : cam.W - px * 3, rowY = y;
    for (const [k, label, o] of specs) {
      const { w, h } = chipSize(cam, label, big);
      if (left ? x + w > cam.W - px * 3 && x > px * 3 : x - w < px * 3 && x < cam.W - px * 3) { x = left ? px * 3 : cam.W - px * 3; rowY += (down ? 1 : -1) * (h + px * 2); }
      out[k] = drawChip(ctx, cam, x, rowY, label, { ...o, align: left ? "left" : "right", big }); x = left ? out[k].x + out[k].w + px * 2 : out[k].x - px * 2;
    }
    return out;
  }
  // which side of the screen your defense lines up on (their offense is on the other): true for the left
  defOnLeft(P) { const [a] = this.cam.toScreen((P.los ?? 50) + 8, 0), [b] = this.cam.toScreen((P.los ?? 50) - 8, 0); return a < b; }
  // a phone's chips while you set your defense: under the score strip (and the MENU), up where the stands
  // are, instead of over the line of scrimmage where the offense lines up
  topChipsY() { const mc = this.chips.menu, px = uiPx(this.cam); return Math.round(mc ? mc.y + mc.h + px * 3 : px * 24); }
  drawKick(ctx, P, hintY) {
    const cam = this.cam, px = uiPx(cam);
    // just after the kick, the meter stays up a moment where you stopped it
    if (P.userRet && P.phase === "live") { drawHint(ctx, cam, P.fair ? "FAIR CATCH" : P.ball.holder === "S0" ? (this.mobile ? "DRAG TO STEER THE RETURN" : "W / S OR THE MOUSE TO STEER") : (this.mobile ? "TAP FOR A FAIR CATCH - OR LET HIM FIELD IT" : "SPACE OR CLICK FOR A FAIR CATCH"), hintY); return; }
    if (P.phase !== "presnap") { if (this.meter?.stop != null && this.time - (this.meter.at || 0) < 0.9) drawKickMeter(ctx, cam, px, this.meter.zones, this.meter.stop, true, hintY, this); return; }
    drawDownBox(ctx, cam, P.pat ? "EXTRA POINT" : P.kind === "fg" ? `${P.dist} YARD FIELD GOAL` : "PUNT", "#fff", { left: !!this.live && !(document.fullscreenElement || document.webkitFullscreenElement || this.live.fill) });
    // the kick meter (yours): a pixel arc, red at the ends, orange, then green in the middle as wide as his accuracy
    this.puntChips = null;
    if (this.myPunt(P)) { // your punt: the aim, the spin and the power, then the meter
      P.punt ??= { ...this.puntSet };
      // (a row of chips just over the meter, centred; two rows on a narrow screen)
      const pu = P.punt, specs = [["paim", `AIM: ${pu.aim.toUpperCase()}`, { color: pu.aim === "middle" ? "#cbd5e1" : "#ffd166", active: pu.aim !== "middle" }], ["pspin", pu.spin ? "BACKSPIN ON" : "BACKSPIN OFF", { color: pu.spin ? "#7fe3ff" : "#cbd5e1", active: pu.spin }], ["ppow", pu.power === "place" ? "PLACE" : "BOOM", { color: pu.power === "place" ? "#9be29b" : "#ff8a5a", active: true }]];
      const gap = px * 2, sz = specs.map(([, l]) => chipSize(cam, l, false)), rows = [[]]; let wsum = 0;
      specs.forEach((s, n) => { const w = sz[n].w; if (rows.at(-1).length && wsum + gap + w > cam.W - px * 6) { rows.push([]); wsum = 0; } rows.at(-1).push(n); wsum += (rows.at(-1).length > 1 ? gap : 0) + w; });
      const ch = sz[0].h, row = {}; let y = Math.round(hintY - px * 74 - rows.length * (ch + gap));
      for (const r of rows) { const tot = r.reduce((s, n) => s + sz[n].w, 0) + gap * (r.length - 1); let x = Math.round((cam.W - tot) / 2); for (const n of r) { const [k, l, o] = specs[n]; row[k] = drawChip(ctx, cam, x, y, l, { ...o, align: "left" }); x += sz[n].w + gap; } y += ch + gap; }
      this.puntChips = row;
      // where a clean one comes down: a small pixel cross on the field
      { const r = puntResult(P, 0, this.puntSide(P), () => 0.5), [sx, sy] = cam.toScreen(Math.min(104, P.los + r.plan.gross), r.plan.oob ? Math.sign(r.y) * (HALF - 0.5) : r.y), u = Math.max(2, Math.round(px)); ctx.fillStyle = "#000a"; ctx.fillRect(Math.round(sx - u * 3), Math.round(sy - u * 0.5) + u, u * 7, u); ctx.fillStyle = "#ffd166"; ctx.fillRect(Math.round(sx - u * 3), Math.round(sy - u * 0.5), u * 7, u); ctx.fillRect(Math.round(sx - u * 0.5), Math.round(sy - u * 3), u, u * 7); }
    }
    if (this.meter) drawKickMeter(ctx, cam, px, this.meter.zones || meterZones(P), this.meter.stop ?? this.meterPos(P), this.meter.stop != null, hintY, this);
    if (this.meter && outOfRange(P)) pixText(ctx, "OUT OF HIS RANGE", cam.W / 2, Math.round(hintY - px * 76), px, "#ff8a5a", "center");
    // who's kicking: his name, overall, leg and accuracy (what decides how far and how true)
    { const kp = P.kicker, cp = Math.max(1, Math.round(px * 0.8)); if (kp) { const lines = [`${String(kp.name || "").toUpperCase()}  ${kp.ovr ?? ""} OVR`, `LEG ${Math.round(K.kickLeg(kp))}  ACC ${Math.round(K.kickAccuracy(kp))}${P.kind === "fg" ? `  RANGE ${Math.round(50 + (K.kickLeg(kp) - 70) * 0.6)} YD` : ""}`]; const w = Math.max(...lines.map((l) => pixWidth(l, cp))) + cp * 8, h = cp * 22, x = Math.round(cam.W - w - px * 3), y = Math.round(px * 24); ctx.fillStyle = "rgba(8,10,16,.82)"; ctx.fillRect(x, y, w, h); ctx.fillStyle = this.teams.user.clr; ctx.fillRect(x, y, cp, h); pixText(ctx, lines[0], x + cp * 4, y + cp * 3, cp, "#fff"); pixText(ctx, lines[1], x + cp * 4, y + cp * 12, cp, "#ffd166"); } }
    if (this.meter) drawHint(ctx, cam, this.mobile ? "TAP WHEN THE NEEDLE IS IN THE GREEN" : "CLICK OR SPACE WHEN THE NEEDLE IS IN THE GREEN", hintY);
  }
  // the needle: from the left end to the right and back; a long field goal sweeps faster
  // (his accuracy sets the pace: an elite kicker's needle is slow and easy to stop, a shaky one's races)
  // your punt: is it yours to set up, which sideline the aim means (the punter's own left and right, as the
  // screen shows him facing), and a tap on one of its chips
  myPunt(P) { return P?.kind === "punt" && P.phase === "presnap" && !!this.meter && this.meter.stop == null && !this.autoKick && !P.cpu; }
  puntSide(P) { const a = P.punt?.aim, f = (this.cam.fx || 1) > 0 ? 1 : -1; return a === "left" ? -f : a === "right" ? f : 0; }
  puntTap(p) {
    const P = this.S, c = this.puntChips; if (!c || !this.myPunt(P)) return false;
    const k = ["paim", "pspin", "ppow"].find((k) => c[k] && inside(p, c[k])); if (!k) return false;
    const pu = (P.punt ??= { ...this.puntSet });
    if (k === "paim") pu.aim = PUNT_AIMS[(PUNT_AIMS.indexOf(pu.aim) + 1) % PUNT_AIMS.length]; else if (k === "pspin") pu.spin = !pu.spin; else pu.power = pu.power === "place" ? "boom" : "place";
    this.puntSet = { ...pu }; this.meter.t = 0; sfx.select?.();
    /* (say what changed, just over the chips, so the setting reads at a glance) */ this.fx.float(k === "paim" ? (pu.aim === "middle" ? "AIM: MIDDLE" : `${pu.aim.toUpperCase()} CORNER`) : k === "pspin" ? (pu.spin ? "BACKSPIN ON" : "BACKSPIN OFF") : pu.power === "place" ? "PLACE IT" : "BOOM IT", this.cam.W / 2, c[k].y - c[k].h * 0.6, k === "pspin" ? (pu.spin ? "#7fe3ff" : "#cbd5e1") : k === "paim" ? "#ffd166" : pu.power === "place" ? "#9be29b" : "#ff8a5a", 1);
    return true;
  }
  meterPos(P) { if (P.kind === "punt" && P.punt) { const T = puntSweep(P), u = ((this.meter?.t || 0) / (T / 2)) % 2; return u < 1 ? -1 + 2 * u : 3 - 2 * u; } const acc = K.kickAccuracy(P.kicker), skill = Math.max(0.55, Math.min(1.2, 0.55 + (acc - 55) * 0.017)), T = (P.kind === "fg" ? 1.3 - Math.min(0.45, (P.dist || 30) / 120) : 1.3) * skill, u = ((this.meter?.t || 0) / (T / 2)) % 2; return u < 1 ? -1 + 2 * u : 3 - 2 * u; }
  fireKick(P) {
    const M = this.meter; if (!M || this.autoKick || P.phase !== "presnap" || M.stop != null) return;
    M.stop = this.meterPos(P); M.zones = meterZones(P); M.at = this.time; sfx.select?.();
    try { if (P.kind === "punt" && P.punt) { puntFromMeter(P, M.stop, this.puntSide(P)); const q = P.puntQ; if (q) this.fx.float(q === "perfect" ? (P.punt.spin ? "BACKSPIN!" : P.punt.aim !== "middle" ? "COFFIN CORNER!" : "BOOMED!") : q === "ok" ? "OFF THE SIDE OF HIS FOOT" : "SHANKED IT", this.cam.W / 2, this.cam.H * 0.3, q === "perfect" ? "#9be29b" : q === "ok" ? "#ffd166" : "#ff8a5a", 1); } else kickMeter(P, M.stop); } catch (e) { console.error(e); }
  }
  kickPower() { if (!this.kick?.charging) return 0; const u = (this.kick.t / KICK_CYCLE) % 2; return u < 1 ? u : 2 - u; }
  // the other team's drive: a panel in their colours, the plays as they come in
  drawDrive(ctx) {
    const cam = this.cam, f = this.feed, t = f.team || this.teams.opp, px = uiPx(cam), rh = px * 9, maxc = Math.max(10, Math.floor((cam.W - px * 6) / (6 * px)));
    // the lines so far, wrapped to the width (never cut off), the newest at the bottom; a read-out of
    // several drives (play the moments) gets a taller panel
    const wrapT = (text, n) => { const out = []; let line = ""; for (const w of String(text).split(" ")) { if ((line + " " + w).trim().length > n && line.trim()) { out.push(line.trim()); line = w; } else line += " " + w; } if (line.trim()) out.push(line.trim()); return out; };
    const segs = f.list.slice(0, f.shown).flatMap((e, k) => wrapT(e.text, maxc).map((w) => ({ e, w, k })));
    const rows = f.title ? Math.max(5, Math.min(9, Math.floor((cam.H * 0.62 - px * 16) / rh))) : 5, h = rows * rh + px * 16, y = cam.H - h;
    ctx.fillStyle = "rgba(8,10,16,.92)"; ctx.fillRect(0, y, cam.W, h); ctx.fillStyle = t.clr; ctx.fillRect(0, y, cam.W, px * 11); ctx.fillStyle = t.ac; ctx.fillRect(0, y + px * 11, cam.W, px);
    const title = f.title || `${t.city} ${t.name} - ON OFFENSE`, hint = this.mobile ? "TAP TO SKIP" : "SPACE TO SKIP";
    pixText(ctx, title, px * 3, y + px * 2.5, px, "#fff");
    if (pixWidth(title, px) + pixWidth(hint, px) + px * 12 <= cam.W) pixText(ctx, hint, cam.W - px * 3, y + px * 2.5, px, "rgba(255,255,255,.75)", "right");
    segs.slice(-rows).forEach(({ e, w, k }, i) => { const last = k === f.shown - 1; pixText(ctx, w, px * 3, y + px * 15 + i * rh, px, e.td ? "#ffd166" : e.turnover ? "#7fe3ff" : e.note ? "#9aa7b2" : last ? "#fff" : "rgba(255,255,255,.6)"); });
  }

  // ---- input ----
  // a pointer on the canvas, in the game's own units: the canvas can be shown bigger or smaller than it's
  // laid out (a page zoom), so the spot is scaled by the size it's really shown at, and a click lands
  // where it looks like it does at any window size or display setting
  pt(e) {
    const r = this.cv.getBoundingClientRect(), cam = this.cam;
    const sx = cam && r.width > 0 ? cam.W / r.width : 1, sy = cam && r.height > 0 ? cam.H / r.height : 1;
    return { px: (e.clientX - r.left) * sx, py: (e.clientY - r.top) * sy };
  }
  // the card under a tap, or on a phone the nearest one within a finger's width of it (a tap on a card's edge,
  // or a phone that puts the touch a little off where it looks still picks the card it was meant for)
  cardAt(p, list) {
    const cards = list || [], hit = cards.find((b) => inside(p, b)); if (hit || !this.mobile) return hit;
    const reach = Math.max(18, (this.cam?.s || 10) * 1.5), gap = (b) => Math.hypot(Math.max(b.x - p.px, 0, p.px - b.x - b.w), Math.max(b.y - p.py, 0, p.py - b.y - b.h));
    return cards.filter((b) => b.key && gap(b) <= reach).sort((x, y) => gap(x) - gap(y))[0];
  }
  // a tap or click on a menu, a card, the banner or a button: true when it was used
  tapUI(p) {
    if(this.playerEntrance){this.playerEntrance=null;return true;}
    if (this.tut) { this.tutDone(); return true; }
    if (this.paused) { const b = this.buttons.find((b) => inside(p, b)); if (b) this.pauseAction(b.key); return true; }
    if (inside(p, this.chips.pause)) { this.paused = true; return true; }
    if (this.puntTap(p)) return true; // (your punt: aim, spin, power)
    const onTo = this.chips.toLive && (inside(p, this.chips.toLive) || (this.chips.toLive.hit && inside(p, this.chips.toLive.hit)));
    if (onTo && this.chips.toLive.now) { this.timeout(); return true; } // (the clock running down after the play: stopped where it is)
    if (onTo) { this.toQueued = !this.toQueued; sfx.select?.(); if (this.toQueued) this.fx.float("TIMEOUT AT THE WHISTLE", this.cam.W / 2, this.cam.H * 0.3, "#ffd166", 1); return true; }
    if (this.chips.menu && (inside(p, this.chips.menu) || (this.mobile && this.chips.menuHit && inside(p, this.chips.menuHit)))) { const c = this.chips.menu; this.onMenu?.({ x: c.x, y: c.y, w: c.w, h: c.h }); return true; }
    for (const [k, b] of Object.entries(this.chips.kinds || {})) if (inside(p, b)) { this.setKind(k); return true; }
    if (inside(p, this.chips.scramble) && canScramble(this.S)) { if (scramble(this.S)) sfx.select?.(); const t = this.touch; if (t) { t.px = t.cx ?? t.px; t.py = t.cy ?? t.py; t.moved = 0; t.at = performance.now(); t.snapped = true; } return true; } // (a thumb already down, aiming: it's the stick now)
    if (this.audOpen && this.mode === "play" && this.S?.phase === "presnap" && !this.auto) { // the audible's cards
      // the card under the finger, or the nearest one within a finger's width of it (a tap on a card's edge, or
      // a phone that puts the touch a little off where it looks); a tap anywhere else keeps your play and closes
      // the cards (no audible spent: the chip opens them again). It used to do nothing, and on a phone where
      // taps missed the cards the game was stuck there, nothing to pick and no way to snap.
      const b = this.cardAt(p, this.audMenu);
      if (b && b.key !== "keep") this.audible(b.key); else { this.audOpen = null; if (b) sfx.select?.(); }
      return true;
    }
    if (inside(p, this.chips.spin) && this.userCarry(this.S)) { spin(this.S); return true; } // (V30: the spin move, its own chip while he carries)
    if (inside(p, this.chips.audible) && this.S?.phase === "presnap") { this.openAudible(); return true; }
    if (inside(p, this.chips.flip) && this.S?.phase === "presnap") { if (flipPlay(this.S)) sfx.select?.(); return true; }
    if (inside(p, this.chips.timeout)) { this.timeout(); return true; }
    if (inside(p, this.chips.simDrive)) { this.simDrive(); return true; }
    if (inside(p, this.chips.playD)) { this.togglePlayD(); return true; }
    const m = this.mode;
    if (m === "menu") { const b = this.buttons.find((b) => inside(p, b)); if (b) this.menuAction(b.key); return true; }
    if (m === "ceremony" && (!this.live || this.live.solo||this.live.playtest)) { if (this.time - this.ceremony.t0 > 2) this.leaveCeremony(); return true; }
    if (m === "ceremony") { if (this.time - this.ceremony.t0 > 2) this.onCeremonyDone?.(); return true; } // (a live game: the app takes it from here, out of full screen to the final)
    if (m === "pick") { const b = this.cardAt(p, this.buttons); if (b) this.call(b.key); return true; }
    if (m === "dpick") { const b = this.cardAt(p, this.buttons); if (b) this.callDef(b.key); else if (this.S && this.playD) { const k = this.manAt(this.S, p, "def"); if (k) this.setDefPick(this.S, k); } return true; } // (off the cards: a tap on one of your men picks him while you call it)
    if (m === "pat") { const b = this.cardAt(p, this.buttons); if (b) this.patChoice(b.key); return true; }
    if (m === "result") { const b = this.banner; if (b?.stages && performance.now() - b.at < b.stages[0].dur * 1000) { b.at = performance.now() - b.stages[0].dur * 1000; return true; } this.pendingReplay = null; this.advance(); return true; }
    if (m === "replay") { this.endReplay(); return true; }
    if (m === "half") { this.endHalf(); return true; }
    if (m === "final") { this.leaveFinal(); return true; }
    if (m === "opp") { this.feed.shown = this.feed.list.length; this.feed.at = 0; return true; }
    return false;
  }
  setKind(k) { if (this.passKind !== k) sfx.select?.(); this.passKind = k; try { localStorage.setItem("arcade_pass2", k); } catch { /* ignore */ } }
  cycleKind() { this.setKind(this.passKind === "bullet" ? "lob" : "bullet"); }
  menuAction(k) {
    if (k === "fs") { this.fullscreen(this.fsState !== "on"); return; }
    if (k === "wx") { this.cycleWx(); return; }
    if (k === "sb") { this.sbMode = !this.sbMode; try { localStorage.setItem("arcade_sb", this.sbMode ? "1" : "0"); } catch { /* ignore */ } sfx.select?.(); return; }
    if (k === "diff") { this.cycleDiff(); return; }
    if (k === "night") { this.nightPick = !this.nightPick; try { localStorage.setItem("arcade_night", this.nightPick ? "1" : "0"); } catch { /* ignore */ } sfx.select?.(); return; }
    if (k === "ven-1" || k === "ven1") { this.stepVenue(k === "ven1" ? 1 : -1); return; }
    if (k === "hof-1" || k === "hof1") { const n = this.hof.length + 1; this.legendI = ((this.legendI + 1 + (k === "hof1" ? 1 : -1) + n) % n) - 1; sfx.select?.(); return; }
    if (k === "len") { this.qMin = QMINS[(QMINS.indexOf(this.qMin) + 1) % QMINS.length]; try { localStorage.setItem("arcade_qmin", this.qMin); } catch { /* ignore */ } sfx.select?.(); return; }
    if (k === "go") { if (this.fsState === "off") this.fullscreen(true); this.start(); return; }
    if (k === "gm") { this.onQuit ? this.onQuit() : (location.href = import.meta.env?.BASE_URL ?? "/"); return; }
    const which = k.startsWith("user") ? "userTi" : "oppTi", d = k.endsWith("-1") ? -1 : 1;
    this.menuFocus = which === "userTi" ? "user" : "opp";
    let v = (this[which] + d + TEAMS.length) % TEAMS.length; if (v === (which === "userTi" ? this.oppTi : this.userTi)) v = (v + d + TEAMS.length) % TEAMS.length;
    this[which] = v; preload(TEAMS[v]); sfx.select?.();
    if (which === "userTi") this.venueTi = null; /* (a new home club: its own stadium again) */
  }
  venueTeam() { return TEAMS[this.venueTi ?? this.userTi] || TEAMS[this.userTi]; }
  venueName(t = this.venueTeam()) { return STADIUMS[t?.ab]?.name || `${t?.city || ""} STADIUM`.trim().toUpperCase(); }
  // the next stadium either way (clubs that share one, like the Giants and the Jets, are one stop)
  stepVenue(d) {
    const now = this.venueName(); let i = this.venueTi ?? this.userTi;
    for (let n = 0; n < TEAMS.length; n++) { i = (i + d + TEAMS.length) % TEAMS.length; if (this.venueName(TEAMS[i]) !== now) break; }
    if (this.venueName(TEAMS[i]) === this.venueName(TEAMS[this.userTi])) i = this.userTi;
    this.venueTi = i === this.userTi ? null : i; sfx.select?.();
  }
  // each setting's longest possible value, so its chip keeps one size as you step through them (nothing jumps)
  menuWidest() {
    const long = (a) => a.reduce((m, s) => (s.length > m.length ? s : m), "");
    const key = this.hof.map((e) => e.id).join("|");
    if (this._wide?.key !== key) this._wide = { key, wx: long(WXPICKS.map(wxName)), stadium: long(TEAMS.map((t) => this.venueName(t))), legend: long(["YOUR TEAM", ...this.hof.map((e) => `${String(e.career?.name || "").toUpperCase()} (${e.career?.key})`)]), diff: long(Object.values(DIFF_NAME)), q: `${Math.max(...QMINS)}` };
    return this._wide;
  }
  legendLabel() { const c = this.hof[this.legendI]?.career; return c ? `${String(c.name || "").toUpperCase()} (${c.key})` : "YOUR TEAM"; }
  cycleDiff() { if (this.career) return this.diff; this.diff = DIFF_KEYS[(DIFF_KEYS.indexOf(this.diff) + 1) % DIFF_KEYS.length]; try { localStorage.setItem("arcade_diff", this.diff); } catch { /* ignore */ } sfx.select?.(); return this.diff; }
  pauseAction(k) { if (k === "diff") { this.cycleDiff(); return; } if (k === "playd") { this.togglePlayD(); return; } if (k === "def") { this.cycleDef(); return; } if (k === "dir") { this.mirror = !this.mirror; try { localStorage.setItem("arcade_dir", this.mirror ? "rtl" : "ltr"); } catch { /* ignore */ } this.fit(); return; } if (k === "sim") { this.paused = false; this.simRest(); return; } if (k === "wx") { this.cycleWx(true); return; } if (k === "fs") { this.fullscreen(this.fsState !== "on"); return; } if (k === "resume") this.paused = false; else if (k === "mute") toggleMute(); else if (k === "quit") { this.paused = false; this.mode = "menu"; this.S = null; this.replay = null; this.pendingReplay = null; if (this.live?.solo) { this.live = null; this.flipped = false; } } }

  onDown(e) {
    unlock();
    this.input = e.pointerType === "mouse" ? "mouse" : "touch";
    const p = this.pt(e); this.mouse = p;
    if (this.tapUI(p)) return;
    const P = this.S; if (this.mode !== "play" || !P) return;
    if (this.career && this.auto && !P.kind && this.ringTap()) { if (this.auto.userD || P.phase === "presnap") return; } // (career: a timing moment open takes the tap)
    if (this.auto?.userD && !P.kind) { try { this.cv.setPointerCapture?.(e.pointerId); } catch { /* gone */ } return this.defDown(P, e, p); } // (their snap: you play a defender)
    if (this.auto?.userC && !P.kind && P.phase !== "presnap") { // (career: your finger is on your man; it steers him once the ball is his)
      try { this.cv.setPointerCapture?.(e.pointerId); } catch { /* gone */ }
      if (this.input === "mouse") { if (P.phase === "carry" && P.ball.holder === this.auto.userC) { if (e.button === 2 || e.shiftKey) dive(P); else juke(P); } else { this.careerTap(P, "catch"); this.mouseHeld = true; this.careerClick = performance.now(); } return; }
      if (this.touch && this.touch.id !== e.pointerId) { if (P.phase === "carry" && P.ball.holder === this.auto.userC) qbDown(P); else this.careerTap(P); return; } // (a second finger: dive with it; before that, call for it or catch it without letting go of your route)
      this.touch = { id: e.pointerId, ...p, moved: 0, at: performance.now() }; if (P.phase === "carry" && P.ball.holder === this.auto.userC) this.grabRunner(P); else this.careerTap(P, "catch"); return;
    }
    if (this.auto || this.autoKick) return; // (the computer's snap, or yours on autopilot: a tap never throws or kicks for it)
    try { this.cv.setPointerCapture?.(e.pointerId); } catch { /* a pointer the browser no longer tracks */ }
    if (this.input === "mouse") return this.mouseDown(P, e, p);
    // touch: one finger plays; a second finger only taps buttons
    if (this.touch && this.touch.id !== e.pointerId) { if (!P.kind && P.phase === "carry" && P.ents[P.ball.holder]?.side === "off" && !this.cpuCarry(P)) qbDown(P); return; } // (a second finger as you run: dive for it; a quarterback on the run: slide or dive)
    if ((P.kind === "punt" || P.kind === "ko") && P.userRet) { if (this.fairCatch(P)) return; this.touch = { id: e.pointerId, ...p, moved: 0, at: performance.now() }; if (P.ball.holder === "S0") this.grabRunner(P); return; } // your return
    if (P.kind) { this.fireKick(P); return; } // a kick: tap to stop the meter
    const snapped = P.phase === "presnap"; if (snapped) snap(P);
    this.touch = { id: e.pointerId, ...p, moved: 0, snapped, at: performance.now() }; // (the touch that snapped it isn't also a throw)
    if (P.phase === "carry" && !this.cpuCarry(P)) this.grabRunner(P);
  }
  // your punt return: a tap (Space, a click) while the ball's in the air calls the fair catch
  fairCatch(P) { if (!P.userRet || P.phase!=="live" || P.g?.done || P.fair || P.landed || P.ball.holder === "S0" || !P.ball.flight || P.t < P.ball.flight.t0) return false; P.fair = true; P.fairAt=P.t; sfx.select?.(); return true; }
  // the runner's line when a finger goes down: drags move him from there
  grabRunner(P) { const c = P.ents[P.ball.holder], t = this.touch; if (!c || !t) return; t.ry = P.steer ?? c.y; t.ay = t.cy ?? t.py; }
  mouseDown(P, e, p) {
    const lob = e.button === 2 || e.shiftKey;
    if (P.userRet && (P.kind === "punt" || P.kind === "ko")) { this.fairCatch(P); return; }
    if (P.kind) { this.fireKick(P); return; }
    if (P.phase === "presnap") { snap(P); return; }
    if (P.phase === "live" && P.ball.holder === "QB" && P.call?.startsWith("pass")) { const f = this.cam.toField(p.px, p.py), qb = P.ents.QB; throwTo(P, { x: Math.max(qb.x - 1, f.x), y: f.y }, null, lob ? "lob" : this.passKind); P.aim = null; return; }
    if (P.phase === "carry" && !this.cpuCarry(P)) { if (lob) dive(P); else juke(P); } // right-click dives
  }
  onMove(e) {
    const p = this.pt(e);
    if (this.kickDrag && this.kickDrag.id === e.pointerId) { this.kickDrag.cx = p.px; this.kickDrag.cy = p.py; }
    if (e.pointerType === "mouse") { this.mouse = p; if (this.input !== "mouse" && !this.touch) this.input = "mouse"; return; }
    const t = this.touch, P = this.S, cam = this.cam; if (!t || !P || t.id !== e.pointerId) return;
    t.moved = Math.max(t.moved, Math.hypot(p.px - t.px, p.py - t.py)); t.cx = p.px; t.cy = p.py;
    if (t.def) return; // (your defender: the finger's offset from where it went down steers him, every frame)
    if (P.kind && !((P.kind === "punt" || P.kind === "ko") && P.userRet && P.ball.holder === "S0")) return;
    if (P.phase === "live" && P.ball.holder === "QB" && P.call?.startsWith("pass")) {
      // pulling back from where you touched aims the throw the other way (the aim itself is worked
      // out every frame in slingAim, smoothed)
      t.pull = { x: t.px - p.px, y: t.py - p.py };
    } else if (e.pointerType !== "touch" && ((P.phase === "carry" && !this.cpuCarry(P)) || ((P.kind === "punt" || P.kind === "ko") && P.userRet && P.ball.holder === "S0"))) {
      // (a pen) drag up or down anywhere to move him up or down the field from his line, as far as the finger
      // moves; he runs forward on his own
      if (t.ry == null) this.grabRunner(P);
      const yd = (p.py - t.ay) / ((cam.sq ?? SQUASH_) * cam.s); /* (one for one with the finger, on the screen) */ P.steer = Math.max(-28.5, Math.min(28.5, t.ry + yd));
      // a quick flick across the field is a juke; a quick flick up the field (toward the goal) is a dive
      const now = performance.now(); t.hist = (t.hist || []).filter((h) => now - h.t < 140); t.hist.push({ t: now, px: p.px, py: p.py });
      const fx_ = (p.px - t.hist[0].px) * (cam.fx || 1), fy_ = p.py - t.hist[0].py; // (along the field: up it is forward, whichever way it runs on screen)
      if (t.hist.length > 1 && fx_ > 40 && fx_ > Math.abs(fy_) * 1.5) { if (dive(P)) t.hist = []; }
      else if (t.hist.length > 1 && Math.abs(fy_) > 30) { if (juke(P, Math.sign(cam.toField(p.px, p.py).y - cam.toField(t.hist[0].px, t.hist[0].py).y))) { t.hist = []; this.grabRunner(P); t.ay = p.py; } } // (a quick flick up or down: a juke that way)
    }
  }
  onUp(e) {
    const P = this.S;
    if (this.kickDrag && this.kickDrag.id === e.pointerId) { const d = this.kickDrag; this.kickDrag = null; if (P?.kind && P.phase === "presnap") this.releaseKick(P, d); return; }
    if (e.pointerType === "mouse") { this.mouseHeld = false; if (this.careerClick && P && this.auto?.userC && performance.now() - this.careerClick < 300) this.careerTap(P, "call"); this.careerClick = null; return; }
    const t = this.touch; if (!t || t.id !== e.pointerId) return; this.touch = null; if (!P) return;
    if (this.auto?.userC && !P.kind) { P.uIn = null; if (t.moved < 18 && performance.now() - t.at < 300) this.careerTap(P, "call"); return; } // (a quick tap calls for it; career: your finger was on your man, never the quarterback's arm)
    if (t.def) {
      if (t.pre != null && P.phase === "presnap") { if (t.pre && t.moved < 18) this.setDefPick(P, t.pre === P.userDef ? null : t.pre); return; } // (a tap before the snap: that man is yours)
      if (!t.picked && t.pre == null && t.moved < 18 && performance.now() - t.at < 380 && P.phase !== "presnap") lunge(P); P.uIn = null; return; // (a quick tap: dive at him, or leap for the ball)
    }
    const passing = P.phase === "live" && P.ball.holder === "QB" && P.call?.startsWith("pass");
    if (passing && t.moved > 12) { // the slingshot: let go to throw (pulled back to where you started: cancelled)
      // (the aim from a moment before the finger lifted: lifting it nudges the pull)
      const now = performance.now(), h = (t.aims || []).filter((a) => now - a.t >= 70).pop() || (t.aims || []).at(-1);
      if (h?.aim) throwTo(P, h.aim, null, this.passKind);
    } else if (passing && !t.snapped) this.tapThrow(P, t); // a tap: to the man you touched
    const running = P.phase === "carry" && P.ents[P.ball.holder]?.side === "off" && !P.kind && !this.cpuCarry(P);
    if (running && e.pointerType === "touch" && !t.snapped && t.moved < 18 && performance.now() - (t.at ?? 0) < 300) { if (P.scrambled && P.ball.holder === "QB") qbDown(P); else juke(P); } // (a quick tap: a juke, away from the nearest tackler; a quarterback on the run gets down: a dive for the line, or a slide)
    if (P.cDir && !this.cpuCarry(P)) { P.cDir = null; const c = P.ents[P.ball.holder]; if (c) P.steer = c.y; }
    P.aim = null; if (P.phase !== "carry") P.steer = null; // (let go while running: he holds the line you put him on)
  }
  // the nearest of a side's men to a point on the screen, if one is within a finger's reach
  manAt(P, p, side, keys = null) {
    const cam = this.cam, reach = Math.max(30, Math.min(cam.W, cam.H) * 0.075); let best = null, bd = reach;
    for (const k of keys || Object.keys(P.ents)) { const e = P.ents[k]; if (!e || e.side !== side) continue; const [sx, sy] = cam.toScreen(e.x, e.y); const d = Math.hypot(sx - p.px, sy - cam.s * 1.2 - p.py); if (d < bd) { bd = d; best = k; } } // (measured to his body, a little above his feet, where a finger lands on him)
    return best;
  }
  // their snap, your defense: a tap (click) on one of your men makes him yours; with the play on, a drag
  // steers him (held mouse button: he runs at the pointer) and a quick tap dives (Space on a keyboard)
  // before the snap a tap on one of your men makes him yours (and he stays yours, snap after snap); a tap on
  // the man you already have lets him go. Once it's snapped a touch never changes who you are: it steers him.
  // your defensive call for their snap (AUTO: the coordinator's, already lined up); then they snap after a beat
  callDef(k) {
    const P = this.S; if (!P || this.mode !== "dpick") return;
    if (k !== "auto" && DEF_SCHEMES[k]) applyScheme(P, k);
    // a phone gets longer before their snap: time to tap the man you want to play (a mouse is quicker)
    this.lastDef = k; this.mode = "play"; this.fade = 0; if (this.auto) this.auto.snapAt = this.time + (this.mobile ? 3 : 1.5) / (this.speed || 1); sfx.select?.();
  }
  // PLAY D on or off; at once, on this snap too (off: the computer has him from here)
  togglePlayD() {
    if (this.career) return this.playD;
    this.playD = !this.playD; try { localStorage.setItem("arcade_playd", this.playD ? "1" : "0"); } catch { /* ignore */ }
    const P = this.S; if (P && this.auto?.userD) { P.userDef = this.playD && this.defPick !== "none" ? [this.defPick, "LB1", "LB0", "S0"].find((k_) => k_ && P.ents[k_]) || null : null; P.uIn = null; }
    this.touch = null; this.mouseHeld = false; sfx.select?.();
    if (!this.playD && this.mode === "dpick") this.callDef("auto"); // (off during the call: the coordinator's call stands)
    return this.playD;
  }
  setDefPick(P, k) {
    if (this.career) return; // (career: you are who you are)
    this.defPick = k || "none"; P.userDef = k || null; P.uIn = null; try { localStorage.setItem("arcade_defpick", this.defPick); } catch { /* ignore */ } sfx.select?.();
    // (just picked him before their snap: a beat to get your thumb ready before the ball moves)
    if (this.auto && P.phase === "presnap" && Number.isFinite(this.auto.snapAt)) this.auto.snapAt = Math.max(this.auto.snapAt, this.time + 1.2 / (this.speed || 1));
  }
  defDown(P, e, p) {
    if (!this.playD) return; // (the computer's playing your defense: the field is just to watch)
    if (P.phase === "presnap" && this.input === "mouse") { const k = this.manAt(P, p, "def"); if (k) this.setDefPick(P, k === P.userDef ? null : k); return; }
    // a finger before the snap: a tap picks the man under it (on lifting); held and dragged, it aims the stick,
    // and he takes off that way the moment the ball is snapped
    if (P.phase === "presnap") { if (!this.touch) this.touch = { id: e.pointerId, ...p, moved: 0, def: true, picked: false, pre: this.manAt(P, p, "def") || "", at: performance.now() }; return; }
    if (!P.userDef) return;
    if (this.input === "mouse") { if (e.button === 2) { lunge(P); return; } this.mouseHeld = true; return; }
    if (this.touch && this.touch.id !== e.pointerId) { if (this.touch.def) lunge(P); return; } // (a second finger while the first steers: tackle, leap or shed, without letting him stop)
    this.touch = { id: e.pointerId, ...p, moved: 0, def: true, picked: false, at: performance.now() };
  }
  // every frame of their snap: where your man is going (null: he plays his assignment)
  defControls(P, key = P.userDef, anyTouch = false) {
    const d = key && P.ents[key]; P.uIn = null;
    if (!d || P.phase === "presnap" || d.down > 0) return;
    const cam = this.cam, K_ = this.keys, [sx, sy] = cam.toScreen(d.x, d.y);
    // (k: how hard he goes; a thumbstick: a short drag jogs, a longer one sprints)
    const dirTo = (dx, dy, k = 1) => { const a = cam.toField(sx, sy), b = cam.toField(sx + dx, sy + dy), fx = b.x - a.x, fy = b.y - a.y, n = Math.hypot(fx, fy) || 1; return { x: d.x + (fx / n) * 10, y: clamp(d.y + (fy / n) * 10, -27, 27), k }; };
    const kx = (K_.has("d") || K_.has("arrowright") ? 1 : 0) - (K_.has("a") || K_.has("arrowleft") ? 1 : 0), ky = (K_.has("s") || K_.has("arrowdown") ? 1 : 0) - (K_.has("w") || K_.has("arrowup") ? 1 : 0);
    if (kx || ky) { P.uIn = dirTo(kx * 40, ky * 40 * (this.cam?.sq ?? SQUASH_)); return; }
    const t = this.touch;
    if ((t?.def || (anyTouch && t)) && t.cx != null) { const dx = t.cx - t.px, dy = t.cy - t.py, L = Math.hypot(dx, dy), dead = Math.max(9, Math.min(cam.W, cam.H) * 0.02); if (L > dead) P.uIn = dirTo(dx, dy, clamp((L - dead) / Math.max(30, Math.min(cam.W, cam.H) * 0.12), 0.35, 1)); else P.uIn = { x: d.x, y: d.y, k: 1 }; return; } // (finger down but still: he stands)
    if (this.mouseHeld && this.mouse) { const f = cam.toField(this.mouse.px, this.mouse.py); P.uIn = { x: f.x, y: clamp(f.y, -27, 27), k: 1 }; }
  }
  // Career Mode, your receiver, every frame he hasn't the ball: your steer, and the catch window for the ring
  careerRoute(P) {
    const me = P.ents[P.userRoute]; this.defControls(P, P.userRoute, true);
    const f = P.ball.flight; P.catchWin = f && f.target === P.userRoute && !P.ball.holder ? catchWindow(P, me) : 0;
    if (P.catchWin && (!this.cBar || this.cBar.f !== f)) this.cBarNew(P, f, me);
    if (P.catchGrade && !P.catchShown && this.cam) { P.catchShown = true; const g_ = { perfect: ["PERFECT TIMING", "#7dff9a"], good: ["GOOD TIMING", "#cfe8ff"], early: ["TOO EARLY", "#ff7a7a"], late: ["TOO LATE", "#ff7a7a"] }[P.catchGrade]; if (g_) this.fx.float(g_[0], this.cam.W / 2, this.cam.H * 0.27, g_[1], 1); this.careerTrust({ perfect: 1, good: 0.5, early: -1.2, late: -1.2 }[P.catchGrade] || 0); }
  }
  // touch: a tap on (or near) a receiver throws to him, led to where he'll be when it gets there; a tap
  // on open grass throws to that spot. (Fingers are wide and phones are small: "near" is generous.)
  tapThrow(P, t) {
    const cam = this.cam, reach = Math.max(34, Math.min(cam.W, cam.H) * 0.09);
    let best = null, bd = 1e9;
    for (const k of ELIGIBLE) {
      const e = P.ents[k]; if (!e || e.mode === "block" || e.mode === "back") continue;
      const [sx, sy] = cam.toScreen(e.x, e.y), d = Math.hypot(sx - t.px, sy - t.py);
      if (d < bd) { bd = d; best = e; }
    }
    if (best && bd <= reach) {
      throwTo(P, this.leadSpot(P, best), null, this.passKind, best.key);
    } else { const f = cam.toField(t.px, t.py), qb = P.ents.QB; throwTo(P, { x: Math.max(qb.x - 1, f.x), y: f.y }, null, this.passKind); }
  }
  // where a receiver will be when a ball thrown now gets to him (two passes to settle the flight time)
  leadSpot(P, e) {
    let spot = { x: e.x, y: e.y };
    for (let i = 0; i < 3; i++) { const T = passPlan(P, spot, this.passKind).T; spot = routeAhead(P, e, T); } // (where his route takes him by the time it gets there)
    return { x: Math.min(108, spot.x), y: Math.max(-24.4, Math.min(24.4, spot.y)) }; // (inside the sideline: a man running to it catches it in bounds)
  }
  // the slingshot's aim, every frame while the finger is down: the pull smoothed (no jitter) and turned
  // into a spot on the field (no lock-on: the ball goes where you put it)
  slingAim(P, t, dt) {
    const cam = this.cam, qb = P.ents.QB, raw = t.pull || { x: 0, y: 0 };
    t.sp = t.sp || { ...raw }; const k = Math.min(1, dt * 18); t.sp.x += (raw.x - t.sp.x) * k; t.sp.y += (raw.y - t.sp.y) * k;
    const L = Math.hypot(t.sp.x, t.sp.y), dead = Math.max(14, Math.min(cam.W, cam.H) * 0.035);
    let aim = null;
    if (L > dead) {
      // either way works, and a throw only ever goes forward: drag toward the spot (it aims where you
      // point) or pull back away from it (the slingshot, the other way). Which one is decided by
      // whether the drag heads up the field, and held unless the finger clearly turns round.
      const [qx, qy] = cam.toScreen(qb.x, qb.y), [fx0] = cam.toScreen(qb.x + 10, qb.y), up = Math.sign(fx0 - qx) || 1, ahead = -t.sp.x * up; // (the drag is -pull)
      if (!t.mode || (t.mode === "aim" && ahead < -dead * 2) || (t.mode === "sling" && ahead > dead * 2)) t.mode = ahead > 0 ? "aim" : "sling";
      const sgn = t.mode === "aim" ? -1 : 1, f = cam.toField(qx + sgn * t.sp.x * PULL, qy + sgn * t.sp.y * PULL);
      aim = { x: Math.max(qb.x - 1, f.x), y: Math.max(-26, Math.min(26, f.y)) };
    }
    P.aim = aim;
    const now = performance.now(); t.aims = (t.aims || []).filter((a) => now - a.t < 250); t.aims.push({ t: now, aim });
  }
  // your defender's thumbstick: a ring where the finger went down (its middle: stand still) and a knob
  // where it is, as far out as full speed (the same dead zone and reach defControls steers with)
  // the stick at rest, in the bottom corner, whenever you have a defender: so you can see he's yours to
  // move. A finger anywhere takes it (before the snap too: hold it the way you want him to go).
  // Career Mode on a touch screen, your club's ball and you're not the quarterback: the stick is on screen from
  // the snap to the whistle (your route, then the ball in your hands), not only once you have it
  careerStick(P) { return !!(this.career && this.auto?.userC && !this.auto.userD && !P.kind && P.phase !== "done" && P.ents[this.auto.userC] && (this.mobile || this.input === "touch")); }
  // Career Mode at quarterback: you play him, not the man you gave it to (a catch or a handoff runs on its own)
  userCarry(P) { return !!(P && !P.kind && P.phase === "carry" && P.ents[P.ball.holder]?.side === "off" && !this.cpuCarry(P) && !this.live?.watch && (!this.auto || P.ball.holder === this.auto.userC)); }
  cpuCarry(P) { return !!(P && this.career?.key === "QB" && !this.auto && !P.kind && P.phase === "carry" && P.ball.holder && P.ball.holder !== "QB" && P.ents[P.ball.holder]?.side === "off"); }
  runnerMine(P) { if (this.cpuCarry(P)) return false; return (!P.kind && P.phase === "carry" && P.ents[P.ball.holder]?.side === "off") || ((P.kind === "punt" || P.kind === "ko") && P.userRet && P.ball.holder === "S0" && !P.retDone); }
  drawRestStick(ctx, P, label = "MOVE") {
    const cam = this.cam, m = Math.min(cam.W, cam.H), px = uiPx(cam), reach = Math.max(9, m * 0.02) + Math.max(30, m * 0.12);
    const hintY = cam.H - px * 9 - (cam.W < 560 ? px * 10 : 0), cx = Math.round(reach + px * 4), cy = Math.round(hintY - reach - px * 4);
    ctx.save(); ctx.lineWidth = Math.max(2, m * 0.006);
    ctx.strokeStyle = "rgba(255,255,255,.4)"; ctx.fillStyle = "rgba(8,10,16,.3)"; ctx.beginPath(); ctx.arc(cx, cy, reach, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "rgba(255,209,102,.8)"; ctx.beginPath(); ctx.arc(cx, cy, Math.max(10, m * 0.035), 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    pixText(ctx, label, cx + px, cy - reach - px * 8 + px, px, "rgba(0,0,0,.6)", "center"); pixText(ctx, label, cx, cy - reach - px * 8, px, "#ffd166", "center");
  }
  drawStick(ctx, t) {
    const cam = this.cam, m = Math.min(cam.W, cam.H), dead = Math.max(9, m * 0.02), reach = dead + Math.max(30, m * 0.12);
    const dx = (t.cx ?? t.px) - t.px, dy = (t.cy ?? t.py) - t.py, L = Math.hypot(dx, dy) || 1, k = Math.min(1, L / reach);
    ctx.save(); ctx.lineWidth = Math.max(2, m * 0.006);
    ctx.strokeStyle = "rgba(255,255,255,.35)"; ctx.fillStyle = "rgba(8,10,16,.22)"; ctx.beginPath(); ctx.arc(t.px, t.py, reach, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "rgba(255,209,102,.85)"; ctx.beginPath(); ctx.arc(t.px + (dx / L) * reach * k, t.py + (dy / L) * reach * k, Math.max(10, m * 0.035), 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  // the slingshot itself: a band from where you touched to your finger, thicker the harder you pull
  drawSling(ctx, t) {
    const px = uiPx(this.cam), sp = t.sp || t.pull; if (!sp) return;
    if (t.mode === "aim") { ctx.strokeStyle = "#fff"; ctx.lineWidth = Math.max(2, px); ctx.beginPath(); ctx.arc(t.px, t.py, px * 4, 0, Math.PI * 2); ctx.stroke(); return; } // (pointing at the spot: the throw's own path is the only line)
    const x0 = t.px, y0 = t.py, x1 = t.px - sp.x, y1 = t.py - sp.y, L = Math.hypot(sp.x, sp.y), n = Math.max(2, Math.round(L / (px * 4))), col = KIND_COLOR[this.passKind] || "#fff";
    for (let i = 0; i <= n; i++) { const u = i / n, x = x0 + (x1 - x0) * u, y = y0 + (y1 - y0) * u, d = Math.round(px * (1 + 0.8 * (1 - u))); ctx.fillStyle = "rgba(0,0,0,.45)"; ctx.fillRect(Math.round(x - d / 2) + 1, Math.round(y - d / 2) + 1, d, d); ctx.fillStyle = col; ctx.globalAlpha = 0.5 + 0.5 * (1 - u); ctx.fillRect(Math.round(x - d / 2), Math.round(y - d / 2), d, d); ctx.globalAlpha = 1; }
    // the anchor where you first touched: a small ring (let go back on it to cancel)
    ctx.strokeStyle = "#fff"; ctx.lineWidth = Math.max(2, px); ctx.beginPath(); ctx.arc(x0, y0, px * 4, 0, Math.PI * 2); ctx.stroke();
  }
  // the mouse kick: direction toward the pointer, length from the meter (a full meter is a long flick)
  // the drag (screen pixels) as a kick: up the field and across it, scaled so a drag of about a
  // third of the screen is a full-strength kick
  kickVec(d) {
    const cam = this.cam, full = Math.min(cam.W, cam.H) * 0.36, dx = (d.cx - d.px) * (cam.fx || 1), dy = d.cy - d.py, L = Math.hypot(dx, dy);
    if (L < 10) return null;
    // direction: the drag's true angle on the field (the field's depth is squashed on screen);
    // strength: its length on the screen
    const fx = dx, fy = dy / (cam.sq ?? SQUASH_), fl = Math.hypot(fx, fy) || 1, len = 11 * Math.min(1.15, L / full);
    return [(fx / fl) * len, (fy / fl) * len];
  }
  releaseKick(P, d) { const v = this.kickVec(d); if (v && v[0] > 0) kickFlick(P, v[0], v[1]); }

  onKey(e) {
    const k = e.key.toLowerCase(); if(this.playerEntrance){if([" ","enter","escape"].includes(k)){e.preventDefault();this.playerEntrance=null}return;} if (["input", "select", "textarea"].includes(document.activeElement?.tagName?.toLowerCase())) return;
    if ([" ", "arrowup", "arrowdown", "arrowleft", "arrowright", "tab"].includes(k)) e.preventDefault();
    if (e.repeat && k !== "w" && k !== "s" && k !== "arrowup" && k !== "arrowdown") return;
    this.keys.add(k); unlock();
    if (k !== "w" && k !== "s" && !k.startsWith("arrow")) this.input = this.input === "touch" && !e.repeat ? "mouse" : this.input;
    if (k === "escape" || k === "p") { if (this.live && !this.live.solo) return; if (this.mode !== "menu") this.paused = !this.paused; return; } // (a live game: the app's own Pause)
    if (k === "m") { toggleMute(); return; }
    if (k === "f" && this.S?.userRet && this.S.phase==="live" && !this.S.landed) { if(!this.paused)this.fairCatch(this.S); return; }
    if (k === "f") { this.fullscreen(this.fsState !== "on"); return; }
    if (this.tut) { if (k === "enter" || k === " ") this.tutDone(); return; }
    if (this.paused) { if ((!this.live || this.live.solo) && (k === "enter" || k === " ")) this.paused = false; return; }
    const m = this.mode, P = this.S;
    if (m === "menu") {
      if (k === "tab") this.menuFocus = this.menuFocus === "user" ? "opp" : "user";
      else if (k === "arrowleft" || k === "a") this.menuAction(`${this.menuFocus}-1`);
      else if (k === "arrowright" || k === "d") this.menuAction(`${this.menuFocus}1`);
      else if (k === "enter" || k === " ") this.start();
      return;
    }
    if (m === "dpick") { const n = +k; if (n >= 1 && n <= this.buttons.length) this.callDef(this.buttons[n - 1].key); else if (k === "n") this.simDrive(); else if (k === "t") this.timeout(); return; }
    if (m === "pick") { const cards = this.buttons.filter((b) => !b.clock), n = +k; if (n >= 1 && n <= cards.length) this.call(cards[n - 1].key); else if (k === "t") this.call("timeout"); else if (k === "h") this.call("hurry"); return; }
    if (m === "pat") { const n = +k; if (n >= 1 && n <= this.buttons.length) this.patChoice(this.buttons[n - 1].key); return; }
    if (k === "t" && this.chips.toLive?.now) { this.timeout(); return; } // (T: the clock running down after the play, stopped)
    if (m === "result" || m === "opp" || m === "ceremony" || m === "replay") { if (k === " " || k === "enter") this.tapUI({ px: -1, py: -1 }); return; }
    if (m === "final") { if (k === " " || k === "enter") this.leaveFinal(); return; }
    if (m === "half") { if (k === " " || k === "enter") this.endHalf(); return; }
    if(k==="r"&&m==="play"&&this.userCarry(P)){spin(P);return;}
    if (m !== "play" || !P) return;
    if (k === "t" && this.chips.toLive && !this.chips.toLive.now) { this.toQueued = !this.toQueued; sfx.select?.(); return; } // (T during the play, late in a half: the timeout at the whistle)
    if (k === "q" && !P.kind) { this.cycleKind(); return; }
    if (this.career && this.auto && !P.kind && (k === " " || k === "enter" || k === "e") && this.ringTap()) return; // (career: a timing moment open takes the key)
    if (k === "n" && this.auto?.userD) { this.simDrive(); return; }
    if (this.auto?.userD && !P.kind && !this.playD) return; // (PLAY D off: nothing to steer)
    if (this.auto?.userD && !P.kind) { // your defense: Tab picks the next man before the snap; Space (or E) dives or leaps
      if (k === "tab" && P.phase === "presnap") { const ks = [...Object.keys(P.ents).filter((q) => P.ents[q].side === "def"), null], i = ks.indexOf(P.userDef ?? null); this.setDefPick(P, ks[(i + 1) % ks.length]); } // (Tab: the next man, and round to nobody)
      else if (k === "t" && P.phase === "presnap") this.timeout();
      else if ((k === " " || k === "e") && P.phase !== "presnap") lunge(P);
      return;
    }
    if (this.auto?.userC && !P.kind) { if ((k === " " || k === "enter") && P.phase !== "presnap") this.careerTap(P); else if (k === "e" && P.phase === "carry" && P.ball.holder === this.auto.userC) qbDown(P); return; } // (career: Space calls for it, catches it, jukes)
    if (this.auto || this.autoKick) return; // (not your snap: the keys don't play it)
    if (this.audOpen && !P.kind && P.phase === "presnap") { const n = +k, b = this.audMenu?.[n - 1]; if (b) { if (b.key === "keep") this.audOpen = null; else this.audible(b.key); } else if (k === "escape" || k === "a") this.audOpen = null; return; }
    if (k === "a" && !P.kind && P.phase === "presnap") { this.openAudible(); return; }
    if (k === "r" && !P.kind && P.phase === "presnap") { if (flipPlay(P)) sfx.select?.(); return; }
    if (k === "e" && !P.kind && P.phase === "carry" && !this.cpuCarry(P)) { qbDown(P); return; }
    if (k === "x" && canScramble(P)) { if (scramble(P)) sfx.select?.(); return; }
    if ((P.kind === "ko" || P.kind === "punt") && P.userRet) { if (k === " " || k === "enter") this.fairCatch(P); return; }
    if (P.kind && this.myPunt(P) && ["a", "s", "d"].includes(k)) { const c = this.puntChips, key = { a: "paim", s: "pspin", d: "ppow" }[k], b = c?.[key]; if (b) this.puntTap({ px: b.x + b.w / 2, py: b.y + b.h / 2 }); return; } // (your punt: A aims, S spins, D boom or place)
    if (P.kind) { if (k === " " || k === "enter") this.fireKick(P); return; } // (a kick: stop the meter)
    if (k === " " || k === "enter") {
      if (P.phase === "presnap") snap(P);
      else if (P.phase === "live" && P.ball.holder === "QB" && P.call?.startsWith("pass") && P.aim) { throwTo(P, P.aim, null, e.shiftKey ? "lob" : this.passKind); P.aim = null; }
      else if (P.phase === "carry" && !this.cpuCarry(P)) juke(P);
    }
  }
  onKeyUp(e) { const k = e.key.toLowerCase(); this.keys.delete(k); }
}

export const kickNote = (P) => P.kind === "fg" && P.flick ? (P.flick.made ? "RIGHT DOWN THE MIDDLE" : P.flick.short ? "SHORT - KICK IT HARDER" : P.flick.wide ? "WIDE - AIM STRAIGHTER" : "PUSHED IT") : "";
export const resultTitle = (ev) => !ev ? "" : ev.type === "kickoff" ? (ev.onside ? "ONSIDE KICK" : "KICKOFF") : ev.kneel ? "KNEEL" : ev.spike ? "SPIKE" : ev.type === "pat" ? (ev.pat?.good ? (ev.pat.two ? "TWO POINTS!" : "IT'S GOOD!") : "NO GOOD") : ev.td ? "TOUCHDOWN!" : ev.type === "int" ? "INTERCEPTED" : ev.type === "sack" ? "SACKED" : ev.type === "fumble" ? "FUMBLE" : ev.type === "inc" ? "INCOMPLETE" : ev.type === "fg" ? "FIELD GOAL!" : ev.type === "fg_miss" ? "NO GOOD" : ev.type === "punt" ? "PUNT" : ev.type === "penalty" ? "FLAG" : ev.downs ? "TURNOVER ON DOWNS" : ev.firstDown ? "FIRST DOWN" : yardsTitle(ev.yards);
// "+4 YARDS", "+1 YARD", "NO GAIN", "LOSS OF 2"
export const yardsTitle = (y) => (!y ? "NO GAIN" : y < 0 ? `LOSS OF ${-y}` : `+${y} YARD${y === 1 ? "" : "S"}`);
export const pickNote = (p, ev) => p.why === "sacked" ? "THE RUSH GOT HOME" : p.oob ? "THE WIND CARRIED IT OUT OF BOUNDS" : p.target == null ? "" : `${p.open ? "OPEN" : "COVERED"}${p.def != null ? ` BY ${p.def} YD` : ""}${p.err != null ? ` - ${p.err <= 1 && p.tight && !p.open ? "INTO THE DEFENDER" : p.err <= 1 ? "ON THE MONEY" : p.err <= 2.2 ? "CATCHABLE" : ev && (ev.type === "pass" || (ev.td && ev.passer)) ? "HE HAD TO ADJUST" : "OFF TARGET"}` : ""}${p.why === "hurried" ? " - HURRIED" : p.why === "late" ? " - HELD IT TOO LONG" : ""}`;
export { passPlan, BULLET_RANGE };

// The kick meter: an arc of chunky pixels (cached; it only changes with the kicker and the distance),
// green in the middle, orange where it still squeezes inside an upright, red where it misses; a white
// needle with a dark outline. stopped: the needle where you stopped it, blinking.
const meterCache = { key: "", cv: null };
function drawKickMeter(ctx, cam, px, zones, pos, stopped, hintY, game) {
  const cell = Math.max(2, Math.round(px * 1.6)), R = Math.round(px * 52), T = Math.round(px * 10), A = 1.05;
  const W = (R + cell * 3) * 2, H = R + cell * 4, key = `${cell}|${R}|${zones.green.toFixed(3)}|${zones.good.toFixed(3)}`;
  if (meterCache.key !== key) {
    const cv = document.createElement("canvas"); cv.width = W; cv.height = H; const c = cv.getContext("2d"), cx = W / 2, cy = H - cell;
    const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
    const G0 = [70, 230, 110], G1 = [160, 235, 70], Y = [255, 214, 60], O = [255, 140, 40], RD = [214, 38, 38];
    const col = (a) => (a <= zones.green ? mix(G0, G1, a / zones.green) : a <= zones.good ? mix(Y, O, (a - zones.green) / Math.max(0.01, zones.good - zones.green)) : mix(O, RD, Math.min(1, (a - zones.good) / Math.max(0.05, 1 - zones.good) * 1.6)));
    for (let y = 0; y < H; y += cell) for (let x = 0; x < W; x += cell) {
      const dx = x + cell / 2 - cx, dy = cy - (y + cell / 2), r = Math.hypot(dx, dy), ang = Math.atan2(dx, dy);
      if (dy < -cell) continue;
      const inBand = r >= R - T && r <= R && Math.abs(ang) <= A, edge = !inBand && r >= R - T - cell && r <= R + cell && Math.abs(ang) <= A + cell / R;
      if (inBand) { const u = Math.abs(ang) / A, [r0, g0, b0] = col(u), lit = r > R - T * 0.38 ? 1.18 : r < R - T * 0.8 ? 0.82 : 1; c.fillStyle = `rgb(${Math.min(255, r0 * lit)},${Math.min(255, g0 * lit)},${Math.min(255, b0 * lit)})`; c.fillRect(x, y, cell, cell); }
      else if (edge) { c.fillStyle = "#0b0e14"; c.fillRect(x, y, cell, cell); }
    }
    meterCache.key = key; meterCache.cv = cv;
  }
  const ox = Math.round(cam.W / 2 - W / 2), oy = Math.round(hintY - px * 12 - H), cx = cam.W / 2, cy = oy + H - cell;
  ctx.drawImage(meterCache.cv, ox, oy);
  // the needle: pixel steps out along its angle, white with a dark rim
  if (stopped && Math.floor((game.time || 0) * 8) % 2) return;
  const ang = pos * A;
  for (let r = R - T - cell * 2; r <= R + cell * 3; r += cell * 0.7) {
    const x = Math.round(cx + Math.sin(ang) * r - cell / 2), y = Math.round(cy - Math.cos(ang) * r - cell / 2);
    ctx.fillStyle = "#0b0e14"; ctx.fillRect(x - cell, y - cell, cell * 3, cell * 3);
  }
  for (let r = R - T - cell * 2; r <= R + cell * 3; r += cell * 0.7) {
    const x = Math.round(cx + Math.sin(ang) * r - cell / 2), y = Math.round(cy - Math.cos(ang) * r - cell / 2);
    ctx.fillStyle = "#fff"; ctx.fillRect(x, y, cell, cell);
  }
}

// Why a pass didn't connect, from the engine's own book of the play
const nm = (p) => String(p?.name || "").toUpperCase();
export const whyNote = (ev) => !ev ? "" : ev.oob && !ev.td && ev.type !== "inc" ? `OUT OF BOUNDS - THE CLOCK STOPS` : (ev.type === "run" || ev.type === "pass") && ev.tkl ? `TACKLE: ${nm(ev.tkl)}${ev.ast ? ` AND ${nm(ev.ast)}` : ""}` : ev.type === "inc" ? (ev.db ? `BROKEN UP BY ${String(ev.db.name || "").toUpperCase()}` : ev.drop ? `DROPPED - A CATCHABLE BALL` : ev.offTarget ? "OFF TARGET - NOT CATCHABLE" : "") : ev.type === "int" ? "PICKED OFF" : "";
// A play with a flag on it, in two cards: first what the play did, then the flag and what it costs,
// so the yards that come off the board make sense. (A flag before the snap has just the one card.)
export function withFlag(b, ev) {
  const pen = ev?.pen;
  if (!b || !pen || !pen.accepted || pen.pre || !pen.play || !pen.label) return b;
  const t = ev.text || "", i = t.indexOf(pen.label), pl = pen.play;
  const playTitle = pl.td ? "TOUCHDOWN!" : pl.type === "inc" ? "INCOMPLETE" : pl.type === "sack" ? "SACKED" : pl.type === "int" ? "INTERCEPTED" : yardsTitle(pl.yards);
  const flagSub = `ON THE ${pen.side === "off" ? "OFFENSE" : "DEFENSE"}${ev.type === "penalty" ? (pen.side === "off" ? (pl.td ? " - THE TOUCHDOWN IS WIPED OUT" : " - THE PLAY COMES BACK") : " - AUTOMATIC FIRST DOWN") : pen.tack ? " - 15 YARDS ADDED ON" : ""}`;
  return { ...b, stages: [{ title: playTitle, text: i > 0 ? t.slice(0, i).trim().replace(/,$/, ".") : "", sub: b.sub, dur: 1.7 }, { title: `FLAG - ${pen.label.toUpperCase()}`, text: i >= 0 ? t.slice(i) : t, sub: flagSub, accent: "#ffd23a" }] };
}
// A phone's flag card, short: FLAG, the foul and who did it, and what it cost in a few words
// ("HOLDING (R. GREEN)" / "ACCEPTED - +5 YDS, 1ST DOWN"). A computer keeps the full call.
const penShort = (l) => String(l || "").replace(/^(Defensive|Offensive) (holding)$/i, "$2").replace(/^Illegal block in the back$/i, "Block in the back").toUpperCase();
const initial = (n) => { const p = String(n || "").trim().split(/\s+/); return p.length > 1 ? `${p[0][0]}. ${p.slice(1).join(" ")}` : p[0] || ""; };
export function phoneFlag(b, ev) {
  const pen = ev?.pen; if (!b || !pen?.label) return b;
  const who = pen.player?.name ? ` (${initial(pen.player.name).toUpperCase()})` : "", foul = `${penShort(pen.label)}${who}`;
  const yd = (n) => `${n} YD${n === 1 ? "" : "S"}`, mv = Math.abs(ev.yards || 0);
  if (!pen.accepted) { // declined: the play stands; the flag is a footnote
    const t = String(b.text || ""), i = t.indexOf(pen.label);
    return { ...b, text: i > 0 ? t.slice(0, i).trim().replace(/,$/, ".") : t, sub: `FLAG: ${foul} - DECLINED` };
  }
  const cost = pen.onKick ? "ENFORCED ON THE KICKOFF" : pen.tack ? "15 YDS ADDED, 1ST DOWN"
    : pen.side === "off" ? `${pen.play?.td ? "TD WIPED OUT - " : ""}${yd(mv)} BACK${pen.pre ? "" : ", REPLAY DOWN"}`
    : `+${yd(mv)}${ev.firstDown || (pen.pre && /first down/i.test(ev.text || "")) || pen.kind === "dpi" ? ", 1ST DOWN" : ""}`;
  const card = { title: "FLAG", text: foul, sub: `ACCEPTED - ${cost}`, accent: "#ffd23a" };
  if (b.stages) return { ...b, stages: [b.stages[0], { ...b.stages[1], ...card }] };
  return pen.pre ? { ...b, ...card } : { ...b, sub: `FLAG: ${foul} - ${cost}` };
}
// the card on screen now (a flag's two cards one after the other; each slides in when it starts)
export function stageOf(b) {
  if (!b?.stages) return b;
  const age = (performance.now() - b.at) / 1000, first = age < b.stages[0].dur, st = b.stages[first ? 0 : 1];
  return { ...b, ...st, accent: st.accent || b.accent, at: first ? b.at : b.at + b.stages[0].dur * 1000 };
}

