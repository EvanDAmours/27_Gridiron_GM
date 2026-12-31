// Career Mode, design your player. A numbered path (Player, Face, Gear, Bling) leads through the choices; each
// look step lists its items as chips and shows every option of the chosen one at once, as a tile drawn on him,
// so nothing hides behind arrows. The preview (portrait and full body, Randomize, Reset) stays in view. A phone
// and a desktop each get their own layout, both on one screen with no scrolling.
import { styles as STYLES, names as MOVES } from "./gestures38.js";
import React, { useCallback, useEffect, useRef, useState } from "react";
import { CAREER_POS, CAREER_KEYS } from "./career.js";
import { PlayerSpriteRenderer as R, STARTER, appearanceFrom } from "./careerAppearance.js";
import Sparkles from "./Sparkles.jsx";
import { creatorURL, creatorGems } from "./creatorSprite.js";
import { options as V26, EQUIPMENT_COLORS as V26_EQ } from "./v26/appearance.js";
import { ARCHETYPES, archetypeOf } from "./careerIdentity.js";
import { BODY, HOMETOWNS, htText, bodyNote, homeClubs } from "./careerBody.js";
import { PA_LABELS } from "./ui.jsx";

// ---- the creator's labels ----
const LABELS = { darkBrown: "Dark brown", detroit: "Honolulu blue", royal: "Royal blue", none: "None", on: "On", shaved: "Shaved", "short-fade": "Short fade", "buzz-cut": "Buzz cut", "crew-cut": "Crew cut", "curly-top": "Curly top", "side-part": "Side part", "diamond-left": "Left stud", "diamond-right": "Right stud", "diamond-pair": "Both studs", diamond: "Diamond chain", silver: "Silver", tennis: "Diamond tennis", cuban: "Iced Cuban", "gold-cuban": "Gold Cuban", rope: "Gold rope", "gold-tennis": "Gold tennis", round: "Round diamond", princess: "Princess-cut diamond", hoop: "Diamond hoop", cross: "Cross", false: "Off", true: "On" };
const label = (k, v) => v === "legacy" ? "Use stud preset" : k === "pendant" && v === "diamond" ? "Diamond pendant" : k === "facialHair" && v === "none" ? "Clean shaven" : k === "build" && v === "balanced" ? "Balanced" : (LABELS[v] || String(v).replaceAll("-", " ").replace(/^./, (s) => s.toUpperCase()));
// (gear colours: the field renderer's full set; "team" is his club's colour, "original" the kit's own)
const GEAR_SW = { team: "linear-gradient(135deg,#1d48c8 50%,#ffbf13 50%)", original: "repeating-linear-gradient(135deg,#f4f4f0 0 6px,#ced1cc 6px 12px)", ...V26_EQ };
const PALETTES = { skinTone: R.palettes.SKIN_TONES, hairColor: R.palettes.HAIR_COLORS, facialHairColor: R.palettes.HAIR_COLORS, jerseyColor: R.palettes.JERSEY_COLORS, pantsColor: R.palettes.PANTS_COLORS, headbandColor: { ...V26_EQ, ...R.palettes.EQUIPMENT_COLORS } };
for (const k of ["wristbandColor", "armBandColor", "armSleeveColorLeft", "armSleeveColorRight", "elbowBandColor", "legSleeveColor", "sockColor", "cleatColor", "towelColor", "handWarmerColor"]) PALETTES[k] = GEAR_SW;
const values = (k) => k === "eyeBlack" ? [false, true] : k === "headband" ? ["none", "on"] : R.options[k] || V26[k];
const RANDOM_KEYS = ["build", "skinTone", "faceShape", "hairStyle", "hairColor", "facialHair", "facialHairColor", "headband", "headbandColor", "wristbands", "wristbandColor", "necklace", "necklace2", "necklace3", "pendant", "earrings", "leftEarring", "rightEarring", "grill", "grillCoverage", "gloves", "eyeBlack"];
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const BARE = { headband: "none", facialHair: "none", necklace: "none", necklace2: "none", necklace3: "none", earrings: "none", leftEarring: "none", rightEarring: "none", grill: "none", pendant: "none" }; // (a hairstyle tile shows the hair alone)
// (choices that show on his bare head: picking one takes the preview's helmet off so you can see it)
const BARE_HEAD = new Set(["hairStyle", "hairColor", "leftEarring", "rightEarring", "earrings", "headband", "facialHair", "facialHairColor", "grill", "grillCoverage", "faceShape", "skinTone", "eyeBlack"]);
const BUILD_NOTE = { lean: "Lighter: quicker in the forty and the cone drill, fewer reps on the bench.", balanced: "A bit of everything.", power: "Heavier: more reps on the bench, a step slower in the forty." };


