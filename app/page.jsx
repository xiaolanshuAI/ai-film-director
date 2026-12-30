"use client"
import {Continuity} from "./Continuity"
import {Review} from "./Review"
import {handoff} from "./continuity.mjs"
import {Analysis,Render} from "./ai"
import {MonitorPlay} from "lucide-react"
import {useState as useS,useRef,useEffect,useMemo} from "react"
import {Aperture,PanelLeft,Film,Clapperboard,Video,CloudCheck,FileUp,Grid2X2,Focus,Ellipsis,ScanSearch,FolderOpen,BookImage,FileText,ChevronsUpDown,RotateCcw,Sparkles,ListChecks,Copy,ChevronDown,ChevronRight,Plus,Search,Settings,X,Check,Trash2,Upload,Download,Clock3,List,PenLine,Pencil,ImagePlus,ArrowUpDown,Undo2,RefreshCw,Play,CloudAlert,BookMarked} from "lucide-react"
import {all,analyze,blankScene,blankEp,clock,collect,create,demo,fields,id,makeShot,media,models,num,parse,prompt,records,revise,script,states} from "./engine.mjs"
import {detect,readFile,upload} from "./media.mjs"

const pages=["分镜工作台","剧本拆解","一致性资料库","视频逆向","制作进度","视频生成","版本审片"], icons=[Clapperboard,FileText,BookImage,ScanSearch,ListChecks,MonitorPlay,Video]
function download(name,data){
 const url=URL.createObjectURL(new Blob([data],{type:"text/plain;charset=utf-8"})),a=document.createElement("a")
 a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),3000)
}
function Select({val,set,items,numeric=false,label}){
 return <span className="select"><select aria-label={label} value={val} onChange={e=>set(numeric?+e.target.value:e.target.value)}>{items.map((t,i)=><option key={i} value={numeric?i:t}>{t}</option>)}</select><ChevronDown size={15}/></span>
}
function Btn({icon:I,label,click,className="",...props}){return <button type="button" className={"icon "+className} title={label} aria-label={label} onClick={click} {...props}><I/></button>}
function Field({label,value,change,area,children,...props}){const Tag=area?"textarea":"input";return <label className="field"><span>{label}</span>{children||<Tag value={value??""} onChange={e=>change(e.target.value)} {...props}/>}</label>}
function Status({n}){return <span className={"status s"+n}><i/>{states[n]}</span>}
function Empty({text,children}){return <div className="empty"><Clapperboard size={34}/><h3>{text}</h3>{children}</div>}
function Photo({src,set,toast}){
 const [busy,b]=useS(false)
 return <div className="photo">{src&&<img src={src} alt="参考图"/>}<label className="btn"><ImagePlus/>{busy?"上传中…":src?"更换参考图":"上传参考图"}<input type="file" hidden accept="image/jpeg,image/png,image/webp" disabled={busy} onChange={async e=>{const file=e.target.files[0];if(!file)return;b(true);try{set(await upload(file))}catch{toast("上传失败，请选择 JPG、PNG 或 WebP 图片")}finally{b(false)}}}/></label>{src&&<Btn className="remove" icon={X} label="移除图片" click={()=>set("")}/>}</div>
}
function Modal({name,close,children,wide}){
 useEffect(()=>{const key=e=>{if(e.key==="Escape")close()};window.addEventListener("keydown",key);return ()=>window.removeEventListener("keydown",key)},[close])
 return <div className="veil" onMouseDown={e=>{if(e.target===e.currentTarget)close()}}><section role="dialog" aria-modal="true" aria-label={name} className={"modal "+(wide?"wide":"")}><div className="bar"><h2>{name}</h2><Btn icon={X} label="关闭" click={close}/></div>{children}</section></div>
}
function ShotEditor({init,p,c,save,close,toast,copy,templates,isNew,del}){
 const [s,S]=useS(init),[model,M]=useS(p.model)
 const change=(k,v)=>S({...s,chain:s.chain?{...s.chain,approved:false}:undefined,[k]:v,manual:[...new Set([...s.manual,k])]})
 const original=analyze(s.raw,c.name,p.assets)

 function reparse(raw){
 const q=revise(s,raw,{...c,beforeName:c.name},p.assets,"")
 S({...q,raw,name:isNew&&!s.manual.includes("name")?makeShot(raw,c).name:q.name})
 }
 const valid=(s.action||s.raw).trim()&&s.name.trim()&&+s.sec>=.1
 return <Modal wide name={isNew?"新建镜头":"镜头详情 · S"+num(c.shots.findIndex(x=>x.id===s.id)+1)} close={close}>
 <div className="body split"><div className="stack">
 <Photo src={s.img} set={img=>S(prev=>({...prev,img,media:img?1:0}))} toast={toast}/>
 {s.director&&<details open><summary>导演分析 · {s.director.source}</summary><p>{s.director.intent}</p><p>{s.director.evidence}</p><p>{s.director.continuity}</p><p>{s.director.note}</p><p>{s.director.unknown}</p></details>}<Field label="剧本原文 · 修改后自动拆解" area rows={3} value={s.raw} change={reparse} placeholder="例如，林晚穿着白衬衫，回头微笑。近景，缓慢推进。"/>
 <div className="row"><Field label="镜头名" value={s.name} change={v=>change("name",v)}/><Field label="时长（秒）" type="number" min=".1" step=".1" value={s.sec} change={v=>change("sec",v)}/></div>
 <div className="row"><Field label="制作状态"><Select items={states} val={s.state} numeric set={v=>S({...s,state:v})}/></Field><Field label="素材状态"><Select items={media} val={s.media} numeric set={v=>S({...s,media:v})}/></Field></div>
 {templates.length>0&&<Field label="套用模板（替换运镜、风格、景别和时长）"><Select items={["选择镜头模板",...templates.map(t=>t.name)]} val={s.tmpl||"选择镜头模板"} set={name=>{const a=templates.find(t=>t.name===name);if(a)S({...s,tmpl:name,move:a.move,sec:a.sec,size:a.size||s.size,style:a.style,note:a.note||s.note,manual:[...new Set([...s.manual,"move","style","size","sec"])]})}}/></Field>}
 </div><div className="stack">
 <div className="line"><h3>镜头要素</h3><button className="text" onClick={()=>S({...s,...original,manual:[],director:undefined})}><RotateCcw/>重新提取</button></div>
 <div className="fieldgrid">{Object.entries(fields).map(([k,v])=><Field key={k} className={k==="action"?"span":""} area={k==="action"} rows={2} label={v+(s.manual.includes(k)?" · 手动":"")} value={s[k]} change={t=>change(k,t)} placeholder="待确认"/>)}</div>
 <Continuity p={p} s={s} set={S}/>
 <Field label="导演补充 · 改稿后保留" value={s.note} change={note=>S({...s,note})} placeholder="补充构图、起落帧或声音要求"/>
 <div className="line"><h3>镜头提示词</h3><Select items={models} val={model} set={M} numeric/></div>
 <div className="prompt">{s.raw||s.action?prompt(p,s,model):"填写剧本原文或动作后生成提示词"}<button disabled={!s.raw&&!s.action} className="text" onClick={()=>copy(prompt(p,s,model),model)}><Copy/>复制提示词</button></div>
 </div></div><footer>{!isNew&&<Btn icon={Trash2} label="删除镜头" className="danger" click={del}/>}<span className="grow"/><button onClick={close}>取消</button><button className="primary" disabled={!valid} onClick={()=>save({...s,sec:Math.round(+s.sec*10)/10,review:false})}>{s.review?"确认并保存":"保存镜头"}</button></footer></Modal>
}
function ScriptPage({p,apply,toast,initial,dirty}){
 const [raw,R]=useS(initial?"":script(p)),[mode,Mode]=useS(initial?0:1),[name,N]=useS(""),[check,C]=useS(false)
 const draft=useMemo(()=>parse(raw,mode?p:create(name.trim()||"未命名项目")),[raw,mode,p,name])
 const shots=all(draft.p),stat=draft.stats
 async function read(e){const f=e.target.files[0];if(!f)return;try{const t=await readFile(f);if(!t.trim())throw Error();R(t);N(f.name.replace(/\.[^.]+$/,""));dirty.current=true;C(false)}catch{toast("无法读取，请改用 UTF-8 文本或直接粘贴")};e.target.value=""}
 return <><div className="heading"><h1>剧本拆解</h1><label className="btn"><FileUp/>选择文件<input hidden type="file" accept=".txt,.md,.docx,.fountain" onChange={read}/></label></div>
 <div className="columns"><section className="panel stack"><div className="line"><h3>剧本原文</h3><Select numeric items={["导入新项目","更新当前项目"]} val={mode} set={v=>{Mode(v);C(false)}}/></div>
 {!mode&&<Field label="新项目名称" value={name} change={v=>{N(v);dirty.current=true}} placeholder="可从文件名自动填写"/>}
 <textarea className="source" aria-label="剧本原文" value={raw} onChange={e=>{R(e.target.value);C(false);dirty.current=true}} placeholder={'第一集 初见\n第一场 雨巷 · 夜\n镜头01 苏晚穿着红色风衣，皱眉走过小巷。近景，手持跟拍。\n镜头02 水滴溅在石板上。特写，固定镜头。'}/>
 <p>支持 TXT、MD、DOCX 和纯文本。用「第1集」「第1场」「镜头01」分层，未标镜号时按段落拆分。可写「角色：林晚；穿搭：白衬衫；动作：回头」。</p></section>
 <section className="panel stack"><div className="line"><h3>拆解预览</h3><span className="muted">{draft.p.eps.length} 集 · {draft.p.eps.reduce((v,e)=>v+e.scenes.length,0)} 场 · {shots.length} 镜</span></div>
 <p>规则提取 · 未写明的时长暂设为 5 秒。改稿优先按场名和原句匹配，其余按顺序对应，保留手动字段与参考图。</p>
 {shots.length?<><div className="preview">{draft.p.eps.map(e=>e.scenes.map(c=><div key={c.id}><h4>{e.name} / {c.name}</h4>{c.shots.map((s,i)=><details key={s.id}><summary>S{num(i+1)}　{s.name}{s.review?" · 需复核":""}</summary>{Object.entries(fields).map(([k,l])=><p key={k}>{l}　{s[k]||"待确认"}</p>)}<div className="prompt">{prompt(draft.p,s)}</div></details>)}</div>))}</div>
 <span className="muted">新增 {stat.add} 镜　更新 {stat.changed} 镜　移除 {stat.lost} 镜</span>
 {mode===1&&stat.lost>0&&<label className="warn"><input type="checkbox" checked={check} onChange={e=>C(e.target.checked)}/> 确认移除未匹配的 {stat.lost} 个镜头与缺失场次</label>}
 <button className="primary" disabled={!!(mode&&stat.lost&&!check)} onClick={()=>{dirty.current=false;apply(draft.p,mode)}}><Sparkles/>{mode?"同步更新分镜和提示词":"创建项目并拆解"}</button></>:<Empty text="输入剧本后自动预览"/>}</section></div></>
}
function Reverse({analyze,templates,add,remove,toast,apply}){
 const [file,F]=useS(null),[url,U]=useS(""),[busy,B]=useS(false),[pct,P]=useS(0),[list,L]=useS([]),[sens,V]=useS(32),[saving,Z]=useS(false),ctrl=useRef(null)
 useEffect(()=>()=>{if(url)URL.revokeObjectURL(url);ctrl.current?.abort()},[url])
 async function run(){ctrl.current=new AbortController();B(true);L([]);P(0)
 try{L(await detect(file,sens,P,ctrl.current.signal))}catch(err){if(!ctrl.current.signal.aborted)toast(err.message)}finally{B(false)}}
 const save=async a=>{Z(true);try{const items=[];for(const {samples,...x} of a)items.push({...x,img:await upload(x.img)});add(items);L(list.filter(x=>!a.includes(x)))}catch{toast("关键帧上传失败，请重试")}finally{Z(false)}}
 return <><div className="heading"><h1>视频逆向</h1><div className="flex"><button className="ai" disabled={busy||saving} onClick={()=>analyze(list)}><Sparkles/>AI 分析</button><label className="btn primary"><Upload/>选择视频<input hidden type="file" accept="video/*" disabled={busy||saving} onChange={e=>{const f=e.target.files[0];if(f){F(f);U(URL.createObjectURL(f));L([]);P(0)}}}/></label></div></div>
 <section className="panel"><div className="line wrap">{url&&<video src={url} controls playsInline/>}<div className="grow stack"><h3>{file?.name||"从参考视频提取镜头模板"}</h3>
 <p>浏览器本地抽帧，按画面差异估算切点、色调和运动方向。原视频留在本机，保存模板时会同步关键帧和文字。拆镜后可点击「AI 分析」提交采样帧，复核表演、构图及运镜。</p>
 {!file&&<button onClick={async()=>{try{const res=await fetch("/sample.webm");if(!res.ok)throw Error();const f=new File([await res.blob()],"海岸六镜示例.webm",{type:"video/webm"});F(f);U(URL.createObjectURL(f))}catch{toast("示例读取失败")}}}><Play/>试用六镜示例</button>}{file&&<div className="line wrap"><Select items={["灵敏切分","标准切分","保守切分"]} val={[20,32,55].indexOf(sens)} numeric set={v=>V([20,32,55][v])}/><button disabled={saving} onClick={busy?()=>ctrl.current.abort():run}>{busy?"取消分析 "+pct+"%":"开始拆解"}</button></div>}</div></div></section>
 {list.length>0&&<><div className="heading"><h2>待核对 · {list.length} 镜</h2><button disabled={saving} onClick={()=>save(list)}>{saving?"保存中…":"全部存为模板"}</button></div><p>采样间隔 {list[0].step} 秒，可直接修正镜头字段。</p>
 {list.map((x,i)=><section className="panel result" key={x.id}><div><img src={x.img}/><p>{clock(x.start)} – {clock(x.end)}</p></div><div className="fieldgrid">{Object.entries({name:"模板名",move:"运镜估计",style:"光色",size:"景别",sec:"时长（秒）",note:"补充说明"}).map(([k,v])=><Field key={k} label={v} value={x[k]} change={t=>L(list.map((m,j)=>j===i?{...m,[k]:k==="sec"?Math.max(.1,+t||0):t}:m))}/>)}</div><button disabled={saving} onClick={()=>save([x])}>保存模板</button></section>)}</>}
 <div className="heading"><h2>镜头模板库 · {templates.length}</h2></div>{!templates.length?<Empty text="尚未保存模板"/>:<div className="grid">{templates.map(t=><section className="panel stack" key={t.id}>{t.img&&<img src={t.img}/>}<h3>{t.name}</h3><p>{[t.size,t.move,t.style,t.sec+"s",t.note].filter(Boolean).join(" · ")}</p><div className="line"><button onClick={()=>apply(t)}>在当前场次新建镜头</button><Btn icon={Trash2} label="移除模板" click={()=>remove(t)}/></div></section>)}</div>}</>
}

