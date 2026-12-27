// Optional long-haul progression. A player can spend all 400 training ranks
// with the machine running. Finish the campaign, fit parts, let the cabinet
// play and order 5 ranks at a time. No time-away credit or currency fixtures.
import assert from 'node:assert/strict'
import {newGame,Pilot,module} from './pilot.mjs'
import {K,parts} from '../docs/play/js/machine.js'
import {inspect,serialize} from '../docs/play/js/storage.js'

const p=new Pilot(newGame(23871),'steam').run(s=>s.mode===2)
const {m,s}=p
assert(m.act(K.ACT_FREE,4,1))
assert(m.act(K.ACT_AUTOMATIC,1))
p.order=parts.slice(0,96).map(part=>part.id)
p.run(s=>s.parts.slice(0,96).every(Boolean),7200)
assert(m.act(K.ACT_ROUTE,2))
const boughtAt=s.clock
let total=0
for(let rank=5;rank<=50;rank+=5){
  for(let id=96;id<104;id++){
    const price=m.part(id,6)
    while(s.ingots<price&&s.clock-boughtAt<86400)m.step(2400)
    const before=s.ingots
    assert.equal(m.act(K.ACT_BUY,id,5),5)
    assert.equal(before-s.ingots,price)
    assert.equal(s.parts[id],rank)
    total+=price
  }
  assert.equal(inspect(module,serialize(m)).machine.s.parts[96],rank)
  console.log('Each track at rank',rank,'after',Math.round(s.clock-boughtAt),'s of automatic play')
}
for(let i=96;i<104;i++){
  assert.equal(m.part(i,1),1)
  assert.equal(m.part(i,6),0)
  assert.equal(m.act(K.ACT_BUY,i,1),0)
}
assert.equal(m.part(8,5)+s.ingots,s.earned)
const end=s.clock
assert(m.act(K.ACT_DOCK))
const invested=m.part(8,5)
assert(m.act(K.ACT_REFUND,8))
assert.equal(s.earned,s.ingots)
assert.equal(inspect(module,serialize(m)).machine.s.parts.filter(Boolean).length,0)
console.log({ranks:400,training:total,allPurchases:invested,totalSimulationMinutes:Math.round(end/60)})
