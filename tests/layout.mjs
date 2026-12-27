import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {lines} from '../docs/play/js/lines.js'
import {camera,take} from '../studio/scenes.mjs'
import {serve} from '../tools/serve.mjs'
const local=process.env.SITE?null:await serve()
const addr=process.env.SITE||local.addr
const b=await chromium.launch()
const sizes=[[320,568],[360,640],[375,667],[390,844],[430,932],[568,320],[640,360],[740,360],[844,390],[915,412],[932,430],[768,1024],[820,1180],[1024,768],[1024,600],[1280,720],[1366,768],[1440,900],[1920,1080],[2560,1440],[1280,610],[970,590],[900,740],[912,740],[600,850],[901,731],[1066,810],[1080,900],[901,600],[1141,890],[320,640],[412,915],[384,710],[390,720],[430,740],[540,720],[1024,1366],[600,500],[667,375],[1200,1000],[900,750],[960,800],[680,515],[890,686],[702,585],[612,510],[980,586],[1050,640],[896,414],[360,740]]
const failures=[]
async function measure(p,width,height,pane){
  const errors=await p.evaluate(({pane,lines})=>{
    const near=(a,b)=>Math.abs(a-b)<.01
    const all=[]
    const inspect=(el,onscreen)=>{
      const r=el.getBoundingClientRect()
      if(!r.width||!r.height)return
      const bad=[]
      if(onscreen&&(r.left<-1||r.right>innerWidth+1||r.top<-1||r.bottom>innerHeight+1))bad.push('viewport')
      if(onscreen&&el.tagName==='BUTTON'&&!el.disabled&&!el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)))bad.push('covered')
      // Intentionally outboard: flipper wings in landscape, case shadows and the brass close button.
      const external=el.matches('#panel,#cabinet,#coach,.bats,.rail-west,.rail-east')
      if(!external&&el.scrollWidth>el.clientWidth+3&&el.id!=='branchList'&&el.id!=='partsList'&&el.id!=='mobilePlace'&&el.id!=='mobileCount'&&el.tagName!=='CANVAS'&&el.clientWidth)bad.push('overflow '+el.scrollWidth+'/'+el.clientWidth)
      if(bad.length)all.push([el.id||el.className||el.tagName,bad])
    }
    if(pane==='play'){
      const canvas=document.querySelector('canvas').getBoundingClientRect()
      if(!near(canvas.width/canvas.height,.625)||canvas.height<260)all.push(['canvas','invalid'])
      for(const b of document.querySelectorAll('#game button,#cabinet,canvas,.rail-west,.rail-east,.workbench,.bats,.bubble,.job,#score,.ticker,#tableTip,#tickerScore,#mobileWallet'))inspect(b,true)
      const ticker=document.querySelector('.ticker'),captions=document.querySelector('#caption')
      if(ticker.clientWidth){
        const bounds=ticker.getBoundingClientRect()
        function inside(el,name){
          const r=el.getBoundingClientRect()
          if(r.height&&(r.top<bounds.top-.5||r.bottom>bounds.bottom+.5||r.left<bounds.left-.5||r.right>bounds.right+.5))all.push([name,'clipped by ticker',r.width,r.height,bounds.height])
        }
        for(const item of ticker.children)inside(item,item.id)
        if(!window.transport){
          const hidden=captions.hidden,copy=captions.innerHTML
          captions.hidden=false
          for(const [key,line] of Object.entries(lines)){
            captions.innerHTML='<b>'+line.speaker+'</b> &nbsp;'+line.text
            inside(captions,'caption '+key)
          }
          captions.innerHTML=copy
          captions.hidden=hidden
        }
      }
    }else{
      inspect(document.querySelector('dialog'),true)
      inspect(document.querySelector('#inside'),true)
      inspect(document.querySelector('#close'),true)
      for(const el of document.querySelectorAll('#inside button,.pickList,.detail,.rigEdit,.tablePicker,.stack,.two'))inspect(el,false)
    }
    return all
  },{pane,lines})
  if(errors.length)failures.push({width,height,pane,errors})
}
try{
  const p=await b.newPage({reducedMotion:'reduce'})
  await p.goto(addr+'play/')
  await p.waitForSelector('#loading',{state:'hidden'})
  for(const [width,height] of sizes){
    await p.setViewportSize({width,height})
    await measure(p,width,height,'play')
    for(const [pane,key] of [['shop','w'],['help','h'],['log','r'],['rig','g'],['pause','p']]){
      await p.keyboard.press(key)
      await measure(p,width,height,pane)
      await p.keyboard.press('Escape')
    }
  }
  let views=6
  for(const spec of [{district:1,style:'heat'},{district:2},{district:4,style:'loop'},{district:5,style:'steam'},{district:6}]){
    const {page}=await camera(b,addr,take(spec))
    await page.evaluate(district=>{
      const film=window.transport
      film.go(182)
      if(district===6)while(film.g.m.s.note<2&&film.seq<800)film.go(1)
    },spec.district)
    for(const [width,height] of sizes){
      await page.setViewportSize({width,height})
      await page.evaluate(()=>window.transport.next())
      await measure(page,width,height,'play')
      if(failures.at(-1)&&failures.at(-1).district==null)failures.at(-1).district=spec.district
    }
    views++
    await page.close()
  }
  for(const f of failures)console.log(JSON.stringify(f))
  console.log(sizes.length+' sizes × '+views+' views, '+failures.length+' layouts flagged')
  assert.equal(failures.length,0)
}finally{await b.close();local?.server.close()}
