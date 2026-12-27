// Device-independent browser input tests. CDP touch events are simulated
// contacts in a Chromium mobile viewport, including two independent fingers.
import {chromium} from 'playwright'
import {serve} from '../tools/serve.mjs'
import {openGame,advance,report} from './clock.mjs'
import assert from 'node:assert/strict'
const local=process.env.SITE?null:await serve()
const addr=process.env.SITE||local.addr
const browser=await chromium.launch()
try{
  for(const mode of ['drag','fast drag','touch drag','hold','tap']){
    const touch=mode==='touch drag'
    const page=await browser.newPage({viewport:touch?{width:390,height:844}:{width:1440,height:900},hasTouch:touch,isMobile:touch})
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    await openGame(page,addr+'play/',{seed:458, mute:true})
    const lane=await page.locator('.touch-zones [data-key=main]').boundingBox()
    const x=lane.x+lane.width/2,y=lane.y+lane.height*.54
    const distance=Math.min(142,lane.height*.21)*.68
    const cdp=await page.context().newCDPSession(page)
    const event=(type,...touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints})
    if(mode.endsWith('drag')){
      if(touch){
        await event('touchStart',{x,y,id:1})
        await event('touchMove',{x,y:y+distance,id:1})
      }else{
        await page.mouse.move(x,y)
        await page.mouse.down()
        await page.mouse.move(x,y+distance)
      }
      if(mode!=='fast drag'){
        await advance(page,7)
        const pull=await page.evaluate(()=>window.transport.g.m.s.pull)
        assert(Math.abs(pull-.68)<.015,'Expected .68 spring displacement. Seen '+pull)
        await advance(page,36)
        assert.equal(await page.evaluate(()=>window.transport.g.m.s.pull),pull,'Held drag must keep its setting.')
      }
      if(touch)await event('touchEnd')
      else await page.mouse.up()
    }else{
      await page.keyboard.down('Space')
      if(mode==='hold')await advance(page,20)
      await page.keyboard.up('Space')
    }
    await advance(page,4)
    const stats=await page.evaluate(()=>{
      const {s}=window.transport.g.m
      return {skill:s.skill,power:s.balls[0].power,active:s.active,held:s.held}
    })
    assert.equal(stats.active,1)
    assert.equal(stats.held,0)
    assert.equal(stats.skill,mode==='tap'?0:1)
    if(touch){
      const [left,right]=await Promise.all(['left','right'].map(async name=>{
        const b=await page.locator('.flipper.'+name).boundingBox()
        return {x:b.x+b.width/2,y:b.y+b.height/2,id:name==='left'?2:3}
      }))
      await event('touchStart',left)
      await event('touchStart',left,right)
      await advance(page,5)
      assert.equal((await report(page)).flips,'1,1')
      await event('touchEnd',right)
      await advance(page,9)
      const held=await page.evaluate(()=>window.transport.g.m.s.held)
      assert([1,2].includes(held),'One finger should remain down, got '+held)
      await event('touchCancel')
      await advance(page,12)
      assert.equal((await report(page)).flips,'0,0')
    }
    assert.deepEqual(errors,[])
    console.log(mode,stats)
    await page.close()
  }
}finally{await browser.close();local?.server.close()}
