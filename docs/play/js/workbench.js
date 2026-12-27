import {K} from './machine.js'
import {hammerHead} from './machinery.js'
import {TAU,PI,brass,steel,gold,radial,turn,local,arc,disk,glow,jewel,star,engrave,dash,gear,ring,path} from './metal.js'

// Labels describe the inputs to the trials in src/bench.blood. Only the
// engine supplies the before and after values, including the player's build.
const trials=new Map()
function trial(label,unit,ids){
  for(const id of ids)trials.set(id,[label,unit])
}
trial('Full stroke','ingots',[K.APPRENTICE])
trial('4th stroke · chain 4','ingots',[K.TWIN_DIE,K.BACKBEAT,K.RING_DIE,K.ALLOY,K.M_FORGE,K.M_AUTO])
trial('4th strike · moon to sun','ingots',[K.FILED_FACE,K.HEART,K.BEATER,K.TWO_TONE,K.FOURTH])
trial('4th strike · 75°','ingots',[K.GLOW,K.M_FIRE])
trial('4th strike · two stars','ingots',[K.DUET,K.M_DUET])
trial('Stroke interval','s',[K.BLAST_WHEEL])
trial('One second from empty','ore',[K.SIEVE,K.SCOOP])
trial('12s from empty','ore',[K.BOILER])
trial('12s from empty','ingots',[K.GHOST])
trial('Third bumper hit','strokes',[K.ECHO_DIE])
trial('Launch heat','°',[K.PRIMER])
trial('Opening ball save','s',[K.APRON])
trial('Opening safety post','s',[K.GATE])
trial('Auto launch','ingots',[K.OILER])
trial('Hit · fresh furnace','°',[K.FIREBRICK,K.RED_GATE])
trial('Rigged hit','charge',[K.PRISM,K.SPARK_TAP])
trial('Pour · 100 pot, 150 ore','ingots',[K.BLUE_SAND,K.MINT,K.M_BANK])
trial('3rd pour · 100 pot','ingots',[K.TRIPLET])
trial('100 pot · 3 hot passes','ingots',[K.LONG_FIRE])
trial('100 pot · next pot','',[K.BLOOM])
trial('Safety post on pour','s',[K.QUENCH])
trial('Surge on pour','s',[K.MINT_RUN])
trial('Light the mold','hits',[K.SHALLOW])
trial('Mold reach','units',[K.BELL_LIP])
trial('Time credited','h',[K.LONG_SHIFT])
trial('Gold window','s',[K.WINDING])
trial('Nudge recovery','s',[K.GYRO])
trial('Second orbit','ingots',[K.FARE,K.SWITCHBACK,K.M_ORBIT])
trial('Save on orbit','s',[K.NET])
trial('Split threshold','hits',[K.TWO_FORK])
trial('Table limit','stars',[K.TRIDENT,K.QUARTET])
trial('Flipper reach','units',[K.LONG_BATS])
trial('Manual tip shot','ingots',[K.M_FLIP,K.EDGE])
trial('Auto return','ingots',[K.WAGES])
trial('Chain window','s',[K.BREATH])
trial('Jackpot · 8 hits, 50 vault','ingots',[K.OVERTONE,K.M_BELL])
trial('8 hits, 50 vault · carry','',[K.SUSTAIN])

export function quotation(m,id){
  const trial=trials.get(id)
  if(!trial||![0,4,5].includes(m.part(id,1)))return ''
  const [label,unit]=trial
  const a=+m.preview(id).toFixed(2),b=+m.preview(id,true).toFixed(2)
  if(a===b||a<0||b<0)return ''
  const suffix=b===1&&unit==='strokes'?'stroke':unit
  const space=['s','h','°',''].includes(suffix)?'':' '
  return '<div class="trial"><span>'+label+'</span><b>'+a+' → '+b+space+suffix+'</b></div>'
}

