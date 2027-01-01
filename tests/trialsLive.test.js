import test from "node:test";
import assert from "node:assert/strict";
import { newGame, lineups, runPlay, simOpponentDrive } from "../src/arcade/bridge.js";
import { setupPlay, snap, tick, CONCEPTS } from "../src/arcade/play.js";
import { TrialDirector, TRIAL_COUNT, trialRole } from "../src/trials/live.js";

let seed = 11;
const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

// The presentation director runs inside the renderer's update every frame: it must never throw, whatever the play,
// and everything it starts must name an action and role the art has.
test("the V48A-V53 director runs through whole plays without an error", () => {
  const { g } = newGame(0, 1, { rand });
  runPlay(g); if (g.koNext || g.poss !== "h") simOpponentDrive(g);
  const calls = ["pass_quick", "pass_medium", "run_inside", "run_outside", ...Object.keys(CONCEPTS)];
  const T = new TrialDirector(), seen = new Set();
  for (const call of calls) {
    const S = setupPlay(g, lineups(g), call);
    for (let i = 0; i < 60; i++) T.update(S, 1 / 30);
    snap(S);
    for (let i = 0; i < 240 && S.phase !== "done"; i++) {
      tick(S, 1 / 30); T.update(S, 1 / 30);
      for (const k of Object.keys(S.ents)) { const a = T.get(k); if (a) { seen.add(a.group + ":" + a.name); assert.ok(TRIAL_COUNT[a.group]); assert.equal(a.role, trialRole(a.group, a.name, a.i)); } }
    }
    for (let i = 0; i < 30; i++) T.update(S, 1 / 30);
    for (const [, list] of T.plans) for (const [grp, n, i] of list) assert.ok(trialRole(grp, n, i), `${grp}:${n}:${i} has a role`);
  }
  assert.ok(seen.size >= 3, `some actions played (${[...seen].join(", ")})`);
});
