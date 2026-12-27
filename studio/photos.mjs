import {chromium} from 'playwright'
import {mkdirSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {take,camera} from './scenes.mjs'
import {serve} from '../tools/serve.mjs'
import {gallery,picture} from '../docs/gallery.js'
import assert from 'node:assert/strict'
const shots=[
  {district:0,until:'strike'},
  {district:1,style:'steam',linger:18,until:'shop'},
  {district:1,style:'heat',route:1,until:'hot'},
  {district:2,style:'bank',layout:2,until:'garden'},
  {district:3,style:'loop',layout:1,until:'orbit'},
  {district:4,style:'heat',linger:25,layout:1,until:'twins'},
  {district:5,style:'steam',until:'jack'},
  {district:6,style:'loop',until:'ring'}
]
const {addr,server}=await serve()
const browser=await chromium.launch()
mkdirSync('docs/media',{recursive:true})
try{
  for(const [i,spec] of shots.entries()){
    if(process.argv.length>2&&!process.argv.slice(2).includes(String(i)))continue
    const {page,errors}=await camera(browser,addr,take(spec))
    try{
      const info=await page.evaluate(phase=>window.transport.go(phase==='shop'?72:2700,phase),spec.until)
      if(spec.until==='shop'){
        await page.keyboard.press('w')
        await page.evaluate(()=>{
          document.querySelector('[data-do=branch][data-x="3"]').click()
          document.querySelector('[data-do=part][data-x="37"]').click()
          window.transport.next()
        })
      }
      // Sample the room's steam, sparks and cabinet lights at the same point
      // in time as the mechanical frame. Leave the workshop reveal settled.
      await page.evaluate(async()=>{
        await document.fonts.ready
        for(const a of document.getAnimations()){
          a.pause()
          a.currentTime=window.transport.seq*1000/30
        }
      })
      console.log(gallery[i][0],JSON.stringify(info))
      const png=await page.screenshot({type:'png'})
      execFileSync('magick',['png:-','-strip','-quality','91','docs/'+picture(i)],{input:png})
      assert.deepEqual(errors,[])
    }finally{await page.close()}
  }
}finally{await browser.close();server.close()}
