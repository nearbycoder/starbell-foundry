// Film the public browser build. The camera makes no changes to the DOM,
// CSS or game state. It advances input and animations by one frame, then
// reads a high-resolution crop of the composited page through Chromium.
import {mkdirSync,writeFileSync} from 'node:fs'
import {spawn,execFileSync} from 'node:child_process'
import {once} from 'node:events'
import {chromium} from 'playwright'
import {serve} from '../tools/serve.mjs'
import {camera,take} from './scenes.mjs'
import assert from 'node:assert/strict'

const fps=30,w=1920,h=1080
const ff=['-y','-nostdin','-loglevel','error','-hide_banner']
export const renderPath='.work/film/'
export const ffmpeg=(...args)=>execFileSync('ffmpeg',[...ff,...args.map(String)])
export async function studio(producer){
  mkdirSync(renderPath,{recursive:true})
  const {server,addr}=await serve()
  const browser=await chromium.launch()
  try{await producer(browser,addr)}
  finally{await browser.close();server.close()}
}
async function cue({id,delay=0,settings={},source={},density=1},browser,addr){
  const session=await camera(browser,addr,typeof source==='string'?source:take(source),w,h,density)
  const {page}=session
  await page.evaluate(({settings,delay})=>{
    const t=window.transport
    Object.assign(t,settings)
    t.go(delay)
  },{settings,delay})
  return session
}
export async function shoot(spec,browser,addr){
  const {id,frames,steps={},density=1,delay=0,view,play=cue}=spec
  const path=renderPath+id
  console.log('Shooting '+id+' · '+frames+' frames')
  const {page,errors}=await play(spec,browser,addr)
  const session=await page.context().newCDPSession(page)
  const proc=spawn('ffmpeg',[...ff,'-framerate','30','-f','image2pipe','-c:v','mjpeg','-i','-',
    '-an','-vf','scale=1920:1080:in_range=full:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709,setsar=1,format=yuv420p',
    '-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-c:v','libx264','-threads','4','-preset','veryfast','-crf','11',path+'.mp4'],
    {stdio:['pipe','ignore','inherit']})
  const ended=once(proc,'close')
  try{
    await session.send('Animation.enable')
    await session.send('Animation.setPlaybackRate',{playbackRate:0})
    for(let f=0;f<frames;f++){
      if(steps[f])await steps[f](page)
      await page.evaluate(({f,mode})=>{
        const t=window.transport
        if(mode==='live')t.go(1)
        if(mode==='panel'){t.next();t.seq++}
        const start=f*1000/30
        for(const a of document.getAnimations()){
          if(a.startFrame==null)a.startFrame=start
          a.currentTime=start-a.startFrame
        }
      },{f,mode:spec.mode?.(f)??'live'})
      // Zoom is a lens crop. The native film never hides player controls.
      const [zoom,x,y]=view?view(f,frames):[1,.5,.5]
      const width=w/zoom,height=h/zoom
      const left=Math.max(0,Math.min(w-width,w*x-width/2))
      const top=Math.max(0,Math.min(h-height,h*y-height/2))
      const clip={x:left,y:top,width,height,scale:zoom/density}
      const {data}=await session.send('Page.captureScreenshot',{format:'jpeg',quality:97,clip,captureBeyondViewport:true,fromSurface:true,optimizeForSpeed:true})
      if(!proc.stdin.write(Buffer.from(data,'base64')))await once(proc.stdin,'drain')
    }
    const data=await page.evaluate(()=>{
      const t=window.transport
      if(!t)return {events:[],sfx:[]}
      return {events:t.events,sfx:t.sfx,score:t.g.m.s.score}
    })
    const cut={id,delay,frames,fps,...data}
    writeFileSync(path+'.json',JSON.stringify(cut,null,2)+'\n')
    assert.deepEqual(errors,[])
    spec.verify?.(cut)
    return cut
  }finally{
    proc.stdin.end()
    const [code]=await ended
    await page.close()
    assert.equal(code,0,'ffmpeg failed')
  }
}
