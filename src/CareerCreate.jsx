// Career Mode, from nothing to a roster spot: design your player (name, position, look, build, number),
// run the NFL Combine (CareerCombine.jsx), read the scouts' verdict, then draft day: the pick that decides
// where your career begins. Drawn in Easy Mode's look (royal blue, chunky pixel lettering, gold numbers).
import React, { useEffect, useMemo, useRef, useState } from "react";
import { MOBILE } from "./mobile.js";
import { CAREER_POS, CAREER_KEYS } from "./career.js";
import { STARTER, appearanceFrom, legacyLook, teamColors, TO_OLD_BUILD } from "./careerAppearance.js";
import PlayerSprite from "./PlayerSprite.jsx";
import PixelLogo from "./PixelLogo.jsx";
import CareerDesigner from "./CareerDesigner.jsx";
import { lineFromDrills, classAvg, prospectGrade, startOvr, gradeLabel, projection, draftFromGrade, boardRank, drillBoost } from "./careerCombine.js";
import { combToPhys } from "./league.js";
const ATTR_LABEL = { accuracy: "Accuracy", touch: "Touch", elusiveness: "Elusiveness", burst: "Burst", catching: "Catching", catchTraffic: "Catch in traffic", receiving: "Receiving", seaming: "Seam routes", instincts: "Instincts", runFit: "Run fit", getOff: "Get-off", passRush: "Pass rush" };
import { simCollege, draftGrade } from "./careerCollege.js";
import { CollegePick, CollegeCareer } from "./CareerCollege.jsx";
import { ARCHETYPES, archetypeOf, randomName, randomNumber } from "./careerIdentity.js";
import { BODY, bodyDefault, bodyCaps, capBody, HOMETOWNS } from "./careerBody.js";
import { SANS, SERIF, BLUE, DEEP, INK, H, GOLD, ORD, nth, Pix, Btn } from "./careerUI.jsx";

