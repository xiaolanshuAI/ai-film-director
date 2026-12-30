import {env} from "cloudflare:workers";
export const dynamic="force-dynamic"
export async function GET(){
 const row=await env.DB!.prepare("SELECT rev FROM workspace WHERE id=1").first<{rev:string}>()
 const headers={"cache-control":"private, no-store","content-type":"application/json","x-revision":row?.rev||"empty"}
 if(!row)return new Response("null",{headers})
 const obj=await env.BUCKET!.get("scripts/"+row.rev)
 return obj?new Response(obj.body as any,{headers}):new Response(null,{status:503})
}
export async function PUT(req:Request){
 const old=req.headers.get("x-revision")
 if(!old||req.headers.get("content-type")!=="application/json")return new Response(null,{status:400})
 const data=await req.text()
 if(data.length>6000000)return new Response(null,{status:413})
 if(!JSON.parse(data)?.projects?.length)return new Response(null,{status:400})
 const id=crypto.randomUUID()
 await env.BUCKET!.put("scripts/"+id,data)
 const res=await (old==="empty"?env.DB!.prepare("INSERT OR IGNORE INTO workspace(id,rev) VALUES(1,?)").bind(id):env.DB!.prepare("UPDATE workspace SET rev=? WHERE id=1 AND rev=?").bind(id,old)).run()
 if(!res.meta.changes){await env.BUCKET!.delete("scripts/"+id);return new Response(null,{status:409})}
 if(old!=="empty")await env.BUCKET!.delete("scripts/"+old).catch(()=>{})
 return Response.json({rev:id})
}
