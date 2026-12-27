import {Machine, K, HZ, parts} from './machine.js'
import {serialize,inspect,Vault,catchUp,keys,download} from './storage.js'
import {TableView,loadArt,compact} from './table.js'
import {SoundDesk} from './sound.js'
import {HUD,$,set} from './hud.js'
import {Controls} from './input.js'
import {Panels} from './panels.js'
import {city,driveNames,seals} from './city.js'
import {lines} from './lines.js'

const defaults={
  mute:false,speech:90,effects:85,music:60,captions:true,
  reduce:matchMedia('(prefers-reduced-motion: reduce)').matches,flashes:!matchMedia('(prefers-reduced-motion: reduce)').matches,speed:1,
  coach:true,midnight:false
}
function prefs(vault) {
  const obj={...defaults}
  try{
    const old=JSON.parse(vault.get(keys.settings)||'{}')
    for(const key of Object.keys(defaults)){
      const v=old[key]
      if(typeof v==='boolean'&&typeof defaults[key]==='boolean')obj[key]=v
      if(['speech','effects','music'].includes(key)&&Number.isFinite(v)&&v>=0&&v<=100)obj[key]=v
    }
    if([.6,.8,1].includes(old.speed))obj.speed=old.speed
  }catch{/* Use accessible defaults. */}
  if(!vault.get(keys.chime))obj.midnight=false
  return obj
}
const randomSeed=()=>1+Math.floor(2147483600*Math.random())

