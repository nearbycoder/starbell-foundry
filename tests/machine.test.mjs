import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Pilot,module,newGame,strategies} from './pilot.mjs'
import {K,parts,branches,HZ} from '../docs/play/js/machine.js'
import {serialize,inspect} from '../docs/play/js/storage.js'
const load=name=>readFileSync(new URL('../'+name,import.meta.url),'utf8')
const snap=m=>inspect(module,serialize(m)).machine
const fitted=m=>m.s.parts.slice(0,96).filter(Boolean).length

test('freestanding ABI and unique public guide equal Blood catalogue',()=>{
  assert.deepEqual(WebAssembly.Module.imports(module),[])
  assert.equal(HZ,240)
  const names=new Set(WebAssembly.Module.exports(module).map(e=>e.name))
  for(const name of ['game_restore','game_step','game_action','game_offline','game_start','game_stat','game_part','game_plan'])assert(names.has(name))
  const guide=JSON.parse(load('docs/upgrades.json'))
  assert.equal(guide.title,'Starbell Foundry')
  assert.equal(guide.upgrades.length,96)
  assert.deepEqual(guide.upgrades,parts.slice(0,96).map(({key,id,name,description})=>({
    id:key.toLowerCase().replaceAll('_','-'),branch:branches[Math.floor(id/12)][0],name,description
  })))
  assert.equal(new Set(guide.upgrades.map(p=>p.id)).size,96)
  assert.equal(new Set(guide.upgrades.map(p=>p.name)).size,96)
  assert.equal(new Set(guide.upgrades.map(p=>p.branch)).size,8)
  const native=load('src/features.blood')
  const m=newGame()
  for(const {key,id} of parts){
    assert.equal(m.part(id,4),id>=96?50:1)
    assert.equal(K[key],id)
    assert(native.includes('['+key+']'),key+' needs an effect test')
  }
})

test('first strike, flipper, nudge, release, relaunch and deterministic replay',()=>{
  const a=newGame(),b=newGame()
  assert.equal(a.act(K.ACT_BUY,0),0)
  assert.equal(a.act(K.ACT_CAST),0)
  assert.equal(a.act(K.ACT_FREE,0,0),0)
  assert.equal(a.act(K.ACT_REPLAY),0)
  assert.equal(a.act(K.ACT_CONCERT),0)
  a.step(160,4);b.step(160,4)
  assert(a.s.pull>.6&&a.s.pull<.7)
  let skill=false,first=0,shot=false
  for(let i=0;i<480;i++){
    a.step(1)
    a.read(e=>{
      if(e.kind===K.EV_SHOOT)shot=true
      if(e.kind===K.EV_SKILL)skill=true
      if(e.kind===K.EV_BUMP&&!first)first=i
    })
  }
  b.step(480)
  assert(shot&&skill&&first>0&&first<440)
  assert(a.s.ingots>0&&a.s.ore>0)
  assert.deepEqual(a.memory,b.memory)
  a.step(1,3)
  assert(a.s.angles.every(x=>x>0))
  a.step(8,0)
  assert(a.s.angles.every(x=>x>.5))
  a.step(48,0)
  assert(a.s.angles.every(x=>x===0))
  for(let i=0;i<100&&a.s.balls[0].mode!==1;i++)a.step(4)
  a.step(1,8)
  assert(a.s.nudge>3)
  const cooldown=a.s.nudge
  a.step(1,16)
  assert(a.s.nudge<cooldown)
  assert.equal(a.act(K.ACT_LAYOUT,1),0)
  assert.equal(a.act(K.ACT_DOCK),1)
  assert.equal(a.s.active,0)
  assert.equal(a.act(K.ACT_LAYOUT,2),1)
  assert.equal(a.act(K.ACT_LAYOUT,3),0)
  a.step(1,4);a.step(1,0)
  assert.equal(a.s.launches,2)
})

test('every drag setting reaches bronze within one second on each starting layout',()=>{
  // Reuse the same allocation, reset through the public initializer. Leave the
  // flippers alone and let gravity run every shot from the spring to a bumper.
  const m=newGame()
  for(const assist of [0,1]){
    for(const layout of [0,1,2]){
      for(let pull=1;pull<=1000;pull++){
        m.wasm.game_start(m.ptr,47*pull+layout)
        assert(m.act(K.ACT_LAYOUT,layout))
        assert(m.act(K.ACT_AIM,assist))
        m.step(1,4+32*pull)
        m.step(HZ)
        assert.equal(m.s.launches,1)
        assert(m.s.hits>0&&m.s.ingots>0&&m.s.ore>0,
          'No first strike at pull '+pull+', layout '+layout+', aim '+assist)
      }
    }
  }
})

