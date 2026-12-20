// The 3-way trade desk: a rotation. You send players to Team B, Team B sends players to Team C,
// and Team C sends players to you. Each club has to get back about as much value as it gives
// (within 10%), and the trade deadline applies.
import React, { useState } from "react";
import Select from "./Select.jsx";
import { C, Btn, Bdg, oC, Sheet, TeamLogo } from "./ui.jsx";
import { executeLegs } from "./tradeExec.js";
import { posTag } from "./dline.js";

const value = (ps) => ps.reduce((s, p) => s + (p.tradeVal || 0), 0);

// closed: the deadline has passed. onDone(teams, logLine): the trade went through.
export default function ThreeWayTrade({ teams, ui, closed, ctx, mobile, sm, onDone, onCancel }) {
  const [b, setB] = useState(-1);
  const [c, setC] = useState(-1);
  const [sel, setSel] = useState({ you: [], b: [], c: [] }); // you → B, B → C, C → you
  const toggle = (k, p) => setSel((s) => ({ ...s, [k]: s[k].some((x) => x.id === p.id) ? s[k].filter((x) => x.id !== p.id) : [...s[k], p] }));
  const cols = [
    { k: "you", lbl: "YOU (send to B)", id: ui, clr: C.gn },
    { k: "b", lbl: "TEAM B (sends to C)", id: b, clr: "#38bdf8", set: (v) => { setB(v); setSel((s) => ({ ...s, b: [] })); } },
    { k: "c", lbl: "TEAM C (sends to you)", id: c, clr: "#f59e0b", set: (v) => { setC(v); setSel((s) => ({ ...s, c: [] })); } },
  ];
  const names = (ps) => ps.map((p) => p.name).join(", ");

  const execute = () => {
    if (b < 0 || c < 0 || b === c) return sm("Pick two different clubs for B and C");
    if (closed) return sm("Trade deadline passed — Week 10!");
    if (!sel.you.length || !sel.b.length || !sel.c.length) return sm("Each club has to send at least one player");
    if (value(sel.you) < value(sel.b) * 0.9) return sm(`${teams[b].name} want more for what they send`);
    if (value(sel.b) < value(sel.c) * 0.9) return sm(`${teams[c].name} want more for what they send`);
    const r = executeLegs(teams, [{ from: ui, to: b, players: sel.you }, { from: b, to: c, players: sel.b }, { from: c, to: ui, players: sel.c }], ctx);
    if (r.error) { sm(r.error); setSel({ you: [], b: [], c: [] }); return; }
    const t = r.teams;
    onDone(t, `3-WAY TRADE: ${t[ui].ab} → ${t[b].ab}: ${names(sel.you)} · ${t[b].ab} → ${t[c].ab}: ${names(sel.b)} · ${t[c].ab} → ${t[ui].ab}: ${names(sel.c)}`);
    sm("3-Way trade executed!");
  };

  if (mobile) return <PhoneThreeWay {...{ teams, ui, b, c, sel, cols, toggle, execute, closed }} />;
  return (
    <div style={{ background: "#ffffff0d", borderRadius: 18, padding: "14px 16px", marginBottom: 8 }}>
      <div style={{ fontSize: 15, color: C.mt, marginBottom: 10 }}>Three clubs, one deal: you send to team B, team B sends to team C, and team C sends to you. Each club has to get back about as much value as it gives.</div>
      <div style={{ display: "flex", gap: 6, marginBottom: 8, flexWrap: "wrap" }}>
        {cols.map(({ k, lbl, id, clr, set }) => (
          <div key={k} style={{ flex: mobile ? "1 1 100%" : "1 1 200px", minWidth: 0 }}>
            <div style={{ fontSize: 12, fontWeight: 800, letterSpacing: 0.5, color: clr, marginBottom: 5 }}>{lbl}</div>
            {set && (
              <Select value={id} onChange={(e) => set(+e.target.value)} style={{ width: "100%", fontSize: 14, padding: "7px 10px", marginBottom: 6 }}>
                <option value={-1}>— Select Team —</option>
                {teams.filter((t) => t.id !== ui).map((t) => <option key={t.id} value={t.id}>{t.ab} {t.name}</option>)}
              </Select>
            )}
            {id >= 0 && (
              <div style={{ maxHeight: mobile ? 230 : 200, overflowY: "auto", border: 0, borderRadius: 12, background: "#ffffff08" }}>
                {(teams[id]?.roster || []).filter((p) => p.ovr >= 65).sort((a, z) => z.ovr - a.ovr).slice(0, 20).map((p) => {
                  const on = sel[k].some((x) => x.id === p.id);
                  return (
                    <div key={p.id} onClick={() => toggle(k, p)} style={{ display: "flex", alignItems: "center", gap: 8, padding: mobile ? "9px 10px" : "6px 9px", fontSize: 14, cursor: "pointer", borderBottom: `1px solid ${C.bd}55`, background: on ? `${clr}26` : "transparent" }}>
                      <input type="checkbox" readOnly checked={on} style={{ width: 17, height: 17, accentColor: clr, pointerEvents: "none" }} />
                      <Bdg pos={posTag(p)} />
                      <span style={{ flex: 1, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", fontWeight: 600 }}>{p.name}</span>
                      <span style={{ color: oC(p.ovr), fontWeight: 800 }}>{p.ovr}</span>
                      <span style={{ color: "#fbbf24", fontSize: 12, width: 30, textAlign: "right" }}>{p.tradeVal}</span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        ))}
      </div>
      <div style={{ background: "#0a0f1a", borderRadius: 8, padding: "9px 11px", fontSize: 13, lineHeight: 1.5, marginBottom: 8 }}>
        {sel.you.length > 0 && <div style={{ color: C.gn, marginBottom: 2 }}>YOU → B: {names(sel.you)}</div>}
        {sel.b.length > 0 && <div style={{ color: "#38bdf8", marginBottom: 2 }}>B → C: {names(sel.b)}</div>}
        {sel.c.length > 0 && <div style={{ color: "#f59e0b" }}>C → YOU: {names(sel.c)}</div>}
        <div style={{ color: C.mt, marginTop: 2 }}>Each club has to get back about as much value as it gives.</div>
      </div>
      <div style={{ display: "flex", gap: 8 }}>
        <Btn style={{ flex: 1, fontSize: 15, padding: "10px 14px" }} onClick={execute} bg={C.gn}>Execute Trade</Btn>
        <Btn style={{ fontSize: 15, padding: "10px 14px" }} onClick={onCancel} bg={C.bd}>Cancel</Btn>
      </div>
    </div>
  );
}

// Phones: the deal as three legs in one soft card. Each leg is a row: tap it to pick the club, then
// who goes, in a sheet (no native checkboxes or dropdowns). The values and the button sit under it.
function PhoneThreeWay({ teams, ui, b, c, sel, cols, toggle, execute, closed }) {
  const [open, setOpen] = useState(null); // { k, step: "team" | "players" }
  const leg = { you: [ui, b], b: [b, c], c: [c, ui] };
  const ab = (id) => (id >= 0 ? teams[id].name : "?");
  const col = (k) => cols.find((x) => x.k === k);
  const row = { display: "flex", alignItems: "center", gap: 12, width: "100%", minHeight: 64, textAlign: "left", background: "transparent", border: 0, padding: "8px 0", color: "#fff", cursor: "pointer" };
  const vals = { you: value(sel.you), b: value(sel.b), c: value(sel.c) };
  const fair = sel.you.length && sel.b.length && sel.c.length && vals.you >= vals.b * 0.9 && vals.b >= vals.c * 0.9;
  const ready = b >= 0 && c >= 0 && b !== c && sel.you.length && sel.b.length && sel.c.length;
  const tapLeg = (k) => { const x = col(k); if (x.set && x.id < 0) setOpen({ k, step: "team" }); else setOpen({ k, step: "players" }); };
  return (
    <div>
      <div style={{ background: "#ffffff0f", borderRadius: 18, padding: "0 14px", marginBottom: 12 }}>
        {["you", "b", "c"].map((k, i) => { const [from, to] = leg[k], x = col(k), ps = sel[k]; return (
          <button key={k} onClick={() => tapLeg(k)} style={{ ...row, borderTop: i ? "1px solid #ffffff10" : 0 }}>
            {from >= 0 ? <TeamLogo t={teams[from]} sz={34} /> : <span style={{ width: 34, height: 34, borderRadius: 17, border: "2px dashed #475569", flexShrink: 0 }} />}
            <span style={{ flex: 1, minWidth: 0 }}>
              <span style={{ display: "block", fontSize: 16, fontWeight: 800 }}>{from >= 0 ? `${ab(from)} send` : k === "b" ? "The club you send to" : "The club that sends to you"}{from >= 0 && to >= 0 ? <span style={{ color: C.mt, fontWeight: 700 }}> to the {ab(to)}</span> : null}</span>
              <span style={{ display: "block", fontSize: 14, color: ps.length ? x.clr : C.mt, marginTop: 2, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{ps.length ? ps.map((p) => p.name).join(", ") : from >= 0 ? "Tap to pick players" : "Tap to pick a club"}</span>
            </span>
            {ps.length > 0 && <span style={{ fontSize: 14, fontWeight: 800, color: "#fbbf24" }}>{vals[k]}</span>}
            <span style={{ fontSize: 20, color: "#64748b" }}>›</span>
          </button>
        ); })}
      </div>
      {ready ? <div style={{ fontSize: 14, color: fair ? C.gn : "#fca5a5", margin: "0 4px 10px" }}>{fair ? "Every club gets back about what it gives." : "The values are too far apart: each club wants back about what it gives."}</div> : null}
      <button disabled={closed || !ready} onClick={execute} style={{ width: "100%", minHeight: 52, borderRadius: 14, border: 0, background: closed || !ready ? "#ffffff12" : "#15803d", color: closed || !ready ? "#94a3b8" : "#fff", fontSize: 17, fontWeight: 900, cursor: closed || !ready ? "default" : "pointer" }}>{closed ? "The deadline has passed" : "Make the trade"}</button>
      {open && (() => { const x = col(open.k); return (
        <Sheet title={open.step === "team" ? (open.k === "b" ? "The club you send to" : "The club that sends to you") : `${ab(leg[open.k][0])} send`} onClose={() => setOpen(null)}>
          {open.step === "team"
            ? teams.filter((t) => t.id !== ui && t.id !== (open.k === "b" ? c : b)).sort((p, q) => `${p.city} ${p.name}`.localeCompare(`${q.city} ${q.name}`)).map((t, i) => (
              <button key={t.id} onClick={() => { x.set(t.id); setOpen({ k: open.k, step: "players" }); }} style={{ ...row, minHeight: 54, borderTop: i ? "1px solid #ffffff10" : 0 }}><TeamLogo t={t} sz={30} /><span style={{ flex: 1, fontSize: 16, fontWeight: 800 }}>{t.city} {t.name}</span><span style={{ fontSize: 14, color: C.mt }}>{t.w}-{t.l}{t.t ? `-${t.t}` : ""}</span></button>))
            : <>
              {x.set && <button onClick={() => setOpen({ k: open.k, step: "team" })} style={{ ...row, minHeight: 48, color: "#7dd3fc", fontSize: 15, fontWeight: 800 }}>Change club</button>}
              {(teams[x.id]?.roster || []).filter((p) => p.ovr >= 65).sort((a, z) => z.ovr - a.ovr).slice(0, 30).map((p, i) => { const on = sel[open.k].some((q) => q.id === p.id); return (
                <button key={p.id} onClick={() => toggle(open.k, p)} style={{ ...row, minHeight: 54, borderTop: i || x.set ? "1px solid #ffffff10" : 0, background: on ? `${x.clr}1f` : "transparent" }}>
                  <span style={{ width: 24, height: 24, borderRadius: 12, flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "center", border: on ? 0 : "2px solid #475569", background: on ? x.clr : "transparent", color: "#0b1220", fontSize: 14, fontWeight: 900 }}>{on ? "✓" : ""}</span>
                  <Bdg pos={posTag(p)} />
                  <span style={{ flex: 1, minWidth: 0, fontSize: 16, fontWeight: 700, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{p.name}</span>
                  <b style={{ color: oC(p.ovr), fontSize: 17 }}>{p.ovr}</b>
                  <span style={{ color: "#fbbf24", fontSize: 13, width: 32, textAlign: "right" }}>{p.tradeVal}</span>
                </button>
              ); })}
              <button onClick={() => setOpen(null)} style={{ width: "100%", minHeight: 50, marginTop: 10, borderRadius: 14, border: 0, background: "#fff", color: "#0b1220", fontSize: 16, fontWeight: 900, cursor: "pointer" }}>Done</button>
            </>}
          <div style={{ height: 8 }} />
        </Sheet>
      ); })()}
    </div>
  );
}
