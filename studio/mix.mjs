// Rebuild the trailer masters, captions and transcript from camera rolls
// and the original score and voice stems. No network or audio service needed.
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {renderPath as temp,ffmpeg} from './capture.mjs'
import assert from 'node:assert/strict'
const release='docs/media/'
mkdirSync(release,{recursive:true})
const read=name=>JSON.parse(readFileSync(temp+name+'.json'))
const edit=read('timeline')
const fps=30,rate=48000
const frames=edit.reduce((n,e)=>n+e.frames,0)
const length=frames/fps, samples=rate*length
const audio=()=>new Float32Array(samples*2)
const dialog=audio(),music=audio(),fx=audio(),out=audio()
const dB=n=>10**(n/20)
const cap=x=>Math.min(1,Math.max(x,0))
const source=(id,channels=1,filter='anull',sfx=false)=>{
  const file=sfx?'docs/audio/'+id+'.mp3':'studio/sound/'+id+'.flac'
  const buf=execFileSync('ffmpeg',['-nostdin','-loglevel','error','-i',file,'-af',filter,'-ac',String(channels),'-ar','48000','-f','f32le','-'],
    {maxBuffer:32*1024*1024})
  return new Float32Array(buf.buffer,buf.byteOffset,buf.byteLength/4)
}
const stem=(id,a)=>{
  const file=temp+id+'.wav'
  execFileSync('ffmpeg',['-y','-loglevel','error','-f','f32le','-ar','48000','-ac','2','-i','-','-c:a','pcm_f32le',file],{input:Buffer.from(a.buffer)})
  return file
}

// Measure active 50 ms windows per phrase to compensate for the change in
// projection from a whispered warning to an open-voiced call.
const mono=(id,offset,edits)=>{
  const a=source('narration-'+id,1,'highpass=f=84,equalizer=f=2500:width_type=q:width=1:g=1')
  for(const [begin,end,aim] of edits){
    const low=Math.round(begin*rate),high=Math.min(a.length,Math.round(end*rate))
    const windows=[]
    for(let i=low;i<high;i+=2400){
      let sum=0
      for(let j=i;j<Math.min(high,i+2400);j++)sum+=a[j]**2
      windows.push(sum/2400)
    }
    const gate=Math.max(...windows)*.024
    const loud=windows.filter(x=>x>gate)
    const avg=Math.sqrt(loud.reduce((a,b)=>a+b,0)/loud.length)
    const gain=dB(aim)/avg
    for(let i=low;i<high;i++){
      const s=Math.min(1,(i-low)/410,(high-i)/565)
      let v=a[i]*gain*s
      v=.84*Math.tanh(v/.84)
      const dst=(i+Math.round(offset*rate))*2
      dialog[dst]+=v
      dialog[dst+1]+=v
    }
  }
}
mono('one',.42,[[0,3.46,-18.4],[3.46,6.83,-18.2],[7.05,9.45,-18.5],[9.50,11.41,-18.5],[11.41,13.5,-18.6]])
mono('two',14.03,[[0,2.93,-18.9],[2.93,5.36,-18.7]])
mono('three',19.47,[[0,2.54,-18.5],[2.54,4.58,-18.4],[4.58,8.71,-18.6],[8.72,12.90,-18.4],
  [13.03,15.81,-20],[15.81,19.92,-18.7],[19.92,22.82,-18.2],[22.82,25.61,-18.5]])

