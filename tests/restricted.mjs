// A privacy-restricted phone can still play, read speech and take a save
// home. No resource should leave this project's path on the way, except the
// homepage's anonymous counter.
import {chromium} from 'playwright'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {inspect} from '../docs/play/js/storage.js'
import {module} from './pilot.mjs'
import {serve} from '../tools/serve.mjs'
const local=process.env.SITE?null:await serve()
const root=process.env.SITE||local.addr
const browser=await chromium.launch()
try{
  const context=await browser.newContext({acceptDownloads:true,viewport:{width:355,height:760},isMobile:true,hasTouch:true})
  const page=await context.newPage()
  const errors=[],outside=[],requests=new Set()
  page.on('pageerror',error=>errors.push(error.message))
  page.on('request',r=>{
    if(r.url().startsWith('blob:')||r.url().startsWith('data:'))return
    if(!r.url().startsWith(root)&&!r.url().startsWith('https://app.bloodhog.com/'))outside.push(new URL(r.url()).host)
    requests.add(r.url())
  })
  await page.addInitScript(()=>{
    Object.defineProperty(window,'localStorage',{get(){throw new DOMException('Blocked','SecurityError')}})
    Object.defineProperty(navigator,'getGamepads',{get(){throw new DOMException('Blocked','SecurityError')}})
    for(const k of ['AudioContext','webkitAudioContext'])Object.defineProperty(window,k,{get(){throw new DOMException('Blocked','SecurityError')}})
  })
  page.setDefaultTimeout(11000)
  await page.goto(root)
  await page.tap('#play')
  await page.waitForSelector('#loading',{state:'hidden'})
  await page.waitForSelector('#toast')
  assert.match(await page.innerText('#toast'),/storage is unavailable/i)
  await page.tap('#primary')
  await page.waitForFunction(()=>document.querySelector('#score').textContent!=='000,000')
  await page.waitForSelector('#caption')
  assert.match(await page.innerText('#caption'),/Pull the spring/)
  await page.tap('button[data-do=pause]')
  await page.tap('dialog [data-do=saves]')
  assert.match(await page.innerText('dialog'),/Storage is unavailable/)
  const [out]=await Promise.all([page.waitForEvent('download'),page.tap('dialog [data-do=export]')])
  const save=inspect(module,readFileSync(await out.path(),'utf8'))
  assert(save.machine.s.hits>0)
  assert.equal(save.machine.s.bells,0)
  assert.deepEqual(errors,[])
  assert.deepEqual(outside,[])
  console.log(root,requests.size,'first-party requests only. Touch game and validated download with storage, gamepad and audio APIs all denied.')
}finally{await browser.close();local?.server.close()}
