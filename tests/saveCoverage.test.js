// Save coverage: every piece of game state in App.jsx is either written by the full save (and read
// back by the one loader every load path uses) or listed below as session-only. A new useState
// that's in neither fails here, so it can't quietly be lost when the game is reloaded.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const src = readFileSync(new URL("../src/App.jsx", import.meta.url), "utf8");

// Screen and moment-to-moment state: open popups, tabs, the live game in progress, draft timers,
// one-off modals, and a few unused leftovers. Fine to lose on a reload.
const SESSION_ONLY = new Set([
  "autoOff", "farewell", // Career Mode: the off-season running itself, his farewell after the final season (a step in progress, not state)
  "careerRules", // a new career's difficulty and injuries, between its first screen and the draft (then kept in the career itself)
  "coordGate", // the hire-your-coordinators gate before kickoff (it opens again on the next Start Season)
  "coordNote", // the coordinator contract notice (the inbox keeps the reminder)
  "specOpen", // the sign-a-punter/kicker/QB sheet (the inbox item opens it again)
  "flyIntro", // the stadium flyover before a live game (only while it plays)
  "keysOpen", // the keyboard shortcuts list (open only while you read it)
  "ezOffers", // Easy Mode deadline-day offers (made fresh for the day; a reload deals a new set)
  "ezShop", // Easy Mode trade block: the offers for the player you shopped (shop again after a reload)
  "liveMoments", // play the moments on or off: a device preference (localStorage gm_live_moments), not the save
  "newEasy", // the new-career screen's Easy Mode pick (copied into easy, which is saved, when the career starts)
  "easyBusy", // Easy Mode's Continue button while a step runs
  "outro", // the retirement send-off: the franchise is over by then
  "fieldView", // the live game shown on the arcade field or the broadcast one (kept in localStorage: gm_field_view)
  "cerSeen", // the Super Bowl trophy ceremony on the arcade field was moved on from (this game only)
  "liveSetOpen selTop livePat cardBack dlOpen seasonOpen pickTeam newInj ownerReviewShow injuryCalls injuryPick hubOpen holIntro injReport simBatch simHold faStart",
  "advanceAsk autoSaveTs awardsShow beatReports boxView",
  "capOutlookOpen capRollover celebrate challengeSeason chemGraph coachExt coachNag",
  "compareOpen compareSel compareSlots cutWarnPending deadlineUrgency",
  "depthView draftActive draftAnalyst draftAnalystLoading draftBuzz draftClock",
  "draftClockActive draftPaused draftPickTrade",
  "draftReveal draftRumors draftSpeed draftTicker draftTimer draftView dynastyEndOpen",
  "dynastyShareOpen expansionModal expansionMode expansionResults extTalk faBid faCombine",
  "findTradeOpen firedOffer foFilter foSort foView forPick fourthChoice gemScout globalLB",
  "display moments poIntro callSeen msSeen globalLBLoading gmDMs gmLook incStory paperOpen sbIntro scoutCheck retireShow simMenu offlineOpen godEditTeam godMode hofModal hubSection inboxOpen",
  "inboxShow injToasts isMobile lastLivePlay lastSaved lbTab leaderboardOpen liveAwaitingCall",
  "liveBroadcastMode liveCallMode liveClock liveDone liveDown liveInfo liveLog liveMomentum livePOG",
  "livePaused livePendingCall livePhase livePlay livePoss liveQtr liveRecTargets",
  "pickConf liveAnim liveBoxOpen liveCam liveField livePlayMode liveScore liveSim liveSimOpen liveSpeed liveStats liveToGo liveYard lkrOpen lkrSpeechModal localLeaderboard",
  "loginStreak mediaStory mediaWeek menuOpen mobileHint moreOpen msg",
  "newsOpen newspaper nextGameWx offszGrade offszGradeOpen online paradeOpen",
  "phase pickIsIn posDemandMap prBroadcast",
  "psRaceResult psReport realDraft resignTalk restructModal rivalTaunt rosterTeam rosterView",
  "savSlots searchOpen sel sf shareModalOpen shareText showChallenges showDepth",
  "showFranchiseSale showIR showInjRpt showIntro showLiveEnd showPS showPlayoffOdds showRecapCard",
  "showSeasonSummary showShareCard simTicker simming slotsV spectatorGame spectatorLog",
  "startAsk startLive streakBonus tab tdCalls tdOpen theme todayChallenge tourOffer tourStep trOff",
  "trTm tradeFinderResults tradeTab tradeTimer tradeTimerActive",
  "trophySpot upCalls upPassed urgentTrade urgentTradeActive urgentTradeTimer weekResult",
].join(" ").split(" "));

