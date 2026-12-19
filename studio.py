from pathlib import Path
import json
import os
import re
from http.cookies import SimpleCookie
import secrets
import sqlite3
import uuid
from contextlib import closing
from http.server import BaseHTTPRequestHandler,ThreadingHTTPServer
from urllib.parse import urlsplit

from model import ROOT,fields,research,prepare,talk,ask,credential,MODEL
from sources import BANK,local
from example import EXAMPLE
from voice import speak, SAMPLE

DB=ROOT/"demo.sqlite3"
PORT=int(os.environ.get("PORT",10000))
DEFAULT_NAME="Stefan"
def dump(obj): return json.dumps(obj,ensure_ascii=False)

def draft(lang):
    en=True
    return dict(lang=lang,topic="",idea="",question="",correct="",name=DEFAULT_NAME,age=13,
                gender="Boy",level="Beginner",tone="Curious",
                probe="Ask about a familiar example",step=0,mode="ai")

def demo(lang):
    en=True
    topic=BANK[0][0]
    cfg=dict(draft(lang),**local(topic,en))
    cfg.update(topic=topic,step=3,
               probe="Ask about an observation",
               opening=("I can't get my head around this. The truck's so much heavier than the car. How could they possibly push on each other just as hard?"))
    return cfg

def init():
    with closing(sqlite3.connect(DB)) as db,db:
        db.executescript("""
        CREATE TABLE IF NOT EXISTS projects(id INTEGER PRIMARY KEY,owner TEXT,name TEXT,cfg TEXT);
        CREATE TABLE IF NOT EXISTS tasks(id INTEGER PRIMARY KEY,pid INTEGER,cfg TEXT,opening TEXT,live INTEGER DEFAULT 1);
        CREATE TABLE IF NOT EXISTS sessions(id TEXT PRIMARY KEY,tid INTEGER,nick TEXT,turns TEXT,report TEXT);
        CREATE TABLE IF NOT EXISTS initialized(owner TEXT PRIMARY KEY);
        """)

def seed(db,owner):
    if db.execute("INSERT OR IGNORE INTO initialized VALUES(?)",(owner,)).rowcount:
        cfg=demo("en")
        pid=db.execute("INSERT INTO projects(owner,name,cfg) VALUES(?,?,?)",(owner,cfg["topic"],dump(cfg))).lastrowid
        publish(db,pid,cfg,cfg["opening"],example=True)

def publish(db,pid,cfg,opening,example=False):
    tid=secrets.randbits(52)+1
    version=db.execute("SELECT COUNT(*) FROM tasks WHERE pid=?",(pid,)).fetchone()[0]+1
    cfg=dict(cfg,version=version,example=example)
    db.execute("INSERT INTO tasks(id,pid,cfg,opening) VALUES(?,?,?,?)",(tid,pid,dump(cfg),opening))
    return tid

def public(row):
    cfg=json.loads(row["cfg"])
    return dict(id=row["id"],pid=row["pid"],example=cfg.get("example",False),version=cfg.get("version",1),
                **{k:cfg[k] for k in ("name","topic","age","question","lang","tone","gender")})

def greet(cfg,nick):
    name=cfg["name"]
    return f"Hi{', '+nick if nick else ''}! I'm {name}. Can I run a physics question by you?"

def welcome_reply(cfg,opening,text,turns):
    en=cfg["lang"]=="en"
    short=re.sub(r"[\s,!.?~]+","",text.lower())
    ready=True
    if short in {"no","notnow","wait"}:
        ready=False
        lead="Sure, I'll wait. Let me know when you're ready."
    elif short in {"hi","hello","hey","hi"+cfg["name"].lower(),"hello"+cfg["name"].lower()}:
        lead="Glad you're here! I'm stuck on this one."
    elif short in {"yes","ok","sure","okay","goahead","suregoahead"}:
        lead="Thanks!"
    else:
        greeting="""You just met your classmate. Reply briefly in English. Return {text,ready} with a boolean ready.
If they agree to talk or ask what the problem is, set ready to true and use a brief transition. The app appends your opening idea.
If they want to wait or are making small talk, respond naturally and set ready to false. Don't repeat your introduction."""
        result=ask(en,greeting,dict(name=cfg["name"],age=cfg["age"],tone=cfg["tone"],dialogue=turns[-4:],reply=text))
        lead=fields(result,["text"],en)["text"]
        ready=result.get("ready") is True
    if not ready:
        return dict(role="ai",text=lead,social=True)
    return dict(role="ai",text=lead+(" ")+opening)

