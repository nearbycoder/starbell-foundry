import {K} from './machine.js'
import {TAU,PI,steel,brass,gold,copper,turn,line,radial,path,box,gear,bolt,star,jewel,arc,engrave,disk,dash,glow,local,text,limit,ring} from './metal.js'

const mint='#8affdf',fire='#ff9046',sky='#91e8fb'
const badge=['#ff954a','#81ffd7','#abf9bc','#8ccffa','#c0a9ff','#ffdd89']

export function hammerHead(c,phase,loaded){
  // Anvil and billet
  path(c,'M-18 9 H27 Q25 17 15 17 L21 24 H-12 L-6 16 Q-14 16 -18 9',line(c,0,9,0,24,steel),'#21120a',1)
  box(c,0,2,18,7,2,turn(c,13,4,12,brass),'#281107',1)
  if(loaded){
    glow(c,10,5,21,fire,.72)
    dash(c,3,2,16,2,'#fff7b4',2.2)
  }
  const n=15*(1-phase)
  // Bronze link comes down on the ingot at every simulated stroke.
  local(c,-22,-5,-n*.048)
  engrave(c,0,0,33,-1,8,copper)
  box(c,24,-13,16,20,2,turn(c,26,-8,15,steel),'#130f0a',2)
  for(const y of [-10,4])engrave(c,22,y,42,y,4.7,brass)
  c.restore()
  bolt(c,-22,-5,5)
}

// The two cast medallions are also sockets for actual moving machinery.
export function machinery(c,m,t,options){
  const s=m.s,engaged=m.stat(28)
  if(s.parts[K.APPRENTICE]){
    const a=s.hammer/m.stat(10)
    const held=options.reduce||!s.ore
    const phase=held?.33:(1-a)**4+a**8
    local(c,77,821)
    disk(c,0,0,32,radial(c,0,0,34,['#6e301c','#381714','#151411']))
    arc(c,0,0,32,-PI/2,TAU*a-PI/2,mint,3.5)
    hammerHead(c,phase,s.ore>0)
    c.restore()
  }
  if(s.parts[K.WINDER]){
    local(c,475,821)
    disk(c,0,0,32,'#06151a')
    local(c,0,0,engaged?t*1.9:0)
    gear(c,0,0,29,16,5,engaged?gold:steel)
    c.restore()
    if(engaged)glow(c,0,0,23,mint,.64)
    jewel(c,0,0,9,mint,engaged)
    if(!engaged)dash(c,-18,-17,18,17,fire,4)
    c.restore()
  }
  // The six stars earned on remix tables remain on the apron in an encore.
  for(let i=0;i<6;i++){
    if(!(s.medals&(1<<i)))continue
    const x=46+(i%3)*28+(i>=3?404:0),y=869
    disk(c,x,y,10,'#082429',turn(c,x,y,11),2)
    star(c,x,y,8,badge[i],5,.46)
  }
}
export function wirework(c,m,t){
  const s=m.s
  if(s.mode===1||s.mode===2)return
  for(let i=0;i<3;i++){
    const k=s.rigs[i]
    if(!k)continue
    const p=s.posts[i]
    const color=[mint,fire,sky,'#ffd08b'][k]
    const live=k===1||(k===2?s.orbit_time<=0:s.split_time<=0)
    // Moving concentric pickup coils. The dark arc counts down to readiness.
    const f=k===2?1-s.orbit_time/4.2:k===3?1-s.split_time/4:1
    const radius=p.r+11
    local(c,p.x,p.y)
    ring(c,0,0,radius,3.5,copper)
    arc(c,0,0,radius,-PI*.5,TAU*f-PI*.5,color,2.3)
    if(live){
      for(let j=0;j<3;j++){
        const a=TAU*j/3+t*(k===2?2.2:-.8)
        arc(c,0,0,radius+2,a,a+.2,color,3.5)
      }
    }
    c.restore()
  }
  if(s.district===1||s.district===3){
    const kiln=s.district===1
    for(let i=0;i<2;i++){
      const x=i?482:70,y=kiln?486:633
      if(kiln){
        glow(c,x,y,59,fire,.52)
        for(let j=0;j<3;j++){
          const d=-(t*29+j*8)%26
          local(c,x+(j-1)*8,y-28+d)
          path(c,'M0 0 Q-3 -5 0 -9 Q3 -14 0 -18',null,'#ffb576b0',2.8)
          c.restore()
        }
      }else{
        glow(c,x,y,32,sky,.6)
        star(c,x,y,14,'#ffcb73')
      }
    }
  }
  if(!m.stat(25))return
  const d=s.district
  if(d===0){
    const high=m.stat(26)
    for(const side of [-1,1]){
      local(c,276+side*126,551+Math.sin(t*2.8)*4,0,side,1)
      for(const row of [0,1,2]){
        dash(c,-12+row*5,row*8,22-row*5,row*8,high?mint:'#c09d66',2.5)
      }
      c.restore()
    }
    text(c,high?'HIGH TIDE ×2':'LOW TIDE',276,742,17,high?mint:'#ffc978',{outline:3,space:1})
  }else if(d===1&&s.fired){
    for(const side of [-1,1]){
      const x=276+side*129
      glow(c,x,564,56,fire,.6)
      for(let i=0;i<3;i++){
        const y=577-i*12-(t*30)%12
        path(c,'M'+(x-7)+' '+y+'l7 -7 7 7',null,fire,3)
      }
    }
  }else if(d===2){
    c.save()
    c.setLineDash([3,7])
    c.lineDashOffset=-t*19
    const [a,b,k]=s.posts
    path(c,'M'+a.x+' '+a.y+'L'+b.x+' '+b.y+' L'+k.x+' '+k.y+'Z',null,'#83ffe3ad',2)
    c.restore()
  }else if(d===3){
    for(const x of [156,396]){
      engrave(c,x,459,x,556,6,steel)
      for(const y of [456,562])bolt(c,x,y,6)
    }
  }else if(d===4){
    c.save()
    c.setLineDash([2,8])
    c.lineDashOffset=t*50
    for(let i=0;i<4;i++){
      const a=s.balls[i]
      if(a.mode!==1)continue
      for(let j=i+1;j<4;j++){
        const b=s.balls[j]
        if(b.mode!==1||Math.hypot(a.x-b.x,a.y-b.y)>330)continue
        dash(c,a.x,a.y,b.x,b.y,'#b9a9ffbf',2.7)
      }
    }
    c.restore()
  }
}
