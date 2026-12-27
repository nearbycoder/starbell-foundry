import {K,parts} from './machine.js'
import {compact} from './table.js'
import {mark,decorate,wordmark} from '../../marks.js'
import {city,driveNames,seals,remixes,stopwatch} from './city.js'

export const $=id=>document.getElementById(id)
export function set(id,value){
  const e=$(id),v=String(value)
  if(e&&e.textContent!==v)e.textContent=v
}
function glyph(id,name,size=22) {
  const el=$(id)
  if(el.dataset.icon!==name){el.dataset.icon=name;el.innerHTML=mark(name,size)}
}
export function abbr(value){return compact(value)}
export function number(n){return Math.floor(n).toLocaleString('en-US')}
export const storyMode=s=>s.mode===0
export const inConcert=s=>s.mode===1||s.mode===2
export const hintOf=(g,k)=>g.controls?.kind==='gamepad'?({main:'A',left:'LB',right:'RB',both:'LB / RB',nudge:'X',shop:'Y',cast:'D-pad up'})[k]:({main:'Space',left:'←',right:'→',both:'← / →',nudge:'↑',shop:'W',cast:'B'})[k]
export const roman=['I','II','III','IV','V','VI']
export function recommended(m){
  const s=m.s
  if(!s.parts[0])return 0
  if(s.blueprint<104)return s.blueprint
  const core=[36,37,1,24,60,48,12,72,84,2,25,61,13,38,62,49,73]
  const pref=[[24,26,28,30],[12,13,15,16],[36,37,39,40],[48,49,50,52]][s.drive]
  const ids=[...new Set([...(s.bells?pref:[]),...core,...parts.map(p=>p.id)])]
  let next=ids.find(i=>m.part(i,1)===0)
  if(next===undefined)next=ids.find(i=>m.part(i,1)===4)
  return next??104
}
export function needs(m){
  const s=m.s
  let count=0
  for(let i=0;i<96;i++)if(m.part(i,1)===0)count++
  const jobs=city[s.district]
  const concert=inConcert(s),free=s.mode===3
  const bonus=free&&s.remix
  const target=free?(bonus?m.stat(15):s.best[s.district]):m.stat(0)
  const first=free?(bonus?s.contract:s.run_score):s.progress
  const second=s.district===0?s.poured:s.order
  const missingPours=s.district>0&&s.poured<m.stat(1)
  const order=concert?'Notes':free?(bonus?seals[s.district][1]:'Pours'):jobs.order
  const count2=concert?s.note:free?(bonus?s.contract:s.poured):second
  const goal2=concert?13:free?(bonus?m.stat(15):0):m.stat(19)
  const task=concert?'Concert':free?(bonus?'Remix':'Free forge'):'District '+roman[s.district]+' / VI'
  const label=concert?'The night shift':jobs.name
  return {count,concert,free,bonus,target,first,second,missingPours,order,count2,goal2,task,label,canCast:!!m.stat(2)}
}

