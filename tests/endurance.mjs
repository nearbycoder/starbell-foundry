// Exercise every postgame arrangement with a fully fitted, earned build.
// Irregular inputs intentionally include two buttons pressed at the same time.
import {newGame,Pilot,module} from './pilot.mjs'
import {K,parts} from '../docs/play/js/machine.js'
import {inspect,serialize} from '../docs/play/js/storage.js'
import assert from 'node:assert/strict'

const pilot=new Pilot(newGame(23871),'steam').run(s=>s.mode===2)
const {m,s}=pilot
assert(m.act(K.ACT_FREE,4,1))
pilot.order=parts.slice(0,96).map(part=>part.id)
pilot.run(s=>s.parts.slice(0,96).every(Boolean),7200)

let checks=0,stars=0,randomState=17558,hits=0,tables=0
function random(){
  randomState=(Math.imul(randomState,1664525)+1013904223)>>>0
  return randomState/2**32
}
function check(){
  const restored=inspect(module,serialize(m)).machine
  for(const key of ['ingots','hits','active','mode','launches','contract','district','drive','layout','remix']){
    assert.equal(restored.s[key],s[key],key+' on table '+tables)
  }
  stars=Math.max(stars,s.active)
  checks++
}
function play(district,remix,layout,drive){
  assert(m.act(K.ACT_FREE,district,remix))
  assert(m.act(K.ACT_LAYOUT,layout))
  assert(m.act(K.ACT_DRIVE,drive))
  assert(m.act(K.ACT_AIM,layout%2))
  assert(m.act(K.ACT_RIG,0,1+district%3))
  assert(m.act(K.ACT_RIG,1,1+(layout+1)%3))
  assert(m.act(K.ACT_AUTOMATIC,Number(drive!==3)))
  assert(m.act(K.ACT_ROUTE,drive%3))
  const first=s.hits
  check()
  for(let frame=0;frame<1200;frame++){
    if(frame%100===99)assert(m.act(K.ACT_ROUTE,(s.tactic+1)%3))
    if(frame%120===0)m.plan(.17)
    const spring=frame%3===0&&!s.active?4+Math.round(random()*1000)*32:0
    const call=s.active&&random()<.2?4:0
    const flips=(random()<.35?1:0)|(random()<.37?2:0)
    const nudge=random()<.2?(random()<.5?8:16):0
    m.step(24,spring|call|flips|nudge)
    if(frame%61===0)check()
  }
  assert(s.hits>first,'No strikes on table '+tables)
  hits+=s.hits-first
  check()
  assert(m.act(K.ACT_CONCERT))
  check()
  tables++
}
for(const remix of [0,1]){
  for(let district=0;district<6;district++){
    for(let layout=0;layout<3;layout++){
      for(let drive=0;drive<4;drive++)play(district,remix,layout,drive)
    }
  }
}
assert.equal(stars,4)
console.log({tables,seconds:tables*120,checks,hits,stars})
