// Quick short bullets: the line bats one down now and then, not every other throw; and a deep rope strays only
// a little more than a lob of the same length.
import test from "node:test";
import assert from "node:assert/strict";
import { TEAMS, newGame, lineups, runPlay } from "../src/arcade/bridge.js";
import { setupPlay, snap, tick, throwTo, passPlan, routeAhead, throwSpread, ELIGIBLE, CONCEPTS } from "../src/arcade/play.js";

const seedOf = (s) => () => ((s = (s * 16807) % 2147483647) / 2147483647);
const passC = Object.keys(CONCEPTS).filter((k) => !CONCEPTS[k].run);

test("short bullets are rarely knocked down at the line or in the lane", () => {
  let n = 0, down = 0;
  const R = seedOf(55);
  for (let i = 0; i < 260; i++) {
    const { g } = newGame(i % TEAMS.length, (i * 7 + 5) % TEAMS.length, { rand: seedOf(400 + i * 17) }); g.arcade = true; runPlay(g); if (g.poss !== "h") continue;
    const S = setupPlay(g, lineups(g), passC[i % passC.length]); S.dlv = "pro"; S.userOff = true; snap(S);
    const at = 0.7 + R() * 0.9; let thrown = false;
    for (let f = 0; f < 1500; f++) {
      if (!thrown && S.phase === "live" && S.ball.holder === "QB" && S.t >= at) {
        const rs = ELIGIBLE.map((k) => S.ents[k]).filter((e) => e && e.mode === "route"); if (!rs.length) break;
        const e = rs.sort((a, b) => a.x - b.x)[0]; let spot = { x: e.x, y: e.y }; for (let k = 0; k < 3; k++) spot = routeAhead(S, e, passPlan(S, spot, "bullet").T);
        if (passPlan(S, spot, "bullet").dist > 16) break;
        throwTo(S, spot, null, "bullet"); thrown = true;
      }
      if (!tick(S, 1 / 60)) break;
    }
    if (!thrown || !S.result || S.result.type === "sack") continue;
    n++; if (S.log.includes("batted at the line") || S.log.includes("in the lane")) down++;
  }
  assert.ok(n > 80, `enough throws (${n})`);
  assert.ok(down / n < 0.05, `knocked down ${down} of ${n}`);
});

test("a 40-yard bullet strays a little more than a 40-yard lob, not half the field", () => {
  const { g } = newGame(0, 1, { rand: seedOf(9) }); g.arcade = true; runPlay(g);
  const S = setupPlay(g, lineups(g), passC[0]); snap(S);
  const qb = S.ents.QB, spot = { x: qb.x + 40, y: qb.y };
  const b = throwSpread(S, passPlan(S, spot, "bullet")).r90, l = throwSpread(S, passPlan(S, spot, "lob")).r90;
  assert.ok(b > l, `bullet ${b.toFixed(1)} vs lob ${l.toFixed(1)}`);
  assert.ok(b < l * 1.8, `bullet ${b.toFixed(1)} vs lob ${l.toFixed(1)}`);
});
