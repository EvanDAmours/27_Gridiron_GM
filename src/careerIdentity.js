// Career Mode: who he is before he plays a down. Random names drawn from real NFL players of the last
// fifteen years or so (a first name from one, a last name from another; now and then a famous football
// family's), and the archetypes a position can start from (where his
// ratings lean: a power back runs through tackles, an elusive one makes people miss).

// ---- names (real NFL players, about 2010 to now) ----
export const FIRST_NAMES = [
  "Tom", "Peyton", "Drew", "Aaron", "Patrick", "Josh", "Lamar", "Joe", "Justin", "Jalen", "Russell", "Cam", "Matt", "Philip",
  "Ben", "Eli", "Andrew", "Dak", "Kirk", "Derek", "Tua", "Trevor", "Kyler", "Baker", "Jared", "Ryan", "Deshaun", "Jameis",
  "Marcus", "Teddy", "Christian", "Derrick", "Saquon", "Ezekiel", "Alvin", "Todd", "Marshawn", "Adrian", "Jamaal", "Dalvin",
  "Nick", "Austin", "Jonathan", "Breece", "Bijan", "Travis", "Rob", "George", "Mark", "Tony", "Jason", "Zach", "Kyle",
  "Darren", "Davante", "Tyreek", "Cooper", "Stefon", "Ja'Marr", "CeeDee", "DeAndre", "Julio", "Calvin", "Antonio", "Odell",
  "Mike", "Michael", "Amon-Ra", "Puka", "Garrett", "Terry", "Jaylen", "Tee", "Brandon", "Keenan", "Larry", "Demaryius",
  "Dez", "Emmanuel", "Khalil", "Von", "Myles", "Micah", "Joey", "Maxx", "Cameron", "Chandler", "Bobby", "Luke", "Fred",
  "Darius", "Lavonte", "Roquan", "Richard", "Darrelle", "Jaire", "Tyrann", "Earl", "Kam", "Jamal", "Minkah", "Derwin",
  "Harrison", "Eric", "Ed", "Troy", "Charles", "Jordan", "Trent", "Quenton", "Zack", "Lane", "Tristan", "Taylor", "Jake",
  "Logan", "Evan", "Brock", "Jayden", "Caleb", "Bo", "Drake", "Malik", "Rashee", "Jahmyr", "De'Von", "Sam", "Brian",
  "Keyshawn", "Deebo", "Courtland", "Tank", "Jerry", "Chris", "Dalton", "Marvin", "Rome", "Garrett", "Isiah", "Kenneth",
  "Javonte", "James", "Raheem", "Kareem", "Leonard", "Devin", "Dexter", "Quinnen", "Jeffery", "Trey", "Jabrill",
];
export const LAST_NAMES = [
  "Brady", "Brees", "Rodgers", "Mahomes", "Allen", "Jackson", "Burrow", "Herbert", "Hurts", "Wilson", "Newton", "Ryan",
  "Rivers", "Roethlisberger", "Luck", "Prescott", "Cousins", "Goff", "Stafford", "Tagovailoa", "Lawrence", "Murray",
  "Mayfield", "Watson", "Winston", "Mariota", "Bridgewater", "Stroud", "Purdy", "Love", "Daniels", "Maye", "Nix", "Penix",
  "Henry", "Barkley", "Elliott", "Kamara", "Bell", "Gurley", "Lynch", "Peterson", "Cook", "Chubb", "Taylor", "Hall",
  "Robinson", "Gibbs", "Achane", "Pacheco", "Jacobs", "Mixon", "Swift", "Pollard", "Montgomery", "Ekeler", "Etienne",
  "Gronkowski", "Kittle", "Andrews", "Graham", "Gonzalez", "Witten", "Ertz", "Waller", "Hockenson", "LaPorta", "Bowers",
  "McBride", "Pitts", "Kmet", "Njoku", "Engram", "Goedert", "Adams", "Hill", "Cooper", "Diggs", "Chase", "Jefferson",
  "Lamb", "Hopkins", "Jones", "Johnson", "Brown", "Beckham", "Evans", "Thomas", "Kupp", "Metcalf", "Lockett", "Nacua",
  "McLaurin", "Waddle", "Higgins", "Fitzgerald", "Green", "Bryant", "Edelman", "Golladay", "Ridley", "Moore", "Godwin",
  "Pittman", "Olave", "Addison", "Flowers", "Worthy", "Nabers", "Odunze", "Miller", "Garrett", "Donald", "Parsons", "Mack",
  "Crosby", "Hunter", "Wagner", "Kuechly", "Warner", "David", "Smith", "Leonard", "Sherman", "Revis", "Ramsey", "Gardner",
  "Surtain", "Mathieu", "Chancellor", "Fitzpatrick", "James", "Hyde", "Berry", "Weddle", "Polamalu", "Reed", "Lewis",
  "Urlacher", "Suggs", "Heyward", "Hargrave", "Buckner", "Wilkins", "Sweat", "Burns", "Reddick", "Hendrickson", "Clowney",
  "Highsmith", "Oweh", "Walker", "Harris", "Conner", "Williams", "Young", "Fields", "Richardson", "Ward", "Samuel",
  "Sutton", "Jeudy", "Lazard", "Pickens", "Mostert", "Hunt", "Gordon", "Ingram", "Foreman", "Kelly", "Bates", "Hooker",
];

