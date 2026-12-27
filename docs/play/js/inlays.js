// Fired enamels, silver wire and district motifs. These are shaded into a
// cached bed, behind the top glass, rails and all scoring objects.
import {TAU,PI,line,radial,path,disk,box,dash,arc,local,star,glow,ring} from './metal.js'

const schemes=[
  // High enamel, shadow, low enamel, lacquer, window light
  ['#238c8c','#113f4c','#0e756e','#235657','#54efda'],
  ['#e14b20','#702121','#a73419','#521734','#ff833b'],
  ['#5aaa32','#184b1b','#128148','#245019','#adf66b'],
  ['#d65e98','#773c78','#823e8f','#514571','#ff9fab'],
  ['#4464ea','#1a2e76','#684ad1','#1b3866','#8cafff'],
  ['#fbbe3f','#794b13','#b7601c','#644422','#ffda65'],
  ['#2075ae','#151937','#1774a3','#1b2362','#59eeff']
]
export const district=s=>(s.mode===1||s.mode===2)?6:s.district
export const scheme=(n,secret)=>secret?['#505be7','#4c439a','#ae62e4','#2e64e4','#dbb0ff']:schemes[n]

export function light(c,r,midnight){
  const d=scheme(r,midnight),tint=d[4]
  c.save()
  if(r||midnight){
    c.globalCompositeOperation='color'
    box(c,23,23,554,877,36,line(c,75,15,323,803,d.slice(0,4)))
    c.globalCompositeOperation='source-over'
    if(r===6&&!midnight)box(c,23,23,554,877,36,radial(c,276,375,448,['#07162ad9','#0c133773','#03223229']))
  }
  c.globalCompositeOperation='screen'
  for(const x of [81,471]){
    glow(c,x,300,180,tint,r ? .18 : .11)
    glow(c,x,743,138,tint,.16)
  }
  glow(c,276,102,357,d[0],r ? .25 : .16)
  glow(c,276,613,307,d[2],r ? .22 : .12)
  c.restore()
  if(midnight||r===4||r===6){
    const n=r===6?290:182
    for(let i=0;i<n;i++){
      const x=(i*573)%497+30,y=((i*i+129)*689)%819+30
      if(i%8)disk(c,x,y,.5+i%3*.21,'#ede4ff9c')
      else star(c,x,y,2.4+i%6*.6,'#fff1d5c7')
    }
  }
}
function branches(c){
  const vine='M167 -159 C140 -131 135 -74 145 -38 Q155 4 128 65 Q121 86 61 105 C45 112 43 144 104 191'
  path(c,vine,null,'#f4d47b9e',3.2)
  for(const [x,y,a,l] of [[150,-131,-1,1],[144,-90,-.9,-1],[146,-42,-.68,1],[146,3,-.46,-1],[132,55,.17,1],[108,85,.44,-1],[70,101,.5,1],[57,119,.01,-1],[75,158,-1,1]]){
    local(c,x,y,a,1,l)
    path(c,'M0 0 Q19 -22 48 1 Q28 20 0 0',line(c,0,0,41,10,['#124124bd','#9cc84d98','#edda7c87']),'#b3d4729c',1.15)
    path(c,'M0 0 Q21 -4 46 1 M18 -1 l5 -5 M23 -1 l7 5',null,'#eddf937f',1)
    c.restore()
  }
  for(const [x,y] of [[155,-125],[114,83],[76,149]]){
    for(let i=0;i<5;i++){
      local(c,x,y,TAU/5*i)
      path(c,'M0 0 C-15 -15 -2 -23 0 -24 Q13 -12 0 0','#d5cc8266','#ffdda694',1.4)
      c.restore()
    }
    disk(c,x,y,4,'#f9c168bd')
  }
}
function fire(c){
  const flame='M95 80 C158 43 127 -6 186 -59 C159 -17 194 9 200 30 Q225 67 160 126 C168 87 149 58 166 40 Q144 53 95 80'
  path(c,flame,line(c,141,128,199,-59,['#7a211877','#ee683473','#f7b34846']),'#eea4548e',1.6)
  path(c,'M148 148 Q179 125 188 88 Q215 51 219 18 M107 79 Q156 56 172 7 Q184 34 171 88',null,'#ffe59182',1.4)
  for(let i=0;i<24;i++){
    const x=78+((i*i+5)*23)%133,y=-176+(i*17)%156
    path(c,'M'+x+' '+y+' l5 -11 q3 7 -5 11','#ffb74d73')
  }
}
function wires(c){
  // Supporting cables of the funicular, with a ridge line in the mist.
  for(let i=0;i<3;i++){
    local(c,0,20*i)
    path(c,'M-5 158 L37 124 L47 135 L111 41 L138 74 L201 0 L248 57 V253 H-5Z',line(c,0,40,0,214,['#eca1a745','#551d5663','#2b203400']),'#ffc29e66',1.45)
    c.restore()
  }
  for(const i of [-8,0,8]){
    local(c,0,i)
    path(c,'M-30 -134 Q92 -75 215 -291',null,'#ffc6887d',1.9)
    path(c,'M63 -83 Q119 6 244 -124',null,'#dbcda55e',1.3)
    c.restore()
  }
  for(let i=0;i<12;i++){
    const p=i/12
    disk(c,-30+245*p,-134+118*p-275*p*p,2,'#f3dcb8c2')
  }
}
function planets(c){
  const stars=[[65,-264],[107,-190],[183,-205],[148,-130],[83,-97],[112,-53],[155,43],[148,115],[171,181]]
  for(const [i,[x,y]] of stars.entries()){
    const prev=stars[i-1]
    if(prev)dash(c,...prev,x,y,'#b9c6ff77',1.35)
    if(i>3&&i%3===1)dash(c,...stars[i-2],x,y,'#a6b8ff88',1.2)
    star(c,x,y,i%3?4:8,'#e8daafb0')
    disk(c,x,y,i%3?6:10,null,'#acbaf95e')
  }
  for(const i of [0,1]){
    local(c,0,0,(i ? .36 : -.31),1,.51)
    arc(c,0,0,200+i*16,0,TAU,'#eacd915c',2)
    c.restore()
  }
}
function rays(c){
  for(let i=-6;i<7;i++){
    local(c,0,0,i*PI/14)
    path(c,'M100 -4 L254 0 L100 7 Z',line(c,104,0,257,0,['#f7d68578','#f6cb5c48','#f4b03321']),'#eabe6b7d',.8)
    dash(c,147,-9,211,-13,'#fff09d70',1.1)
    c.restore()
  }
  for(const r of [140,146,153])arc(c,0,0,r,-PI/2,PI/2,'#edce8b63',1.1)
}
function strings(c){
  for(let i=0;i<5;i++){
    local(c,0,i*9)
    path(c,'M182 -450 C46 -335 217 -262 80 -177 Q17 -136 0 -47 M100 -91 C60 -9 254 80 46 188',null,i%2?'#cf992977':'#ffe597a2',1.6)
    c.restore()
  }
  for(const [x,y] of [[125,-355],[118,-248],[49,-133],[126,25],[98,170]]){
    local(c,x,y,-.27)
    path(c,'M4 0 L4 -27 q1 8 9 10 l-8 -7',null,'#ffda8cd9',1.7)
    local(c,0,0,0,1,.65)
    disk(c,0,0,5.5,'#ffdb98bd')
    c.restore()
    c.restore()
  }
}
export function filigree(c,n,midnight){
  if(!n)return
  const motif=[null,fire,branches,wires,planets,rays,strings][n]
  c.save()
  for(const side of [1,-1]){
    local(c,276,536,0,side,1)
    motif(c)
    c.restore()
  }
  const accent=scheme(n,midnight)[4], petals=[0,11,12,8,9,16,12][n]
  for(let i=0;i<petals;i++){
    local(c,276,536,i*TAU/petals)
    const shape=n===1?'M-12 -95 Q8 -100 20 -155 Q29 -127 12 -95Z':
      n===2?'M0 -95 C-41 -113 0 -147 0 -149 C10 -137 39 -108 0 -95Z':
      n===3?'M-12 -96 L0 -149 L12 -96Z':
      n===4?'M-4 -97 L0 -126 L5 -97Z':
      n===5?'M-10 -96 L0 -171 L12 -96Z':'M-13 -96 L0 -136 L13 -96Z'
    path(c,shape,line(c,0,-95,0,-152,[accent+'73',accent+'12']),'#f8c78096',1.25)
    if(n===4||n===6)star(c,0,-133,6,accent+'df')
    else dash(c,0,-97,0,-129,'#fbe295aa',1.2)
    c.restore()
  }
  if(n===6){
    for(let i=0;i<6;i++){
      local(c,276,351,TAU*i/6)
      path(c,'M0 -36 C-61 -68 0 -136 0 -151 C0 -136 61 -68 0 -36Z',line(c,0,-36,0,-140,['#39b5faa8','#2450ab36','#0fa4aa0f']),'#ffe3a98d',1.6)
      star(c,0,-100,9,'#ffd48aa3')
      c.restore()
    }
    ring(c,276,351,69,1.4,['#53dbff9c','#faeaa545'])
  }
  c.restore()
}
