import {TAU,PI,gold,copper,steel,brass,line,radial,style,path,disk,box,dash,arc,local,star,text,shadow,glow,turn,ring,bolt,jewel,gear,piece,engrave,leaves,surface} from './metal.js'

export const iris=['#ff7b32','#43e9d6','#ffcf71','#ff8240','#50e3da','#fff0a3']
const glaze=['#911e0c','#066963','#a35314','#a54b17','#165557','#a35f26']
const bright=['#ff883b','#56eee2','#ffdc76','#ffa750','#8af2e7','#ffcf62']

function knurl(c,r,n,l,color){
  for(let i=0;i<n;i++){
    const a=i*TAU/n
    dash(c,(r-l)*Math.cos(a),(r-l)*Math.sin(a),r*Math.cos(a),r*Math.sin(a),color,1.55)
  }
}

// Posts consist of a dark socket, crenellated barrel and a separate moving cap.
function plinth(c,r,k){
  shadow(c,10,10,4,'#000507ec')
  disk(c,0,5,r+7,'#0c1412')
  shadow(c)
  disk(c,0,7,r+7,turn(c,0,7,r+7,copper),'#251207',2.8)
  disk(c,0,3,r+5,turn(c,0,3,r+5,steel))
  disk(c,0,0,r+3,'#120e0a')
  knurl(c,r+4,32,3.7,'#29180cbf')
  disk(c,0,0,r,line(c,-r,0,r,0,copper))
  ring(c,0,3,r-2,3,steel)
  arc(c,0,0,r+.5,.19*PI,.81*PI,bright[k],2)
}
function crown(c,r,k,img){
  disk(c,0,0,r,'#30160f','#150e07',3)
  disk(c,0,0,r-1,turn(c,0,0,r,brass))
  disk(c,0,0,r-5,radial(c,0,0,r,[bright[k],glaze[k],'#090d11']),glaze[k],3.5)
  ring(c,0,0,r-3,1.5)
  const idx=k<3?k+1:k===3?3:0
  piece(c,img,idx,0,0,r-6)
  ring(c,0,0,r-6,1.25)
  arc(c,0,0,r-2,3.25,4.94,'#fff1b1',1.8)
  arc(c,0,0,r-2,.5,1.91,'#a65016',2)
  if(r>=25){
    for(let j=0;j<4;j++){
      const a=TAU*j/4
      const x=(r-4)*Math.cos(a),y=(r-4)*Math.sin(a)
      disk(c,x,y,2.5,'#211910')
      disk(c,x,y,1.55,bright[k])
    }
  }
}
function bellHouse(c,img){
  // The lip is a cup. A cooling star is drawn behind it.
  shadow(c,11,11,3)
  disk(c,0,4,65,'#041519','#341808',4)
  shadow(c)
  ring(c,0,4,62,9,copper)
  ring(c,0,4,56,1.8,steel)
  disk(c,0,0,56,'#371a0b')
  ring(c,0,2,50,5)
  for(let i=0;i<42;i++){
    local(c,0,0,TAU*i/42)
    dash(c,0,-64,0,-57,i%3?'#6b3418':'#ffcf83',2)
    c.restore()
  }
  for(const s of [-1,1]){
    local(c,0,0,0,s,1)
    path(c,'M41 -46 C59 -39 68 -9 108 -3 Q100 15 65 16 C58 23 62 33 79 32 C77 48 47 46 41 33 Z',turn(c,66,-4,62,copper),'#1b130b',3)
    path(c,'M49 -28 Q80 2 99 0 Q72 15 49 6 M51 12 Q50 33 70 36 Q56 40 49 31Z','#0c3432','#ffd57f',1.3)
    dash(c,65,-2,83,3,'#ffc570',1.25)
    bolt(c,70,0,5.6)
    c.restore()
  }
  piece(c,img,0,0,-4,53)
  ring(c,0,-4,54,3)
  arc(c,0,-4,53.5,3.8,4.82,'#fff6c4',1.2)
  path(c,'M-44 34 Q0 9 44 34 Q0 78 -44 34','#190f06',turn(c,0,36,35),3)
  path(c,'M-40 34 Q0 13 40 34 Q0 61 -40 34',line(c,0,20,0,48,['#23160f','#c04b13','#ffad29']))
  path(c,'M-44 36 Q0 56 44 36 L39 47 Q0 75 -39 47Z',line(c,-44,0,44,0,gold),'#59220b',1.4)
  for(let i=-1;i<=1;i++)bolt(c,i*27,52-i*i*5,3.2)
}
function bat(c,l,automatic){
  const d='M-5 -16 C-29 -11 -26 14 -7 18 L'+(l+2)+' 11 C'+(l+18)+' 10 '+(l+16)+' -13 '+(l-1)+' -12Z'
  shadow(c,7,7,2)
  path(c,d,'#31180d','#0c0909',4)
  shadow(c)
  path(c,d,line(c,0,-19,0,18,copper),'#130b07',2)
  c.translate(0,-3.4)
  path(c,d,line(c,-10,-11,l,17,['#84240f','#f46e2e','#ff9c3b','#d84622','#802311']),'#4d1c0e',1.75)
  c.save()
  c.scale(.99,.75)
  path(c,d,line(c,0,-17,0,18,automatic?['#0f7a7b','#c7fff5','#40ddd0','#116361']:['#ac6629','#fff2cc','#ffe0a2','#cc8838']),'#ffe799',2)
  c.restore()
  path(c,'M15 -7 L'+l+' -5 L'+(l+5)+' 0 L'+l+' 5 L15 7 Q22 0 15 -7',automatic?'#116465':'#a54a1a','#ffe5b6',1.1)
  path(c,'M17 -4 L'+(l-15)+' 0 L17 4Z',automatic?'#69fdef':'#ffd480')
  for(const [x,r] of [[0,13],[l-5,6]]){
    disk(c,x,0,r,turn(c,x,0,r,brass),'#733519',1.8)
    disk(c,x,0,r*.71,'#133b3f')
    star(c,x,0,r*.7,automatic?'#70ffee':'#fff0a1',6,.45)
    disk(c,x,0,r*.21,'#fff9e4')
  }
  arc(c,0,0,14,PI,PI*1.64,'#fff2d7',1.3)
}
function fireball(c,hot){
  const core=hot?'#ff7725':'#05fec7'
  const rim=hot?'#ffe885':'#a9ffff'
  const hotedge=hot?'#9b3409':'#096360'
  glow(c,0,0,47,core,.48)
  disk(c,0,1,14,hotedge)
  disk(c,0,0,13,radial(c,0,0,13,['#ffffff','#ffffe3',rim,core,hotedge],-4,-5),'#fff4bf',1.5)
  disk(c,0,0,9,radial(c,-2,-3,12,['#fffff7','#fffccd','#ffffff55']))
  arc(c,0,0,11,3.8,5.37,'#fff',2.15)
  arc(c,0,0,11,.22,2.12,rim,1.4)
  star(c,-4,-4,10,'#ffffff')
}
function plunger(c){
  box(c,-18,-25,36,52,12,line(c,-18,0,18,0,steel),'#1d150d',3)
  box(c,-22,-15,44,36,9,line(c,-22,0,22,0,copper),'#100c09',2)
  for(const y of [-15,14])engrave(c,-17,y,17,y,6,gold)
  disk(c,0,0,11,'#571f0b','#eeb56e',1.2)
  path(c,'M-6 -4 L0 4 L6 -4',null,'#ffedb1',3)
}
function hub(c,r){
  disk(c,0,0,r+6,'#121819')
  ring(c,0,0,r+3,8,copper)
  gear(c,0,0,r,20,6)
}
function stamp(fn,w,h,density,...args){
  const brush=surface(w,h,density)
  brush.translate(w*.5,h*.5)
  fn(brush,...args)
  return function(c,x,y,scale=1){
    c.drawImage(brush.canvas,x-w*scale/2,y-h*scale/2,w*scale,h*scale)
  }
}
export function castingSet(img,scale){
  const density=Math.min(2.5,scale*1.1)
  const bits={
    mold:stamp(bellHouse,232,176,density,img),
    spring:stamp(plunger,60,62,density),
    iron:stamp(hub,88,88,density,30),
    ball:[stamp(fireball,96,96,density,true),stamp(fireball,96,96,density,false)],
    bat:[0,1,2,3].map(i=>stamp(bat,258,72,density,i%2?106:99,i>=2))
  }
  const radii=[35,35,38,24,18,38]
  bits.bases=radii.map((r,k)=>stamp(plinth,132,136,density,r,k))
  bits.caps=radii.map((r,k)=>stamp(crown,96,96,density,r,k,img))
  return bits
}
