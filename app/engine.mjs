import {handoff} from "./continuity.mjs"
export const id=()=>crypto.randomUUID(), num=n=>String(n).padStart(2,"0")
export function clock(n){const cs=Math.round(n*100);return num(Math.floor(cs/6000))+":"+num(Math.floor(cs/100)%60)+(cs%100?"."+num(cs%100).replace(/0$/,""):"")}
export const states=["待处理","制作中","已完成"], media=["待准备","已收集","已确认"], models=["Seedance","即梦","本地 LTX","本地 MiniMax H3"]
export const fields={who:"角色",place:"环境",dress:"穿搭",face:"表情",action:"动作与对白",style:"摄影风格",move:"运镜",size:"景别"}
export const all=p=>p.eps.flatMap(e=>e.scenes.flatMap(c=>c.shots))
export const persons=t=>(t||"").split(/[,，、/、和与及\s]+/).filter(Boolean)
export const blankScene=(name="未命名场次")=>({id:id(),name,shots:[]})
export const blankEp=(name="新篇章")=>({id:id(),name,scenes:[blankScene()]})
export const create=name=>({id:id(),name,eps:[blankEp()],assets:[],todos:[],style:"",ratio:"",model:0,defaults:["","","",""]})
const people="林陈沈王张李周江顾何刘孙杨赵许夏白秦苏吴方叶温宋程楚陆韩萧徐黎杜郑黄安谢马朱梁林阿小老唐冯齐于姜袁段路乔柳孟金高魏卢冉贺"
const verbs="穿着|穿|身着|轻轻|正|突然|从|在|走|跑|沿|站|慢慢|望|看|回|伸|抬|低|坐|猛|闭|睁|转|推|说|沉默|停|缓|拿|握|戴|骑|点|对|笑|哭|皱|将|独自|打开|披|蹲|紧|听|微|神情|面|背|靠|躺|驶|驾|迎|拉|踢|凝|来到|跳|把|，|：|:|（"
const nameRE=new RegExp("(?:^|[\\s，。！、：:：；【】）】])(["+people+"][一-龥]{1,2}?)(?="+verbs+")","g")
const pick=(t,re)=>[...new Set(t.match(re)||[])].join("、")
const tag=(t,k)=>t.match(new RegExp("(?:^|[，,；。｜|\\s【])(?:"+k+")(?:】|\\s*[:：=])\\s*([^|｜；;。\\n【]+)"))?.[1]?.trim()
export function analyze(raw,scene,assets=[],prev=""){
 const t=raw.replace(/^\s*[△▲▽•]\s*/,"").trim()
 let action=tag(t,"动作|画面|描述")||t
 const named=assets.filter(a=>a.kind==="角色"&&t.includes(a.name)).map(a=>a.name)
 const declared=tag(t,"人物|角色|主角")
 const dialogue=t.match(/^([一-龥A-Za-z]{1,6})(?:[（(].+?[）)])?[：:]/)?.[1]
 const found=[...t.matchAll(nameRE)].map(m=>m[1]).filter(k=>!/(海边|天空|海岸|镜头|早晨|夜晚|旁白|特写|远景|画面|发丝|阳光|背景|声音|小雨飘|雨滴|光线|潮水|风吹|白色|房间|镜头|街道|手中|老人家|大海|摄影|固定|穿着|女人的|身影|路灯)/.test(k))
 if(dialogue&&!/^(景别|特写|表情|时间|场景|穿搭|台词|摄影|动作|运镜|环境|旁白|画面|字幕|音效|风格|地点|时长|对白)$/.test(dialogue))found.push(dialogue)
 const who=declared||[...new Set([...named,...found.filter(f=>!named.some(n=>n!==f&&f.includes(n))),...(named.length||found.length?[]:t.match(/女子|男人|女人|男子|女孩|男孩|少年|少女|老人|青年|司机|母亲|父亲|医生|警察|女主角?|男主角?/g)||[])])].join("、")||(/(?:^|[，。])(?:她|他)/.test(t)?prev:"")
 const place=tag(t,"环境|地点|场景")||pick(t,/(?:雨巷|雨夜|清晨|深夜|傍晚|凌晨|黄昏|黎明|夜晚|日落|午后|下雨|大雨|细雨|浓雾|雪夜|薄雾|海边|海滩|沙滩|海岸|海面|巷口|小巷|街道|街头|车站|地铁站|天台|办公室|卧室|房间|客厅|厨房|卧房|窗边|咖啡馆|咖啡店|餐厅|医院|大桥|码头|走廊|公路|车内|楼顶|森林|公园|山顶|校园|教室|地下室|机房|酒吧|酒店|城市)/g)||scene
 const dress=tag(t,"穿搭|服装|造型")||t.match(/(?:穿着?|身着|披着?|一袭|戴着?|身穿)([^，。；,、]{1,18}?(?:衣|裙|衫|袍|帽|靴|鞋|裤|服|装|套|甲|围巾|夹克|西装|毛衣|风衣|大衣|面具|眼镜))/)?.[1]||pick(t,/(?:黑色|白色|蓝色|灰色|米色|红色|藏青色|白|黑|红)?(?:风衣|大衣|连衣裙|衬衫|西装|长裙|毛衣|针织衫|外套|帽衫|牛仔裤|皮衣|T恤)/g)
 const face=tag(t,"表情|情绪")||pick(t,/眼神[^，。；]{1,5}|微笑|苦笑|皱眉|蹙眉|紧张|含泪|落泪|惊讶|平静|忧郁|茫然|疲惫|恐惧|愤怒|焦急|悲伤|欣喜|疑惑|坚定|冷漠|不安|忧伤|眼眶泛红|面无表情|泪流满面|若有所思|大笑|惊恐|惊喜|焦虑|惊慌|沉默|流泪/g)
 const style=tag(t,"摄影风格|摄影|风格")||pick(t,/\d+mm|胶片(?:质感)?|黑白|电影感|逆光|侧光|自然光|柔光|纪实|写实|浅景深|冷色调|暖色调|低饱和|高对比|赛博朋克|霓虹|复古|长焦|广角|低机位|俯拍|仰拍|航拍|慢动作/g)
 const move=tag(t,"运镜|镜头运动")||pick(t,/(?:缓慢|缓缓|快速|平稳|横向|向前|向左|向右|慢速|轻微|匀速|逐渐|慢)?(?:推拉|推进|推近|前推|推镜|推入|拉远|后拉|拉开|环绕|跟随|跟拍|跟镜|横移|摇移|摇镜|平移|上摇|下摇|左摇|右摇|升降|手持跟拍|手持|固定机位|固定镜头|固定|静止|甩镜|俯冲|拉镜|移动拍摄|推轨)/g)
 const size=tag(t,"景别")||pick(t,/大特写|大远景|中近景|远景|全景|中景|近景|特写|微距|空镜/g)
 if(action===t){
 const technical=[move,size,style].flatMap(v=>v.split("、")).filter(Boolean)
 action=t.split(/(?<=[，,；。！？])/).filter(x=>{
 let v=x.replace(/[，。；！？,、]/g,"").trim()
 if(!v)return false
 for(const item of technical)v=v.replaceAll(item,"")
 return v.replace(/^(?:镜头|摄影|运镜|画面|景别|时长|[：:])+|[0-9.]+(?:秒|s)$/gi,"").trim().length
 }).join("").replace(/[，,；]$/,"")||t
 }
 const sec=Number(t.match(/([\d.]+)\s*(?:秒|s\b)/i)?.[1])||5
 return {who,place,dress,face,action,style,move,size,sec}
}
function title(t){return (tag(t,"标题|镜名")||tag(t,"画面|动作")||t.replace(/^[【\[(（]?[^\]】)）]{0,8}[\]】）)]\s*/,"").split(/[，。；！:：,|｜]/).find(x=>x.length>=3)||t).slice(0,18)}
export function makeShot(raw,c,assets=[],prev=""){
 return {id:id(),raw,name:title(raw),...analyze(raw,c.name,assets,prev),state:0,media:0,img:"",note:"",manual:[]}
}
export function revise(old,raw,c,assets,prev){
 const base=analyze(raw,c.name,assets,prev)
 if(raw===old.raw&&c.name===c.beforeName&&(old.director||base.who===old.who))return old
 const next={...old,...base,raw}
 for(const key of old.manual||[]) next[key]=old[key]
 if((old.name===title(old.raw)||!old.name)&&raw!==old.raw)next.name=title(raw)
 if(raw!==old.raw||Object.keys(base).some(k=>next[k]!==old[k])||c.name!==c.beforeName){delete next.director;if(next.chain)next.chain={...next.chain,approved:false};next.review=true;next.state=0}
 return next
}
export function records(p,s){const names=persons(s.who);return p.assets.filter(a=>a.kind==="角色"?names.includes(a.name):a.kind==="环境"?(s.place===a.name||p.eps.some(e=>e.scenes.some(c=>c.name===a.name&&c.shots.some(x=>x.id===s.id)))||s.place.includes(a.name)):s.raw.includes(a.name)||s.action.includes(a.name))}
export function collect(p){
 const add=(kind,name)=>{if(name&&!p.assets.some(a=>a.kind===kind&&a.name===name))p.assets.push({id:id(),kind,name,info:"",img:"",media:0,version:1})}
 for(const e of p.eps)for(const c of e.scenes){
 if(c.shots.length)add("环境",c.name)
 for(const s of c.shots){persons(s.who).forEach(n=>add("角色",n));if(s.place&&s.place!==c.name)add("环境",s.place)}
 }
 return p
}
export function script(p){return p.eps.map((e,i)=>"第"+num(i+1)+"集 "+e.name+"\n"+e.scenes.map((c,j)=>"第"+num(j+1)+"场 "+c.name+"\n"+c.shots.map((s,k)=>"镜头"+num(k+1)+" "+s.raw).join("\n")).join("\n\n")).join("\n\n")}
export function parse(input,p){
 const eps=[];let ep,c
 function startEp(name){ep={name:name||"新篇章",scenes:[]};eps.push(ep);c=null}
 function startScene(name){explicit=false;if(!ep)startEp("第一集");c={name:name||"未命名场次",lines:[]};ep.scenes.push(c)}
 const lines=input.replace(/\r/g,"").replace(/([。！？])(?=第[一二三四五六七八九十百零〇\d]+[集场])/g,"$1\n").split("\n").map(t=>t.replace(/^[#*\s]+/,"").trim()).filter(Boolean)
 const numbered=/^(?:第?\s*镜头\s*|第\s*(?=\d+镜)|SHOT\s*|分镜\s*|S(?=\d))[\d一二三四五六七八九十百零〇]+镜?[：:、.）)\s\-]*/i
 let explicit=false
 for(let t of lines){
 let m=t.match(/^(?:第\s*[一二三四五六七八九十百零〇\d]+\s*集|EP(?:ISODE)?\s*\.?\s*\d+)[：:\s·\-—]*(.*)$/i)
 if(m){startEp(m[1]||"第"+(eps.length+1)+"集");continue}
 m=t.match(/^(?:第[一二三四五六七八九十百零〇\d]+场|场景?\s*[一二三四五六七八九十百零〇\d]+|场景[：:]|SC(?:ENE)?\s*\.?\s*\d+|\d+[-—.]\d+(?=\s)|(?:INT|EXT)\.)[：:\s·\-—]*(.*)$/i)
 if(m||/^(?:内景|外景|内\/外景|内|外)[.。 ·\-：:]/.test(t)||/^【[^】]{1,30}】$/.test(t)){startScene((m?m[1]:t).replace(/^【|】$/g,""));continue}
 if(!c)startScene("场景 01")
 if(numbered.test(t)){explicit=true;const v=t.replace(numbered,"");if(v)c.lines.push(v)}
 else if(explicit&&c.lines.length)c.lines[c.lines.length-1]+="\n"+t
 else {const chunk=t.length>80&&!/【|[：:]/.test(t)?t.split(/(?<=[。！？])/):[t];c.lines.push(...chunk.filter(Boolean))}
 }
 const out={...p,eps:[],assets:structuredClone(p.assets)}
 const used=new Set(),stats={add:0,changed:0,lost:0}
 function match(arr,item,i,list){
 const same=arr.find(a=>!used.has(a.id)&&a.name===item.name)
 const prev=same||arr.find((a,k)=>k===i&&!used.has(a.id)&&!list.some(b=>b.name===a.name))
 if(prev)used.add(prev.id);return prev}
 for(const [i,entry] of eps.entries()){
 const oe=match(p.eps,entry,i,eps),e={id:oe?.id||id(),name:entry.name,scenes:[]};out.eps.push(e)
 if(!entry.scenes.length)entry.scenes.push({name:"未命名场次",lines:[]})
 for(const [j,part] of entry.scenes.entries()){
 const oc=match(oe?.scenes||[],part,j,entry.scenes),scene={id:oc?.id||id(),name:part.name,shots:[]};e.scenes.push(scene)
 const old=oc?.shots||[],matched=part.lines.map(t=>{const x=old.find(s=>!used.has(s.id)&&s.raw===t);if(x)used.add(x.id);return x})
 const residual=old.filter(s=>!used.has(s.id))
 part.lines.forEach((raw,k)=>{
 let before=matched[k]||residual.shift()
 const prev=scene.shots.at(-1)?.who||""
 if(before){
 used.add(before.id)
 const next=revise(before,raw,{...scene,beforeName:oc.name},p.assets,prev)
 if(next!==before&&next.review)stats.changed++
 scene.shots.push(next)
 }else{scene.shots.push(makeShot(raw,scene,p.assets,prev));stats.add++}
 })
 }}
 stats.lost=all(p).filter(s=>!used.has(s.id)).length
 return {p:collect(out),stats}
}
const join=(a,d="，")=>a.filter(Boolean).join(d)
export function prompt(p,s,model=p.model){
 const locks=records(p,s).filter(a=>a.info).map(a=>a.name+"（"+a.info+"）")
 const extra=join([handoff(p,s).text,p.style,p.ratio,s.director?.note,s.note,p.defaults[model]],"。")
 const location=p.eps.flatMap(e=>e.scenes).find(c=>c.shots.some(x=>x.id===s.id))?.name||""
 const place=location&&!location.startsWith("场景 ")&&location!=="未命名场次"&&!location.includes(s.place)&&!s.place.includes(location)?location+"，"+s.place:s.place||location
 const view=join([s.size,s.move,s.style].filter(x=>x&&!s.action.includes(x)))
 const subject=join([s.who,s.dress,s.face].filter(x=>x&&!s.action.includes(x)))
 const ref=locks.length?"保持一致："+locks.join("；"):""
 const act=(s.action||s.raw).replace(/[。.]$/,"")
 if(model===1)return join([join([place,subject,act,view]),ref,extra,s.sec+" 秒"],"。")
 if(model===3)return join([join([place,subject]),act,view,ref,extra],"。")
 if(model===2)return join([join([place,subject]),act,view,ref,extra,"Duration: "+s.sec+"s"],". ")
 return join([join([place,subject]),"0–"+s.sec+"秒："+act+"。",view?"摄影："+view:"",ref,extra],"\n")
}
export function demo(){
 const p=create("海岸六镜");p.demo=true;p.style="低饱和青蓝阴影，保留黎明的暖色高光与细腻胶片颗粒";p.ratio="2.39:1"
 p.eps=[blankEp("潮汐"),blankEp("回声"),blankEp("彼岸")]
 const e=p.eps[0],c=blankScene("海边 · 黎明");e.scenes=[c,blankScene("沿海公路"),blankScene("老屋 · 清晨"),blankScene("灯塔下")]
 p.eps[1].scenes=[blankScene("旧码头"),blankScene("渔船 · 傍晚")]
 p.eps[2].scenes=[blankScene("车站 · 夜"),blankScene("海边 · 日出")]
 const list=[
 ["黎明海岸线","海浪拍打黑色礁石，远处山脊隐入薄雾。","大远景","航拍推进",5,2,"",""],
 ["海风中的背影","林晚背对镜头，站在水边，风吹起她的长发。","中景","缓慢推近",4,2,"林晚",""],
 ["望向远方","林晚侧过脸，眼里映出初升的晨光。","特写","固定镜头",4,1,"林晚","若有所思"],
 ["掌心的吊坠","林晚松开手指，银色吊坠垂在指间轻轻晃动。","大特写","微距跟焦",3,1,"林晚",""],
 ["浪花翻涌","一道深青色海浪卷起，浪尖碎成金色的水雾。","近景","慢速横移",4,0,"",""],
 ["沿海岸远去","林晚沿着潮湿的沙滩走向远方，海鸟掠过。","远景","缓慢拉远",6,0,"林晚",""]]
 c.shots=list.map(([name,raw,size,move,sec,state,who,face],i)=>({...makeShot(raw,c),name,raw,size,move,sec,state,who,face,place:c.name,dress:who?"米白粗针毛衣，深灰长裙":"",style:i===0?"高空俯拍，海岸线对角构图":"自然光，电影胶片质感",img:"/frame"+i+".webp",media:state===2?2:1,manual:["size","move","sec","place","dress","style","face","who"]}))
 p.assets=[["角色","林晚","黑色长发，自然淡妆，米白粗针毛衣与深灰长裙",2],["环境",c.name,"黑色礁石，远山薄雾，冷蓝海水，地平线上一线暖橙",0],["道具","吊坠","银色细链，椭圆花纹坠面",3]].map(([kind,name,info,i])=>({kind,name,info,img:"/frame"+i+".webp",id:id(),media:2,version:1}))
 p.todos=["复核吊坠的朝向与上一镜是否一致","确认海浪慢动作的节奏"].map(name=>({id:id(),name,done:false}))
 return {projects:[p],templates:[]}
}
