// Career Mode, design your player: the supplied V4.1 character creator, built into the career flow. Its four
// tabs (Player, Appearance, Equipment, Jewellery), its choices and labels, its preview panel (portrait plate,
// full-body sprite, combine-size preview, Randomize and Reset) and its royal blue, gold and cream styling, as
// the creator has them. Two changes for the game: the positions are Career Mode's six, and Save player is the
// flow's own "To the combine" (the design goes into the career save, not a file).
import React, { useState } from "react";
import { CAREER_POS, CAREER_KEYS } from "./career.js";
import { PlayerSpriteRenderer as R, STARTER, appearanceFrom } from "./careerAppearance.js";
import PlayerSprite from "./PlayerSprite.jsx";
import { ARCHETYPES, archetypeOf } from "./careerIdentity.js";
import { BODY, HOMETOWNS, htText, bodyNote, homeClubs } from "./careerBody.js";
import { PA_LABELS } from "./ui.jsx";

// ---- the creator's labels ----
const LABELS = { darkBrown: "Dark brown", detroit: "Honolulu blue", royal: "Royal blue", none: "None", on: "On", shaved: "Shaved", "short-fade": "Short fade", "buzz-cut": "Buzz cut", "crew-cut": "Crew cut", "curly-top": "Curly top", "side-part": "Side part", "diamond-left": "Left stud", "diamond-right": "Right stud", "diamond-pair": "Both studs", diamond: "Diamond chain", silver: "Silver", tennis: "Diamond tennis", cuban: "Iced Cuban", "gold-cuban": "Gold Cuban", rope: "Gold rope", "gold-tennis": "Gold tennis", round: "Round diamond", princess: "Princess-cut diamond", hoop: "Diamond hoop", cross: "Cross", false: "Off", true: "On" };
const label = (k, v) => v === "legacy" ? "Use stud preset" : k === "pendant" && v === "diamond" ? "Diamond pendant" : k === "facialHair" && v === "none" ? "Clean shaven" : k === "build" && v === "balanced" ? "Balanced" : (LABELS[v] || String(v).replaceAll("-", " ").replace(/^./, (s) => s.toUpperCase()));
const PALETTES = { skinTone: R.palettes.SKIN_TONES, hairColor: R.palettes.HAIR_COLORS, facialHairColor: R.palettes.HAIR_COLORS, jerseyColor: R.palettes.JERSEY_COLORS, pantsColor: R.palettes.PANTS_COLORS, headbandColor: R.palettes.EQUIPMENT_COLORS, wristbandColor: R.palettes.EQUIPMENT_COLORS };
const values = (k) => k === "eyeBlack" ? [false, true] : k === "headband" ? ["none", "on"] : R.options[k];
const RANDOM_KEYS = ["build", "skinTone", "faceShape", "hairStyle", "hairColor", "facialHair", "facialHairColor", "headband", "headbandColor", "wristbands", "wristbandColor", "necklace", "necklace2", "necklace3", "pendant", "earrings", "leftEarring", "rightEarring", "grill", "grillCoverage", "gloves", "eyeBlack"];
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const BARE = { headband: "none", facialHair: "none", necklace: "none", necklace2: "none", necklace3: "none", earrings: "none", leftEarring: "none", rightEarring: "none", grill: "none", pendant: "none" }; // (a hairstyle tile shows the hair alone)
const BUILD_NOTE = { lean: "Lighter: quicker in the forty and the cone drill, fewer reps on the bench.", balanced: "A bit of everything.", power: "Heavier: more reps on the bench, a step slower in the forty." };

