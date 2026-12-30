// A season split by club. A player traded or signed mid-season keeps what he did with each club apart:
// his club's records and its all-time board count only his games for that club (the NFL's count all of
// them). Before each week's games every player is stamped with his club (p.stint: { tm, off, by }): off
// is his season line when he got there, by what he did at the clubs he left this season.
const nums = (ss) => { const o = {}; for (const [k, v] of Object.entries(ss || {})) if (typeof v === "number") o[k] = v; return o; };
const plus = (a, b) => { const o = { ...(a || {}) }; for (const [k, v] of Object.entries(b || {})) o[k] = (o[k] || 0) + v; return o; };
const minus = (a, b) => { const o = {}; for (const [k, v] of Object.entries(a || {})) { const d = v - (b?.[k] || 0); if (d) o[k] = Math.max(0, d); } return o; };

// Before the week's games: anyone at a new club since last week starts a new stint. (The first stamp of a
// season, or of a save from before stints, gives everything he has so far to the club he's at.)
export function stampStints(teams) {
  for (const t of teams || []) {
    if (!t?.ab) continue;
    for (const p of [...(t.roster || []), ...(t.ir || []), ...(t.ps || [])]) {
      const s = p.stint, ss = p.ss || {};
      if (!s || (ss.gp || 0) < (s.off?.gp || 0)) { p.stint = { tm: t.ab, off: null }; continue; } // (a new season: stats reset)
      if (s.tm === t.ab) continue;
      const part = minus(nums(ss), s.off);
      p.stint = { tm: t.ab, off: nums(ss), by: { ...(s.by || {}), [s.tm]: plus(s.by?.[s.tm], part) } };
    }
  }
}
// What he's done this season with one club (his whole season line if there's no stint yet and ab is where he is).
export function seasonWith(p, ab, curAb = null) {
  const s = p?.stint;
  if (!s) return ab && ab === curAb ? p?.ss || {} : {};
  const out = s.tm === ab ? minus(nums(p.ss), s.off) : {};
  return s.by?.[ab] ? plus(out, s.by[ab]) : out;
}
// The year's line in his history (sh) as a club saw it: a split season (sp: the clubs he left that year) gives
// the final club the rest.
export function shWith(s, ab) {
  if (!s) return {};
  if (!s.sp) return s.tm === ab ? s : {};
  let own = {};
  if (s.tm === ab) { let left = {}; for (const part of Object.values(s.sp)) left = plus(left, part); own = minus(nums(s), left); }
  return s.sp[ab] ? plus(own, s.sp[ab]) : own;
}
