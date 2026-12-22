import test from "node:test";
import assert from "node:assert/strict";
import { TEAMS, newGame, lineups, runPlay } from "../src/arcade/bridge.js";
import { setupPlay, snap, tick, scramble, canScramble, qbDown, CONCEPTS } from "../src/arcade/play.js";

const ti = (ab) => TEAMS.findIndex((t) => t.ab === ab);
const seedOf = (s) => () => ((s = (s * 16807) % 2147483647) / 2147483647);
const passC = Object.keys(CONCEPTS).filter((k) => !CONCEPTS[k].run);
// a scramble from the pocket after `hold` seconds, played out with nobody steering
function scrambles(ab, hold, n) {
  const ys = [];
  for (let i = 0; ys.length < n && i < n * 3; i++) {
    const { g } = newGame(ti(ab), ti("DAL"), { rand: seedOf(100 + i * 7) }); g.arcade = true; runPlay(g); if (g.poss !== "h") continue;
    const S = setupPlay(g, lineups(g), passC[i % passC.length]); snap(S);
    for (let f = 0; f < 1500; f++) { if (S.phase === "live" && S.t >= hold && canScramble(S)) scramble(S); if (!tick(S, 1 / 60)) break; if (S.phase === "live" && S.t > hold + 1.5 && !S.scrambled) break; }
    if (S.scrambled && S.result) ys.push(S.result.yards ?? 0);
  }
  return ys.reduce((a, b) => a + b, 0) / ys.length;
}

test("a quick quarterback scrambles for more than a slow one, and a fast one gains yards", () => {
  const fast = scrambles("BAL", 2.4, 50), slow = scrambles("LV", 2.4, 50);
  assert.ok(fast > slow + 2, `Lamar ${fast.toFixed(1)} vs Cousins ${slow.toFixed(1)}`);
  assert.ok(fast > 2, `Lamar averages ${fast.toFixed(1)}`);
});

test("a tap on the run: past the line the quarterback slides (no hit); short of it he dives", () => {
  const { g } = newGame(ti("BAL"), ti("DAL"), { rand: seedOf(11) }); g.arcade = true; runPlay(g);
  const S = setupPlay(g, lineups(g), "curl_flat"); snap(S);
  for (let f = 0; f < 400 && !S.scrambled; f++) { if (S.phase === "live" && S.t >= 1.2 && canScramble(S)) scramble(S); else tick(S, 1 / 60); }
  assert.ok(S.scrambled);
  const qb = S.ents.QB; assert.ok(qb.x < S.los);
  // past the line and well short of the sticks: a slide where he is
  qb.x = S.los + 3; S.firstDown = S.los + 10; S.flash = []; S.log = [];
  assert.ok(qbDown(S)); assert.ok(S.slid); assert.ok(S.log.includes("slides"));
  assert.ok(Math.abs(Math.round(qb.x - S.los) - 3) <= 1);
});
