import {env} from "cloudflare:workers"
import {checked,packet,briefCheck} from "./director.mjs"
const sql=(q,...a)=>env.DB.prepare(q).bind(...a)
export const list=async()=> (await env.DB.prepare("SELECT id,kind,title,stamp,reply IS NOT NULL AS ready FROM briefs ORDER BY stamp DESC LIMIT 100").all()).results
export async function loadBrief(id){
 if(!/^[0-9a-f-]{36}$/.test(id))throw Error("任务编号无效")
 const row=await sql("SELECT reply FROM briefs WHERE id=?",id).first()
 const json=row&&await env.BUCKET.get("brief/"+id)
 if(!json)throw Error("未找到任务")
 return {id,b:await json.json(),r:row.reply?JSON.parse(row.reply):null}
}
export async function submit(id,draft,source="ChatGPT / Codex"){
 const {b}=await loadBrief(id)
 const r={...checked(b,draft),source}
 const result=await sql("UPDATE briefs SET reply=? WHERE id=? AND reply IS NULL",JSON.stringify(r),id).run()
 if(!result.meta.changes)throw Error("已有答复，不能覆盖")
 return r
}
export async function manage(t){
 if(t.op==="list")return {items:await list(),ark:!!env.ARK_API_KEY}
 if(t.op==="get")return loadBrief(t.id)
 if(t.op==="remove"&&/^[0-9a-f-]{36}$/.test(t.id)){
 await sql("DELETE FROM briefs WHERE id=?",t.id).run();await env.BUCKET.delete("brief/"+t.id);return {ok:true}
 }
 if(t.op!=="create")throw Error("操作无效")
 const {b}=t
 briefCheck(b)
 const id=crypto.randomUUID()
 let r=null
 if(t.mode==="ark"){
 const key=env.ARK_API_KEY||t.key
 if(!key||!t.confirm||!/^[a-z0-9._-]{2,100}$/i.test(t.model))throw Error("需方舟 API Key、模型 ID 和本次授权")
 const content=packet(b).map(c=>c.type==="image"?{type:"image_url",image_url:{url:"data:image/jpeg;base64,"+c.data}}:c)
 const resp=await fetch("https://ark.cn-beijing.volces.com/api/v3/chat/completions",{method:"POST",redirect:"error",headers:{"content-type":"application/json",authorization:"Bearer "+key},body:JSON.stringify({model:t.model,messages:[{role:"user",content}],response_format:{type:"json_object"}})})
 if(!resp.ok)throw Error("方舟返回 "+resp.status+"，请确认模型支持图文与 JSON 输出，并检查权限")
 try{const raw=(await resp.json()).choices[0].message.content;r={...checked(b,JSON.parse(raw)),source:t.model}}catch{throw Error("模型答复格式不完整，未应用，可能已计费")}
 }
 await env.BUCKET.put("brief/"+id,JSON.stringify(b))
 await sql("INSERT INTO briefs(id,title,kind,stamp,reply) VALUES (?,?,?,?,?)",id,b.title.slice(0,200),b.kind,Date.now(),r?JSON.stringify(r):null).run()
 return {id,b,r}
}