def action(db,op,data,owner):
    lang="en"
    en=True
    def one(query,*args):
        row=db.execute(query,args).fetchone()
        if not row: raise ValueError("Not found or no longer published.")
        return row
    if op=="checkApi":
        filename,_=credential()
        result=ask(en,'Return {"text":"OK"} to verify connectivity.',"ping")
        fields(result,["text"],en)
        return {"source":filename,"model":MODEL}
    if op in ("list","studio"):
        seed(db,owner)
        if op=="list":
            return [public(r) for r in db.execute("SELECT t.* FROM tasks t JOIN projects p ON t.pid=p.id WHERE p.owner=? AND t.live ORDER BY t.rowid DESC",(owner,))]
        projects=[dict(id=r["id"],name=r["name"],cfg=json.loads(r["cfg"])) for r in db.execute("SELECT * FROM projects WHERE owner=? ORDER BY id DESC",(owner,))]
        tasks=[dict(public(r),live=r["live"],count=r["n"]) for r in db.execute("SELECT t.*,(SELECT count(*) FROM sessions WHERE tid=t.id) n FROM tasks t JOIN projects p ON p.id=t.pid WHERE p.owner=? ORDER BY t.live DESC,t.id DESC",(owner,))]
        tasks.sort(key=lambda t:t["version"], reverse=True)
        return dict(projects=projects,tasks=tasks,topics=[b[0] for b in BANK])
    if op=="new":
        name=fields(data,["name"],en)["name"]
        return db.execute("INSERT INTO projects(owner,name,cfg) VALUES(?,?,?)",(owner,name,dump(draft(lang)))).lastrowid
    if op=="research":
        return research(fields(data,["topic"],en)["topic"],en)
    if op=="local":
        return local(data["topic"],en)
    if op=="prepare":
        return prepare(**fields(data,["topic","idea"],en),en=en)
    if op in ("save","rename","delete","publish"):
        pid=data["pid"]
        row=one("SELECT * FROM projects WHERE id=? AND owner=?",pid,owner)
        if op=="delete":
            db.execute("DELETE FROM sessions WHERE tid IN (SELECT id FROM tasks WHERE pid=?)",(pid,))
            db.execute("DELETE FROM tasks WHERE pid=?",(pid,))
            db.execute("DELETE FROM projects WHERE id=?",(pid,))
        if op=="rename":
            db.execute("UPDATE projects SET name=? WHERE id=?",(fields(data,["name"],en)["name"],pid))
        if op=="save":
            cfg=dict(data["cfg"],lang=lang)
            db.execute("UPDATE projects SET cfg=? WHERE id=?",(dump(cfg),pid))
        if op=="publish":
            cfg=json.loads(row["cfg"])
            fields(cfg,["topic","idea","question","correct","name","gender","level","tone","probe"],en)
            if cfg["step"]!=3 or not 6<=int(cfg["age"] or 0)<=20:
                raise ValueError("Complete all steps first.")
            cfg["age"]=int(cfg["age"])
            if not data["opening"].strip(): raise ValueError("Empty opening")
            cfg.pop("results",None)
            db.execute("UPDATE tasks SET live=0 WHERE pid=?",(pid,))
            return publish(db,pid,cfg,data["opening"])
        return True
    if op=="preview":
        return talk(dict(data["cfg"],lang="en"),[],"start")["text"]
    if op in ("hide","reports"):
        one("SELECT t.id FROM tasks t JOIN projects p ON p.id=t.pid WHERE t.id=? AND p.owner=?",data["tid"],owner)
    if op=="hide":
        db.execute("UPDATE tasks SET live=0 WHERE id=?",(data["tid"],))
        return True
    if op=="reports":
        return [dict(nick=r["nick"],turns=json.loads(r["turns"]),report=json.loads(r["report"] or "null")) for r in db.execute("SELECT * FROM sessions WHERE tid=? ORDER BY rowid DESC",(data["tid"],))]
    if op=="example":
        row=one("SELECT t.* FROM tasks t JOIN projects p ON p.id=t.pid WHERE t.id=? AND p.owner=?",data["tid"],owner)
        if not public(row)["example"]: raise ValueError("No example for this release.")
        return EXAMPLE
    if op=="sample":
        return speak(SAMPLE,data.get("gender"))
    if op=="exampleVoice":
        i=data["round"]
        if not isinstance(i,int) or not 0<=i<len(EXAMPLE): raise ValueError("Unknown round.")
        return speak(EXAMPLE[i][0],"Boy")
    if op=="voice":
        row=one("SELECT s.turns,t.cfg FROM sessions s JOIN tasks t ON t.id=s.tid WHERE s.id=? AND t.live",data["sid"])
        return speak(json.loads(row["turns"])[-1]["text"],json.loads(row["cfg"])["gender"])
    if op in ("task","begin"):
        row=one("SELECT * FROM tasks WHERE id=? AND live",data["tid"])
        if op=="task":
            return public(row)
        rid=uuid.uuid4().hex
        nick=data.get("nick","").strip()
        turns=[dict(role="ai",text=greet(json.loads(row["cfg"]),nick),social=True)]
        db.execute("INSERT INTO sessions VALUES(?,?,?,?,NULL)",(rid,row["id"],nick,dump(turns)))
        return dict(id=rid,turns=turns)
    if op in ("resume","answer","feedback"):
        row=one("SELECT s.*,t.cfg,t.opening FROM sessions s JOIN tasks t ON t.id=s.tid WHERE s.id=? AND t.live",data["sid"])
        turns=json.loads(row["turns"])
        lesson=[turn for turn in turns if not turn.get("social")]
        cfg=json.loads(row["cfg"])
        report=json.loads(row["report"] or "null")
        if op=="answer" and not report and len(turns)==data["length"]:
            text=fields(data,["text"],en)["text"]
            if not lesson:
                reply=welcome_reply(cfg,row["opening"],text,turns)
                turns.extend([dict(role="student",text=text,social=True),reply])
            else:
                message=dict(role="student",text=text)
                stage={1:"ask",3:"deepen",5:"reflect"}.get(len(lesson),"continue")
                res=talk(cfg,lesson+[message],stage)
                turns.extend([message,dict(role="ai",text=res["text"])])
            db.execute("UPDATE sessions SET turns=? WHERE id=?",(dump(turns),row["id"]))
        if op=="feedback" and len(lesson)>=7 and not report:
            report=talk(cfg,lesson,"judge")
            db.execute("UPDATE sessions SET report=? WHERE id=?",(dump(report),row["id"]))
        return dict(id=row["id"],turns=turns,report=report)
    raise ValueError("Invalid request")

