// Career Mode: cut for failed tests or arrests, the wake-up call. His club lets him go and he chooses:
//  rehab: the rest of the season off, he comes back clean and healthy next year, 20 overall lower and
//    with his banked skill points gone; often a backup who has to earn his way back up;
//  keep playing: only a club that badly needs his position calls, later and for less, on one-year
//    deals, and the habit stays (a higher chance of the next failed test).
import { marketPay } from "./career.js";

export const REHAB_OVR = 20; // what the months away cost him
export const NEED_GAP = 6; // a club calls only if its best man at his position is at least this far below him
export const RELAPSE = 1.3; // keep playing: the next failed test is this much likelier

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const r2 = (v) => Math.floor(v * 100) / 100;

// the moment he's released (p: the player as his club let him go; ti: that club)
export function cutRecord(p, ti, { yr, wk, sp, why = "drugs" } = {}) {
  return { yr, wk: sp === "regular" ? wk : 0, sp, why, from: ti, choice: null, p: { ...p, cutFor: undefined, contract: 0, salary: 0 } };
}

// the best healthy man a club has at his position (not him)
export function bestAt(team, me) {
  let best = 0;
  for (const q of team?.roster || []) if (q.id !== me.id && q.pos === me.pos && !q.career && !q.injured && !q.suspended) best = Math.max(best, q.ovr || 0);
  return best;
}
// the clubs that need him badly enough to take the risk, neediest first (room(t): cap space, $M)
export function desperateClubs(teams, me, fromTi, { room = () => Infinity, min = 0.8, gap = NEED_GAP } = {}) {
  return teams.map((t, ti) => ({ ti, need: (me.ovr || 0) - bestAt(t, me), have: room(t) }))
    .filter((x) => x.ti !== fromTi && x.need >= gap && x.have >= min)
    .sort((a, b) => b.need - a.need);
}
// a week of waiting by the phone in the season: slim at first, a little better as the weeks go by,
// half while he still has games left to serve
export function cutCallChance(cut, wk, suspLeft = 0) {
  const w = Math.max(0, (wk || 0) - (cut?.wk || 0));
  return Math.min(0.35, 0.05 + 0.03 * w) * (suspLeft > 0 ? 0.5 : 1);
}
// what a desperate club offers: a one-year deal at well under his market (key: his career position)
export function cutOffer(key, me, club, { min = 0.8, share = 0.4 } = {}) {
  return { ti: club.ti, sal: r2(Math.max(min, Math.min(marketPay(key, me.ovr) * share, club.have))), yrs: 1 };
}

// rehab: the player he comes back as (20 overall lower, healthy, clean, his suspension wiped)
export function rehabPlayer(p) {
  const out = { ...p, ovr: clamp((p.ovr || 60) - REHAB_OVR, 40, 99), injured: 0, injWk: 0, injType: null, cutFor: undefined }; // (a suspension isn't wiped: the games he owes are served with his next club)
  if (p.posAttrs) out.posAttrs = Object.fromEntries(Object.entries(p.posAttrs).map(([k, v]) => [k, typeof v === "number" ? clamp(v - REHAB_OVR, 30, 99) : v]));
  if (p.character) { const { drug, relapse, ...rest } = p.character; out.character = { ...rest, rehab: true }; void drug; void relapse; }
  return out;
}
export function rehabCareer(c, yr) {
  const ch = c.character ? (({ drug, relapse, ...rest }) => (void drug, void relapse, { ...rest, rehab: yr }))(c.character) : c.character;
  return { ...c, points: 0, character: ch, cut: { ...c.cut, choice: "rehab", back: yr + 1, p: rehabPlayer(c.cut.p) } };
}
// keep playing: the habit stays, a little worse
export function playOnCareer(c) {
  const p = c.cut.p;
  return { ...c, character: c.character ? { ...c.character, relapse: true } : c.character, cut: { ...c.cut, choice: "play", p: p.character ? { ...p, character: { ...p.character, relapse: true } } : p } };
}