// ---- the choices, by step. Each category lists every option as a tile drawn on him (his face for the head,
// the hair alone for hair and beards, his whole body for build, gloves and wristbands, a swatch for a colour),
// zoomed onto the part that changes (`f`: that part's height on the picture, 0 at the top, 1 at the bottom).
// `hide`: a colour or fit that means nothing while its item is off (no headband, no grill) is not offered. ----
const optList = (k) => values(k).filter((v) => v !== "legacy");
const FACE = [
  { k: "skinTone", f: 0.38, l: "Skin", thumb: "face" },
  { k: "faceShape", f: 0.38, l: "Face shape", thumb: "bare" },
  { k: "hairStyle", f: 0.22, l: "Hair", thumb: "bare" },
  { k: "hairColor", l: "Hair colour", thumb: "swatch" },
  { k: "facialHair", f: 0.5, l: "Facial hair", thumb: "bare" },
  { k: "facialHairColor", l: "Beard colour", thumb: "swatch", hide: (a) => a.facialHair === "none" },
];
const GEAR = [
  { k: "headband", f: 0.25, l: "Headband", thumb: "face", opts: (a) => [{ v: "none", patch: { headband: "none" }, label: "None", sel: a.headband === "none" }, ...Object.keys(R.palettes.EQUIPMENT_COLORS).map((c) => ({ v: c, patch: { headband: "on", headbandColor: c }, label: label("headbandColor", c), sel: a.headband !== "none" && a.headbandColor === c }))] },
  { k: "gloves", f: 0.54, l: "Gloves", thumb: "body" },
  { k: "eyeBlack", f: 0.38, l: "Eye black", thumb: "face" },
  // (in the helmet: his tiles show it on, and picking one puts the preview's helmet on)
  { k: "visor", f: 0.25, l: "Visor", thumb: "face", helmet: true },
  { k: "mouthguard", f: 0.33, l: "Mouthguard", thumb: "face", helmet: true },
  { k: "jerseyColor", l: "Jersey", thumb: "swatch", career: true, note: "Your club's colours replace these on draft day." },
  { k: "pantsColor", l: "Pants", thumb: "swatch", career: true, note: "Your club's colours replace these on draft day." },
];
// sleeves, bands, socks, cleats and the rest of what he wears on the field (each shows on his game frames)
const off = (k) => (a) => !a[k] || a[k] === "none";
const KIT = [
  { k: "wristbands", f: 0.52, l: "Wristbands", s: "Wrist", thumb: "body" },
  { k: "wristbandColor", l: "Wrist colour", s: "Wrist col.", thumb: "swatch", hide: off("wristbands") },
  { k: "armBands", f: 0.4, l: "Arm bands", s: "Bands", thumb: "body" },
  { k: "armBandColor", l: "Band colour", s: "Band col.", thumb: "swatch", hide: off("armBands") },
  { k: "armSleeveLeft", f: 0.44, l: "Left sleeve", s: "L sleeve", thumb: "body" },
  { k: "armSleeveColorLeft", l: "Left sleeve colour", s: "L sl. col.", thumb: "swatch", hide: off("armSleeveLeft") },
  { k: "armSleeveRight", f: 0.44, l: "Right sleeve", s: "R sleeve", thumb: "body" },
  { k: "armSleeveColorRight", l: "Right sleeve colour", s: "R sl. col.", thumb: "swatch", hide: off("armSleeveRight") },
  { k: "elbowBands", f: 0.46, l: "Elbow bands", s: "Elbow", thumb: "body" },
  { k: "elbowBandColor", l: "Elbow colour", s: "Elbow col.", thumb: "swatch", hide: off("elbowBands") },
  { k: "legSleeves", f: 0.74, l: "Leg sleeves", s: "Legs", thumb: "body" },
  { k: "legSleeveColor", l: "Leg sleeve colour", s: "Leg col.", thumb: "swatch", hide: off("legSleeves") },
  { k: "sockLength", f: 0.86, l: "Socks", thumb: "body" },
  { k: "sockColor", l: "Sock colour", s: "Sock col.", thumb: "swatch" },
  { k: "cleatColor", l: "Cleats", thumb: "swatch" },
  { k: "towel", f: 0.6, l: "Towel", thumb: "body" },
  { k: "towelColor", l: "Towel colour", s: "Towel col.", thumb: "swatch", hide: off("towel") },
  { k: "handWarmer", f: 0.58, l: "Hand warmer", s: "Warmer", thumb: "body" },
  { k: "handWarmerColor", l: "Warmer colour", s: "Warm. col.", thumb: "swatch", hide: off("handWarmer") },
];
const BLING = [
  { k: "necklace", f: 0.6, l: "Chain 1", thumb: "face" },
  { k: "necklace2", f: 0.6, l: "Chain 2", thumb: "face" },
  { k: "necklace3", f: 0.6, l: "Chain 3", thumb: "face" },
  { k: "pendant", f: 0.68, l: "Pendant", thumb: "face" },
  { k: "leftEarring", f: 0.43, l: "Left ear", thumb: "face" },
  { k: "rightEarring", f: 0.43, l: "Right ear", thumb: "face" },
  { k: "grill", f: 0.49, l: "Grill", thumb: "face" },
  { k: "grillCoverage", f: 0.49, l: "Grill fit", thumb: "face", hide: (a) => a.grill === "none" },
  { k: "fieldJewellery", f: 0.6, l: "Bling on field", thumb: "body" },
];
// his personality: the celebrations he picks (gestures38.js): one move on a first down, one on a touchdown
const STYLE_SAYS = { Steady: "Calm and classy", Leader: "Fires up the team", Showboat: "All eyes on him", Spark: "Pure energy" };
BLING.push({ k: "personality", l: "Celebrations", thumb: "text", opts: (a) => Object.keys(STYLES).map((s) => ({ v: s, patch: { personality: s }, label: s, sel: (a.personality || "Leader") === s, sub: [STYLE_SAYS[s], "1st down: " + MOVES[STYLES[s][0]], "TD: " + MOVES[STYLES[s][1]]] })) });
const SECTIONS = [{ id: "player", n: "Player" }, { id: "face", n: "Face", cats: FACE }, { id: "gear", n: "Gear", cats: GEAR }, { id: "kit", n: "Kit", cats: KIT }, { id: "bling", n: "Bling", cats: BLING }];
const optsOf = (c, a) => c.opts ? c.opts(a) : optList(c.k).map((v) => ({ v, patch: { [c.k]: v }, label: label(c.k, v), sel: String(a[c.k]) === String(v) }));
// columns for n tiles: a phone held upright, a phone on its side, a desktop
const colsFor = (n, mode) => mode === "phone" ? (n <= 3 ? n : n === 4 ? 2 : n <= 9 ? 3 : 4) : mode === "land" ? (n <= 7 ? n : n <= 8 ? 4 : n <= 10 ? 5 : 7) : (n <= 4 ? n : n <= 6 ? 3 : n <= 8 ? 4 : 5);

