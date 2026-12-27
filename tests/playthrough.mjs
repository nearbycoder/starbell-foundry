// Run with node tests/playthrough.mjs [mouse|touch|tablet|keyboard|gamepad].
// Actual browser events serve, shop and progress. The clock advances faster than
// wall time for the long stretches after the machine is automated.
import assert from 'node:assert/strict'
import {chromium} from 'playwright'
import {serve} from '../tools/serve.mjs'
import {openGame,report,advance} from './clock.mjs'

const modes={
  mouse:[1440,900],touch:[390,844],tablet:[820,1180],keyboard:[1280,800],gamepad:[1366,768]
}
export async function operate(page,mode,selector){
  const coords=await page.evaluate(selector=>{
    const button=Array.from(document.querySelectorAll(selector)).find(b=>b.offsetWidth&&b.offsetHeight&&!b.closest('[hidden]'))
    if(!button||button.disabled)throw Error('Not available: '+selector+' in '+window.transport.g.opened)
    button.scrollIntoView({block:'nearest',inline:'nearest',behavior:'instant'})
    const rect=button.getBoundingClientRect()
    const x=rect.x+rect.width/2,y=rect.y+rect.height/2
    if(!button.contains(document.elementFromPoint(x,y)))throw Error('Covered at '+x+','+y+' '+selector+' by '+document.elementFromPoint(x,y)?.outerHTML.slice(0,130))
    return {x,y}
  },selector)
  if(mode==='touch'||mode==='tablet')await page.touchscreen.tap(coords.x,coords.y)
  else if(mode==='mouse')await page.mouse.click(coords.x,coords.y)
  else if(mode==='keyboard'){
    for(let n=0;n<80;n++){
      const here=await page.evaluate(s=>document.activeElement.matches(s),selector)
      if(here)break
      await page.keyboard.press('Tab')
    }
    assert(await page.evaluate(s=>document.activeElement.matches(s),selector),'Keyboard cannot reach '+selector)
    await page.keyboard.press('Enter')
  }else{
    await page.evaluate(s=>{
      for(let i=0;i<80&&!document.activeElement.matches(s);i++)window.transport.press(5)
      if(!document.activeElement.matches(s))throw Error('Controller cannot reach '+s)
      window.transport.press(0)
    },selector)
  }
  await advance(page)
}

