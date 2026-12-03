"""Madden NFL 27 ratings -> the game's players: shared by scripts/build-madden27.py (the full build)
and scripts/update-madden-ratings.py (a ratings refresh over the rosters the game already has)."""
import re, unicodedata

POS = {"QB": "QB", "HB": "RB", "FB": "RB", "WR": "WR", "TE": "TE", "LT": "LT", "LG": "LG", "C": "C", "RG": "RG", "RT": "RT",
       "LEDG": "DL", "REDG": "DL", "DT": "DL", "SAM": "LB", "MIKE": "LB", "WILL": "LB", "CB": "CB", "FS": "S", "SS": "S", "K": "K"}
GROUP = {"LT": "OL", "LG": "OL", "C": "OL", "RG": "OL", "RT": "OL"}  # the line's spots are one group (ESPN sets who plays where)

def avg(*xs): return round(sum(xs) / len(xs))
OL = lambda s: {"passBlock": s["passBlock"], "footwork": s["passBlockFinesse"], "anchor": s["passBlockPower"], "awareness": s["awareness"],
  "handUse": s["runBlockFinesse"], "reach": s["impactBlocking"], "agility": s["agility"], "toughness": s["toughness"], "runBlock": s["runBlock"],
  "pulling": avg(s["runBlockFinesse"], s["agility"]), "strength": s["strength"], "drive": s["runBlockPower"], "snapping": s["awareness"],
  "leadership": s["awareness"], "athleticism": avg(s["speed"], s["agility"]), "power": s["runBlockPower"]}
ATTRS = {  # the game's position skills, from Madden's ratings
  "QB": lambda s: {"armStr": s["throwPower"], "accuracy": avg(s["throwAccuracyShort"], s["throwAccuracyMid"]), "pocketAwr": s["throwUnderPressure"],
    "decisions": s["awareness"], "mobility": avg(s["speed"], s["throwOnTheRun"]), "touch": s["throwAccuracyDeep"],
    # reading a defense: Madden's Play Recognition is a defender's rating (QBs all sit at 10-30), so it's
    # built from awareness, poise under pressure and short/mid accuracy, the same as qbiq.readDefOf
    "readDef": round(0.65 * s["awareness"] + 0.2 * s["throwUnderPressure"] + 0.15 * avg(s["throwAccuracyShort"], s["throwAccuracyMid"]))},
  "RB": lambda s: {"vision": s["bCVision"], "elusiveness": s["jukeMove"], "breakTkl": s["breakTackle"], "passBlock": s["passBlock"], "receiving": s["catching"],
    "burst": s["acceleration"], "balance": avg(s["breakTackle"], s["carrying"]), "stiffArm": s["stiffArm"]},
  "WR": lambda s: {"routeRun": avg(s["shortRouteRunning"], s["mediumRouteRunning"], s["deepRouteRunning"]), "catching": s["catching"],
    "separation": avg(s["changeOfDirection"], s["mediumRouteRunning"]), "release": s["release"], "bodyCtrl": s["spectacularCatch"], "yac": s["bCVision"],
    "deepSpd": s["speed"], "catchTraffic": s["catchInTraffic"]},
  "TE": lambda s: {"blocking": s["runBlock"], "receiving": s["catching"], "routeRun": avg(s["shortRouteRunning"], s["mediumRouteRunning"]),
    "redZone": s["spectacularCatch"], "passBlock": s["passBlock"], "yac": s["breakTackle"], "seaming": s["deepRouteRunning"], "toughness": s["toughness"]},
  "DL": lambda s: {"passRush": avg(s["powerMoves"], s["finesseMoves"]), "runStop": s["blockShedding"], "handUse": s["finesseMoves"], "motor": s["stamina"],
    "getOff": s["acceleration"], "bullRush": s["powerMoves"], "swim": s["finesseMoves"], "spin": avg(s["finesseMoves"], s["agility"])},
  "LB": lambda s: {"tackling": s["tackle"], "coverage": avg(s["zoneCoverage"], s["manCoverage"]), "blitzing": avg(s["powerMoves"], s["finesseMoves"]),
    "runFit": s["playRecognition"], "instincts": s["awareness"], "pursuit": s["pursuit"], "shedBlock": s["blockShedding"], "zoneAwr": s["zoneCoverage"]},
  "CB": lambda s: {"manCov": s["manCoverage"], "zoneCov": s["zoneCoverage"], "press": s["press"], "ballSkills": s["catching"], "tackling": s["tackle"],
    "recovery": s["speed"], "footwork": s["agility"], "playRec": s["playRecognition"]},
  "S": lambda s: {"range": s["speed"], "runSupport": s["hitPower"], "coverage": s["zoneCoverage"], "tackling": s["tackle"], "ballHawk": s["catching"],
    "blitzing": s["finesseMoves"], "comms": s["awareness"], "versatility": s["manCoverage"]},
  "K": lambda s: {"legStr": s["kickPower"], "accuracy": s["kickAccuracy"], "clutch": s["awareness"], "distance": s["kickPower"], "hangTime": s["kickPower"],
    "consistency": s["kickAccuracy"], "coldWx": s["toughness"], "pressure": s["awareness"]},
}
for p in ("LT", "LG", "C", "RG", "RT"): ATTRS[p] = OL

def key(name):
    n = unicodedata.normalize("NFKD", name).encode("ascii", "ignore").decode().lower()
    n = re.sub(r"\b(jr|sr|ii|iii|iv|v)\b\.?", "", n)
    return re.sub(r"[^a-z]", "", n)
