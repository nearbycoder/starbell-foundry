// Profile real frame intervals and the main-thread work in a running browser.
// Virtual touch sizes use the host CPU and GPU. RATE optionally applies
// Chromium's synthetic CPU throttling to all three sizes.
// Results depend on host and renderer. Jank is diagnostic, not a pass threshold.
import {chromium} from 'playwright'
import {serve} from '../tools/serve.mjs'
import {newGame,Pilot} from './pilot.mjs'
import {serialize,keys} from '../docs/play/js/storage.js'
import {K} from '../docs/play/js/machine.js'
import assert from 'node:assert/strict'

const local=process.env.SITE?null:await serve()
const url=(process.env.SITE||local.addr)+'play/'
const game=newGame(83922),p=new Pilot(game,'heat')
p.run(s=>s.bells===5)
game.act(K.ACT_AUTOMATIC,1)
p.run(s=>s.active>=3&&s.splits>8)
const duration=+process.env.MS||6000
const rate=Number(process.env.RATE||1)
assert(Number.isFinite(rate)&&rate>=1&&rate<=12)
if(rate>1)console.log('Chromium CPU throttling ×'+rate)
const browser=await chromium.launch()
try{
  for(const [width,height,deviceScaleFactor] of [[1440,900,1],[390,844,3],[820,1180,2]]){
    const hasTouch=deviceScaleFactor>1
    const page=await browser.newPage({viewport:{width,height},isMobile:hasTouch,deviceScaleFactor,hasTouch})
    const errors=[]
    page.on('pageerror',error=>errors.push(error.message))
    await page.addInitScript(({keys,save})=>{
      localStorage.setItem(keys.main,save)
      localStorage.setItem(keys.settings,JSON.stringify({mute:true}))
    },{keys,save:serialize(game)})
    if(rate>1){
      const cdp=await page.context().newCDPSession(page)
      await cdp.send('Emulation.setCPUThrottlingRate',{rate})
    }
    await page.goto(url)
    await page.waitForSelector('dialog[open]')
    if(process.env.STYLE)await page.addStyleTag({content:process.env.STYLE})
    await page.locator('dialog [data-do="resume"]').click()
    const report=await page.evaluate(async({duration,rate})=>{
      const {Game}=await import('./js/game.js')
      const frame=Game.prototype.frame,ballCounts=[]
      const samples=[],steps=[]
      // Let the renderer measure two full windows on a throttled host.
      const start=performance.now()+(rate>1?3350:500)
      let first,last
      const result=await new Promise(resolve=>{
        Game.prototype.frame=function(t){
          const now=performance.now()
          frame.call(this,t)
          if(t<start)return
          if(!first)first=t
          if(last)samples.push(t-last)
          steps.push(performance.now()-now)
          last=t
          ballCounts.push(this.m.s.active)
          if(t-first<duration)return
          Game.prototype.frame=frame
          const percentile=(arr,q)=>+arr.sort((a,b)=>a-b)[Math.floor(arr.length*q)].toFixed(2)
          resolve({
            frames:samples.length,fps:+(samples.length*1000/(t-first)).toFixed(1),
            frameMs:[percentile(samples,.5),percentile(samples,.95)],
            workMs:[percentile(steps,.5),percentile(steps,.95)],
            over50ms:samples.filter(ms=>ms>50.1).length,
            stars:Math.max(...ballCounts),canvasWidth:this.view.canvas.width
          })
        }
      })
      return result
    },{duration,rate})
    console.log(width+'×'+height+' @'+deviceScaleFactor+'x',JSON.stringify(report))
    assert.deepEqual(errors,[])
    assert(report.frames&&report.stars>=2)
    await page.close()
  }
}finally{
  await browser.close()
  local?.server.close()
}
