import {attributes,handoff} from "./continuity.mjs"
export function Continuity({p,s,set}){
 const v=s.chain||{}, h=handoff(p,s)
 const edit=a=>set({...s,chain:{...v,approved:false,...a}})
 return <details className="takes"><summary>跨镜连续性 · {v.mode||"独立"} {h.warnings.length?" · 待核对":v.approved?" · 收尾已确认":""}</summary>
 <label>衔接方式<select value={v.mode||"独立"} onChange={e=>edit({mode:e.target.value,origin:null,basis:null})}>{["独立","前镜","返场","母版"].map(m=><option key={m}>{m}</option>)}</select></label>
 {h.source&&<p>来源 · {h.source.name} / {h.source.who||"空镜"} {h.source.chain?.approved?" · 已确认":" · 未确认"}</p>}
 {v.mode==="母版"&&<input placeholder="母版名称及版本" value={v.anchor||""} onChange={e=>edit({anchor:e.target.value})}/>}
 <p>空白开场沿用已确认的收尾。返场只继承人物和道具，请核对多人归属。</p>
 {Object.entries(attributes).map(([k,label])=><div key={k}><small>{label}</small><div className="takegrid">{["start","end"].map(side=><input key={side} maxLength={140} aria-label={label+(side==="start"?"开场":"收尾")} value={v[side]?.[k]||""} placeholder={side==="start"?h.begin[k]||"开场":"收尾"} onChange={e=>edit({[side]:{...v[side],[k]:e.target.value}})}/>)}</div></div>)}
 <input placeholder="变化依据，如换装、时间跳转" value={v.reason||""} onChange={e=>edit({reason:e.target.value})}/>
 {h.warnings.map(w=><p className="takeAlert" key={w}>{w}</p>)}
 {h.source&&<button onClick={()=>edit({origin:h.source.id,basis:JSON.stringify(h.source.chain?.end||{})})}>复核当前来源</button>}
 <button disabled={!v.approved&&(!!h.warnings.length||!Object.values(v.end||{}).some(x=>x.trim()))} onClick={()=>edit({approved:!v.approved,origin:h.source?.id,basis:JSON.stringify(h.source?.chain?.end||{})})}>{v.approved?"取消收尾确认":"已对照样片，确认收尾"}</button>
 </details>
}
