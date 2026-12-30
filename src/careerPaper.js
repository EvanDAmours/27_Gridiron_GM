// The morning paper's story for Career Mode (CareerPaper.jsx draws it): a suspension (why, how long, the pay)
// or an injury (what it is, the weeks out, when he's back).
const W = (n) => `${n} week${n === 1 ? "" : "s"}`;
const G = (n) => `${n} game${n === 1 ? "" : "s"}`;
const an = (s) => (/^[aeiou]/i.test(s || "") ? "an" : "a");
const ROUNDS = ["", "Wild Card round", "Divisional Round", "Conference Championship", "Super Bowl"];
// paper: { kind: "injury" | "drug" | "dv" | "assault", yr, wk, ... }. who: { name, pos, club, city, salary }.
export function paperArticle(paper, who) {
  const last = String(who.name || "").split(" ").slice(-1)[0].toUpperCase();
  if (paper.kind === "injury") {
    const n = paper.wks || 1, back = (paper.wk || 0) + n + 1, type = String(paper.type || "injury").split(" ").map((w) => (/^[A-Z]{2,}$/.test(w) ? w : w.toLowerCase())).join(" "); // (a torn ACL, not a torn acl)
    // (in the playoffs: the round he went down in, and whether he can be back before it's over; it used to say
    // "week 18", the last regular-season week)
    const rd = paper.rd >= 1 && paper.rd <= 4 ? paper.rd : null, left = rd ? 4 - rd : 0;
    const when = rd ? `the ${ROUNDS[rd]}` : `week ${paper.wk || "?"}`;
    const backAt = rd ? (n <= left ? `For the ${ROUNDS[rd + n]}` : "Next season") : back > 18 ? "Next season" : `Around week ${back}`;
    return {
      head: paper.ending ? `${last}'S CAREER OVER` : paper.ir ? `${last} TO INJURED RESERVE` : n >= 8 ? `${last} LOST FOR MONTHS` : `${last} OUT ${n} WEEK${n === 1 ? "" : "S"}`,
      dek: paper.again ? `${who.name} went down in ${when} with ${an(type)} ${type}. Again.` : `${who.name} went down in ${when} with ${an(type)} ${type}.`,
      body: `The ${who.club} ${who.pos} was helped off the field, and the team doctors have their verdict: ${an(type)} ${type}, and ${W(n)} on the sideline. ${paper.ending ? `At ${paper.age || "his age"}, there's no coming back from this one: he'll finish the season with the club, then retire.` : n >= 8 ? "It's a long road back, and the club will have to find a way without him." : n >= 3 ? "The club will have to find a way without him for a while." : "He should be back soon."}${!paper.ending && paper.again ? " The same injury twice: the doctors say the explosion may not all come back, and the front office will have questions about the knee." : !paper.ending && paper.scar ? " The doctors expect him to lose a step." : !paper.ending && paper.toll <= -6 ? ` At ${paper.age || "his age"}, the doctors warn he may never be quite the same player.` : ""}`,
      facts: [["Injury", paper.type || "Injury"], ["Out", W(n)], ["Back", paper.ending ? "Retiring after the season" : backAt], ...(paper.toll < 0 || paper.scar ? [["Lasting", [paper.toll < 0 ? `${paper.toll} OVR` : null, paper.scar || null].filter(Boolean).join("; ")]] : []), ...(paper.ir ? [["Status", "Injured reserve"]] : [])],
    };
  }
  const n = paper.wks || 1, lost = who.salary ? (who.salary / 17) * n : 0;
  return {
    head: paper.release ? `${last} SUSPENDED AND RELEASED` : `${last} SUSPENDED ${n} GAME${n === 1 ? "" : "S"}`,
    dek: paper.why ? `${paper.why}.` : "",
    body: paper.text || "",
    facts: [["Why", paper.why || "Violating league policy"], ["Suspended", `${G(n)}, without pay`], ...(lost ? [["Pay lost", `$${lost.toFixed(1)}M`]] : []), ...(paper.strike > 1 ? [["Record", paper.kind === "drug" ? `Failed test #${paper.strike}` : `Arrest #${paper.strike}`]] : []), ["Status", paper.release ? "Released by the club" : "Off the depth chart until he's back"]],
  };
}
