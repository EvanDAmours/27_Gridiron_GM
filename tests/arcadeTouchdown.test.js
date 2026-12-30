// The arcade field decides touchdowns: a carrier down short of the goal line is never booked as a
// touchdown by the engine, and one who reaches the end zone always is.
import test from "node:test";
import assert from "node:assert/strict";
import { newGame, lineups } from "../src/arcade/bridge.js";
import { setupPlay, __bookForTest } from "../src/arcade/play.js";

test("down short of the goal line is never a touchdown; into the end zone always is", () => {
  let short = 0, scored = 0, n = 0;
  for (let i = 0; i < 160; i++) {
    const { g } = newGame(i % 32, (i * 5 + 1) % 32, {}); g.koNext = false; g.poss = "h"; g.yard = 55 + (i % 35); g.down = 1; g.toGo = 10;
    const S = setupPlay(g, lineups(g), i % 2 ? "run_inside" : "pass_quick");
    if (S.call.startsWith("pass")) S.catchAt = 0.5;
    S.ball.holder = S.call.startsWith("pass") ? "X" : "RB";
    __bookForTest(S, Math.max(1, 100 - S.los - (1 + (i % 6))));
    n++; if (S.ev?.td) short++;
    const { g: g2 } = newGame(i % 32, (i * 5 + 1) % 32, {}); g2.koNext = false; g2.poss = "h"; g2.yard = 80; g2.down = 1; g2.toGo = 10;
    const S2 = setupPlay(g2, lineups(g2), "run_inside"); S2.ball.holder = "RB";
    __bookForTest(S2, 100 - S2.los); if (S2.ev?.td || S2.ev?.type === "penalty") scored++;
  }
  assert.equal(short, 0, `${short} of ${n} plays down short were booked as touchdowns`);
  assert.ok(scored >= n * 0.95, `only ${scored} of ${n} end-zone runs were touchdowns`);
});

// falling forward at the goal line: the ball breaks the plane as he goes down. (The landing spot used to be
// capped at the half-yard line before the touchdown check, so a man hit there going forward was always short.)
import { tick } from "../src/arcade/play.js";
test("a runner hit from the side at the half-yard line, going forward, falls in for six", () => {
  let tackled = 0, td = 0;
  for (let i = 0; i < 60; i++) {
    const { g } = newGame(i % 32, (i * 3 + 2) % 32, {}); g.koNext = false; g.poss = "h"; g.yard = 90; g.down = 1; g.toGo = 10;
    const S = setupPlay(g, lineups(g), "run_inside");
    const c = S.ents.RB; S.phase = "carry"; S.ball.holder = "RB"; S.handAt = 0; c.mode = "carry";
    c.x = 99.45; c.y = 0; c.vx = 6.5; c.vy = 0;
    for (const e of Object.values(S.ents)) if (e.side === "def") { e.x = 80; e.y = 20; e.vx = e.vy = 0; e.mode = "pursue"; }
    const d = S.ents.LB0; d.x = 99.45; d.y = 0.95; d.vx = 0; d.vy = -3; // (closing from the side, not square in front of him)
    let before = 0; for (let k = 0; k < 4 && S.phase === "carry"; k++) { before = c.x; tick(S, 1 / 60); }
    if (S.phase === "carry") continue;
    if (before >= 100 || S.phase === "loose") continue; // (he got there on his own; or the hit knocked it loose, a fumble, not a fall)
    tackled++; if (S.ev?.td || S.scored) td++;
  }
  assert.ok(tackled > 10, `only ${tackled} tackles set up`);
  assert.equal(td, tackled, `${tackled - td} of ${tackled} runners falling forward from the half-yard line were marked short`);
});
