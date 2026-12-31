// Career Mode, the veteran: a young player (his first three seasons, 25 or under) whose club has a veteran
// at his spot (29 or older, a real player) gets an offer in camp: learn from him, or go your own way. Some
// veterans mean it; some see the kid who's after their job (the closer he is to taking it, the likelier),
// and a shared last name makes it personal one way or the other. Mid-season there's a moment: a warm one
// stays late with him; a cold one freezes him out, and he can keep his head down or have it out (which
// can win the veteran over, or start a feud the coaches don't like). What he learned shows at the
// birthday, beside the off-season program.

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const MENTOR_VET_AGE = 29, MENTOR_YOUNG_AGE = 25, MENTOR_YEARS = 3, MENTOR_WEEK = 7;
const last = (n) => String(n || "").trim().split(/\s+/).pop().toLowerCase();
export const sameName = (a, b) => !!a && !!b && last(a) === last(b);

// the veteran on his club at his spot (pos: the roster position) who could take him on, if any
export function mentorFor(roster = [], me, pos) {
  if (!me) return null;
  return roster.filter((p) => p && p.id !== me.id && !p.career && p.pos === pos && (p.age || 0) >= MENTOR_VET_AGE && (p.ovr || 0) >= 74).sort((a, b) => b.ovr - a.ovr)[0] || null;
}
// is an offer due this camp? (young, early, not offered yet this year; a second year with the same one is
// offered again)
export const mentorDue = (c, me, yr, sp) => !!c && !c.retired && !!me && sp === "preseason" && (me.age || 0) <= MENTOR_YOUNG_AGE && (c.seasons || []).length < MENTOR_YEARS && c.mentor?.yr !== yr;

// warm or cold: the closer the kid is to his job, the colder; a shared name pushes it either way (a coin
// he flips once); last year's mood carries over with the same man
export function mentorMood(vet, me, prev = null, rand = Math.random) {
  if (prev && prev.pid === vet.id && prev.mood) return prev.status === "turned" ? "warm" : prev.mood;
  let p = clamp(0.25 + ((me.ovr || 60) - (vet.ovr || 80) + 8) * 0.04, 0.1, 0.7);
  if (sameName(vet.name, me.name)) p = rand() < 0.5 ? 0.85 : 0.1;
  return rand() < p ? "cold" : "warm";
}

// the offer's words: [headline, what he says]
export function offerText(vet, me, mood, again = false) {
  const vf = String(vet.name).split(" ")[0], mf = String(me.name).split(" ")[0], twin = sameName(vet.name, me.name);
  if (again) return mood === "warm" ? `"Same time next year, ${mf}? I'm not done with you."` : `"The coaches want me to keep working with you. Their idea, not mine."`;
  if (twin) return mood === "warm" ? `"No relation, but I'll call you cousin anyway. You want to learn this league? Stick with me, ${mf}."` : `"No relation. I want that clear. The coaches think I should show you around."`;
  return mood === "warm" ? `"I was you once. Film at six, extra work after practice. You in, ${mf}?"` : `"Coach says I'm supposed to help you out. So. You want help or not?"`;
}

// the mid-season moment. Warm: no choice. Cold: "head" (keep your head down) or "confront".
// Returns { status, trust, text }.
export function mentorBeat(m, choice, me, rand = Math.random) {
  const vf = String(m.name).split(" ")[0], mf = String(me?.name || "").split(" ")[0];
  if (m.mood === "warm") return { status: "on", trust: 3, text: `${vf} stays an hour after practice to walk ${mf} through the film. The coaches see it.` };
  if (choice === "head") return { status: "off", trust: 0, text: `${mf} keeps his head down. ${vf} keeps his distance. Nobody learns anything, but nobody gets hurt.` };
  const p = clamp(0.5 + ((m.vetOvr || 80) - (me?.ovr || 70)) * 0.02, 0.3, 0.7);
  return rand() < p
    ? { status: "turned", trust: 4, text: `It gets loud in the film room. Then ${vf} laughs. "Fine. You've got guts." From then on he's in ${mf}'s corner.` }
    : { status: "feud", trust: -8, text: `It gets loud in the film room, then it gets out. The coaches have to separate them, and the papers have the story by morning.` };
}
// the moment the season brings: once he's accepted, week seven (or later) of the regular season
export const beatDue = (c, yr, sp, wk) => !!c?.mentor && c.mentor.yr === yr && c.mentor.status === "on" && !c.mentor.beat && sp === "regular" && wk >= MENTOR_WEEK;

// What the moment does to him, there and then (and the card says so): { trust, ovr, attrs: { key: +/-n } }.
// Warm: the extra work shows in his weakest reads-and-technique skills. Won over: more. A feud: the coaches
// pull his reps, and it costs him. Head down: nothing either way. skills: his film skills, weakest first.
export function beatEffect(status, me, skills = [], rand = Math.random) {
  const young = (me?.age || 0) <= 23, attrs = {}, n = status === "turned" ? 3 : status === "on" || status === "feud" ? 2 : 0;
  for (const k of skills.slice(0, n)) {
    const v = me?.posAttrs?.[k]; if (typeof v !== "number") continue;
    if (status === "feud") { if (v > 30) attrs[k] = -Math.min(v - 30, 2); }
    else if (v < 99) attrs[k] = Math.min(99 - v, (status === "turned" ? 3 : 2) + Math.floor(rand() * 2));
  }
  const ovr = status === "turned" ? (young ? 3 : 2) : status === "on" ? (young ? 2 : 1) : status === "feud" ? -1 : 0;
  return { trust: { on: 3, turned: 4, off: 0, feud: -8 }[status] ?? 0, ovr, attrs };
}
// the effect in words: "+2 OVR, +3 Read Def, +3 coach trust" (label: a skill key's name)
export function effectLine(e, label = (k) => k) {
  const sg = (d) => (d > 0 ? `+${d}` : `${d}`), bits = [];
  if (e?.ovr) bits.push(`${sg(e.ovr)} OVR`);
  for (const [k, d] of Object.entries(e?.attrs || {})) if (d) bits.push(`${sg(d)} ${label(k)}`);
  if (e?.trust) bits.push(`${sg(e.trust)} coach trust`);
  return bits.length ? bits.join(", ") : "No change to his ratings or the coaches' trust.";
}

// what a season with him taught (at the birthday; not when the moment already paid it out, as it does now): the reads and technique of the position (the
// skills keys), more when a cold one was won over. Returns { ovr, attrs, name } or null.
export function mentorGains(m, me, skills = [], yr, rand = Math.random) {
  if (!m || m.paid || m.yr !== yr || !["on", "turned"].includes(m.status) || !m.beat) return null;
  const big = m.status === "turned", young = (me.age || 0) <= 23;
  const ovr = (young ? 2 : 1) + (big ? 1 : 0);
  const attrs = {};
  for (const k of skills.slice(0, 3)) { const v = me.posAttrs?.[k]; if (typeof v === "number" && v < 99) attrs[k] = Math.min(99 - v, (big ? 3 : 2) + Math.floor(rand() * 3)); }
  return { ovr, attrs, name: m.name };
}
