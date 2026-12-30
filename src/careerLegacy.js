// Career Mode: his legacy in the record book. For the stats his position is about, where he stands
// against four marks: his club's single-season record and its all-time leader, and the NFL's
// single-season and career records (the real books through 2025, plus everything this league has
// done since: records.js, careerRecords.js, history.js). The moments (a club record, a place in the
// club's top ten, the NFL's top 25) are each news once.
import { RECORD_DEFS, recordValue } from "./records.js";
import { nflCareer, newCareerBook, careerStanding } from "./careerRecords.js";
import { teamCareer, teamCareers, franchiseBoard } from "./history.js";
import { seasonWith } from "./stints.js";

// the stats each career position chases
export const LEGACY_KEYS = { QB: ["passYds", "passTD"], RB: ["rushYds", "rushTD", "recYds"], WR: ["rec", "recYds", "recTD"], TE: ["rec", "recYds", "recTD"], LB: ["sacks", "ints"], DE: ["sacks"] };
const LABEL = Object.fromEntries(RECORD_DEFS.map((d) => [d.key, d.label]));
export const fmt = (k, v) => recordValue(k, v || 0);

// rows: [{ key, label, season: { val, club, nfl }, career: { club: { val, rank, leader, next }, nfl: { val, rank, toList, record } } }]
// club / nfl records: { val, name, yr, mine }. ctx: { teams, others, retired } for the club's all-time board.
export function legacyRows(me, careerKey, ab, book, ctx) {
  if (!me || !ab) return [];
  const keys = LEGACY_KEYS[careerKey] || [];
  const stand = Object.fromEntries(careerStanding(me, [...(ctx.teams || []).flatMap((t) => [...(t.roster || []), ...(t.ir || [])]), ...(ctx.others || [])]).map((r) => [r.key, r]));
  const cbook = { ...newCareerBook(), ...(book?.career || {}) };
  const rec = (r) => (r ? { val: r.val, name: r.name, yr: r.yr ?? r.yrs, mine: r.pid === me.id } : null);
  return keys.map((key) => {
    const board = franchiseBoard(ab, key, ctx, 10), at = board.findIndex((r) => r.pid === me.id);
    const clubCareer = teamCareer(me, ab, ab)[key] || 0, s = stand[key];
    return {
      key, label: LABEL[key] || key,
      season: { val: me.ss?.[key] || 0, clubVal: seasonWith(me, ab, ab)[key] || 0, club: rec(book?.franchise?.[ab]?.[key]), nfl: rec(book?.best?.[key]) },
      career: {
        club: { val: clubCareer, rank: at >= 0 ? at + 1 : null, leader: board[0] ? { val: board[0].v, name: board[0].name, mine: board[0].pid === me.id } : null, tenth: board[9]?.v ?? 0, next: at > 0 ? { val: board[at - 1].v, name: board[at - 1].name } : null },
        nfl: { val: nflCareer(me, key), rank: s?.rank ?? null, toList: s?.toList ?? null, next: s?.next || null, record: rec(cbook[key]) },
      },
    };
  });
}

// His place in the books, a line each, for every club he's played for and the NFL: the records he holds
// (club single-season, club all-time, the NFL's) and his top-10 places (top 25 in the NFL), the
// biggest first. A club's lines count only his games for it (stints.js); the NFL's count them all.
// nameOf(ab): the club's full name ("Kansas City Chiefs"). Returns [{ id, text, scope, rank, rec }].
const ORD = (n) => { const s = ["th", "st", "nd", "rd"], v = n % 100; return `${n}${s[(v - 20) % 10] || s[v] || s[0]}`; };
export function recordLines(me, careerKey, curAb, book, ctx, nameOf = (ab) => ab) {
  if (!me) return [];
  const keys = LEGACY_KEYS[careerKey] || [], out = [];
  const stand = Object.fromEntries(careerStanding(me, [...(ctx.teams || []).flatMap((t) => [...(t.roster || []), ...(t.ir || [])]), ...(ctx.others || [])]).map((r) => [r.key, r]));
  const cbook = { ...newCareerBook(), ...(book?.career || {}) };
  for (const key of keys) {
    const l = (LABEL[key] || key).toLowerCase();
    if (book?.best?.[key]?.pid === me.id) out.push({ id: `ns:${key}`, text: `NFL single-season record, ${l} (${fmt(key, book.best[key].val)}, ${book.best[key].yr})`, scope: "nfl", rank: 1, rec: true });
    if (cbook[key]?.pid === me.id) out.push({ id: `n1:${key}`, text: `NFL all-time record, ${l}`, scope: "nfl", rank: 1, rec: true });
    else if (stand[key]?.rank) out.push({ id: `nr:${key}`, text: `${ORD(stand[key].rank)} all time, NFL ${l}`, scope: "nfl", rank: stand[key].rank, rec: false });
  }
  for (const ab of Object.keys(teamCareers(me, curAb))) {
    for (const key of keys) {
      const l = (LABEL[key] || key).toLowerCase(), fr = book?.franchise?.[ab]?.[key];
      if (fr?.pid === me.id) out.push({ id: `cs:${ab}:${key}`, text: `${nameOf(ab)} single-season record, ${l} (${fmt(key, fr.val)}, ${fr.yr})`, scope: ab, rank: 1, rec: true });
      const at = franchiseBoard(ab, key, ctx, 10).findIndex((r) => r.pid === me.id);
      if (at >= 0) out.push({ id: `cr:${ab}:${key}`, text: at === 0 ? `${nameOf(ab)} all-time leader, ${l}` : `${ORD(at + 1)} all time, ${nameOf(ab)} ${l}`, scope: ab, rank: at + 1, rec: at === 0 });
    }
  }
  // the NFL's first, then the records, then the best places
  return out.sort((a, b) => (b.scope === "nfl") - (a.scope === "nfl") || b.rec - a.rec || a.rank - b.rank);
}

// The legacy moments these rows have earned and he hasn't been told about: [{ id, text, big }].
// had: career.legacy ({ id: yr }). club: his club's name ("Packers").
export function legacyEvents(rows, had = {}, { yr, ab, club }) {
  const out = [], add = (id, text, big = false) => { if (!had[id]) out.push({ id, text, big }); };
  for (const r of rows) {
    const l = r.label.toLowerCase(), cs = r.season.club, ns = r.season.nfl, cc = r.career.club, nc = r.career.nfl;
    if (cs?.mine && +cs.yr === +yr && (r.season.clubVal ?? r.season.val) > 0) add(`cs:${ab}:${r.key}:${yr}`, `The ${club} single-season ${l} record: ${fmt(r.key, r.season.clubVal ?? r.season.val)}`);
    if (ns?.mine && +ns.yr === +yr && r.season.val > 0) add(`ns:${r.key}:${yr}`, `The NFL single-season ${l} record: ${fmt(r.key, r.season.val)}`, true);
    if (cc.rank && cc.rank <= 10) add(`c10:${ab}:${r.key}`, `Top 10 in ${club} history in ${l}`);
    if (cc.rank === 1) add(`c1:${ab}:${r.key}`, `The ${club}' all-time leader in ${l}`, true);
    if (nc.rank && nc.rank <= 25) add(`n25:${r.key}`, `Top 25 in NFL history in ${l}`);
    if (nc.rank && nc.rank <= 10) add(`n10:${r.key}`, `Top 10 in NFL history in ${l}`, true);
    if (nc.record?.mine) add(`n1:${r.key}`, `The NFL's all-time leader in ${l}`, true);
  }
  return out;
}
