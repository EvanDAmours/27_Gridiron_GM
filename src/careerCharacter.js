// Career Mode: who he is off the field. Rolled once when a career starts, and he can be more than one:
// injury prone (hurt more often, slower to develop, a lower ceiling), an addict (failed tests mean
// suspensions that grow with each one, and a club runs out of patience), a felon (arrests mean
// suspensions; a murder charge ends the career). Most players are none of these.

export const DRUGS = {
  marijuana: { label: "marijuana", p: 0.022, wks: [1, 2], od: 0 },
  codeine: { label: "codeine cough syrup", p: 0.024, wks: [2, 3], od: 0.0006 },
  cocaine: { label: "cocaine", p: 0.026, wks: [3, 5], od: 0.0012 },
  meth: { label: "meth", p: 0.028, wks: [4, 6], hard: true, od: 0.0015 },
  heroin: { label: "heroin", p: 0.03, wks: [6, 8], hard: true, od: 0.0025 },
};
export const DRUG_KEYS = Object.keys(DRUGS);
export const FELONY_P = 0.011; // a week, so about one season in six brings an arrest
export const PRONE_XP = 0.75, PRONE_CAP = 88; // (injury prone: three quarters of the XP, and he tops out lower)
export const CHECKS = 17; // game checks in a season

export function rollCharacter(rand = Math.random) {
  const ch = {};
  if (rand() < 0.18) ch.prone = true;
  if (rand() < 0.14) ch.drug = DRUG_KEYS[Math.floor(rand() * DRUG_KEYS.length)];
  if (rand() < 0.1) ch.felon = true;
  return ch;
}
export const isClean = (ch) => !ch || (!ch.prone && !ch.drug && !ch.felon);

// The tags, for his card: [label, what it means]
export function characterTags(ch) {
  if (!ch) return [];
  const out = [];
  if (ch.prone) out.push(["Injury prone", `Hurt more often, develops slower and tops out at ${PRONE_CAP}.`]);
  if (ch.drug) out.push([`Addict: ${DRUGS[ch.drug]?.label || ch.drug}`, "A failed test is a suspension, longer each time. Three and his club lets him go."]);
  if (ch.felon) out.push(["Felon", "Trouble with the law: an arrest is a suspension, and the worst can end his career."]);
  return out;
}

const range = (rand, [a, b]) => a + Math.floor(rand() * (b - a + 1));
const W = (n) => `${n} game${n === 1 ? "" : "s"}`;

