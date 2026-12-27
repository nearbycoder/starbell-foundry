// Starbell Foundry • editorial timeline at 30 frames per second.
// Run node studio/trailer.mjs [shot ...] to photograph selected shots
// or the whole cut, then node studio/mix.mjs to conform and mix both sizes.
import {studio,shoot,renderPath} from './capture.mjs'
import {newGame,Pilot} from '../tests/pilot.mjs'
import {serialize} from '../docs/play/js/storage.js'
import {K} from '../docs/play/js/machine.js'
import {writeFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'

const clamp=x=>Math.max(0,Math.min(1,x))
// Lens keyframes are [frame, zoom, center x, center y].
const pan=(...keys)=>(frame,frames)=>{
  const b=keys.findIndex(([at])=>at===-1||at>frame)
  if(b<1)return keys.at(-1).slice(1)
  const [start,...a]=keys[b-1],[end,...z]=keys[b]
  const x=clamp((frame-start)/((end===-1?frames-1:end)-start))
  const u=x*x*(3-2*x)
  return a.map((n,i)=>n+(z[i]-n)*u)
}
function ready(part,extra=0){
  const m=newGame(5961)
  const p=new Pilot(m,'steam',{noBuy:part===0,noCast:true})
  p.run(()=>part===-1?m.stat(2):m.part(part,1)===0)
  if(extra){
    assert(m.act(K.ACT_BUY,part))
    p.options.noBuy=true
    p.advance(extra)
  }
  return serialize(m)
}
const press=key=>page=>page.keyboard.press(key)
const openPart=id=>async page=>{
  await page.keyboard.press('w')
  await page.evaluate(id=>{
    document.querySelector('[data-do="branch"][data-x="'+Math.floor(id/12)+'"]').click()
    document.querySelector('[data-do="part"][data-x="'+id+'"]').click()
  },id)
  await page.evaluate(()=>document.fonts.ready)
}
const buy=id=>async page=>{
  const actual=await page.evaluate(()=>{
    const btn=document.getElementById('buy')
    if(!btn||btn.disabled)throw Error('Purchase unavailable')
    btn.click()
    return Number(btn.dataset.x)
  })
  assert.equal(actual,id)
}
const panel=()=> 'panel'
async function title(spec,browser,addr){
  const page=await browser.newPage({viewport:{width:1920,height:1080}})
  const errors=[]
  page.on('pageerror',e=>errors.push(e))
  await page.route('**/title.html',route=>route.fulfill({path:fileURLToPath(new URL('title.html',import.meta.url)),contentType:'text/html'}))
  await page.goto(addr+'title.html')
  await page.evaluate(async()=>{
    const art=new Image()
    art.src='art/aurora.webp'
    await Promise.all([document.fonts.ready,art.decode()])
  })
  return {page,errors}
}
const cuts=[
  // An invitation and the mechanical answer.
  {id:'quay',frames:120,delay:39,density:1.5,view:pan([0,1.52,.342,.332],[-1,1,.5,.5])},
  {id:'clock',frames:90,delay:105,source:{layout:1,seed:883},density:2,
    settings:{pull:.91666,guide:8},view:pan([0,2.97,.487,.388],[17,2.99,.487,.685],[29,2.89,.49,.572],[42,2.97,.489,.654],[62,3.18,.488,.716],[76,3.13,.49,.715],[-1,3.02,.488,.557])},
  // Follow the release, then hold the whole cabinet for the left flip.
  {id:'spring',frames:68,density:2,settings:{pull:.74},
    view:pan([0,3.75,.580,.783],[19,3.16,.572,.755],[26,2.82,.557,.621],[36,2.73,.506,.208],[-1,2.97,.486,.241])},
  {id:'shower',frames:134,delay:65,source:{layout:1,auto:false},settings:{pull:.91666,guide:2.35},
    verify:({events})=>assert(events.some(([n,k])=>n===143&&k==='EV_JACK'))},
  {id:'quench',frames:90,delay:60,density:2,source:{layout:2,seed:672},settings:{pull:.73,guide:1.03},
    view:pan([0,2.97,.49,.232],[56,3.20,.489,.201],[-1,3.37,.489,.187])},
  {id:'heat',frames:79,delay:23,source:{district:1,style:'heat',route:1},settings:{pull:.52},
    verify:({events})=>assert(events.some(([,k])=>k==='EV_BURN'))},
  // Real purchases. The machine is running when we cut back to the apron.
  {id:'hammer',frames:65,source:ready(0),steps:{0:openPart(0),35:buy(0)},mode:panel,density:1.75,
    view:pan([0,1.4,.516,.509],[-1,1.50,.54,.50])},
  {id:'anvil',frames:27,source:ready(0,74),density:2,view:pan([0,4.18,.433,.795],[-1,3.88,.446,.786])},
  {id:'wind',frames:43,source:ready(37),steps:{0:openPart(37),23:buy(37)},mode:panel,density:1.75,
    view:pan([0,1.51,.54,.50],[-1,1.38,.503,.50])},
  {id:'hands',frames:51,delay:156,source:{district:1,style:'steam',auto:true},settings:{hands:false},density:2,
    view:pan([0,3.04,.488,.464],[17,3.02,.49,.735],[32,2.98,.487,.463],[-1,3.02,.488,.511])},
  // Two stars turn into three as the jackpot lights.
  {id:'twins',frames:101,delay:87,source:{district:4,style:'heat',auto:false},settings:{pull:21.5/30},
    verify:({events})=>assert(events.some(([n,k])=>n>90&&k==='EV_SPLIT'))},
  {id:'cast',frames:58,source:ready(-1),steps:{23:press('b')},mode:f=>f<23?'live':'panel',density:1.65,
    view:pan([0,1.83,.289,.515],[21,1.62,.318,.55],[27,1.24,.5,.5],[-1,1.48,.5,.5]),
    verify:({events})=>assert(events.some(([,k])=>k==='EV_DISTRICT'))},
  {id:'seed',frames:36,delay:79,source:{district:2,style:'bank',layout:2}},
  {id:'tram',frames:36,delay:103,source:{district:3,style:'loop',layout:1}},
  {id:'crown',frames:64,delay:112,source:{district:5,style:'steam'}},
  // Drop the orchestra. Leave room for an answer from underneath the floor.
  {id:'below',frames:74,delay:81,source:{district:6,style:'loop'},density:2,
    view:pan([0,3.12,.469,.365],[-1,2.85,.473,.43])},
  {id:'chorus',frames:101,delay:155,source:{district:6,style:'loop'},density:1.5,
    view:pan([0,1,.5,.5],[53,1,.5,.5],[-1,1.21,.49,.413]),
    verify:({events})=>assert(events.some(([n,k])=>n>170&&k==='EV_CHORD'))},
  {id:'title',frames:155,mode:()=> 'title',play:title}
]
const edit=[]
let position=0
for(const {id,frames} of cuts){
  edit.push({id,position,frames})
  console.log((position/30).toFixed(2),id)
  position+=frames
}
console.log('Length',(position/30).toFixed(3))
await studio(async(browser,addr)=>{
  const filter=process.argv.slice(2)
  for(const cut of cuts)if(!filter.length||filter.includes(cut.id)){
    await shoot(cut,browser,addr)
  }
  writeFileSync(renderPath+'timeline.json',JSON.stringify(edit,null,2)+'\n')
})