// ---- football families: last names that now and then come up when you roll a name (what it means is up to you) ----
export const FAMILY_NAMES = ["Manning", "Matthews", "Bosa", "Long", "Winslow", "McCaffrey", "Griese", "Simms", "Hasselbeck", "Harrison", "Sanders", "Slater", "Kalil", "Payton", "Watt", "Kelce", "Gronkowski", "Barber", "Pouncey", "Bennett"];

const pick = (a, rand) => a[Math.floor(rand() * a.length)];
// a random name: now and then one of the football families
export function randomName(rand = Math.random) {
  return { first: pick(FIRST_NAMES, rand), last: rand() < 0.22 ? pick(FAMILY_NAMES, rand) : pick(LAST_NAMES, rand) };
}
// a number that fits the position (the league's usual ranges)
const NUMS = { QB: [1, 19], RB: [20, 39], WR: [1, 19], TE: [80, 89], LB: [40, 59], DE: [90, 99] };
export const randomNumber = (key, rand = Math.random) => { const [a, b] = NUMS[key] || [1, 99]; return a + Math.floor(rand() * (b - a + 1)); };

// ---- archetypes ----
// pa: his position skills, phys: the body (speed, acceleration, agility, strength, jumping, stamina).
// Each leans one way and gives a little back the other, so a rating means the same thing at the start
// whichever he picks. As he levels up every skill grows, and points go where you put them.
export const ARCHETYPES = {
  QB: [
    { id: "arm", name: "Strong Arm", desc: "Throws through any window, deep and on a line. Less touch and not much of a runner.", pa: { armStr: 10, readDef: 2, touch: -3, accuracy: -3, mobility: -4 }, phys: { spd: -2 } },
    { id: "general", name: "Field General", desc: "Reads it, gets it out, puts it on the money. A lesser arm and he stays in the pocket.", pa: { decisions: 7, readDef: 7, pocketAwr: 5, accuracy: 3, armStr: -5, mobility: -6 }, phys: { spd: -3, agi: -2 } },
    { id: "scrambler", name: "Scrambler", desc: "Extends plays and takes off. Fast, elusive, a little loose in the pocket.", pa: { mobility: 12, touch: 2, pocketAwr: -5, accuracy: -4, readDef: -3 }, phys: { spd: 6, acc: 4, agi: 5 } },
  ],
  RB: [
    { id: "power", name: "Power Back", desc: "Runs through arm tackles and finishes falling forward. Not the one to make people miss.", pa: { breakTkl: 10, stiffArm: 8, balance: 5, passBlock: 3, elusiveness: -7, receiving: -5 }, phys: { str: 7, spd: -3, agi: -3 } },
    { id: "elusive", name: "Elusive Back", desc: "Hits the hole and leaves tacklers grabbing air. Lighter, and goes down to contact.", pa: { elusiveness: 11, burst: 6, vision: 3, breakTkl: -7, stiffArm: -5, passBlock: -4 }, phys: { agi: 7, acc: 4, str: -5 } },
    { id: "receiving", name: "Receiving Back", desc: "A third-down weapon: catches it like a receiver and picks up the blitz.", pa: { receiving: 13, passBlock: 5, elusiveness: 2, breakTkl: -6, stiffArm: -6, balance: -3 }, phys: { agi: 2, str: -2 } },
  ],
  WR: [
    { id: "deep", name: "Deep Threat", desc: "Pure speed: runs past the coverage. Raw routes, and not one to win in traffic.", pa: { deepSpd: 11, release: 5, separation: 2, routeRun: -7, catchTraffic: -6, bodyCtrl: -3 }, phys: { spd: 7, acc: 4, str: -5 } },
    { id: "possession", name: "Possession Receiver", desc: "Strong hands, wins the contested ball and moves the chains. Struggles to separate.", pa: { catching: 8, catchTraffic: 11, bodyCtrl: 6, separation: -8, deepSpd: -7, release: -2 }, phys: { str: 5, jmp: 3, spd: -4 } },
    { id: "route", name: "Route Technician", desc: "Gets open on time, every time, with sharp breaks. Not a burner, not a jump-ball man.", pa: { routeRun: 11, separation: 8, release: 3, catchTraffic: -6, deepSpd: -5, bodyCtrl: -3 }, phys: { agi: 5, jmp: -2 } },
  ],
  TE: [
    { id: "blocker", name: "Blocking Tight End", desc: "An extra lineman who seals the edge and stones the rush. A short-area target.", pa: { blocking: 12, passBlock: 10, toughness: 5, routeRun: -8, seaming: -7, receiving: -5 }, phys: { str: 7, spd: -4, agi: -3 } },
    { id: "receiver", name: "Receiving Tight End", desc: "A big receiver: runs the seam and splits the safeties. Gets pushed around blocking.", pa: { receiving: 9, routeRun: 9, seaming: 8, yac: 3, blocking: -9, passBlock: -8 }, phys: { spd: 4, agi: 3, str: -4 } },
    { id: "redzone", name: "Red Zone Target", desc: "Size and hands where it counts: high-points it near the goal line. Slow off the line.", pa: { redZone: 12, toughness: 5, receiving: 3, seaming: -6, yac: -6, routeRun: -3 }, phys: { jmp: 6, str: 3, spd: -4 } },
  ],
  LB: [
    { id: "thumper", name: "Run Stopper", desc: "Fills the gap and stuffs the run. Lost in space against the pass.", pa: { runFit: 10, tackling: 8, shedBlock: 6, coverage: -8, zoneAwr: -6, pursuit: -2 }, phys: { str: 6, spd: -3 } },
    { id: "coverage", name: "Coverage Linebacker", desc: "Runs with backs and tight ends and reads the quarterback's eyes. Gets washed out by blocks.", pa: { coverage: 10, zoneAwr: 10, pursuit: 4, shedBlock: -8, blitzing: -6, runFit: -4 }, phys: { spd: 4, agi: 3, str: -4 } },
    { id: "blitzer", name: "Edge Blitzer", desc: "Comes off the edge and gets home. A liability when he has to drop.", pa: { blitzing: 12, pursuit: 4, shedBlock: 3, coverage: -8, zoneAwr: -6, instincts: -2 }, phys: { acc: 5 } },
  ],
  DE: [
    { id: "speed", name: "Speed Rusher", desc: "Wins the corner with his first step, a swim and a spin. Gets moved against the run.", pa: { getOff: 10, swim: 7, spin: 6, passRush: 2, bullRush: -8, runStop: -8 }, phys: { spd: 6, acc: 5, str: -5 } },
    { id: "power", name: "Power Rusher", desc: "Walks the tackle back into the quarterback. Not the quickest off the ball or around the edge.", pa: { bullRush: 12, handUse: 6, runStop: 4, swim: -6, spin: -6, getOff: -4 }, phys: { str: 7, spd: -4 } },
    { id: "anchor", name: "Run Stuffer", desc: "Sets the edge and eats blocks: nothing gets outside him. Fewer sacks.", pa: { runStop: 12, handUse: 5, motor: 4, passRush: -6, getOff: -6, spin: -4 }, phys: { str: 6, end: 3, spd: -3 } },
  ],
};
export const archetypeOf = (key, id) => (ARCHETYPES[key] || []).find((a) => a.id === id) || (ARCHETYPES[key] || [])[0] || null;
const cl = (v) => Math.max(30, Math.min(99, Math.round(v)));
// his ratings, leaning his archetype's way (the overall stays where his combine and college put it)
export function applyArchetype(p, key, id) {
  const a = archetypeOf(key, id); if (!p || !a) return p;
  const pa = { ...(p.posAttrs || {}) }; for (const [k, v] of Object.entries(a.pa)) if (typeof pa[k] === "number") pa[k] = cl(pa[k] + v);
  const out = { ...p, posAttrs: pa, arch: a.id };
  for (const [k, v] of Object.entries(a.phys || {})) if (typeof p[k] === "number") out[k] = cl(p[k] + v);
  return out;
}