// ---- the creator's styling (its stylesheet, scoped) ----
const CSS = `
.cc{--blue:#1d48c8;--navy:#102b79;--border:#0d1731;--gold:#ffbf13;--paper:#f4f4f0;--rule:#ced1cc;--dark:#171e26;color:var(--dark);font-family:Arial,Helvetica,sans-serif;font-size:14px}
.cc *{box-sizing:border-box}.cc button,.cc input{font:inherit}.cc button{cursor:pointer}
.cc button:focus-visible,.cc input:focus-visible{outline:3px solid #e79600;outline-offset:2px}
.cc .tabs{display:flex;gap:2px;align-items:end}
.cc .tabs button{border:2px solid var(--border);border-bottom:0;border-radius:0;padding:12px 18px;background:#7eabd2;font-weight:800;color:#182c46}
.cc .tabs button[aria-current]{background:var(--paper);color:var(--dark);position:relative;top:2px;z-index:1}
.cc .panel{border:3px solid var(--border);background:var(--paper);box-shadow:5px 5px 0 #0f2d85}
.cc .workspace{display:grid;grid-template-columns:340px 1fr;gap:14px;align-items:start}
.cc .preview{padding:13px;position:sticky;top:12px}
.cc .heading{margin:0 0 10px;font-size:14px;font-weight:900;letter-spacing:.3px;color:#183e8f}
.cc .playerplate{border:2px solid #b99b43;background:#faf7df;padding:8px;display:flex;align-items:center;gap:10px;margin-bottom:10px}
.cc .portrait-wrap{background:#0877b4;border:2px solid #182c46;width:92px;height:92px;flex:none;display:flex;align-items:flex-end;justify-content:center;overflow:hidden}
.cc .plate-name{font-size:19px;font-weight:900;line-height:1.05;word-break:break-word}
.cc .plate-sub{font-size:12px;color:#5a5b55;margin-top:6px}
.cc .plate-no{font-size:28px;color:#a87c00;font-weight:900}
.cc .field{height:524px;position:relative;display:grid;place-items:center;overflow:hidden;border:3px solid #122a61;background:#123ca7}
.cc .field img{filter:drop-shadow(3px 3px #091d59)}
.cc .scale-preview{display:flex;align-items:center;gap:9px;margin-top:10px;padding:8px;border:1px solid var(--rule);background:#e7e9e3}
.cc .scale-preview .mini{width:32px;height:64px;flex:none;background:#367347;display:flex;align-items:flex-end;justify-content:center}
.cc .scale-text{font-size:12px;color:#555e60;font-weight:700}
.cc .preview-actions{display:grid;grid-template-columns:1fr 1fr;gap:7px;margin-top:12px}
.cc .action{border:2px solid var(--border);border-bottom-width:4px;padding:10px 12px;font-weight:900;color:#fff;background:#2048aa;border-radius:0}
.cc .action:hover{filter:brightness(1.08)}
.cc .config{min-width:0}
.cc .pane{padding:15px 17px;min-height:470px}
.cc .section{padding:0 0 12px;margin:0 0 12px;border-bottom:1px solid var(--rule)}
.cc .section:last-child{padding:0;margin:0;border-bottom:0}
.cc .section h2{margin:0 0 9px;font-size:16px;color:#183e8f}
.cc .row3{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr) 70px;gap:8px}
.cc .fieldlabel{display:block;margin:8px 0 6px;font-size:12px;font-weight:900;color:#202529}
.cc .input{width:100%;border:1px solid #a8aeb3;background:white;padding:8px 9px;height:37px;border-radius:0;font-weight:700;min-width:0}
.cc .group{display:flex;flex-wrap:wrap;gap:5px}
.cc .choice{background:#e7ebf1;border:1px solid #acb8c5;padding:8px 10px;font-size:12px;font-weight:800;border-radius:0;color:#212c3e;min-height:36px}
.cc .choice[aria-pressed=true]{background:#1d48c8;color:white;border-color:#122861;box-shadow:inset 0 -3px #132f8e}
.cc .choice.swatch{width:34px;height:34px;min-height:34px;padding:0;background:var(--swatch);border:2px solid white;box-shadow:0 0 0 1px #aeb4b7}
.cc .choice.swatch[aria-pressed=true]{box-shadow:0 0 0 2px #194ac8,inset 0 0 0 2px #fff}
.cc .choice.pos{display:flex;flex-direction:column;align-items:center;min-width:64px}
.cc .choice.pos b{font-size:17px}.cc .choice.pos span{font-size:10px;font-weight:700;opacity:.85}
.cc .hair-grid{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:5px}
.cc .hair-grid .choice{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;padding:3px 3px 6px;min-height:57px;font-size:10px;line-height:1.2;text-align:center}
.cc .hair-grid .choice[aria-pressed=true] img{background:#a7c7ed}
.cc .split{display:grid;grid-template-columns:1fr 1fr;gap:12px}
.cc .note{font-size:12px;color:#555d60;margin-top:7px}
.cc.compact{display:flex;flex-direction:column;flex:1;min-height:0}
.cc.compact .strip{display:flex;gap:8px;align-items:stretch;padding:8px;border:3px solid var(--border);background:var(--paper);box-shadow:4px 4px 0 #0f2d85}
.cc.compact .pbox{background:#0877b4;border:2px solid #182c46;flex:none;display:flex;align-items:flex-end;justify-content:center;overflow:hidden}
.cc.compact .bbox{background:#123ca7;border:2px solid #122a61;flex:none;display:flex;align-items:center;justify-content:center;overflow:hidden}
.cc.compact .side{flex:1;min-width:0;display:flex;flex-direction:column;gap:5px}
.cc.compact .side .plate-name{font-size:15px}
.cc.compact .side .plate-sub{font-size:11px;margin:0}
.cc.compact .side .plate-no{font-size:20px;line-height:1}
.cc.compact .side .acts{display:flex;gap:5px;margin-top:auto}
.cc.compact .side .action{padding:7px 4px;font-size:12px;flex:1 1 auto;min-width:0}
.cc.compact .side .action+.action{flex:0 0 auto;padding:7px 8px}
.cc.compact:not(.tiny) .side .acts{flex-direction:column}.cc.compact:not(.tiny) .side .action+.action{padding:7px 4px}
.cc.compact .ctabs{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:4px;margin:8px 0 0}
.cc.compact .ctabs button{border:2px solid var(--border);border-radius:0;padding:7px 2px;background:#7eabd2;font-weight:800;color:#182c46;font-size:12px;min-height:34px}
.cc.compact .ctabs button[aria-current]{background:var(--paper);color:var(--dark);box-shadow:inset 0 -4px #ffbf13}
.cc.compact .cpane{flex:1;min-height:0;overflow-y:auto;-webkit-overflow-scrolling:touch;margin-top:6px;padding:6px 8px;border:3px solid var(--border);background:var(--paper);display:flex;flex-direction:column;gap:5px}
.cc.compact.tiny .crow,.cc.compact.tiny .step,.cc.compact.tiny .posrow .choice{min-height:31px;height:31px}.cc.compact.tiny .cpane{gap:4px}.cc.compact.tiny .ctabs button{min-height:30px;padding:4px 2px}.cc.compact.tiny .input{height:32px;padding:4px 8px}.cc.compact.tiny .fieldlabel{margin:0 0 3px}.cc.compact.tiny .bnote{display:none}
.cc.compact .crow{display:flex;align-items:center;gap:6px;min-height:36px}
.cc.compact.land{flex-direction:row;gap:8px}.cc.compact.land .strip{flex-direction:row;flex-wrap:wrap;align-content:flex-start;width:220px;flex:none}.cc.compact.land .side{flex:1 1 100%}.cc.compact.land .side .acts{flex-direction:row}
.cc.compact.land .rcol{flex:1;min-width:0;min-height:0;display:flex;flex-direction:column}.cc.compact.land .ctabs{margin:0}
.cc.compact .cpane.dense{gap:3px;padding-top:4px;padding-bottom:4px}.cc.compact .cpane.dense .crow,.cc.compact .cpane.dense .step{min-height:30px;height:30px}
.cc.compact .crow>.sl{font-size:12px;font-weight:800;color:#3a4250;margin-left:auto}
.cc.compact .crow>.rl{width:80px;flex:none;font-size:12px;font-weight:900;color:#202529;line-height:1.1}
.cc.compact .step{flex:1;min-width:0;display:flex;align-items:stretch;height:36px;border:1px solid #acb8c5;background:#e7ebf1}
.cc.compact .step.col{flex:none}
.cc.compact .step button{border:0;background:#1d48c8;color:#fff;width:30px;flex:none;font-size:18px;font-weight:900;line-height:1;padding:0;border-radius:0}
.cc.compact .step .sv{flex:1;min-width:0;border:0;background:transparent;color:#212c3e;font-size:12.5px;font-weight:800;display:flex;align-items:center;justify-content:center;gap:6px;padding:0 4px;white-space:nowrap;overflow:hidden}
.cc.compact .step.col .sv{width:30px;padding:0}
.cc.compact .sw{width:20px;height:20px;flex:none;border:2px solid #fff;box-shadow:0 0 0 1px #8b949b}
.cc.compact .posrow{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:4px}
.cc.compact .posrow .choice{padding:0;min-height:36px;font-size:15px;font-weight:900}
.cc.compact .bnote{font-size:11.5px;color:#555d60;line-height:1.3}
.cc .step button:disabled{background:#9aa5b8;cursor:default}
.cc .frame{display:flex;flex-direction:column;gap:6px;max-width:520px}
.cc .frame .crow{display:flex;align-items:center;gap:8px;min-height:36px}
.cc .frame .crow>.rl{width:52px;flex:none;font-size:12px;font-weight:900;color:#202529}
.cc .frame .step{flex:1;min-width:0;display:flex;align-items:stretch;height:36px;border:1px solid #acb8c5;background:#e7ebf1}
.cc .frame .step button{border:0;background:#1d48c8;color:#fff;width:32px;flex:none;font-size:18px;font-weight:900;line-height:1;padding:0;border-radius:0}
.cc .frame .step .sv{flex:1;min-width:0;border:0;background:transparent;color:#212c3e;font-size:13px;font-weight:800;display:flex;align-items:center;justify-content:center;white-space:nowrap;overflow:hidden}
.cc .frame .bnote{font-size:12.5px;color:#555d60;line-height:1.35}
.cc.compact .fieldlabel{margin:7px 0 4px}
.cc.compact .choice{padding:6px 8px;min-height:32px}
.cc.compact .choice.swatch{width:30px;height:30px;min-height:30px}
.cc.compact .choice.pos{min-width:0;padding:5px 2px}
.cc.compact .posgrid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:5px}
.cc.compact .hair-grid{grid-template-columns:repeat(5,minmax(0,1fr))}
.cc.compact .hair-grid .choice{min-height:50px;font-size:9.5px}
.cc.compact .row3{grid-template-columns:minmax(0,1fr) minmax(0,1fr) 56px;gap:6px}
.cc.compact .note{margin-top:5px}
@media(max-width:740px){.cc .workspace{grid-template-columns:1fr;gap:13px}.cc .preview{position:static;display:grid;grid-template-columns:1fr 1fr;gap:8px;padding:10px}.cc .preview .heading{grid-column:1/-1;margin:0}.cc .playerplate{display:flex;flex-direction:column;align-items:flex-start;margin:0;padding:7px;grid-column:1;grid-row:2}.cc .plate-no{font-size:23px}.cc .field{grid-column:2;grid-row:2;height:265px}.cc .scale-preview{grid-column:1/-1;margin:0}.cc .preview-actions{grid-column:1/-1;margin:0}.cc .tabs button{flex:1;padding:10px 3px;font-size:12px}.cc .pane{padding:13px;min-height:0}.cc .hair-grid{grid-template-columns:repeat(4,minmax(0,1fr))}.cc .split{grid-template-columns:1fr}}
`;

