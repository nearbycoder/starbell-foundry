// A collection of test players. The only inputs to the game are public actions
// and timed button presses. These do not need access to writable wasm memory.
import { readFileSync } from 'node:fs'
import { Machine,K } from '../docs/play/js/machine.js'
export const module=await WebAssembly.compile(readFileSync(new URL('../docs/play/game.wasm',import.meta.url)))
export const newGame=(seed=9297)=>new Machine(module,seed)
const presets = {
  steam:[36,37,38,39,1,2,3,5,7,8,6,43,40,42,4,9,10,11,45,46,47],
  heat:[12,13,15,16,17,14,19,18,22,20,23,60,61,62,63,64,65,66,67,68,69,70,71],
  bank:[24,25,26,27,28,29,30,31,32,33,34,35,72,73,74,75,76,77,78,79,80,81,82,83],
  loop:[48,49,50,52,51,53,54,55,56,57,58,59,84,85,86,87,88,89,90,91,92,93,94,95]
}
export const strategies=Object.keys(presets)
export class Pilot{
  constructor(game,strategy='bank',options={}) {
    this.m=game
    this.s=game.s
    this.strategy=strategy
    this.options=options
    this.elapsed=0
    this.buys=[]
    this.stops=[]
    this.hand=0
    this.rng=(game.s.seed+99871)>>>0
    this.frame=0
    this.sticky=0
    this.duration=0
    this.nextPurchase=0
    this.spring=.4
    this.launched=0
    this.previous=0
    const preferences={
      steam:[3,0,5],bank:[2,6,7],heat:[1,5,7],loop:[4,7,6]
    }[strategy]
    this.order=Array.from(new Set([0,...presets[strategy],...presets.steam,...presets.heat,...presets.loop,...presets.bank,...Array.from({length:96},(_,i)=>i)])).filter(p=>p%12<4||preferences.includes(Math.floor(p/12)))
  }
  random(){
    this.rng=(Math.imul(this.rng,1664525)+1013904223)>>>0
    return this.rng/4294967296
  }
  purchase() {
    if(this.options.noBuy || this.elapsed<this.nextPurchase)return
    this.nextPurchase=this.elapsed+(this.options.novice?7:1)
    let want
    for(const part of this.order){
      if(this.s.parts[part])continue
      const need=this.m.part(part,1)
      if(need===0) {want=part;break}
      if(need===4 && this.m.part(part) < Math.max(80,this.s.ingots*1.65))break
    }
    if(want===undefined)return
    if(this.m.act(K.ACT_BUY,want)){
      this.buys.push({id:want,t:this.elapsed})
      this.nextPurchase=this.elapsed+(this.options.novice?17:3)
    }
  }
  // Simple, somewhat fallible reflexes. No access to future trajectories.
  input(){
    const {s,m}=this
    const operator=this.strategy==='steam'&&s.parts[K.PAWLS]&&s.mode!==1
    let keys=0
    if(s.mode===2)return 0
    if(!s.active){
      if(operator&&!s.parked)return 0
      if(this.launched!==s.launches+1){
        this.launched=s.launches+1
        this.spring=[.35,.02,.67,.57,.8,.42,.24][(s.launches+s.seed)%7]
      }
      return s.pull<this.spring?4:0
    }
    if(operator)return 0
    if(this.options.passive)return 0
    if(this.options.novice){
      this.frame++
      if(this.duration>0){this.duration--;return this.sticky}
      // Occasional double flips. Only reacts every ~200 ms, late or missed taps.
      if(this.frame%6!==0)return 0
      let key=0
      if(s.mode===1){
        if(s.cue>3.4&&this.random()<.32)key=4
      }else if(s.ripe_time>1.5&&this.random()<.09)key=4
      if(!key&&this.random()<.63){
        for(const b of s.balls){
          if(b.mode!==1||b.y<661||b.vy<0)continue
          key=this.random()<.48?3:(b.x<K.CX?1:2)
        }
      }
      this.sticky=key
      this.duration=key?(3+Math.floor(this.random()*5)):0
      return key
    }
    if(s.mode===1){
      if(s.cue>2.5&&!s.call)keys=4
    }else{
      const heat=this.strategy==='heat'&&s.fired<(s.heat>=55?2:1)
      if((s.tactic===1)!==heat || s.tactic===2)m.act(K.ACT_ROUTE,heat?1:0)
      if(s.ripe_time>.48&&s.forge_time<=0)keys=4
    }
    for(const ball of s.balls){
      if(ball.mode===5||ball.mode===6){if(ball.timer<.45)keys|=ball.mode===5?1:2}
      if(ball.mode!==1||ball.vy<0)continue
      const {x,y}=ball
      if(y>705+this.hand%29&&y<809)keys|=x<K.CX?1:2
      if(y>780&&y<840&&Math.abs(x-K.CX)<40&&s.nudge===0)keys|=x<K.CX?8:16
      if(this.strategy==='loop'&&s.nudge===0&&y>315&&y<566)keys|=x<K.CX?8:16
    }
    if(!(this.previous&3)&&(keys&3))this.hand+=13
    keys&=~(this.previous&keys&4)
    this.previous=keys
    return keys
  }
  advance(frames=1) {
    for(let i=0;i<frames;i++){
      const {m,s}=this
      this.purchase()
      if(!this.options.noCast&&s.mode===0&&m.stat(2)){
        this.stops.push({id:s.district,time:this.elapsed,net:s.progress,pours:s.poured,count:this.buys.length})
        if(!m.act(K.ACT_CAST))throw Error('Cast rejected')
        if(s.mode===0 && this.options.fit!==false){
          m.act(K.ACT_DRIVE,({bank:0,heat:1,steam:2,loop:3})[this.strategy])
        }
      }
      m.step(8,this.input())
      this.elapsed+=1/30
    }
  }
  run(until,max=3600) {
    while(!until(this.s,this) && this.elapsed<max)this.advance()
    if(!until(this.s,this))throw new Error('Timed out at '+this.elapsed+' on '+this.s.district+' with '+this.s.progress+' and '+this.s.poured+' pours in mode '+this.s.mode)
    return this
  }
}
