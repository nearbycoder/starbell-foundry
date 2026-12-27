// Inspect visible controls in real layouts, including text-derived accessible names.
import {chromium} from 'playwright'
import {createRequire} from 'node:module'
import {newGame,Pilot} from './pilot.mjs'
import {serialize} from '../docs/play/js/storage.js'
import {serve} from '../tools/serve.mjs'
const require=createRequire(import.meta.url)
const axePath=require.resolve('axe-core/axe.min.js')
const browser=await chromium.launch()
const local=process.env.SITE?null:await serve()
const addr=process.env.SITE||local.addr
let errors=0,checks=0
const seen=new Set()
async function audit(page,name){
  const issues=await page.evaluate(async()=>{
    const {violations}=await window.axe.run(document,{
      runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa','wcag21aaa']},
      rules:{'label-content-name-mismatch':{enabled:true}},
      resultTypes:['violations']
    })
    return violations.map(v=>[v.id,v.nodes.map(n=>[n.target,n.failureSummary])])
  })
  checks++
  for(const [id,nodes] of issues)for(const [target,msg] of nodes){
    const marker=id+target
    if(seen.has(marker))continue
    seen.add(marker)
    errors++
    console.log(name,id,target.join(','),msg.replace(/\s+/g,' ').slice(0,200))
  }
}
try{
  for(const viewport of [{width:1440,height:900},{width:390,height:844}]){
    const page=await browser.newPage({viewport,reducedMotion:'reduce',hasTouch:viewport.width<600})
    const label=viewport.width+' '
    await page.goto(addr)
    await page.addScriptTag({path:axePath})
    await audit(page,label+'home')
    for(const [dialog,opener] of [['chime','#locker'],['cast','[data-open=cast]'],['light','#expand'],['film','[data-open=film]']]){
      await page.click(opener)
      await page.waitForSelector('#'+dialog+'[open]')
      await audit(page,label+dialog)
      await page.keyboard.press('Escape')
    }
    await page.goto(addr+'play/')
    await page.waitForSelector('#loading',{state:'hidden'})
    await page.addScriptTag({path:axePath})
    await audit(page,label+'initial')
    for(const [chapter,key] of [['shop','w'],['rig','g'],['log','r'],['help','h'],['pause','p']]){
      await page.keyboard.press(key)
      await page.waitForSelector('dialog.'+chapter,{timeout:3000})
      await audit(page,label+chapter)
      if(chapter==='shop'&&viewport.width===390){
        await page.click('[data-do=directory]')
        await audit(page,label+'branch picker')
        await page.click('.shelfIndex [data-x="7"]')
        await audit(page,label+'chime shop')
      }
      if(chapter==='pause'){
        await page.click('dialog [data-do="settings"]')
        await audit(page,label+'settings')
      }
      await page.keyboard.press('Escape')
    }
    await page.keyboard.press('Space')
    await page.waitForTimeout(800)
    await audit(page,label+'playing')
    await page.close()
    const game=newGame(247)
    new Pilot(game,'heat').run(s=>s.mode===2)
    const finale=await browser.newPage({viewport,reducedMotion:'reduce'})
    await finale.addInitScript(data=>localStorage.setItem('starbell-foundry.1',data),serialize(game))
    await finale.goto(addr+'play/')
    await finale.waitForSelector('dialog[open]')
    await finale.addScriptTag({path:axePath})
    await audit(finale,label+'victory resume')
    await finale.keyboard.press('Enter')
    await audit(finale,label+'ending')
    await finale.close()
  }
} finally {
  await browser.close()
  local?.server.close()
}
console.log(checks,'views checked,',errors,'distinct rule / element violations')
process.exitCode=errors?1:0
