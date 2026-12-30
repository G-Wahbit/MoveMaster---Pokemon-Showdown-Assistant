"""MoveMaster's local bridge to Foul Play (OU, UU and RU).

Foul Play is pmariglia's Showdown bot: https://github.com/pmariglia/foul-play (GPL-3.0).
It is not included with MoveMaster. Put a copy in engine/foul-play (see README.md).

This server never connects to Showdown and never sends a move. MoveMaster sends it
the battle log and the request for one of your battles; it rebuilds the battle with
Foul Play's own parser, runs Foul Play's Monte Carlo tree search, and answers with
every legal choice ranked by how often the search picked it.
"""
import argparse, json, logging, math, os, sys, threading, time
from concurrent.futures import ProcessPoolExecutor
from copy import deepcopy
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

PORT = 18742
HOST = "127.0.0.1:%d" % PORT
FORMATS = ("gen9ou", "gen9uu", "gen9ru")
ROOT = Path(__file__).resolve().parent


def foulplay_dir():
    # The Windows download ships Foul Play in engine/foulplay/foul-play.
    # A manual copy can go in engine/foul-play, or anywhere FOULPLAY_DIR points.
    for p in (os.environ.get("FOULPLAY_DIR"), ROOT / "foulplay" / "foul-play", ROOT / "foul-play"):
        if p and (Path(p) / "fp" / "search" / "main.py").is_file():
            return Path(p).resolve()
    return None


FP = foulplay_dir()
if FP and str(FP) not in sys.path:
    sys.path.insert(0, str(FP))

# Foul Play's modules. Imported at the top level so search worker processes see them too.
try:
    from fp import constants
    from fp.config import FoulPlayConfig
    from fp.battle.state import Battle, Pokemon
    from fp.battle.protocol import request as fp_request, process_battle_updates
    from fp.battle.helpers import normalize_name
    from fp.modes import battle_mode
    from fp.search.main import get_result_from_mcts
    from fp.search.poke_engine_helpers import battle_to_poke_engine_state
    from fp.data.mods.apply_mods import apply_mods
    from fp.format_spec import FormatSpec
    IMPORT_ERROR = None
except Exception as e:  # reported by check() with a clear message
    IMPORT_ERROR = e

log = logging.getLogger("movemaster.foulplay")
STATS = dict(served=0, failed=0, total_ms=0.0, started=time.time())


class Sessions:
    """One Foul Play battle per Showdown room, updated with only the new log lines each turn."""

    def __init__(self):
        self.rooms = {}

    def get(self, room, fmt, req, lines):
        s = self.rooms.get(room)
        if s and s["format"] == fmt and s["role"] == req["side"]["id"] and len(lines) >= s["count"] and lines[: s["count"]] == s["seen"]:
            return s, lines[s["count"]:]
        s = self.new(room, fmt, req, lines)
        self.rooms[room] = s
        if len(self.rooms) > 12:
            self.rooms.pop(next(iter(self.rooms)))
        return s, lines

    def new(self, room, fmt, req, lines):
        if FoulPlayConfig.pokemon_format != fmt:
            FoulPlayConfig.pokemon_format = fmt
            apply_mods(FormatSpec.from_format_string(fmt))
        role = req["side"]["id"]
        battle = Battle(room)
        battle.pokemon_format = fmt
        battle.generation = battle.format_spec.generation
        battle.battle_type = battle.format_spec.battle_type
        battle.mode = battle_mode(battle.format_spec.battle_type)
        battle.user.name = role
        battle.opponent.name = constants.ID_LOOKUP[role]
        battle.user.initialize_first_turn_user_from_json(req)
        battle.rqid = req.get("rqid")
        foes = [l.split("|")[3] for l in lines if l.startswith("|poke|" + battle.opponent.name + "|")]
        if not foes:
            raise ValueError("Team Preview not in the log")
        battle.initialize_team_preview(foes, fmt)
        battle.during_team_preview()
        names = set(p.name for p in battle.opponent.reserve + battle.user.reserve if p)
        battle.mode.initialize_team_preview_datasets(fmt, names, "")
        return dict(battle=battle, format=fmt, role=role, count=0, seen=[])


