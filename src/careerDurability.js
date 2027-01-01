// Career Mode, when the body won't hold up. Injuries can derail a career the way they do in the league:
//  - his risk: a frame without the strength, the stamina or the toughness to take the hits gets hurt more,
//    and a serious injury makes the next one likelier (the league already scales the risk by his snaps);
//  - the damage: a serious lower-body injury takes the explosion out of him (speed, acceleration, agility,
//    the burst skills), at any age, and the same injury twice takes nearly double;
//  - the club's call: at the end of a year the club weighs keeping a man who keeps getting hurt. A late pick
//    or a backup with a long injury list, a low rating and baggage (a feud, a holdout, a trade request,
//    suspensions, a staff that doesn't trust him) gets released; a star, a high pick on his rookie deal or a
//    big contract is kept;
//  - out of the league: once he's released with that record, a club may not call. He waits by the phone
//    through the season, and if nobody calls by its end, his career is over.

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const SERIOUS = 4, SEASON_ENDER = 10; // (weeks out)
const recentOf = (c, yr, yrs = 2) => (c?.injHist || []).filter((h) => (h.wks || 0) >= SERIOUS && (h.yr || 0) > yr - yrs);
const plain = (t) => String(t || "injury").replace(/ \(.*\)$/, "").toLowerCase().replace(/\bacl\b/, "ACL").replace(/\bmcl\b/, "MCL");

// ---- his risk: a multiplier on the league's injury chance, with the reasons ----
export function injuryRisk(me, c, yr) {
  if (!me) return { mult: 1, level: "Normal", why: [] };
  let add = 0; const why = [];
  const low = (v, at, k, label) => { if (typeof v === "number" && v < at) { add += (at - v) * k; why.push(label); } };
  low(me.str, 60, 0.015, "low strength");
  low(me.end, 60, 0.015, "low stamina");
  low(me.posAttrs?.toughness, 65, 0.012, "low toughness");
  const rec = recentOf(c, yr);
  for (const h of rec) add += h.wks >= SEASON_ENDER ? 0.45 : 0.25;
  if (rec.length) why.push(rec.length === 1 ? `a ${plain(rec[0].type)} in ${rec[0].yr}` : `${rec.length} serious injuries in two years`);
  const mult = Math.round(clamp(1 + add, 1, 2.6) * 100) / 100;
  return { mult, level: mult >= 1.9 ? "Very high" : mult >= 1.45 ? "High" : mult >= 1.15 ? "Elevated" : "Normal", why };
}

// ---- the damage a serious one leaves: lower-body injuries take his explosion ----
const LEG = [["Torn Achilles", 7], ["Torn ACL", 6], ["Knee sprain", 3], ["High ankle", 2], ["Hamstring", 1], ["Quad", 1], ["Calf", 1], ["Groin", 1]];
export const EXPLOSIVE = /burst|elusive|separation|deepSpd|getOff|mobility|pursuit|seaming|yac|release|spin|swim|agility/i;
export function injuryScar(type, wks, hist = [], rand = Math.random) {
  const base = (LEG.find(([n]) => String(type || "").startsWith(n)) || [null, 0])[1];
  if (!base || !(wks >= SERIOUS)) return null;
  const again = hist.some((h) => h.type === type && (h.wks || 0) >= SERIOUS), k = (again ? 1.8 : 1) * (0.8 + rand() * 0.4);
  const acc = Math.round(base * k), spd = Math.round(base * 0.7 * k), agi = Math.round(base * 0.8 * k), pa = Math.round(base * 0.6 * k);
  if (!acc && !spd) return null;
  return { again, ovr: -Math.round(acc * 0.3), phys: { acc: -acc, spd: -spd, agi: -agi }, pa: -pa, text: `-${acc} acceleration, -${spd} speed${pa ? `, and his burst` : ""}` };
}
// a player with the damage done (the burst skills of his position take pa)
export function applyScar(p, s) {
  if (!p || !s) return p;
  const out = { ...p, ...(s.ovr && typeof p.ovr === "number" ? { ovr: clamp(p.ovr + s.ovr, 30, 99) } : {}) };
  for (const [k, d] of Object.entries(s.phys)) if (typeof p[k] === "number") out[k] = clamp(p[k] + d, 30, 99);
  if (s.pa && p.posAttrs) { out.posAttrs = { ...p.posAttrs }; for (const k of Object.keys(out.posAttrs)) if (EXPLOSIVE.test(k) && typeof out.posAttrs[k] === "number") out.posAttrs[k] = clamp(out.posAttrs[k] + s.pa, 30, 99); }
  return out;
}

