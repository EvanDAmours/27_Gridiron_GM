// Saves are big (32 full rosters, schedules, box scores, draft classes), so they are stored
// compressed (saveCodec.js); browsers only give a site about 5 MB. Compression runs in a worker when it
// can so autosaves don't freeze the page. Older saves (lz-string, plain JSON) still load.
import { encodeSave, decodeSaveText } from "./saveCodec.js";

let worker = null, nextId = 0;
const written = {};
// A phone gives a site about 5 MB, and each save is over a megabyte: with a career, a franchise, the backup
// copy and a few slots it can fill up, and then every save failed without a word (a season lost on the next
// launch). Now a full store frees what it safely can (the backup copy of the autosave first) and tries again;
// if it still can't, everyone listening hears about it (the app shows a warning) instead of nothing.
const listeners = new Set();
export const onSaveResult = (fn) => { listeners.add(fn); return () => listeners.delete(fn); };
const tell = (ok, key, err) => { for (const f of listeners) { try { f({ ok, key, err }); } catch { /* a listener's own trouble */ } } };
const SPARE = ["gm_backup", "gm_backup_label", "gm_backup_key"]; // (safe to drop: a second copy of an autosave)
const full = (e) => e && (e.name === "QuotaExceededError" || e.code === 22 || e.code === 1014 || /quota/i.test(String(e.message)));
function put(key, str) {
  try { localStorage.setItem(key, str); tell(true, key); return true; } catch (e) {
    if (!full(e)) { tell(false, key, e); return false; }
    for (const k of SPARE) { if (k !== key) try { localStorage.removeItem(k); } catch { /* nothing to free */ } }
    let old = null; try { old = localStorage.getItem(key); } catch { /* unreadable */ }
    try { localStorage.removeItem(key); localStorage.setItem(key, str); tell(true, key); return true; } catch (e2) {
      if (old != null) { try { localStorage.setItem(key, old); } catch { /* it fit before, so it fits again */ } } // the last good save stays
      console.warn("Save failed", e2); tell(false, key, e2); return false;
    }
  }
}
try {
  worker = new Worker(new URL("./saveWorker.js", import.meta.url), { type: "module" });
  worker.onmessage = ({ data: { id, key, str } }) => {
    if (id < (written[key] || 0)) return; // a newer save of this key already landed
    written[key] = id;
    put(key, str);
  };
} catch { worker = null; }

const saveNow = (key, value) => put(key, encodeSave(value));

export function saveJSON(key, value) {
  if (worker) {
    try { worker.postMessage({ id: ++nextId, key, value }); return; } catch { /* not cloneable: save inline */ }
  }
  saveNow(key, value);
}

// The same save, written before this returns (the page is being hidden or closed: a worker's reply could
// come too late). Any write of this key still being compressed is dropped as older. True when it stuck.
export function saveJSONNow(key, value) {
  written[key] = ++nextId;
  return saveNow(key, value);
}

export function loadJSON(key) {
  const raw = localStorage.getItem(key);
  if (!raw) return null;
  const text = decodeSaveText(raw);
  // saves from before the game dropped emoji still carry them in news, logs and labels
  return JSON.parse(EMOJI.test(text) ? text.replace(EMOJI_ALL, "") : text);
}
const EMOJI = /\p{Extended_Pictographic}/u;
const EMOJI_ALL = /(?:(?![\u2605\u2606])\p{Extended_Pictographic}|[\uFE0F\u200D])+ ?/gu; // the game's own stars stay

// Delete a save, and drop any write of it still being compressed (it would bring the save back).
export function removeJSON(key) {
  written[key] = ++nextId;
  try { localStorage.removeItem(key); } catch { /* private mode */ }
}
