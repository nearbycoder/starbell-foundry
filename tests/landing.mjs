import {chromium,webkit,firefox} from 'playwright'
import {serve} from '../tools/serve.mjs'
import {keys} from '../docs/play/js/storage.js'
import {gallery} from '../docs/gallery.js'
import assert from 'node:assert/strict'

const local=process.env.SITE?null:await serve()
const addr=process.env.SITE||local.addr
const options=process.argv.slice(2)

async function trailer(p,engine){
  await p.click('[data-open=film]')
  await p.waitForSelector('#film[open]')
  await p.waitForFunction(()=>{
    const v=document.querySelector('video')
    if(v.error)throw Error(v.error.message)
    return v.currentTime>.39&&v.textTracks[0]?.cues?.length===17
  })
  const state=await p.evaluate(()=>{
    const v=document.querySelector('video')
    return {resolution:[v.videoWidth,v.videoHeight],mode:v.textTracks[0].mode,seconds:v.duration,src:v.currentSrc}
  })
  console.log(engine,'player',JSON.stringify(state))
  assert.deepEqual(state.resolution,[1280,720])
  assert.equal(state.mode,'showing')
  assert(Math.abs(state.seconds-46.4)<.1)
  const full=engine==='chromium'&&process.env.WATCH
  if(full){
    await p.waitForFunction(()=>document.querySelector('video').ended,null,{timeout:85000})
    const stats=await p.evaluate(()=>{
      const v=document.querySelector('video'),q=v.getVideoPlaybackQuality()
      return {end:v.currentTime,frames:q.totalVideoFrames,dropped:q.droppedVideoFrames}
    })
    console.log('Full trailer',stats)
    assert(stats.end>46.2&&stats.frames>=1350)
  }
  await p.evaluate(async()=>{
    const v=document.querySelector('video')
    v.currentTime=19.97
    await v.play()
  })
  await p.waitForFunction(()=>!document.querySelector('video').seeking&&document.querySelector('video').currentTime>20.06)
  const caption=await p.evaluate(()=>document.querySelector('video').textTracks[0].activeCues?.[0]?.text)
  assert.match(caption,/apprentice hammer/)
  await p.keyboard.press('Escape')
  await p.waitForFunction(()=>document.querySelector('video').paused)
  await p.click('[data-open=film]')
  await p.waitForFunction(()=>document.querySelector('video').currentTime>20.42)
  await p.evaluate(()=>document.querySelector('video').currentTime=44.7)
  await p.waitForFunction(()=>document.querySelector('video').ended)
  await p.click('#film [data-close]')
  await p.waitForSelector('dialog[open]',{state:'detached'})
}
async function landing(browser,name){
  const handheld=name==='webkit'
  const p=await browser.newPage({viewport:handheld?{width:390,height:844}:{width:1440,height:900},hasTouch:handheld})
  p.setDefaultTimeout(22000)
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.on('response',r=>{if(r.status()>=400)errors.push([r.status(),r.url()])})
  try{
    await p.goto(addr)
    await p.waitForSelector('#dashes button')
    assert.equal(await p.title(),'Starbell Foundry · A pinball adventure')
    assert(await p.locator('#play').isVisible())
    await trailer(p,name)
    await p.click('#listen')
    await p.waitForFunction(()=>document.querySelector('#iona').currentTime>.18)
    await p.click('#expand')
    assert(await p.locator('#iona').evaluate(e=>e.paused))
    for(const [i,[,title]] of gallery.entries()){
      if(i)await p.keyboard.press('ArrowRight')
      assert.equal(await p.textContent('#lightTitle'),title)
      await p.locator('#large').evaluate(img=>img.decode())
      assert.equal(await p.locator('#large').evaluate(img=>img.naturalWidth),1600)
    }
    await p.click('#light [data-step="1"]')
    assert.equal(await p.textContent('#lightTitle'),gallery[0][1])
    await p.click('#light [data-close]')
    for(const control of ['pad','pointer','keyboard']){
      await p.click('[data-kind='+control+']')
      assert.equal(await p.locator('#bindings > div').count(),7)
      assert.equal(await p.locator('[data-kind='+control+']').getAttribute('aria-pressed'),'true')
    }
    await p.click('[data-open=cast]')
    await p.waitForSelector('#cast[open]')
    await p.keyboard.press('Escape')
    if(name!=='firefox'){
      await p.evaluate(key=>localStorage.setItem(key,JSON.stringify({music:37,reduce:true})),keys.settings)
      const use=selector=>handheld?p.tap(selector):p.click(selector)
      await use('#locker')
      await p.locator('#peal:enabled').waitFor()
      if(handheld)await use('#lockSound')
      for(let i=0;i<3;i++){
        await use('#peal')
        await p.waitForFunction(()=>document.querySelector('#heard').textContent.startsWith('Your turn.'))
        const sequence=(await p.textContent('#heard')).match(/Sun|Moon|Star/g)
        assert.equal(sequence.length,i+3)
        if(i===0){
          await use('[data-tooth="1"]')
          assert.match(await p.textContent('#heard'),/^Try again/)
        }
        for(const n of sequence){
          const tooth=1+['Sun','Moon','Star'].indexOf(n)
          if(handheld)await use('[data-tooth="'+tooth+'"]')
          else await p.keyboard.press(String(tooth))
        }
        assert.equal(await p.locator('.wheels .open').count(),i+1)
      }
      assert(await p.locator('#reward').isVisible())
      const settings=await p.evaluate(key=>JSON.parse(localStorage.getItem(key)),keys.settings)
      assert.deepEqual(settings,{music:37,reduce:true,midnight:true})
      await use('#reward a')
      await p.waitForSelector('body.midnight.reduced')
    }else await p.click('#play')
    await p.waitForSelector('#loading',{state:'hidden'})
    assert.equal(p.url(),new URL('play/',addr).href)
    assert.deepEqual(errors,[])
    console.log(name,'gallery, controls, credits, voice, navigation and media passed'+(name==='firefox'?'':handheld?' · touch lock':' · keyboard lock'))
  }finally{await p.close()}
}
async function homeLayout(browser){
  const p=await browser.newPage({reducedMotion:'reduce'})
  await p.goto(addr)
  await p.evaluate(()=>document.fonts.ready)
  for(const [width,height] of [[320,568],[360,640],[390,844],[430,932],[568,320],[740,360],[844,390],[768,1024],[820,1180],[890,900],[930,790],[1024,600],[1280,720],[1366,768],[1440,900],[1920,1080],[2560,1440]]){
    await p.setViewportSize({width,height})
    const issues=await p.evaluate(()=>{
      const problems=[]
      if(document.documentElement.scrollWidth>innerWidth+1)problems.push('horizontal overflow')
      for(const btn of document.querySelectorAll('header a,button,.btn,h1,.finePrint,h2')){
        if(!btn.offsetWidth||btn.closest('dialog'))continue
        const pos=btn.getBoundingClientRect()
        if(pos.right>innerWidth+.5||pos.left<-.5)problems.push(btn.id||btn.textContent.trim())
      }
      const cta=document.querySelector('#play').getBoundingClientRect()
      if(cta.top>=innerHeight&&innerWidth/innerHeight<1)problems.push('Play below fold')
      return problems
    })
    assert.deepEqual(issues,[],'Home '+width+'×'+height+' '+issues.join(', '))
    for(const opener of ['[data-open=film]','#expand']){
      await p.click(opener)
      const overflow=await p.evaluate(()=>{
        const dlg=document.querySelector('dialog[open]')
        const links=Array.from(dlg.querySelectorAll('button,a,video'))
        const {top,bottom}=dlg.getBoundingClientRect()
        return links.filter(el=>{
          const r=el.getBoundingClientRect()
          return r.top<top||r.bottom>bottom||r.right>innerWidth||r.left<0
        }).map(el=>el.id||el.className||el.textContent)
      })
      assert.deepEqual(overflow,[],'Dialog '+opener+' '+width+'×'+height+' '+overflow.join(', '))
      await p.keyboard.press('Escape')
    }
  }
  await p.close()
  console.log('17 home layouts passed')
}
try{
  for(const [name,engine] of Object.entries({chromium,firefox,webkit})){
    if(options.length&&!options.includes(name))continue
    const b=await engine.launch(name==='webkit'&&process.env.STARBELL_WEBKIT?{executablePath:process.env.STARBELL_WEBKIT}:{})
    try{
      if(name==='chromium')await homeLayout(b)
      await landing(b,name)
    }finally{await b.close()}
  }
}finally{local?.server.close()}
