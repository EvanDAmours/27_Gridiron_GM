// Career Mode: released (not for failed tests or arrests: that's careerCut.js). His club lets him go, a
// cut for a poor year or for the injuries (careerDurability.js cutCheck), and he's a free agent. The
// clubs that want him make offers (the same offers a deal that runs out hears: career.js contractOffers,
// minus his old club's), and you choose: sign with one, or retire. Nothing signs him for you, and the
// sim waits while the offers are on the table.
import { contractOffers, cutLanding, roleAt } from "./career.js";

// the offers for a released player: up to three clubs, never the one that let him go. keep(o): a club
// that calls at all (the injuries scare some off: careerDurability.js landChance). Nobody at all: the
// club with the room that fits him best still calls, so a player who's still good enough always has a
// choice to make, even if it's one club or retiring.
// own: his deal ran out (not a release): his club can make an offer too
export function releaseOffers(c, p, teams, fromTi, { room = () => Infinity, min = 0.8, yr = 0, rand = Math.random, keep = () => true, last = true, own = false } = {}) {
  if (!c || !p) return [];
  const all = contractOffers(c, p, teams, fromTi, rand, { room, min, yr });
  const out = all.filter((o) => (own ? o.own || o.ti !== fromTi : !o.own && o.ti !== fromTi) && (o.own || keep(o)));
  out.why = all.why || [];
  if (!out.length && last) {
    const l = cutLanding(c, p, teams, fromTi, { room, min });
    if (l) out.push({ ti: l.ti, own: false, yrs: 1, sal: l.sal, capped: true, perks: [], ...roleAt(teams[l.ti], p, c.key) });
  }
  return out;
}

// the record while he weighs the offers: held off every roster and off the market list
export function freeAgentRecord(p, fromTi, { yr, sp, why = null, expired = false } = {}) {
  return { yr, sp, from: fromTi, why, expired, list: null, p: { ...p, cutFor: undefined, contract: 0, salary: 0 } };
}
