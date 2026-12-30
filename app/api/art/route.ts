import {env} from "cloudflare:workers"
export const dynamic="force-dynamic"
export async function POST(req:Request){
 if(req.headers.get("x-studio")!=="art"||req.headers.get("content-type")!=="image/jpeg")return new Response(null,{status:400})
 const img=await req.arrayBuffer()
 if(img.byteLength>4000000||new Uint8Array(img)[0]!==255)return new Response(null,{status:400})
 const key=crypto.randomUUID()
 await env.BUCKET!.put("art/"+key,img)
 return Response.json({path:"/api/art?id="+key})
}
export async function GET(req:Request){
 const id=new URL(req.url).searchParams.get("id")
 if(!id||!/^[0-9a-f-]{36}$/.test(id))return new Response(null,{status:400})
 const img=await env.BUCKET!.get("art/"+id)
 return img?new Response(img.body as any,{headers:{"Content-Type":"image/jpeg","Cache-Control":"private, max-age=3600","X-Content-Type-Options":"nosniff"}}):new Response(null,{status:404})
}
