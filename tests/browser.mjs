import {chromium,firefox,webkit} from 'playwright'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {serve} from '../tools/serve.mjs'
import {Pilot,module,newGame} from './pilot.mjs'
import {keys,serialize,inspect} from '../docs/play/js/storage.js'
const local=process.env.SITE?null:await serve()
const url=process.env.SITE||local.addr
const gameURL=new URL('play/',url).href
const selected=process.argv.slice(2)
const engines={chromium,firefox,webkit}
async function observe(page){
  await page.waitForSelector('#loading',{state:'hidden',timeout:18000})
  await page.evaluate(async()=>{
    const {Game}=await import('./js/game.js')
    const original=Game.prototype.frame
    Game.prototype.frame=function(t){window.observed=this;original.call(this,t)}
  })
  await page.waitForFunction(()=>!!window.observed)
}
async function gameSmoke(browser,engine){
  const page=await browser.newPage({viewport:{width:1280,height:800}})
  const failures=[]
  page.on('pageerror',e=>failures.push(e.message))
  page.on('response',r=>{if(r.status()>=400)failures.push(r.url()+' '+r.status())})
  page.setDefaultTimeout(12000)
  try{
    await page.goto(gameURL)
    await observe(page)
    assert(await page.evaluate(()=>!window.observed.audio.ready))
    assert(await page.evaluate(()=>document.querySelector('#fireflies').getAnimations({subtree:true}).length>0))
    await page.locator('#primary').click()
    await page.waitForFunction(()=>window.observed.audio.ctx?.state==='running')
    await page.waitForFunction(()=>window.observed.m.s.hits>=1)
    const snapshot=await page.evaluate(()=>{
      const g=window.observed
      return [g.m.s.active,g.m.s.hits,g.audio.busy,g.hud.voicing,document.querySelector('#message').textContent]
    })
    assert(snapshot[1]>=1)
    assert(snapshot[3]&&snapshot[4].startsWith('Pull the spring'))
    await page.waitForFunction(()=>window.observed.audio.song.currentTime>.1)
    const duck=await page.evaluate(()=>window.observed.audio.music.gain.value)
    assert(duck<.21,'music should duck under speech')
    await page.keyboard.press('p')
    await page.waitForSelector('dialog.pause')
    const frame=await page.evaluate(()=>window.observed.m.s.clock)
    await page.waitForFunction(()=>!window.observed.audio.busy&&!window.observed.hud.voicing)
    await page.waitForFunction(()=>window.observed.audio.music.gain.value>.28)
    assert.equal(await page.evaluate(()=>window.observed.m.s.clock),frame,'modal pause')
    await page.click('dialog [data-do=settings]')
    await page.click('[data-opt=reduce]')
    await page.click('[data-opt=flashes]')
    assert(await page.evaluate(()=>document.body.classList.contains('reduced')))
    assert(await page.evaluate(()=>document.querySelector('#fireflies').getAnimations({subtree:true}).length===0))
    await page.locator('[data-opt=music]').focus()
    await page.keyboard.press('ArrowLeft')
    assert.equal(await page.evaluate(()=>window.observed.options.music),55)
    await page.click('dialog [data-opt=mute]')
    await page.waitForFunction(()=>window.observed.audio.song.paused&&window.observed.audio.master.gain.value<.01)
    await page.click('dialog [data-opt=mute]')
    await page.waitForFunction(()=>!window.observed.audio.song.paused&&window.observed.audio.master.gain.value>.7)
    const clips=await page.evaluate(async()=>{
      const {lines}=await import('./js/lines.js')
      const files=[...Object.keys(lines),'flip','tap','kick','ding','roll','steam','pull','toll','clank']
      for(const name of files){
        const b=await window.observed.audio.load(name)
        if(!b.duration||!b.length)throw Error('Missing clip '+name)
      }
      return files.length
    })
    assert.equal(clips,25)
    await page.click('dialog [data-do=resume]')
    await page.keyboard.down('ArrowRight')
    await page.waitForFunction(()=>window.observed.m.s.angles[1]>.8)
    await page.keyboard.up('ArrowRight')
    await page.keyboard.press('w')
    await page.waitForSelector('dialog.shop')
    await page.keyboard.press('Escape')
    await page.waitForSelector('dialog',{state:'hidden'})
    await page.reload()
    await observe(page)
    await page.waitForSelector('dialog.resume')
    assert(await page.evaluate(()=>window.observed.options.reduce))
    assert.equal(await page.evaluate(()=>window.observed.m.s.held),0)
    await page.click('dialog [data-do=resume]')
    assert.deepEqual(failures,[])
    console.log(engine,'real-time launch, physics, audio, captions, settings, pause and resume passed.')
  }finally{await page.close()}
}

