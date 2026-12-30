import assert from 'node:assert/strict'
import {handoff} from './continuity.mjs'
import {prompt,create,makeShot} from './engine.mjs'
const p=create('test'),c=p.eps[0].scenes[0]
const a=makeShot("她靠近海面",c),b=makeShot("她走向灯塔",c)
a.who=b.who="小林"
a.chain={end:{wardrobe:"袖口湿",weather:"下雨"}}
b.chain={mode:"前镜"}
c.shots=[a,b]
assert.ok(handoff(p,b).warnings.length)
assert.doesNotMatch(prompt(p,b),/袖口湿/)
a.chain.approved=true
for(let i=0;i<4;i++)assert.match(prompt(p,b,i),/袖口湿/)
b.chain.mode="返场"
assert.doesNotMatch(prompt(p,b),/下雨/)
b.chain.start={wardrobe:"干燥"}
assert.ok(handoff(p,b).warnings.length)
b.chain.reason="时间跳转"
assert.equal(handoff(p,b).warnings.length,0)
console.log("Continuity tests passed")