SESSIONS = Sessions()
POOL = None
SEARCH = threading.Lock()


def legal_moves(req):
    try:
        return [m for m in req["active"][0]["moves"]]
    except (KeyError, IndexError, TypeError):
        return []


def species_of(p):
    return normalize_name(p["details"].split(",")[0])


def to_choice(option, req, preview):
    """Turns a Foul Play option ('earthquake', 'earthquake-tera', 'switch garchomp') into MoveMaster's shape."""
    team = req["side"]["pokemon"]
    if option.startswith("switch "):
        name = normalize_name(option[len("switch "):])
        for i, p in enumerate(team):
            if species_of(p) == name or normalize_name(p["ident"].split(": ", 1)[-1]) == name:
                return dict(type="switch", pos=i, tera=False)
        return None
    if preview:
        # During Team Preview, a move means "keep the first Pokémon as the lead".
        return dict(type="switch", pos=0, tera=False)
    tera = option.endswith("-tera")
    move = option[: -len("-tera")] if tera else option
    for i, m in enumerate(legal_moves(req)):
        if normalize_name(m.get("id") or m["move"]) == move and not m.get("disabled"):
            return dict(type="move", pos=i, tera=tera)
    return None


def search(battle, budget_ms, preview):
    b = deepcopy(battle)
    if preview:
        b.team_preview = True
        b.user.active = b.user.reserve.pop(0)
        b.opponent.active = b.opponent.reserve.pop(0)
    else:
        b.user.update_from_request_json(b.request_json)
    n, _ = b.mode.search_params(b)
    workers = max(1, FoulPlayConfig.parallelism)
    rounds = math.ceil(n / workers)
    per = max(60, int(budget_ms / max(1, rounds)))
    battles = b.mode.prepare_battles(b, n)
    futures = [(POOL.submit(get_result_from_mcts, battle_to_poke_engine_state(sb).to_string(), per, i, FoulPlayConfig.search_threads), chance)
               for i, (sb, chance) in enumerate(battles)]
    policy, visits = {}, 0
    for fut, chance in futures:
        res = fut.result()
        visits += res.total_visits
        for o in res.side_one:
            policy[o.move_choice] = policy.get(o.move_choice, 0) + chance * o.visits / max(1, res.total_visits)
    total = sum(policy.values()) or 1
    return sorted(((k, v / total) for k, v in policy.items()), key=lambda kv: -kv[1]), visits, len(battles)


def choose(packet):
    started = time.perf_counter()
    req, lines, fmt = packet["request"], packet["lines"], packet.get("format")
    if fmt not in FORMATS:
        raise ValueError("Format")
    if req["side"]["id"] not in ("p1", "p2") or req.get("wait"):
        raise ValueError("No decision")
    if not isinstance(lines, list) or not 1 <= len(lines) <= 4000 or any(not isinstance(l, str) or len(l) > 2048 or not l.startswith("|") for l in lines):
        raise ValueError("Log")
    room = str(packet.get("room") or "battle")[:80]
    budget = min(10000, max(200, int(packet.get("budget_ms") or 1500)))
    preview = bool(req.get("teamPreview"))
    with SEARCH:
        s, new = SESSIONS.get(room, fmt, req, lines)
        battle = s["battle"]
        battle.msg_list.extend(new)
        fp_request(battle, ["", "request", json.dumps(req)])
        process_battle_updates(battle)
        s["count"], s["seen"] = len(lines), list(lines)
        ranked, visits, samples = search(battle, budget, preview)
    choices, seen = [], set()
    for option, share in ranked:
        c = to_choice(option, req, preview)
        if not c:
            continue
        key = (c["type"], c["pos"], c["tera"])
        if key in seen:
            for x in choices:
                if (x["type"], x["pos"], x["tera"]) == key:
                    x["score"] = round(x["score"] + share, 4)
            continue
        seen.add(key)
        choices.append(dict(c, score=round(share, 4)))
    if not choices:
        raise ValueError("No legal actions")
    choices.sort(key=lambda c: -c["score"])
    return dict(choices=choices, policy="visits", engine="Foul Play", preview=preview,
                iterations=visits, samples=samples, ms=round(1000 * (time.perf_counter() - started), 1))


