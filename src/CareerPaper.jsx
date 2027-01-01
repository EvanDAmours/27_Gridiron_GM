// Career Mode's morning paper: when he's suspended (exactly why, and for how long) or hurt (the injury
// and the weeks he'll miss), the news comes off the press after the game, in 8-bit: a pixel masthead,
// newsprint, his portrait in halftone and a box with the facts.
import React from "react";
import { MOBILE } from "./mobile.js";
import { appearanceFrom, teamColors } from "./careerAppearance.js";
import { spriteURL } from "./proSprite.js";
import { SANS, SERIF, Pix, Btn } from "./careerUI.jsx";

import { paperArticle } from "./careerPaper.js";
import { CAREER_POS } from "./career.js";

export function CareerPaper({ paper, career, team, who, more = 0, onClose }) {
  const narrow = MOBILE || (typeof window !== "undefined" && window.innerWidth < 760);
  const a = paperArticle(paper, who);
  const url = spriteURL(appearanceFrom(career.look, { name: career.name, number: who.num ?? 0, position: career.key }), teamColors(team), "portrait", 3);
  const bad = paper.kind !== "injury";
  const ink = "#1b1a17";
  return (
    <div role="dialog" aria-label="The morning paper" style={{ position: "fixed", inset: 0, zIndex: 85, background: "#000c", display: "flex", alignItems: "center", justifyContent: "center", padding: 12 }}>
      <div style={{ width: "100%", maxWidth: 480, maxHeight: "100%", overflowY: "auto", background: "#efe6cc", backgroundImage: "radial-gradient(#00000012 1px, transparent 1.2px)", backgroundSize: "4px 4px", boxShadow: `0 0 0 4px ${ink}, 8px 8px 0 4px #0a1f6b`, color: ink, padding: narrow ? "10px 12px 12px" : "14px 18px 16px", boxSizing: "border-box" }}>
        {/* the masthead, in the game's pixel font */}
        <div style={{ display: "flex", justifyContent: "center", paddingBottom: 6 }}><Pix text={`THE ${String(who.city || "").toUpperCase()} GAZETTE`} px={narrow ? 3 : 4} color={ink} shadow={null} /></div>
        <div style={{ borderTop: `4px solid ${ink}`, borderBottom: `2px solid ${ink}`, padding: "3px 0", display: "flex", justifyContent: "space-between", gap: 8, fontFamily: SANS, fontWeight: 800, fontSize: 10, letterSpacing: 1.2 }}>
          <span>{paper.yr} · {paper.rd >= 1 && paper.rd <= 4 ? ["", "WILD CARD", "DIVISIONAL", "CONF. TITLE", "SUPER BOWL"][paper.rd] : `WEEK ${paper.wk ?? "-"}`}</span><span>{bad ? "BREAKING NEWS" : "INJURY REPORT"}</span><span>5 CENTS</span>
        </div>
        <div style={{ fontFamily: SANS, fontWeight: 900, fontSize: narrow ? 25 : 30, lineHeight: 1.04, margin: "10px 0 6px", textTransform: "uppercase", color: bad ? "#7a1010" : ink, overflowWrap: "anywhere" }}>{a.head}</div>
        {a.dek && <div style={{ fontFamily: SERIF, fontStyle: "italic", fontSize: narrow ? 15 : 16, lineHeight: 1.3, marginBottom: 8 }}>{a.dek}</div>}
        <div style={{ display: "flex", gap: 10, alignItems: "flex-start" }}>
          {url && <div style={{ flex: "none", lineHeight: 0, boxShadow: `0 0 0 3px ${ink}`, background: "#b9ae8f", filter: "grayscale(1) contrast(1.15)" }}><img src={url} alt={career.name} width={narrow ? 72 : 86} height={narrow ? 72 : 86} style={{ imageRendering: "pixelated", display: "block" }} /></div>}
          <div style={{ fontFamily: SERIF, fontSize: 14, lineHeight: 1.45, minWidth: 0 }}>{a.body}</div>
        </div>
        <div style={{ marginTop: 10, boxShadow: `inset 0 0 0 3px ${ink}`, padding: "8px 10px", background: "#e4d9b8" }}>
          <div style={{ fontFamily: SANS, fontWeight: 900, fontSize: 11, letterSpacing: 2, marginBottom: 4 }}>{bad ? "THE SUSPENSION" : "THE INJURY"}</div>
          {a.facts.map(([k, v]) => <div key={k} style={{ display: "flex", gap: 10, fontSize: 14, padding: "2px 0", borderTop: `1px dashed ${ink}55` }}><span style={{ fontFamily: SANS, fontWeight: 800, width: 82, flex: "none" }}>{k}</span><span style={{ fontFamily: SERIF, minWidth: 0 }}>{v}</span></div>)}
        </div>
        <div style={{ marginTop: 12 }}><Btn onClick={onClose} style={{ width: "100%" }}>{more ? `Next story (${more} more)` : "Put the paper down"}</Btn></div>
      </div>
    </div>);
}

