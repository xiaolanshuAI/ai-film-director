const enc=s=>new TextEncoder().encode(s)
const hex=a=>Array.from(new Uint8Array(a),x=>x.toString(16).padStart(2,"0")).join("")
const sha=async s=>hex(await crypto.subtle.digest("SHA-256",enc(s)))
async function mac(key,msg){
 const k=await crypto.subtle.importKey("raw",key,{name:"HMAC",hash:"SHA-256"},false,["sign"])
 return crypto.subtle.sign("HMAC",k,enc(msg))
}
async function jimeng(body,access,secret,poll){
 const host="visual.volcengineapi.com",query="Action="+(poll?"CVSync2AsyncGetResult":"CVSync2AsyncSubmitTask")+"&Version=2022-08-31"
 const date=new Date().toISOString().replace(/[-:]|\.\d+/g,""),day=date.slice(0,8)
 const content=JSON.stringify(body),hash=await sha(content),names="content-type;host;x-content-sha256;x-date"
 const canonical=["POST","/",query,"content-type:application/json\nhost:"+host+"\nx-content-sha256:"+hash+"\nx-date:"+date+"\n",names,hash].join("\n")
 const scope=day+"/cn-north-1/cv/request"
 let key=enc(secret)
 for(const part of scope.split("/"))key=await mac(key,part)
 const sig=hex(await mac(key,["HMAC-SHA256",date,scope,await sha(canonical)].join("\n")))
 return ["https://"+host+"/?"+query,{method:"POST",body:content,headers:{"Content-Type":"application/json","X-Date":date,"X-Content-Sha256":hash,Authorization:"HMAC-SHA256 Credential="+access+"/"+scope+", SignedHeaders="+names+", Signature="+sig}}]
}
export function valid(p){
 if(!["seed","jimeng"].includes(p.provider)||!["16:9","9:16","1:1","4:3","3:4","21:9"].includes(p.ratio)||!Number.isInteger(p.sec)||p.sec<4||p.sec>15||!p.text?.trim()||p.text.length>4000)throw Error("请检查提示词、画幅和时长")
 if(p.provider==="jimeng"&&(![5,10].includes(p.sec)||p.text.length>800))throw Error("即梦文生视频仅设置 5 或 10 秒，最多 800 字")
 if(p.provider==="seed"&&!/^[a-zA-Z0-9_.-]{2,100}$/.test(p.model))throw Error("模型 ID 无效")
}
export async function requestFor(p,keys,ticket){
 valid(p)
 if(ticket&&!/^[\w-]{1,160}$/.test(ticket))throw Error("任务编号无效")
 if(p.provider==="jimeng"){
 if(!keys.ak||!keys.sk)throw Error("需要即梦视觉服务 AK 和 SK")
 return jimeng({req_key:"jimeng_t2v_v30",...(ticket?{task_id:ticket}:{prompt:p.text,frames:p.sec*24+1,aspect_ratio:p.ratio,seed:-1})},keys.ak,keys.sk,!!ticket)
 }
 if(!keys.key)throw Error("需要方舟 API Key")
 const base="https://ark.cn-beijing.volces.com/api/v3/contents/generations/tasks"
 const headers={Authorization:"Bearer "+keys.key,"Content-Type":"application/json"}
 return [base+(ticket?"/"+ticket:""),{headers,...(ticket?{method:"GET"}:{method:"POST",body:JSON.stringify({model:p.model,content:[{type:"text",text:p.text}],ratio:p.ratio,duration:p.sec,resolution:"720p",generate_audio:false})})}]
}
export function normalize(obj,p,ticket){
 const d=p.provider==="seed"?obj:obj.data
 const id=ticket||d?.task_id||d?.id
 if(!id||obj.error||obj.ResponseMetadata?.Error||obj.code&&+obj.code!==10000)throw Error("平台未接受请求，请核对授权与参数")
 const link=d?.content?.video_url||d?.video_url
 const state=link?"已生成":/failed|cancel|expire|not_found|error/i.test(d?.status||"")?"失败或已过期":/done|succeeded/.test(d?.status||"")?"未返回视频":"已提交"
 return {ticket:String(id),state,link:typeof link==="string"&&link.startsWith("https://")?link:null}
}
