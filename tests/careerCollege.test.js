import test from "node:test";
import assert from "node:assert/strict";
import { simCollege, seasonScore, draftGrade, collegeTotals } from "../src/careerCollege.js";
import fs from "node:fs";
import { DIVISIONS, findSchool, levelOf, logoOf } from "../src/data/colleges.js";
import { careerize } from "../src/career.js";

const seeded = (s) => () => ((s = (s * 16807) % 2147483647) / 2147483647);
const KEYS = ["QB", "RB", "WR", "TE", "LB", "DE"];

test("every school has a name, a badge that fits and real colours", () => {
  const names = new Set();
  for (const d of DIVISIONS) for (const [conf, list] of Object.entries(d.conferences)) {
    assert.ok(list.length >= 2, conf);
    for (const s of list) {
      assert.ok(!names.has(s.name), `duplicate ${s.name}`); names.add(s.name);
      assert.ok(s.ab.length >= 2 && s.ab.length <= 4, s.ab);
      for (const c of [s.clr, s.ac, s.jersey, s.num]) assert.match(c, /^#[0-9a-f]{6}$/i, s.name);
      assert.ok(s.espn && fs.existsSync(`public/college-logos/${s.espn}.png`), `logo for ${s.name}`);
      assert.equal(logoOf(s), `/college-logos/${s.espn}.png`);
    }
  }
  assert.ok(names.size > 230);
  const lsu = findSchool("LSU");
  assert.equal(lsu.jersey, "#ffffff"); assert.equal(lsu.num, "#461d7c"); // (white with purple numbers)
  assert.ok(levelOf(findSchool("Alabama")) > levelOf(findSchool("Boise State")));
  assert.ok(levelOf(findSchool("Boise State")) > levelOf(findSchool("Montana")));
});

test("a college career: three to five years, an age to match, honest seasons", () => {
  const R = seeded(7);
  for (const key of KEYS) for (const n of ["Alabama", "Toledo", "Montana"]) for (let i = 0; i < 60; i++) {
    const c = simCollege({ key, school: findSchool(n), R });
    assert.ok(c.years >= 3 && c.years <= 5, `${c.years} years`);
    assert.equal(c.age, 18 + c.years);
    assert.ok(c.seasons.filter((s) => !s.redshirt).length <= 4);
    assert.ok(c.grade >= 0 && c.grade <= 1);
    for (const s of c.seasons) if (!s.redshirt) { assert.ok(s.w + s.l >= 12 && s.w + s.l <= 17); for (const v of Object.values(s.line)) assert.ok(v >= 0); }
    if (c.seasons[0].redshirt) assert.ok(c.redshirt);
  }
});

test("the Heisman: mostly quarterbacks and backs at big schools, never in FCS", () => {
  const R = seeded(11), rate = (key, n, N = 1500) => { let h = 0; for (let i = 0; i < N; i++) h += simCollege({ key, school: findSchool(n), R }).heisman ? 1 : 0; return h / N; };
  const qb = rate("QB", "Alabama"), wr = rate("WR", "Alabama"), te = rate("TE", "Alabama");
  assert.ok(qb > 0.2 && qb < 0.55, `QB ${qb}`); // (a quarterback at a power has a real shot, not a sure one)
  assert.ok(wr < qb, `WR ${wr}`);
  assert.ok(te < 0.15 && te < wr, `TE ${te}`);
  assert.equal(rate("QB", "North Dakota State", 400), 0);
});

test("a real Heisman season scores like one; an ordinary starter's doesn't", () => {
  const burrow = seasonScore("QB", { passYds: 5671, passTD: 60, passInt: 6, rushYds: 368, rushTD: 5 });
  const henry = seasonScore("RB", { rushYds: 2219, rushTD: 28, recYds: 91 });
  const starter = seasonScore("QB", { passYds: 2800, passTD: 20, passInt: 9, rushYds: 150, rushTD: 2 });
  assert.ok(burrow > 2.6 && henry > 2.2, `${burrow} ${henry}`);
  assert.ok(starter < 1.1, `${starter}`);
});

test("a better player grades higher, and the combine moves the grade but doesn't make it", () => {
  const R = seeded(3), avg = (t) => { let g = 0; for (let i = 0; i < 300; i++) g += simCollege({ key: "WR", school: findSchool("Georgia"), talent: t, R }).grade; return g / 300; };
  assert.ok(avg(0.75) > avg(0.3) + 0.2);
  const c = { grade: 0.5 };
  assert.ok(draftGrade(c, 1) > draftGrade(c, 0.5) && draftGrade(c, 1) < 0.9);
  assert.equal(draftGrade(null, 0.42), 0.42);
  assert.deepEqual(collegeTotals([{ line: { gp: 12, rec: 40 } }, { redshirt: true }, { line: { gp: 13, rec: 60 } }]), { gp: 25, rec: 100 });
});

test("careerize takes his age and his school from college", () => {
  const p = careerize({ id: 1, name: "x", pos: "WR", bio: { college: "Somewhere" } }, { name: "Jace Holloway", key: "WR", ovr: 62, yr: 2026, spot: { rd: 3, num: 4, overall: 68 }, num: 12, age: 23, college: "LSU" });
  assert.equal(p.age, 23); assert.equal(p.bio.college, "LSU");
  assert.equal(careerize({ id: 1, pos: "WR" }, { key: "WR", ovr: 60, yr: 2026, spot: null }).age, 21);
});

test("the Heisman: a real shot for a skill player at a top program, rare on defense and for a repeat, never below FBS", () => {
  const all = DIVISIONS.flatMap((d) => Object.values(d.conferences).flat()), top = all.filter((s) => s.div === "FBS" && levelOf(s) >= 0.88);
  const fcs = all.find((s) => s.div !== "FBS"), R = seeded(2026), N = 1200;
  const rate = (key, pool) => { let w = 0, two = 0; for (let i = 0; i < N; i++) { const h = simCollege({ key, school: pool[i % pool.length], R }).heisman; if (h) w++; if (h >= 2) two++; } return [w / N, two / N]; };
  const [qb, qb2] = rate("QB", top), [lb] = rate("LB", top), [low] = rate("QB", [fcs]);
  assert.ok(qb > 0.25 && qb < 0.45, `top-program QB ${qb}`);
  assert.ok(qb2 < 0.03, `repeat winners ${qb2}`);
  { let three = 0; for (let i = 0; i < 3000; i++) if (simCollege({ key: "QB", school: top[i % top.length], R }).heisman >= 3) three++; assert.equal(three, 0, "three Heismans: next to impossible"); }
  assert.ok(lb > 0.02 && lb < 0.15, `top-program LB ${lb}`);
  assert.equal(low, 0);
});
