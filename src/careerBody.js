// Career Mode, his body: how tall, how heavy and where he's from, chosen when he's made. The body sets his
// ceilings for good: no camp, skill point or trait takes a rating past what his frame allows. Heavier: the
// strength and the hits, a step slower; lighter: quicker, pushed around. Taller: the jump ball and the high
// point, slower cuts; shorter: quicker feet, a smaller catch radius. At the middle of his position's range
// nothing is capped. Where he's from shows on his card, and a club from his home state makes him the
// hometown kid.

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const up = (z) => Math.max(0, z), down = (z) => Math.max(0, -z);

// height (inches) and weight (lb) by position: [min, max, the usual]
export const BODY = {
  QB: { ht: [71, 78, 75], wt: [200, 245, 222] },
  RB: { ht: [66, 74, 70], wt: [185, 235, 210] },
  WR: { ht: [68, 78, 73], wt: [170, 225, 198] },
  TE: { ht: [74, 80, 77], wt: [235, 270, 252] },
  LB: { ht: [71, 77, 74], wt: [220, 260, 240] },
  DE: { ht: [73, 79, 76], wt: [240, 290, 265] },
};
export const bodyDefault = (key) => { const b = BODY[key] || BODY.QB; return { ht: b.ht[2], wt: b.wt[2] }; };
export const clampBody = (key, ht, wt) => { const b = BODY[key] || BODY.QB; return { ht: clamp(Math.round(ht), b.ht[0], b.ht[1]), wt: clamp(Math.round(wt / 5) * 5, b.wt[0], b.wt[1]) }; };
export const htText = (ht) => `${Math.floor(ht / 12)}'${ht % 12}"`;

// how far from the usual: -1 (the small end of the range) to 1 (the big end)
function zOf(key, ht, wt) { const b = BODY[key] || BODY.QB; const z = (v, [lo, hi, mid]) => clamp(v >= mid ? (v - mid) / Math.max(1, hi - mid) : (v - mid) / Math.max(1, mid - lo), -1, 1); return { h: z(ht, b.ht), w: z(wt, b.wt) }; }

// the position skills a frame helps or limits: [skill, how much a tall (h) or heavy (w) frame takes off,
// as signed weights: positive = the big end limits it, negative = the small end does]
const SKILL_FX = {
  QB: [["readDef", { h: -8 }], ["mobility", { h: 6, w: 8 }]],
  RB: [["elusiveness", { h: 6, w: 8 }], ["breakTkl", { w: -10 }], ["burst", { w: 6 }]],
  WR: [["catchTraffic", { h: -10 }], ["separation", { h: 8, w: 4 }], ["bodyCtrl", { h: 4 }]],
  TE: [["blocking", { w: -10 }], ["seaming", { w: 8 }], ["redZone", { h: -8 }]],
  LB: [["coverage", { w: 8 }], ["shedBlock", { w: -10 }], ["pursuit", { w: 6 }]],
  DE: [["bullRush", { w: -10 }], ["spin", { w: 8 }], ["swim", { h: -6 }]],
};
const fx = (z, wt) => (wt > 0 ? up(z) * wt : down(z) * -wt);

// his ceilings: { spd, acc, agi, str, jmp, end, posAttrs: { skill: cap } } (only what's under 99)
export function bodyCaps(key, ht, wt) {
  const { h, w } = zOf(key, ht, wt), r = (v) => clamp(Math.round(v), 60, 99);
  const caps = { spd: r(99 - 9 * up(w) - 3 * up(h)), acc: r(99 - 7 * up(w) - 2 * up(h)), agi: r(99 - 9 * up(h) - 5 * up(w)), str: r(99 - 12 * down(w)), jmp: r(99 - 9 * down(h) - 4 * up(w)), end: r(99 - 6 * up(w)) };
  const pa = {};
  for (const [k, e] of SKILL_FX[key] || []) { const c = r(99 - fx(h, e.h || 0) - fx(w, e.w || 0)); if (c < 99) pa[k] = c; }
  const out = {}; for (const [k, v] of Object.entries(caps)) if (v < 99) out[k] = v;
  if (Object.keys(pa).length) out.posAttrs = pa;
  return out;
}
// a player held to his ceilings (only the ratings over one change)
export function capBody(p, caps) {
  if (!p || !caps) return p;
  let out = p;
  for (const [k, c] of Object.entries(caps)) if (k !== "posAttrs" && typeof p[k] === "number" && p[k] > c) out = { ...out, [k]: c };
  const pa = caps.posAttrs; if (pa && p.posAttrs) { let q = null; for (const [k, c] of Object.entries(pa)) if (typeof p.posAttrs[k] === "number" && p.posAttrs[k] > c) (q ||= { ...p.posAttrs })[k] = c; if (q) out = { ...out, posAttrs: q }; }
  return out;
}
export const capOf = (caps, k) => caps?.posAttrs?.[k] ?? caps?.[k] ?? 99;