const CareerCombine = React.lazy(() => import("./CareerCombine.jsx"));
// ---- draft day's reveal: a stock-exchange ticker. A black LED strip runs its items right to left, fast, then
// slows and stops with the one that's his under the gold marker, lit; it stays there. ----
const TICK_MS = 3200;
function Ticker({ label, items, target, go, fast, onStop, itemW, render, narrow }) {
  const wrap = useRef(null), strip = useRef(null), [stopped, setStopped] = useState(false), done = useRef(false);
  const N = items.length, cycles = Math.max(3, Math.ceil(1600 / (N * itemW)) + 2), at = (cycles - 2) * N + target; // (his item, a cycle from the end)
  const all = Array.from({ length: cycles * N }, (_, i) => items[i % N]);
  useEffect(() => {
    if (!go || done.current) return;
    const cw = wrap.current?.clientWidth || 320, end = at * itemW + itemW / 2 - cw / 2, t0 = performance.now(), T = fast ? 0 : TICK_MS;
    let raf = 0;
    const step = (now) => {
      const k = T ? Math.min(1, (now - t0) / T) : 1, e = 1 - Math.pow(1 - k, 3); // (quick, then easing to a stop)
      if (strip.current) strip.current.style.transform = `translateX(${-Math.round(end * e)}px)`;
      if (k < 1) raf = requestAnimationFrame(step); else { done.current = true; setStopped(true); onStop?.(); }
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [go, fast]); // eslint-disable-line react-hooks/exhaustive-deps
  const h = narrow ? 54 : 62;
  return (
    <div style={{ marginBottom: narrow ? 12 : 16, opacity: go || stopped ? 1 : 0.35, transition: "opacity .2s" }}>
      <div style={{ display: "flex", justifyContent: "flex-start", marginBottom: 6 }}><Pix text={label} px={2} color="#fff" shadow="#0a1f6b" /></div>
      <div ref={wrap} style={{ position: "relative", height: h, overflow: "hidden", background: "#07090c", backgroundImage: "radial-gradient(#1b2330 1px, transparent 1.4px)", backgroundSize: "4px 4px", boxShadow: "0 0 0 3px #2b313b, 0 0 0 6px #0b2a8f, 5px 5px 0 6px #0a1f6b" }}>
        <div ref={strip} style={{ display: "flex", height: "100%", willChange: "transform" }}>
          {all.map((it, i) => {
            const lit = stopped && i === at;
            return <div key={i} style={{ width: itemW, flex: "none", display: "flex", alignItems: "center", justifyContent: "center", gap: 6, position: "relative", background: lit ? "#3a2a00" : "transparent", boxShadow: lit ? "inset 0 0 0 3px #ffb300" : "inset -1px 0 0 #161b24", animation: lit ? "ggmTickLit .5s steps(2) 3" : undefined }}>{render(it, lit)}</div>;
          })}
        </div>
        {/* the gold marker, top and bottom, over the middle */}
        <div style={{ position: "absolute", left: "50%", top: 0, marginLeft: -7, width: 0, height: 0, borderLeft: "7px solid transparent", borderRight: "7px solid transparent", borderTop: "8px solid #ffb300" }} />
        <div style={{ position: "absolute", left: "50%", bottom: 0, marginLeft: -7, width: 0, height: 0, borderLeft: "7px solid transparent", borderRight: "7px solid transparent", borderBottom: "8px solid #ffb300" }} />
      </div>
    </div>);
}
const TICK_CSS = "@keyframes ggmTickLit { 0% { filter: brightness(1.6) } 100% { filter: brightness(1) } } @keyframes ggmCardIn { from { opacity: 0 } to { opacity: 1 } }";

// a narrow screen (a phone, whichever build it's on) or a short one
function useScreen() {
  const get = () => ({ narrow: MOBILE || (typeof window !== "undefined" && window.innerWidth < 760), short: typeof window === "undefined" ? false : window.innerHeight < 600 ? "tiny" : window.innerHeight < 700 });
  const [s, setS] = useState(get);
  useEffect(() => { const f = () => setS(get()); window.addEventListener("resize", f); return () => window.removeEventListener("resize", f); }, []);
  return s;
}

export default function CareerCreate({ TEAMS, onStart, onBack }) {
  const { narrow, short } = useScreen();
  const [step, setStep] = useState("design");
  const [first, setFirst] = useState(""), [last, setLast] = useState(""), [key, setKey] = useState("QB");
  const [app, setApp] = useState(() => appearanceFrom({ ...STARTER })), [num, setNum] = useState("12");
  const [drills, setDrills] = useState(null), [spot, setSpot] = useState(null), [college, setCollege] = useState(null);
  const [tick, setTick] = useState(0), [skip, setSkip] = useState(false); // (draft day: which ticker is running; 3 when all have stopped)
  const [arch, setArch] = useState("arm");
  const [body, setBody] = useState(() => ({ ...bodyDefault("QB"), home: HOMETOWNS[Math.floor(Math.random() * HOMETOWNS.length)][0] })); // (his frame and hometown: careerBody.js)
  // a new position starts at its first style of play; Randomize rolls a name, a number that fits and a style
  const setPos = (k) => { setKey(k); setArch(ARCHETYPES[k]?.[0]?.id || null); setBody((b) => ({ ...b, ...bodyDefault(k) })); };
  const roll = () => { const n = randomName(); setFirst(n.first); setLast(n.last); setNum(String(randomNumber(key))); const as = ARCHETYPES[key] || []; if (as.length) setArch(as[Math.floor(Math.random() * as.length)].id);
    const B = BODY[key], r = (lo, hi) => lo + Math.floor(Math.random() * (hi - lo + 1)); setBody({ ht: r(B.ht[0], B.ht[1]), wt: r(B.wt[0] / 5, B.wt[1] / 5) * 5, home: HOMETOWNS[Math.floor(Math.random() * HOMETOWNS.length)][0] }); };
  const style = archetypeOf(key, arch);
  const name = `${first.trim()} ${last.trim()}`.trim(), pos = CAREER_POS[key].pos, jersey = Math.max(0, Math.min(99, parseInt(num, 10) || 0));
  const ok = first.trim().length >= 1 && last.trim().length >= 2 && num !== "";
  // (the design, with who he is: the name, number and position drawn on him)
  const look = appearanceFrom(app, { name: name || "Your name", number: jersey, position: key });
  const combine = useMemo(() => (drills ? lineFromDrills(pos, drills) : null), [drills, pos]);
  const combineGrade = combine ? prospectGrade(pos, combine, drills.skill ?? 0.5) : 0, grade = combine ? draftGrade(college, combineGrade) : 0, ovr = startOvr(grade);
  const field = { fontFamily: SANS, fontWeight: 700, fontSize: 17, padding: "11px 12px", border: 0, outline: "none", width: "100%", boxShadow: "inset 0 0 0 3px #9fb2e8", color: INK, background: "#fff", minWidth: 0 };
  const page = { minHeight: "var(--vh, 100vh)", background: BLUE, fontFamily: SANS, padding: narrow ? "calc(16px + env(safe-area-inset-top)) 12px 28px" : "32px 24px", display: "flex", justifyContent: "center" };
  const panel = { width: "100%", background: "#fff", boxShadow: "0 0 0 4px #0b2a8f, 8px 8px 0 4px #0a1f6b", padding: narrow ? "16px 12px" : "22px 26px" };
  const buttons = (...b) => <div style={{ display: "flex", justifyContent: "center", gap: 12, marginTop: 22, flexWrap: "wrap" }}>{b}</div>;

  // ---- step 2: the college years: pick the school, then simulate it ----
  if (step === "college") return <CollegePick posKey={key} look={look} name={name} narrow={narrow} short={short} onBack={() => setStep("design")} onSim={(school) => { setCollege(simCollege({ key, school, build: TO_OLD_BUILD[look.build] || look.build })); setStep("collegeSim"); }} />;
  if (step === "collegeSim" && college) return <CollegeCareer college={college} posKey={key} look={look} name={name} narrow={narrow} short={short} onNext={() => setStep("combine")} />;

  // ---- step 3: the combine ----
  if (step === "combine") return <React.Suspense fallback={<div style={{ minHeight: "100vh", background: BLUE }} />}><CareerCombine pos={pos} build={TO_OLD_BUILD[look.build]} app={look} name={name} onDone={(r) => { setDrills(r); setStep("results"); }} /></React.Suspense>;

  // ---- step 4: the scouts' verdict ----
  if (step === "results" && combine) {
    const avg = classAvg(pos), rows = [["40-yard dash", "fortyYd", (v) => `${v.toFixed(2)}s`, true], ["Bench press", "bench", (v) => `${v} rep${v === 1 ? "" : "s"}`], ["Vertical jump", "vert", (v) => `${v}"`], ["Broad jump", "broad", (v) => `${Math.floor(v / 12)}' ${v % 12}"`], ["3-cone drill", "threeCone", (v) => `${v.toFixed(2)}s`, true], ["20-yd shuttle", "shuttle", (v) => `${v.toFixed(2)}s`, true]];
    // a phone on its side: the workout on the left, what it made him and the verdict on the right (no scrolling)
    const land = typeof window !== "undefined" && window.innerHeight < 520 && window.innerWidth > window.innerHeight, rp = land ? "3px 2px" : "7px 2px";
    const header = (
      <div style={{ display: "flex", alignItems: "center", gap: land ? 10 : 14 }}>
        <div style={{ background: "#0877b4", boxShadow: "0 0 0 2px #182c46", flex: "none" }}><PlayerSprite app={look} kind="portrait" height={land ? 48 : narrow ? 64 : 88} /></div>
        <div style={{ flex: 1, minWidth: 0 }}><div style={{ fontWeight: 900, fontSize: land ? 18 : 21, color: INK }}>{name}</div><div style={{ fontFamily: SERIF, fontSize: 15, color: "#555" }}>{CAREER_POS[key].label}</div></div>
        <div style={{ textAlign: "center" }}><div style={{ fontWeight: 700, fontSize: 11, color: "#666" }}>OVERALL</div><div style={{ ...GOLD, fontSize: land ? 28 : 32 }}>{ovr}</div></div>
      </div>);
    const drillRows = (
      <div style={{ marginTop: land ? 6 : 12 }}>
        {rows.map(([lbl, k, f, low]) => { const v = combine[k], a = avg[k], better = low ? v < a : v > a; return (
          <div key={k} style={{ display: "flex", alignItems: "baseline", gap: 10, padding: rp, borderBottom: "2px solid #e4e4dc" }}>
            <span style={{ flex: 1, fontWeight: 700, fontSize: land ? 14 : 15, color: INK }}>{lbl}</span>
            <span style={{ fontWeight: 900, fontSize: land ? 15 : 17, color: better ? "#15803d" : "#b91c1c", fontVariantNumeric: "tabular-nums" }}>{f(v)}</span>
            <span style={{ fontFamily: SERIF, fontSize: 13, color: "#777", width: narrow ? 72 : 90, textAlign: "right" }}>avg {f(a)}</span>
          </div>); })}
        <div style={{ display: "flex", alignItems: "baseline", gap: 10, padding: rp }}><span style={{ flex: 1, fontWeight: 700, fontSize: land ? 14 : 15, color: INK }}>Position drill</span><span style={{ fontWeight: 900, fontSize: land ? 15 : 17, color: INK }}>{Math.round((drills.skill ?? 0) * 100)} / 100</span></div>
      </div>);
    // what the workout made him: his body's ratings come straight from these numbers, and the drill moves two skills
    const ratings = (() => { const ph = capBody(combToPhys(combine), bodyCaps(key, body.ht, body.wt)), b = drillBoost(pos, drills.skill); const tone = (v) => (v >= 80 ? "#15803d" : v >= 65 ? INK : "#b91c1c"); return (
      <div style={{ marginTop: land ? 0 : 10 }}>
        <div style={{ fontWeight: 900, fontSize: 12, letterSpacing: 1, color: "#0b2a8f", marginBottom: 4 }}>YOUR STARTING RATINGS FROM THE COMBINE</div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(5, minmax(0,1fr))", gap: 4 }}>
          {[["Speed", ph.spd], ["Accel", ph.acc], ["Agility", ph.agi], ["Strength", ph.str], ["Jump", ph.jmp]].map(([l, v]) => <div key={l} style={{ textAlign: "center", background: "#eef2ff", padding: "5px 2px" }}><div style={{ fontWeight: 900, fontSize: 19, color: tone(v), fontVariantNumeric: "tabular-nums" }}>{v}</div><div style={{ fontWeight: 700, fontSize: 11, color: "#555" }}>{l}</div></div>)}
        </div>
        {Object.keys(b).length > 0 && <div style={{ fontFamily: SERIF, fontSize: 14, color: "#444", marginTop: 6 }}>Position drill: {Object.entries(b).map(([k, d]) => `${ATTR_LABEL[k] || k} ${d > 0 ? "+" : ""}${d}`).join(", ")}.</div>}
      </div>); })();
    const verdict = (
      <div style={{ marginTop: land ? 8 : 12, padding: land ? "7px 10px" : "10px 12px", background: "#fffbe6", boxShadow: "inset 0 0 0 3px #f2d16b" }}>
        <div style={{ fontWeight: 900, fontSize: land ? 16 : 18, color: INK }}>{gradeLabel(grade)}</div>
        <div style={{ fontFamily: SERIF, fontSize: land ? 14 : 15, color: "#444", marginTop: 2 }}>{projection(grade)}</div>
        {college && (() => { const moved = boardRank(college.grade) - boardRank(grade); return <div style={{ fontFamily: SERIF, fontSize: land ? 13 : 14, color: "#5a3a00", marginTop: 4 }}>{college.school}'s tape: {gradeLabel(college.grade).toLowerCase()}. {Math.abs(moved) < 4 ? "The combine held you there." : moved > 0 ? `The combine moved you up ${moved} spots on the board.` : `The combine dropped you ${-moved} spots on the board.`}</div>; })()}
      </div>);
    const go = () => { setSpot(draftFromGrade(grade)); setTick(0); setSkip(false); setStep("draft"); }, choose = () => { const s = draftFromGrade(grade, () => 0.5); setSpot({ ...s, team: Math.floor(Math.random() * TEAMS.length), chosen: true }); setStep("choose"); }; // (his projected pick, at a random club each time: the fixed roll always landed on Dallas)
    if (land) return (
      <div className="ez" style={{ ...page, height: "var(--vh, 100dvh)", minHeight: 0, padding: "10px max(12px, env(safe-area-inset-right)) 10px max(12px, env(safe-area-inset-left))", alignItems: "center", overflow: "hidden" }}>
        <div style={{ width: "100%", display: "grid", gridTemplateColumns: "minmax(0, 1fr) minmax(0, 1fr)", gap: 16, alignItems: "center" }}>
          <div style={{ ...panel, padding: "10px 12px" }}>{header}{drillRows}</div>
          <div>
            <div style={{ ...panel, padding: "10px 12px" }}>{ratings}{verdict}</div>
            <div style={{ display: "flex", gap: 10, marginTop: 12 }}><Btn onClick={go} style={{ flex: 1, padding: "11px 8px", fontSize: 16 }}>Go to the draft</Btn><Btn kind="dark" onClick={choose} style={{ flex: 1, padding: "11px 8px", fontSize: 16 }}>Choose my spot</Btn></div>
          </div>
        </div>
      </div>);
    return (
      <div className="ez" style={page}><div style={{ width: "100%", maxWidth: 620 }}>
        <div style={{ display: "flex", justifyContent: "center", marginBottom: 14 }}><Pix text="COMBINE RESULTS" px={narrow ? 3 : 4} color="#ffb300" shadow="#3a2200" /></div>
        <div style={panel}>{header}{drillRows}{ratings}{verdict}</div>
        {buttons(<Btn key="d" onClick={go}>Go to the draft</Btn>, <Btn key="c" kind="dark" onClick={choose}>Choose my spot</Btn>)}
      </div></div>);
  }

  // ---- step 4b: choose where you go (the round, the pick, the club) instead of leaving it to the board ----
  if (step === "choose" && spot) {
    const und = !!spot.undrafted, ROUNDS = ["1", "2", "3", "4", "5", "6", "7", "UDFA"], ri = und ? 7 : spot.rd - 1;
    const setRound = (i) => { if (i >= 7) setSpot({ ...spot, rd: 0, num: 0, overall: 0, undrafted: true }); else { const num = spot.num || 1; setSpot({ ...spot, rd: i + 1, num, overall: i * 32 + num, undrafted: false }); } };
    const setPick = (n) => setSpot({ ...spot, num: n, overall: (spot.rd - 1) * 32 + n });
    const sq = { minWidth: 46, padding: "8px 0", fontSize: 22, lineHeight: 1 };
    const stepper = (label, val, dec, inc, decOk, incOk) => (
      <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "6px 2px", borderBottom: "2px solid #e4e4dc" }}>
        <span style={{ flex: 1, fontWeight: 800, fontSize: 15, color: INK }}>{label}</span>
        <Btn kind="dark" onClick={dec} disabled={!decOk} style={sq}>-</Btn>
        <span style={{ ...GOLD, fontSize: 26, width: narrow ? 74 : 84, textAlign: "center" }}>{val}</span>
        <Btn kind="dark" onClick={inc} disabled={!incOk} style={sq}>+</Btn>
      </div>);
    const team = TEAMS[spot.team], cell = narrow ? 40 : 48;
    return (
      <div className="ez" style={page}><div style={{ width: "100%", maxWidth: 620 }}>
        <div style={{ display: "flex", justifyContent: "center", marginBottom: narrow ? 12 : 16 }}><Pix text="YOUR DRAFT" px={narrow ? 4 : 5} color="#ffb300" shadow="#3a2200" /></div>
        <div style={panel}>
          {stepper("Round", ROUNDS[ri], () => setRound(ri - 1), () => setRound(ri + 1), ri > 0, ri < 7)}
          {!und && stepper("Pick", spot.num, () => setPick(spot.num - 1), () => setPick(spot.num + 1), spot.num > 1, spot.num < 32)}
          <div style={{ fontWeight: 800, fontSize: 15, color: INK, margin: "10px 2px 6px" }}>{und ? "Signed by" : "Drafted by"}: <span style={{ color: DEEP }}>{team.city} {team.name}</span></div>
          <div style={{ display: "grid", gridTemplateColumns: `repeat(8, ${cell}px)`, gap: 4, justifyContent: "center" }}>
            {TEAMS.map((x, i) => <button key={x.ab} className="ez-btn" aria-label={`${x.city} ${x.name}`} onClick={() => setSpot({ ...spot, team: i })} style={{ width: cell, height: cell, minHeight: cell, padding: 0, border: 0, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center",
              background: i === spot.team ? "#ffe08a" : "#f1f1ea", boxShadow: i === spot.team ? "inset 0 0 0 3px #ffb300" : "inset 0 0 0 2px #dcdcd2" }}><PixelLogo ab={x.ab} size={cell - 12} style={{ filter: "none" }} /></button>)}
          </div>
          <div style={{ fontFamily: SERIF, fontSize: 14, color: "#555", marginTop: 10, lineHeight: 1.4 }}>{und ? "No draft: you sign as a free agent. A three-year deal at the minimum." : `The ${nth(spot.overall)} pick overall. ${spot.rd === 1 ? "A first-rounder's deal comes with a fifth-year option." : spot.rd <= 3 ? "An early pick's deal pays more." : "A late pick's deal pays less: earn the next one."}`} Your rating comes from the combine, wherever you go.</div>
        </div>
        {buttons(<Btn key="d" onClick={() => { setTick(0); setSkip(false); setStep("draft"); }}>Go to the draft</Btn>, <Btn key="b" kind="dark" onClick={() => setStep("results")}>Back</Btn>)}
      </div></div>);
  }

  // ---- step 5: draft day: the round, then the pick, then the club, each on a ticker; then the card ----
  if (step === "draft" && spot) {
    const team = TEAMS[spot.team], next = (k) => () => setTimeout(() => setTick((x) => Math.max(x, k)), skip ? 0 : 450);
    const ROUNDS = ["1", "2", "3", "4", "5", "6", "7", "UDFA"], PICKS = Array.from({ length: 32 }, (_, i) => String(i + 1));
    const digits = (s, lit) => <Pix text={s} px={narrow ? 3 : 4} color={lit ? "#ffd75e" : "#ffb300"} shadow={lit ? "#5a3a00" : "#3a2200"} />;
    const shown = tick >= 3;
    return (
      <div className="ez" style={page} onClick={() => { if (!shown) setSkip(true); }}><style>{TICK_CSS}</style><div style={{ width: "100%", maxWidth: 620, textAlign: "center" }}>
        <div style={{ display: "flex", justifyContent: "center", marginBottom: narrow ? 12 : 16 }}><Pix text="DRAFT DAY" px={narrow ? 4 : 5} color="#ffb300" shadow="#3a2200" /></div>
        <Ticker label="ROUND" items={ROUNDS} target={spot.undrafted ? 7 : spot.rd - 1} go={tick >= 0} fast={skip} onStop={next(spot.undrafted ? 2 : 1)} itemW={spot.undrafted ? 84 : 64} narrow={narrow} render={(s, lit) => digits(s, lit)} />
        {!spot.undrafted && <Ticker label="PICK" items={PICKS} target={spot.num - 1} go={tick >= 1} fast={skip} onStop={next(2)} itemW={narrow ? 58 : 66} narrow={narrow} render={(s, lit) => digits(s, lit)} />}
        <Ticker label={spot.undrafted ? "SIGNED BY" : "TEAM"} items={TEAMS.map((x) => x.ab)} target={spot.team} go={tick >= 2} fast={skip} onStop={next(3)} itemW={narrow ? 96 : 110} narrow={narrow}
          render={(ab, lit) => <><PixelLogo ab={ab} size={narrow ? 34 : 40} style={{ filter: "none" }} /><Pix text={ab} px={2} color={lit ? "#ffd75e" : "#ffb300"} shadow="#3a2200" /></>} />
        {!shown && <div style={{ fontFamily: SERIF, fontSize: 14, color: "#c9d6ff", marginTop: 4 }}>Tap to skip</div>}
        {shown && <div style={{ ...panel, marginTop: 6, animation: "ggmCardIn .3s ease-out" }}>
          <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "center", gap: narrow ? 14 : 24 }}>
            <PixelLogo ab={team.ab} size={narrow ? 84 : 110} style={{ marginBottom: 10 }} />
            <PlayerSprite app={look} colors={teamColors(team)} height={narrow ? 192 : 256} alt={`${name} in ${team.name} colours`} />
          </div>
          <div style={{ fontFamily: SERIF, fontSize: narrow ? 17 : 20, lineHeight: 1.5, color: "#1d1d1d", marginTop: 10 }}>
            {spot.undrafted ? <>Seven rounds and nobody called your name. Then the phone rings: the <b>{team.city} {team.name}</b> sign</> : <>With the {nth(spot.num)} pick in the {ORD[spot.rd]} round ({nth(spot.overall)} overall), the <b>{team.city} {team.name}</b> select</>}
          </div>
          <div style={{ fontWeight: 900, fontSize: narrow ? 27 : 33, color: INK, margin: "6px 0 2px" }}>{name}</div>
          <div style={{ fontWeight: 700, fontSize: 16, color: "#555" }}>{CAREER_POS[key].label}{style ? ` · ${style.name}` : ""}{college ? ` · ${college.school}` : ""} · #{jersey}</div>
          <div style={{ display: "flex", justifyContent: "center", gap: 18, marginTop: 14 }}>
            <div><div style={{ fontWeight: 700, fontSize: 12, color: "#666" }}>OVERALL</div><div style={{ ...GOLD, fontSize: 32 }}>{ovr}</div></div>
            <div><div style={{ fontWeight: 700, fontSize: 12, color: "#666" }}>LEVEL</div><div style={{ ...GOLD, fontSize: 32 }}>1</div></div>
          </div>
          <div style={{ fontFamily: SERIF, fontSize: 15, color: "#444", marginTop: 10, lineHeight: 1.45 }}>
            {spot.undrafted ? "Nobody's handing you anything. Make the roster, then make plays." : spot.rd <= 2 ? "A high pick: they'll expect you to play early." : spot.rd <= 4 ? "A mid-round pick with a chance to earn snaps." : "A late-round flyer. Earn it."} Make plays to earn XP, level up, and win the job.
          </div>
        </div>}
        {shown && buttons(<Btn key="s" onClick={() => onStart({ name, key, spot, look, num: jersey, combine, ovr, grade, college, arch: style?.id || null, skill: drills?.skill ?? 0.5, body })}>Start my career</Btn>)}
      </div></div>);
  }

  // ---- step 1: who you are and what you look like (the V4.1 character creator). The main button walks the
  // steps ("Next: Face"); on the last it goes to college, or back to the first step if he has no name yet ----
  const land = narrow && typeof window !== "undefined" && window.innerWidth > window.innerHeight;
  const nextBtn = (nav, st) => nav.next ? <Btn onClick={nav.next.go} style={st}>{nav.next.label}</Btn>
    : ok ? <Btn onClick={() => setStep("college")} style={st}>Pick your college</Btn>
    : <Btn onClick={nav.toPlayer} style={st}>Name him first</Btn>;
  if (narrow) return (
    <div className="ez" style={{ height: "100dvh", background: BLUE, fontFamily: SANS, padding: "calc(8px + env(safe-area-inset-top)) 10px calc(8px + env(safe-area-inset-bottom))", display: "flex", flexDirection: "column", overflow: "hidden" }}>
      {!short && !land && <div style={{ display: "flex", justifyContent: "center", marginBottom: 8, flex: "none" }}><Pix text="CREATE YOUR PLAYER" px={2} color="#ffb300" shadow="#3a2200" /></div>}
      <CareerDesigner compact short={short} land={land} app={look} setApp={setApp} first={first} setFirst={setFirst} last={last} setLast={setLast} num={num} setNum={setNum} posKey={key} setPosKey={setPos} arch={arch} setArch={setArch} body={body} setBody={setBody} onRandomize={roll}
        footer={(nav) => <div style={{ display: "flex", gap: 8, marginTop: land ? 6 : 8, flex: "none" }}>
          <Btn kind="dark" onClick={onBack} style={{ flex: "0 0 auto", padding: land ? "9px 14px" : "12px 16px", fontSize: 16 }}>Back</Btn>
          {nextBtn(nav, { flex: 1, padding: land ? "9px 10px" : "12px 10px", fontSize: 16 })}
        </div>} />
    </div>);
  return (
    <div className="ez" style={{ height: "100dvh", background: BLUE, fontFamily: SANS, padding: "18px 24px 20px", display: "flex", justifyContent: "center", overflow: "hidden" }}><div style={{ width: "100%", maxWidth: 1200, display: "flex", flexDirection: "column", minHeight: 0 }}>
      <div style={{ display: "flex", alignItems: "baseline", justifyContent: "center", gap: 18, marginBottom: 12, flex: "none", flexWrap: "wrap" }}><Pix text="CREATE YOUR PLAYER" px={4} color="#ffb300" shadow="#3a2200" /><div style={{ ...H, fontSize: 15, lineHeight: 1.4 }}>Then college ball, the combine, draft day and a pro career.</div></div>
      <CareerDesigner app={look} setApp={setApp} first={first} setFirst={setFirst} last={last} setLast={setLast} num={num} setNum={setNum} posKey={key} setPosKey={setPos} arch={arch} setArch={setArch} body={body} setBody={setBody} onRandomize={roll}
        footer={(nav) => <div style={{ display: "flex", justifyContent: "space-between", gap: 12 }}><Btn kind="dark" onClick={onBack}>Back</Btn>{nextBtn(nav, { minWidth: 260 })}</div>} />
    </div></div>);
}
