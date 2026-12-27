// Change only animation frame spacing. At equal times every byte of the
// machine and the positions of controls must agree across render qualities.
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {serve} from '../tools/serve.mjs'
import {openGame,advance} from './clock.mjs'
const local=process.env.SITE?null:await serve()
const base=process.env.SITE||local.addr
const browser=await chromium.launch()
const snapshot=page=>page.evaluate(()=>{
  const {m,view}=window.transport.g
  const rect=id=>document.querySelector(id).getBoundingClientRect().toJSON()
  return {
    bytes:btoa(String.fromCharCode(...m.memory)),clock:m.s.clock,width:view.canvas.width,
    active:m.s.active,hits:m.s.hits,
    glass:rect('#table'),left:rect('.flipper.left'),launch:rect('#primary')
  }
})
async function shot(ms){
  const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true,deviceScaleFactor:3})
  const failures=[]
  page.on('pageerror',e=>failures.push(e.message))
  try{
    await openGame(page,base+'play/',{seed:1327,mute:true})
    const before=await snapshot(page)
    await page.keyboard.down('Space')
    await advance(page,8,25)
    await page.keyboard.up('Space')
    await advance(page,1500/ms,ms)
    const halfway=await snapshot(page)
    await page.keyboard.down('ArrowLeft')
    await advance(page,150/ms,ms)
    await page.keyboard.up('ArrowLeft')
    await advance(page,1500/ms,ms)
    const end=await snapshot(page)
    assert.deepEqual(end.glass,before.glass)
    assert.deepEqual(end.left,before.left)
    assert.deepEqual(end.launch,before.launch)
    assert(halfway.hits>0&&end.active>0)
    assert.deepEqual(failures,[])
    return [before,halfway,end]
  }finally{await page.close()}
}
try{
  const regular=await shot(25)
  const slow=await shot(75)
  assert.deepEqual(regular.map(x=>x.width),[975,975,975])
  assert.deepEqual(slow.map(x=>x.width),[975,525,450])
  for(let i=0;i<regular.length;i++){
    assert.equal(regular[i].clock,slow[i].clock)
    assert(regular[i].bytes===slow[i].bytes,'State differs at checkpoint '+i)
  }
  console.log('Adaptive draw buffers 975 → 525 → 450 px. Matched physics, economy, inputs and controls.')
}finally{await browser.close();local?.server.close()}