// what the frame means, in a line: the two ceilings it sets lowest, and what it's good for
export function bodyNote(key, ht, wt, labels = {}) {
  const { h, w } = zOf(key, ht, wt), caps = bodyCaps(key, ht, wt);
  const PHYS = { spd: "speed", acc: "acceleration", agi: "agility", str: "strength", jmp: "jumping", end: "stamina" };
  const all = [...Object.entries(caps).filter(([k]) => k !== "posAttrs"), ...Object.entries(caps.posAttrs || {})].sort((a, b) => a[1] - b[1]).slice(0, 2);
  const good = [h > 0.3 && "the high point", h < -0.3 && "quick feet", w > 0.3 && "taking and giving a hit", w < -0.3 && "a quick first step"].filter(Boolean);
  const lim = all.map(([k, v]) => `${PHYS[k] || (labels[k] || k).toLowerCase()} tops out at ${v}`);
  if (!lim.length) return "The usual frame for the position: nothing capped.";
  return `${good.length ? `Built for ${good.join(" and ")}. ` : ""}Ceilings: ${lim.join(", ")}.`;
}

// ---- where he's from: a place and the clubs of its state (TEAMS' abbreviations) ----
export const HOMETOWNS = [
  ["Houston, Texas", ["HOU", "DAL"]], ["Dallas, Texas", ["DAL", "HOU"]], ["Miami, Florida", ["MIA", "TB", "JAX"]], ["Tampa, Florida", ["TB", "MIA", "JAX"]],
  ["Jacksonville, Florida", ["JAX", "MIA", "TB"]], ["Atlanta, Georgia", ["ATL"]], ["Los Angeles, California", ["LAR", "LAC", "SF"]], ["Oakland, California", ["SF", "LAR", "LAC"]],
  ["New Orleans, Louisiana", ["NO"]], ["Baton Rouge, Louisiana", ["NO"]], ["Birmingham, Alabama", []], ["Jackson, Mississippi", []], ["Columbus, Ohio", ["CLE", "CIN"]],
  ["Cleveland, Ohio", ["CLE", "CIN"]], ["Pittsburgh, Pennsylvania", ["PIT", "PHI"]], ["Philadelphia, Pennsylvania", ["PHI", "PIT"]], ["Detroit, Michigan", ["DET"]],
  ["Chicago, Illinois", ["CHI"]], ["Charlotte, North Carolina", ["CAR"]], ["Columbia, South Carolina", []], ["Nashville, Tennessee", ["TEN"]], ["Memphis, Tennessee", ["TEN"]],
  ["Baltimore, Maryland", ["BAL", "WAS"]], ["Washington, D.C.", ["WAS", "BAL"]], ["Newark, New Jersey", ["NYG", "NYJ"]], ["Brooklyn, New York", ["NYG", "NYJ", "BUF"]], ["Boston, Massachusetts", ["NE"]],
  ["Phoenix, Arizona", ["ARI"]], ["Seattle, Washington", ["SEA"]], ["Denver, Colorado", ["DEN"]], ["Kansas City, Missouri", ["KC"]], ["St. Louis, Missouri", ["KC"]],
  ["Indianapolis, Indiana", ["IND"]], ["Minneapolis, Minnesota", ["MIN"]], ["Milwaukee, Wisconsin", ["GB"]], ["Las Vegas, Nevada", ["LV"]], ["Salt Lake City, Utah", []],
  ["Omaha, Nebraska", []], ["Toronto, Ontario", []], ["Honolulu, Hawaii", []], ["Lagos, Nigeria", []], ["Sydney, Australia", []],
];
export const homeClubs = (home) => (HOMETOWNS.find(([p]) => p === home) || [null, []])[1];
export const isHometown = (home, ab) => !!ab && homeClubs(home).includes(ab);
