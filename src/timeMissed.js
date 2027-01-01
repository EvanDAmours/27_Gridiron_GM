// Career Mode: the time he's missed, injuries and suspensions together, newest first, with why.
// career.injHist ([{ yr, wk, type, wks, ir, rd, toll, ending }]) and his own record of incidents
// (me.incidents: [{ yr, wk, k, drug, wks }], careerCharacter.js). me: the player as he is now (is he
// out right now, and for how much longer).
import { DRUGS } from "./careerCharacter.js";

const ROUNDS = ["", "Wild Card", "Divisional round", "Conference title game", "Super Bowl"];
const when = (h) => (h.rd >= 1 && h.rd <= 4 ? ROUNDS[h.rd] : h.wk ? `Week ${h.wk}` : null);
const S = (n, w) => `${n} ${w}${n === 1 ? "" : "s"}`;

export function timeMissed(career, me) {
  const rows = [];
  const inj = career?.injHist || [];
  // (the latest injury is the one he's out with, if he's hurt now and it matches)
  const lastInj = me?.injured ? inj.length - 1 : -1;
  inj.forEach((h, i) => {
    const out = i === lastInj && String(h.type || "") === String(me.injType || h.type || "");
    const why = h.ir ? "Hurt in a game; placed on injured reserve." : "Hurt in a game.";
    const after = h.ending ? "It ends his career after the season." : h.toll < 0 ? `It cost him for good: ${h.toll} OVR.` : null;
    rows.push({ key: `i${i}`, kind: "injury", yr: h.yr || 0, when: when(h), wk: h.rd ? 18 + h.rd : h.wk || 0, title: h.type || "Injury", why, after, games: h.wks || 0, unit: "week",
      now: out ? ((me.injWk || 0) > 0 ? `Out now: about ${S(me.injWk, "more week")}` : "Out now") : null });
  });
  const inc = (me?.incidents || []).filter((x) => x.k !== "overdose");
  let strikes = 0;
  const lastSusp = inc.length - 1;
  inc.forEach((x, i) => {
    let title, why;
    if (x.k === "drug") { strikes++; title = "Failed drug test"; why = `Tested positive for ${DRUGS[x.drug]?.label || "a banned substance"}${strikes > 1 ? ` (strike ${strikes})` : ""}. Substance abuse policy.`; }
    else if (x.k === "dv") { title = "Arrest"; why = "Arrested on domestic violence charges. Personal conduct policy."; }
    else if (x.k === "assault") { title = "Arrest"; why = "Arrested for assault after a fight outside a nightclub. Personal conduct policy."; }
    else if (x.k === "murder") { title = "Banned"; why = "Charged with murder. Banned from the league indefinitely."; }
    else { title = "Suspension"; why = "League policy."; }
    const serving = i === lastSusp && me?.suspended && x.wks != null;
    rows.push({ key: `s${i}`, kind: "suspension", yr: x.yr || 0, when: x.wk ? `Week ${x.wk}` : null, wk: x.wk || 0, title, why, after: null, games: x.wks, unit: "game",
      now: x.wks == null ? (me?.banned ? "Banned" : null) : serving ? `Serving now: ${S(me.suspWksLeft || 0, "game")} left` : null });
  });
  rows.sort((a, b) => b.yr - a.yr || b.wk - a.wk);
  const injWks = inj.reduce((n, h) => n + (h.wks || 0), 0), suspG = inc.reduce((n, x) => n + (x.wks || 0), 0);
  return { rows, injuries: inj.length, injWks, suspensions: inc.length, suspGames: suspG, lostPay: me?.lostPay || 0 };
}
