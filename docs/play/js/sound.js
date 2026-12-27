import {K} from './machine.js'
import {lines} from './lines.js'
const file=id=>new URL('../../audio/'+id+'.mp3',import.meta.url).href
const effects=['flip','pull','kick','clank','ding','toll','tap','roll','steam']
const motion=['sparks','foundry']
const notes=[.70,.786,.882,1.048,1.177,1.398]

// Web Audio is armed by a genuine game gesture. A compressed audio element
// streams the longer cues, keeping decoded RAM for short, low-latency hits.
export class SoundDesk{
  constructor(options,onCaption){
    this.options=options
    this.onCaption=onCaption
    this.cache=new Map()
    this.last={}
    this.seq=0
    this.busy=false
    this.paused=false
    this.musicIndex=0
    this.generation=0
    this.wanted=motion[0]
    this.ready=false
    this.pool=new Set()
  }
  unlock(){
    if(this.ctx){
      if(this.ctx.state==='suspended'&&!this.paused)this.ctx.resume().catch(()=>{})
      if(this.song?.paused&&!this.paused&&!this.options.mute&&this.options.music)this.song.play().catch(()=>{})
      return
    }
    try{
      const Audio=window.AudioContext||window.webkitAudioContext
      if(!Audio)return
      const ctx=this.ctx=new Audio({latencyHint:'interactive'})
      const limit=ctx.createDynamicsCompressor()
      limit.threshold.value=-9
      limit.ratio.value=7
      limit.knee.value=7
      this.master=ctx.createGain()
      this.master.connect(limit).connect(ctx.destination)
      this.music=ctx.createGain()
      this.speech=ctx.createGain()
      this.fx=ctx.createGain()
      for(const bus of [this.music,this.speech,this.fx])bus.connect(this.master)
      this.song=document.createElement('audio')
      this.song.preload='none'
      this.song.addEventListener('ended',()=>{
        this.musicIndex=(this.musicIndex+1)%motion.length
        this.cue(this.concert?'sky':motion[this.musicIndex],true)
      })
      ctx.createMediaElementSource(this.song).connect(this.music)
      this.mix(true)
      ctx.resume().catch(()=>{})
      this.ready=true
      if(!this.options.mute){
        this.cue(this.wanted,true)
        for(const id of effects.concat(['welcome','strike','apprentice']))this.load(id).catch(()=>{})
      }
    }catch{this.ready=false}
  }
  load(id){
    if(!this.cache.has(id)){
      const promise=fetch(file(id)).then(r=>{if(!r.ok)throw Error(id);return r.arrayBuffer()}).then(b=>this.ctx.decodeAudioData(b))
      this.cache.set(id,promise)
    }
    return this.cache.get(id)
  }
  mix(now=false){
    if(!this.master)return
    const opts=this.options,ctx=this.ctx
    const fade=(node,value,length=.045)=>{
      if(now)node.gain.value=value
      else node.gain.setTargetAtTime(value,ctx.currentTime,length)
    }
    fade(this.master,opts.mute?0:.95)
    fade(this.fx,opts.effects/100*(this.busy?.44:.85))
    fade(this.music,opts.music/100*(this.busy?.15:this.concert?.72:.62),this.busy?.042:.32)
    fade(this.speech,opts.speech/100*.94)
    if(this.ready){
      if(opts.mute||!opts.music)this.song.pause()
      else if(!this.paused&&this.song.paused)this.cue(this.wanted,true)
    }
  }
  cue(id,force=false){
    if(!force&&this.wanted===id)return
    this.wanted=id
    this.concert=id==='sky'
    if(!this.ready||this.options.mute||!this.options.music||this.paused)return
    if(this.song.src!==file(id)){
      this.song.src=file(id)
      this.music.gain.value=.001
      this.music.gain.setTargetAtTime(this.options.music/100*(this.busy?.15:this.concert?.72:.62),this.ctx.currentTime,.47)
    }
    this.song.play().catch(()=>{})
  }
  rest(hidden){
    this.paused=hidden
    if(!this.ready)return
    if(hidden){this.song.pause();this.ctx.suspend().catch(()=>{})}
    else{
      this.ctx.resume().catch(()=>{})
      if(!this.options.mute&&this.options.music)this.cue(this.wanted,true)
    }
  }
  sample(id,amp=1,rate=1,pan=0,delay=0){
    if(!this.ready||this.options.mute||this.paused||!this.options.effects||this.pool.size>26)return
    const now=this.ctx.currentTime
    if(!delay&&this.last[id]!==undefined&&now-this.last[id]<(id==='flip'?.038:.048))return
    this.last[id]=now
    const ctx=this.ctx
    this.load(id).then(buffer=>{
      if(this.paused||ctx.currentTime-now>.29)return
      const src=ctx.createBufferSource(),g=ctx.createGain()
      src.buffer=buffer
      src.playbackRate.value=rate
      g.gain.value=amp
      src.connect(g)
      if(ctx.createStereoPanner){
        const pos=ctx.createStereoPanner()
        pos.pan.value=Math.min(.72,Math.max(-.72,pan))
        g.connect(pos).connect(this.fx)
      }else g.connect(this.fx)
      this.pool.add(src)
      src.onended=()=>this.pool.delete(src)
      src.start(ctx.currentTime+delay)
    }).catch(()=>{})
  }
  ring(i,amp=.68,delay=0){
    this.sample('ding',amp,notes[i%6],(i-2.5)*.13,delay)
  }
  signal(e){
    const {kind:k,x,which:i}=e,pan=(x-276)/425
    switch(k){
      case K.EV_SHOOT:this.sample('kick',.94,.86,.5);this.sample('roll',.6,1.2,.42,.04);break
      case K.EV_FLIP:if(i<2)this.sample('flip',.76,.91+i*.12,pan);else this.sample('tap',.44,1.23,pan);break
      case K.EV_BUMP:this.sample('clank',.64,1.06-i*.065,pan);this.sample('ding',.43,notes[[2,4,1,0,3,5,1][i]],pan,.024);break
      case K.EV_SLING:this.sample('kick',.55,1.29,pan);break
      case K.EV_BELL:this.ring(i,.54);break
      case K.EV_MAGNET:this.sample('roll',.56,1.13,pan);break
      case K.EV_COIL:this.sample('tap',.47,1.15,pan);this.ring(3,.51,.05);break
      case K.EV_BURN:this.sample('steam',.42,1.75,0);this.sample('clank',.75,1.43);break
      case K.EV_POUR:this.sample('toll',.6,1.51);this.sample('steam',.38,1.34,0,.05);break
      case K.EV_JACK:this.sample('toll',.56,1.8);this.ring(5,.64,.14);break
      case K.EV_SPLIT:this.sample('pull',.53,1.3);this.ring(2,.8,.1);this.ring(4,.9,.23);break
      case K.EV_REMIX:this.ring(i,.78);this.ring((i+2)%6,.62,.12);break
      case K.EV_NUDGE:this.sample('flip',.69,.66,pan);break
      case K.EV_SAVE:case K.EV_POST:this.sample('kick',.91,.87);this.ring(0,.42,.06);break
      case K.EV_DRAIN:this.sample('roll',.82,.78);break
      case K.EV_HAMMER:this.sample('clank',.3,.72,-.42);break
      case K.EV_BUY:this.sample('tap',.72);this.ring(3,.8,.13);break
      case K.EV_DISTRICT:this.sample('toll',.9,.84+i*.046);break
      case K.EV_RING:this.ring(i,1);this.sample('toll',.54,notes[i],pan,.027);break
      case K.EV_FINALE:for(let j=0;j<6;j++)this.ring(j,.78,.22+j*.24);break
      case K.EV_SKILL:case K.EV_COMBO:case K.EV_ORDER:case K.EV_MEDAL:this.ring(5,.65);break
      case K.EV_CRADLE:case K.EV_CLASH:this.sample('tap',.68,1.4,pan);break
    }
  }
  silence(){
    this.generation++
    this.voice?.stop()
    this.voice=null
    this.busy=false
    this.mix()
    clearTimeout(this.captionTimer)
  }
  async speak(id,force=false){
    const line=lines[id]
    if(!line||this.busy&&!force)return false
    this.silence()
    const count=++this.generation
    const duration=line.duration
    this.onCaption?.(line,true)
    const done=()=>{
      if(this.generation!==count)return
      this.busy=false
      this.voice=null
      this.mix()
      this.onCaption?.(line,false)
    }
    if(!this.ready||this.options.mute||!this.options.speech){
      this.captionTimer=setTimeout(done,duration*1000)
      return true
    }
    this.busy=true
    this.mix()
    try{
      const buffer=await this.load(id)
      if(count!==this.generation)return false
      const ctx=this.ctx
      const src=this.voice=ctx.createBufferSource()
      src.buffer=buffer
      const band=ctx.createBiquadFilter()
      band.type='highpass'
      band.frequency.value=line.speaker==='Orrin'?87:225
      const hi=ctx.createBiquadFilter()
      hi.type='lowpass'
      hi.frequency.value=line.speaker==='Orrin'?4700:5650
      const horn=ctx.createBiquadFilter()
      horn.type='peaking';horn.frequency.value=1440;horn.gain.value=2.2
      src.connect(band).connect(hi).connect(horn).connect(this.speech)
      const echo=ctx.createDelay(.4),back=ctx.createGain()
      echo.delayTime.value=line.speaker==='Orrin'?.125:.064
      back.gain.value=line.speaker==='Orrin'?.18:.11
      horn.connect(echo).connect(back).connect(this.speech)
      src.onended=done
      src.start()
    }catch{this.captionTimer=setTimeout(done,duration*1000)}
    return true
  }
}
