// The man you play goes where you steer him, whatever the play art asked of him (a route, a block on a
// run, staying in to protect); hands off the stick and he plays it on his own again.
import test from "node:test";
import assert from "node:assert/strict";
import { newGame, lineups, runPlay, simOpponentDrive } from "../src/arcade/bridge.js";
import { setupPlay, snap, tick } from "../src/arcade/play.js";

const DT = 1 / 60;
const game = (s) => { let seed = s * 7919 + 11; const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647); const { g } = newGame(0, 1, { rand }); runPlay(g); if (g.koNext || g.poss !== "h") simOpponentDrive(g); return g; };
const run = (S, secs, f) => { for (let t = 0; t < secs && S.phase !== "done"; t += DT) { f?.(S); tick(S, DT); } };

test("a receiver steered off his block on a run goes where the stick says, then blocks from there", () => {
  for (let s = 1; s <= 6; s++) {
    const g = game(s);
    const S = setupPlay(g, lineups(g), "run_outside"); S.userRoute = "X"; snap(S);
    const x = S.ents.X; run(S, 0.2);
    const startY = x.y, goal = { x: x.x + 2, y: startY > 0 ? startY - 12 : startY + 12 };
    run(S, 1.2, (P) => { P.uIn = { ...goal, k: 1 }; });
    if (S.phase === "tackle" || S.phase === "done" || S.phase === "fall") continue;
    assert.equal(x.mode, "user", "he's yours while you steer");
    assert.ok(Math.abs(x.y - startY) > 5, `he went where he was steered (${startY.toFixed(1)} -> ${x.y.toFixed(1)})`);
    S.uIn = null; run(S, DT * 2);
    assert.equal(x.mode, "block", "let go on a run: he blocks the nearest man");
  }
});

test("a receiver steered off his route keeps that line when you let go on a pass", () => {
  const g = game(3);
  const S = setupPlay(g, lineups(g), "pass_medium"); S.userRoute = "Z"; snap(S);
  const z = S.ents.Z; run(S, 0.3);
  run(S, 0.8, (P) => { P.uIn = { x: z.x, y: z.y + (z.y > 0 ? -10 : 10), k: 1 }; });
  assert.equal(z.mode, "user");
  S.uIn = null; run(S, DT * 3);
  if (S.phase === "live") assert.equal(z.mode, "user", "no snapping back to the play art");
});

test("without the stick the play art runs as before", () => {
  const g = game(2);
  const S = setupPlay(g, lineups(g), "run_outside"); S.userRoute = "X"; snap(S);
  run(S, 0.6);
  assert.notEqual(S.ents.X.mode, "user");
});