const TABS = [["player", "Player"], ["appearance", "Appearance"], ["equipment", "Equipment"], ["jewellery", "Jewellery"]];
// the phone's tabs: the same choices (bar the legacy stud preset: the left and right earrings cover it), one
// line each, so a tab fits under the preview without scrolling
const CTABS = [["player", "Player"], ["look", "Look"], ["gear", "Gear"], ["jewellery", "Jewellery"]];

// lookOnly: a career under way, his look changed in the locker room. No name, number, position, style, build
// or uniform (all set once the career starts; his club's colours dress him, shown in `colors`); Randomize
// leaves his build alone, and Reset goes back to the look he came in with (`resetTo`).
export default function CareerDesigner({ app, setApp, first, setFirst, last, setLast, num, setNum, posKey, setPosKey, arch, setArch = () => {}, body = null, setBody = null, onRandomize = null, wide, compact = false, short = false, footer = null, lookOnly = false, colors = null, resetTo = null, land = false }) {
  const [tab, setTab] = useState(lookOnly ? (compact ? "look" : "appearance") : "player");
  const a = appearanceFrom(app);
  const set = (k, v) => setApp((x) => appearanceFrom({ ...x, [k]: v }));
  const Group = ({ k, hair }) => {
    const vs = values(k);
    if (hair) return (
      <div className="hair-grid" role="group" aria-label="Hairstyle">{vs.map((v) => (
        <button key={v} type="button" className="choice" aria-pressed={a[k] === v} title={label(k, v)} onClick={() => set(k, v)}>
          <PlayerSprite app={{ ...a, ...BARE, hairStyle: v }} colors={colors} kind="portrait" height={44} /><span>{label(k, v)}</span>
        </button>))}</div>);
    return (
      <div className="group" role="group" aria-label={k}>{vs.map((v) => PALETTES[k]
        ? <button key={String(v)} type="button" className="choice swatch" aria-pressed={String(a[k]) === String(v)} aria-label={label(k, v)} title={label(k, v)} style={{ "--swatch": PALETTES[k][v] }} onClick={() => set(k, v)} />
        : <button key={String(v)} type="button" className="choice" aria-pressed={String(a[k]) === String(v)} onClick={() => set(k, v)}>{label(k, v)}</button>)}</div>);
  };
  const F = ({ children }) => <span className="fieldlabel">{children}</span>;
  const pos = CAREER_POS[posKey];
  // Randomize: the look and the build, and (from the career flow) his name, number and style of play too
  const randomize = () => { setApp((x) => { const c = { ...x }; for (const k of RANDOM_KEYS) if (!(lookOnly && k === "build")) c[k] = pick(values(k)); return appearanceFrom(c); }); onRandomize?.(); };
  // his style of play (the position's archetypes)
  const archs = ARCHETYPES[posKey] || [], ar = archetypeOf(posKey, arch);
  const stepArch = (d) => { const i = archs.findIndex((x) => x.id === ar?.id); setArch(archs[(i + d + archs.length) % archs.length].id); };
  const reset = () => setApp(() => appearanceFrom(resetTo ? { ...resetTo } : { ...STARTER }));
  const resetLabel = resetTo ? "Undo" : "Reset", tabs = lookOnly ? TABS.slice(1) : TABS, ctabs = lookOnly ? (short ? CTABS.slice(1) : [["look", "Look"], ["kit", "Gear and jewellery"]]) : CTABS; // (a phone's locker room: two tabs, each filling the box; a short phone, three)
  const fullH = wide ? (lookOnly ? 384 : 512) : 256; // (the locker room: a shorter field, so it all fits on one screen)
  const nameInputs = (
    <div className="row3">
      <label><F>First name</F><input className="input" aria-label="First name" placeholder="First" maxLength={14} value={first} onChange={(e) => setFirst(e.target.value.replace(/[^A-Za-z' .-]/g, ""))} /></label>
      <label><F>Last name</F><input className="input" aria-label="Last name" placeholder="Last" maxLength={16} value={last} onChange={(e) => setLast(e.target.value.replace(/[^A-Za-z' .-]/g, ""))} /></label>
      <label><F>Number</F><input className="input" aria-label="Jersey number" inputMode="numeric" maxLength={2} value={num} onChange={(e) => setNum(e.target.value.replace(/\D/g, "").slice(0, 2))} style={{ textAlign: "center" }} /></label>
    </div>);
  const positions = <div className={compact ? "posgrid" : "group"} role="radiogroup" aria-label="Position">{CAREER_KEYS.map((k) => <button key={k} type="button" role="radio" aria-checked={k === posKey} aria-pressed={k === posKey} className="choice pos" onClick={() => setPosKey(k)}><b>{k}</b><span>{CAREER_POS[k].label}</span></button>)}</div>;

  // ---- his frame (careerBody.js): height and weight steppers within his position's range, his hometown,
  // and a line on what the frame caps ----
  const B = BODY[posKey] || BODY.QB;
  const setB = (f) => setBody?.((b) => ({ ...b, ...f(b) }));
  const homeI = body ? Math.max(0, HOMETOWNS.findIndex(([p]) => p === body.home)) : 0;
  const Num = ({ label: l, val, lo, hi, d, text }) => (
    <div className="step" role="group" aria-label={l}>
      <button type="button" aria-label={`Less ${l}`} disabled={val <= lo} onClick={() => setB(() => ({ [l]: Math.max(lo, val - d) }))}>&lsaquo;</button>
      <span className="sv" aria-label={`${l}: ${text}`}>{text}</span>
      <button type="button" aria-label={`More ${l}`} disabled={val >= hi} onClick={() => setB(() => ({ [l]: Math.min(hi, val + d) }))}>&rsaquo;</button>
    </div>);
  const frame = body && setBody && <>
    <div className="crow"><span className="rl">Size</span><Num label="ht" val={body.ht} lo={B.ht[0]} hi={B.ht[1]} d={1} text={htText(body.ht)} /><Num label="wt" val={body.wt} lo={B.wt[0]} hi={B.wt[1]} d={5} text={`${body.wt} lb`} /></div>
    <div className="crow"><span className="rl">From</span>
      <div className="step" role="group" aria-label="Hometown"><button type="button" aria-label="Previous hometown" onClick={() => setB(() => ({ home: HOMETOWNS[(homeI - 1 + HOMETOWNS.length) % HOMETOWNS.length][0] }))}>&lsaquo;</button><button type="button" className="sv" aria-label={`Hometown: ${body.home}`} onClick={() => setB(() => ({ home: HOMETOWNS[(homeI + 1) % HOMETOWNS.length][0] }))}>{body.home}</button><button type="button" aria-label="Next hometown" onClick={() => setB(() => ({ home: HOMETOWNS[(homeI + 1) % HOMETOWNS.length][0] }))}>&rsaquo;</button></div></div>
    <div className="bnote">{bodyNote(posKey, body.ht, body.wt, PA_LABELS)}{homeClubs(body.home).length ? " A club from his home state makes him the hometown kid." : ""}</div>
  </>;

  // ---- the phone's one-line pickers: arrows step through the choices (tapping the choice steps on too); a
  // colour shows as its swatch ----
  const opts = (k) => values(k).filter((v) => v !== "legacy");
  const step = (k, d) => { const vs = opts(k), i = vs.findIndex((v) => String(v) === String(a[k])); set(k, vs[(i + d + vs.length) % vs.length]); };
  const Step = ({ k, col }) => {
    const name = label(k, a[k]), sw = PALETTES[k];
    return (
      <div className={col ? "step col" : "step"} role="group" aria-label={k}>
        <button type="button" aria-label={`Previous ${k}`} onClick={() => step(k, -1)}>&lsaquo;</button>
        <button type="button" className="sv" aria-label={`${k}: ${name}`} title={name} onClick={() => step(k, 1)}>{sw && <span className="sw" style={{ background: sw[a[k]] }} />}{!col && name}</button>
        <button type="button" aria-label={`Next ${k}`} onClick={() => step(k, 1)}>&rsaquo;</button>
      </div>);
  };
  const Row = ({ l, k, ck }) => <div className="crow"><span className="rl">{l}</span><Step k={k} />{ck && <Step k={ck} col />}</div>;

  // ---- a phone: everything on one screen. The preview strip (the portrait at twice size, where the face,
  // hair, chains and earrings show, beside the full body) stays put; the tabs sit under it; only the
  // choices box scrolls, if a tab's choices run past it ----
  if (compact) {
    const tiny = short === "tiny", ph = land ? 112 : tiny ? 100 : short ? 132 : 158; // (the portrait at about 1x, 1.5x or 2x; the body at the same height)
    // a phone held sideways (land): the preview in a column on the left, the tabs, the choices and the buttons on the right
    const Wrap = land ? "div" : React.Fragment, wrapP = land ? { className: "rcol" } : {};
    return (
      <div className={(tiny ? "cc compact tiny" : "cc compact") + (land ? " land" : "")}>
        <style>{CSS}</style>
        <div className="strip" aria-label="Player preview">
          <div className="pbox" style={{ width: ph + 4, height: ph + 4 }}><PlayerSprite app={a} colors={colors} kind="portrait" height={ph} alt={`${a.name}, portrait`} /></div>
          <div className="bbox" style={{ width: ph / 2 + 8, height: ph + 4 }}><PlayerSprite app={a} colors={colors} height={ph} alt={`${a.name}, full body`} /></div>
          <div className="side">
            <div className="plate-name">{a.name}</div>
            <div className="plate-sub">{pos?.label || posKey} · {label("build", a.build)}</div>
            <div className="plate-no">#{a.number}</div>
            <div className="acts"><button type="button" className="action" onClick={randomize}>Randomize</button><button type="button" className="action" onClick={reset}>{resetLabel}</button></div>
          </div>
        </div>
        <Wrap {...wrapP}>
        <nav className="ctabs" aria-label="Customization sections" style={{ gridTemplateColumns: `repeat(${ctabs.length}, minmax(0,1fr))` }}>{ctabs.map(([k, l]) => <button key={k} type="button" aria-current={tab === k ? "page" : undefined} onClick={() => setTab(k)}>{l}</button>)}</nav>
        <div className={lookOnly && tab !== "look" ? "cpane dense" : "cpane"}>
          {tab === "player" && <>
            {nameInputs}
            <div className="posrow" role="radiogroup" aria-label="Position">{CAREER_KEYS.map((k) => <button key={k} type="button" role="radio" aria-checked={k === posKey} aria-pressed={k === posKey} className="choice" title={CAREER_POS[k].label} onClick={() => setPosKey(k)}>{k}</button>)}</div>
            {ar && <div className="crow"><span className="rl">Style</span>
              <div className="step" role="group" aria-label="Style of play"><button type="button" aria-label="Previous style" onClick={() => stepArch(-1)}>&lsaquo;</button><button type="button" className="sv" aria-label={`Style: ${ar.name}`} onClick={() => stepArch(1)}>{ar.name}</button><button type="button" aria-label="Next style" onClick={() => stepArch(1)}>&rsaquo;</button></div></div>}
            {ar && <div className="bnote">{ar.desc}</div>}
            <Row l="Build" k="build" />
            {!ar && <div className="bnote">{BUILD_NOTE[a.build]}</div>}
            {frame}
          </>}
          {tab === "look" && <>
            <Row l="Complexion" k="skinTone" />
            <Row l="Face shape" k="faceShape" />
            <Row l="Hair" k="hairStyle" ck="hairColor" />
            <Row l="Facial hair" k="facialHair" ck="facialHairColor" />
            {lookOnly && !short && <Group k="hairStyle" hair />}
          </>}
          {(tab === "gear" || tab === "kit") && <>
            {!lookOnly && <div className="crow"><span className="rl">Uniform</span><span className="sl">Jersey</span><Step k="jerseyColor" col /><span className="sl">Pants</span><Step k="pantsColor" col /></div>}
            <Row l="Headband" k="headband" ck="headbandColor" />
            <Row l="Wristbands" k="wristbands" ck="wristbandColor" />
            <Row l="Gloves" k="gloves" />
            <Row l="Eye black" k="eyeBlack" />
            <Row l="Grill" k="grill" />
            <Row l="Grill fit" k="grillCoverage" />
          </>}
          {(tab === "jewellery" || tab === "kit") && <>
            <Row l="First chain" k="necklace" />
            <Row l="Second chain" k="necklace2" />
            <Row l="Third chain" k="necklace3" />
            <Row l="Pendant" k="pendant" />
            <Row l="Left earring" k="leftEarring" />
            <Row l="Right earring" k="rightEarring" />
          </>}
        </div>
        {footer}
        </Wrap>
      </div>
    );
  }

  return (
    <div className="cc">
      <style>{CSS}</style>
      <div className="workspace">
        <aside className="panel preview">
          <h2 className="heading">PLAYER PREVIEW</h2>
          <div className="playerplate">
            <div className="portrait-wrap"><PlayerSprite app={a} colors={colors} kind="portrait" height={88} /></div>
            <div><div className="plate-name">{a.name}</div><div className="plate-sub">{pos?.label || posKey} · {label("build", a.build)} build{ar ? ` · ${ar.name}` : ""}</div><div className="plate-no">#{a.number}</div></div>
          </div>
          <div className="field" style={lookOnly ? { height: fullH + 12 } : undefined}><PlayerSprite app={a} colors={colors} height={fullH} alt={`${a.name}, full body`} /></div>
          {!lookOnly && <div className="scale-preview"><div className="mini"><PlayerSprite app={a} colors={colors} height={64} /></div><div className="scale-text">Combine-size preview<br /><span style={{ fontWeight: 400 }}>Small-scale sprite rendering</span></div></div>}
          <div className="preview-actions"><button type="button" className="action" onClick={randomize}>Randomize</button><button type="button" className="action" onClick={reset}>{resetLabel}</button></div>
        </aside>
        <div className="config">
          <nav className="tabs" aria-label="Customization sections">{tabs.map(([k, l]) => <button key={k} type="button" aria-current={tab === k ? "page" : undefined} onClick={() => setTab(k)}>{l}</button>)}</nav>
          <div className="panel pane">
            {tab === "player" && <>
              <section className="section"><h2>Player information</h2>
                {nameInputs}
                <F>Position</F>
                {positions}
                {ar && <><F>Style of play</F>
                  <div className="group" role="radiogroup" aria-label="Style of play">{archs.map((x) => <button key={x.id} type="button" role="radio" aria-checked={x.id === ar.id} aria-pressed={x.id === ar.id} className="choice" onClick={() => setArch(x.id)}>{x.name}</button>)}</div>
                  <div className="note">{ar.desc}</div></>}
                <F>Build</F><Group k="build" />
                <div className="note">{BUILD_NOTE[a.build]}</div>
                {frame && <><F>Size and hometown</F><div className="frame">{frame}</div></>}
              </section>
              <section className="section"><h2>Uniform</h2>
                <F>Jersey</F><Group k="jerseyColor" />
                <F>Pants</F><Group k="pantsColor" />
                <div className="note">Your club's colours replace these on draft day.</div>
              </section>
              <section className="section"><h2>Appearance shortcuts</h2>
                <F>Complexion</F><Group k="skinTone" />
                <F>Hairstyle</F><Group k="hairStyle" hair />
              </section>
            </>}
            {tab === "appearance" && <>
              <section className="section"><h2>Face</h2><F>Complexion</F><Group k="skinTone" /><F>Face shape</F><Group k="faceShape" /></section>
              <section className="section"><h2>Hair</h2><Group k="hairStyle" hair /><F>Hair colour</F><Group k="hairColor" /></section>
              <section className="section"><h2>Facial hair</h2><Group k="facialHair" /><F>Facial hair colour</F><Group k="facialHairColor" /></section>
            </>}
            {tab === "equipment" && <section className="section"><h2>On-field equipment</h2>
              <F>Headband</F><Group k="headband" /><F>Headband colour</F><Group k="headbandColor" />
              <F>Wristbands</F><Group k="wristbands" /><F>Wristband colour</F><Group k="wristbandColor" />
              <div className="split"><div><F>Gloves</F><Group k="gloves" /></div><div><F>Eye black</F><Group k="eyeBlack" /></div></div>
            </section>}
            {tab === "jewellery" && <section className="section"><h2>Jewellery</h2>
              <F>First chain</F><Group k="necklace" /><F>Stud preset (legacy)</F><Group k="earrings" />
              <F>Second chain</F><Group k="necklace2" /><F>Third chain</F><Group k="necklace3" />
              <F>Pendant</F><Group k="pendant" />
              <F>Left earring</F><Group k="leftEarring" /><F>Right earring</F><Group k="rightEarring" />
              <F>Grill material</F><Group k="grill" /><F>Grill coverage</F><Group k="grillCoverage" />
            </section>}
          </div>
        </div>
      </div>
    </div>
  );
}
