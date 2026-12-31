// Special teams: who returns kicks and punts, and how good he is at it.
//
// Return rating: real players carry their Madden Kick Return rating (KaVontae Turpin 95, Marcus
// Jones 94...); real players Madden never used as returners are rated low. Everyone else (draft
// classes) is rated from his speed, acceleration and agility plus a knack for it that's his own,
// so a late-round receiver who can't run routes can still be a weapon on returns.
import SPECIAL from "./data/special.json" with { type: "json" };
import M27 from "./data/madden27.json" with { type: "json" };

export const RET_POS = ["WR", "RB", "CB", "S"];
const REAL_KR = SPECIAL.kr || {};
const REAL = new Set([...(M27.teams || []).flatMap((t) => [...(t.roster || []), ...(t.ps || [])]), ...(M27.fa || [])].map((d) => `${d.name}|${d.pos}`));
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

// A fixed bell-curve number per player (his knack for returning).
function knack(id) {
  let h = 2166136261;
  for (const c of `${id}|ret`) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  const u1 = ((h >>> 0) % 10007 + 1) / 10008, u2 = ((Math.imul(h, 2654435761) >>> 0) % 10007 + 1) / 10008;
  return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
}

export function retRating(p) {
  if (!p) return 0;
  if (p.kr != null) return p.kr;
  for (const pos of [p.pos, p.posFrom?.pos].filter(Boolean)) {
    const key = `${p.name}|${pos}`;
    if (REAL_KR[key] != null) return REAL_KR[key];
    if (REAL.has(key)) return RET_POS.includes(pos) ? 35 : 15;
  }
  if (!RET_POS.includes(p.pos)) return 15;
  const base = 0.3 * (p.spd ?? 85) + 0.87 * (p.acc ?? 85) + 0.65 * (p.agi ?? 82) - 94;
  return Math.round(clamp(base + knack(p.id) * 12, 20, 95));
}

// The coach's call on top of how good a man is at it:
//  - a high pick (first or second round, still on his rookie deal) is protected: his club puts that
//    pedigree back there only when injuries leave it almost no one else
//  - a young late pick (fourth round on, or undrafted) who isn't starting gets the reps: it's how he
//    earns his keep, and a way onto the field
//  - once he's had his chances this season, what he did with them: a good returner keeps the job, a poor
//    one loses it
//  - a man who has won a starting job comes off returns
export function coachCall(p, role = "KR") {
  const s = p.ss || {}, rd = p.draftRd || p.pk?.rd || 0, young = (p.age ?? 30) <= 25;
  const started = (s.gp || 0) >= 3 && (s.gs || 0) > (s.gp || 0) / 2;
  const high = p.draftPk > 0 && rd >= 1 && rd <= 2 && (p.age ?? 30) <= 26;
  const late = rd >= 4 || (p.draftPk === 0 && p.draftYr > 0);
  const n = role === "PR" ? s.pr || 0 : s.kr || 0, avg = n ? (role === "PR" ? s.prYds || 0 : s.krYds || 0) / n : 0;
  let v = started ? -20 : p.dk === 0 ? -3 : 0;
  if (high) v -= 40;
  if (n >= 6) v += role === "PR" ? clamp((avg - 8.5) * 2.4, -18, 14) : clamp((avg - 22) * 1.6, -18, 14); // (his reps are in: judged on them)
  else if (late && young && !started && !high) v += 8; // (his tryout)
  return v;
}

// Who returns: your choice first, then the best returners. Stars and starters are spared a bit
// (teams don't like exposing them), which is what gives a fast backup his job.
export function returnerOrder(roster, depthOrder, role) {
  const pool = roster.filter((p) => RET_POS.includes(p.pos));
  const chosen = ((depthOrder || {})[role] || []).map((id) => pool.find((p) => p.id === id)).filter(Boolean);
  const score = (p) => retRating(p) + (role === "PR" ? ((p.agi ?? 82) - 85) * 0.15 : 0) - (p.ovr >= 85 ? 6 : 0) + coachCall(p, role);
  return [...chosen, ...pool.filter((p) => !chosen.includes(p)).sort((a, b) => score(b) - score(a))];
}
