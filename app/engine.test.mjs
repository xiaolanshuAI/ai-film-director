import assert from "node:assert/strict"
import {all,clock,create,demo,parse,script,prompt,analyze} from "./engine.mjs"
import {measure} from "./media.mjs"
const demoP=demo().projects[0]
assert.deepEqual(parse(script(demoP),demoP).stats,{add:0,changed:0,lost:0})
const raw="第一集 初见\n第一场 雨巷 · 夜\n镜头01 苏晚穿着红色风衣，皱眉走过小巷。近景，手持跟拍，逆光。\n镜头02 水滴溅在石板上。特写，固定镜头。\n第二集 相遇\n第一场 车站\n镜头01 林雨微笑。"
const p=parse(raw,create("test")).p
const [a,b,d]=all(p)
assert.equal(p.eps.length,2)
assert.deepEqual([a.who,a.dress,a.face,a.move,a.style,a.size],["苏晚","红色风衣","皱眉","手持跟拍","逆光","近景"])
a.manual=["sec"];a.sec=7;a.state=2;b.state=2
const draft=parse(script(p).replace("红色","蓝色"),p)
assert.deepEqual(draft.stats,{add:0,changed:1,lost:0})
const [x,y,z]=all(draft.p)
assert.equal(x.sec,7)
assert.equal(x.id,a.id)
assert.equal(y.state,2)
assert.equal(x.review,true)
assert.deepEqual(z,d)
for(const m of [0,1,2]){
 const t=prompt(draft.p,x,m)
 assert.ok(t.includes("蓝色")&&!t.includes("红色"))
 assert.equal(t.split("跟拍").length,2)
}
draft.p.assets.find(q=>q.name==="苏晚").info="短发"
assert.ok(prompt(draft.p,x).includes("短发"))
assert.ok(!prompt(draft.p,y).includes("短发"))
assert.equal(clock(63.25),"01:03.25")
assert.equal(measure(new Uint8Array(9216),new Uint8Array(9216).fill(255)).diff,255)
assert.equal(analyze("角色：小海；穿搭：米色夹克；动作：推门；表情：紧张；环境：天台；运镜：后拉","").who,"小海")
console.log("Studio workflow checks passed")

