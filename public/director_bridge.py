"""Run with Python 3 in a folder containing trusted local ComfyUI API workflows."""
import argparse,json,pathlib,urllib.request,urllib.error,threading,secrets,sys
from http.server import BaseHTTPRequestHandler,ThreadingHTTPServer
ORIGIN="http://127.0.0.1:8787"
TOKEN=secrets.token_urlsafe(22)
BASE="http://127.0.0.1:8188"
TASKS={}
LOCK=threading.Lock()
def call(path,data=None):
    req=urllib.request.Request(BASE+path,data=json.dumps(data,ensure_ascii=False).encode() if data is not None else None,headers={"Content-Type":"application/json"})
    with urllib.request.build_opener(urllib.request.ProxyHandler({})).open(req,timeout=25) as response:
        return json.load(response)
def workflows():
    files={}
    for f in pathlib.Path(__file__).parent.glob("*.json"):
        if not f.is_file() or f.is_symlink() or f.stat().st_size>10000000: continue
        try:
            g=json.loads(f.read_text(encoding="utf-8-sig"))
            if not isinstance(g,dict):continue
            g=g.get("prompt",g)
            if not isinstance(g,dict) or not g or any(not isinstance(n,dict) or "class_type" not in n or "inputs" not in n for n in g.values()):continue
            choices={}
            for nid,n in g.items():
                for key,v in n["inputs"].items():
                    if isinstance(v,str) and key.lower() in ("text","text_g","text_l","prompt","positive_prompt","positive","string","value","text_prompt","caption"):
                        choices[nid+":"+key]=str(nid)+" · "+str(n.get("_meta",{}).get("title") or n["class_type"])+" / "+key
            if choices:files[f.name]=(g,choices)
        except (ValueError,KeyError,TypeError,AttributeError):continue
    return files
def handle(data):
    op=data.get("op")
    if op=="connect":
        call("/system_stats")
        return {"files":{k:v[1] for k,v in workflows().items()}}
    if op=="send":
        graph,nodes=workflows()[data["file"]]
        if data["node"] not in nodes or not data["text"].strip() or len(data["text"])>16000:raise ValueError()
        nid,key=data["node"].split(":",1)
        graph[nid]["inputs"][key]=data["text"]
        req=data["id"]
        with LOCK:
            if req not in TASKS:
                TASKS[req]=None
                ret=call("/prompt",{"prompt":graph,"client_id":"director-31"})
                TASKS[req]=ret["prompt_id"]
            if not TASKS[req]:raise ValueError()
            return {"ticket":TASKS[req]}
    if op=="get":
        uid=data["ticket"]
        if not isinstance(uid,str) or len(uid)>100 or not uid.replace("-","").isalnum():raise ValueError()
        item=call("/history/"+uid).get(uid)
        if not item:return {"state":"队列中或无历史记录"}
        names=[]
        for output in item.get("outputs",{}).values():
            for k in ("gifs","videos","images","files"):
                for x in output.get(k,[]):
                    if isinstance(x,dict) and x.get("filename","").lower().endswith((".mp4",".webm",".mov",".mkv",".avi")):
                        names.append(x.get("subfolder","")+"/"+x["filename"])
        if item.get("status",{}).get("status_str")=="error":return {"state":"执行出错，请查看 ComfyUI"}
        return {"state":"视频已输出" if names else "未检测到视频，请查看 ComfyUI","files":names}
    raise ValueError()
class Server(BaseHTTPRequestHandler):
    def check(self):
        return self.headers.get("Origin")==ORIGIN and self.headers.get("Host")=="127.0.0.1:18231"
    def reply(self,code,d):
        self.send_response(code)
        self.send_header("Content-Type","application/json")
        self.send_header("Access-Control-Allow-Origin",ORIGIN)
        self.send_header("Access-Control-Allow-Headers","Content-Type,X-Director")
        self.send_header("Access-Control-Allow-Methods","POST,OPTIONS")
        self.send_header("Access-Control-Allow-Private-Network","true")
        self.send_header("Cache-Control","no-store")
        self.end_headers()
        self.wfile.write(json.dumps(d).encode())
    def do_OPTIONS(self):
        if not self.check():return self.send_error(403)
        self.reply(200,{})
    def do_POST(self):
        if not self.check() or not secrets.compare_digest(self.headers.get("X-Director",""),TOKEN):return self.reply(403,{"error":"请核对本机配对码"})
        try:
            l=int(self.headers["Content-Length"])
            if l<1 or l>100000:raise ValueError()
            self.reply(200,handle(json.loads(self.rfile.read(l))))
        except urllib.error.HTTPError as e:self.reply(400,{"error":"ComfyUI 返回 "+str(e.code)+"，请检查工作流与依赖"})
        except OSError:self.reply(503,{"error":"无法连接 ComfyUI，请核对本机端口"})
        except Exception:self.reply(400,{"error":"工作流、节点或任务无效，请检查 ComfyUI 队列再重试"})
if __name__=="__main__":
    parser=argparse.ArgumentParser()
    parser.add_argument("--port",type=int,default=8188)
    parser.add_argument("--studio-port",type=int,default=8787)
    args=parser.parse_args()
    if not (1 <= args.port <= 65535 and 1 <= args.studio_port <= 65535): parser.error("Invalid port")
    ORIGIN="http://127.0.0.1:"+str(args.studio_port)
    BASE="http://127.0.0.1:"+str(args.port)
    server=ThreadingHTTPServer(("127.0.0.1",18231),Server)
    print("仅本机连接 · ComfyUI",BASE,"\n本次配对码",TOKEN,"\n请保持窗口开启。按 Ctrl+C 结束。",flush=True)
    try:server.serve_forever()
    except KeyboardInterrupt:pass