// The quiet ending: released after the injuries and nobody called (or he hung them up waiting). No farewell press
// conference: a notice in the paper that the league has put him on the retired list, then his player card.
export function OutOfLeaguePaper({ career, team, onNext }) {
  const narrow = MOBILE || (typeof window !== "undefined" && window.innerWidth < 760);
  const R = career.retired || {}, ink = "#1b1a17", last = String(career.name || "").split(" ").slice(-1)[0].toUpperCase();
  const url = spriteURL(appearanceFrom(career.look, { name: career.name, number: R.num ?? 0, position: career.key }), teamColors(team), "portrait", 3);
  const n = (career.seasons || []).length, hurt = (career.injHist || []).filter((h) => (h.wks || 0) >= 4).slice(narrow ? -3 : -4);
  const why = (career.derail?.why || []).find((w) => /injur|torn|sprain|strain|ACL|MCL|fracture|broken/i.test(w));
  const head = R.quit ? `${last} RETIRES, UNSIGNED` : `${last} OUT OF THE LEAGUE`;
  const dek = R.quit ? `${career.name} has filed his retirement papers after a season without a club.` : `No club called. ${career.name} has been placed on the league's retired list.`;
  const body = `The former ${team?.name || ""} ${String(CAREER_POS[career.key]?.label || career.key).toLowerCase()} was released after ${why || "the injuries"}${R.quit ? ", and after months by the phone he decided he was done waiting." : ", and the phone never rang. The league office made it official this week."} ${n === 1 ? "One season" : `${n} seasons`} in the league${hurt.length ? `, and a body that wouldn't hold up` : ""}.`;
  const facts = [["Last club", team ? `${team.city} ${team.name}` : R.team || "-"], ["Age", R.age ?? "-"], ["Seasons", n], ...(hurt.length ? [["Injuries", hurt.map((h) => `${h.type} (${h.yr})`).join(", ")]] : [])];
  return (
    <div style={{ display: "flex", justifyContent: "center" }}>
      <div style={{ width: "100%", maxWidth: 480, background: "#efe6cc", backgroundImage: "radial-gradient(#00000012 1px, transparent 1.2px)", backgroundSize: "4px 4px", boxShadow: `0 0 0 4px ${ink}, 8px 8px 0 4px #0a1f6b`, color: ink, padding: narrow ? "10px 12px 12px" : "14px 18px 16px", boxSizing: "border-box", margin: narrow ? "2px 8px 10px 4px" : "4px 8px 12px 4px" }}>
        <div style={{ display: "flex", justifyContent: "center", paddingBottom: 6 }}><Pix text="LEAGUE WIRE" px={narrow ? 3 : 4} color={ink} shadow={null} /></div>
        <div style={{ borderTop: `4px solid ${ink}`, borderBottom: `2px solid ${ink}`, padding: "3px 0", display: "flex", justifyContent: "space-between", gap: 8, fontFamily: SANS, fontWeight: 800, fontSize: 10, letterSpacing: 1.2 }}>
          <span>{R.yr}</span><span>TRANSACTIONS</span><span>5 CENTS</span>
        </div>
        <div style={{ fontFamily: SANS, fontWeight: 900, fontSize: narrow ? 25 : 30, lineHeight: 1.04, margin: narrow ? "8px 0 4px" : "10px 0 6px", textTransform: "uppercase", overflowWrap: "anywhere" }}>{head}</div>
        <div style={{ fontFamily: SERIF, fontStyle: "italic", fontSize: narrow ? 15 : 16, lineHeight: 1.3, marginBottom: 8 }}>{dek}</div>
        <div style={{ display: "flex", gap: 10, alignItems: "flex-start" }}>
          {url && <div style={{ flex: "none", lineHeight: 0, boxShadow: `0 0 0 3px ${ink}`, background: "#b9ae8f", filter: "grayscale(1) contrast(1.15)" }}><img src={url} alt={career.name} width={narrow ? 72 : 86} height={narrow ? 72 : 86} style={{ imageRendering: "pixelated", display: "block" }} /></div>}
          <div style={{ fontFamily: SERIF, fontSize: 14, lineHeight: 1.45, minWidth: 0 }}>{body}</div>
        </div>
        <div style={{ marginTop: 10, boxShadow: `inset 0 0 0 3px ${ink}`, padding: "8px 10px", background: "#e4d9b8" }}>
          <div style={{ fontFamily: SANS, fontWeight: 900, fontSize: 11, letterSpacing: 2, marginBottom: 4 }}>THE NOTICE</div>
          {facts.map(([k, v]) => <div key={k} style={{ display: "flex", gap: 10, fontSize: 14, padding: "2px 0", borderTop: `1px dashed ${ink}55` }}><span style={{ fontFamily: SANS, fontWeight: 800, width: 82, flex: "none" }}>{k}</span><span style={{ fontFamily: SERIF, minWidth: 0 }}>{v}</span></div>)}
        </div>
        <div style={{ marginTop: narrow ? 8 : 12 }}><Btn onClick={onNext} style={{ width: "100%" }}>Next: his player card</Btn></div>
      </div>
    </div>);
}