export class Game{
  constructor(module,art){
    this.module=module
    this.vault=new Vault(module)
    this.options=prefs(this.vault)
    document.body.classList.toggle('midnight',this.options.midnight)
    document.body.classList.toggle('reduced',this.options.reduce)
    const save=this.vault.resume()
    this.m=save.machine||new Machine(module,randomSeed())
    this.started=!!save.machine
    this.opened=''
    this.audio=new SoundDesk(this.options,(line,on)=>this.hud.speech(line,on))
    this.view=new TableView($('table'),art,this.m,this.options)
    this.hud=new HUD(this)
    this.ui=new Panels(this)
    this.controls=new Controls(this)
    this.events=new Set()
    this.t0=performance.now()
    this.previous=this.t0
    this.lastSave=this.t0
    this.lastUI=0
    this.left=0
    this.needsUI=true
    this.clock=0
    this.narrator=0
    this.ui.bind()
    this.hud.update()
    this.view.render(0)
    $('loading').hidden=true
    this.register()
    if(save.machine){
      const summary=catchUp(this.m,save.stamp)
      this.ui.resume(summary,save.recovered)
      this.save()
    }else if(save.corrupt)this.ui.failedSave()
    if(!this.vault.ok)this.toast('Local storage is unavailable. Export your shift from the menu to keep it.',6500)
    if(this.m.s.mode===1)this.audio.cue('sky')
    requestAnimationFrame(t=>this.frame(t))
  }
  register(){
    let resizing
    const resize=()=>{
      clearTimeout(resizing)
      resizing=setTimeout(()=>{this.view.resize();this.hud.update()},85)
    }
    new ResizeObserver(resize).observe($('cabinet'))
    document.addEventListener('visibilitychange',()=>{
      if(document.hidden)this.sleep()
      else this.wake()
    })
    window.addEventListener('pagehide',()=>this.sleep())
    window.addEventListener('pageshow',()=>{if(!document.hidden)this.wake()})
    window.addEventListener('storage',e=>{
      if(e.key===keys.main&&e.newValue!==this.vault.last&&e.newValue&&this.started&&!this.conflict){
        this.conflict=true
        this.ui.conflict()
      }
    })
  }
  start(){
    if(this.started)return
    this.started=true
    this.say('welcome',true)
  }
  say(id,force=false) {
    if(!this.options.coach&&!force)return
    if(!force&&(this.events.has(id)||this.clock-this.narrator<3.3||this.audio.busy))return
    this.events.add(id)
    this.narrator=this.clock+lines[id].duration
    this.audio.speak(id,force)
  }
  blur(){
    if(!this.opened&&this.started&&!document.hidden&&this.m.s.active)this.ui.pause(true)
  }
  sleep(){
    if(this.asleep)return
    this.asleep=Date.now()
    this.controls.clear()
    this.save()
    this.audio.rest(true)
  }
  wake(){
    if(!this.asleep)return
    const start=this.asleep
    this.asleep=0
    this.previous=performance.now()
    this.audio.rest(false)
    if(!this.started||this.conflict)return
    const summary=catchUp(this.m,start)
    this.save()
    if(this.m.s.mode!==2){
      if(summary&&summary.elapsed>=20)this.ui.resume(summary)
      else if(!this.opened&&this.m.s.active)this.ui.pause(true)
    }
  }
  save(){
    if(!this.started||this.conflict||this.ui.blockSave)return
    this.vault.save(this.m)
    this.lastSave=performance.now()
  }
  settings(){
    this.vault.put(keys.settings,JSON.stringify(this.options))
    this.audio.mix()
    document.body.classList.toggle('midnight',this.options.midnight)
    document.body.classList.toggle('reduced',this.options.reduce)
    if(!this.options.captions)$('caption').hidden=true
    this.needsUI=true
  }
  restore(machine,backup=true){
    if(backup&&this.started)this.vault.backup(this.m)
    this.controls.clear()
    this.ui.blockSave=false
    this.conflict=false
    this.m=machine
    this.view.m=machine
    this.view.clear()
    this.audio.silence()
    this.hud.voicing=false
    $('speaker').classList.remove('talking')
    $('caption').hidden=true
    this.started=true
    this.events.clear()
    this.narrator=0
    this.left=0
    this.save()
    this.audio.cue(this.m.s.mode===1||this.m.s.mode===2?'sky':'sparks')
    this.ui.close()
    this.hud.update()
    this.view.render(0,true)
    if(this.m.s.mode===2)this.ui.ending(0)
  }
  reset(){
    const saved=this.started
    this.restore(new Machine(this.module,randomSeed()))
    this.started=false
    this.toast(saved?'New shift ready. The previous file is in Saves.':'New shift ready.')
  }
  toast(str,duration=2650){
    clearTimeout(this.toastTimer)
    const box=$('toast')
    box.textContent=str
    box.hidden=false
    if(this.opened)this.ui.flash(str)
    this.toastTimer=setTimeout(()=>box.hidden=true,duration)
  }
  signal(e){
    this.view.signal(e)
    this.audio.signal(e)
    const s=this.m.s,k=e.kind
    if(k===K.EV_SHOOT)this.needsUI=true
    else if(k===K.EV_SPLIT&&s.mode!==1)this.say('twins')
    else if(k===K.EV_BURN)this.say('hot')
    else if(k===K.EV_BUY){
      this.toast(parts[e.which].name+' fitted'+(e.value>1?' ×'+e.value:''))
      this.needsUI=true
      this.save()
    }
    else if(k===K.EV_MEDAL){this.toast(seals[e.which][0]+' seal earned · '+seals[e.which][2],5400);this.save()}
    else if(k===K.EV_READY){this.needsUI=true;this.save()}
    else if(k===K.EV_FINALE){
      this.save()
      this.ui.victory()
    }
    else if(k===K.EV_DISTRICT){
      this.events.clear()
      this.ui.district(e.value)
      this.save()
    }else if(k===K.EV_DRAIN)this.save()
    else if(k===K.EV_RING&&e.value===7)this.say('concert')
    if(this.started&&!this.opened&&!s.parts[0]){
      if(this.m.part(0,1)===0)this.say('apprentice')
      else if(s.hits===1)this.say('strike')
    }
  }
  eventsNow(){
    this.m.read(e=>this.signal(e))
    this.needsUI=true
  }
  act(code,x=0,y=0) {
    const ok=this.m.act(code,x,y)
    if(ok){
      if(code!==K.ACT_RELEASE)this.started=true
      this.eventsNow()
      this.save()
    }
    return ok
  }
  quickBuy(){
    const id=this.hud.quick
    if(id>=104)return
    if(this.m.part(id,1)!==0||id>=4&&id%12>=4&&!this.m.part(Math.floor(id/12),7))this.ui.shop(id)
    else if(this.act(K.ACT_BUY,id,1)){
      this.hud.quick=104
      this.hud.update()
    }
  }
  command(cmd){
    const m=this.m,s=m.s
    if(cmd==='mute'){
      this.options.mute=!this.options.mute
      this.settings()
      this.toast(this.options.mute?'Sound off':'Sound on')
      return
    }
    if(this.opened)return
    switch(cmd){
      case 'pause':this.ui.pause();break
      case 'help':this.ui.help();break
      case 'shop':this.ui.shop();break
      case 'log':this.ui.log();break
      case 'rig':this.ui.rig();break
      case 'quick':this.quickBuy();break
      case 'auto':
        if(s.parts[K.WINDER]&&s.mode!==1){
          this.act(K.ACT_AUTOMATIC,1-s.auto)
          this.toast(s.auto?'Clockwork engaged':'Manual control')
        }else this.toast(s.mode===1?'The final concert is played by hand.':'Fit Spring Winder to unlock clockwork')
        break
      case 'route':
        if(s.mode===1||s.mode===2){this.ui.log();break}
        this.act(K.ACT_ROUTE,(s.tactic+1)%(s.parts[K.ROUTER]?3:2))
        this.audio.sample('tap',.6)
        this.toast(['Cool · Bank the next pour','Hot · Grow your pot and risk the drain','Smart · One hot pass, then bank'][s.tactic],1750)
        break
      case 'cast':
        if(s.mode===3)this.ui.tables()
        else if(!this.act(K.ACT_CAST))this.ui.log()
        break
      default:return
    }
    this.needsUI=true
  }
  back(){this.ui.back()}
  frame(t){
    if(!this.asleep&&!document.hidden){
      const delta=Math.max(0,(t-this.previous)*.001)
      this.previous=t
      const dt=Math.min(delta,.1)
      this.controls.pad(t)
      if(!this.opened){
        if(this.started&&dt>0){
          this.left+=dt*HZ*this.options.speed
          const n=Math.floor(this.left)
          if(n>0){
            this.left-=n
            this.m.step(n,this.controls.mask())
            this.m.read(e=>this.signal(e))
          }
          this.clock+=dt
        }
      }else{
        if(this.ui.planning&&this.started){
          this.m.plan(dt)
          this.m.read(e=>this.signal(e))
        }
        this.ui.frame(t)
      }
      if(t-this.lastUI>=95||this.needsUI){
        this.hud.update()
        this.lastUI=t
        this.needsUI=false
      }
      if(!this.opened||this.opened==='victory'||t-this.lastPaint>130){
        const idle=!this.m.s.active&&this.m.s.pull===0
        if(!idle||t-this.lastPaint>=32||!this.lastPaint){
          if(!this.opened)this.view.pace(delta)
          this.view.render(Math.min(.15,(t-(this.lastPaint||t))/1000))
          this.lastPaint=t
        }
      }
      if(this.started&&t-this.lastSave>=6000)this.save()
    }
    requestAnimationFrame(frame=>this.frame(frame))
  }
}

async function boot(){
  const [module,art]=await Promise.all([Machine.load(),loadArt(),document.fonts.load('700 23px Barlow'),document.fonts.load('700 36px Cinzel')])
  return new Game(module,art)
}
boot().catch(error=>{
  console.error(error)
  $('loadingText').innerHTML='The cabinet couldn’t start. Check your connection and <a href="./">reload the game</a>.'
})
