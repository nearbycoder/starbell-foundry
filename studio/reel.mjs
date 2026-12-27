import {mkdirSync,statSync} from 'node:fs'
import {studio,shoot,renderPath,ffmpeg} from './capture.mjs'
import assert from 'node:assert/strict'
// This is one continuous shot of Low Quay, using its staggered layout.
// The press edit is deliberately unscored and includes the entire UI.
export const reel={
  id:'reel',frames:213,delay:16,source:{district:0,layout:1,auto:false},
  settings:{pull:27.5/30,guide:2.35},
  verify({events}){
    const cue=(frame,name)=>events.some(([n,ev])=>n===frame&&ev==='EV_'+name)
    assert(cue(28,'SHOOT')&&cue(95,'FLIP')&&cue(143,'JACK')&&cue(161,'POUR'))
  }
}
await studio(async(browser,addr)=>{
  const report=await shoot(reel,browser,addr)
  const path='press/gameplay.mp4'
  mkdirSync('press',{recursive:true})
  ffmpeg('-i',renderPath+'reel.mp4','-an','-map','0:v:0','-c:v','libx264','-preset','slow','-threads',6,
    '-crf',16,'-maxrate','10M','-bufsize','16M','-pix_fmt','yuv420p','-movflags','+faststart',path)
  assert(statSync(path).size<12000000)
  for(const [frame,id] of report.events)
    if(frame>=reel.delay)console.log(((frame-reel.delay)/30).toFixed(3),id.slice(3))
})
