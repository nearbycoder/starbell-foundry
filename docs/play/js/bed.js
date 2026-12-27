import {district,scheme,light,filigree} from './inlays.js'
import {TAU,PI,gold,copper,steel,brass,line,radial,style,path,disk,box,dash,arc,local,star,text,shadow,glow,turn,ring,bolt,jewel,gear,piece,engrave,leaves} from './metal.js'

const patina=['#0a2126','#195455','#174546','#071f25','#217071','#103537']
const mask='M34 660 L34 230 C34 124 142 38 276 38 C410 38 518 124 518 230 L518 660 L407 783 L343 900 L209 900 L145 783 Z'
const channel='M552 822 V230 C552 140 436 67 293 67 C158 67 76 144 59 217'
const loop='M64 430 V238 C64 144 159 69 276 69 C393 69 488 144 488 238 V430'
const orbitA='M51 428 V238 C51 137 152 56 276 56 C400 56 501 137 501 238 V428'
const orbitB='M79 428 V238 C79 152 168 82 276 82 C384 82 473 152 473 238 V428'
const arch='M34 660 V230 C34 124 142 38 276 38 C410 38 518 124 518 230 V660'

function tube(c,d,w,palette=gold) {
  path(c,d,null,'#031216',w+6)
  path(c,d,null,'#5c2d17',w+3)
  path(c,d,null,line(c,0,0,500,520,palette),w)
  c.save()
  c.translate(-w*.13,-w*.21)
  path(c,d,null,'#fff2b1b5',w*.22)
  c.restore()
}
function cornice(c){
  // Fluted double lip and a black gasket between the cabinet and glass.
  for(const [i,r,col] of [[0,54,'#100f0b'],[2,53,turn(c,302,485,460,copper)],[6,50,'#371e12'],[8,48,turn(c,260,180,622,gold)],[11,46,'#0e2424'],[14,43,line(c,0,0,410,640,patina)],[19,38,'#b27236'],[20,37,'#0f2424']]){
    box(c,i,i,600-2*i,960-2*i,r,col)
  }
  const long=line(c,0,0,0,960,['#fff6cb','#885126','#ffe499','#412312','#e6b572','#905130','#ffdd8b'])
  for(const x of [9.5,15.5,584.5,590.5]){
    dash(c,x,58,x,904,long,1.6)
  }
  for(const y of [16,944])dash(c,57,y,543,y,long,1.5)
  for(const x of [15,585]){
    for(const y of [150,348,543,740,869])bolt(c,x,y,4.3,x*y*.039)
  }
  for(const [x,y] of [[30,31],[570,31],[30,929],[570,929]])bolt(c,x,y,7,x*.07)
}
function apron(c,side){
  local(c,side?552:0,0,0,side?-1:1,1)
  path(c,'M26 661 Q96 721 147 780 L210 862 L198 901 H26Z','#09171a')
  glow(c,77,848,91,'#cc7238',.49)
  gear(c,76,816,57,21)
  gear(c,155,868,43,16,5)
  gear(c,33,744,28,12,4,steel)
  const wing='M25 677 C40 745 125 763 148 786 Q191 845 237 898 H24Z'
  path(c,wing,line(c,25,685,94,876,[c.tones[3],'#07191e',c.tones[2],c.tones[1]]),'#2c160c',8)
  path(c,wing,null,turn(c,105,801,123),4)
  path(c,'M40 729 Q48 753 127 789 Q149 800 191 867 L46 866Z',null,'#da9945',1.2)
  path(c,'M59 817 Q130 767 176 862 Q125 800 59 817 M39 745 Q42 779 136 802 Q48 772 39 745 M44 760 Q84 806 102 801 Q68 818 44 760',line(c,35,742,126,836,copper))
  piece(c,c.medals,side?1:2,77,821,33)
  ring(c,77,821,34,3)
  ring(c,77,821,39,1)
  star(c,143,844,9,'#ffcb72')
  star(c,124,827,4,'#ffcb72')
  for(const [x,y] of [[36,813],[180,873],[36,694]])bolt(c,x,y,5)
  c.restore()
}
function track(c,side){
  local(c,side?552:0,0,0,side?-1:1,1)
  // Slingshot: a thick, oxidised bronze casting with a red rubber face.
  const d='M105 587 L174 701 L105 663Z'
  shadow(c,10,10,3)
  path(c,d,'#230e09','#260f08',24)
  shadow(c)
  path(c,d,null,turn(c,113,621,75,copper),18)
  path(c,d,line(c,109,600,131,688,['#0b2225',c.tones[3],'#0a2026']),turn(c,132,620,63),9)
  path(c,'M113 620 L155 680 L114 655 Z','#0a2227','#d8a450',2)
  path(c,'M114 623 Q127 669 152 677 M120 653 Q120 645 124 644 Q131 644 130 652',null,'#ffd37f',2)
  engrave(c,104,586,174,700,16,['#581709','#c23b16','#ffae44','#fa5e29','#77190a'])
  for(const [x,y] of [[105,587],[105,663],[174,701]]){
    disk(c,x,y,12,'#492314','#150d09',1.5)
    disk(c,x,y-2,11,turn(c,x,y,11,brass))
    bolt(c,x,y-2,6.4)
  }
  // A tapered glass inlane arrow.
  local(c,70,639,-.19)
  for(let i=-2;i<=1;i++)path(c,'M-6 '+i*14+' l6 6 l6 -6',null,i===1?'#ffe292':c.tones[4],3)
  c.restore()
  // The magnetic induction horn.
  const horn='M92 355 L127 414'
  shadow(c,9,9,4)
  path(c,horn,null,'#241507',21)
  shadow(c)
  engrave(c,92,355,127,414,15,steel)
  for(let i=0;i<8;i++){
    const x=97+i*3.65,y=365+i*5.8
    engrave(c,x-7,y+4,x+7,y-4,5,copper)
  }
  for(const [x,y] of [[92,355],[127,414]])bolt(c,x,y,8)
  path(c,'M34 660 L145 783',null,'#20130c',21)
  engrave(c,34,660,145,783,15,brass)
  bolt(c,34,660,7)
  c.restore()
}
function orbitRails(c){
  shadow(c,4,5,2)
  path(c,loop,null,'#041b21ad',31)
  shadow(c)
  c.save()
  c.setLineDash([1.6,12])
  path(c,loop,null,c.tones[4]+'63',19)
  c.restore()
  for(const d of [orbitA,orbitB])tube(c,d,3.5,steel)
  for(const s of [-1,1]){
    for(const y of [212,299,393]){
      const x=276+s*211
      engrave(c,x-15,y,x+15,y,7,copper)
      bolt(c,x-13,y,3.2)
      bolt(c,x+13,y,3.2)
    }
    for(const y of [257,271,285,318,332])path(c,'M'+(276+s*211-6)+' '+y+' l6 -5 l6 5',null,'#e7b961',2.3)
  }
  for(const a of [-.92,-.67,-.42,.42,.67,.92]){
    const x=276+Math.sin(a)*211,y=238-Math.cos(a)*169
    local(c,x,y,a*.88)
    engrave(c,0,-16,0,16,7,copper)
    bolt(c,0,-13,3.5)
    bolt(c,0,13,3.5)
    c.restore()
  }
}
function guideArtwork(c,n) {
  // The three hammer paths converge on the pouring gate.
  for(const k of [-1,1]){
    local(c,276,0,0,k,1)
    for(let i=0;i<3;i++){
      c.save()
      c.translate(i*5,0)
      path(c,'M38 160 C134 173 161 317 118 367 S17 457 5 506',null,i===1?'#dca45c9e':'#e5bf7b46',i===1?2:1)
      c.restore()
    }
    path(c,'M96 201 Q140 246 120 343 M82 215 Q111 240 96 315 M112 347 Q61 426 0 425',null,'#4bc6bd63',2)
    for(let i=0;i<6;i++){
      const a=i*.22
      star(c,66+76*Math.cos(a),318+76*Math.sin(a),i%3===0?6:3,'#edbd68b5')
    }
    c.restore()
  }
  if(!n)for(let i=0;i<14;i++){
    local(c,276,535,i*TAU/14)
    path(c,'M0 -94 l-9 -6 L0 -149 L9 -100 Z',i%2?'#ce91411a':'#ffc87321','#e7c07050',1.2)
    dash(c,0,-108,0,-138,'#e1c07275',1)
    c.restore()
  }
  ring(c,276,536,112,1.3,['#a5683525','#e0994f91','#eeb45832'])
  ring(c,276,536,119,1,['#e0b26e31','#e4cf825e','#ce984e39'])
}
function compass(c){
  const x=276,y=536
  for(let i=0;i<72;i++){
    local(c,x,y,i*TAU/72)
    dash(c,0,-104,0,i%3?-100:-97,i%3?'#cfb67982':'#ffcc77',i%3?1:1.8)
    c.restore()
  }
  disk(c,x,y,95,radial(c,x,y,104,[c.tones[1],'#102024','#06191f',c.tones[3]]),turn(c,x,y,92),3.2)
  ring(c,x,y,89,1)
  ring(c,x,y,69,1)
  for(const i of [-1,1]){
    star(c,x+i*99,y,11,'#f4c678')
    jewel(c,x+i*81,y,3.8,'#ffbf5a')
  }
  // Tick marks around the recessed pressure gauge.
  for(let i=0;i<120;i++){
    local(c,x,y,i*TAU/120)
    dash(c,0,-67,0,i%4?-64:-60,i%4?'#d3b38355':'#f4d38d82',1.25)
    c.restore()
  }
  for(let i=0;i<4;i++) {
    local(c,x,y,i*PI/2)
    path(c,'M-11 -35 L0 -60 L11 -35 L0 -27Z','#a96e2325','#c5954745',.8)
    c.restore()
  }
}
function springCase(c){
  // Return trough, brass inner slider and the enamel strength scale.
  const x=552
  box(c,520,200,62,678,24,'#171511','#b96d2e',3)
  box(c,527,205,50,665,22,line(c,526,0,578,0,['#060f13','#153333','#060d0f']),'#331d14',2)
  for(const s of [-1,1]){
    const u=x+s*26
    engrave(c,u,229,u,844,6,copper)
    for(let i=0;i<25;i++){
      const y=270+i*19
      dash(c,u-s*4,y,u-s*(i%5?8:14),y,i%5?'#d7954f':'#ffe4a4',i%5?1:2.5)
    }
  }
  box(c,541,264,22,444,10,'#050e0f','#ba7a41',1.5)
  box(c,545,268,14,436,7,line(c,545,0,559,0,['#0f3b3a','#2d5b51','#071b20']))
  tube(c,arch,12,brass)
  path(c,channel,null,'#83dfda27',22)
  for(const y of [231,847])bolt(c,x,y,8)
}
function deck(c){
  box(c,20,882,560,59,21,'#361a0c','#f6ca77',2)
  box(c,24,886,552,51,17,line(c,20,880,560,926,['#071619',c.tones[3],c.tones[1],'#04151d',c.tones[3],'#071619']),'#060e12',2)
  for(const x of [42,558])bolt(c,x,912,5)
}