class Handler(BaseHTTPRequestHandler):
    def send(self,status,body,mime):
        self.send_response(status)
        self.send_header("Content-Type",mime if mime.startswith(("image/","audio/")) else mime+"; charset=utf-8")
        self.send_header("Content-Length",str(len(body)))
        self.send_header("Cache-Control","private, max-age=3600" if mime=="image/png" else "no-store")
        if mime=="text/html":
            cookies=SimpleCookie(self.headers.get("Cookie",""))
            if "reviewer" not in cookies or not re.fullmatch("[0-9a-f]{32}",cookies["reviewer"].value):
                secure="; Secure" if os.getenv("RENDER") else ""
                self.send_header("Set-Cookie",f"reviewer={uuid.uuid4().hex}; Path=/; HttpOnly; SameSite=Lax{secure}")
        self.end_headers()
        self.wfile.write(body)
    def do_GET(self):
        parts=urlsplit(self.path)
        path=parts.path
        if path in ("/workspace/","/learn/"):
            self.send_response(302)
            self.send_header("Location",parts._replace(path=path[:-1]).geturl())
            self.end_headers()
            return
        if path in ("/","/workspace","/learn"): path="/index.html"
        if path=="/observatory.png":
            return self.send(200,(ROOT/path[1:]).read_bytes(),"image/png")
        if path not in ("/index.html","/style.css","/app.js","/actor.js"): return self.send_error(404)
        self.send(200,(ROOT/path[1:]).read_bytes(),{".js":"text/javascript",".html":"text/html",".css":"text/css"}[Path(path).suffix])
    def do_POST(self):
        if self.path!="/api":return self.send_error(404)
        try:
            cookies=SimpleCookie(self.headers.get("Cookie",""))
            if "reviewer" not in cookies: raise ValueError("Please reload the demo and allow cookies.")
            owner=cookies["reviewer"].value
            if not re.fullmatch("[0-9a-f]{32}",owner): raise ValueError("Please reload the demo.")
            size=int(self.headers.get("Content-Length",0))
            if size>65536:raise ValueError("Please shorten your input.")
            req=json.loads(self.rfile.read(size))
            op=req["op"]
            with closing(sqlite3.connect(DB,timeout=15)) as db,db:
                db.row_factory=sqlite3.Row
                result=action(db,op,req,owner)
            if isinstance(result,bytes):
                return self.send(200,result,"audio/wav")
            status=200
        except ValueError as exc:
            status,result=400,dict(error=str(exc))
        except Exception:
            status,result=500,dict(error="Request failed. Please retry.")
        self.send(status,dump(result).encode(),"application/json")

if __name__=="__main__":
    init()
    with ThreadingHTTPServer(("0.0.0.0",PORT),Handler) as server:
        print("AI Apprentice listening on",PORT,flush=True)
        server.serve_forever()
