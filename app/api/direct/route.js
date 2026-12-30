import {manage} from "../../briefs"
export const dynamic="force-dynamic"
export async function POST(req){
 if(req.headers.get("x-studio")!=="director")return new Response(null,{status:403})
 try{return Response.json(await manage(await req.json()),{headers:{"cache-control":"no-store"}})}
 catch(e){return Response.json({error:/[\u4e00-\u9fff]/.test(e.message)?e.message:"分析服务暂不可用，请重新读取任务"},{status:400})}
}
