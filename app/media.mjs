import {id} from "./engine.mjs"
export async function readFile(file){
 if(!/\.docx$/i.test(file.name))return (await file.text()).replace(/^\uFEFF/,"")
 const bytes=new Uint8Array(await file.arrayBuffer()),view=new DataView(bytes.buffer)
 const u32=i=>view.getUint32(i,true),u16=i=>view.getUint16(i,true)
 let pos=bytes.length-22
 while(pos>=0&&u32(pos)!==0x06054b50)pos--
 if(pos<0)throw Error()
 let index=u32(pos+16)
 while(index<pos&&u32(index)===0x02014b50){
 const len=u16(index+28),name=new TextDecoder().decode(bytes.slice(index+46,index+46+len))
 if(name==="word/document.xml"){
 const loc=u32(index+42),start=loc+30+u16(loc+26)+u16(loc+28)
 if(u32(index+24)>15000000)throw Error()
 const raw=new Blob([bytes.slice(start,start+u32(index+20))])
 const xml=u16(index+10)===0?await raw.text():await new Response(raw.stream().pipeThrough(new DecompressionStream("deflate-raw"))).text()
 const doc=new DOMParser().parseFromString(xml,"application/xml")
 return Array.from(doc.getElementsByTagNameNS("*","p")).map(n=>Array.from(n.getElementsByTagNameNS("*","t")).map(t=>t.textContent).join("")).join("\n")
 }
 index+=46+len+u16(index+30)+u16(index+32)
 }
 throw Error()
}
function frame(el,max=1280){
 const c=document.createElement("canvas"),w=el.videoWidth||el.width,h=el.videoHeight||el.height
 const f=Math.min(1,max/Math.max(w,h))
 c.width=Math.round(w*f);c.height=Math.round(h*f)
 c.getContext("2d").drawImage(el,0,0,c.width,c.height)
 return c
}
export async function upload(pic){
 let body
 if(typeof pic==="string")body=await (await fetch(pic)).blob()
 else{const im=await createImageBitmap(pic);body=await new Promise(r=>frame(im).toBlob(r,"image/jpeg",.9));im.close()}
 const r=await fetch("/api/art",{method:"POST",headers:{"x-studio":"art","content-type":"image/jpeg"},body})
 if(!r.ok)throw Error("图片未保存")
 return (await r.json()).path
}
function on(el,event,signal){
 return new Promise((ok,bad)=>{
 const stop=()=>{clearTimeout(timer);el.removeEventListener(event,pass);el.removeEventListener("error",fail);signal.removeEventListener("abort",fail)}
 const pass=()=>{stop();ok()},fail=()=>{stop();bad(Error("无法解码视频，请尝试 H.264 MP4"))},timer=setTimeout(fail,18000)
 el.addEventListener(event,pass);el.addEventListener("error",fail);signal.addEventListener("abort",fail)
 })
}
export function measure(a,b){
 let diff=0,best=Infinity,dx=0,dy=0
 for(let i=0;i<b.length;i+=4)diff+=(Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2]))/3
 for(let y=-3;y<=3;y++)for(let x=-4;x<=4;x++){
 let err=(Math.abs(x)+Math.abs(y))*320
 for(let j=5;j<32;j+=2)for(let k=6;k<58;k+=2)err+=Math.abs(a[(j*64+k)*4+1]-b[((j+y)*64+k+x)*4+1])
 if(err<best){best=err;dx=x;dy=y}
 }
 return {diff:diff/(b.length/4),dx,dy}
}
export async function detect(file,sensitivity,progress,signal){
 const v=document.createElement("video"),url=URL.createObjectURL(file),can=document.createElement("canvas")
 can.width=64;can.height=36
 const ctx=can.getContext("2d",{willReadFrequently:true})
 try{
 v.playsInline=true;v.muted=true;v.preload="auto"
 const loaded=on(v,"loadeddata",signal);v.src=url;await loaded
 const dur=v.duration
 if(!Number.isFinite(dur)||!dur)throw Error("视频时长不可读")
 const step=Math.max(.25,Math.ceil(dur/1500*10)/10)
 const result=[]
 let last,part,frames=[]
 function finish(end){
 const {dx,dy,diff,n,start,style,img}=part
 const move=Math.max(Math.abs(dx),Math.abs(dy))>n*.35?(Math.abs(dx)>Math.abs(dy)?"水平运动":"垂直运动"):diff/n>10?"画面动态":"相对固定"
 const samples=[...new Set([frames[0],frames[Math.floor(frames.length/2)],frames.at(-1)])];frames=[];result.push({samples,id:id(),name:file.name.replace(/\.[^.]+$/,"").slice(0,30)+" · "+(result.length+1),move,style,sec:Math.max(.1,Math.round((end-start)*10)/10),img,start,end,step,size:"",note:""})
 }
 for(let i=0;i*step<dur;i++){
 if(signal.aborted)throw Error()
 const t=i*step
 if(i){const q=on(v,"seeked",signal);v.currentTime=t;await q}
 ctx.drawImage(v,0,0,64,36)
 const pixels=ctx.getImageData(0,0,64,36).data
 const d=last?measure(last,pixels):null
 if(!d||(d.diff>sensitivity&&t-part.start>=.5)){
 if(d)finish(t)
 let r=0,g=0,b=0
 for(let j=0;j<pixels.length;j+=4){r+=pixels[j];g+=pixels[j+1];b+=pixels[j+2]}
 const l=(r+g+b)/6912
 const style=(r-b>25000?"暖色调":b-r>25000?"冷色调":"中性色调")+"，"+(l<80?"低调光":l>172?"高调光":"中间调")
 part={start:t,dx:0,dy:0,diff:0,n:1,style,img:frame(v,380).toDataURL("image/jpeg",.8)}
 }else{part.dx+=d.dx;part.dy+=d.dy;part.diff+=d.diff;part.n++}
 frames.push({t:+t.toFixed(3),img:frame(v,480).toDataURL("image/jpeg",.8)})
 last=pixels;progress(Math.round((i+1)/Math.ceil(dur/step)*100))
 }
 finish(dur);return result
 }finally{v.removeAttribute("src");v.load();URL.revokeObjectURL(url)}
}
