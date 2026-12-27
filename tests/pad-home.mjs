// Simulate a standard controller on the real landing page, including an
// initially held button. Also test a browser that denies access to gamepads.
import {chromium} from 'playwright'
import {serve} from '../tools/serve.mjs'
import assert from 'node:assert/strict'
const local=process.env.SITE?null:await serve()
const addr=process.env.SITE||local.addr
const b=await chromium.launch()
try{
  const page=await b.newPage({viewport:{width:1280,height:768},reducedMotion:'reduce'})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  await page.addInitScript(()=>{
    const pad=window.fakePad={connected:true,index:0,mapping:'standard',axes:[0,0,0,0],buttons:Array.from({length:17},(_,n)=>({pressed:n===0,value:n===0?1:0}))}
    Object.defineProperty(navigator,'getGamepads',{value:()=>pad.connected?[pad]:[]})
  })
  await page.goto(addr)
  await page.waitForFunction(()=>document.activeElement===document.getElementById('play'))
  const press=index=>page.evaluate(async n=>{
    const pad=window.fakePad
    const tick=()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)))
    if(n==='stick')pad.axes[0]=.88
    else if(n!==null)pad.buttons[n].pressed=true
    await tick()
    for(const b of pad.buttons){b.pressed=false;b.value=0}
    pad.axes[0]=0
    await tick()
  },index)
  await press(null)
  assert.equal(page.url(),addr)
  assert.equal(await page.locator('[data-kind=pad]').getAttribute('aria-pressed'),'true')
  await press('stick')
  assert.equal(await page.evaluate(()=>document.activeElement.dataset.open),'film')
  await press(0)
  assert(await page.locator('#film').isVisible())
  await press(1)
  assert(!(await page.locator('#film').isVisible()))
  for(let i=0;i<6&&!(await page.evaluate(()=>document.activeElement.id==='expand'));i++)await press(13)
  assert.equal(await page.evaluate(()=>document.activeElement.id),'expand')
  await press(0)
  assert(await page.locator('#light').isVisible())
  await press(15)
  assert.equal(await page.locator('#lightTitle').textContent(),'Workshop')
  await press(1)
  await page.evaluate(()=>window.fakePad.connected=false)
  await page.waitForFunction(()=>document.querySelector('[data-kind=keyboard]').getAttribute('aria-pressed')==='true')
  const denied=await b.newPage()
  denied.on('pageerror',e=>errors.push(e.message))
  await denied.addInitScript(()=>Object.defineProperty(navigator,'getGamepads',{value:()=>{throw new DOMException('Unavailable','NotAllowedError')}}))
  await denied.goto(addr)
  await denied.click('#play')
  await denied.waitForSelector('#loading',{state:'hidden'})
  await denied.keyboard.press('Space')
  await denied.waitForFunction(()=>document.querySelector('#mainLabel').textContent!=='Launch')
  assert.deepEqual(errors,[])
  console.log('Gamepad focus, stick, gallery, trailer open/close, held button, disconnect and restricted API passed.')
}finally{await b.close();local?.server.close()}