// Working cutaways on the workshop brass. Share the actual flipper stamp,
// striker, molded bell and cast metal with the cabinet. These illustrations
// run only while visible. Reduced motion freezes each at a readable pose.
export function medallion(canvas,bits,id,time){
  if(!canvas||!canvas.offsetWidth)return
  const c=canvas.getContext('2d'),p=time%1.85/1.85
  const a=p*TAU
  const branch=id>=96?id-96:Math.floor(id/12)
  const mint='#78f8d9',ember='#ff8235',white='#fff5b7'
  c.setTransform(2,0,0,2,98,98)
  c.lineCap=c.lineJoin='round'
  c.clearRect(-49,-49,98,98)
  disk(c,0,0,47,radial(c,0,0,46,[branch===1?'#90391c':'#185656','#042027','#051219'],-2,-9))
  ring(c,0,0,45,3.8)
  disk(c,0,0,42,null,'#8f4723',2)
  for(let i=0;i<24;i++){
    const t=i*TAU/24
    const r=i%3===0?36:39
    dash(c,r*Math.sin(t),r*Math.cos(t),40*Math.sin(t),40*Math.cos(t),'#ffdc8b91',1.3)
  }
  c.save()
  c.beginPath();c.arc(0,0,40,0,TAU);c.clip()
  function wheels(x,y,r,angle,metal){
    local(c,x,y,angle)
    gear(c,0,0,r,r>20?16:11,5,metal)
    c.restore()
    jewel(c,x,y,r*.17,mint)
  }
  function bat(auto){
    const lift=Math.sin(a-PI/2)*.5+.5
    if(auto)wheels(-20,11,16,a,steel)
    local(c,-24,12,.28-.74*lift)
    bits.bat[(auto?2:0)+(id===K.LONG_BATS?1:0)](c,0,0,.49)
    bits.ball[0](c,19+10*Math.sin(a),-16-9*Math.cos(a),.58)
    c.restore()
  }
  const spring=[K.WINDER,K.OILER,K.WINDING,K.SWEET].includes(id)
  if(spring){
    const y=3+Math.sin(a)*10
    engrave(c,-14,-37,-14,39,4,steel)
    engrave(c,14,-37,14,39,4,steel)
    for(let i=0;i<6;i++)engrave(c,-9,y+12+i*(29-y)/6,9,y+10+i*(29-y)/6,3.5,brass)
    bits.spring(c,0,y,.48)
    bits.ball[0](c,0,y-23,.65)
  }else if([K.PAWLS,K.WAGES,K.CLUTCH,K.GOVERNOR].includes(id))bat(true)
  else if([K.PRISM,K.MAGNET,K.RED_GATE,K.SPARK_TAP,K.BEATER].includes(id)){
    const k=id===K.PRISM?2:id===K.MAGNET?1:0
    const color=k===1?mint:k===2?'#abe5ff':ember
    glow(c,0,0,35,color,.28)
    bits.bases[k](c,0,1,.74);bits.caps[k](c,0,-2,.69)
    arc(c,0,0,32,a,a+PI*.84,color,2)
    bits.ball[0](c,32*Math.cos(a),32*Math.sin(a),.46)
  }else if(branch===0){
    const stroke=(1-p)**4+p**8
    local(c,0,0,0,1.18)
    hammerHead(c,stroke,true)
    if(stroke>.52)star(c,8,2,15*stroke,white,8,.26)
    c.restore()
  }else if(branch===1){
    glow(c,0,2,38,ember,.56)
    path(c,'M-7 -30Q20 -19 12 -3Q18 -7 20 -16C34 3 21 29 0 29C-18 29 -35 12 -18 -14Q-17 -4 -13 -3Q0 -10 -7 -30',turn(c,2,3,27,brass),white,1.8)
    path(c,'M4 -15C-25 9 -10 25 0 25C18 25 19 8 10 0Q10 9 5 10Q10 0 4 -15','#ee6024')
    bits.ball[0](c,0,12+Math.sin(a)*4,.76)
    for(let j=0;j<4;j++)star(c,(j%2?1:-1)*(7+j*4),22-54*((p+j/4)%1),2.8,white)
  }else if(branch===2){
    bits.mold(c,0,-4,.36)
    glow(c,0,15,23,mint,.6)
    bits.ball[1](c,0,17+Math.cos(a)*10,.56)
  }else if(branch===3){
    wheels(-10,7,25,a,brass)
    wheels(18,-19,16,-a*1.5,steel)
  }else if(branch===4){
    local(c,0,0,-.48)
    c.scale(1,.56)
    ring(c,0,0,34,4,brass)
    c.restore()
    star(c,0,0,22,turn(c,0,0,21,gold),8,.44)
    jewel(c,0,0,7,mint)
    const x=Math.cos(a)*34,y=Math.sin(a)*19
    bits.ball[1](c,x*.885+y*.465,-x*.465+y*.885,.61)
  }else if(branch===5){
    const count=id===K.QUARTET?4:id===K.TRIDENT?3:2
    const spread=19+Math.sin(2*a)*5
    for(let i=0;i<count;i++){
      const b=a+i*TAU/count
      arc(c,0,0,spread,b-.82,b,i%2?mint:ember,3)
      bits.ball[i%2](c,Math.cos(b)*spread,Math.sin(b)*spread,.81)
    }
    star(c,0,0,6,white)
  }else if(branch===6)bat(false)
  else{
    local(c,0,-24,.21*Math.sin(a))
    bits.caps[5](c,0,24,.72)
    c.restore()
    for(let i=0;i<3;i++)jewel(c,i*13-13,28,4.5,mint,p*3>i)
  }
  c.restore()
}