export function paintBed(c,art,m,midnight=false) {
  const s=m.s
  c.medals=art.reliefs
  cornice(c)
  c.save()
  c.beginPath()
  c.roundRect(23,23,554,877,35)
  c.clip()
  c.drawImage(art.enamel,22,21,559,890)
  const n=district(s)
  c.tones=scheme(n,midnight)
  light(c,n,midnight)
  // Dark machine recesses behind the roof and in the lower corners.
  for(const side of [0,1]){
    local(c,side?552:0,0,0,side?-1:1,1)
    gear(c,59,59,41,20)
    gear(c,113,28,27,15,5,steel)
    gear(c,26,123,25,11)
    c.restore()
  }
  path(c,mask,'#04282a2e','#0c100e',26)
  for(const x of [40,546])leaves(c,x,28,x===40?.99:-.99,.99)
  guideArtwork(c,n)
  filigree(c,n,midnight)
  compass(c)
  springCase(c)
  orbitRails(c)
  for(const s of [0,1]){
    apron(c,s)
    track(c,s)
  }
  for(const x of [220,332]){
    jewel(c,x,866,5,'#df8431',false)
    star(c,x,845,6,'#e2a864')
  }
  path(c,'M196 896 Q276 838 356 896',null,'#071313',16)
  path(c,'M196 896 Q276 838 356 896',null,turn(c,276,889,81),5)
  c.restore()
  deck(c)
  c.save()
  c.globalAlpha=.24
  path(c,'M37 255 Q115 23 338 45 C123 79 117 165 37 255',line(c,66,90,204,231,['#fff9ca','#8cf2ee00']))
  c.restore()
}
