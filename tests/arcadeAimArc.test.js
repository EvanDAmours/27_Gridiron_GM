// The aim's arc is the throw's own promise: the ring it draws holds about nine throws in ten (the same spread
// the throw uses, so the two can't disagree), a pinpoint passer's arc is solid all the way, a shaky one's goes
// faint well short of a long ball, and a man in his face makes it worse.
import test from "node:test";
import assert from "node:assert/strict";
import { newGame, lineups } from "../src/arcade/bridge.js";
import { setupPlay, snap, passPlan, throwSpread, throwTo } from "../src/arcade/play.js";

const passer = (acc) => (p) => ({ ...p, ovr: acc, posAttrs: { ...p.posAttrs, accuracy: acc, touch: acc } });
function play(i, acc, { rush = false } = {}) {
  const { g } = newGame(i % 32, (i * 7 + 3) % 32, {}); g.koNext = false; g.poss = "h"; g.yard = 30; g.down = 1; g.toGo = 10;
  const S = setupPlay(g, lineups(g), "pass_deep"); snap(S); S.t = 1.2;
  S.ents.QB.p = passer(acc)(S.ents.QB.p);
  for (const e of Object.values(S.ents)) if (e.side === "def") { e.x += 30; e.mode = "drop"; } // (nobody near him)
  if (rush) { const d = S.ents.LB0; d.x = S.ents.QB.x + 0.8; d.y = S.ents.QB.y; d.mode = "blitz"; }
  return S;
}

test("the ring holds about nine throws in ten, for a good passer and a shaky one, short and deep", () => {
  for (const acc of [92, 75]) for (const [kind, d] of [["bullet", 15], ["lob", 35]]) {
    let inside = 0, r90 = 0; const N = 600;
    for (let i = 0; i < N; i++) {
      const S = play(i, acc), aim = { x: S.ents.QB.x + d, y: 4 }, plan = passPlan(S, aim, kind); r90 = throwSpread(S, plan).r90;
      const f = throwTo(S, aim, null, kind); assert.ok(f, "thrown");
      if (Math.hypot(f.to.x - plan.land.x, f.to.y - plan.land.y) <= r90) inside++;
    }
    const share = inside / N;
    assert.ok(share > 0.84 && share < 0.96, `acc ${acc} ${kind} ${d}yd: ${(share * 100).toFixed(0)}% inside a ${r90.toFixed(1)}-yard ring`);
  }
});

test("a pinpoint passer's arc is solid; a shaky one's fades on a long ball; pressure shrinks it", () => {
  const S = play(1, 99), short = throwSpread(S, passPlan(S, { x: S.ents.QB.x + 20, y: 0 }, "bullet")), deep = throwSpread(S, passPlan(S, { x: S.ents.QB.x + 40, y: 0 }, "lob"));
  assert.equal(short.sure, 1); assert.equal(deep.sure, 1);
  const W = play(2, 72), wShort = throwSpread(W, passPlan(W, { x: W.ents.QB.x + 10, y: 0 }, "bullet")), wDeep = throwSpread(W, passPlan(W, { x: W.ents.QB.x + 40, y: 0 }, "lob"));
  assert.ok(wShort.sure > 0.6, `a short one is mostly on him: ${wShort.sure}`); assert.ok(wDeep.sure < 0.4, `deep: ${wDeep.sure}`);
  const calm = play(3, 85), hot = play(3, 85, { rush: true }), at = (X) => throwSpread(X, passPlan(X, { x: X.ents.QB.x + 25, y: 0 }, "lob"));
  assert.ok(at(hot).hurried && at(hot).r90 > at(calm).r90 && at(hot).sure < at(calm).sure, "a man in his face");
});

test("downfield, a lob is placed better than a bullet: it hangs and he drops it in", () => {
  const S = play(4, 82), at = (d, k) => throwSpread(S, passPlan(S, { x: S.ents.QB.x + d, y: 0 }, k));
  for (const d of [20, 26]) assert.ok(at(d, "lob").r90 < at(d, "bullet").r90 * 0.85, `${d} yards: lob ${at(d, "lob").r90.toFixed(2)} vs bullet ${at(d, "bullet").r90.toFixed(2)}`);
  assert.ok(Math.abs(at(8, "lob").r90 / at(8, "bullet").r90 - 1) < 0.2, "short, about the same");
});
