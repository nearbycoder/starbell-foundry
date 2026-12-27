import {machinery,wirework} from './machinery.js'
import {K} from './machine.js'
import {TAU,PI,gold,copper,steel,brass,line,radial,style,path,disk,box,dash,arc,local,star,text,shadow,glow,turn,ring,bolt,jewel,gear,piece,engrave,leaves,surface,limit,mix} from './metal.js'
import {district,scheme} from './inlays.js'
import {paintBed} from './bed.js'
import {castingSet,iris} from './castings.js'

export const compact=n=>n<1e4?Math.floor(n).toLocaleString('en-US'):n<1e6?(Math.floor(n/100)/10)+'k':n<1e9?(Math.floor(n/1e5)/10)+'m':(Math.floor(n/1e8)/10)+'b'
export const artPath=name=>new URL('../../art/'+name+'.webp',import.meta.url).href
async function art(name){
  const i=new Image()
  i.decoding='async'
  i.src=artPath(name)
  await i.decode()
  return [name,i]
}
export const loadArt=async()=>Object.fromEntries(await Promise.all(['enamel','reliefs'].map(art)))

const INK='#061b20',MINT='#83ffe6',GOLD='#ffcb77',IVORY='#fff2c0',FIRE='#ff8538'
const labels=['EXTRA HEAT','MAGNET','SPLITTER']
const captions=['TIDE','FIRE','DRIVE','ORBIT']
const glints=['#ffe08e','#65ffe5','#ffe08e','#ff9063','#9cffea','#ffffc3']
const TWELVE=PI*1.5
const signalWords={
  [K.EV_SAVE]:'STAR SAVED',[K.EV_SKILL]:'SKILL SHOT',[K.EV_COMBO]:'TRIAD',
  [K.EV_MAGNET]:'ORBIT',[K.EV_CHORD]:'HARMONY',[K.EV_ORDER]:'ORDER FILLED',
  [K.EV_POST]:'CAUGHT',[K.EV_MEDAL]:'SEAL EARNED',[K.EV_READY]:'BELL READY'
}
export class TableView {
  constructor(canvas,images,machine,prefs){
    this.canvas=canvas
    this.c=canvas.getContext('2d',{alpha:true})
    this.art=images
    this.m=machine
    this.options=prefs
    this.time=0
    this.shake=0
    this.frame=0
    this.swirl=0
    this.pixelLimit=2
    this.windowTime=this.windowFrames=this.lateFrames=this.smoothTime=0
    this.clear()
    this.resize()
  }
  clear(){
    this.particles=[]
    this.points=[]
    this.headline=null
    this.trails=[[],[],[],[]]
    this.moldMotion=0
    this.hits=[0,0]
    this.bedKey=''
  }
  // Judge actual cadence during a shot, ignoring pauses and isolated stalls.
  // Adapt only the drawing buffer. The glass, inputs and simulation stay put.
  pace(dt){
    if(!this.m.s.active){
      this.windowTime=this.windowFrames=this.lateFrames=0
      if(this.pixelLimit<2&&this.smoothTime>=10){
        this.pixelLimit=2
        this.smoothTime=0
        this.resize(true)
      }
      return
    }
    if(dt<=0||dt>.25)return
    this.windowTime+=Math.min(dt,.125)
    this.windowFrames++
    if(dt>.038)this.lateFrames++
    if(this.windowTime<1.25)return
    const fps=this.windowFrames/this.windowTime
    const slow=fps<33&&this.lateFrames>=this.windowFrames*.10
    this.smoothTime=fps>=54?this.smoothTime+this.windowTime:0
    this.windowTime=this.windowFrames=this.lateFrames=0
    if(!slow||this.scale<=.75)return
    this.pixelLimit=this.scale>1 ? (fps<19 ? .875 : 1) : .75
    this.resize(true)
  }
  resize(adapting=false){
    const rect=this.canvas.getBoundingClientRect()
    if(!rect.width)return
    const W=600,H=960
    // Keep backing textures below 1.53 Mpx on dense touch displays.
    // The cached die castings share this scale. A resize inside the same
    // eighth-step only changes the CSS size, so keep the existing buffers.
    const cap=matchMedia('(pointer:coarse)').matches?1.625:2
    const scale=Math.min(this.pixelLimit,limit(Math.round(rect.width/600*(window.devicePixelRatio||1)*1.16*8)/8,1,cap))
    if(this.scale===scale&&this.bits)return
    const downsample=adapting&&this.bedKey&&this.floor&&scale<this.scale
    this.scale=scale
    this.canvas.width=Math.round(W*this.scale)
    this.canvas.height=Math.round(H*this.scale)
    this.c.setTransform(this.scale,0,0,this.scale,0,0)
    this.c.lineCap='round'
    this.c.lineJoin='round'
    if(downsample){
      // A one-pass copy avoids remaking the brass and enamel mid-shot.
      const bg=surface(W,H,scale)
      bg.drawImage(this.floor,0,0,W,H)
      this.floor=bg.canvas
    }else{
      this.bedKey=''
      this.bits=castingSet(this.art.reliefs,this.scale)
    }
    if(!adapting)this.render(0,true)
  }
  burst(x,y,color,power=1,count=12,kind=0){
    if(this.options.reduce)return
    const n=this.options.flashes?count:Math.ceil(count*.34)
    for(let i=0;i<n;i++){
      const angle=Math.random()*TAU
      const speed=(Math.random()*232+85)*power
      const life=(.22+Math.random()*.41)*(kind===1?1.4:1)
      if(this.particles.length>168)this.particles.shift()
      this.particles.push({x,y,vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed-70*power,duration:life,left:life,color,kind,size:1.2+Math.random()*2.5})
    }
  }
  title(label,color=IVORY,priority=1,duration=1.1) {
    if(this.headline && this.headline.left>.4 && this.headline.priority>priority)return
    this.headline={label,color,left:duration,duration,priority}
  }
  signal(e){
    const {kind:k,x,y,value:v,which:i}=e
    const s=this.m.s
    let caption,color=GOLD
    if(k===K.EV_BUMP){
      const tint=glints[i]||GOLD
      this.burst(x,y,tint,1,11)
      if(v>0)caption='+'+compact(v)
      color=tint
    }else if(k===K.EV_COIL||k===K.EV_SKILL||k===K.EV_PRIZE){
      caption='+'+compact(v)
      this.burst(x,y,MINT,.85,11)
      if(k===K.EV_SKILL)this.title('SKILL SHOT',GOLD)
    }else if(k===K.EV_FLIP){
      if(i>1){this.burst(x,y,MINT,.65,6);this.hits[i-2]=.14}
    }else if(k===K.EV_SLING||k===K.EV_CLASH){
      this.burst(x,y,IVORY,.65,8)
    }else if(k===K.EV_BELL){
      this.burst(x,y,IVORY,.7,7)
      if(v>0&&i!==6)caption='+'+compact(v)
    }else if(k===K.EV_POUR||k===K.EV_BURN){
      const cool=k===K.EV_POUR
      this.burst(x,y,cool?MINT:FIRE,1,18,1)
      this.burst(x,y,IVORY,1,28)
      this.moldMotion=.7
      this.title(cool?(i===999?'PERFECT ':'POUR ')+'+'+compact(v):'HOT PASS',cool?MINT:GOLD,2)
    }else if(k===K.EV_NUDGE){
      this.shake=.12
      this.direction=e.value||1
    }else if(k===K.EV_SPLIT||k===K.EV_JACK||k===K.EV_FINALE){
      this.title(k===K.EV_SPLIT?'MULTIBALL':k===K.EV_JACK?'JACKPOT  +'+compact(v):'DAYBREAK',IVORY,4,1.6)
      this.burst(x,y,GOLD,1.35,40)
      this.burst(276,483,MINT,1.7,24)
    }else if(k===K.EV_RING){
      this.title('BELL '+(i+1)+'   ·   '+v+' / 13',IVORY,2)
      this.burst(x,y,IVORY,1.34,28)
    }else if(k===K.EV_DUCT&&i===1){
      this.burst(x,y,'#ff8b35',1,15)
      caption='FLARE'
    }else if(k===K.EV_CRADLE){
      caption='RELEASE'
    }else if(k===K.EV_DRIVE&&i<3){
      this.title(['HIGH TIDE','IGNITION','FLYWHEEL'][i],MINT,2)
    }else if(k===K.EV_HAMMER){
      this.burst(86,823,GOLD,.23,6)
      if(v>0){caption='+'+compact(v);color=GOLD}
    }else if(k===K.EV_REMIX){
      this.title(['HIGH TIDE','BACKDRAFT','LOOKING GLASS','NIGHT EXPRESS','ECLIPSE','CHANGE RINGING'][i],MINT,2)
      this.burst(x,y,MINT,.8,9)
    }else if(k===K.EV_DRAIN){
      this.title('STAR RETURNED',GOLD,1,.9)
    }else if(k===K.EV_MAGNET&&i===1){
      this.swirl=.54
    }else if(signalWords[k]){
      this.title(signalWords[k],k===K.EV_SAVE?MINT:IVORY,k===K.EV_READY?5:1)
    }
    if(caption){
      if(this.points.length>=8)this.points.shift()
      const gx=k===K.EV_HAMMER?84:limit(x,65,473),gy=k===K.EV_HAMMER?786:y-15
      for(const p of this.points)if(Math.hypot(p.x-gx,p.y-gy)<30)p.left=Math.min(.32,p.left)
      this.points.push({label:caption,x:gx,y:gy,color,left:.65})
    }
    if(s.mode===2)this.shake=0
  }
  glowWires(c,s,t,hot){
    const tint=hot?FIRE:MINT
    if(s.ripe_time>0||s.mode===1){
      c.save()
      c.setLineDash([7,19])
      c.lineDashOffset=t*80
      for(const dir of [-1,1]){
        local(c,276,0,0,dir,1)
        path(c,'M33 163 C137 176 164 317 121 367 S19 457 10 506',null,tint+'9d',2.5)
        c.restore()
      }
      c.restore()
    }
    const accent=scheme(district(s),this.options.midnight)[4]
    const L=14
    for(let i=0;i<L;i++){
      const a=(i+.5)/L*PI,x=276+211*Math.cos(a),y=238-169*Math.sin(a)
      const on=Math.floor(t*6)%L===i
      disk(c,x,y,on?3.7:2.6,on?IVORY:accent+'a8')
      if(on)glow(c,x,y,19,accent,.68)
    }
    const orbits=s.balls.some(b=>b.mode===3)
    if(orbits){
      c.save()
      c.lineDashOffset=-t*200
      c.setLineDash([13,15])
      path(c,'M65 431 V238 C65 144 159 69 276 69 C393 69 487 144 487 238 V431',null,'#48ffe6bb',4)
      c.restore()
    }
  }
  dial(c,s,t,hot){
    const concert=s.mode===1||s.mode===2
    const n=concert?13:this.m.stat(4),lit=concert?s.note:s.stars
    local(c,276,536)
    // Two independent, graduated instruments. Split charge outside, heat within.
    for(let i=0;i<n;i++){
      const a=.69*PI+i*(1.62*PI/n)
      arc(c,0,0,80,a,a+1.62*PI/n-.094,i<lit?MINT:'#1b5050',8)
      arc(c,0,0,78,a,a+1.62*PI/n-.094,i<lit?'#e2ffec':'#316662',1.2)
    }
    const hotMeter=concert?Math.min(1,s.cue/2.4):s.heat/100
    arc(c,0,0,58,PI*.78,PI*2.22,'#3b3226',4)
    if(hotMeter>0.003)arc(c,0,0,58,PI*.78,PI*(.78+1.44*hotMeter),concert?MINT:hotMeter>.7?'#ff7135':'#ffb34b',5)
    if(s.mode===1||s.mode===2){
      text(c,'CONCERT',0,-25,14,IVORY,{space:1})
      text(c,Math.min(s.note,13)+' / 13',0,3,31,MINT)
      text(c,s.mode===2?'DAWN':'NOTES',0,32,14,IVORY,{space:2})
    }else{
      text(c,s.surge>0?'SURGE':'CHAIN',0,-28,14,s.surge>0?'#ffba58':'#dbca95',{space:1.7})
      text(c,'×'+Math.max(1,s.chain),0,1,38,s.chain>4?GOLD:IVORY,{max:94})
      text(c,Math.floor(s.heat)+'°',0,34,19,hotMeter>.7?'#ff9857':GOLD)
    }
    // The splitter count sits on a recessed brass tab at 6 o'clock.
    box(c,-41,65,82,29,13,INK,'#ac854a',1.8)
    star(c,-25,79,7.6,MINT)
    text(c,concert?(s.mode===2?'DAWN':'No. '+(1+this.m.stat(8))):s.stars+' / '+n,8,79,18,MINT,{max:49})
    c.restore()
    const banner=this.headline
    if(banner){
      const a=limit(Math.min(banner.left*6,(banner.duration-banner.left)*9),0,1)
      local(c,276,668,0,1,.85+.15*a)
      c.globalAlpha=a
      const tone=banner.color
      path(c,'M-145 0 L-117 -21 H117 L145 0 L117 21 H-117Z',line(c,-141,0,141,0,['#242620','#0b1c1cff','#201c0e']),tone,2)
      star(c,-119,0,7,tone)
      star(c,119,0,7,tone)
      text(c,banner.label,0,1,23,tone,{max:210,space:1})
      c.restore()
    }else if(s.mode===1){
      text(c,this.m.stat(21)?'RING NOW':'AIM FOR '+(1+this.m.stat(8)),276,684,20,MINT,{outline:4,space:2})
    }else if(s.bells>0){
      const label=captions[s.drive]
      text(c,label,276,677,16,'#efd39b',{space:2.8,outline:3})
      const n=s.drive===2?4:3
      const filled=[s.bank_run,s.fired,s.tension,s.tension][s.drive]
      for(let i=0;i<n;i++){
        const x=276+16*(i-(n-1)/2)
        star(c,x,695,5,filled>i?MINT:'#5b867d')
      }
    }else{
      for(let i=0;i<3;i++)star(c,276+(i-1)*25,677,i===1?11:6,(s.runes&(1<<i))?IVORY:'#bc995b')
    }
  }
  mold(c,s,t,hot){
    const ready=s.marks>=this.m.stat(3)&&s.mode!==1&&s.mode!==2
    const n=this.m.stat(3), light=hot?FIRE:MINT
    const pulse=.5+Math.sin(t*5)*.5
    if(ready||this.moldMotion>0){
      glow(c,276,143,128,light,.32+pulse*.23)
      const r=this.m.stat(16)
      arc(c,276,143,r,0,TAU,light+'bf',3.5)
      local(c,276,143,t*.87)
      for(let i=0;i<4;i++)arc(c,0,0,r+5,i*PI*.5,i*PI*.5+.25,IVORY,2)
      c.restore()
    }
    local(c,276,143,this.options.reduce?0:Math.sin(t*19)*this.moldMotion*.11)
    this.bits.mold(c,0,0,1+this.moldMotion*.045)
    if(ready){
      glow(c,0,34,44,light,.48)
      path(c,'M-35 35 Q0 20 35 35 Q0 47 -35 35',light)
      star(c,0,30,11+pulse*4,'#ffffee')
    }
    c.restore()
    if(s.mode===1||s.mode===2){
      for(let i=0;i<6;i++)jewel(c,276+(i-2.5)*17,211-1.3*(i-2.5)**2,5.6,GOLD,i===this.m.stat(8))
      return
    }
    const crowded=s.posts[2].y<306&&s.mode!==1&&s.mode!==2
    for(let i=0;i<n;i++){
      const j=(i-(n-1)/2)
      jewel(c,276+j*23,212-j*j*4,6.7,light,i<s.marks)
    }
    if(s.mode===0||s.mode===3){
      let label=ready?(hot?'HOT':'POUR')+'  '+compact(this.m.stat(7)):'MOLD'
      text(c,label,276,crowded?81:235,ready?17:15,ready?light:'#ffc775',{space:ready?.9:2.4,max:112,outline:4})
    }
  }
  post(c,s,p,i,t,note){
    const {x,y,kind:k}=p
    const scale=p.r/[35,35,38,24,18,38][k]
    const q=this.options.reduce?0:limit(p.lit/.38,0,1)
    const tone=iris[k]
    const active=k===5&&note===i||k===4&&s.district===5&&this.m.stat(25)&&this.m.stat(27)===i-5
    const beater=k<3&&s.parts[K.BEATER]&&i===s.lane&&s.mode!==1&&s.mode!==2
    const marked=k<3&&(s.runes&(1<<i))
    const rang=k===4&&(s.pair&(1<<(i-5)))
    if(p.lit||active||beater||marked||rang){
      const tint=active||beater?IVORY:(rang?MINT:tone)
      glow(c,x,y,p.r+36,tint,(active||beater)?.72:.36)
      disk(c,x,y,p.r+11,null,tint,active||beater?4:2)
      if(q>.2&&this.options.flashes)disk(c,x,y,p.r+13+16*(1-q),null,tint+'80',1.5)
    }
    this.bits.bases[k](c,x,y,scale)
    this.bits.caps[k](c,x,y-4-q*3,scale*(1+.066*q))
    if(active||beater) {
      const u=5*Math.sin(t*4)
      star(c,x,y-p.r-24-u,13,IVORY,4,.3,-PI/2,'#9f5d1d')
      star(c,x,y-p.r-24-u,7,'#ffffff')
      arc(c,x,y,p.r+16,t*3,t*3+PI*.6,MINT,3)
    }
    if(k<3&&s.rigs[i]){
      const type=s.rigs[i]
      const col=[GOLD,FIRE,MINT,'#ffe580'][type]
      local(c,x,y+p.r)
      disk(c,0,0,14,INK,'#eeac55',2)
      if(type===1)path(c,'M0 -10 Q11 0 5 6 Q1 11 -6 5 Q-11 -1 -4 -5 L-3 0 Q2 -4 0 -10',col)
      else if(type===2)path(c,'M-6 -6 V1 A6 6 0 0 0 6 1 V-6',null,col,4)
      else{star(c,-4,-2,6,col);star(c,4,3,6,col)}
      c.restore()
    }
    if(k===5){
      box(c,x-12,y+19,24,23,7,active?IVORY:INK,GOLD,1.5)
      text(c,i+1,x,y+30,16,active?INK:IVORY)
    }
  }
  arms(c,s,t){
    const auto=this.m.stat(28)&&s.parts[K.PAWLS]
    const idx=(auto?2:0)+s.parts[K.LONG_BATS]
    for(let i=0;i<2;i++){
      const dir=i?-1:1, x=i?K.RIGHT_AXLE:K.LEFT_AXLE
      local(c,x,K.AXLE_Y,0,dir,1)
      if(auto){
        const a=s.angles[i]
        const dx=-46+a*39
        engrave(c,-68,57,dx,6,9,steel)
        engrave(c,-70,59,dx*.67-29,31,18,copper)
        jewel(c,-69,58,6,MINT)
      }
      local(c,0,0,s.angles[i]*1.23)
      this.bits.iron(c,0,0,.87)
      c.restore()
      c.rotate(.445-.918*s.angles[i])
      if(this.hits[i]>0)glow(c,63,0,81,MINT,this.hits[i]*2)
      this.bits.bat[idx](c,0,0)
      c.restore()
    }
    if(s.post_time>0){
      this.bits.iron(c,276,870,.66)
      jewel(c,276,866,16,MINT)
      star(c,276,863,11,IVORY)
    }
    if(s.saves>0&&s.active){
      const pulse=.6+.2*Math.sin(t*6)
      const v=limit(s.saves*2,0,1)
      c.save()
      c.globalAlpha=v
      arc(c,276,793,71,.27*PI,.73*PI,'#2ce8d2',3)
      glow(c,276,853,44,MINT,pulse*.32)
      text(c,'SAVE '+Math.ceil(s.saves),276,845,15,MINT,{outline:4,space:1.6})
      c.restore()
    }
    for(let i=0;i<s.balls.length;i++){
      const b=s.balls[i]
      if(b.mode!==5&&b.mode!==6)continue
      const angle=this.m.aim(i)
      local(c,b.x,b.y,angle)
      c.setLineDash([3,12])
      dash(c,0,-28,0,-139,MINT,3)
      c.setLineDash([])
      star(c,0,-145,8,MINT)
      c.restore()
    }
  }
  plunger(c,s,t){
    const pull=s.pull
    const w=this.m.stat(13)
    const x=552,base=800+40*pull
    const slotY=n=>277+418*n
    const filled=slotY(pull)
    box(c,545,slotY(.68-w/2),14,418*w,5,line(c,545,0,559,0,['#81511b','#f7c256','#896329']))
    if(pull>0){
      box(c,545,277,14,Math.max(2,filled-277),6,MINT)
      box(c,536,filled-3,32,6,3,IVORY,'#7f712a',1)
      if(Math.abs(pull-.68)<w*.5)glow(c,x,filled,48,'#ffc967',.61)
    }
    for(let i=0;i<12;i++){
      const a=mix(base+20,870,i/12),b=mix(base+20,870,(i+1)/12)
      engrave(c,x-13,a,x+13,b,4.5,steel)
    }
    this.bits.spring(c,x,base)
    if(!s.active){
      this.bits.ball[0](c,x,base-36,1+.047*Math.sin(t*4))
      for(let i=0;i<3;i++){
        const y=725+i*13+Math.sin(t*4)*3
        path(c,'M545 '+y+' l7 7 7 -7',null,'#fff5bb',2.5)
      }
    }
  }
  marble(c,b,i,s,t){
    const trail=this.trails[i],live=b.mode!==0&&b.mode!==4
    if(!live){trail.length=0;return}
    const x=b.x,y=b.y
    const blue=i%2===1, tint=blue?MINT:'#ff9a29'
    const airborne=b.mode===7||b.mode===8||b.mode===3
    const recent=trail.at(-1)
    if(recent&&Math.hypot(x-recent.x,y-recent.y)>140)trail.length=0
    if(!this.options.reduce){
      if(!recent||Math.hypot(x-recent.x,y-recent.y)>2)trail.push({x,y,t:this.time})
      while(trail[0]&&this.time-trail[0].t>.19)trail.shift()
      if(trail.length>1){
        c.save()
        c.globalCompositeOperation='lighter'
        for(let j=1;j<trail.length;j++){
          const v=j/trail.length,p=trail[j-1],q=trail[j]
          c.globalAlpha=.52*v
          dash(c,p.x,p.y,q.x,q.y,tint,2+13*v)
          c.globalAlpha=.88*v
          dash(c,p.x,p.y,q.x,q.y,blue?'#d4ffff':'#ffdf84',.7+5*v)
        }
        c.restore()
        if(this.frame%3===0)this.burst(x,y,tint,.25,1)
      }
    }
    disk(c,x+4,y+(airborne?18:7),13,'#00090c8e')
    this.bits.ball[blue?1:0](c,x,y,airborne?1.14:1)
    if(!this.options.reduce)star(c,x,y,18+3*Math.sin(t*12),'#fffad7bf',4,.16,t*2.1)
  }
  stepEffects(c,dt){
    for(const p of this.particles){
      p.left-=dt
      if(p.left<=0)continue
      const u=p.left/p.duration
      p.x+=p.vx*dt
      p.y+=p.vy*dt
      p.vx*=1-dt*2.25
      p.vy+=(p.kind===1?-40:370)*dt
      c.globalAlpha=(p.kind===1?.19:.88)*u
      if(p.kind===1)glow(c,p.x,p.y,p.size*7*(2-u),'#ffebc5')
      else dash(c,p.x,p.y,p.x-p.vx*.033,p.y-p.vy*.033,p.color,p.size*u)
    }
    this.particles=this.particles.filter(p=>p.left>0)
    for(const p of this.points){
      p.left-=dt
      if(p.left<=0)continue
      c.globalAlpha=limit(p.left*4,0,1)
      text(c,p.label,p.x,p.y-(this.options.reduce?21:(.65-p.left)*75),p.label.length>6?15:22,p.color,{outline:4})
    }
    this.points=this.points.filter(p=>p.left>0)
    c.globalAlpha=1
  }
  render(dt,still=false){
    if(!this.bits)return
    const c=this.c,s=this.m.s
    this.frame++
    this.time+=dt
    const t=this.options.reduce?0:this.time
    const key=[s.mode,s.district,s.bells,s.layout,s.remix,this.options.midnight].join('-')
    if(this.bedKey!==key){
      const bg=surface(600,960,this.scale)
      paintBed(bg,this.art,this.m,this.options.midnight)
      this.floor=bg.canvas
      this.bedKey=key
    }
    this.shake=Math.max(0,this.shake-dt)
    this.swirl=Math.max(0,this.swirl-dt)
    this.moldMotion=Math.max(0,this.moldMotion-dt)
    this.hits[0]=Math.max(0,this.hits[0]-dt)
    this.hits[1]=Math.max(0,this.hits[1]-dt)
    if(this.headline&&(this.headline.left-=dt)<=0)this.headline=null
    const hot=!!this.m.stat(9)
    c.clearRect(0,0,600,960)
    c.save()
    if(this.shake>0&&!this.options.reduce)c.translate(this.direction*32*this.shake*Math.cos(this.shake*50),-24*this.shake)
    c.drawImage(this.floor,0,0,600,960)
    this.glowWires(c,s,t,hot)
    this.dial(c,s,t,hot)
    this.mold(c,s,t,hot)
    this.plunger(c,s,t)
    machinery(c,this.m,t,this.options)
    wirework(c,this.m,t)
    const note=this.m.stat(8)
    for(let i=0;i<s.post_count;i++)this.post(c,s,s.posts[i],i,t,note)
    this.arms(c,s,t)
    if(!this.options.reduce){
      c.save()
      c.globalCompositeOperation='screen'
      for(let i=0;i<18;i++){
        const x=58+(i*97)%421+7*Math.sin(t*.6+i*.7)
        const y=862-((i*81+t*(9+i*.56))%760)
        c.globalAlpha=.27+.23*Math.cos(t*2+i)
        disk(c,x,y,1.6+i%3*.36,i%2?IVORY:MINT)
      }
      c.restore()
    }
    for(let i=0;i<4;i++)this.marble(c,s.balls[i],i,s,t)
    this.stepEffects(c,dt)
    c.restore()
  }
}
