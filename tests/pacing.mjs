// A reproducible balance check. Runs the shipping module entirely through
// public buttons, clock ticks and purchases. No memory patches or offline time.
import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'
import {Pilot,newGame,strategies,module} from './pilot.mjs'
import {K,parts} from '../docs/play/js/machine.js'
import {inspect,serialize} from '../docs/play/js/storage.js'

const count=Number(process.argv[2]||6)
assert(Number.isInteger(count)&&count>0)
const results=[],encores=[]
const seconds=n=>+n.toFixed(2)
const median=a=>{
  a=a.slice().sort((x,y)=>x-y)
  return seconds((a[Math.floor(a.length/2)]+a[Math.ceil(a.length/2)-1])/2)
}
const range=a=>[Math.min(...a),median(a),Math.max(...a)].map(seconds).join('/')
const fitted=s=>s.parts.slice(0,96).filter(Boolean).length
const check=m=>assert.equal(inspect(module,serialize(m)).machine.s.earned,m.s.earned)

function win(p){
  const begin=p.elapsed,first=p.buys.length,num=p.stops.length
  const {s,m}=p
  p.run(s=>s.mode===2,begin+7200)
  const spent=p.buys.slice(first)
  const orders=p.stops.slice(num)
  const bought=id=>seconds(spent.find(row=>row.id===id).t-begin)
  const data={seconds:seconds(p.elapsed-begin),hammer:bought(K.APPRENTICE),
    winder:bought(K.WINDER),auto:bought(K.PAWLS),bells:orders.map(row=>seconds(row.time-begin)),
    finale:seconds(p.elapsed-orders.at(-1).time),parts:fitted(s),built:spent.map(q=>q.id),
    pours:s.pours,hits:s.hits,score:s.score,launched:s.launches,multiball:s.splits,drains:s.drains,
    benches:Array.from({length:8},(_,b)=>b).filter(b=>m.part(b,7))}
  assert.equal(s.won,1)
  assert.equal(s.note,13)
  assert.equal(orders.length,6)
  assert.equal(new Set(data.built).size,data.parts)
  assert.equal(data.benches.length,3)
  assert(data.parts>=30&&data.parts<=56)
  assert(data.hammer>0&&data.hammer<120)
  assert(data.finale>10&&data.finale<300)
  check(m)
  return data
}

function contracts(p){
  // One objective favors keeping the furnace hot. The other five favor
  // cool pours. Choose a route just as the player can between shots.
  const {m,s}=p,times=[]
  p.options.noBuy=true
  for(let district=0;district<6;district++){
    assert(m.act(K.ACT_FREE,district,1))
    assert(m.act(K.ACT_AUTOMATIC,1))
    const route=district===1?(s.parts[K.ROUTER]?2:1):0
    const start=p.elapsed
    for(let f=0;f<30*600&&s.contract<m.stat(15);f++){
      const keys=p.input()
      if(s.tactic!==route)assert(m.act(K.ACT_ROUTE,route))
      m.step(8,keys)
      p.elapsed+=1/30
    }
    assert.equal(s.contract,m.stat(15),'Remix '+district+' stalled in '+p.strategy)
    assert(s.records[district]>0&&s.records[district]<=s.race_time)
    assert(s.medals&(1<<district))
    check(m)
    times.push(seconds(p.elapsed-start))
  }
  p.options.noBuy=false
  return times
}

for(const skill of ['practiced','novice']){
  for(const style of strategies){
    const rows=[]
    for(let i=0;i<count;i++){
      const seed=(i+1)*12347
      const p=new Pilot(newGame(seed),style,{novice:skill==='novice'})
      const {m,s}=p
      const data={style,seed,skill,...win(p)}
      data.contracts=contracts(p)
      // Also test a complete cabinet, without any seals earned on it.
      if(skill==='practiced'){
        const complete=new Pilot(newGame(seed),style)
        complete.run(s=>s.mode===2,7200)
        const machine=complete.m
        assert.equal(machine.s.medals,0)
        assert(machine.act(K.ACT_FREE,0,0))
        assert(machine.act(K.ACT_AUTOMATIC,1))
        const start=complete.elapsed
        complete.order=parts.slice(0,96).map(q=>q.id)
        complete.run(s=>fitted(s)===96,start+7200)
        data.allParts=seconds(complete.elapsed-start)
        assert.equal(machine.stat(22),8)
        check(machine)
        data.fullContracts=contracts(complete)
        if(i===0){
          const encore=[]
          for(let n=1;n<=3;n++){
            assert(m.act(K.ACT_REPLAY))
            assert.equal(s.encore,n)
            assert.equal(s.ingots,0)
            assert.equal(s.medals,63)
            encore.push(win(p))
          }
          encores.push({style,seed,encore})
        }
      }
      rows.push(data)
    }
    results.push(...rows)
    const series=key=>rows.map(row=>row[key])
    const contractTimes=rows.flatMap(row=>row.contracts)
    const message={
      hammer:range(series('hammer')),auto:range(series('auto')),
      medianBellTimes:rows[0].bells.map((_,i)=>median(rows.map(row=>row.bells[i]))),
      totalMinutes:range(series('seconds').map(t=>t/60)),parts:range(series('parts')),
      contracts:range(contractTimes)
    }
    if(skill==='practiced'){
      message.freeForgeTo96=range(series('allParts'))
      message.fullContracts=range(rows.flatMap(row=>row.fullContracts))
    }
    console.log(skill,style,JSON.stringify(message))
  }
}
for(const {style,encore} of encores)console.log('Encore minutes',style,encore.map(r=>seconds(r.seconds/60)).join(' / '))
const contractsRun=results.flatMap(r=>[...r.contracts,...(r.fullContracts||[])]).length
console.log(results.length,'campaigns,',encores.length*3,'encores,',contractsRun,'remixes. Times in seconds unless specified. Ranges are minimum/median/maximum.')
// Make sure the campaign remains playable with manual flippers, a manual
// spring and aim assist off. The same four pilots skip the Clockwork branch.
const manual=[]
for(const style of strategies){
  for(const seed of [12347,9871,39658,6854]){
    const p=new Pilot(newGame(seed),style)
    p.order=p.order.filter(id=>id<36||id>=48)
    assert(p.m.act(K.ACT_AIM,0))
    p.run(s=>s.mode===2,5400)
    assert.equal(p.s.note,13)
    assert.equal(p.s.guide,0)
    assert.equal(p.s.parts.slice(36,48).filter(Boolean).length,0)
    assert.equal(p.stops.length,6)
    check(p.m)
    manual.push({style,seed,seconds:seconds(p.elapsed),parts:fitted(p.s),drains:p.s.drains})
  }
}
console.log(manual.length+' campaigns without aim assist or Clockwork. Minutes '+range(manual.map(r=>r.seconds/60))+'.')
if(process.env.REPORT)writeFileSync(process.env.REPORT,JSON.stringify({results,encores,manual},null,2)+'\n')
