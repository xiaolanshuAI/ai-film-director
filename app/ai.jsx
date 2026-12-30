"use client"
import {useEffect,useState as state} from "react"
import {Sparkles,RefreshCw,Trash2,Copy,Check,Clapperboard,MonitorPlay,Download,Plug,Play} from "lucide-react"
import {scriptBrief,labels,applyDraft} from "./director.mjs"
import {id,clock,prompt,collect,all,num} from "./engine.mjs"
import {handoff} from "./continuity.mjs"
import {upload} from "./media.mjs"
async function send(body,path="direct",token){
 const local=path==="local"
 let r
 try{r=await fetch(local?"http://127.0.0.1:18231/":"/api/"+path,{method:"POST",headers:{"Content-Type":"application/json",...(local?{"X-Director":token.trim()}:{"x-studio":"director"})},redirect:"error",body:JSON.stringify(body)})}
 catch{throw Error(local?"本机未连接。请在运行桥接程序的电脑上打开网站，并允许浏览器访问本机。":"请求中断，请刷新记录核实状态")}
 const v=await r.json().catch(()=>({error:"未取得有效响应，请检查记录"}))
 if(!r.ok||v.error)throw Error(v.error||"请求失败")
 return v
}
function Choices({title,val,vals,set}){
 return <label className="field"><span>{title}</span><span className="select"><select value={val} onChange={e=>set(e.target.value)}>{Object.entries(vals).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select><span className="drop">⌄</span></span></label>
}
function Input({title,pass,val,set,placeholder=""}){
 return <label className="field"><span>{title}</span><input value={val} placeholder={placeholder} type={pass?"password":"text"} autoComplete="off" onChange={e=>set(e.target.value)}/></label>
}
function Group({length,offset,set}){
 return <Choices title="分析范围" val={offset} vals={Object.fromEntries(Array.from({length:Math.ceil(length/6)},(_,i)=>[i*6,"第 "+(i*6+1)+"–"+Math.min(i*6+6,length)+" 镜"]))} set={v=>set(+v)}/>
}
export function Analysis({p,c,videos,commit,add,toast,close,Modal}){
 const [mode,M]=state("chat"),[key,K]=state(""),[model,N]=state("doubao-seed-2-2-turbo-261215"),[offset,O]=state(0),[jobs,J]=state([]),[job,Job]=state(null),[busy,B]=state(false),[error,E]=state(""),[ark,A]=state(false),[ok,Y]=state(false)
 const length=(videos||c.shots).length
 const load=async()=>{const data=await send({op:"list"});J(data.items);A(data.ark)}
 async function run(fn){B(true);E("");try{await fn()}catch(e){E(e.message)}finally{B(false)}}
 useEffect(()=>{run(load)},[])
 const make=async()=>{
 const b=videos?{title:"参考视频 · "+videos[offset].name,kind:"video",shots:videos.slice(offset,offset+6).map((s,i)=>({index:i+1,start:s.start,end:s.end,sec:s.sec,frames:s.samples.map(f=>f.img),times:s.samples.map(f=>f.t)}))}:scriptBrief(p,c,offset)
 const data=await send({op:"create",mode,b,model,key,confirm:ok})
 Job(data);Y(false);await load()
 }
 async function get(i){Job(await send({op:"get",id:i}));await load()}
 const r=job?.r,b=job?.b
 const instruction=job?"请用 AI 影像导演的 read_brief 读取任务 "+job.id+"，逐镜分析原始材料，区分证据与推测，用 submit_analysis 把完整草案写回同一任务。不发起视频生成。":""
 async function apply(){
 if(b.kind==="script"){commit(collect(applyDraft(p,b,r)));toast("已应用导演草案，手动字段保留，请逐镜复核")}
 else{
 const items=[]
 for(const [i,s] of b.shots.entries()){
 const a=r.shots[i]
 items.push({id:id(),name:b.title+" · "+(i+1),move:a.move,size:a.size,style:a.style,sec:s.sec,img:await upload(s.frames[Math.floor(s.frames.length/2)]),note:a.note,analysis:a})
 }
 add(items);toast("已存入视频逆向模板库")
 }
 close()
 }
 return <Modal name="AI 导演分析" wide close={close}>
 <div className="body aiwrap"><div className="stack"><h3>{videos?"视频多帧分析":"剧本深度理解"}</h3>
 {length>0?<><Group length={length} offset={offset} set={O}/>
 <Choices title="分析方式" val={mode} set={v=>{M(v);Y(false)}} vals={{chat:"ChatGPT / Codex · 对话回写",ark:"火山方舟 · 站内 API"}}/>
 <p>{videos?"将所选镜头的首、中、尾采样画面和时间码提交分析，不含原视频和音轨。":"将选中镜头、前后各最多 12 镜原文及整剧文字设定提交分析。手动字段优先保留。"}</p>
 {mode==="ark"?<><Input title="图文模型或接入点 ID" val={model} set={N}/>{!ark&&<Input title="方舟 API Key · 仅限本窗口" pass val={key} set={K}/>}<label className="warn"><input type="checkbox" checked={ok} onChange={e=>Y(e.target.checked)}/> 同意本次发送至火山方舟，可能计费</label></>:<p>本机版须先在本地客户端配置本机 MCP 端点，再调用工作台工具，完成分析后回到这里读取答复。</p>}
 <button disabled={busy||mode==="ark"&&(!ok||!ark&&!key)} className="primary" onClick={()=>run(make)}><Sparkles/>{busy?"处理中…":mode==="chat"?"创建分析任务":"调用模型分析"}</button></>:<p>先导入剧本或拆解视频。也可查看历史任务。</p>}
 <div className="line"><h3>分析记录</h3><button className="text" disabled={busy} onClick={()=>run(load)}><RefreshCw/>刷新</button></div>
 {jobs.map(j=><button key={j.id} disabled={busy} className="flat line" onClick={()=>run(()=>get(j.id))}><span className="ell grow">{j.title}</span><small>{j.ready?"有答复":"待分析"}</small></button>)}</div>
 <div className="stack">{job?<><div className="line"><h3>{b.title}</h3><button title="删除任务及其采样帧" className="icon" disabled={busy} onClick={()=>{if(confirm("删除本次分析记录和对应的本机样本？"))run(async()=>{await send({op:"remove",id:job.id});Job(null);await load()})}}><Trash2/></button></div>
 {!r?<><h4>等待 ChatGPT / Codex 回写</h4><p>将下面这段话发到已连接「AI 影像导演」插件的对话中。</p><div className="prompt">{instruction}</div><div className="flex wrap"><button onClick={()=>navigator.clipboard.writeText(instruction).then(()=>toast("已复制分析指令")).catch(()=>toast("请手动选择上方文字"))}><Copy/>复制指令</button><button disabled={busy} onClick={()=>run(()=>get(job.id))}><RefreshCw/>读取答复</button></div></>:<><span className="muted">{r.source} · 待审阅草案</span><div className="prompt">{r.summary}</div></>}
 {b.shots.map((s,i)=><details key={i} open={i===0}><summary>镜头 {num(i+1)}　{b.kind==="video"?clock(s.start)+" – "+clock(s.end):s.raw.slice(0,22)}</summary>
 {s.frames?<div className="frames">{s.frames.map((f,j)=><img key={j} src={f} alt={s.times[j]+"s"}/>)}</div>:<p>{s.raw}</p>}
 {r&&Object.entries(labels).map(([k,l])=>r.shots[i][k]?<p key={k}><b>{l}　</b>{r.shots[i][k]}</p>:null)}</details>)}</>:<div className="empty"><Sparkles/>选择记录查看原始材料与分析草案</div>}</div></div>
 <footer>{error&&<span className="warn grow">{error}</span>}{r&&<button disabled={busy} className="primary" onClick={()=>run(apply)}><Check/>{b.kind==="video"?"保存为镜头模板":"应用到对应镜头"}</button>}<button onClick={close}>关闭</button></footer></Modal>
}
export function Render({p,c,toast,focus}){
 const shots=all(p),[selected,S]=state(focus||c.shots[0]?.id||shots[0]?.id),[provider,P]=state(["seed","jimeng","ltx","h3"][p.model]||"seed"),[model,M]=state("doubao-seedance-2-0-260128"),[ratio,R]=state(["16:9","9:16","1:1","4:3","3:4","21:9"].includes(p.ratio)?p.ratio:"16:9"),[key,K]=state(""),[ak,A]=state(""),[sk,SK]=state(""),[auth,H]=state({}),[token,T]=state(""),[files,F]=state(null),[file,W]=state(""),[node,N]=state(""),[busy,B]=state(false),[error,E]=state(""),[ok,Y]=state(false),[localRows,L]=state([]),[text,U]=state(""),[sec,D]=state(5),[requestId,I]=state(id)
 const s=shots.find(s=>s.id===selected)||shots[0],local=["ltx","h3"].includes(provider),jim=provider==="jimeng"
 const rows=auth.items||[],choices={ltx:"本地 LTX · ComfyUI",h3:"本地 MiniMax H3 · ComfyUI",seed:"Seedance · 火山方舟",jimeng:"即梦 3.0 · 视觉服务"}
 const list=async()=>H(await send({op:"list",project:p.id},"render"))
 const localKey="director.jobs."+p.id
 const remember=items=>{L(items);localStorage.setItem(localKey,JSON.stringify(items))}
 const run=async fn=>{B(true);E("");try{await fn()}catch(e){E(e.message)}finally{B(false)}}
 useEffect(()=>{run(list);try{L(JSON.parse(localStorage.getItem(localKey)||"[]"))}catch{}},[])
 useEffect(()=>{Y(false);E("");I(id());if(s){let seconds=jim?s.sec>7?10:5:Math.max(4,Math.min(15,Math.round(s.sec)));D(seconds);U(prompt(p,{...s,sec:local?s.sec:seconds,ratio:undefined},["seed","jimeng","ltx","h3"].indexOf(provider)).replace(p.ratio||"~~~",local?p.ratio:ratio))}},[provider,selected])
 const [report,showReport]=state(null)
 const chainWarnings=s?handoff(p,s).warnings:[]
 const binding=JSON.stringify([file,node,provider,selected,token])
 useEffect(()=>{showReport(null);Y(false)},[binding])
 const checked=report?.binding===binding?report:null
 const enough=local?files&&node&&token&&checked?.ready:jim?auth.jimeng||ak&&sk:auth.seed||key&&model
 async function submit(){
 Y(false)
 if(local){
 const v=await send({op:"send",text,node,file,revision:checked.revision,id:requestId},"local",token)
 remember([{ticket:v.ticket,name:s.name,provider,state:"已入队",stamp:Date.now()},...localRows].slice(0,100))
 }else{
 try{await send({op:"send",params:{provider,text,ratio,sec:+sec,model:jim?"即梦 3.0":model,name:s.name},project:p.id,shot:s.id,id:requestId,confirm:ok,key,ak,sk},"render")}finally{await list()}
 }
 I(id());toast("已取得平台任务编号")
 }
 async function check(a,localTask){
 if(localTask){
 const v=await send({op:"get",ticket:a.ticket},"local",token)
 remember(localRows.map(l=>l.ticket===a.ticket?{...l,state:v.state,outputs:v.files}:l))
 }else{await send({op:"get",id:a.id,key,ak,sk},"render");await list()}
 }
 return <><div className="heading"><h1>视频生成</h1><button onClick={()=>run(list)}><RefreshCw/>刷新记录</button></div>
 <div className="columns"><section className="panel stack" onChange={()=>Y(false)}>
 <Choices title="生成路径" val={provider} set={v=>{P(v);N("");W("")}} vals={choices}/>
 {shots.length>0?<><Choices title="当前项目镜头" val={s.id} set={S} vals={Object.fromEntries(p.eps.flatMap((e,i)=>e.scenes.flatMap((c,j)=>c.shots.map((s,k)=>[s.id,num(i+1)+" / "+c.name+" / S"+num(k+1)+" · "+s.name]))))}/>
 <label className="field">本次文生视频提示词<textarea rows={6} value={text} onChange={e=>U(e.target.value)}/></label>
 {chainWarnings.map(w=><span className="warn" key={w}>{w} · 请回镜头页核对</span>)}
 {s.review&&<span className="warn">镜头有改动，请复核提示词后再提交。</span>}</>:<p>此项目没有镜头，请先导入剧本。</p>}
 {local?<><h3>连接本机 ComfyUI</h3><p>将连接程序与可信的 API 工作流 JSON 放在同一文件夹。启动 ComfyUI 后，在该目录用 Python 3 运行下方命令。仅在同一电脑的浏览器访问此页。</p>
 <a className="btn" href="/director_bridge.py" download><Download/>下载本机连接程序</a><div className="prompt">python director_bridge.py --port 8194</div><p>macOS 可将 python 换成 python3。示例使用 ROG 的 8194，请按本机实际端口填写，默认 8188。配对码仅在本机窗口显示，关闭程序即断开。</p>
 <Input title="本机配对码" pass val={token} set={v=>{T(v);F(null);N("");W("")}}/>
 <button disabled={busy||!token} onClick={()=>run(async()=>{F(null);W("");N("");const r=await send({op:"connect"},"local",token);F(r.files)})}><Plug/>检测本机与工作流</button>
 {files&&<><p>已连接 · 找到 {Object.keys(files).length} 个含文字输入的 API 工作流</p>
 <Choices title="工作流文件" vals={{"":"选择本机 JSON",...Object.fromEntries(Object.keys(files).map(k=>[k,k]))}} val={file} set={v=>{W(v);N("")}}/>
 {file&&<Choices title="正向提示词节点" vals={{"":"请选择正向文本字段",...files[file]}} val={node} set={N}/>}</>}
 {node&&<button disabled={busy} onClick={()=>run(async()=>{showReport(null);Y(false);const r=await send({op:"preflight",file,node},"local",token);showReport({...r,binding})})}>运行预检 · 不提交渲染</button>}
 {checked&&<div className="prompt" role="status"><b>{checked.ready?"预检通过":"预检未通过"}</b> · {checked.nodes} 个节点<br/>{checked.device} · 空闲 {checked.freeGiB??"未知"} GiB · 运行 {checked.running} / 等待 {checked.pending}<br/>权重清单 · {checked.models.join("、")||"未识别，请人工核对"}{[...checked.errors,...checked.warnings].map((w,i)=><div className="warn" key={i}>{w}</div>)}<p>仅核对节点定义和选项，不加载权重，无法保证显存足够或视频可用。</p></div>}
 <p>仅替换指定节点文本。时长、帧数、尺寸、采样器和模型按本机工作流执行。请核对模型并仅使用本地节点。视频保存在 ComfyUI 输出目录。</p></>:
 <>{!jim&&<Input title="Seedance 模型或接入点 ID" val={model} set={M}/>}
 <div className="row"><Choices title="画幅" val={ratio} vals={Object.fromEntries(["16:9","9:16","1:1","4:3","3:4","21:9"].map(v=>[v,v]))} set={v=>{R(v);U(text.replace(ratio,v))}}/>
 <Choices title={"生成时长 · 原镜 "+(s?.sec||0)+"s"} val={sec} vals={Object.fromEntries((jim?[5,10]:Array.from({length:12},(_,i)=>4+i)).map(v=>[v,v+" 秒"]))} set={v=>{D(+v);U(text.replace("0–"+sec+"秒","0–"+v+"秒").replace(sec+" 秒",v+" 秒"))}}/></div>
 {auth[provider]?<p>服务端凭据已配置，实际权限以平台返回为准。</p>:jim?<><Input title="火山视觉服务 Access Key" pass val={ak} set={A}/><Input title="Secret Key" pass val={sk} set={SK}/></>:<Input title="方舟 API Key" pass val={key} set={K}/>}
 <p>720p 文生视频。只提交本镜提示词与参数。临时凭据经本机服务端调用指定接口，不存入项目。查询需使用同一账号。</p></>}
 <label className="warn"><input type="checkbox" checked={ok} onChange={e=>{e.stopPropagation();Y(e.target.checked)}}/> {local?"已确认工作流与节点，允许本机执行一镜":"授权本次单镜调用，平台可能收费"}</label>
 <button disabled={busy||chainWarnings.length>0||!ok||!enough||!s||!text.trim()} className="primary" onClick={()=>run(submit)}><Play/>{busy?"处理中…":"提交当前镜头"}</button>
 </section><section className="panel stack"><h3>{local?"本机任务 · 此浏览器":"云端任务 · 当前项目"}</h3>
 <p>按平台切换查看记录，使用「查询」读取最新状态。云端视频链接可能过期，请及时保存。</p>
 {(local?localRows:rows).filter(a=>(a.provider||a.params?.provider)===provider).map(a=><div className="job stack" key={a.id||a.ticket}>
 <div className="line"><h3>{a.name||a.params?.name}</h3><span className="muted">{a.state}</span></div><p>{new Date(a.stamp).toLocaleString()}<br/>{a.ticket}</p>
 {a.params&&<details><summary>{a.params.model} · {a.params.ratio} · {a.params.sec}s</summary><p>{a.params.text}</p></details>}
 {a.outputs?.map(v=><p key={v}>{v}</p>)}{a.link&&<a target="_blank" rel="noopener noreferrer" href={a.link}>查看平台视频</a>}
 {a.ticket&&<button disabled={busy||!(local?token:enough)} onClick={()=>run(()=>check(a,local))}>查询</button>}</div>)}
 {!(local?localRows:rows).some(a=>(a.provider||a.params?.provider)===provider)&&<div className="empty"><MonitorPlay/>暂无此路径的提交记录</div>}</section></div>
 {error&&<div className="failure" role="alert">{error}<button onClick={()=>E("")}>关闭</button></div>}</>
}