class Handler(BaseHTTPRequestHandler):
    def log_message(self, *args):
        pass

    def allowed(self):
        return self.headers.get("Host") == HOST and self.headers.get("X-MoveMaster") == "2"

    def reply(self, status, data):
        raw = json.dumps(data).encode()
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(raw)))
        self.end_headers()
        self.wfile.write(raw)

    def do_GET(self):
        if self.path != "/health" or not self.allowed():
            return self.reply(403, {})
        n = STATS["served"]
        self.reply(200, dict(ok=True, model="Foul Play (MCTS)", served=n, failed=STATS["failed"],
                             avg_ms=round(STATS["total_ms"] / n, 1) if n else None, uptime=round(time.time() - STATS["started"])))

    def do_POST(self):
        size = int(self.headers.get("Content-Length", "0"))
        if self.path != "/choose" or not self.allowed() or not 0 < size <= 600000:
            return self.reply(403, {})
        try:
            result = choose(json.loads(self.rfile.read(size)))
        except Exception as e:
            STATS["failed"] += 1
            print("Fallback", type(e).__name__, str(e)[:120], flush=True)
            return self.reply(422, {"error": "Unrecognized battle state"})
        STATS["served"] += 1
        STATS["total_ms"] += result["ms"]
        best = result["choices"][0]
        print("Foul Play", result["ms"], "ms", result["iterations"], "iterations", best, flush=True)
        self.reply(200, result)


def check():
    if sys.version_info < (3, 11):
        sys.exit("Foul Play needs Python 3.11 or newer. The MoveMaster Windows download includes one.")
    if FP is None:
        sys.exit("Foul Play is not in engine\\foul-play. Download it from https://github.com/pmariglia/foul-play and put the folder there (see README.md).")
    if IMPORT_ERROR is not None:
        sys.exit("Foul Play could not load: %s: %s\nInstall its requirements first (Start Foul Play.cmd does this)." % (type(IMPORT_ERROR).__name__, IMPORT_ERROR))


def setup(parallelism, threads=1):
    """Sets Foul Play's global config the way its own command line would, and starts the search processes."""
    global POOL
    check()
    logging.basicConfig(level=logging.WARNING)
    FoulPlayConfig.pokemon_format = ""
    FoulPlayConfig.smogon_stats = None
    FoulPlayConfig.parallelism = max(1, parallelism)
    FoulPlayConfig.search_threads = max(1, threads)
    FoulPlayConfig.search_time_ms = 1000
    FoulPlayConfig.team_preview_search_time_ms = 1000
    FoulPlayConfig.team_preview_search_parallelism = FoulPlayConfig.parallelism
    FoulPlayConfig.log_to_file = False
    POOL = ProcessPoolExecutor(max_workers=FoulPlayConfig.parallelism)
    return POOL


def main():
    ap = argparse.ArgumentParser(description="MoveMaster's local Foul Play engine")
    ap.add_argument("--parallelism", type=int, default=max(1, min(4, (os.cpu_count() or 2) // 2)), help="search processes")
    ap.add_argument("--threads", type=int, default=1, help="threads per search")
    ap.add_argument("--test", action="store_true", help="check the install and exit")
    args = ap.parse_args()
    check()
    print("Foul Play found at", FP, flush=True)
    if args.test:
        print("Foul Play checks passed.", flush=True)
        return
    setup(args.parallelism, args.threads)
    with ThreadingHTTPServer(("127.0.0.1", PORT), Handler) as server:
        print("Ready on %s with %d search processes. Leave open during OU, UU and RU battles. Ctrl+C stops." % (HOST, FoulPlayConfig.parallelism), flush=True)
        print("MoveMaster shows Foul Play online in its header once it connects.", flush=True)
        server.serve_forever()


if __name__ == "__main__":
    main()
