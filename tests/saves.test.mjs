import test from 'node:test'
import assert from 'node:assert/strict'
import {Pilot,newGame,module,strategies} from './pilot.mjs'
import {K} from '../docs/play/js/machine.js'
import {abi} from '../docs/play/js/layout.js'
import {Vault,keys,inspect,serialize,catchUp} from '../docs/play/js/storage.js'
const stored=new Map()
const storage={getItem:k=>stored.get(k),setItem:(k,v)=>stored.set(k,v)}
const example=new Pilot(newGame(12341),'steam').run(s=>s.bells>=3,2400)
const snapshot=()=>serialize(example.m,12000)
const load=()=>inspect(module,snapshot()).machine

test('portable, bounded text round trip, safe release and full geometry reconstruction',()=>{
  const m=load()
  m.step(16,3)
  const text=serialize(m,123)
  const {machine:r,stamp}=inspect(module,text)
  assert.equal(stamp,123)
  assert(text.length<10000)
  assert.equal(r.s.active,m.s.active)
  assert.equal(r.s.held,0)
  assert.equal(r.s.pull,0)
  assert.equal(r.s.serial,0)
  assert.equal(r.s.bells,m.s.bells)
  assert.equal(r.s.post_count,m.s.post_count)
  assert.equal(r.s.rail_count,m.s.rail_count)
  assert.equal(r.s.ingots,m.s.ingots)
  assert.deepEqual(r.s.rigs,m.s.rigs)
  assert.deepEqual(r.s.balls,m.s.balls)
  const a=inspect(module,serialize(r,0)).machine
  for(let i=0;i<200;i++){
    const mask=i%3
    a.step(4,mask)
    r.step(4,mask)
  }
  assert.deepEqual(a.memory,r.memory)
})

test('reject broken files, stale versions and absent metadata without changing play',()=>{
  const text=snapshot()
  const obj=JSON.parse(text)
  const junk=[
    '[]','null',null,'','{',' '.repeat(40000),text.slice(0,-2),
    ...[{format:2},{game:'wrong'},{stamp:1001},{stamp:-1},{stamp:0.5},{data:obj.data+'A'},{check:'wrong'}]
      .map(extra=>JSON.stringify({...obj,...extra}))
  ]
  for(const source of junk)assert.throws(()=>inspect(module,source),/unchanged/)
  assert.equal(snapshot(),text)
})

test('even a save with a valid checksum cannot violate simulation invariants',()=>{
  const original=snapshot()
  const mutations=[
    ['version',17],['seed',0],['bells',300],['medals',127],['mode',8],['district',6],
    ['layout',3],['auto',2],['tactic',9],['contract',2**33],['ingots',999999],
    ['ingots',-1],['pot',Infinity],['x',NaN],['vx',9e12],['heat',101],
    ['drive',9],['hammer',400],['parts',2],['active',8],['rigs',8],['marks',4e9],
    ['post_time',660],['blueprint',251],['note',9],['vault',-1],['highest',1e9],
    ['last_hit',27],['order',295],['contract',73],['wait',1e8],['clock',-1],['best',-1]
  ]
  for(const [name,n] of mutations){
    const m=load(),mem=m.memory
    const view=new DataView(mem.buffer,mem.byteOffset,mem.length)
    const row=abi.Table.find(r=>r[0]===name)
    const [,,count,offset]=row||abi.Ball.find(r=>r[0]===name)
    assert(count)
    const index=8*(offset+(row?0:abi.Table.find(r=>r[0]==='balls')[3]))
    if(row?.[1]==='u64')view.setBigUint64(index,BigInt(n),true)
    else view.setFloat64(index,n,true)
    assert.throws(()=>inspect(module,serialize(m)),/unchanged/,name+'='+n)
  }
  assert.equal(snapshot(),original)
})

test('valid last-known-good rotation, recovery, undo, restricted storage',()=>{
  stored.clear()
  const vault=new Vault(module,storage)
  const m=load()
  assert.deepEqual(vault.resume(),{machine:null,corrupt:false})
  assert(vault.save(m,100))
  const old=stored.get(keys.main)
  m.step(8)
  assert(vault.save(m,200))
  assert.equal(stored.get(keys.previous),old)
  stored.set(keys.main,'corrupt')
  const copy=new Vault(module,storage)
  const restored=copy.resume()
  assert(restored.recovered)
  assert.equal(restored.stamp,100)
  copy.save(restored.machine,300)
  assert.equal(stored.get(keys.previous),old)
  vault.backup(m)
  assert.equal(new Vault(module,storage).recover().machine.s.clock,m.s.clock)
  stored.set(keys.main,'broken')
  stored.set(keys.previous,'broken')
  assert.equal(vault.resume().corrupt,true)
  const unavailable=new Vault(module,{getItem(){throw Error()},setItem(){throw Error()}})
  assert(!unavailable.ok)
  assert(!unavailable.save(m))
  assert.doesNotThrow(()=>unavailable.resume())
  unavailable.backup(m)
  assert(unavailable.recover())
})

test('offline credit caps, never drains, respects the wall clock and suspended machines',()=>{
  assert.equal(catchUp(newGame(),0,9999999),null)
  const a=load(),b=load()
  const old=a.s.ingots,points=a.s.score,clock=a.s.clock
  const before=a.s.balls.map(b=>({...b}))
  assert.equal(catchUp(a,2000,1000),null)
  const cap=a.stat(11)
  const summary=catchUp(a,0,1000*cap*90)
  const limited=catchUp(b,0,cap*1000)
  assert.equal(summary.elapsed,cap*90)
  assert.equal(summary.credited,cap)
  assert.equal(summary.ingots,limited.ingots)
  assert.equal(summary.strikes,limited.strikes)
  assert(summary.ingots>0&&a.s.ingots===old+summary.ingots)
  assert.equal(a.s.score,points)
  assert.equal(a.s.clock,clock)
  assert.deepEqual(a.s.balls.map(b=>({...b})),before)
  assert.equal(a.away(-1),0)
  assert.doesNotThrow(()=>inspect(module,serialize(a)))
  const p=new Pilot(newGame(),'bank').run(s=>s.mode===2,3600)
  assert.equal(catchUp(p.m,0,100000),null)
})

test('planning runs only workshop timers. Away uses exactly a quarter of workshop time',()=>{
  const a=load(),b=load(),c=load()
  const clock=a.s.clock
  for(let i=0;i<1200;i++)a.plan(1/20)
  for(let i=0;i<30;i++)b.plan(2)
  c.away(240)
  assert.equal(a.s.clock,clock)
  assert.equal(a.s.ore,b.s.ore)
  assert.equal(a.s.strikes,c.s.strikes)
  assert.equal(a.s.ingots,c.s.ingots)
  assert.equal(a.s.ingots,b.s.ingots)
  assert.equal(a.s.score,c.s.score)
})

test('validate snapshots along live tracks, multiball, purchases, casting and every concert',()=>{
  const modes=new Set()
  let total=0
  for(const style of strategies){
    const p=new Pilot(newGame(19832),style)
    let next=0
    for(let i=0;i<30*3600&&p.s.mode!==2;i++){
      p.advance()
      if(i<next&&p.s.mode!==1)continue
      for(const b of p.s.balls)modes.add(b.mode)
      const restored=inspect(module,serialize(p.m))
      assert.equal(restored.machine.s.active,p.s.active)
      total++
      next=i+Math.ceil(144+p.random()*351)
    }
    assert.equal(p.s.mode,2)
  }
  assert(total>1000)
  for(const code of [0,1,2,3,4,7,8])assert(modes.has(code),'ball state '+code)
})