async function files(browser){
  const p=new Pilot(newGame(113),'steam').run(s=>s.bells===3,1000)
  const context=await browser.newContext()
  const page=await context.newPage()
  try{
    await page.addInitScript(({key,raw})=>{
      if(!sessionStorage.getItem('primed')){localStorage.setItem(key,raw);sessionStorage.setItem('primed','1')}
    },{key:keys.main,raw:serialize(p.m,Date.now()-3600000*25)})
    await page.goto(gameURL)
    await observe(page)
    await page.waitForSelector('dialog.resume')
    assert.match(await page.innerText('dialog'),/credited/)
    assert(await page.evaluate(()=>window.observed.m.s.ingots)>p.s.ingots)
    await page.click('dialog [data-do=saves]')
    const [save]=await Promise.all([page.waitForEvent('download'),page.click('[data-do=export]')])
    const bytes=await readFile(await save.path())
    assert.equal(inspect(module,bytes.toString()).machine.s.bells,3)
    await page.setInputFiles('#loadfile',{name:'broken.json',mimeType:'application/json',buffer:Buffer.from('{}')})
    await page.waitForFunction(()=>document.getElementById('modalNotice')?.textContent.includes('Invalid'))
    await page.click('dialog [data-do=reset]')
    await page.click('dialog [data-do=startOver]')
    assert.equal(await page.evaluate(()=>window.observed.m.s.bells),0)
    await page.keyboard.press('Escape')
    await page.click('dialog [data-do=saves]')
    await page.click('dialog [data-do=undo]')
    await page.click('dialog [data-do=useFile]')
    assert.equal(await page.evaluate(()=>window.observed.m.s.bells),3)
    await page.keyboard.press('p')
    await page.click('dialog [data-do=saves]')
    await page.setInputFiles('#loadfile',{name:'copy.json',mimeType:'application/json',buffer:bytes})
    await page.waitForSelector('dialog.change')
    await page.click('dialog [data-do=useFile]')
    assert.equal(await page.evaluate(()=>window.observed.m.s.bells),3)
    await page.evaluate(()=>{
      Object.defineProperty(document,'hidden',{configurable:true,value:true})
      document.dispatchEvent(new Event('visibilitychange'))
    })
    const freeze=await page.evaluate(()=>window.observed.m.s.clock)
    await page.waitForTimeout(250)
    assert.equal(await page.evaluate(()=>window.observed.m.s.clock),freeze)
    await page.evaluate(()=>{delete document.hidden;document.dispatchEvent(new Event('visibilitychange'))})
    const other=await context.newPage()
    await other.goto(gameURL)
    await other.waitForSelector('dialog.resume')
    await page.waitForSelector('dialog.conflict')
    const corrupt=await browser.newPage()
    await corrupt.addInitScript(key=>localStorage.setItem(key,'invalid'),keys.main)
    await corrupt.goto(gameURL)
    await corrupt.waitForSelector('dialog.unreadable')
    await corrupt.close()
    console.log('Browser export, invalid file, offline recap, restore, import, background freeze, two-tab conflict and corruption passed.')
  }finally{await context.close()}
}
try{
  for(const [name,engine] of Object.entries(engines)){
    if(selected.length&&!selected.includes(name))continue
    const browser=await engine.launch(name==='webkit'&&process.env.STARBELL_WEBKIT?{executablePath:process.env.STARBELL_WEBKIT}:{})
    try{
      console.log(name,browser.version())
      await gameSmoke(browser,name)
      if(name==='chromium')await files(browser)
    }finally{await browser.close()}
  }
}finally{local?.server.close()}