const states = [...src.matchAll(/const\[(\w+),set\w+\]=(?:React\.)?useState/g)].map((m) => m[1]);
const saveObj = src.slice(src.indexOf("const fullSaveData=()=>slimSave({"), src.indexOf("});", src.indexOf("const fullSaveData=()=>slimSave({")));
const saved = new Set(saveObj.replace("const fullSaveData=()=>slimSave({", "").split(",").map((k) => k.split(":")[0].trim()));
const loaderStart = src.indexOf("const applyFullSave=");
const loader = src.slice(loaderStart, src.indexOf("\n", src.indexOf("const _def=defaultSaveState();", loaderStart)));

test("every piece of game state is saved or marked session-only", () => {
  const loose = states.filter((n) => !saved.has(n) && !SESSION_ONLY.has(n));
  assert.deepEqual(loose, [], `add these to fullSaveData (and applyFullSave) or to SESSION_ONLY: ${loose.join(", ")}`);
});

test("everything the full save writes, the loader reads back", () => {
  const viaHelpers = new Set(["v", "capv", "dlSlots", "teams", "scouting", "depthOrder"]); // migrateCap(d), loadScouting(d), dlSlotsMigrate(d)
  const unread = [...saved].filter((k) => !viaHelpers.has(k) && !loader.includes(`d.${k}`));
  assert.deepEqual(unread, [], `saved but never restored: ${unread.join(", ")}`);
});

test("the automatic save and Continue use the full save and the full loader", () => {
  assert.match(src, /const autoSave=\([^)]*\)=>\{[^}]*const d=fullSaveData\(\)/, "autosave writes fullSaveData()");
  assert.match(src, /const applyAutoSave=d=>\{if\(!d\?\.teams\)return;applyFullSave\(d/, "Continue loads through applyFullSave");
});

test("no save path builds its own partial save, and every load path uses the full loader", () => {
  assert.equal((src.match(/=\{v:3,/g) || []).length, 0, "a hand-built save object (use fullSaveData())");
  for (const fn of ["saveGame", "saveSavSlot", "autoSave"]) {
    const body = src.slice(src.indexOf(`const ${fn}=`), src.indexOf("\n", src.indexOf(`const ${fn}=`)));
    assert.match(body, /fullSaveData\(\)/, `${fn} writes the full save`);
  }
  for (const fn of ["importSave", "loadSavSlot", "applyAutoSave"]) {
    const body = src.slice(src.indexOf(`const ${fn}=`), src.indexOf("\n", src.indexOf(`const ${fn}=`)));
    assert.match(body, /applyFullSave\(/, `${fn} loads through applyFullSave`);
  }
  assert.match(src.slice(src.indexOf("const loadGame="), src.indexOf("\n", src.indexOf("const loadGame="))), /importSave\(/, "a picked file loads through importSave");
});

test("loading a save keeps a zero: no `d.x||N` defaults for numbers that can reach 0", async () => {
  const fs = await import("node:fs");
  const src = fs.readFileSync(new URL("../src/App.jsx", import.meta.url), "utf8");
  // e.g. setFanSat(d.fanSat||50) turned bottomed-out fans back to 50 and setScPts(d.scPts||10) gave 10 free points on reload
  const bad = src.match(/set[A-Z]\w*\(d\.\w+\|\|[1-9][\d.]*\)/g) || [];
  assert.deepEqual(bad, []);
});