// ---- the creator's styling (retro: royal blue, gold, cream, hard borders and shadows) ----
const CSS = `
.cc{--blue:#1d48c8;--navy:#102b79;--border:#0d1731;--gold:#ffbf13;--paper:#f4f4f0;--rule:#ced1cc;--dark:#171e26;color:var(--dark);font-family:Arial,Helvetica,sans-serif;font-size:14px;display:flex;min-height:0}
.cc *{box-sizing:border-box}.cc button,.cc input{font:inherit}.cc button{cursor:pointer}.cc.cc button{min-height:0}
.cc button:focus-visible,.cc input:focus-visible{outline:3px solid #e79600;outline-offset:2px}
.cc .panel{border:3px solid var(--border);background:var(--paper);box-shadow:5px 5px 0 #0f2d85}
.cc .plate-name{font-size:19px;font-weight:900;line-height:1.05;word-break:break-word}
.cc .plate-sub{font-size:12px;color:#5a5b55;margin-top:4px}
.cc .plate-no{font-size:28px;color:#a87c00;font-weight:900;line-height:1}
.cc .action{border:2px solid var(--border);border-bottom-width:4px;padding:9px 10px;font-weight:900;color:#fff;background:#2048aa;border-radius:0}
.cc .action:hover{filter:brightness(1.08)}
.cc .lbl{font-size:11px;font-weight:900;letter-spacing:.6px;text-transform:uppercase;color:#183e8f;margin:2px 0 4px}
.cc .row3{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr) 64px;gap:8px}
.cc .row3 label{min-width:0}
.cc .fieldlabel{display:block;margin:0 0 4px;font-size:11px;font-weight:900;letter-spacing:.6px;text-transform:uppercase;color:#183e8f}
.cc .input{width:100%;border:2px solid #8b97a8;background:white;padding:6px 9px;height:38px;border-radius:0;font-weight:800;min-width:0;font-size:15px}
.cc .choice{background:#e7ebf1;border:2px solid #acb8c5;padding:6px 8px;font-size:12.5px;font-weight:800;border-radius:0;color:#212c3e;min-height:36px;line-height:1.15}
.cc .choice[aria-pressed=true]{background:var(--blue);color:white;border-color:var(--border);box-shadow:inset 0 -4px var(--gold)}
.cc .posrow{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:4px}
.cc .posrow .choice{padding:4px 2px;display:flex;flex-direction:column;align-items:center;justify-content:center}
.cc .posrow .choice b{font-size:16px}.cc .posrow .choice span{font-size:10px;font-weight:700;opacity:.85}
.cc .trio{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:4px}
.cc .bnote{font-size:11.5px;color:#4f575b;line-height:1.3}
.cc .crow{display:flex;align-items:center;gap:6px;min-height:36px}
.cc .crow>.rl{width:46px;flex:none;font-size:11px;font-weight:900;letter-spacing:.6px;text-transform:uppercase;color:#183e8f}
.cc .step{flex:1;min-width:0;display:flex;align-items:stretch;height:36px;border:2px solid #acb8c5;background:#e7ebf1}
.cc .step button{border:0;background:var(--blue);color:#fff;width:30px;flex:none;font-size:18px;font-weight:900;line-height:1;padding:0;border-radius:0}
.cc .step button:disabled{background:#9aa5b8;cursor:default}
.cc .step .sv{flex:1;min-width:0;border:0;background:transparent;color:#212c3e;font-size:12.5px;font-weight:800;display:flex;align-items:center;justify-content:center;padding:0 4px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
/* the numbered path through the creator */
.cc .steps{display:grid;gap:4px}
.cc .steps button{display:flex;align-items:center;justify-content:center;gap:6px;border:2px solid var(--border);border-radius:0;background:#7eabd2;color:#182c46;font-weight:900;font-size:12px;letter-spacing:.5px;text-transform:uppercase;min-height:36px;padding:3px 4px}
.cc .steps button b{display:inline-grid;place-items:center;width:20px;height:20px;background:#182c46;color:#fff;font-size:12px;flex:none}
.cc .steps button[aria-current]{background:var(--paper);color:var(--dark);box-shadow:inset 0 -4px var(--gold)}
.cc .steps button[aria-current] b{background:var(--gold);color:#3a2200}
/* category chips, then every option of the chosen one as tiles */
.cc .chips{display:grid;gap:4px}
.cc .chips button{border:2px solid #acb8c5;background:#e7ebf1;color:#212c3e;border-radius:0;font-weight:800;font-size:11.5px;min-height:30px;padding:2px 3px;line-height:1.1}
.cc .chips button[aria-current]{background:#182c46;color:#fff;border-color:var(--border);box-shadow:inset 0 -3px var(--gold)}
.cc .ohead{display:flex;align-items:baseline;gap:8px;font-size:12px;line-height:1.2}
.cc .ohead b{font-size:12px;letter-spacing:.6px;text-transform:uppercase;color:#183e8f;flex:none}
.cc .ohead .on{font-weight:800;color:#212c3e;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}
.cc .ohead i{margin-left:auto;font-style:normal;color:#5f676b;font-weight:700;flex:none}
.cc .grid{display:grid;gap:5px;flex:1;min-height:0}
.cc .tile{display:flex;flex-direction:column;min-width:0;min-height:0;padding:3px;gap:2px;border:2px solid #acb8c5;background:#e7ebf1;border-radius:0;color:#212c3e}
.cc .tile[aria-pressed=true]{background:var(--blue);border-color:var(--gold);color:#fff;box-shadow:0 0 0 2px var(--border)}
.cc .tile .th{flex:1;min-height:0;position:relative;display:block;overflow:hidden;background:#0877b4;border:1px solid #182c46}
.cc .tile .th.body{background:#123ca7}.cc .tile .th.swatch{background:transparent;border:0}
.cc .tile .th.txt{display:flex;flex-direction:column;justify-content:center;gap:.35em;padding:0 .55em;background:#102b79;color:#fff;text-align:left;font-size:11.5px}
.cc .tile .th.txt .tx{font-size:1em;font-weight:800;line-height:1.15;overflow-wrap:break-word}.cc .tile .th.txt .say{color:#ffd166;font-size:1.08em}
.cc .tile .th img{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;image-rendering:pixelated}
.cc .tile .th .sw{position:absolute;inset:4px;border:3px solid #fff;box-shadow:0 0 0 2px #182c46}
.cc .tile .tl{flex:none;height:2.3em;display:flex;align-items:center;justify-content:center;text-align:center;font-size:11px;font-weight:800;line-height:1.1}
/* ---- a phone ---- */
.cc.compact{flex-direction:column;flex:1}
.cc.compact .strip{display:flex;gap:8px;align-items:stretch;padding:7px;border:3px solid var(--border);background:var(--paper);box-shadow:4px 4px 0 #0f2d85;flex:none}
.cc.compact .pbox{background:#0877b4;border:2px solid #182c46;flex:none;display:flex;align-items:flex-end;justify-content:center;overflow:hidden}
.cc.compact .bbox{background:#123ca7;border:2px solid #122a61;flex:none;display:flex;align-items:center;justify-content:center;overflow:hidden}
.cc.compact .side{flex:1;min-width:0;display:flex;flex-direction:column;gap:4px}
.cc.compact .side .plate-name{font-size:15px}.cc.compact .side .plate-sub{font-size:11px;margin:0}.cc.compact .side .plate-no{font-size:20px}
.cc.compact .side .acts{display:flex;flex-direction:column;gap:5px;margin-top:auto}
.side .norow{display:flex;align-items:center;justify-content:space-between;gap:6px}
.side .norow .helm{padding:4px 6px;font-size:11px;white-space:nowrap}
.cc.compact .side .action{padding:6px 4px;font-size:12px}
.cc.compact .steps{grid-template-columns:repeat(var(--n),minmax(0,1fr));margin-top:8px;flex:none}
.cc.compact:not(.land) .steps.five button{font-size:10.5px;gap:4px;letter-spacing:.2px;padding:3px 2px}.cc.compact:not(.land) .steps.five button b{width:17px;height:17px;font-size:11px}
.cc.compact .cpane{flex:1;min-height:0;margin-top:6px;padding:7px;border:3px solid var(--border);background:var(--paper);display:flex;flex-direction:column;gap:6px;overflow:hidden}
.cc.compact .chips{grid-template-columns:repeat(var(--c),minmax(0,1fr));flex:none}
.cc.compact .builds{flex:1;min-height:70px;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:5px}
.cc.compact.tiny .steps button,.cc.compact.tiny .choice,.cc.compact.tiny .crow,.cc.compact.tiny .step{min-height:30px;height:30px}.cc.compact.tiny .trio .choice{height:auto;min-height:34px;font-size:11.5px}
.cc.compact.tiny .input{height:32px}.cc.compact.tiny .cpane{gap:4px;padding:5px}
.cc.compact.tiny:not(.land) .strip{padding:5px}.cc.compact.tiny:not(.land) .side{gap:2px}.cc.compact.tiny:not(.land) .side .plate-sub{display:none}.cc.compact.tiny:not(.land) .side .plate-no{font-size:16px}.cc.compact.tiny:not(.land) .side .acts{flex-direction:row}.cc.compact.tiny:not(.land) .side .action{flex:1;padding:5px 2px}
.cc.compact.tiny:not(.land) .steps.five button{font-size:10px;letter-spacing:0;gap:3px}.cc.compact.tiny:not(.land) .steps.five button b{display:none}.cc.compact.tiny .lbl,.cc.compact.tiny .fieldlabel{margin:0 0 2px}.cc.compact.tiny .psec{gap:3px}.cc.compact.tiny .chips button{min-height:26px}.cc.compact.tiny .bnote{font-size:11px;line-height:1.2}
.cc.compact.land{flex-direction:row;gap:8px}
.cc.compact.land .strip{flex-direction:row;flex-wrap:wrap;align-content:flex-start;width:200px;flex:none}
.cc.compact.land .side{flex:1 1 100%}.cc.compact.land .side .acts{flex-direction:row}.cc.compact.land .side .action{flex:1}
.cc.compact.land .rcol{flex:1;min-width:0;min-height:0;display:flex;flex-direction:column}
.cc.compact.land .steps{margin-top:0}.cc.compact.land .steps button{min-height:30px}
.cc.compact.land .cpane{gap:4px;padding:5px}.cc.compact.land .chips button{min-height:26px}
.cc.compact.land .psec{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:4px 10px;flex:1;min-height:0}
.cc.compact.land .psec>.pl,.cc.compact.land .psec>.pr{display:flex;flex-direction:column;gap:4px;min-height:0}
.cc.compact .psec{display:flex;flex-direction:column;gap:5px;flex:1;min-height:0}
.cc .psec .bnote,.cc .psec .crow,.cc .psec .lbl,.cc .psec .row3,.cc .psec .posrow,.cc .psec .trio{flex:none}
.cc.compact .psec>.pl,.cc.compact .psec>.pr{display:contents}
.cc.compact.land .psec>.pl,.cc.compact.land .psec>.pr{display:flex}
.cc.compact.land .psec .builds{min-height:0}
/* ---- a desktop ---- */
.cc.desk{flex:1;flex-direction:column}
.cc.desk .workspace{display:grid;grid-template-columns:300px minmax(0,1fr);gap:16px;flex:1;min-height:0;max-height:780px}
.cc.desk .preview{padding:12px;display:flex;flex-direction:column;gap:10px;min-height:0}
.cc.desk .playerplate{border:2px solid #b99b43;background:#faf7df;padding:8px;display:flex;align-items:center;gap:10px;flex:none}
.cc.desk .portrait-wrap{background:#0877b4;border:2px solid #182c46;width:88px;height:88px;flex:none;display:flex;align-items:flex-end;justify-content:center;overflow:hidden}
.cc.desk .field{flex:1;min-height:0;position:relative;border:3px solid #122a61;background:#123ca7;display:grid;place-items:center;overflow:hidden}
.cc.desk .field img{filter:drop-shadow(3px 3px #091d59)}
.cc.desk .preview-actions{display:grid;grid-template-columns:1fr 1fr;gap:7px;flex:none}
.cc.desk .preview-actions .helm{grid-column:1/-1}
.cc.desk .config{display:flex;flex-direction:column;min-width:0;min-height:0}
.cc.desk .steps{grid-template-columns:repeat(var(--n),minmax(0,1fr));flex:none}
.cc.desk .steps button{font-size:14px;min-height:44px}.cc.desk .steps button b{width:24px;height:24px;font-size:14px}
.cc.desk .pane{flex:1;min-height:0;margin-top:8px;padding:14px 16px;display:flex;flex-direction:column}
.cc.desk .pick{display:grid;grid-template-columns:200px minmax(0,1fr);gap:14px;flex:1;min-height:0}
.cc.desk .catlist{display:flex;flex-direction:column;gap:4px;min-height:0}
.cc.desk .catlist button{display:flex;flex-direction:column;align-items:flex-start;text-align:left;border:2px solid #acb8c5;background:#e7ebf1;border-radius:0;padding:5px 12px;color:#212c3e;flex:1;min-height:0;justify-content:center;gap:2px}
.cc.desk .catlist button b{font-size:14px}.cc.desk .catlist button span{font-size:12.5px;color:#4f575b;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%}
.cc.desk .catlist button[aria-current]{background:#182c46;color:#fff;border-color:var(--border);box-shadow:inset 5px 0 var(--gold)}.cc.desk .catlist button[aria-current] span{color:#cfe0ff}
.cc.desk .opane{display:flex;flex-direction:column;gap:8px;min-height:0}
.cc.desk .ohead{font-size:14px}.cc.desk .ohead b{font-size:14px}
.cc.desk .grid{gap:8px}
.cc.desk .tile{padding:5px;gap:4px}.cc.desk .tile .tl{font-size:13px}
.cc .tile.one .tl{height:1.4em;white-space:nowrap}
.cc .tile.cap{position:relative;padding:2px;gap:0}.cc .tile.cap .tl{position:absolute;left:3px;right:3px;bottom:3px;height:16px;font-size:10px;white-space:nowrap;background:rgba(13,23,49,.85);color:#fff}.cc .tile.cap[aria-pressed=true] .tl{background:var(--gold);color:#3a2200}
.cc.desk .psec{display:grid;grid-template-columns:minmax(0,1.1fr) minmax(0,1fr);gap:18px;flex:1;min-height:0}
.cc.desk .psec>.pl,.cc.desk .psec>.pr{display:flex;flex-direction:column;gap:7px;min-height:0}
.cc.desk .builds{flex:1;min-height:0;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}
.cc.desk .posrow .choice{min-height:50px}
.cc.desk .trio .choice{min-height:44px}
.cc.desk .foot{flex:none;margin-top:12px}
`;

