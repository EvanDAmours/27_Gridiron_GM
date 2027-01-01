// My Hall of Fame, from the main menu: the retired career players you saved, best legacy first. Tap one
// for his retirement page (the same page his career ended on: legacy, trophies, every club).
import React, { useRef, useState } from "react";
import { MOBILE } from "./mobile.js";
import { CAREER_POS, ringYears, legacyRating, legacyTier } from "./career.js";
import { archetypeOf } from "./careerIdentity.js";
import { appearanceFrom, teamColors } from "./careerAppearance.js";
import { spriteURL } from "./proSprite.js";
import { loadMyHof, removeFromMyHof, hofFile, hofFileName, hofFromFile, mergeIntoMyHof } from "./myHof.js";
import { packSave, sendFile, unpackJson } from "./saveTransfer.js";
import { LegacyPage } from "./EasyShell.jsx";
import { SANS, SERIF, BLUE, INK, Pix, Btn } from "./careerUI.jsx";

export default function MyHallOfFame({ TEAMS, onBack }) {
  const narrow = MOBILE || (typeof window !== "undefined" && window.innerWidth < 760);
  const [list, setList] = useState(loadMyHof), [open, setOpen] = useState(null), [ask, setAsk] = useState(null);
  const rows = list.map((e) => { const c = e.career, rings = ringYears(c).length; return { e, c, rings, L: legacyRating(c, rings) }; }).sort((a, b) => b.L - a.L);
  const page = { minHeight: "var(--vh, 100vh)", background: BLUE, fontFamily: SANS, padding: narrow ? "calc(12px + env(safe-area-inset-top)) 10px calc(16px + env(safe-area-inset-bottom))" : "28px 24px", display: "flex", justifyContent: "center" };
  const panel = { background: "#fff", boxShadow: "0 0 0 4px #0b2a8f, 8px 8px 0 4px #0a1f6b" };
  const cur = open && rows.find((r) => r.e.id === open);
  // backing them up and moving them between devices: a file shared from a phone (AirDrop, Messages, Files) or
  // downloaded on a computer; Import on the other device adds them to the hall there
  const [note, setNote] = useState(null), pickRef = useRef(null);
  const send = async (entries) => {
    try { const r = await sendFile(await packSave(hofFile(entries)), hofFileName(entries), { share: MOBILE, title: "My Hall of Fame" }); if (r !== "cancelled") setNote(r === "shared" ? "Sent. Open the file on your other device with Import." : `Saved ${hofFileName(entries)}. Open it on your other device with Import.`); }
    catch { setNote("That couldn't be saved. Try again."); }
  };
  const importFile = async (f) => {
    if (!f) return;
    try {
      const got = hofFromFile(await unpackJson(new Uint8Array(await f.arrayBuffer())));
      if (!got) { setNote("That file has no Hall of Fame players in it."); return; }
      const r = mergeIntoMyHof(got); setList(loadMyHof());
      setNote(r.full ? "There's no room on this device to add them." : r.added || r.updated ? `${r.added ? `Added ${r.added} player${r.added === 1 ? "" : "s"}` : ""}${r.added && r.updated ? ", " : ""}${r.updated ? `updated ${r.updated}` : ""}.` : "Everyone in that file is already here.");
    } catch { setNote("That isn't a Hall of Fame file."); }
  };
  const picker = <input ref={pickRef} type="file" style={{ display: "none" }} onChange={(e) => { importFile(e.target.files?.[0]); e.target.value = ""; }} />;
  const noteEl = note && <div style={{ fontFamily: SERIF, fontSize: 14, color: "#fff", textAlign: "center", marginTop: 10 }}>{note}</div>;
  if (cur) {
    const c = cur.c, T = TEAMS.find((x) => x.ab === c.retired?.team) || TEAMS[0];
    return (
      <div className="ez" style={page}><div style={{ width: "100%", maxWidth: 980 }}>
        <div style={{ display: "flex", justifyContent: "center", marginBottom: narrow ? 10 : 14 }}><Pix text="MY HALL OF FAME" px={narrow ? 3 : 4} color="#ffb300" shadow="#3a2200" /></div>
        <div style={panel}><LegacyPage career={c} champs={[]} TEAMS={TEAMS} T={T} footer={<div style={{ display: "flex", justifyContent: "center", gap: 10, marginTop: 16, flexWrap: "wrap" }}>
          <Btn kind="dark" onClick={() => { setOpen(null); setNote(null); }}>Back to the list</Btn>
          <Btn kind="dark" onClick={() => send([cur.e])}>{MOBILE ? "Send him" : "Save him to a file"}</Btn>
          {ask === cur.e.id
            ? <Btn onClick={() => { removeFromMyHof(cur.e.id); setList(loadMyHof()); setOpen(null); setAsk(null); }}>Yes, remove him</Btn>
            : <Btn kind="dark" onClick={() => setAsk(cur.e.id)}>Remove</Btn>}
        </div>} /></div>
        {noteEl}
      </div></div>);
  }
  return (
    <div className="ez" style={page}><div style={{ width: "100%", maxWidth: 760 }}>
      <div style={{ display: "flex", justifyContent: "center", marginBottom: narrow ? 10 : 16 }}><Pix text="MY HALL OF FAME" px={narrow ? 3 : 5} color="#ffb300" shadow="#3a2200" /></div>
      <div style={{ ...panel, padding: narrow ? "6px 10px" : "10px 18px" }}>
        {rows.length === 0 && <div style={{ fontFamily: SERIF, fontSize: 16, color: "#333", padding: "14px 4px", lineHeight: 1.45 }}>Nobody here yet. When a career player retires, save him to My Hall of Fame from his retirement page.</div>}
        {rows.map(({ e, c, rings, L }) => {
          const R = c.retired, T = TEAMS.find((x) => x.ab === R.team) || TEAMS[0], ar = c.arch ? archetypeOf(c.key, c.arch) : null;
          const url = spriteURL(appearanceFrom(c.look, { name: c.name, number: R.num ?? 0, position: c.key }), teamColors(T), "full", 1);
          const lc = L >= 88 ? "#b07a00" : L >= 74 ? "#15803d" : L >= 62 ? "#1d4ed8" : "#555";
          return (
            <button key={e.id} type="button" onClick={() => setOpen(e.id)} style={{ display: "flex", alignItems: "center", gap: narrow ? 10 : 14, width: "100%", textAlign: "left", background: "transparent", border: 0, borderBottom: "2px solid #e4e4dc", padding: narrow ? "8px 2px" : "10px 4px", cursor: "pointer", fontFamily: SANS }}>
              <div style={{ flex: "none", background: T.clr || "#1d4ed8", boxShadow: "inset 0 0 0 2px #111", padding: "4px 6px 2px", lineHeight: 0 }}>{url && <img src={url} alt="" width={26} height={52} style={{ imageRendering: "pixelated" }} />}</div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontWeight: 800, fontSize: narrow ? 17 : 19, color: INK, lineHeight: 1.15 }}>{c.name}{R.hof ? <span style={{ fontSize: 11, color: "#111", background: "#ffd166", padding: "1px 5px", marginLeft: 6, verticalAlign: "middle" }}>HOF</span> : null}</div>
                <div style={{ fontFamily: SERIF, fontSize: 13.5, color: "#555", marginTop: 2 }}>{CAREER_POS[c.key]?.label || c.key}{ar ? ` · ${ar.name}` : ""} · {c.startYr === R.yr ? R.yr : `${c.startYr}-${String(R.yr).slice(-2)}`}{rings ? ` · ${rings} ring${rings === 1 ? "" : "s"}` : ""}</div>
                <div style={{ fontFamily: SERIF, fontSize: 13, color: lc, fontWeight: 700 }}>{legacyTier(L, c.key)}</div>
              </div>
              <div style={{ flex: "none", textAlign: "center" }}><div style={{ fontSize: 10, fontWeight: 700, color: "#666", letterSpacing: 1 }}>LEGACY</div><div style={{ fontWeight: 800, fontSize: narrow ? 26 : 30, color: lc, lineHeight: 1 }}>{L}</div></div>
            </button>);
        })}
      </div>
      <div style={{ display: "flex", justifyContent: "center", gap: narrow ? 8 : 12, flexWrap: "wrap", marginTop: narrow ? 14 : 20 }}>
        <Btn kind="dark" onClick={onBack} style={narrow ? { fontSize: 15, padding: "12px 16px" } : null}>Main menu</Btn>
        <Btn kind="dark" disabled={!list.length} onClick={() => send(list)} style={narrow ? { fontSize: 15, padding: "12px 16px" } : null}>{MOBILE ? "Back up / send" : "Back up to a file"}</Btn>
        <Btn kind="dark" onClick={() => pickRef.current?.click()} style={narrow ? { fontSize: 15, padding: "12px 16px" } : null}>Import</Btn>
        {picker}
      </div>
      {noteEl}
    </div></div>);
}
