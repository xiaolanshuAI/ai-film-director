export const attributes={wardrobe:"衣物与湿度",injury:"伤痕与妆发",mood:"情绪",prop:"道具及持握",pose:"站位与动作",light:"时间与光线",weather:"天气与环境"}
export function handoff(p,s){
 const history=p.eps.flatMap(e=>e.scenes.flatMap(c=>c.shots.map(x=>({x,c}))))
 const at=history.findIndex(r=>r.x.id===s.id)
 const before=at<0?history:history.slice(0,at)
 const previous=before.at(-1)?.x
 const related=[...before].reverse().find(({x})=>x.who&&s.who&&x.who.split(/[、,，/ ]+/).some(a=>a&&s.who.split(/[、,，/ ]+/).includes(a)))?.x
 const mode=s.chain?.mode||"独立"
 const source=mode==="前镜"?previous:mode==="返场"?related:null
 const take=s.chain?.start||{},end=s.chain?.end||{}, warnings=[],parts=[]
 if(["前镜","返场"].includes(mode)&&!source)warnings.push("没有对应的前序镜头")
 if(source&&!source.chain?.approved)warnings.push("前序实拍状态未经确认，暂不继承")
 if(mode==="母版"&&!s.chain.anchor)warnings.push("请指定定妆或场景母版版本")
 if(source&&s.chain.origin&&source.id!==s.chain.origin)warnings.push("镜头顺序已变，需核对来源")
 const inherited=source?.chain?.approved&&(!s.chain.origin||source.id===s.chain.origin)?source.chain.end:{}
 const begin={}
 for(const [k,label] of Object.entries(attributes)){
  const from=mode==="返场"&&["weather","light","pose"].includes(k)?"":inherited?.[k]
  if(from&&take[k]&&from!==take[k]&&!s.chain?.reason)warnings.push(label+"变化未说明")
  begin[k]=take[k]||from||""
  if(begin[k]||end[k])parts.push(label+" "+[begin[k],end[k]&&"收尾 "+end[k]].filter(Boolean).join(" → "))
 }
 if(source?.chain?.approved&&s.chain?.basis&&JSON.stringify(inherited)!==s.chain.basis)warnings.push("上游收尾有更新，请重新核对")
 if(mode==="母版"&&s.chain?.anchor)parts.unshift("以母版 "+s.chain.anchor+" 为准")
 if(s.chain?.reason)parts.push("变化依据 "+s.chain.reason)
 return {source,begin,warnings,parts,text:parts.length?"连续性 • "+parts.join("，"):""}
}
