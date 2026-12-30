import {env} from "cloudflare:workers"
import {requestFor,normalize} from "../../providers.mjs"
export const dynamic="force-dynamic"
const sql=(q,...a)=>env.DB.prepare(q).bind(...a)
export async function POST(req){
 if(req.headers.get("x-studio")!=="director")return new Response(null,{status:403})
 let inserted=false,id
 try{
 const t=await req.json()
 if(t.op==="list"){
 const rows=await sql("SELECT * FROM renders WHERE project=? ORDER BY stamp DESC LIMIT 100",t.project).all()
 return Response.json({items:rows.results.map(row=>({...row,params:JSON.parse(row.params)})),seed:!!env.ARK_API_KEY,jimeng:!!(env.VOLC_ACCESS_KEY&&env.VOLC_SECRET_KEY)})}
 id=t.id
 if(!/^[0-9a-f-]{36}$/.test(id))throw Error("任务编号无效")
 const row=await sql("SELECT * FROM renders WHERE id=?",id).first()
 if(t.op==="send"&&(!t.confirm||row))throw Error("请确认本次生成，避免重复提交")
 if(t.op!=="send"&&(t.op!=="get"||!row?.ticket))throw Error("缺少平台任务编号")
 const {provider,text,model,ratio,sec,name}=row?JSON.parse(row.params):t.params
 const params={provider,text,model,ratio,sec,name}
 const request=await requestFor(params,{key:env.ARK_API_KEY||t.key,ak:env.VOLC_ACCESS_KEY||t.ak,sk:env.VOLC_SECRET_KEY||t.sk},row?.ticket)
 if(!row){await sql("INSERT INTO renders(id,project,shot,stamp,params,state) VALUES(?,?,?,?,?,?)",id,t.project,t.shot,Date.now(),JSON.stringify(params),"等待平台确认").run();inserted=true}
 const res=await fetch(request[0],{...request[1],redirect:"error",signal:AbortSignal.timeout(25000)})
 if(!res.ok)throw Error("平台返回 "+res.status+"，请核对授权、额度和模型权限")
 const result=normalize(await res.json(),params,row?.ticket)
 await sql("UPDATE renders SET state=?,ticket=?,link=? WHERE id=?",result.state,result.ticket,result.link,id).run()
 return Response.json(result)
 }catch(e){
 if(inserted)await sql("UPDATE renders SET state=? WHERE id=?","提交未确认，重试前查平台账单",id).run()
 return Response.json({error:/[\u4e00-\u9fff]/.test(e.message)?e.message:"未取得平台响应，请在平台核实任务状态后再操作"},{status:400})
 }
}
