import {K} from './machine.js'

const actions={ArrowLeft:'left',KeyA:'left',KeyJ:'left',ArrowRight:'right',KeyD:'right',KeyL:'right',
  Space:'main',ArrowUp:'nudge',KeyZ:'nudgeLeft',KeyX:'nudgeRight',ShiftLeft:'nudgeLeft',ShiftRight:'nudgeRight'}
const commands={KeyC:'route',KeyW:'shop',KeyH:'help',KeyB:'cast',KeyP:'pause',KeyM:'mute',KeyR:'log',KeyT:'auto',KeyG:'rig'}
const labels={
  keyboard:['←','→','↑','Space','W','C'],
  mouse:['←','→','↑','Space','W','C'],
  touch:['','','','','',''],
  gamepad:['LB','RB','X','A','Y','B']
}
const names=['left','right','nudge','main','shop','route']

export function focusables(root){
  return Array.from(root.querySelectorAll('button:not(:disabled), a[href], input:not([type=hidden]):not(:disabled), select, [tabindex="0"]'))
    .filter(el=>el.offsetWidth>0&&el.offsetHeight>0&&!el.closest('[hidden]'))
}

export class Controls{
  constructor(game){
    this.g=game
    this.held=new Map()
    this.buffer=0
    this.lastPull=0
    this.buttons=[]
    this.kind=''
    this.focusedPad=-1
    this.nextMove=0
    this.using(matchMedia('(pointer: coarse)').matches?'touch':'keyboard')
    window.addEventListener('pointerdown',e=>{
      if(e.button!==0)return
      this.using(e.pointerType==='touch'||e.pointerType==='pen'?'touch':'mouse')
      this.g.audio.unlock()
      const target=e.target.closest('[data-key]')
      if(!target||this.g.opened)return
      e.preventDefault()
      target.setPointerCapture?.(e.pointerId)
      const id='p'+e.pointerId
      this.press(id,target.dataset.key)
      if(target.dataset.key==='main'&&!this.g.m.s.active&&target.closest('.touch-zones')){
        const press=this.held.get(id)
        press.y=e.clientY
        press.stroke=Math.max(56,Math.min(142,target.getBoundingClientRect().height*.21))
      }
    },true)
    window.addEventListener('pointermove',e=>{
      const h=this.held.get('p'+e.pointerId)
      if(!h?.stroke||this.g.m.s.active)return
      const dy=e.clientY-h.y
      if(dy<6&&!h.pull)return
      h.pull=Math.min(1000,Math.max(1,Math.round(dy/h.stroke*1000)))
      h.fresh=true
    },true)
    for(const event of ['pointerup','pointercancel','lostpointercapture'])window.addEventListener(event,e=>this.release('p'+e.pointerId),true)
    window.addEventListener('contextmenu',e=>{if(e.target.closest('[data-key]'))e.preventDefault()})
    window.addEventListener('keydown',e=>this.key(e))
    window.addEventListener('keyup',e=>this.release(e.code))
    window.addEventListener('blur',()=>{this.clear();this.g.blur()})
    document.addEventListener('click',e=>{
      const key=e.target.closest('[data-key]')
      if(key&&!e.detail&&!this.g.opened&&!this.held.has('virtual')){
        this.press('virtual',key.dataset.key);this.release('virtual')
      }
    })
    window.addEventListener('gamepadconnected',e=>this.connect(e.gamepad))
    window.addEventListener('gamepaddisconnected',e=>{if(e.gamepad.index===this.focusedPad)this.disconnect()})
  }
  using(kind){
    if(kind===this.kind)return
    this.kind=kind
    document.body.dataset.input=kind
    for(const k of document.querySelectorAll('[data-hint]')){
      k.textContent=labels[kind][names.indexOf(k.dataset.hint)]
    }
    this.g.needsUI=true
  }
  key(e){
    if(e.altKey||e.metaKey||e.ctrlKey||e.isComposing)return
    this.using('keyboard')
    if(!e.repeat)this.g.audio.unlock()
    const code=e.code
    if(this.g.opened){
      if(code==='Escape'||code==='KeyP'&&this.g.opened==='pause'||code==='KeyW'&&this.g.opened==='shop'){
        e.preventDefault()
        if(!e.repeat)this.g.back()
      }else if(code==='KeyM'&&!e.repeat&&e.target.tagName!=='INPUT')this.g.command('mute')
      else if(code.startsWith('Arrow')&&!e.target.matches('select,input,textarea')){
        e.preventDefault()
        this.navigate(code.slice(5).toLowerCase())
      }
      return
    }
    if(code==='Escape'){
      e.preventDefault()
      if(!e.repeat)this.g.command('pause')
      return
    }
    const focused=e.target.closest('button,a,input')
    if(focused&&(code==='Space'||code==='Enter')&&focused.matches(':focus-visible')){
      if(focused.dataset.key){
        e.preventDefault()
        if(!e.repeat)this.press(code,focused.dataset.key)
      }
      return
    }
    if(actions[code]){
      e.preventDefault()
      if(e.repeat)return
      focused?.blur()
      this.press(code,actions[code])
    }else if(commands[code]){
      e.preventDefault()
      if(!e.repeat)this.g.command(commands[code])
    }else if(code==='Enter'&&!e.repeat){
      e.preventDefault()
      this.press('Enter','main')
    }
  }
  press(id,action){
    if(this.held.has(id)||this.g.opened)return
    this.g.start()
    const {m}=this.g,s=m.s
    let mask
    if(action==='main'){
      mask=s.active===0||m.stat(21)?4:3
      if(!s.active)this.g.audio.sample('pull',.63,1.6,.48)
    }else if(action==='nudge'||action==='nudgeLeft'||action==='nudgeRight'){
      const b=s.balls.find(b=>b.mode===1)
      mask=action==='nudgeLeft'?8:action==='nudgeRight'?16:(b?.x>K.CX?8:16)
    }else mask=action==='left'?1:2
    this.held.set(id,{action,mask})
    this.buffer|=mask
    this.paint()
  }
  release(id){
    const h=this.held.get(id)
    if(h?.fresh){
      // A short drag may start and finish between animation frames.
      this.lastPull=h.pull
      this.buffer|=4
    }
    if(this.held.delete(id))this.paint()
  }
  clear(){
    this.buffer=0
    this.lastPull=0
    this.held.clear()
    this.g.m.act(K.ACT_RELEASE)
    this.paint()
  }
  paint(){
    for(const btn of document.querySelectorAll('button[data-key]')){
      const pressed=Array.from(this.held.values()).some(h=>h.action===btn.dataset.key||h.action.startsWith('nudge')&&btn.dataset.key==='nudge')
      btn.classList.toggle('pressed',pressed)
    }
  }
  mask(){
    let value=this.buffer,pull=this.lastPull
    this.buffer=0
    this.lastPull=0
    for(const h of this.held.values()){
      value|=h.mask
      if(h.pull){pull=h.pull;h.fresh=false}
    }
    return value|(pull<<5)
  }
  connect(pad){
    if(pad.mapping&&pad.mapping!=='standard')return
    this.focusedPad=pad.index
    this.buttons=[]
    this.using('gamepad')
    this.g.toast('Controller connected · LB / RB flip · A launches')
  }
  disconnect(){
    this.focusedPad=-1
    this.buttons=[]
    this.clear()
    this.using('keyboard')
    if(!this.g.opened&&this.g.m.s.active)this.g.command('pause')
    this.g.toast('Controller disconnected · Use touch, mouse or keyboard')
  }
  navigate(dir){
    const panel=document.querySelector('#panel')
    const els=focusables(panel)
    const active=document.activeElement
    if(!els.includes(active)){els[0]?.focus();return}
    const h=dir==='left'||dir==='right'
    const sign=dir==='left'||dir==='up'?-1:1
    if(active.matches('input[type=range]')&&h){
      if(sign<0)active.stepDown()
      else active.stepUp()
      active.dispatchEvent(new Event('input',{bubbles:true}))
      return
    }
    const a=active.getBoundingClientRect()
    const pane=active.closest('[data-pick-list]')
    if(!h&&pane){
      const group=focusables(pane)
      const other=group[group.indexOf(active)+sign]
      if(other){other.focus();return}
    }
    let distance=Infinity,nearest=null
    for(const el of els){
      if(el===active)continue
      const rect=el.getBoundingClientRect()
      const dx=rect.x+rect.width/2-a.x-a.width/2
      const dy=rect.y+rect.height/2-a.y-a.height/2
      const ahead=sign*(h?dx:dy),side=Math.abs(h?dy:dx)
      if(ahead<=5)continue
      const d=ahead+side*2.15+(h&&side>60?180:0)
      if(d<distance){distance=d;nearest=el}
    }
    if(!nearest)nearest=els[(els.indexOf(active)+sign+els.length)%els.length]
    nearest?.focus()
  }
  pad(now){
    // A policy may deny the property lookup itself. Treat losing permission
    // mid-shot the same way as unplugging the active controller.
    let list
    try{list=navigator.getGamepads?.()||[]}catch{list=[]}
    if(this.focusedPad<0){
      const pad=Array.from(list).find(p=>p?.connected&&(p.mapping==='standard'||!p.mapping))
      if(!pad)return
      this.connect(pad)
    }
    const pad=list[this.focusedPad]
    if(!pad||!pad.connected){this.disconnect();return}
    const b=pad.buttons.map(x=>!!x.pressed||x.value>.45)
    const axis=pad.axes
    b[14]||=axis[0]<-.58
    b[15]||=axis[0]>.58
    b[12]||=axis[1]<-.58
    b[13]||=axis[1]>.58
    const tap=n=>b[n]&&!this.buttons[n]
    const any=b.some((v,n)=>v&&tap(n))
    if(any){
      this.using('gamepad')
      this.g.audio.unlock()
    }
    if(this.g.opened){
      if(Math.abs(axis[3])>.18)document.getElementById('inside').scrollBy({top:axis[3]*14,behavior:'instant'})
      if(tap(1)||tap(9))this.g.back()
      else if(tap(0))document.activeElement?.click()
      else{
        const dir=[12,13,14,15].find(i=>b[i])
        if(dir!==undefined&&(tap(dir)||now>this.nextMove)){
          this.navigate(['up','down','left','right'][dir-12])
          this.nextMove=now+(tap(dir)?365:150)
        }
        if(tap(4)||tap(5)){
          const els=focusables(document.querySelector('#panel'))
          els[(els.indexOf(document.activeElement)+(tap(4)?-1:1)+els.length)%els.length]?.focus()
        }
      }
    }else{
      for(const n of [0,2,4,5,6,7,14,15]){
        const id='pad'+n
        if(tap(n))this.press(id,({0:'main',2:'nudge',4:'left',5:'right',6:'left',7:'right',14:'nudgeLeft',15:'nudgeRight'})[n])
        if(!b[n])this.release(id)
      }
      for(const [n,cmd] of [[1,'route'],[3,'shop'],[8,'log'],[9,'pause'],[12,'cast'],[13,'auto']]){
        if(tap(n))this.g.command(cmd)
      }
    }
    this.buttons=b
  }
}
