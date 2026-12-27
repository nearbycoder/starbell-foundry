// Test / film transport, never part of the site. Drive actual requestAnimationFrame
// callbacks at exact times, through the normal game loop and public browser inputs.
// A read-only observer on the exported Game class makes assertions possible.
// This script does not change any simulation variable or call an economic action.
export function transport({seed,storage,mute,pad=false}){
  if(storage&&!sessionStorage.getItem('primed')){
    localStorage.setItem('starbell-foundry.1',storage)
    sessionStorage.setItem('primed','1')
  }
  if(mute)localStorage.setItem('starbell-foundry.settings',JSON.stringify({mute:true}))
  if(seed){
    let state=seed
    Math.random=()=>{state=Math.imul(state,1664525)+1013904223>>>0;return state/4294967296}
  }
  const ctrl={
    index:0,mapping:'standard',connected:false,id:'Test pad',
    buttons:Array.from({length:17},()=>({value:0,pressed:false,touched:false})),axes:[0,0,0,0]
  }
  if(pad)Object.defineProperty(navigator,'getGamepads',{value:()=>ctrl.connected?[ctrl]:[]})
  let n=1,t=10
  const q=new Map()
  window.requestAnimationFrame=fn=>{q.set(n,fn);return n++}
  window.cancelAnimationFrame=id=>q.delete(id)
  Object.defineProperty(performance,'now',{value:()=>t})
  const next=(ms=1000/30)=>{
    if(!Number.isFinite(ms))throw Error('Invalid clock step')
    t+=ms
    const callbacks=[...q.values()]
    q.clear()
    if(!callbacks.length)throw Error('No frame was scheduled')
    for(const fn of callbacks)fn(t)
  }
  window.transport={
    ctrl,next,clock:()=>t,errors:[],
    hold:(index,pressed)=>Object.assign(ctrl.buttons[index],{value:pressed?1:0,pressed,touched:pressed}),
    press(index){
      this.hold(index,true)
      next()
      this.hold(index,false)
      next()
    },
    connect(){
      ctrl.connected=true
      next()
    },
    disconnect(){
      ctrl.connected=false
      next()
    }
  }
}
export async function observe(){
  const {Game}=await import('./js/game.js')
  const old=Game.prototype.frame
  Game.prototype.frame=function(t){
    window.transport.g=this
    return old.call(this,t)
  }
  window.transport.next()
}
export async function openGame(page,url,options={}){
  page.setDefaultTimeout(10000)
  await page.addInitScript(transport,options)
  await page.goto(url)
  await page.waitForFunction(()=>document.querySelector('#loading')?.hidden===true,null,{polling:35,timeout:14000})
  await page.evaluate(observe)
  await page.evaluate(()=>document.fonts.ready)
}
export const advance=(page,n=1,dt=1000/30)=>page.evaluate(([n,dt])=>{for(let i=0;i<n;i++)window.transport.next(dt)},[n,dt])
export async function report(page){
  return page.evaluate(()=>{
    const {g}=window.transport
    const m=g.m,s=m.s
    return {
      pane:g.opened,kind:g.controls.kind,mode:s.mode,bells:s.bells,
      parts:s.parts.slice(),wallet:s.ingots,progress:s.progress,ready:!!m.stat(2),
      score:s.score,active:s.active,note:s.note,launches:s.launches,hits:s.hits,route:s.tactic,
      flips:s.angles.slice().join(),activeElement:document.activeElement?.outerHTML.slice(0,108),
      time:s.clock,auto:s.auto,medals:s.medals,drive:s.drive,aim:s.guide,layout:s.layout,order:s.order,muted:g.options.mute
    }
  })
}