export class HUD {
  constructor(game){
    this.g=game
    for(const el of document.querySelectorAll('.logotype'))el.innerHTML=wordmark
    decorate()
    // The lights drift in the two windows, well away from the molten star.
    // Their phases never consume a physics or impact-particle random number.
    for(let i=0;i<18;i++){
      const light=document.createElement('i')
      light.className='firefly'
      const edge=1+(i*13%29),cycle=12+(i*5%11)
      light.style.left=(i%2?100-edge:edge)+'%'
      light.style.animationDuration=cycle+'s'
      light.style.animationDelay=-cycle*((i*37+5)%101)/101+'s'
      light.style.setProperty('--veer',(i%3?1:-1)*(11+i*3%31)+'px')
      $('fireflies').append(light)
    }
    this.lastQuick=-1
    this.voicing=false
    this.previousMoney=-1
  }
  speech(line,on){
    const g=this.g
    this.voicing=on
    const speaking=on&&g.options.captions
    $('caption').hidden=!speaking
    $('speaker').classList.toggle('talking',on&&!g.options.reduce)
    $('miniSpeaker').classList.toggle('talking',on&&!g.options.reduce)
    document.querySelector('.speaking .portrait')?.classList.toggle('talking',on&&!g.options.reduce)
    if(on){
      $('speaker').classList.toggle('orrin',line.speaker==='Orrin')
      $('miniSpeaker').classList.toggle('orrin',line.speaker==='Orrin')
      if(speaking){
        set('message',line.text)
        set('speakerName',line.speaker+(line.speaker==='Orrin'?' · Night shift':' · Forewoman'))
        $('caption').innerHTML='<b>'+line.speaker+'</b> &nbsp;'+line.text
      }
    }
    g.needsUI=true
  }
  advice(m,progress) {
    const {s}=m,g=this.g
    if(progress.canCast)return 'The metal’s ready. Cast your bell to wake the next district.'
    if(progress.concert)return 'Hit the glowing bell. You can also call a star with Ring when the light fills.'
    if(s.mode===3&&s.remix&&s.contract>=m.stat(15))return 'Seal earned in '+stopwatch(s.race_time)+' · Best '+stopwatch(s.records[s.district])+'. This bonus stays for future shifts.'
    if(m.stat(25)&&s.launches>0)return remixes[s.district][1]
    if(!s.parts[0]&&m.part(0,1)===0)return 'Fit the apprentice hammer. It’ll work while you think.'
    if(s.balls.some(b=>b.mode===5||b.mode===6))return 'Follow the dotted line. Release the flipper to fire.'
    if(s.tactic===1&&s.fired>0)return 'Switch to Cool to bank your pot. Drain without a save and the pot spills.'
    if(!s.active&&s.launches===0)return 'Pull the spring. Let’s see what kind of star we’ve caught.'
    if(s.ripe_time>0)return 'The mold is lit. Call the star or aim for the bell to '+(m.stat(9)?'raise the stakes.':'bank the pot.')
    if(!s.active&&s.launches>0)return 'Another star’s in the trough. Try a new layout or launch again.'
    if(g.controls?.kind==='gamepad')return 'LB and RB flip. Hold to catch, release to shoot. X nudges.'
    if(s.hits<10)return 'Click either half of the table or press the arrow keys to flip. Hold to catch.'
    if(s.auto&&s.parts[K.PAWLS])return 'The flippers are working. You can still aim a shot yourself.'
    if(progress.missingPours&&s.order>=m.stat(19))return 'A few more cool pours and your order’s complete.'
    if(!s.parts[K.PAWLS]&&s.parts[K.WINDER])return 'Want an extra pair of hands? The auto-flippers are in Clockwork.'
    return city[s.district].hint
  }
  tip(m,o){
    const s=m.s,pad=this.g.controls?.kind==='gamepad'
    if(o.canCast)return pad?'D-pad up to cast your bell.':'Tap Cast the bell to wake this district.'
    if(o.concert)return (pad?'Press A':'Ring lights up')+' to call a star to bell '+(1+m.stat(8))+'.'
    if(!this.g.options.coach)return s.bells+' / 6 bells · '+s.active+(s.active===1?' star':' stars')
    if(!s.parts[0]&&m.part(0,1)===0)return pad?'Y · Fit the Apprentice Hammer.':'Fit the Apprentice Hammer in Workshop.'
    if(!s.active&&s.launches===0)return pad?'Hold A, then release on gold.':'Hold Launch, then release on gold.'
    if(s.balls.some(b=>b.mode===5||b.mode===6))return 'Release the flipper to shoot along the dots.'
    if(s.tactic===1&&s.fired)return 'Switch to Cool to bank your hot pot.'
    if(m.stat(21))return m.stat(9)?'Stay hot for a bigger pot.':(pad?'Press A':'Tap Pour')+' to bank '+abbr(m.stat(7))+' ingots.'
    if(!s.parts[0]){
      if(s.launches<2&&s.active)return pad?'LB and RB flip. X nudges.':'Tap either half to flip. Hold to catch.'
      return 'First hammer · '+(m.part(0)-Math.floor(s.ingots))+' more ingots.'
    }
    if(!s.parts[K.WINDER])return 'Try Spring Winder in Clockwork.'
    if(!s.parts[K.PAWLS])return 'Next in Clockwork · Auto-flippers.'
    if(o.bonus)return seals[s.district][0]+' · '+stopwatch(s.race_time)
    if(o.free)return 'Free forge · '+number(s.best[s.district])+' best'
    if(o.missingPours)return s.poured+' / '+m.stat(1)+' pours · '+abbr(s.progress)+' / '+abbr(o.target)+' forged'
    return o.order+' '+o.count2+'/'+o.goal2+' · '+abbr(s.progress)+' / '+abbr(o.target)+' forged'
  }
  update(){
    const g=this.g,m=g.m,s=m.s,d=city[s.district],o=needs(m)
    const {canCast,concert,free,bonus}=o
    const scene=concert?'vault':['foundry','kiln','orchard','cable','observatory','crown'][s.district]
    if(scene!==this.scene){
      document.body.dataset.room=this.scene=scene
    }
    const shownScore=free?s.run_score:s.score
    const score=number(shownScore).padStart(7,'0')
    set('score',shownScore<1000?'000,'+String(Math.floor(shownScore)).padStart(3,'0'):score)
    $('score').classList.toggle('long',shownScore>=1e7)
    $('score').classList.toggle('full',shownScore>=1e9)
    set('mobileScore',shownScore>=1e9?abbr(shownScore):number(shownScore))
    set('tableTip',this.tip(m,o))
    set('scoreInfo',(s.active>1?s.active+' stars':'Ball '+Math.max(1,s.launches+(s.active?0:1)))+'  ·  '+s.bells+(s.bells===1?' bell':' bells'))
    set('shift',m.stat(25)?remixes[s.district][0]:o.task)
    set('district',o.label)
    set('objective',concert?'Ring six bells':free?(bonus?'Remix time':'Best score'):'Forge ingots')
    set('total',concert?'Phrase '+(s.note<3?1:s.note<7?2:3):free?(bonus?stopwatch(s.race_time):abbr(o.target)):abbr(o.first)+' / '+abbr(o.target))
    $('forged').value=concert?s.note/13:Math.min(1,o.first/Math.max(o.target,1))
    if(this.bells!==s.bells){
      this.bells=s.bells
      $('peal').innerHTML=city.map((_,i)=>'<i class="'+(i<s.bells?'rung':i===s.bells?'next':'')+'">'+mark('bell',20)+'</i>').join('')
    }
    set('orderName',o.order)
    set('count',o.count2+(o.goal2?' / '+o.goal2:''))
    $('orders').value=Math.min(1,o.count2/Math.max(o.goal2||10,1))
    $('pourExtra').hidden=concert||free||!o.missingPours||canCast
    set('pourExtra',s.poured+' / '+m.stat(1)+' cool pours')
    set('goalHint',concert?'Aim for bell '+(m.stat(8)+1)+'. Or press Ring when it lights.':free?(bonus?'Earn '+seals[s.district][0]+' for all future shifts.':'Open the log to switch tables or try a remix.'):d.why)
    $('targets').hidden=canCast
    $('cast').hidden=!canCast&&!free
    set('cast',free?'Choose table':'Cast the bell')
    $('miniGoal').classList.toggle('done',canCast)
    set('mobilePlace',canCast?'Cast the bell':o.label)
    set('mobileCount',canCast?'Order complete':concert?'Notes '+s.note+' / 13':free?(bonus?o.order+' '+s.contract+'/'+o.goal2:'Score '+abbr(s.run_score)):o.second<o.goal2?o.order+' '+o.second+'/'+o.goal2:o.missingPours?'Pours '+s.poured+'/'+m.stat(1):'Forge '+abbr(o.first)+'/'+abbr(o.target))
    if(!canCast&&!s.bells&&s.poured===0&&s.tactic===0)set('mobileCount',m.stat(21)?'Pour into the mold':s.marks>=m.stat(3)?'Mold lit':(m.stat(3)-s.marks)+(m.stat(3)-s.marks===1?' strike':' strikes')+' to pour')
    $('mobileProg').value=$('forged').value
    $('miniGoal').dataset.do=canCast?'cast':'log'
    if(!this.voicing||!g.options.captions){
      $('speaker').classList.toggle('orrin',concert)
      $('miniSpeaker').classList.toggle('orrin',concert)
      set('speakerName',concert?'Orrin · Night shift':'Iona · Forewoman')
      set('message',this.advice(m,o))
    }
    set('ingots',abbr(s.ingots))
    if(this.previousMoney!==s.ingots){
      this.previousMoney=s.ingots
      $('mobileWallet').innerHTML=mark('ingot',16)+abbr(s.ingots)+(!s.parts[0]&&s.ingots<m.part(0)?' / '+m.part(0):'')
    }
    set('ore',abbr(s.ore))
    const hammerReady=!s.parts[0]&&m.part(0,1)===0
    $('shop').classList.toggle('buyable',o.count>0)
    $('shop').classList.toggle('hammerReady',hammerReady)
    set('shopLabel',hammerReady?'Fit hammer':'Workshop')
    $('shop').setAttribute('aria-description',hammerReady?'Open the workshop to fit the Apprentice Hammer':'Browse upgrades')
    $('afford').hidden=!o.count
    set('afford',o.count)
    const installed=!!s.parts[0]
    $('machineStrip').classList.toggle('on',installed)
    const phase=s.hammer/m.stat(10)
    $('hammer').value=phase
    $('machineStrip').style.setProperty('--stroke',(-18+71*Math.pow(phase,5))+'deg')
    set('hammerStatus',!installed?'Hammer not fitted':s.ore?'Hammer  ·  +'+abbr(m.stat(14))+' every '+m.stat(10)+'s':'Hammer  ·  Needs ore')
    this.quick=recommended(m)
    const idx=this.quick
    $('quick').hidden=idx===104||concert
    if(idx<104){
      const item=parts[idx],ready=m.part(idx,1)===0
      $('quick').classList.toggle('ready',ready)
      set('quickInfo',s.blueprint===idx?'Queued for fitting':ready?'Fit now':idx===0?'First fitting':'Next fitting')
      set('quickName',item.name)
      set('quickPrice',abbr(m.part(idx)))
      set('quickHelp',idx===0?'Turn ore into ingots while you plan.':ready?'Tap to install this part.':'See this part in the workshop.')
    }
    set('modeTitle',concert?'Concert score':'Mold route')
    const route=$('route')
    const description=concert?'Open the concert score':'Press to change mold route'
    if(route.getAttribute('aria-description')!==description){
      route.setAttribute('aria-description',description)
      route.closest('section').setAttribute('aria-label',concert?'Concert score':'Mold controls')
    }
    if(concert){
      route.dataset.tone='smart'
      set('routeName','Bell '+(m.stat(8)+1))
      glyph('modeIcon','note')
      set('routeInfo',city[m.stat(8)].bell)
      set('pot',s.note+'/13')
      set('potLabel','Notes')
    }else{
      route.dataset.tone=['cool','hot','smart'][s.tactic]
      set('routeName',['Cool','Hot','Smart'][s.tactic])
      glyph('modeIcon',['mold','furnace','gear'][s.tactic])
      set('routeInfo',s.tactic===0?'Bank the pot':s.tactic===1?'Stay hot':m.stat(9)?'Heat next':'Cool next')
      set('pot','+'+abbr(s.pot?m.stat(7):0))
      set('potLabel','Pot')
    }
    $('automate').hidden=!s.parts[K.WINDER]||concert
    $('automate').setAttribute('aria-pressed',s.auto?'true':'false')
    set('autoLabel','Clockwork '+(s.auto?'on':'off'))
    const main=$('primary')
    const guide=!!m.stat(21)
    main.classList.toggle('cool',!!s.active&&guide&&(!m.stat(9)||concert))
    main.classList.toggle('waiting',!!s.active&&!guide)
    const label=!s.active?'Launch':guide?(concert?'Ring bell':m.stat(9)?'Stay hot':'Pour'):'Flip both'
    glyph('mainIcon',!s.active?'launch':guide?(concert?'bell':m.stat(9)?'furnace':'mold'):'flip')
    set('mainLabel',label)
    set('mainInfo',!s.active?'Hold and release on gold':guide?(concert?'Call a star to the lit bell':m.stat(9)?'Risk the pot for a bigger pour':'Bank +'+abbr(m.stat(7))+' ingots'):concert?'Hit bell '+(1+m.stat(8))+' or wait for Ring':s.forge_time>0?'Mold reheating…':s.marks<m.stat(3)?(m.stat(3)-s.marks)+(m.stat(3)-s.marks===1?' strike':' strikes')+' to light the mold':'Star in transit')
    $('springCue').hidden=!!s.active||s.launches>2
    const n=document.querySelector('.flipper.center')
    n.classList.toggle('cooling',s.nudge>0)
    n.style.setProperty('--ready',(100-100*s.nudge/m.stat(12))+'%')
    glyph('mute',g.options.mute?'mute':'sound')
    $('mute').setAttribute('aria-label',g.options.mute?'Unmute sound':'Mute sound')
  }
}