// ---- the club's call at the end of a year ----
// what he's cost them off the field lately: the papers' word on it
export function baggage(c, yr) {
  const why = [];
  if (c?.mentor?.status === "feud" && (c.mentor.yr || 0) >= yr - 1) why.push("a locker-room fight");
  if (c?.agentCall?.result?.ok === false && (c.agentCall.yr || 0) >= yr - 1) why.push("a holdout");
  if (c?.tradeReq) why.push("a trade request");
  const sus = (c?.news || []).filter((n) => (n.yr || 0) >= yr - 1 && /suspended|arrested/i.test(n.text)).length;
  if (sus) why.push(sus === 1 ? "a suspension" : "suspensions");
  if ((c?.trust ?? 50) < 35) why.push("a staff that's lost faith");
  return why;
}
// keep him or let him go: { cut, odds, why } (odds 0 when he's safe)
export function cutCheck(c, me, { role = "backup", yr, rand = Math.random, mkt = 0 } = {}) {
  const out = { cut: false, odds: 0, why: [] };
  if (!c || !me || c.retired) return out;
  // paid well over what he gives: a big salary for a man who doesn't start (mkt: his market price, $M).
  // A club might eat it and move on after a poor year; you pick where he goes next (careerRelease.js)
  const pay = me.salary || 0;
  if (mkt > 0 && pay >= 8 && pay > mkt * 1.5 && role !== "starter" && (me.contract || 0) >= 1 && (me.ovr || 0) < 85) {
    out.odds = Math.round(clamp(0.25 + (pay / mkt - 1.5) * 0.3 + ((c.trust ?? 50) < 45 ? 0.15 : 0), 0.25, 0.7) * 100) / 100;
    out.why.push(`$${Math.round(pay * 10) / 10}M a year for a ${role}`);
    if ((c.trust ?? 50) < 45) out.why.push("a staff that's lost faith");
    out.cut = rand() < out.odds;
    out.pay = true;
    return out;
  }
  const rd = c.draft?.undrafted ? 8 : c.draft?.rd || 8, yrsIn = (c.seasons || []).length, sal = me.salary || 0;
  if ((me.ovr || 0) >= 80 || (role === "starter" && (me.ovr || 0) >= 72) || (rd <= 2 && yrsIn < 3) || sal >= 8) return out; // (worth it, or too much money in him)
  const rec = recentOf(c, yr), enders = rec.filter((h) => h.wks >= SEASON_ENDER).length, bag = baggage(c, yr);
  let s = rd >= 5 ? 0.15 : rd >= 3 ? 0.05 : 0;
  s += (rec.length - enders) * 0.15 + enders * 0.25;
  s += role === "backup" ? 0.15 : role === "rotation" ? 0.05 : 0;
  s += (me.ovr || 0) < 60 ? 0.2 : (me.ovr || 0) < 66 ? 0.1 : 0;
  s += bag.length * 0.1 + ((me.age || 0) >= 29 && role !== "starter" ? 0.1 : 0);
  out.odds = Math.round(clamp(s - 0.3, 0, rec.length ? 0.85 : 0.2) * 100) / 100;
  if (rec.length) out.why.push(rec.length === 1 ? `the ${plain(rec[0].type)}` : `${rec.length} serious injuries in two years`);
  if (role !== "starter") out.why.push(`a ${role} at ${me.ovr} OVR`);
  if (rd >= 5) out.why.push(rd >= 8 ? "an undrafted free agent" : `a round-${rd} pick`);
  out.why.push(...bag);
  out.cut = out.odds > 0 && rand() < out.odds;
  return out;
}
// after the release: does a club sign him? (rating against his injuries); and the weekly call while he waits
export function landChance(c, me, yr) {
  const rec = recentOf(c, yr), enders = rec.filter((h) => h.wks >= SEASON_ENDER).length;
  return Math.round(clamp(0.35 + ((me?.ovr || 60) - 65) * 0.04 - (rec.length - enders) * 0.1 - enders * 0.18 - baggage(c, yr).length * 0.06, 0.05, 0.95) * 100) / 100;
}
export const callChance = (c, me, yr) => Math.round(landChance(c, me, yr) * 0.18 * 100) / 100;
export const whyText = (why) => (why.length <= 1 ? why[0] || "" : `${why.slice(0, -1).join(", ")} and ${why[why.length - 1]}`);