// lookOnly: a career under way, his look changed in the locker room. No name, number, position, style, build
// or uniform (all set once the career starts; his club's colours dress him, shown in `colors`); Randomize
// leaves his build alone, and Reset goes back to the look he came in with (`resetTo`).
// footer: a node, or a function given { next: { label, go } | null, toPlayer } so the screen's own buttons can
// walk the player through the steps ("Next: Face") before the last step's real action.
export default function CareerDesigner({ app, setApp, first, setFirst, last, setLast, num, setNum, posKey, setPosKey, arch, setArch = () => {}, body = null, setBody = null, onRandomize = null, compact = false, short = false, footer = null, lookOnly = false, colors = null, team = null, resetTo = null, land = false }) {
  // (a short phone or one on its side: who he is and his body are two steps, so each fits its box)
  const split = compact && !lookOnly && (land || !!short);
  const secs = (lookOnly ? SECTIONS.slice(1) : split ? [SECTIONS[0], { id: "body", n: "Body" }, ...SECTIONS.slice(1)] : SECTIONS).map((s) => s.cats ? { ...s, cats: s.cats.filter((c) => !(lookOnly && c.career)) } : s);
  const [sec, setSec] = useState(secs[0].id);
  const [catOf, setCatOf] = useState({});
  const a = { visor: "none", mouthguard: "none", ...appearanceFrom(app) }; /* (a look saved before the helmet gear had neither) */
  // Helmet on/off: a look at him as he takes the field, in this preview only (his saved look is the same either way)
  const [helmet, setHelmet] = useState(false);
  /* (called as a function, not a component, so the picture and its twinkle aren't remounted on every change) */
  const pro = ({ kind = "full", height, alt = "" }) => {
    const url = creatorURL(a, colors, kind, helmet, team); if (!url) return null;
    const w0 = kind === "portrait" ? 88 : 128, h0 = kind === "portrait" ? 88 : 256, w = Math.round((height * w0) / h0);
    return <span style={{ position: "relative", display: "block", flex: "none", width: w, height }}><img src={url} alt={alt} draggable="false" width={w} height={height} style={{ display: "block", imageRendering: "pixelated" }} /><Sparkles gems={creatorGems(a, colors, kind, helmet, team)} px={height / h0} /></span>;
  };
  const helmBtn = <button type="button" className="action helm" aria-pressed={helmet} onClick={() => setHelmet((h) => !h)}>{helmet ? "Helmet on" : "Helmet off"}</button>;
  const set = (patch) => setApp((x) => appearanceFrom({ ...x, ...patch }));
  const pos = CAREER_POS[posKey];
  // Randomize: the look and the build, and (from the career flow) his name, number and style of play too
  const randomize = () => { setApp((x) => { const c = { ...x }; for (const k of RANDOM_KEYS) if (!(lookOnly && k === "build")) c[k] = pick(values(k)); return appearanceFrom(c); }); onRandomize?.(); };
  const archs = ARCHETYPES[posKey] || [], ar = archetypeOf(posKey, arch);
  const reset = () => setApp(() => appearanceFrom(resetTo ? { ...resetTo } : { ...STARTER }));
  const resetLabel = resetTo ? "Undo" : "Reset";
  const idx = Math.max(0, secs.findIndex((s) => s.id === sec)), S = secs[idx];
  const nav = { next: idx < secs.length - 1 ? { label: `Next: ${secs[idx + 1].n}`, go: () => setSec(secs[idx + 1].id) } : null, toPlayer: () => setSec("player") };
  const foot = typeof footer === "function" ? footer(nav) : footer;
  const mode = compact ? (land ? "land" : "phone") : "desk";
  // (the desktop's full-body box: the sprite drawn to fit it, whole pixels kept by the renderer's nearest-neighbour)
  const fieldRef = useRef(null), [box, setBox] = useState([0, 0]);
  useEffect(() => {
    const el = fieldRef.current; if (!el || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(() => setBox([el.clientWidth, el.clientHeight])); ro.observe(el);
    return () => ro.disconnect();
  }, [compact]);

  const F = ({ children }) => <span className="fieldlabel">{children}</span>;
  const nameInputs = (
    <div className="row3">
      <label><F>First name</F><input className="input" aria-label="First name" placeholder="First" maxLength={14} value={first} onChange={(e) => setFirst(e.target.value.replace(/[^A-Za-z' .-]/g, ""))} /></label>
      <label><F>Last name</F><input className="input" aria-label="Last name" placeholder="Last" maxLength={16} value={last} onChange={(e) => setLast(e.target.value.replace(/[^A-Za-z' .-]/g, ""))} /></label>
      <label><F>Number</F><input className="input" aria-label="Jersey number" inputMode="numeric" maxLength={2} value={num} onChange={(e) => setNum(e.target.value.replace(/\D/g, "").slice(0, 2))} style={{ textAlign: "center" }} /></label>
    </div>);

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
  const homeTo = (d) => setB(() => ({ home: HOMETOWNS[(homeI + d + HOMETOWNS.length) % HOMETOWNS.length][0] }));
  const frame = body && setBody && <>
    <div className="crow"><span className="rl">Size</span><Num label="ht" val={body.ht} lo={B.ht[0]} hi={B.ht[1]} d={1} text={htText(body.ht)} /><Num label="wt" val={body.wt} lo={B.wt[0]} hi={B.wt[1]} d={5} text={`${body.wt} lb`} /></div>
    <div className="crow"><span className="rl">From</span>
      <div className="step" role="group" aria-label="Hometown"><button type="button" aria-label="Previous hometown" onClick={() => homeTo(-1)}>&lsaquo;</button><button type="button" className="sv" aria-label={`Hometown: ${body.home}`} onClick={() => homeTo(1)}>{body.home}</button><button type="button" aria-label="Next hometown" onClick={() => homeTo(1)}>&rsaquo;</button></div></div>
    <div className="bnote">{bodyNote(posKey, body.ht, body.wt, PA_LABELS)}{homeClubs(body.home).length ? " A club from his home state makes him the hometown kid." : ""}</div>
  </>;

  // ---- an option tile: the choice drawn on him, its name under it ----
  // the grid's box, measured, so the columns give the biggest pictures that fit and each crop can be exact
  const [gbox, setGbox] = useState([0, 0]), roRef = useRef(null);
  const gridRef = useCallback((el) => {
    roRef.current?.disconnect(); roRef.current = null;
    if (!el || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(() => setGbox((b) => (b[0] === el.clientWidth && b[1] === el.clientHeight ? b : [el.clientWidth, el.clientHeight]))); ro.observe(el); roRef.current = ro;
  }, []);
  const GAP = mode === "desk" ? 8 : 5, PAD = mode === "desk" ? 14 : 12, FONT = mode === "desk" ? 13 : 11;
  const layout = (n, list = []) => {
    const [w, h] = gbox, word = Math.max(4, ...list.flatMap((o) => String(o.label).split(" ").map((s) => s.length)));
    if (!w || !h) { const cols = colsFor(n, mode); return { cols, rows: Math.ceil(n / cols), one: mode === "desk" }; }
    const long = Math.max(4, ...list.map((o) => String(o.label).length));
    let best = null, fall = null;
    for (let cols = 1; cols <= n; cols++) {
      const rows = Math.ceil(n / cols), tw = (w - GAP * (cols - 1)) / cols, th = (h - GAP * (rows - 1)) / rows;
      if (tw < word * FONT * 0.64 + 10) continue; /* (every word of every name fits whole) */
      const one = tw >= long * FONT * 0.62 + 12, lab = FONT * (one ? 1.4 : 2.3) + 4; /* (a name that fits goes on one line) */
      const pw = tw - PAD, ph = th - PAD - lab, empty = cols * rows - n;
      const L = { cols, rows, one, pw, ph, score: Math.min(pw, ph * 1.4) - empty * 3 };
      if (!fall || ph > fall.ph) fall = L;
      if (pw >= 20 && ph >= 16 && (!best || L.score > best.score)) best = L;
    }
    let capFall = null;
    if (!best) for (let cols = 1; cols <= n; cols++) { /* too tight for names under the pictures: the name rides on the picture as a caption bar */
      const rows = Math.ceil(n / cols), tw = (w - GAP * (cols - 1)) / cols, th = (h - GAP * (rows - 1)) / rows;
      if (tw < long * 10 * 0.6 + 12) continue;
      const pw = tw - 8, ph = th - 8, L = { cols, rows, cap: 16, pw, ph, score: Math.min(pw, (ph - 16) * 1.4) - (cols * rows - n) * 3 };
      if (ph >= 30 && (!best || L.score > best.score)) best = L;
      if (!capFall || L.score > capFall.score) capFall = L;
    }
    return best || capFall || fall || { cols: colsFor(n, mode), rows: Math.ceil(n / colsFor(n, mode)), one: false };
  };
  // ---- an option tile: the choice drawn on him, its name under it ----
  const tile = (c, o, L) => {
    let th;
    if (c.thumb === "swatch") th = <span className="th swatch"><span className="sw" style={{ background: PALETTES[c.k][o.v] }} /></span>;
    else if (c.thumb === "text") th = <span className="th txt" style={L?.pw ? { fontSize: Math.round(Math.max(11.5, Math.min(L.pw * 0.068, (L.ph - (L.cap || 0)) * 0.1, 21))) } : undefined}>{(o.sub || []).map((s, i) => <span key={i} className={i ? "tx" : "tx say"}>{s}</span>)}</span>;
    else {
      const kind = c.thumb === "body" ? "full" : "portrait", src = creatorURL(c.thumb === "bare" ? { ...a, ...BARE, ...o.patch } : { ...a, ...o.patch }, colors, kind, !!c.helmet, team);
      let st;
      if (c.f != null && L?.pw) {
        /* zoom between a fit and a fill (at most 2.5x the fit), then slide the picture so the part that changes sits in the middle */
        const iw = 1, ih = kind === "full" ? 2 : 1, k = Math.min(Math.max(L.pw / iw, L.ph / ih), Math.min(L.pw / iw, L.ph / ih) * 2.5);
        const vis = L.ph - (L.cap || 0), W = iw * k, H = ih * k, top = H <= L.ph ? (L.ph - H) / 2 : Math.min(0, Math.max(L.ph - H, vis / 2 - c.f * H));
        st = { inset: "auto", left: (L.pw - W) / 2, top, width: W, height: H, objectFit: "fill" };
      }
      th = <span className={kind === "full" ? "th body" : "th"}><img src={src} alt="" draggable="false" style={st} /></span>;
    }
    return <button key={String(o.v)} type="button" className={L?.cap ? "tile cap" : L?.one ? "tile one" : "tile"} aria-pressed={!!o.sel} aria-label={`${c.l}: ${o.label}`} onClick={() => { set(o.patch); if (c.helmet) setHelmet(true); else if (BARE_HEAD.has(c.k)) setHelmet(false); }}>{th}<span className="tl">{o.label}</span></button>;
  };
  const grid = (c, list) => {
    const L = layout(list.length, list);
    return <div className="grid" ref={gridRef} role="group" aria-label={c.l} style={{ gridTemplateColumns: `repeat(${L.cols},minmax(0,1fr))`, gridTemplateRows: `repeat(${L.rows},minmax(0,1fr))` }}>{list.map((o) => tile(c, o, L))}</div>;
  };

  // ---- the player step: who he is, how he plays, his frame ----
  const builds = <div className="builds" role="group" aria-label="Build">{optList("build").map((v) => tile({ k: "build", l: "Build", thumb: "body" }, { v, patch: { build: v }, label: label("build", v), sel: a.build === v }, { one: true }))}</div>;
  const posBlock = <div><div className="lbl">Position</div>
          <div className="posrow" role="radiogroup" aria-label="Position">{CAREER_KEYS.map((k) => <button key={k} type="button" role="radio" aria-checked={k === posKey} aria-pressed={k === posKey} className="choice" title={CAREER_POS[k].label} onClick={() => setPosKey(k)}><b>{k}</b>{mode === "desk" && <span>{CAREER_POS[k].label}</span>}</button>)}</div></div>;
  const styleBlock = ar && <div><div className="lbl">{mode === "desk" ? "Style of play" : `${pos?.label || posKey} style`}</div>
          <div className="trio" role="radiogroup" aria-label="Style of play">{archs.map((x) => <button key={x.id} type="button" role="radio" aria-checked={x.id === ar.id} aria-pressed={x.id === ar.id} className="choice" onClick={() => setArch(x.id)}>{x.name}</button>)}</div>
          <div className="bnote" style={{ marginTop: 4 }}>{ar.desc}</div></div>;
  const who = <>{nameInputs}{posBlock}{styleBlock}</>;
  const playerStep = split
    ? <div className="psec"><div className="pl">{nameInputs}{posBlock}</div><div className="pr">{styleBlock}</div></div>
    : <div className="psec">
      <div className="pl">{who}</div>
      <div className="pr">
        <div className="lbl" style={{ marginBottom: 0 }}>Build</div>
        {builds}
        {(mode === "desk" || !ar) && <div className="bnote">{BUILD_NOTE[a.build]}</div>}
        {frame}
      </div>
    </div>;
  const bodyStep = <div className="psec"><div className="pl"><div className="lbl" style={{ marginBottom: 0 }}>Build</div>{builds}</div><div className="pr"><div className="bnote">{BUILD_NOTE[a.build]}</div>{frame}</div></div>;

  // ---- a look step: its categories, then every option of the chosen one ----
  const cats = (S.cats || []).filter((c) => !c.hide?.(a));
  const cat = cats.find((c) => c.k === catOf[S.id]) || cats[0];
  const pickCat = (k) => setCatOf((m) => ({ ...m, [S.id]: k }));
  const list = cat ? optsOf(cat, a) : [];
  const now = list.find((o) => o.sel);
  const head = cat && !(compact && short && !land) && <div className="ohead"><b>{cat.l}</b><span className="on">{now ? now.label : ""}</span><i>{list.length} choices</i></div>;
  const note = cat?.note && <div className="bnote">{cat.note}</div>;
  const pickStep = S.cats && (mode === "desk"
    ? <div className="pick">
        <div className="catlist" role="tablist" aria-label={`${S.n} items`}>{cats.map((c) => { const o = optsOf(c, a).find((x) => x.sel); return <button key={c.k} type="button" role="tab" aria-selected={c === cat} aria-current={c === cat ? "true" : undefined} onClick={() => pickCat(c.k)}><b>{c.l}</b><span>{o ? o.label : ""}</span></button>; })}</div>
        <div className="opane">{head}{grid(cat, list)}{note}</div>
      </div>
    : <>
        <div className="chips" role="tablist" aria-label={`${S.n} items`} style={{ "--c": mode === "land" ? (cats.length > 9 ? Math.ceil(cats.length / 2) : cats.length) : cats.length <= 6 ? 3 : 4 }}>{cats.map((c) => <button key={c.k} type="button" role="tab" aria-selected={c === cat} aria-label={c.l} aria-current={c === cat ? "true" : undefined} onClick={() => pickCat(c.k)}>{mode === "land" && c.s ? c.s : c.l}</button>)}</div>
        {head}{grid(cat, list)}{note}
      </>);
  const steps = <nav className={secs.length > 4 ? "steps five" : "steps"} aria-label="Creator steps" style={{ "--n": secs.length }}>{secs.map((s, i) => <button key={s.id} type="button" aria-current={s.id === S.id ? "step" : undefined} onClick={() => setSec(s.id)}><b>{i + 1}</b>{s.n}</button>)}</nav>;

  // ---- a phone: everything on one screen. The preview strip stays put; the numbered steps sit under it;
  // the step's choices fill the box below (a phone on its side: the preview in a column on the left) ----
  if (compact) {
    const tiny = short === "tiny", ph = land ? 96 : tiny ? 72 : short ? 104 : 140;
    const Wrap = land ? "div" : React.Fragment, wrapP = land ? { className: "rcol" } : {};
    return (
      <div className={(tiny ? "cc compact tiny" : "cc compact") + (land ? " land" : "")}>
        <style>{CSS}</style>
        <div className="strip" aria-label="Player preview">
          <div className="pbox" style={{ width: ph + 4, height: ph + 4 }}>{pro({ kind: "portrait", height: ph, alt: `${a.name}, portrait` })}</div>
          <div className="bbox" style={{ width: ph / 2 + 8, height: ph + 4 }}>{pro({ height: ph, alt: `${a.name}, full body` })}</div>
          <div className="side">
            <div className="plate-name">{a.name}</div>
            <div className="plate-sub">{pos?.label || posKey}{ar && !lookOnly ? ` · ${ar.name}` : ""}</div>
            <div className="norow"><div className="plate-no">#{a.number}</div>{helmBtn}</div>
            <div className="acts"><button type="button" className="action" onClick={randomize}>Randomize</button><button type="button" className="action" onClick={reset}>{resetLabel}</button></div>
          </div>
        </div>
        <Wrap {...wrapP}>
          {steps}
          <div className="cpane">{S.id === "player" ? playerStep : S.id === "body" ? bodyStep : pickStep}</div>
          {foot}
        </Wrap>
      </div>
    );
  }

  return (
    <div className="cc desk">
      <style>{CSS}</style>
      <div className="workspace">
        <aside className="panel preview" aria-label="Player preview">
          <div className="playerplate">
            <div className="portrait-wrap">{pro({ kind: "portrait", height: 84 })}</div>
            <div style={{ minWidth: 0 }}><div className="plate-name">{a.name}</div><div className="plate-sub">{pos?.label || posKey} · {label("build", a.build)} build{ar && !lookOnly ? ` · ${ar.name}` : ""}</div><div className="plate-no">#{a.number}</div></div>
          </div>
          <div className="field" ref={fieldRef}>{box[1] > 40 && pro({ height: Math.floor(Math.min(box[1] - 16, (box[0] - 16) * 2)), alt: `${a.name}, full body` })}</div>
          <div className="preview-actions"><button type="button" className="action" onClick={randomize}>Randomize</button><button type="button" className="action" onClick={reset}>{resetLabel}</button>{helmBtn}</div>
        </aside>
        <div className="config">
          {steps}
          <div className="panel pane">{S.id === "player" ? playerStep : pickStep}</div>
          {foot && <div className="foot">{foot}</div>}
        </div>
      </div>
    </div>
  );
}