test('an earning is permanent, a refund restores price and a queued fitting spends once',()=>{
  const p=new Pilot(newGame(1314),'bank',{noBuy:true})
  p.run(s=>s.bells===2,1200)
  p.options.noCast=true
  const {s,m}=p,progress=s.progress,amount=s.ingots
  assert(m.act(K.ACT_BUY,0))
  assert.equal(s.progress,progress)
  assert.equal(s.ingots,amount-205)
  assert(m.act(K.ACT_PIN,36))
  assert.equal(s.parts[36],0)
  m.step(1)
  assert.equal(s.parts[36],1)
  assert.equal(s.blueprint,104)
  assert(m.act(K.ACT_DOCK))
  assert(m.act(K.ACT_REFUND,3))
  assert.equal(s.parts[36],0)
  assert.equal(s.ingots,amount-205)
  assert(m.act(K.ACT_REFUND,8))
  assert.equal(s.ingots,amount)
  assert.equal(fitted(snap(m)),0)
})

test('all solo campaigns use three benches and play thirteen notes, without receiving free currency',()=>{
  const paths=new Set()
  for(const style of strategies){
    const p=new Pilot(newGame(2119),style)
    let note=0,finale=0
    const physical=[]
    const {m,s}=p
    for(let i=0;i<30*3600&&s.mode!==2;i++){
      p.advance()
      m.read(e=>{
        if(e.kind===K.EV_DISTRICT)physical.push(s.post_count)
        if(e.kind===K.EV_RING){
          note++
          assert.equal(e.value,note)
        }
        if(e.kind===K.EV_FINALE)finale++
      })
      if(i%621===0)assert.equal(snap(m).s.bells,s.bells)
    }
    assert.equal(s.mode,2)
    assert.deepEqual(physical,[6,7,8,9,10,7])
    assert.equal(s.won,1)
    assert.equal(note,13)
    assert.equal(finale,1)
    assert.equal(p.stops.length,6)
    assert.equal(m.stat(22),3)
    assert.equal(m.stat(23),8)
    assert.equal(m.part(8,5)+s.ingots,s.earned)
    assert(fitted(m)>30&&fitted(m)<=56)
    paths.add(s.parts.join(''))
    assert.equal(snap(m).s.note,13)
  }
  assert.equal(paths.size,4)
})

test('free forge reaches all 96 parts and extra ranks through actual earnings, then swaps rigs and refunds',()=>{
  const p=new Pilot(newGame(18919),'steam').run(s=>s.mode===2,3600)
  const {m,s}=p
  assert(m.act(K.ACT_FREE,0,0))
  assert(m.act(K.ACT_AUTOMATIC,1))
  p.order=parts.slice(0,96).map(q=>q.id)
  p.run(s=>s.parts.slice(0,96).every(Boolean),5400)
  p.options.noBuy=true
  assert.equal(fitted(m),96)
  assert.equal(m.stat(18),4)
  assert.equal(m.stat(22),8)
  assert.equal(m.stat(11),14400)
  p.run(s=>s.ingots>200000,7200)
  assert(m.act(K.ACT_DOCK))
  const {earned,progress}=s
  for(let i=96;i<104;i++){
    const cost=m.part(i,6),before=s.ingots
    assert.equal(m.act(K.ACT_BUY,i,5),5)
    assert.equal(s.ingots,before-cost)
    assert.equal(s.parts[i],5)
  }
  assert.equal(s.progress,progress)
  assert.deepEqual([...s.rigs],[1,2,3])
  assert(m.act(K.ACT_RIG,0,3))
  assert.deepEqual([...s.rigs],[3,2,1])
  assert(!m.act(K.ACT_RIG,3,3))
  assert(!m.act(K.ACT_RIG,0,4))
  assert.equal(fitted(snap(m)),96)
  for(let b=0;b<8;b++){
    const fork=snap(m),balance=s.ingots+m.part(b,5)
    assert.equal(fork.act(K.ACT_REFUND,b),1)
    assert.equal(fork.s.ingots,balance)
    assert.equal(fork.s.parts[96+b],0)
    assert.equal(fork.s.earned,earned)
    assert.equal(fitted(snap(fork)),b===0?85:84)
    assert.equal(fork.stat(22),7)
  }
  // All three heads were swapped. Re-purchasing the prism after its
  // branch is refunded should fill the empty socket, leaving the others.
  const refit=snap(m)
  assert(refit.act(K.ACT_REFUND,5))
  assert.deepEqual([...refit.s.rigs],[0,2,1])
  assert(refit.act(K.ACT_BUY,60))
  assert(refit.act(K.ACT_BUY,K.PRISM))
  assert.deepEqual([...snap(refit).s.rigs],[3,2,1])
  assert(m.act(K.ACT_REFUND,0))
  assert(s.parts[0]&&!s.parts[1]&&!s.parts[96])
  assert.equal(fitted(snap(m)),85)
  assert(m.act(K.ACT_REFUND,8))
  assert.equal(s.ingots,earned)
  assert.equal(s.earned,earned)
  assert.deepEqual([...s.rigs],[0,0,0])
  assert(!m.act(K.ACT_RIG,1,2))
  assert.equal(snap(m).s.tactic,0)
})

