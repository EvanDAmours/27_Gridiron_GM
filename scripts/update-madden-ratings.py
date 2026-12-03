"""Refresh the game's real players to a newer set of EA SPORTS Madden NFL 27 ratings (EA posts new ones
every week of the season), over the rosters the game already has (they follow ESPN, see
scripts/sync-espn-rosters.py): nobody changes clubs here, only how good he is.

  src/data/madden27.json   each player's overall, position skills, speed/strength/agility/acceleration/
                           jumping/stamina, archetype and X-Factor, from the new ratings (a player who
                           gains an X-Factor is at least a Superstar, as in the full build)
  src/data/special.json    returners' Kick Return ratings and the punters' ratings
  src/data/ratingsRefresh.json
                           what changed (name, position, old overall, new overall), so a franchise
                           already under way moves each real player by the same amount (rosterUpdates.js)

A player EA no longer lists (on injured reserve, released) keeps what he has. One EA has moved to another
position group (a corner now listed at safety) keeps his: his new overall is for a position he doesn't
play here.

Input: m27.json in a work dir, every player from https://www.ea.com/games/madden-nfl/ratings (all pages,
the __NEXT_DATA__ ratingDetails.items lists).
Usage: python3 scripts/update-madden-ratings.py /tmp/m27 "Week 11"
"""
import json, sys
from collections import Counter
from madden_attrs import POS, GROUP, ATTRS, avg, key

src, label = sys.argv[1], sys.argv[2]
ea = json.load(open(f"{src}/m27.json"))
it = {p["iteration"]["id"] for p in ea}
assert len(it) == 1, f"mixed rating sets: {it}"
RID = "2026-m27-" + it.pop().replace("madden-ratings-", "")  # e.g. 2026-m27-week-11
TIERS = ["late", "normal", "star", "superstar", "generational"]
grp = lambda pos: GROUP.get(pos, pos)

by = {}
for p in ea: by.setdefault(key(f'{p["firstName"]} {p["lastName"]}'), []).append(p)

def find(x, pos):
    c = [p for p in by.get(key(x["name"]), []) if grp(POS.get(p["position"]["id"]) or p["position"]["id"]) == grp(pos)]
    if len(c) > 1: c = [p for p in c if (p["college"] or "") == x.get("college")] or c
    if len(c) > 1: c = [p for p in c if p["age"] == x.get("age")] or c
    return c[0] if len(c) == 1 else None

def moved(x):  # EA lists him, but in another position group
    return any(grp(POS.get(p["position"]["id"]) or p["position"]["id"]) != grp(x["pos"]) for p in by.get(key(x["name"]), []))

M = json.load(open("src/data/madden27.json"))
players = [x for t in M["teams"] for x in t["roster"] + t.get("ps", [])] + M["fa"]
changes, same_attrs, checked, missing, other_pos, new_xf = [], 0, 0, [], [], []
for x in players:
    p = find(x, x["pos"])
    if not p:
        (other_pos if moved(x) else missing).append(x["name"])
        continue
    s = {k: v["value"] for k, v in p["stats"].items()}
    attrs = ATTRS[x["pos"]](s)
    old = x["ovr"]
    if p["overallRating"] == old:  # (does the mapping still give the numbers the game has?)
        checked += 1; same_attrs += attrs == x["attrs"]
    xf = next((a["label"] for a in p.get("playerAbilities") or [] if a["type"]["id"] == "xFactor"), None)
    if xf and not x.get("xf"): new_xf.append(x["name"])
    if xf and TIERS.index(x.get("dev") or "normal") < TIERS.index("superstar"): x["dev"] = "superstar"
    upd = {"ovr": p["overallRating"], "attrs": attrs, "spd": s["speed"], "str": s["strength"], "agi": s["agility"], "acc": s["acceleration"],
           "jmp": s["jumping"], "end": s["stamina"], "xf": xf, "arch": (p.get("archetype") or {}).get("label", "").split(" - ")[0] or x.get("arch", "")}
    if POS.get(p["position"]["id"]) == x["pos"] or grp(x["pos"]) == "OL": upd["mpos"] = p["position"]["id"]
    if any(x.get(k) != v for k, v in upd.items()): changes.append([x["name"], x["pos"], old, upd["ovr"]])
    x.update(upd)

# special teams: returners and punters
S = json.load(open("src/data/special.json"))
for p in ea:
    pos = POS.get(p["position"]["id"]) or p["position"]["id"]
    s = {k: v["value"] for k, v in p["stats"].items()}
    k = f'{p["firstName"]} {p["lastName"]}|{pos}'
    if k in S["kr"] or s.get("kickReturn", 0) >= 40 and pos != "P": S["kr"][k] = s.get("kickReturn", 0)
for x in S["punters"]:
    p = find(x, "P")
    if not p: missing.append(x["name"]); continue
    s = {k: v["value"] for k, v in p["stats"].items()}
    upd = {"ovr": p["overallRating"], "spd": s["speed"], "str": s["strength"], "agi": s["agility"], "acc": s["acceleration"], "jmp": s["jumping"], "end": s["stamina"],
           "attrs": {"power": s["kickPower"], "accuracy": s["kickAccuracy"], "hangTime": avg(s["kickPower"], s["kickAccuracy"]), "coffin": s["kickAccuracy"],
                     "consistency": avg(s["kickAccuracy"], s["awareness"]), "coldWx": s["toughness"], "pressure": s["awareness"], "clutch": s["awareness"]}}
    if any(x.get(k) != v for k, v in upd.items()): changes.append([x["name"], "P", x["ovr"], upd["ovr"]])
    x.update(upd)
S["punters"].sort(key=lambda x: -x["ovr"])

src_line = M["source"].split(";")
src_line[0] = f"EA SPORTS Madden NFL 27 ratings ({label})"
M["source"] = ";".join(src_line)
M["fa"].sort(key=lambda x: -x["ovr"])
S["source"] = f"EA SPORTS Madden NFL 27 ratings ({label})"
json.dump(M, open("src/data/madden27.json", "w"), separators=(",", ":"))
json.dump(S, open("src/data/special.json", "w"), separators=(",", ":"))
json.dump({"id": RID, "yr": 2026, "label": label, "list": changes}, open("src/data/ratingsRefresh.json", "w"), separators=(",", ":"))

d = Counter(c[3] - c[2] for c in changes)
print(f"{RID}: {len(changes)} players changed of {len(players) + len(S['punters'])}; overall moves {sorted(d.items())}")
print(f"mapping check: {same_attrs}/{checked} players whose overall held also kept identical position skills")
print(f"not in EA's list (kept): {len(missing)}; listed in another position group (kept): {len(other_pos)} {other_pos}")
print(f"new X-Factors: {new_xf}")
for c in sorted(changes, key=lambda c: -abs(c[3] - c[2]))[:40]: print(f"  {c[0]} ({c[1]}) {c[2]} -> {c[3]}")
