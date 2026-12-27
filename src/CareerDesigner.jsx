// Career Mode, design your player: the supplied V4.1 character creator, built into the career flow. Its four
// tabs (Player, Appearance, Equipment, Jewellery), its choices and labels, its preview panel (portrait plate,
// full-body sprite, combine-size preview, Randomize and Reset) and its royal blue, gold and cream styling, as
// the creator has them. Two changes for the game: the positions are Career Mode's six, and Save player is the
// flow's own "To the combine" (the design goes into the career save, not a file).
import React, { useState } from "react";
import { CAREER_POS, CAREER_KEYS } from "./career.js";
import { PlayerSpriteRenderer as R, STARTER, appearanceFrom } from "./careerAppearance.js";
import PlayerSprite from "./PlayerSprite.jsx";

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
@media(max-width:740px){.cc .workspace{grid-template-columns:1fr;gap:13px}.cc .preview{position:static;display:grid;grid-template-columns:1fr 1fr;gap:8px;padding:10px}.cc .preview .heading{grid-column:1/-1;margin:0}.cc .playerplate{display:flex;flex-direction:column;align-items:flex-start;margin:0;padding:7px;grid-column:1;grid-row:2}.cc .plate-no{font-size:23px}.cc .field{grid-column:2;grid-row:2;height:265px}.cc .scale-preview{grid-column:1/-1;margin:0}.cc .preview-actions{grid-column:1/-1;margin:0}.cc .tabs button{flex:1;padding:10px 3px;font-size:12px}.cc .pane{padding:13px;min-height:0}.cc .hair-grid{grid-template-columns:repeat(4,minmax(0,1fr))}.cc .split{grid-template-columns:1fr}}
`;

const TABS = [["player", "Player"], ["appearance", "Appearance"], ["equipment", "Equipment"], ["jewellery", "Jewellery"]];

export default function CareerDesigner({ app, setApp, first, setFirst, last, setLast, num, setNum, posKey, setPosKey, wide }) {
  const [tab, setTab] = useState("player");
  const a = appearanceFrom(app);
  const set = (k, v) => setApp((x) => appearanceFrom({ ...x, [k]: v }));
  const Group = ({ k, hair }) => {
    const vs = values(k);
    if (hair) return (
      <div className="hair-grid" role="group" aria-label="Hairstyle">{vs.map((v) => (
        <button key={v} type="button" className="choice" aria-pressed={a[k] === v} title={label(k, v)} onClick={() => set(k, v)}>
          <PlayerSprite app={{ ...a, ...BARE, hairStyle: v }} kind="portrait" height={44} /><span>{label(k, v)}</span>
        </button>))}</div>);
    return (
      <div className="group" role="group" aria-label={k}>{vs.map((v) => PALETTES[k]
        ? <button key={String(v)} type="button" className="choice swatch" aria-pressed={String(a[k]) === String(v)} aria-label={label(k, v)} title={label(k, v)} style={{ "--swatch": PALETTES[k][v] }} onClick={() => set(k, v)} />
        : <button key={String(v)} type="button" className="choice" aria-pressed={String(a[k]) === String(v)} onClick={() => set(k, v)}>{label(k, v)}</button>)}</div>);
  };
  const F = ({ children }) => <span className="fieldlabel">{children}</span>;
  const pos = CAREER_POS[posKey];
  const randomize = () => setApp((x) => { const c = { ...x }; for (const k of RANDOM_KEYS) c[k] = pick(values(k)); return appearanceFrom(c); });
  const reset = () => setApp(() => appearanceFrom({ ...STARTER }));
  const fullH = wide ? 512 : 256;

  return (
    <div className="cc">
      <style>{CSS}</style>
      <div className="workspace">
        <aside className="panel preview">
          <h2 className="heading">PLAYER PREVIEW</h2>
          <div className="playerplate">
            <div className="portrait-wrap"><PlayerSprite app={a} kind="portrait" height={88} /></div>
            <div><div className="plate-name">{a.name}</div><div className="plate-sub">{pos?.label || posKey} · {label("build", a.build)} build</div><div className="plate-no">#{a.number}</div></div>
          </div>
          <div className="field"><PlayerSprite app={a} height={fullH} alt={`${a.name}, full body`} /></div>
          <div className="scale-preview"><div className="mini"><PlayerSprite app={a} height={64} /></div><div className="scale-text">Combine-size preview<br /><span style={{ fontWeight: 400 }}>Small-scale sprite rendering</span></div></div>
          <div className="preview-actions"><button type="button" className="action" onClick={randomize}>Randomize</button><button type="button" className="action" onClick={reset}>Reset</button></div>
        </aside>
        <div className="config">
          <nav className="tabs" aria-label="Customization sections">{TABS.map(([k, l]) => <button key={k} type="button" aria-current={tab === k ? "page" : undefined} onClick={() => setTab(k)}>{l}</button>)}</nav>
          <div className="panel pane">
            {tab === "player" && <>
              <section className="section"><h2>Player information</h2>
                <div className="row3">
                  <label><F>First name</F><input className="input" aria-label="First name" placeholder="First" maxLength={14} value={first} onChange={(e) => setFirst(e.target.value.replace(/[^A-Za-z' .-]/g, ""))} /></label>
                  <label><F>Last name</F><input className="input" aria-label="Last name" placeholder="Last" maxLength={16} value={last} onChange={(e) => setLast(e.target.value.replace(/[^A-Za-z' .-]/g, ""))} /></label>
                  <label><F>Number</F><input className="input" aria-label="Jersey number" inputMode="numeric" maxLength={2} value={num} onChange={(e) => setNum(e.target.value.replace(/\D/g, "").slice(0, 2))} style={{ textAlign: "center" }} /></label>
                </div>
                <F>Position</F>
                <div className="group" role="radiogroup" aria-label="Position">{CAREER_KEYS.map((k) => <button key={k} type="button" role="radio" aria-checked={k === posKey} aria-pressed={k === posKey} className="choice pos" onClick={() => setPosKey(k)}><b>{k}</b><span>{CAREER_POS[k].label}</span></button>)}</div>
                <F>Build</F><Group k="build" />
                <div className="note">{BUILD_NOTE[a.build]}</div>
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