test('remix contracts can be completed consecutively and encores retain seals and best times',()=>{
  const p=new Pilot(newGame(22119),'bank').run(s=>s.mode===2,3600)
  const {m,s}=p
  const times=[]
  p.options.noBuy=true
  for(let i=0;i<6;i++){
    assert(m.act(K.ACT_FREE,i,1))
    assert.equal(s.race_time,0)
    assert.equal(m.stat(25),1)
    const shape=()=>s.posts.slice(0,3).map(p=>[p.x,p.y]).flat().join('/')
    const plans=[0,1,2].map(j=>{m.act(K.ACT_LAYOUT,j);return shape()})
    assert.equal(new Set(plans).size,3)
    m.act(K.ACT_LAYOUT,0)
    m.act(K.ACT_AUTOMATIC,1)
    for(let frame=0;frame<30*600&&s.contract<m.stat(15);frame++){
      const keys=p.input()
      m.act(K.ACT_ROUTE,i===1?1:0)
      m.step(8,keys)
    }
    assert.equal(s.contract,m.stat(15),'in district '+i)
    assert(s.records[i]>0)
    times.push(s.records[i])
    assert.equal(snap(m).s.medals,(1<<(i+1))-1)
  }
  m.read(()=>{})
  assert(m.act(K.ACT_REPLAY))
  assert.equal(s.medals,63)
  assert.equal(s.ingots,0)
  assert.deepEqual([...s.records],times)
  assert.equal(m.stat(23),3)
  assert.equal(s.bells,0)
  assert.equal(s.encore,1)
  m.step(8,4);m.step(8,0)
  let launch=false
  m.read(e=>{if(e.kind===K.EV_SHOOT)launch=true})
  assert(launch)
  assert.equal(snap(m).s.medals,63)
})

test('the concert holds the clutch open through an auto-fit, both preferences survive replays',()=>{
  const p=new Pilot(newGame(3012),'steam')
  const {s,m}=p
  p.run(()=>s.bells===5&&m.stat(2))
  p.options.noBuy=true
  assert(m.act(K.ACT_DOCK))
  assert(m.act(K.ACT_REFUND,3))
  assert(m.act(K.ACT_PIN,K.WINDER))
  assert(m.act(K.ACT_CAST))
  assert.equal(s.mode,1)
  m.step(1)
  assert(s.parts[K.WINDER])
  assert(m.act(K.ACT_BUY,K.PAWLS))
  assert.equal(m.stat(28),0)
  assert(!m.act(K.ACT_AUTOMATIC,1))
  m.step(720)
  assert.equal(s.active,0)
  p.run(s=>s.mode===2)
  assert(m.act(K.ACT_FREE,4,1))
  assert.equal(m.stat(28),1)
  assert(m.act(K.ACT_AUTOMATIC,0))
  assert(m.act(K.ACT_CONCERT))
  assert.equal(snap(m).s.note,0)
  assert.equal(m.stat(28),0)
  p.run(s=>s.mode===2)
  assert(m.act(K.ACT_FREE,3,0))
  assert.equal(snap(m).stat(28),0)
})

test('workshop trials are isolated, include bells and other fittings and quote the actual hammer',()=>{
  const p=new Pilot(newGame(1782),'bank')
  const {m,s}=p
  for(let bells=0;bells<=6;bells++){
    p.run(s=>s.bells===bells)
    const before=m.memory.slice()
    let trials=0
    for(const {id} of parts){
      const x=m.preview(id),y=m.preview(id,true)
      assert(Number.isFinite(x)&&Number.isFinite(y))
      assert.equal(x<0,y<0)
      if(x>=0)trials++
      if(s.parts[id]===m.part(id,4))assert.equal(x,y)
    }
    assert.equal(trials,58)
    assert.equal(m.preview(104,true),-1)
    assert.deepEqual(m.memory,before)
  }
  p.run(s=>s.mode===2)
  assert(m.act(K.ACT_FREE,1,0))
  assert(m.act(K.ACT_REFUND,8))
  assert(m.act(K.ACT_DRIVE,2))
  assert.equal(m.preview(K.APPRENTICE),0)
  const amount=m.preview(K.APPRENTICE,true)
  assert.equal(amount,Math.floor(3*2.25*m.stat(5)))
  assert(m.act(K.ACT_BUY,K.APPRENTICE))
  assert(s.ore>=4)
  const balance=s.ingots
  m.plan(1)
  m.plan(2)
  assert.equal(s.ingots-balance,amount)
  const dies=m.preview(K.TWIN_DIE,true)
  assert(m.act(K.ACT_BUY,K.TWIN_DIE))
  assert.equal(m.preview(K.TWIN_DIE),dies)
  assert.equal(dies,Math.floor(6*2.25*m.stat(5)))
})
