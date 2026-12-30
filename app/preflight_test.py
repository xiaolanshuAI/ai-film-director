import sys,pathlib,copy
sys.path.insert(0,str(pathlib.Path(__file__).resolve().parents[1]/"public"))
import director_bridge as bridge
graph={"1":{"class_type":"Model","inputs":{"name":"test.safetensors"}},"2":{"class_type":"Video","inputs":{"text":"demo","steps":15,"source":["1",0]}}}
catalog={"Model":{"output":["MODEL"],"input":{"required":{"name":[["test.safetensors"]]}}},"Video":{"output_node":True,"input":{"required":{"text":["STRING"],"source":["MODEL"],"steps":["INT",{"min":1,"max":80}]}}}}
def read(path,data=None):
    assert data is None
    return {"/object_info":catalog,"/system_stats":{"devices":[{"vram_free":2**34}]},"/queue":{"queue_pending":[1]}}[path]
bridge.workflows=lambda:{"test":(copy.deepcopy(graph),{"2:text":"Prompt"})}
bridge.call=read
req=dict(file="test",node="2:text",op="preflight")
r=bridge.handle(req)
assert r["ready"] and r["pending"]==1 and r["freeGiB"]==16 and r["warnings"]
graph["2"]["inputs"]["steps"]=3
assert "error" in bridge.handle(dict(req,op="send",text="hello",id="test",revision=r["revision"]))
graph["1"]["inputs"]["name"]="absent.gguf"
graph["2"]["inputs"].update(source=["1",2],steps=-2)
graph["3"]={"class_type":"Absent","inputs":{}}
assert len(bridge.handle(req)["errors"])==4
assert "error" in bridge.handle(dict(req,op="send",id="test",text="hello"))
print("Preflight OK, no render submitted")