export async function play(mode,url,browser){
  const [width,height]=modes[mode]
  const touch=mode==='touch'||mode==='tablet',pad=mode==='gamepad',keys=mode==='keyboard'
  const page=await browser.newPage({viewport:{width,height},reducedMotion:'reduce',hasTouch:touch,isMobile:touch})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  const click=selector=>operate(page,mode,selector)
  const btn=cmd=>click('dialog [data-do="'+cmd+'"]')
  const action=async(key,index,selector)=>{
    if(keys)await page.keyboard.press(key)
    else if(pad)await page.evaluate(i=>window.transport.press(i),index)
    else return click(selector)
    await advance(page)
  }
  const main=()=>action('Space',0,'#primary')
  const buy=async id=>{
    const status=await page.evaluate(id=>window.transport.g.m.part(id,1),id)
    if(status!==0)return false
    await action('w',3,'#shop')
    const target='dialog [data-do=part][data-x="'+id+'"]'
    if(!(await page.locator(target).count())){
      const branch='[data-do=branch][data-x="'+Math.floor(id/12)+'"]'
      if(!await page.locator('#branchList '+branch).isVisible())await btn('directory')
      await click('dialog '+branch)
    }
    if(!await page.locator(target+'[aria-pressed=true]').count())await click(target)
    await click('#buy')
    if((await report(page)).pane==='bench')await btn('confirmBuy')
    const actual=await report(page)
    assert(actual.parts[id],'purchase '+id+' failed')
    await btn('resume')
    return true
  }
  try{
    await openGame(page,url,{seed:37033+width,mute:true,pad})
    if(pad)await page.evaluate(()=>window.transport.connect())
    await action('p',9,'#pause')
    await btn('settings')
    await click('[data-opt=guide]')
    assert.equal((await report(page)).aim,0)
    await click('[data-opt=guide]')
    await btn('resume')
    await action('c',1,'#route')
    assert.equal((await report(page)).route,1)
    await action('c',1,'#route')
    assert.equal((await report(page)).route,0)
    await main()
    await advance(page,17,95)
    const opening=await report(page)
    assert.equal(opening.launches,1)
    assert(opening.hits>0)
    assert.equal(opening.kind,touch?'touch':mode)
    await action('ArrowLeft',4,'.flipper.left')
    assert((await page.evaluate(()=>window.transport.g.m.s.angles[0]))>0)
    await action('ArrowRight',5,'.flipper.right')
    assert((await page.evaluate(()=>window.transport.g.m.s.angles[1]))>0)
    await action('ArrowUp',2,'.flipper.center')
    if(pad){
      await page.evaluate(()=>window.transport.disconnect())
      assert.equal((await report(page)).pane,'pause')
      await page.evaluate(()=>window.transport.connect())
      await btn('resume')
    }
    // Until the Winder and pawls arrive, the player handles every relaunch.
    let first,clockwork
    for(const id of [0,36,37]){
      for(let i=0;i<200;i++){
        if(await buy(id))break
        const {active,guide}=await page.evaluate(()=>({active:window.transport.g.m.s.active,guide:window.transport.g.m.stat(21)}))
        if(!active||guide)await main()
        await advance(page,14,90)
      }
      const r=await report(page)
      assert(r.parts[id])
      if(id===0)first=r.time
      if(id===37)clockwork=r.time
    }
    // Swap a mounted layout. A live dock requires an explicit decision.
    await action('p',9,'#pause')
    await btn('rig')
    await click('[data-do=layout][data-x="1"]')
    await btn('applyRig')
    if((await report(page)).pane==='confirm-rig')await btn('dock')
    assert.equal((await report(page)).layout,1)
    if(!(await report(page)).active)await main()

    const path=[24,1,60,38,39,48,13,12,2,25,37,73,72,84,26,28,3,40,41,42,43,27,29,30,31,32,33,34,35,44,45,46,47,4,5,6,7,8,9,10,11,61,62,85,86]
    const shifts=[]
    for(let turn=0;turn<220;turn++){
      const point=await report(page)
      if(point.mode===1)break
      assert.equal(point.pane,'')
      if(point.ready){
        await action('b',12,touch?'#miniGoal':'#cast')
        const r=await report(page)
        assert.equal(r.pane,'district')
        assert.equal(r.bells,shifts.length+1)
        shifts.push(Math.round(r.time))
        if(r.bells===6){
          await btn('intro')
          await btn('nextIntro')
          await btn('resume')
        }else if(r.bells===1){
          await btn('rig')
          await click('dialog [data-do=rigTab][data-x="1"]')
          await click('dialog [data-do=drive][data-x="2"]')
          await btn('applyRig')
          assert.equal((await report(page)).drive,2)
        }else await btn('resume')
        continue
      }
      const next=await page.evaluate(ids=>ids.filter(id=>window.transport.g.m.part(id,1)===0).slice(0,2),path)
      for(const id of next)await buy(id)
      await page.evaluate(()=>{
        const {g,next}=window.transport
        for(let tick=0;tick<305&&!g.m.stat(2);tick++)next(96)
      })
    }
    assert.equal(shifts.length,6)
    assert.equal((await report(page)).mode,1)
    for(let loop=0;loop<35;loop++){
      const state=await report(page)
      if(state.mode===2)break
      if(!state.active||await page.evaluate(()=>window.transport.g.m.stat(21)))await main()
      await page.evaluate(()=>{
        const {g,next}=window.transport
        for(let i=0;i<85&&!g.m.stat(21)&&g.m.s.mode===1;i++)next(80)
      })
    }
    const finale=await report(page)
    assert.equal(finale.note,13)
    assert.equal(finale.pane,'victory')
    await btn('dawn')
    await btn('dawn')
    await btn('dawn')
    await btn('credits')
    await btn('tables')
    await click('[data-do=district][data-x="0"]')
    await click('[data-do=remix][data-x="1"]')
    await btn('free')
    assert.equal((await report(page)).mode,3)
    await main()
    await advance(page,36,94)
    assert((await report(page)).active>0)
    assert.deepEqual(errors,[])
    console.log(mode,{hammer:Math.round(first),automation:Math.round(clockwork),shifts,finish:Math.round(finale.time),parts:finale.parts.filter(Boolean).length,notes:finale.note})
  }catch(error){
    const state=await report(page).catch(()=>({}))
    console.error(mode,errors,{...state,parts:state.parts?.map((p,i)=>p?i:-1).filter(i=>i>=0)})
    throw error
  }finally{await page.close()}
}
if(import.meta.url===new URL('file://'+process.argv[1]).href){
  const local=process.env.SITE?null:await serve()
  const addr=process.env.SITE||local.addr
  const browser=await chromium.launch()
  try{
    for(const mode of process.argv.length>2?process.argv.slice(2):Object.keys(modes)){
      await play(mode,addr+'play/',browser)
    }
  }finally{
    local?.server.close()
    await browser.close()
  }
}
