"""End-to-end check of MoveMaster's Foul Play bridge: Team Preview, turn 1, then an incremental turn 2.

Run with the bundled Python: engine\\foulplay\\python\\python.exe engine\\test_foulplay.py
"""
import json, sys, time
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import foulplay_server as S


def mon(ident, details, hp, stats, moves, item, ability, tera, active=False):
    return dict(ident="p1: " + ident, details=details, condition="%d/%d" % (hp, hp), active=active, stats=stats,
                moves=moves, baseAbility=ability, item=item, pokeball="pokeball", ability=ability,
                commanding=False, reviving=False, teraType=tera, terastallized="")


def team(lead_active):
    return [
        mon("Great Tusk", "Great Tusk", 357, {"atk": 361, "def": 247, "spa": 126, "spd": 174, "spe": 309}, ["headlongrush", "icespinner", "rapidspin", "knockoff"], "boosterenergy", "protosynthesis", "Steel", lead_active),
        mon("Kingambit", "Kingambit, M", 341, {"atk": 405, "def": 276, "spa": 156, "spd": 206, "spe": 136}, ["kowtowcleave", "suckerpunch", "ironhead", "swordsdance"], "blackglasses", "supremeoverlord", "Dark"),
        mon("Gholdengo", "Gholdengo", 311, {"atk": 140, "def": 226, "spa": 353, "spd": 280, "spe": 372}, ["makeitrain", "shadowball", "nastyplot", "recover"], "choicescarf", "goodasgold", "Steel"),
    ]


PREVIEW = ["|player|p1|MoveMasterTest|1|", "|player|p2|Opponent|2|", "|teamsize|p1|3", "|teamsize|p2|3", "|gen|9", "|tier|[Gen 9] OU", "|clearpoke",
           "|poke|p1|Great Tusk|", "|poke|p1|Kingambit, M|", "|poke|p1|Gholdengo|",
           "|poke|p2|Dragapult, F|", "|poke|p2|Garganacl, M|", "|poke|p2|Iron Valiant|", "|teampreview"]
TURN1 = PREVIEW + ["|start", "|switch|p1a: Great Tusk|Great Tusk|357/357", "|switch|p2a: Garganacl|Garganacl, M|100/100", "|turn|1"]
TURN2 = TURN1 + ["|move|p2a: Garganacl|Salt Cure|p1a: Great Tusk", "|-damage|p1a: Great Tusk|301/357", "|-start|p1a: Great Tusk|Salt Cure",
                 "|move|p1a: Great Tusk|Headlong Rush|p2a: Garganacl", "|-damage|p2a: Garganacl|58/100", "|-unboost|p1a: Great Tusk|def|1",
                 "|-unboost|p1a: Great Tusk|spd|1", "|upkeep", "|-damage|p1a: Great Tusk|257/357|[from] Salt Cure", "|turn|2"]
MOVES = [dict(move=m, id=i, pp=8, maxpp=8, target="normal", disabled=False) for m, i in
         [("Headlong Rush", "headlongrush"), ("Ice Spinner", "icespinner"), ("Rapid Spin", "rapidspin"), ("Knock Off", "knockoff")]]


def packet(lines, req):
    return dict(format="gen9ou", room="battle-gen9ou-test", lines=lines, budget_ms=400, request=req)


def run():
    S.setup(parallelism=2)
    t = team(True)
    preview = S.choose(packet(PREVIEW, dict(teamPreview=True, maxChosenTeamSize=3, side=dict(name="MoveMasterTest", id="p1", pokemon=t), rqid=1)))
    print("Team Preview:", json.dumps(preview["choices"]), preview["ms"], "ms")
    assert preview["preview"] and all(c["type"] == "switch" and 0 <= c["pos"] < 3 for c in preview["choices"])

    req1 = dict(active=[dict(moves=MOVES, canTerastallize="Steel")], side=dict(name="MoveMasterTest", id="p1", pokemon=t), rqid=2)
    one = S.choose(packet(TURN1, req1))
    print("Turn 1:", json.dumps(one["choices"][:4]), one["ms"], "ms", one["iterations"], "iterations")
    assert one["choices"] and all((c["type"] == "move" and 0 <= c["pos"] < 4) or (c["type"] == "switch" and c["pos"] in (1, 2)) for c in one["choices"])
    assert abs(sum(c["score"] for c in one["choices"]) - 1) < 0.05

    t2 = json.loads(json.dumps(t))
    t2[0]["condition"] = "257/357"
    req2 = dict(active=[dict(moves=MOVES, canTerastallize="Steel")], side=dict(name="MoveMasterTest", id="p1", pokemon=t2), rqid=3)
    room = S.SESSIONS.rooms["battle-gen9ou-test"]
    two = S.choose(packet(TURN2, req2))
    assert S.SESSIONS.rooms["battle-gen9ou-test"] is room, "turn 2 reuses the battle"
    battle = room["battle"]
    assert battle.opponent.active.name == "garganacl" and round(battle.opponent.active.hp / battle.opponent.active.max_hp, 2) == 0.58, "turn 2 applied the new log lines"
    print("Turn 2:", json.dumps(two["choices"][:4]), two["ms"], "ms")
    assert two["choices"]
    print("Foul Play bridge tests passed.")


if __name__ == "__main__":
    started = time.time()
    run()
    print("Took", round(time.time() - started, 1), "s")
    S.POOL.shutdown()