// One week off the field for the career player (p, on club t): maybe a failed test or an arrest. Changes
// p (the suspension, his record) and says what happened: release (his club cuts him) or banned (his career
// is over). Nothing while he's already serving a suspension or out of the league.
export function characterWeek(p, t, { yr, wk, rand = Math.random } = {}) {
  const ch = p?.character;
  if (!ch || p.banned || p.died) return null;
  const club = t ? `${t.city} ${t.name}` : "his club", pos = p.pos;
  // the worst of it: an overdose (the harder the drug, and the more he's failed tests, the likelier), even mid-suspension
  if (ch.drug && rand() < (DRUGS[ch.drug]?.od || 0) * (1 + 0.5 * (p.drugStrikes || 0))) {
    p.died = "overdose"; p.suspended = false; p.suspWksLeft = null;
    (p.incidents ||= []).push({ yr, wk, k: "overdose", wks: null });
    return { k: "overdose", died: true, head: `${p.name} dies at ${p.age}`, text: `The ${club} ${pos} was found dead at his home this week. The medical examiner ruled it an accidental overdose. The league and his teammates are in mourning.` };
  }
  if (p.suspended || p.cutFor) return null;
  /* (cut once and he chose to keep playing, careerCut.js: the habit stays, a little worse) */
  if (ch.drug && DRUGS[ch.drug] && rand() < DRUGS[ch.drug].p * (ch.relapse ? 1.3 : 1)) {
    const d = DRUGS[ch.drug], n = (p.drugStrikes || 0) + 1;
    const wks = Math.min(17, Math.round(range(rand, d.wks) * (1 + 0.6 * (n - 1))));
    p.drugStrikes = n; p.suspended = true; p.suspWksLeft = wks;
    (p.incidents ||= []).push({ yr, wk, k: "drug", drug: ch.drug, wks });
    const release = n >= 3 || (n >= 2 && d.hard && rand() < 0.5);
    if (release) p.cutFor = "drugs";
    const head = `${p.name} suspended ${W(wks)} after a failed drug test`;
    const text = `The ${club} ${pos} tested positive for ${d.label}${n > 1 ? `, his ${n === 2 ? "second" : n === 3 ? "third" : `${n}th`} failed test` : ""}. The league suspended him ${W(wks)} without pay.${release ? ` The ${t?.name || "club"} have seen enough: they're releasing him.` : n === 1 ? " He enters the league's treatment program." : " Another failed test could cost him his job."}`;
    return { k: "drug", wks, head, text, release, why: `Failed drug test: ${d.label}${n > 1 ? ` (strike ${n})` : ""}`, strike: n };
  }
  if (ch.felon && rand() < FELONY_P) {
    const r = rand(), n = (p.felonies || 0) + 1;
    p.felonies = n;
    if (r < 0.06) {
      p.banned = true; p.suspended = true; p.suspWksLeft = null;
      (p.incidents ||= []).push({ yr, wk, k: "murder", wks: null });
      return { k: "murder", banned: true, head: `${p.name} charged with murder`, text: `Police arrested the ${club} ${pos} this week and charged him with murder. He's being held without bail, the club has released him and the league has banned him indefinitely. His career is over.` };
    }
    const dv = r < 0.53, wks = range(rand, dv ? [2, 3] : [1, 3]) + (n - 1);
    p.suspended = true; p.suspWksLeft = wks;
    (p.incidents ||= []).push({ yr, wk, k: dv ? "dv" : "assault", wks });
    const release = n >= 3;
    if (release) p.cutFor = "felony";
    const head = dv ? `${p.name} arrested on domestic violence charges` : `${p.name} arrested for assault`;
    const text = `${dv ? `The ${club} ${pos} was arrested on domestic violence charges` : `The ${club} ${pos} was arrested after a fight outside a nightclub and charged with assault`}. The league suspended him ${W(wks)} under the personal conduct policy.${release ? ` It's his third arrest, and the ${t?.name || "club"} are releasing him.` : n > 1 ? " It's not his first arrest, and the club's patience is running out." : ""}`;
    return { k: dv ? "dv" : "assault", wks, head, text, release, why: dv ? "Arrested on domestic violence charges" : "Arrested for assault", strike: n };
  }
  return null;
}

// What he's earned: the checks banked (career.earned) plus this season's so far. Pay is per game
// played by his club (17 checks a season); a suspended game is a check he doesn't get.
export const earnedCheck = (salary) => Math.round(((salary || 0) / CHECKS) * 1000) / 1000;
export const money = (m) => (m >= 1000 ? `$${(m / 1000).toFixed(2)}B` : m >= 100 ? `$${Math.round(m)}M` : `$${(Math.round(m * 10) / 10).toFixed(1)}M`);
// The line in his news when the career starts (nothing for a clean record)
export function characterNote(ch) {
  const tg = characterTags(ch);
  return tg.length ? `The scouts' file on him: ${tg.map((x) => x[0].toLowerCase()).join(", ")}. ${tg.map((x) => x[1]).join(" ")}` : null;
}

// Where and when he was born (the memorial card): seeded by his id, so it never changes
const HOMETOWNS = ["Palm Bay, Florida", "Belle Glade, Florida", "Valdosta, Georgia", "Beaumont, Texas", "Odessa, Texas", "Massillon, Ohio", "Youngstown, Ohio", "Aliquippa, Pennsylvania", "Compton, California", "Long Beach, California", "Mobile, Alabama", "Hattiesburg, Mississippi", "Baton Rouge, Louisiana", "Shreveport, Louisiana", "Gary, Indiana", "Flint, Michigan", "Camden, New Jersey", "Memphis, Tennessee", "Tulsa, Oklahoma", "Fayetteville, North Carolina", "Sumter, South Carolina", "Chesapeake, Virginia", "Omaha, Nebraska", "Akron, Ohio"];
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const hash = (s) => { let h = 2166136261; for (const ch of String(s)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0; return h; };
export function birthOf(pid, age, yr) {
  const h = hash(pid), m = h % 12, d = 1 + ((h >>> 4) % 28), sfx = d % 10 === 1 && d !== 11 ? "st" : d % 10 === 2 && d !== 12 ? "nd" : d % 10 === 3 && d !== 13 ? "rd" : "th";
  const y = (yr || 2026) - (age || 22) - (m >= 8 ? 1 : 0); // (the season's in the fall: a birthday late in the year hasn't come yet)
  return { date: `${MONTHS[m]} ${d}${sfx}, ${y}`, home: HOMETOWNS[(h >>> 9) % HOMETOWNS.length] };
}
