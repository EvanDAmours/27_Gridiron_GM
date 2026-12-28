// My Hall of Fame: retired career players you chose to keep, for good. Stored on their own (not in a
// save), so starting a new career or a new franchise never loses them; the main menu lists them and
// opens each one's retirement page.
import { ringYears } from "./career.js";

const KEY = "ggm_my_hof";
export const hofId = (c) => `${c?.name}|${c?.key}|${c?.startYr}|${c?.pid}`;
export function loadMyHof() {
  try { const a = JSON.parse(localStorage.getItem(KEY) || "[]"); return Array.isArray(a) ? a.filter((e) => e?.career?.retired) : []; } catch { return []; }
}
export const inMyHof = (c) => loadMyHof().some((e) => e.id === hofId(c));
// keep him: his career as it ended, his Super Bowls marked on their seasons (the league's champions list
// won't be there to ask later), without the game-by-game records the page doesn't use
export function saveToMyHof(c, champs = []) {
  if (!c?.retired) return false;
  const ry = ringYears(c, champs), id = hofId(c);
  const { games, ...rest } = c; void games; // eslint-disable-line no-unused-vars
  const snap = { ...rest, seasons: (c.seasons || []).map((s) => (ry.includes(s.yr) ? { ...s, ring: true } : s)) };
  const list = [{ id, savedAt: Date.now(), career: snap }, ...loadMyHof().filter((e) => e.id !== id)];
  try { localStorage.setItem(KEY, JSON.stringify(list)); return true; } catch { return false; }
}
export function removeFromMyHof(id) {
  try { localStorage.setItem(KEY, JSON.stringify(loadMyHof().filter((e) => e.id !== id))); } catch { /* no storage */ }
}
