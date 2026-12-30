import {strict as a} from "node:assert"
import {demo,all,prompt} from "./engine.mjs"
import {scriptBrief,applyDraft,checked,packet} from "./director.mjs"
import {requestFor,normalize} from "./providers.mjs"
const p=demo().projects[0],c=p.eps[0].scenes[0],b=scriptBrief(p,c)
a.equal(b.shots.length,6)
const r=checked(b,{summary:"测试",shots:c.shots.map((s,i)=>({index:i+1,move:"手持",evidence:s.raw,note:"开场先保持构图稳定"}))})
a.throws(()=>checked(b,{summary:"缺少镜头",shots:[]}))
const next=applyDraft(p,b,r)
a.equal(all(next)[0].move,all(p)[0].move)
a.ok(prompt(next,all(next)[0],3).includes("保持构图稳定"))
c.shots[4].raw="稿件已改变"
a.throws(()=>applyDraft(p,b,r))
const params={ratio:"16:9",model:"doubao-seedance-2-0-260128",text:"检查",sec:5,provider:"seed"}
a.equal(JSON.parse((await requestFor(params,{key:"test"}))[1].body).duration,5)
a.equal(normalize({id:"a",content:{video_url:"https://example.org/abc.mp4"}},params).state,"已生成")
params.provider="jimeng"
const [url,req]=await requestFor(params,{ak:"test",sk:"test"})
a.ok(url.includes("CVSync2AsyncSubmitTask"));a.equal(JSON.parse(req.body).frames,121)
a.ok(req.headers.Authorization.includes("Signature="))
a.equal(normalize({code:10000,data:{task_id:"test"}},params).ticket,"test")
a.equal(normalize({code:10000,data:{status:"done",video_url:"https://example.org/a"}} ,params,"test").state,"已生成")
a.equal(packet({kind:"video",shots:[{index:1,frames:["data:image/jpeg;base64,YWJj"],times:[0]}]})[2].data,"YWJj")
console.log("Director revision guards and provider contract fixtures passed")
