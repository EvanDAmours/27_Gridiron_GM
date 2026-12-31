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

// Moving them between devices: the whole hall (or one man) as a file, shared from a phone or downloaded on a
// computer (saveTransfer.js, as franchise saves move), and imported on the other device. Importing adds to the
// hall there: a player already in it is kept as the newer of the two, nobody is removed.
export function hofFileName(entries) {
  const d = new Date(), day = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  return entries.length === 1 ? `Hall-of-Fame-${String(entries[0].career?.name || "player").replace(/[^A-Za-z0-9]+/g, "-")}.gmhof` : `My-Hall-of-Fame-${day}.gmhof`;
}
export const hofFile = (entries) => ({ kind: "ggm-my-hof", v: 1, entries });
// what a file holds: the players in it (a hall file, or a bare list), or null if it holds none
export function hofFromFile(d) {
  const list = Array.isArray(d) ? d : d?.kind === "ggm-my-hof" ? d.entries : null;
  if (!Array.isArray(list)) return null;
  const ok = list.filter((e) => e?.career?.retired && e.career.name).map((e) => ({ id: e.id || hofId(e.career), savedAt: e.savedAt || Date.now(), career: e.career }));
  return ok.length ? ok : null;
}
// add them: returns { added, updated }
export function mergeIntoMyHof(entries) {
  const have = loadMyHof(), byId = new Map(have.map((e) => [e.id, e]));
  let added = 0, updated = 0;
  for (const e of entries) { const was = byId.get(e.id); if (!was) { byId.set(e.id, e); added++; } else if ((e.savedAt || 0) > (was.savedAt || 0)) { byId.set(e.id, e); updated++; } }
  const list = [...byId.values()].sort((a, b) => (b.savedAt || 0) - (a.savedAt || 0));
  try { localStorage.setItem(KEY, JSON.stringify(list)); } catch { return { added: 0, updated: 0, full: true }; }
  return { added, updated };
}
