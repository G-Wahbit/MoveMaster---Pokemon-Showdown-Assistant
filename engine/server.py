"""Local Gladion policy inference. No Showdown credentials or direct game actions."""
import json, logging, sys, time, hashlib
from pathlib import Path
from types import SimpleNamespace
from http.server import BaseHTTPRequestHandler, HTTPServer
import numpy as np
import onnxruntime as ort
from poke_env.battle import Battle
from poke_env.data import to_id_str
import encoder as E
from encoder_v2 import encoder_for
from setpriors import SetPriors

ROOT=Path(__file__).resolve().parent
def load(name):
    return json.loads((ROOT/name).read_text(encoding="utf8"))
model=ROOT/"gladion.onnx"
if hashlib.sha256(model.read_bytes()).hexdigest()!="217bbfb2084b69b222fd3f2e4dc25f60defb75e3045935cf1f47686e1ff0aef1":
    raise ValueError("Incorrect model hash")
enc=encoder_for(SimpleNamespace(**load("encoder_spec.json")["model"]),SetPriors.from_dict(load("set_priors.json")))
opts=ort.SessionOptions()
opts.intra_op_num_threads=2
opts.inter_op_num_threads=1
session=ort.InferenceSession(str(model),opts,providers=["CPUExecutionProvider"])
log=logging.getLogger("gladion")
def infer(packet):
    started=time.perf_counter()
    req=packet["request"]
    role=req["side"]["id"]
    if role not in ("p1","p2") or req.get("wait"): raise ValueError("No decision")
    battle=Battle("battle-gen9randombattle-1","me",log,gen=9)
    battle._player_role=role
    team=req["side"]["pokemon"]
    if not 1<=len(team)<=6: raise ValueError("Team")
    lines=packet["lines"]
    if not 1<=len(lines)<=4000: raise ValueError("Log length")
    first=packet.get("first") or {}
    for number,line in enumerate(lines):
        if number==first.get("at") and first["request"]["side"]["id"]==role:
            battle.parse_request(first["request"])
        if not isinstance(line,str) or len(line)>2048 or not line.startswith("|"): raise ValueError("Log")
        bits=line.split("|")
        if bits[1] in ("switch","drag","move","turn","faint","replace","detailschange","swap","cant","start","upkeep","fieldactivate","gen","tier","gametype","teamsize","clearpoke","poke","teampreview") or bits[1].startswith("-"):
            battle.parse_message(bits)
    req["side"]["name"]="me"
    battle.parse_request(req)
    if battle.opponent_active_pokemon is None: raise ValueError("Missing opponent")
    obs=enc.encode(battle)
    scores,value=session.run(None,{k:obs[k][None] for k in enc.input_names})
    choices=[]
    for raw in np.argsort(-scores[0]):
        i=int(raw)
        if not obs["mask"][i] or not np.isfinite(scores[0,i]): continue
        if i<6:
            ident=list(battle.team)[i]
            pos=next((j for j,p in enumerate(team) if p["ident"]==ident),None)
            if pos is None or team[pos].get("active") or "fnt" in team[pos]["condition"]: continue
            kind="switch"
        else:
            mv=E.move_options(battle)[(i-6)%4].id
            pos=next((j for j,p in enumerate(req["active"][0]["moves"]) if to_id_str(p.get("id") or p["move"])==mv and not p.get("disabled")),None)
            if pos is None: continue
            kind="move"
        choices.append(dict(type=kind,pos=pos,tera=i>=10,score=round(float(scores[0,i]),4)))
    if not choices: raise ValueError("No legal actions")
    result=dict(choices=choices,ms=round(1000*(time.perf_counter()-started),1))
    try:
        v=float(np.asarray(value).reshape(-1)[0])
        if np.isfinite(v): result["value"]=round(v,4)
    except Exception:
        pass
    return result

def check():
    import battles as B
    team=B.default_team()
    logs=["|start","|switch|p1a: Garchomp|Garchomp, L77|250/250",B.opponent_switch("Heatran"),"|turn|1"]
    def call(t,l,**kw):
        r=infer(dict(request=B.request(t,**kw),lines=l))
        print(r["choices"][0],r["ms"],"ms")
        return r["choices"]
    result=call(team,logs)
    assert any(c["tera"] for c in result)
    assert all(c["pos"]!=0 or c["type"]!="move" for c in call(team,logs,disabled=["earthquake"],can_tera=False))
    team[0]["active"]=False
    team[1]["active"]=True
    logs+=["|switch|p1a: Rotom-Wash|Rotom-Wash, L86|250/250","|move|p2a: Heatran|Earth Power|p1a: Rotom-Wash","|-immune|p1a: Rotom-Wash|[from] ability: Levitate","|turn|2"]
    team=[team[1],team[0],team[2]]
    result=call(team,logs)
    assert {c["pos"] for c in result if c["type"]=="switch"}=={1,2}
    team[0]["condition"]="0 fnt"
    result=call(team,logs+["|faint|p1a: Rotom-Wash"],force_switch=True)
    assert all(c["type"]=="switch" and c["pos"] in [1,2] for c in result)
    print("Gladion 1.1 checks passed.")

STATS=dict(served=0,failed=0,total_ms=0.0,started=time.time())

class Handler(BaseHTTPRequestHandler):
    def log_message(self,*args): pass
    def allowed(self):
        return self.headers.get("Host")=="127.0.0.1:18741" and "2" in (self.headers.get("X-MoveMaster"),self.headers.get("X-TurnScout"))
    def reply(self,status,data):
        raw=json.dumps(data).encode()
        self.send_response(status)
        self.send_header("Content-Type","application/json")
        self.send_header("Content-Length",str(len(raw)))
        self.end_headers()
        self.wfile.write(raw)
    def do_POST(self):
        size=int(self.headers.get("Content-Length","0"))
        if self.path!="/choose" or not self.allowed() or not 0<size<=600000:
            return self.reply(403,{})
        try:
            packet=json.loads(self.rfile.read(size))
            result=infer(packet)
        except Exception as e:
            STATS["failed"]+=1
            print("Fallback",type(e).__name__,str(e)[:120],flush=True)
            return self.reply(422,{"error":"Unrecognized battle state"})
        STATS["served"]+=1
        STATS["total_ms"]+=result["ms"]
        print("Gladion",result["ms"],"ms",flush=True)
        self.reply(200,result)
    def do_GET(self):
        if self.path!="/health" or not self.allowed():
            return self.reply(403,{})
        served=STATS["served"]
        self.reply(200,dict(ok=True,model="Gladion v1.1 22M",served=served,failed=STATS["failed"],
            avg_ms=round(STATS["total_ms"]/served,1) if served else None,uptime=round(time.time()-STATS["started"])))
if __name__=="__main__":
    check()
    if "--test" not in sys.argv:
        with HTTPServer(("127.0.0.1",18741),Handler) as server:
            print("Ready on 127.0.0.1:18741. Leave open during battles. Ctrl+C stops.",flush=True)
            print("MoveMaster shows Gladion online in its header once it connects.",flush=True)
            server.serve_forever()