// Overture. Extend the isolated percussion break by a bar pair. Leave a
// hole after the crown for real bells, then bring the brass back to cadence.
const orchestra=source('overture',2)
function measure(time,from,to,attack,release,gain=1){
  const first=Math.round(from*rate),n=Math.round((to-from)*rate),start=Math.round(time*rate)
  for(let i=0;i<n&&i+start<samples;i++){
    const envelope=cap(Math.min(i/(attack*rate),(n-i)/(release*rate)))*gain
    for(let c=0;c<2;c++)music[(start+i)*2+c]+=orchestra[(first+i)*2+c]*envelope
  }
}
measure(.06,0,12,.008,.025)
measure(12.04,8,28.22,.016,.62)
measure(39.44,27.70,35.7,.37,.59)
const cache=new Map()
function effect(at,id,gain,pitch=1,pan=0,tail=5){
  if(!cache.has(id))cache.set(id,source(id,1,'anull',true))
  const a=cache.get(id)
  const left=Math.sqrt(cap((1-pan)/2)),right=Math.sqrt(cap((1+pan)/2))
  const start=Math.round(at*rate)
  const duration=Math.min((a.length-1)/pitch,tail*rate)
  for(let i=0;i<duration&&i+start<samples;i++){
    if(i+start<0)continue
    const position=i*pitch
    const first=Math.floor(position),u=position-first
    const v=gain*(a[first]*(1-u)+a[first+1]*u)*cap((duration-i)/2700)
    fx[(start+i)*2]+=v*left
    fx[(start+i)*2+1]+=v*right
  }
}
const faders={kick:.87,roll:.43,tap:.67,flip:.92,ding:.63,toll:.32,steam:.74,pull:.95,clank:.84}
let last={}
for(const {id,position,frames} of edit){
  const shot=read(id)
  assert.equal(shot.frames,frames)
  for(const [time,sample,vol,pitch,pan] of shot.sfx){
    const rel=time-shot.delay/fps
    if(rel<0||rel>=frames/fps)continue
    const t=position/fps+rel
    if(t-(last[sample]??-1)<(sample==='toll' ? .35 : sample==='ding' ? .168 : .083))continue
    last[sample]=t
    const gain=({quay:.81,anvil:2.15,below:.41,crown:.16,twins:.9,tram:.74,chorus:.74})[id]??1
    effect(t,sample,vol*gain*faders[sample],pitch,pan,frames/fps-rel+(sample==='toll'?1.63:.52))
  }
}
// Two distant answers and the last peal as the title comes in.
effect(32.63,'toll',.28,.63,-.22,3)
effect(34.99,'toll',.45,.79,.29,3)
effect(41.55,'toll',.38,1.28,0,4)
effect(44.60,'ding',.63,1.01,.06,1.95)

// Slow release with 100 ms of look-ahead so the start of a word is clear.
const side=new Float32Array(samples)
let power=0
for(let i=0;i<samples;i++){
  const value=Math.abs(dialog[i*2])
  power=Math.max(value,power*.99986)
  side[i]=cap(power*18)
}
let key=0
for(let i=0;i<samples;i++){
  const t=i/rate
  const speak=side[Math.min(samples-1,i+4800)]
  key+= (speak-key)*(key<speak ? .0013 : .000115)
  const score=dB((t<4?-4:t<8?-7:t<16?-4:t<39?-6:-5)-key*6.5)
  const sound=dB(-key*4.25)
  for(let c=0;c<2;c++){
    const p=i*2+c
    out[p]=1.31*(dialog[p]+music[p]*score+fx[p]*sound)
  }
}
stem('voice',dialog)
stem('score',music)
stem('fx',fx)
const mix=stem('mix',out)
ffmpeg('-i',mix,'-af','alimiter=limit=0.852:attack=4:release=94:level=0:latency=1','-c:a','pcm_s24le',temp+'master.wav')
if(process.argv.includes('--audio'))process.exit(0)

writeFileSync(temp+'list.txt',edit.map(e=>"file '"+e.id+".mp4'").join('\n')+'\n')
ffmpeg('-f','concat','-safe',1,'-i',temp+'list.txt','-c','copy',temp+'picture.mp4')
for(const [width,file,crf] of [[1280,'starbell-720',20],[1920,'starbell',18]]){
  console.log('Encoding '+file)
  ffmpeg('-i',temp+'picture.mp4','-i',temp+'master.wav','-map','0:v','-map','1:a',
    '-vf','scale='+width+':-2:flags=lanczos,setsar=1,format=yuv420p','-pix_fmt','yuv420p',
    '-c:v','libx264','-preset','slow','-crf',crf,'-maxrate',width===1280?'4M':'8400k','-bufsize',width===1280?'6M':'13M','-threads','6','-g',60,'-bf',3,'-profile:v','high',
    '-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709',
    '-c:a','aac','-b:a','192k','-ar',48000,'-movflags','+faststart','-t',length,
    '-metadata','title=Starbell Foundry • Gameplay trailer',release+file+'.mp4')
}
ffmpeg('-ss',2.86,'-i',temp+'title.mp4','-frames:v',1,'-q:v',3,release+'poster.jpg')
