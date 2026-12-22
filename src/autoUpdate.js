// Automatic updates. A game saved to a phone's home screen is usually resumed, not reloaded, when it's
// opened again, so it could keep running an old copy for days. Each time the game is opened or comes
// back to the screen (and every half hour while it's up) this asks the site whether a newer build is
// out. If it is, your franchise is saved and the new version loads at once, unless you're in the middle
// of a game: then it waits, and offers the update when the game is over. Saves live in the browser's
// storage, not in the game's files, so an update never touches them.
const BASE = import.meta.env.BASE_URL;
const VERSION = import.meta.env.VITE_APP_VERSION || "dev";
const MARK = "gm_auto_updated"; // (this session: the version we updated from, for the note once we're back)

// the build this page is running, and the one on the site: the main script's name changes with every deploy
const running = () => document.querySelector('script[type="module"][src*="/assets/main-"]')?.getAttribute("src")?.match(/main-[\w-]+\.js/)?.[0] || null;
async function onSite() {
  const r = await fetch(`${BASE}index.html?v=${Date.now()}`, { cache: "no-store" });
  return r.ok ? (await r.text()).match(/assets\/(main-[\w-]+\.js)/)?.[1] || null : null;
}

// the app tells us whether now is a bad moment (a game being played) and how to save first
const app = () => window.__gmApp || {};

let checking = false, lastCheck = 0, ready = null, stuck = false, bar = null;

function freshLoad() {
  if (!ready) return;
  try { app().save?.(); } catch { /* the autosave from the last change is already there */ }
  try { sessionStorage.setItem(MARK, JSON.stringify({ from: VERSION, to: ready })); } catch { /* ignore */ }
  // a new address: no saved copy of the page (the phone's or the offline helper's) can answer it
  const u = new URL(location.href); u.searchParams.set("update", String(Date.now())); location.replace(u.href);
}

function pill(text, button, onClick) {
  bar?.remove();
  bar = document.createElement("div");
  bar.setAttribute("role", "status");
  bar.style.cssText = "position:fixed;left:50%;transform:translateX(-50%);top:calc(env(safe-area-inset-top, 0px) + 10px);z-index:2147483000;width:max-content;box-sizing:border-box;display:flex;align-items:center;gap:10px;max-width:calc(100vw - 32px);padding:8px 8px 8px 16px;border-radius:999px;background:#0d1424;border:1px solid #ffffff22;box-shadow:0 8px 28px #000a;color:#fff;font:700 14px/1.3 system-ui,-apple-system,sans-serif";
  const t = document.createElement("span"); t.textContent = text; bar.appendChild(t);
  if (button) { const b = document.createElement("button"); b.textContent = button; b.style.cssText = "border:0;border-radius:999px;background:#15803d;color:#fff;font:800 14px system-ui,-apple-system,sans-serif;padding:0 16px;min-height:36px;cursor:pointer;white-space:nowrap"; b.onclick = onClick; bar.appendChild(b); }
  const x = document.createElement("button"); x.textContent = "✕"; x.setAttribute("aria-label", "Close");
  x.style.cssText = "border:0;background:transparent;color:#94a3b8;font:700 16px system-ui,sans-serif;min-width:36px;min-height:36px;cursor:pointer";
  x.onclick = () => { bar?.remove(); bar = null; }; bar.appendChild(x);
  document.body.appendChild(bar);
}

// opening: update straight away (it's the same as a fresh launch). While you're playing: hold it, and
// put up the button once the game is over.
function offer(live, opening) {
  ready = live;
  if (opening && !stuck && !app().busy?.()) return freshLoad();
  const show = () => { if (app().busy?.()) return void setTimeout(show, 15000); pill("New version ready", "Update", freshLoad); };
  show();
}

async function check(opening) {
  if (checking || !navigator.onLine || !running()) return;
  if (ready) return void (opening && !stuck && !app().busy?.() && freshLoad());
  if (!opening && Date.now() - lastCheck < 60000) return;
  checking = true; lastCheck = Date.now();
  try { const live = await onSite(); if (live && live !== running()) offer(live, opening); } catch { /* offline or the site is slow: next time */ }
  checking = false;
}

export function startAutoUpdate() {
  if (import.meta.env.DEV || typeof window === "undefined") return;
  // back from an update: say so, briefly
  // (and if the new build didn't come through, don't go round again this visit: the button instead)
  try {
    const m = JSON.parse(sessionStorage.getItem(MARK) || "null");
    if (m) { sessionStorage.removeItem(MARK); if (running() !== m.to) stuck = true; else if (m.from !== VERSION) setTimeout(() => { pill(`Updated to version ${VERSION}`); setTimeout(() => { bar?.remove(); bar = null; }, 4000); }, 800); }
  } catch { /* ignore */ }
  setTimeout(() => check(true), 2500); // (a cold start: the page itself may be an old saved copy)
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") check(true); });
  window.addEventListener("pageshow", (e) => { if (e.persisted) check(true); });
  window.addEventListener("online", () => check(false));
  setInterval(() => { if (document.visibilityState === "visible") check(false); }, 30 * 60000);
}
