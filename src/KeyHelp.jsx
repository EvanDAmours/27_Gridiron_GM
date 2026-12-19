// Desktop keyboard shortcuts: the list, opened with ? (or from the menu). Esc or a click outside closes it.
import React, { useEffect } from "react";
import { C } from "./ui.jsx";

const Key = ({ k }) => <kbd style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", minWidth: 26, height: 26, padding: "0 7px", borderRadius: 7, background: "#ffffff14", border: "1px solid #ffffff26", borderBottomWidth: 2, color: "#f1f5f9", fontSize: 13, fontWeight: 800, fontFamily: "inherit", boxSizing: "border-box" }}>{k}</kbd>;

export default function KeyHelp({ sections, onClose }) {
  useEffect(() => {
    const k = (e) => { if (e.key === "Escape") { e.preventDefault(); onClose(); } };
    addEventListener("keydown", k);
    return () => removeEventListener("keydown", k);
  }, [onClose]);
  const rows = [
    [[<Key key="1" k="1" />, <span key="to" style={{ color: "#64748b", alignSelf: "center", fontWeight: 800 }}>to</span>, <Key key="n" k={sections.length} />], <>Go to a section<span style={{ display: "flex", flexWrap: "wrap", gap: "4px 12px", marginTop: 5, fontSize: 13, color: "#94a3b8" }}>{sections.map((s, i) => <span key={s} style={{ whiteSpace: "nowrap" }}><b style={{ color: "#e2e8f0" }}>{i + 1}</b> {s}</span>)}</span></>],
    [[<Key key="[" k="[" />, <Key key="]" k="]" />], "The previous or next screen in this section (Depth Chart, Roster, Coaching...)"],
    [[<Key key="/" k="/" />], "Search for any player or team (Ctrl+K works too)"],
    [[<Key key="?" k="?" />], "Show or hide this list"],
    [[<Key key="esc" k="Esc" />], "Close a menu, a sheet or this list"],
  ];
  return (
    <div onClick={onClose} style={{ position: "fixed", inset: 0, zIndex: 1200, background: "#020617b3", display: "flex", alignItems: "center", justifyContent: "center", padding: 20, fontFamily: C.f }}>
      <div role="dialog" aria-modal="true" aria-label="Keyboard shortcuts" onClick={(e) => e.stopPropagation()} style={{ width: "min(560px, 100%)", background: C.cd, border: "1px solid #ffffff14", borderRadius: 16, padding: "18px 20px 16px", boxShadow: "0 24px 60px #000c", color: C.tx }}>
        <div style={{ display: "flex", alignItems: "center", marginBottom: 12 }}>
          <b style={{ fontSize: 18, flex: 1 }}>Keyboard shortcuts</b>
          <button onClick={onClose} aria-label="Close" style={{ background: "transparent", border: 0, color: "#94a3b8", fontSize: 24, lineHeight: 1, cursor: "pointer", padding: "0 4px" }}>×</button>
        </div>
        {rows.map(([keys, text], i) => (
          <div key={i} style={{ display: "flex", alignItems: "center", gap: 14, padding: "9px 0", borderTop: i ? "1px solid #ffffff0d" : 0 }}>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 4, width: 150, flexShrink: 0 }}>{keys}</div>
            <div style={{ fontSize: 14, color: "#cbd5e1", lineHeight: 1.4 }}>{text}</div>
          </div>
        ))}
        <div style={{ fontSize: 12.5, color: "#64748b", marginTop: 8 }}>Shortcuts are off while you type in a box, and during a live game (the arcade has its own keys).</div>
      </div>
    </div>
  );
}
