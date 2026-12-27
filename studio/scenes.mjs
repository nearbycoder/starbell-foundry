// Every camera starts from a shift earned by a player. Cue the plunger,
// run ordinary keys through the browser, and photograph the resulting table.
import {Pilot,newGame,module as engine} from '../tests/pilot.mjs'
import {K} from '../docs/play/js/machine.js'
import {inspect,serialize} from '../docs/play/js/storage.js'
import {openGame} from '../tests/clock.mjs'
import assert from 'node:assert/strict'
export function shift(district,style='bank',seed=8327){
  const m=newGame(seed)
  if(!district)return m
  const p=new Pilot(m,style)
  p.run(s=>s.bells===district,5400)
  if(district<6)m.act(K.ACT_DOCK)
  return m
}
export function take({district=0,style='bank',seed=8327,layout=0,route=0,auto=true,extras=[],linger=0}={}){
  const m=shift(district,style,seed)
  if(linger){
    new Pilot(m,style,{noBuy:true,noCast:true}).advance(linger*30)
    if(district<6)m.act(K.ACT_DOCK)
  }
  for(const part of extras)assert(m.act(K.ACT_BUY,part),'Cannot fit '+part)
  if(district<6){
    assert(m.act(K.ACT_LAYOUT,layout))
    assert(m.act(K.ACT_ROUTE,route))
    assert(m.act(K.ACT_AUTOMATIC,Number(auto)))
  }
  const save=serialize(m)
  inspect(engine,save)
  return save
}

export async function camera(browser,addr,source,width=1600,height=900,density=1){
  const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:density})
  const errors=[]
  page.on('pageerror',e=>errors.push(e))
  const {machine}=inspect(engine,source)
  await openGame(page,addr+'play/',{storage:serialize(machine),seed:45455})
  await page.evaluate(async()=>{
    const {K}=await import('./js/machine.js')
    const {SoundDesk}=await import('./js/sound.js')
    const track=window.transport
    track.seq=0
    track.sfx=[]
    track.errors=[]
    track.events=[]
    track.pull=.67
    track.guide=1.65
    track.lift=701
    track.hands=true
    const actualSignal=track.g.signal.bind(track.g)
    track.g.signal=e=>{
      const event=Object.keys(K).find(name=>name.startsWith("EV_")&&K[name]===e.kind)
      track.events.push([track.seq,event,e.which,Math.round(e.x),Math.round(e.y)])
      return actualSignal(e)
    }
    track.keySet=new Set()
    const sample=SoundDesk.prototype.sample
    SoundDesk.prototype.sample=function(id,gain=1,rate=1,pan=0,delay=0){
      // Record the same edit decisions and timings heard by the player.
      track.sfx.push([track.seq/30+delay,id,gain,rate,pan])
      return sample.call(this,id,gain,rate,pan,delay)
    }
    track.press=(code,down)=>{
      const ev=new KeyboardEvent(down?'keydown':'keyup',{code,bubbles:true,cancelable:true})
      document.body.dispatchEvent(ev)
      if(down)track.keySet.add(code)
      else track.keySet.delete(code)
    }
    track.go=(frame,until='')=>{
      const {g}=track,s=g.m.s
      for(let i=0;i<frame;i++){
        const f=track.seq
        const nextKeys=new Set()
        if(g.opened)throw Error('Unexpected panel '+g.opened)
        if(!s.active){
          if(s.pull<track.pull)nextKeys.add('Space')
        }else if(track.hands){
          for(const b of s.balls){
            if(b.mode===1&&b.vy>0&&b.y>track.lift&&b.y<818)nextKeys.add(b.x<K.CX?'ArrowLeft':'ArrowRight')
          }
          if(g.m.stat(21)&&(s.ripe_time>track.guide||s.mode===1))nextKeys.add('Space')
        }
        for(const k of track.keySet)if(!nextKeys.has(k))track.press(k,false)
        for(const k of nextKeys)if(!track.keySet.has(k))track.press(k,true)
        track.next()
        track.seq++
        const balls=s.balls.filter(b=>b.mode===1&&b.y>280&&b.y<692&&b.x>72&&b.x<474)
        if(until==='strike'&&f>85&&s.hits>=4&&balls.length&&s.pot>0&&!s.fired)break
        if(until==='hot'&&s.heat>66&&s.fired&&balls.length>=1)break
        if(until==='garden'&&f>100&&Math.abs(s.posts[2].x-K.CX)>31&&balls.length&&g.m.stat(21))break
        if(until==='orbit'&&s.balls.some(b=>b.mode===3&&b.timer>.32&&b.timer<.4))break
        if(until==='twins'&&s.active>=3&&balls.length>=2&&new Set(balls.map(b=>Math.floor(b.x/114))).size>=2)break
        if(until==='jack'&&s.active>1&&g.view.headline?.label.includes('JACKPOT')&&g.view.headline.left<1.4&&balls.length)break
        if(until==='ring'&&s.note>=4&&s.active>1&&balls.length&&s.beat===0&&g.m.stat(21))break
        if(s.mode===2)break
      }
      return {frame:track.seq,balls:s.active,label:g.view.headline?.label,score:s.score,note:s.note,parts:s.parts.filter(Boolean).length,pot:s.pot}
    }
    return document.fonts.ready
  })
  await page.keyboard.press('Enter')
  await page.evaluate(async()=>{
    const room=new Image()
    room.src='../art/'+document.body.dataset.room+'.webp'
    await Promise.all([document.fonts.ready,room.decode()])
  })
  assert.equal(await page.evaluate(()=>window.transport.g.opened),'')
  return {page,errors}
}