function Screening({p,patch,focus}){
 const shots=all(p),[sel,choose]=useS(focus||shots[0]?.id)
 const s=shots.find(x=>x.id===sel)||shots[0]
 if(!s)return <Empty text="请先新建镜头"/>
 return <div className="stack"><div className="heading"><h1>版本审片</h1></div>
 <label className="field">当前镜头<select value={s.id} onChange={e=>choose(e.target.value)}>{shots.map((x,i)=><option value={x.id} key={x.id}>{num(i+1)} · {x.name}</option>)}</select></label>
 <p>{s.action} · {s.move} · {s.sec}s</p>
 <Review key={s.id} brief={prompt(p,s)} records={s.takes||[]} save={item=>{
 const next=structuredClone(p),shot=all(next).find(x=>x.id===s.id)
 shot.takes=[item,...(shot.takes||[])]
 if(item.decision==="返修"){shot.review=true;shot.state=1}
 patch(next)
 }}/></div>
}
export default function Studio(){
 const [focus,FocusShot]=useS(null),[db,D]=useS(null),[sync,Y]=useS("加载中"),[hist,H]=useS([]),[pi,PI]=useS(0),[ei,EI]=useS(0),[ci,CI]=useS(0),[page,G]=useS(0),[modal,M]=useS(null),[closed,T]=useS({}),[importing,I]=useS(false),[hide,J]=useS(false),[mobile,A]=useS(false),[filter,F]=useS(-1),[query,Q]=useS(""),[search,W]=useS(false),[rows,R]=useS(false),[msg,U]=useS(""),[kind,K]=useS("全部"),[todo,O]=useS("")
 const current=useRef();current.current=db;const rev=useRef(""),queue=useRef(null),writing=useRef(false),conflict=useRef(false),timer=useRef(),dirty=useRef(false),pending=useRef(false)
 const toast=t=>{U(t);clearTimeout(timer.current);timer.current=setTimeout(()=>U(""),3100)}
 const close=()=>M(null)
 useEffect(()=>{let live=true;fetch("/api/studio",{cache:"no-store"}).then(async r=>{if(!r.ok)throw Error();const data=await r.json();if(!live)return;rev.current=r.headers.get("x-revision");D(data||demo());Y("已同步")}).catch(()=>Y("连接失败"))
 const leave=e=>{if(writing.current||queue.current||dirty.current||pending.current){e.preventDefault();e.returnValue=true}}
 window.addEventListener("beforeunload",leave);return()=>{live=false;window.removeEventListener("beforeunload",leave)}},[])
 async function flush(){
 if(writing.current||conflict.current)return
 writing.current=true
 while(queue.current){
 const next=queue.current;queue.current=null;Y("同步中")
 try{const res=await fetch("/api/studio",{method:"PUT",headers:{"Content-Type":"application/json","X-Revision":rev.current},body:JSON.stringify(next)})
 if(res.status===409)conflict.current=true
 if(!res.ok)throw Error()
 rev.current=(await res.json()).rev;Y("已同步")
 }catch{queue.current=queue.current||next;Y(conflict.current?"版本冲突":"同步失败");toast(conflict.current?"另一页面已修改项目，请导出备份后刷新":"未保存到本机，请点击同步状态重试");break}
 }
 writing.current=false
 }
 function commit(next,remember=true){
 if(remember)H(h=>[...h.slice(-9),{db,pi,ei,ci}])
 D(next);queue.current=next;flush();close()
 }
 if(!db)return <div className="load"><Aperture size={38}/><h2>AI 影像导演</h2>{sync==="连接失败"?<button onClick={()=>location.reload()}>重新连接</button>:"正在读取工作台…"}</div>
 const p=db.projects[pi]||db.projects[0],ep=p.eps[ei]||p.eps[0],c=ep.scenes[ci]||ep.scenes[0],shots=c.shots,total=all(p),done=total.filter(x=>x.state===2).length,pct=total.length?Math.round(done/total.length*100):0
 const patch=next=>commit({...db,projects:db.projects.map(a=>a.id===p.id?next:a)})
 const update=fn=>{const next=structuredClone(p);fn(next,next.eps[ei],next.eps[ei].scenes[ci]);patch(next)}
 const setM=(key,v)=>M({...modal,[key]:v})
 const ask=(title,run)=>M({type:"confirm",title,run})
 const safe=run=>{if(dirty.current)ask("放弃尚未应用的剧本改动？",()=>{dirty.current=false;close();run()});else run()}
 function go(n,e=ei,j=ci,imp=false){safe(()=>{G(n);EI(e);CI(j);I(imp);A(false);F(-1);Q("");W(false);K("全部");close();document.querySelector("main")?.scrollTo(0,0)})}
 function pick(i){go(0,0,0);PI(i);T({});O("")}
 function apply(next,mode){
 if(!mode){commit({...db,projects:[next,...db.projects]});PI(0)}
 else patch(next)
 go(0,0,0);T({});toast("分镜和提示词已更新")
 }
 const copy=async (t,model=p.model)=>{try{await navigator.clipboard.writeText(t);toast("已复制 "+models[model]+" 提示词")}catch{M({type:"copy",t})}}
 const edit=(s,init=false)=>M({type:"shot",s,init})
 const newShot=()=>edit(makeShot("",c),true)
 const saveShot=(s,isNew)=>{if(!s.raw.trim())s={...s,raw:s.action};update((o,e,b)=>{if(isNew)b.shots.push(s);else b.shots=b.shots.map(x=>x.id===s.id?s:x);collect(o)});F(-1);Q("");toast("镜头已保存")}
 const delShot=s=>ask("删除镜头「"+s.name+"」？",()=>update((o,e,b)=>b.shots=b.shots.filter(x=>x.id!==s.id)))
 const filtered=shots.filter(s=>(filter<0||s.state===filter)&&(!query||[s.name,s.raw,...Object.keys(fields).map(k=>s[k])].join(" ").toLowerCase().includes(query.toLowerCase())))
 const newAsset=()=>M({type:"asset",a:{id:id(),kind:kind==="全部"?"角色":kind,info:"",name:"",img:"",media:0,version:0}})
 const rename=(level,idx,j,add=false)=>M({type:"name",level,idx,j,add,name:add?"":level==="项目"?p.name:level==="集"?p.eps[idx].name:p.eps[idx].scenes[j].name})
 function changeName(m){
 const name=m.name.trim(),i=m.idx,j=m.j
 if(m.level==="项目"){if(m.add)apply(create(name),0);else patch({...p,name});return}
 const next=structuredClone(p)
 if(m.level==="集"){
 if(m.add){next.eps.push(blankEp(name));go(0,next.eps.length-1,0)}
 else next.eps[i].name=name
 }else{
 if(m.add){next.eps[i].scenes.push(blankScene(name));go(0,i,next.eps[i].scenes.length-1);T({...closed,[next.eps[i].id]:false})}
 else{const sc=next.eps[i].scenes[j],old=sc.name;sc.name=name
 sc.shots.forEach(s=>{if(s.place===old)s.place=name;s.review=true;s.state=0})
 const a=next.assets.find(a=>a.kind==="环境"&&a.name===old)
 if(a&&!next.eps.some(e=>e.scenes.some(b=>b.name===old))&&!next.assets.some(b=>b.kind==="环境"&&b.name===name)){a.name=name;a.version++}collect(next)}
 }
 patch(next)
 }
 function exp(mode,model){
 const lines=[]
 p.eps.forEach((e,i)=>e.scenes.forEach((b,j)=>{if(mode===0&&b!==c||mode===1&&e!==ep)return
 b.shots.forEach((s,k)=>lines.push("第"+num(i+1)+"集 "+e.name+" / 第"+num(j+1)+"场 "+b.name+" / S"+num(k+1)+" "+s.name+"\n"+prompt(p,s,model))) }))
 if(!lines.length)return toast("该范围内暂无镜头")
 download(p.name+"-"+models[model]+".txt",lines.join("\n\n"));close()
 }
 function assetSave(a){
 const next=structuredClone(p),prev=next.assets.find(v=>v.id===a.id)
 a={...a,name:a.name.trim(),version:a.version+1}
 if(next.assets.some(v=>v.id!==a.id&&v.name===a.name&&v.kind===a.kind))return toast("同类资料已有该名称")
 if(prev)Object.assign(prev,a);else next.assets.push(a)
 let count=0
 for(const s of all(next)){
 if(records(next,s).some(r=>r.id===a.id)){s.review=true;s.state=0;count++}
 }
 patch(next);K("全部");toast("已更新 "+count+" 个关联镜头的提示词")
 }
 const opt=modal?.type,m=modal,x=m?.s,a=m?.a
 const nav=[0,1,2,3,5,6,4]
 const shotIndex=s=>shots.findIndex(x=>x.id===s.id)
 return <div className={"shell "+(hide?"collapse ":"")+(mobile?"mobile":"")}>
 {mobile&&<div className="shade" onClick={()=>A(false)}/>}
 <aside>
 <div className="brand"><Aperture/>AI 影像导演<span>Skill 3.1</span></div>
 <button className="project" onClick={()=>safe(()=>M({type:"projects"}))}>{(total.find(s=>s.img)?.img)?<img src={total.find(s=>s.img).img}/>:<Film/>}<span className="grow ell">{p.name}</span><ChevronsUpDown size={16}/></button>
 <nav>{nav.map((t)=>{const Icon=icons[t];return <button className={page===t?"on":""} key={t} onClick={()=>{if(t===5&&rev.current==="empty"&&!dirty.current)commit(db,false);if(t!==page||importing){FocusShot(null);go(t)}else A(false)}}><Icon/>{pages[t]}{t===4&&p.todos.some(t=>!t.done)&&<small>{p.todos.filter(t=>!t.done).length}</small>}</button>})}</nav>
 <div className="treehead">项目结构<Btn icon={Plus} label="添加集或场次" click={()=>safe(()=>M({type:"add"}))}/></div>
 <div className="tree">{p.eps.map((e,i)=>{
 const isClosed=closed[e.id]??i!==ei
 return <div key={e.id}><div className="episode"><button onClick={()=>T({...closed,[e.id]:!isClosed})}>{isClosed?<ChevronRight/>:<ChevronDown/>}<Film/><span className="ell">第{num(i+1)}集　{e.name}</span></button><Btn icon={Ellipsis} label="编辑集" click={()=>safe(()=>rename("集",i))}/></div>
 {!isClosed&&<div className="branch">{e.scenes.map((b,j)=><button key={b.id} className={ei===i&&ci===j?"scene active":"scene"} onClick={()=>go(0,i,j)}><span className="sn">{num(j+1)}</span><span className="ell grow">{b.name}</span><span className="length">{b.shots.length}</span></button>)}</div>}</div>})}</div>
 <button className="sidefoot" onClick={()=>safe(()=>M({type:"settings",p:structuredClone(p)}))}><Settings/>工作台设置</button>
 </aside>
 <div className="work">
 <header><Btn icon={PanelLeft} label="切换侧栏" click={()=>matchMedia("(max-width: 810px)").matches?A(true):J(!hide)}/><span className="divider"/><div className="bread"><button onClick={()=>safe(()=>M({type:"projects"}))}><FolderOpen/><span className="ell">{p.name}</span></button><ChevronRight/>{page===0?<><button onClick={()=>rename("集",ei)}>第{num(ei+1)}集 · {ep.name}</button><ChevronRight/><span>场次 {num(ci+1)}</span></>:<span>{pages[page]}</span>}</div>
 <span className="grow"/><button className={"sync "+(sync.includes("失败")||sync.includes("冲突")?"warn":"")} onClick={()=>conflict.current?M({type:"conflict"}):queue.current?flush():toast(sync==="已同步"?"工作台已保存到本机":"正在同步")}>{sync==="已同步"?<CloudCheck/>:sync==="同步中"?<RefreshCw/>:<CloudAlert/>}<span>{sync==="已同步"?"本机已保存":sync}</span></button>
 {hist.length>0&&<Btn icon={Undo2} label="撤销上一步" click={()=>safe(()=>{const h=hist.at(-1);H(hist.slice(0,-1));commit(h.db,false);PI(h.pi);go(0,h.ei,h.ci);toast("已撤销")})}/>}
 <span className="divider"/><button className="export" onClick={()=>M({type:"export",scope:page?2:0,model:p.model})}><Download/>导出</button></header>
 <main><div className="content">
 {page===0&&<>
 <div className="heading mainhead"><div className="headline"><div className="flex"><h1>{c.name}</h1><Btn icon={PenLine} label="修改场次" click={()=>rename("场次",ei,ci)}/></div>
 <div className="meta"><Clapperboard/>{shots.length} 个镜头<b/><Clock3/>{clock(shots.reduce((v,s)=>v+Number(s.sec),0))}<b/><button onClick={()=>M({type:"settings",p:structuredClone(p)})}><Sparkles/>{models[p.model]}<ChevronDown/></button>{p.demo&&<span className="demo">演示项目</span>}</div></div>
 <div className="flex actions"><button className="ai" onClick={()=>{if(rev.current==="empty")commit(db,false);M({type:"ai"})}}><Sparkles/>AI 分析</button><button onClick={()=>go(1,ei,ci,true)}><FileUp/>导入剧本</button><button className="primary" onClick={newShot}><Plus/>新建镜头</button></div></div>
 <div className="toolbar">
 <div className="tabs">{[-1,0,1,2].map(n=><button key={n} className={filter===n?"chosen":""} onClick={()=>F(n)}>{n<0?"全部":states[n]}<em>{n<0?shots.length:shots.filter(s=>s.state===n).length}</em></button>)}</div>
 <div className="tools"><Btn className={search?"lit":""} icon={Search} label="搜索镜头" click={()=>{W(!search);Q("")}}/><span className="divider"/><div className="switch"><Btn icon={Grid2X2} className={!rows?"focus":""} label="网格视图" click={()=>R(false)}/><Btn icon={List} className={rows?"focus":""} label="列表视图" click={()=>R(true)}/></div></div></div>
 {search&&<div className="search"><Search/><input autoFocus value={query} onChange={e=>Q(e.target.value)} placeholder="搜索镜头名、剧本、角色或运镜"/><Btn icon={X} label="关闭搜索" click={()=>{Q("");W(false)}}/></div>}
 {!filtered.length?<Empty text={shots.length?"没有符合条件的镜头":"此场次暂无镜头"}>{shots.length?<button onClick={()=>{F(-1);Q("")}}>清除筛选</button>:<button onClick={newShot}><Plus/>新建镜头</button>}</Empty>:
 <div className={rows?"rows":"grid"}>{filtered.map(s=><article className="card" key={s.id} tabIndex={0} role="button" aria-label={"编辑镜头 "+s.name} onClick={()=>edit(s)} onKeyDown={e=>{if(e.target===e.currentTarget&&e.key==="Enter")edit(s)}}>
 <div className="still">{s.img?<img src={s.img} alt={s.name}/>:<div className="noimg"><ImagePlus/>添加参考图</div>}<span className="code">S{num(shotIndex(s)+1)}</span><span className="duration">{clock(s.sec)}</span></div>
 <div className="cardtext"><div className="line"><h3 className="ell">{s.name}</h3><button className="plain" title="更新制作状态" onClick={e=>{e.stopPropagation();M({type:"state",s})}}>{(s.review||handoff(p,s).warnings.length>0)?<span className="review">待复核</span>:<Status n={s.state}/>}</button></div>
 <div className="details"><span className="ell">{s.size||"景别待定"}</span><b/><span className="ell">{s.move||"运镜待定"}</span>
 <div className="grow"/><Btn icon={Copy} label="复制提示词" click={e=>{e.stopPropagation();copy(prompt(p,s))}}/><Btn icon={Ellipsis} label="更多镜头操作" click={e=>{e.stopPropagation();M({type:"more",s})}}/></div>
 </div></article>)}</div>}
 </>}
 {page===1&&<ScriptPage key={p.id+String(importing)} p={p} toast={toast} initial={importing} apply={apply} dirty={dirty}/>}
 {page===2&&<>
 <div className="heading"><h1>一致性资料库</h1><button className="primary" onClick={newAsset}><Plus/>新建资料</button></div>
 <div className="panel line"><div className="grow"><h3>整剧摄影设定　{p.ratio}</h3><p>{p.style||"添加全剧通用的画面风格、光线和色彩要求"}</p></div><Btn icon={Pencil} label="修改整剧设定" click={()=>M({type:"settings",p:structuredClone(p)})}/></div>
 <div className="toolbar"><div className="tabs">{["全部","角色","环境","道具"].map(v=><button className={kind===v?"chosen":""} key={v} onClick={()=>K(v)}>{v}</button>)}</div></div>
 <div className="grid">{p.assets.filter(a=>a.kind===kind||kind==="全部").map(a=><article tabIndex={0} className="card" key={a.id} onClick={()=>M({type:"asset",a})} onKeyDown={e=>{if(e.key==="Enter")M({type:"asset",a})}}>
 <div className="still">{a.img?<img src={a.img}/>:<div className="noimg"><ImagePlus/>添加设定图</div>}<span className="code">{a.kind}　v{a.version}</span></div><div className="cardtext"><div className="line"><h3>{a.name}</h3><span className="muted">{media[a.media]}</span></div><p>{a.info||"待补充统一设定"}</p><p>关联 {total.filter(s=>records(p,s).some(v=>v.id===a.id)).length} 个镜头</p></div></article>)}</div>
 {!p.assets.filter(a=>a.kind===kind||kind==="全部").length&&<Empty text="暂无此类资料"/>}</>}
 {page===3&&<Reverse analyze={videos=>M({type:"ai",videos})} templates={db.templates} toast={toast} add={t=>{commit({...current.current,templates:[...t,...current.current.templates]});toast("已保存到跨项目模板库")}} remove={t=>ask("移除此模板？",()=>commit({...db,templates:db.templates.filter(b=>b.id!==t.id)}))} apply={t=>{go(0);edit({...makeShot("",c),name:t.name,style:t.style,size:t.size,move:t.move,note:t.note,sec:t.sec,manual:["style","size","move","sec","name"]},true)}}/>}
 {page===6&&<Screening key={p.id} p={p} patch={patch} focus={focus}/>}
 {page===5&&<Render key={p.id} p={p} c={c} focus={focus} toast={toast}/>}
 {page===4&&<><div className="heading"><h1>制作进度</h1><span className="muted">{p.name}{p.demo?" · 演示项目":""}</span></div>
 <div className="columns"><section className="panel stack"><div className="line"><h2>项目完成度</h2><strong>{pct}%</strong></div><progress value={pct} max={100}/><p>共 {total.length} 个镜头　已完成 {done}　制作中 {total.filter(s=>s.state===1).length}　待处理 {total.filter(s=>!s.state).length}</p>
 <h3>镜头素材</h3>{media.map((v,i)=><div key={v} className="line"><span>{v}</span><span>{total.filter(s=>s.media===i).length} 个</span></div>)}<p>在镜头详情中修改素材状态。</p></section>
 <section className="panel stack"><h2>待处理项</h2><form className="flex" onSubmit={e=>{e.preventDefault();if(!todo.trim())return;update(o=>o.todos.push({id:id(),name:todo.trim(),done:false}));O("")}}><input placeholder="添加待处理项" value={todo} onChange={e=>O(e.target.value)}/><button className="primary"><Plus/>添加</button></form>
 {p.todos.map((t,i)=><div className="flex task" key={t.id}><input type="checkbox" checked={t.done} onChange={()=>update(o=>o.todos[i].done=!t.done)}/><span className="grow" style={{textDecoration:t.done?"line-through":""}}>{t.name}</span><Btn icon={X} label="删除待办" click={()=>update(o=>o.todos.splice(i,1))}/></div>)}</section></div>
 <section className="panel stack"><h2>场次进度</h2>{p.eps.map((e,i)=>e.scenes.map((b,j)=><button className="line flat" key={b.id} onClick={()=>go(0,i,j)}><span className="ell">第{num(i+1)}集 · {b.name}</span><span className="grow"/>{b.shots.filter(s=>s.review).length>0&&<span className="warn">{b.shots.filter(s=>s.review).length} 需复核</span>}{b.shots.filter(s=>s.state===2).length} / {b.shots.length}<ChevronRight/></button>))}</section></>}
 </div></main></div>


 {opt==="ai"&&<Analysis Modal={Modal} p={p} c={c} videos={m.videos} toast={toast} close={close} commit={patch} add={t=>commit({...current.current,templates:[...t,...current.current.templates]})}/>}
 {opt==="shot"&&<ShotEditor init={x} p={p} c={c} templates={db.templates} toast={toast} close={close} copy={copy} isNew={m.init} save={s=>saveShot(s,m.init)} del={()=>delShot(x)}/>}
 {opt==="confirm"&&<Modal name="确认操作" close={close}><div className="body">{m.title}</div><footer><button onClick={close}>取消</button><button className="primary" onClick={()=>{close();m.run()}}>确认</button></footer></Modal>}
 {opt==="projects"&&<Modal name="切换项目" close={close}><div className="body stack">{db.projects.map((a,i)=><button className="flat" key={a.id} onClick={()=>pick(i)}><Film/><span className="grow ell">{a.name}</span>{a.demo&&<small>演示</small>}{i===pi&&<Check/>}</button>)}</div><footer><button onClick={()=>rename("项目")}><Pencil/>修改项目</button><button className="primary" onClick={()=>rename("项目",0,0,true)}><Plus/>新建项目</button></footer></Modal>}
 {opt==="add"&&<Modal name="项目结构" close={close}><div className="body stack"><button onClick={()=>rename("集",0,0,true)}><Film/>新增一集</button><button onClick={()=>rename("场次",ei,0,true)}><Clapperboard/>在第{num(ei+1)}集新增场次</button></div></Modal>}
 {opt==="name"&&<Modal name={(m.add?"新建":"编辑")+m.level} close={close}><form onSubmit={e=>{e.preventDefault();if(m.name.trim())changeName(m)}}><div className="body stack"><Field label={m.level+"名称"} value={m.name} autoFocus change={v=>setM("name",v)}/>{m.level==="集"&&!m.add&&<button type="button" onClick={()=>rename("场次",m.idx,0,true)}><Plus/>添加场次</button>}</div>
 <footer>{!m.add&&(m.level==="项目"?db.projects.length>1:m.level==="集"?p.eps.length>1:p.eps[m.idx].scenes.length>1)&&<Btn icon={Trash2} className="danger" label={"删除"+m.level} click={()=>ask("删除此"+m.level+"及其下所有内容？",()=>{if(m.level==="项目"){commit({...db,projects:db.projects.filter(v=>v.id!==p.id)});pick(0)}else{update(o=>m.level==="集"?o.eps.splice(m.idx,1):o.eps[m.idx].scenes.splice(m.j,1));go(0,0,0)}})}/>}<span className="grow"/><button className="primary" disabled={!m.name.trim()}>保存</button></footer></form></Modal>}
 {opt==="state"&&<Modal name="制作状态" close={close}><div className="body stack">{states.map((v,i)=><button className="flat" key={v} onClick={()=>saveShot({...x,state:i,review:false},false)}><Status n={i}/><span className="grow"/>{i===x.state&&<Check/>}</button>)}</div></Modal>}
 {opt==="more"&&<Modal name={x.name} close={close}><div className="body stack">
 <button className="flat" onClick={()=>{if(rev.current==="empty")commit(db,false);FocusShot(x.id);go(5)}}><MonitorPlay/>生成此镜视频</button><button className="flat" onClick={()=>edit(x)}><PenLine/>编辑镜头及提示词</button>
 <button className="flat" onClick={()=>saveShot({...x,id:id(),takes:[],chain:x.chain?{...x.chain,approved:false}:undefined,state:0,name:x.name+" · 副本"},true)}><Copy/>复制镜头</button>
 <button className="flat" onClick={()=>{const {name,img,move,style,size,sec,note}=x;commit({...db,templates:[{id:id(),name:p.name+" · "+name,img,move,style,size,sec,note},...db.templates]});toast("已保存至视频逆向的模板库")}}><BookMarked/>存为跨项目模板</button>
 {[-1,1].map(v=><button key={v} className="flat" disabled={!shots[shotIndex(x)+v]} onClick={()=>update((o,e,b)=>{const i=shotIndex(x);b.shots.splice(i+v,0,...b.shots.splice(i,1))})}><ArrowUpDown/>{v===-1?"前移一镜":"后移一镜"}</button>)}
 <button className="flat danger" onClick={()=>delShot(x)}><Trash2/>删除镜头</button></div></Modal>}
 {opt==="settings"&&<Modal name="工作台设置" close={close}><div className="body stack"><h3>{p.name} · 整剧设定</h3>
 <Field label="默认提示词格式"><Select items={models} numeric val={m.p.model} set={model=>setM("p",{...m.p,model})}/></Field>
 <Field label="画幅"><Select items={["按镜头设定","16:9","9:16","2.39:1","4:3","1:1","1.85:1"]} val={m.p.ratio||"按镜头设定"} set={ratio=>setM("p",{...m.p,ratio:ratio==="按镜头设定"?"":ratio})}/></Field>
 <Field label="全剧摄影与一致性要求" area rows="3" value={m.p.style} change={style=>setM("p",{...m.p,style})}/>
 <Field label={models[m.p.model]+" 专用提示词后缀"} area rows="2" value={m.p.defaults[m.p.model]} change={v=>setM("p",{...m.p,defaults:models.map((_,i)=>i===m.p.model?v:m.p.defaults[i]||"")})}/>
 <p>Skill 3.1 · 规则初拆后可在分镜工作台使用 AI 分析。生成服务按需连接。修改整剧设定将标记相关镜头待复核。</p></div><footer><button onClick={close}>取消</button><button className="primary" onClick={()=>{const a=m.p;if(p.style!==a.style||p.ratio!==a.ratio||p.defaults.join()!==a.defaults.join())all(a).forEach(s=>{s.state=0;s.review=true});patch(a);A(false)}}>保存设置</button></footer></Modal>}
 {opt==="asset"&&<Modal name={a.version?"编辑"+a.kind+"资料":"新建一致性资料"} close={close}><div className="body stack"><Photo toast={toast} src={a.img} set={img=>setM("a",{...a,img,media:img?1:0})}/>
 <div className="row"><Field label="类型">{a.version?<span className="fixed">{a.kind}</span>:<Select items={["角色","环境","道具"]} val={a.kind} set={v=>setM("a",{...a,kind:v})}/>}</Field>
 <Field label="资料名 · 按名称关联" value={a.name} readOnly={!!a.version} change={v=>setM("a",{...a,name:v})}/></div>
 <Field label="统一设定 · 自动加入关联提示词" area rows={4} value={a.info} change={info=>setM("a",{...a,info})} placeholder="例如：发型、五官、服装材质或场景空间关系"/>
 <Field label="素材状态"><Select items={media} val={a.media} numeric set={v=>setM("a",{...a,media:v})}/></Field>
 <p>角色按镜头角色名、环境按场次或地点、道具按原文匹配。更新后请复核关联镜头的手动设定。</p></div>
 <footer>{a.version>0&&<Btn className="danger" icon={Trash2} label="删除资料" click={()=>ask("删除此资料并移除提示词中的统一设定？",()=>update(o=>{all(o).filter(s=>records(o,s).some(r=>r.id===a.id)).forEach(s=>{s.review=true;s.state=0});o.assets=o.assets.filter(r=>r.id!==a.id)}))}/>}<div className="grow"/><button onClick={close}>取消</button><button className="primary" disabled={!a.name.trim()} onClick={()=>assetSave(a)}>保存并同步</button></footer></Modal>}
 {opt==="export"&&<Modal name="导出项目" close={close}><div className="body stack"><Field label="提示词范围"><Select numeric items={["当前场次","当前集","整个项目"]} val={m.scope} set={v=>setM("scope",v)}/></Field>
 <Field label="提示词格式"><Select numeric items={models} val={m.model} set={v=>setM("model",v)}/></Field>
 <button className="primary" onClick={()=>exp(m.scope,m.model)}><Download/>导出镜头提示词 TXT</button>
 <button onClick={()=>download(p.name+"-剧本.txt",script(p))}>整剧剧本 TXT</button><button onClick={()=>download(p.name+".json",JSON.stringify(p,null,2))}>项目数据 JSON（含素材引用）</button></div></Modal>}
 {opt==="copy"&&<Modal name="选中并复制提示词" close={close}><div className="body"><textarea rows={9} readOnly ref={el=>el?.select()} value={m.t}/></div></Modal>}
 {opt==="conflict"&&<Modal name="其他页面已更新工作台" close={close}><div className="body stack"><p>当前更改尚未同步。可先导出此设备的工作台记录，再刷新页面查看本机版本。</p><button onClick={()=>download("工作台备份.json",JSON.stringify(db,null,2))}>导出记录</button><button onClick={()=>{queue.current=null;location.reload()}}>刷新并载入本机版本</button></div></Modal>}
 {msg&&<div className="toast" role="status">{msg}</div>}
 </div>
}

