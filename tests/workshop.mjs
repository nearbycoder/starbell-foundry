// Start from a completed shift and return its parts for their earned value,
// then visit every branch and buy every fitting using a small touch display.
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {serve} from '../tools/serve.mjs'
import {openGame,report} from './clock.mjs'
import {Pilot,newGame} from './pilot.mjs'
import {K,parts} from '../docs/play/js/machine.js'
import {serialize} from '../docs/play/js/storage.js'
const p=new Pilot(newGame(51203),'steam').run(s=>s.mode===2)
const {m,s}=p
assert(m.act(K.ACT_FREE,1,0))
p.order=parts.slice(0,96).map(row=>row.id)
p.run(s=>s.parts.slice(0,96).every(Boolean)&&s.ingots>=350000,7200)
assert(m.act(K.ACT_DOCK))
assert(m.act(K.ACT_REFUND,8))
const local=process.env.SITE?null:await serve()
const base=process.env.SITE||local.addr
const browser=await chromium.launch()
try{
  const page=await browser.newPage({viewport:{width:320,height:568},isMobile:true,hasTouch:true,reducedMotion:'reduce'})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  await openGame(page,base+'play/',{storage:serialize(m),mute:true})
  const tap=async selector=>{
    const el=page.locator(selector)
    await el.tap({timeout:5000})
  }
  await tap('dialog [data-do=resume]')
  await tap('#shop')
  const select=id=>tap('dialog [data-do=part][data-x="'+id+'"]')
  const shown=new Set()
  let quotes=0
  for(let b=0;b<8;b++){
    await tap('.shelfButton')
    await tap('.shelfName[data-x="'+b+'"]')
    for(const id of [...Array.from({length:12},(_,i)=>12*b+i),96+b]){
      await select(id)
      const row=await page.evaluate(()=>{
        const trial=document.querySelector('.trial')
        const label=document.querySelector('.detail h3')
        const overflow=Array.from(document.querySelectorAll('.detail, .detail button, .branchTools,.branchList, #partsList, .till, .shopHead'))
          .filter(el=>el.clientWidth>0&&el.scrollWidth>el.clientWidth+2).map(el=>el.id||el.className)
        const canvas=document.querySelector('#inset'),c=canvas.getContext('2d')
        const drawn=c.getImageData(44,44,98,98).data.some((v,i)=>i%4===3&&v>0)
        return {title:label.innerText,quoted:!!trial,drawn,overflow,description:label.nextElementSibling.innerText}
      })
      assert.equal(row.title,parts[id].name)
      assert.equal(row.description,parts[id].description)
      assert(row.drawn)
      assert.deepEqual(row.overflow,[],row.title)
      if(row.quoted)quotes++
      await tap(id<96?'#buy':'#five')
      const after=await report(page)
      assert.equal(after.parts[id],id<96?1:5,'touch purchase '+row.title)
      shown.add(id)
    }
  }
  assert.equal(shown.size,104)
  assert(quotes>=50)
  await tap('dialog [data-do=refunds]')
  await tap('dialog [data-do=refund][data-x="1"]')
  await tap('dialog [data-do=confirmRefund]')
  const end=await report(page)
  assert.equal(end.parts.slice(0,96).filter(Boolean).length,84)
  assert.equal(end.parts[97],0)
  assert.equal(end.parts[96],5)
  assert.deepEqual(errors,[])
  console.log('320×568 touch, 96 purchases, 40 training ranks, '+quotes+' numerical trials, all 104 cutaways and a full Furnace refund passed.')
}finally{await browser.close();local?.server.close()}
