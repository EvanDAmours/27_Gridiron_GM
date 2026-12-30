// Career Mode, the off-season program: when his season ends, you pick how he spends the months before
// camp, and it shows up at the birthday (the year turning, after the draft). Speed school, the weight room
// and the film room each grow a different part of his game; rest and rehab is for the old and the hurt (the
// years take less, and a bad injury heals some). The young gain most: a 22-year-old comes back a different
// player, a 33-year-old buys a year. The report waits for him at camp.

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// his skills, by the work that grows them (anything else counts as technique: the film room)
const SPEED = new Set(["burst", "elusiveness", "separation", "deepSpd", "mobility", "getOff", "pursuit", "recovery", "range", "yac", "agility", "athleticism", "blitzing"]);
const POWER = new Set(["breakTkl", "stiffArm", "blocking", "passBlock", "runBlock", "bullRush", "power", "strength", "tackling", "shedBlock", "toughness", "press", "armStr", "anchor", "catchTraffic", "runStop", "balance", "motor"]);
const skillKind = (k) => (SPEED.has(k) ? "speed" : POWER.has(k) ? "power" : "film");
export const skillsOfKind = (posAttrs, kind) => Object.keys(posAttrs || {}).filter((k) => typeof posAttrs[k] === "number" && skillKind(k) === kind);

export const CAMPS = [
  { id: "speed", name: "Speed school", line: "Sprint coaches, hill runs and a lot of film of his own feet.", grows: "Speed, acceleration, agility and the quick-twitch skills", phys: ["spd", "acc", "agi"] },
  { id: "power", name: "Weight room", line: "Six days a week under the bar, and a diet he hates.", grows: "Strength, stamina and the skills that take a hit or give one", phys: ["str", "end"] },
  { id: "film", name: "Film room", line: "Every snap he played, with the coordinators, all spring.", grows: "Reads, routes, technique, and the coaches' trust", phys: [] },
  { id: "rest", name: "Rest and rehab", line: "Time off, the training room, and nothing that hurts.", grows: "The years take less, and a bad injury heals some", phys: [] },
];
export const campOf = (id) => CAMPS.find((c) => c.id === id) || null;
// the staff's pick when you don't make one: the film room for the young, rest for the old
export const staffCamp = (age) => ((age || 0) >= 31 ? "rest" : "film");

// how much a summer's work moves him, by age (injury prone: a bit less)
export const campScale = (age, prone = false) => (age <= 23 ? 1 : age <= 26 ? 0.8 : age <= 29 ? 0.55 : age <= 32 ? 0.35 : 0.2) * (prone ? 0.85 : 1);

// The program's outcome for player p (before the birthday). Returns { id, ovr: the OVR it adds, decline: the
// share of the years' toll he still pays (rest: half), heal: OVR an injury gives back, trust: coaches' trust,
// phys: { spd: +n }, attrs: { routeRun: +n } }.
export function campResult(p, id, { yr = 0, injHist = [], rand = Math.random } = {}) {
  const camp = campOf(id) || campOf("film"), age = p?.age || 22, s = campScale(age, !!p?.character?.prone);
  const out = { id: camp.id, ovr: 0, decline: 1, heal: 0, trust: 0, phys: {}, attrs: {} };
  if (camp.id === "rest") {
    out.decline = 0.5;
    const hurt = injHist.some((h) => h.yr === yr && (h.wks || 0) >= 4);
    if (hurt) out.heal = 1 + (rand() < 0.5 ? 1 : 0);
    return out;
  }
  out.ovr = Math.round(s * (1.5 + rand() * 2));
  const bump = () => Math.max(1, Math.round(s * (2 + rand() * 4)));
  for (const k of camp.phys) if (typeof p?.[k] === "number" && p[k] < 99) out.phys[k] = Math.min(99 - p[k], bump());
  for (const [k, v] of Object.entries(p?.posAttrs || {})) if (typeof v === "number" && v < 99 && skillKind(k) === camp.id) out.attrs[k] = Math.min(99 - v, bump());
  if (camp.id === "film") out.trust = 6;
  return out;
}

// the program applied to his ratings (the OVR is set by the caller with the year's toll)
export function applyCamp(p, r) {
  if (!r) return p;
  const pa = { ...(p.posAttrs || {}) };
  for (const [k, d] of Object.entries(r.attrs || {})) pa[k] = clamp((pa[k] || 0) + d, 1, 99);
  const phys = {};
  for (const [k, d] of Object.entries(r.phys || {})) phys[k] = clamp((p[k] || 0) + d, 1, 99);
  return { ...p, ...phys, posAttrs: pa };
}

// the report he gets at camp: what the summer did, and how he comes back
export function campReport(r, { yr, ovr0, ovr1, age }) {
  const camp = campOf(r?.id) || campOf("film");
  const gains = [...Object.entries(r?.phys || {}), ...Object.entries(r?.attrs || {})].filter(([, d]) => d > 0).sort((a, b) => b[1] - a[1]);
  return { yr, id: camp.id, ovr0, ovr1, age, gains: gains.slice(0, 6), heal: r?.heal || 0, trust: r?.trust || 0, eased: (r?.decline ?? 1) < 1, ...(r?.mentor ? { mentor: r.mentor } : {}) };
}
