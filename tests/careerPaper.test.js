import { test } from "node:test";
import assert from "node:assert/strict";
import { paperArticle } from "../src/careerPaper.js";

const who = { name: "Dre Maddox", pos: "TE", club: "Dolphins", city: "Miami" };
const back = (a) => a.facts.find(([k]) => k === "Back")[1];

test("a playoff injury names the round, not week 18", () => {
  const a = paperArticle({ kind: "injury", wk: 18, wks: 2, type: "Ankle sprain", rd: 1 }, who);
  assert.match(a.dek, /went down in the Wild Card round/);
  assert.doesNotMatch(a.dek, /week 18/);
  assert.equal(back(a), "For the Conference Championship");
  assert.equal(back(paperArticle({ kind: "injury", wk: 18, wks: 3, type: "Ankle sprain", rd: 2 }, who)), "Next season");
  assert.match(paperArticle({ kind: "injury", wk: 18, wks: 1, type: "Concussion", rd: 4 }, who).dek, /in the Super Bowl/);
});

test("a regular-season injury keeps its week, and an ACL stays in capitals", () => {
  const a = paperArticle({ kind: "injury", wk: 7, wks: 3, type: "Torn ACL" }, who);
  assert.match(a.dek, /went down in week 7 with a torn ACL\./);
  assert.equal(back(a), "Around week 11");
});

test("a career-ending injury says so, and a lasting toll shows in the facts", () => {
  const a = paperArticle({ kind: "injury", wk: 9, wks: 30, type: "Torn ACL", age: 34, toll: -12, ending: true }, who);
  assert.match(a.head, /CAREER OVER/);
  assert.equal(back(a), "Retiring after the season");
  assert.equal(a.facts.find(([k]) => k === "Lasting")[1], "-12 OVR");
  const b = paperArticle({ kind: "injury", wk: 9, wks: 30, type: "Torn ACL", age: 31, toll: -7 }, who);
  assert.match(b.body, /never be quite the same/);
  assert.equal(paperArticle({ kind: "injury", wk: 2, wks: 2, type: "Ankle sprain" }, who).facts.some(([k]) => k === "Lasting"), false);
});
