// Audit the files players and downstream publications actually receive.
// With SITE=https://…/starbell-foundry/ also compare each public byte to disk.
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {readFileSync,readdirSync,statSync} from 'node:fs'
import {extname} from 'node:path'
import {serve} from '../tools/serve.mjs'
import {lines} from '../docs/play/js/lines.js'
import {gallery,picture} from '../docs/gallery.js'
import {branches,parts} from '../docs/play/js/machine.js'
const data=f=>readFileSync('docs/'+f)
const read=f=>data(f).toString('utf8')
const release=JSON.parse(read('release.json'))
const guide=JSON.parse(read(release.upgrades))
const live='https://nearbycoder.github.io/starbell-foundry/'
const source='https://github.com/nearbycoder/starbell-foundry'
const files=readdirSync('docs',{recursive:true}).filter(f=>!f.startsWith('.')&&statSync('docs/'+f).isFile())
const landing=read('index.html'),play=read('play/index.html')
const probe=file=>JSON.parse(execFileSync('ffprobe',['-v','error','-show_streams','-show_format','-of','json',file]))
const dimensions=(f,w,h)=>{
  const actual=execFileSync('magick',['identify','-format','%w %h','docs/'+f],{encoding:'utf8'})
  assert.equal(actual,w+' '+h,f)
}

assert.equal(release.title,'Starbell Foundry')
assert.equal(release.slug,'starbell-foundry')
assert.equal(release.play,'play/')
assert.equal(release.repo,source)
assert.equal(release.voiceText,lines.welcome.text)
assert.equal(release.voiceName,lines.welcome.speaker)
assert.equal(release.upgradeCount,96)
assert.equal(guide.title,release.title)
assert.deepEqual(guide.upgrades,parts.slice(0,release.upgradeCount).map(p=>({
  id:p.key.toLowerCase().replaceAll('_','-'),branch:branches[Math.floor(p.id/12)][0],
  name:p.name,description:p.description
})))
assert.equal(new Set(guide.upgrades.map(p=>p.id)).size,release.upgradeCount)
assert.equal(release.screenshots.length,8)
assert.deepEqual(release.screenshots,gallery.map((_,i)=>picture(i)))
const paths=['cover','trailer','trailerHD','poster','captions','transcript','voice','wasm','upgrades']
for(const file of [...paths.map(key=>release[key]),...release.screenshots]){
  assert(files.includes(file),String(file))
  assert.equal(new URL(file,live).href,live+file)
}
assert(landing.includes(release.tagline)&&landing.includes(live+release.cover))
for(const link of [source,source+'/blob/main/CREDITS.md','https://buymeacoffee.com/nearbycoder','https://blood-lang.org/',release.play,release.trailer,release.captions,release.transcript])
  assert(landing.includes('"'+link+'"'),link)
assert(play.includes('href="../"'))
for(const [path,html] of [['',landing],['play/',play]]){
  for(const [,href] of html.matchAll(/\b(?:href|src|poster)="([^"]+)"/g)){
    if(href.startsWith('#')){
      assert(html.includes('id="'+href.slice(1)+'"'),href)
      continue
    }
    const url=new URL(href,live+path)
    if(!url.href.startsWith(live)){
      assert(href.startsWith('https://')&&html.includes('href="'+href+'"'),href)
      continue
    }
    assert(!href.startsWith('/'),href)
    const route=url.href.slice(live.length)
    assert(files.includes(route+(route===''||route.endsWith('/')?'index.html':'')),href)
  }
}
assert(WebAssembly.validate(data(release.wasm)))
assert.deepEqual(WebAssembly.Module.imports(await WebAssembly.compile(data(release.wasm))),[])
dimensions(release.cover,1536,1024)
dimensions(release.poster,1920,1080)
for(const shot of release.screenshots)dimensions(shot,1600,900)
const voice=probe('docs/'+release.voice)
assert.equal(voice.streams.length,1)
assert.equal(voice.streams[0].codec_name,'mp3')
assert(Math.abs(+voice.format.duration-lines.welcome.duration)<.1)
for(const id of Object.keys(lines))assert(files.includes('audio/'+id+'.mp3'))
assert.equal(files.filter(f=>f.endsWith('.mp3')).length,28)

const [header,...cues]=read(release.captions).trim().split(/\r?\n\r?\n/)
assert.equal(header,'WEBVTT')
assert.equal(cues.length,17)
const transcript=read(release.transcript)
let prev=0,fastest=0
for(const cue of cues){
  const [stamp,...lines]=cue.split(/\r?\n/)
  const [start,end]=stamp.split(' --> ').map(str=>str.split(':').reduce((seconds,v)=>seconds*60+Number(v),0))
  assert(start>=prev&&end-start>=1&&end<=46.4,stamp)
  assert(lines.length<=2&&lines.every(line=>[...line].length<=42),lines.join(' '))
  assert(transcript.includes(lines.join(' ')))
  const cps=[...lines.join(' ')].length/(end-start)
  assert(cps<=20,stamp+' '+cps)
  fastest=Math.max(fastest,cps)
  prev=end
}
console.log(cues.length+' caption cues, max '+fastest.toFixed(1)+' characters per second.')
for(const [file,w,h,frames,silent] of [
  ['docs/'+release.trailer,1280,720,1392,false],
  ['docs/'+release.trailerHD,1920,1080,1392,false],
  ['press/gameplay.mp4',1920,1080,213,true]
]){
  const {streams,format}=probe(file)
  const [picture,sound]=streams
  assert.equal(streams.length,silent?1:2)
  assert.equal(picture.codec_name,'h264')
  assert.equal(picture.pix_fmt,'yuv420p')
  assert.equal(picture.width,w)
  assert.equal(picture.height,h)
  assert.equal(picture.avg_frame_rate,'30/1')
  assert.equal(Number(picture.nb_frames),frames)
  assert(Math.abs(+format.duration-frames/30)<.01)
  if(silent)assert(statSync(file).size<12000000)
  else{
    assert.equal(sound.codec_name,'aac')
    assert.equal(sound.channels,2)
    assert.equal(+sound.sample_rate,48000)
    assert(Math.abs(+sound.duration-frames/30)<.05)
  }
  const bytes=readFileSync(file)
  assert(bytes.indexOf('moov')>0&&bytes.indexOf('moov')<bytes.indexOf('mdat'),'fast start '+file)
  execFileSync('ffmpeg',['-nostdin','-loglevel','error','-xerror','-threads','4','-i',file,'-f','null','-'])
  console.log(file+' decoded through '+format.duration+' seconds.')
}

const local=process.env.SITE?null:await serve()
const root=process.env.SITE||local.addr
const mime={
  '.js':/(java|ecma)script/,'.css':/text\/css/,'.html':/text\/html/,
  '.json':/application\/json/,'.webmanifest':/application\/manifest\+json/,'.wasm':/application\/wasm/,'.mp3':/audio\/(mpeg|mp3)/,
  '.mp4':/video\/mp4/,'.vtt':/text\/vtt/,'.webp':/image\/webp/,'.png':/image\/png/,'.jpg':/image\/jpeg/,
  '.svg':/image\/svg\+xml/,'.txt':/text\/plain/,'.woff2':/font/
}
assert(root.endsWith('/'))
let bytes=0
try{
  // Directory URLs for both entry points. Request each asset from this same
  // project path. A custom 404, stale service worker payload or redirect to
  // an unrelated root should never pass as a successful deployment.
  const pending=[...files]
  async function worker(){
    while(pending.length){
      const file=pending.shift()
      const address=new URL(file.replace(/index\.html$/,''),root)
      const r=await fetch(address,{signal:AbortSignal.timeout(90000)})
      assert.equal(r.status,200,address.href)
      assert.equal(r.url,address.href)
      assert.match(r.headers.get('content-type')||'',mime[extname(file)],file)
      const payload=Buffer.from(await r.arrayBuffer())
      assert(payload.length>0&&payload.length<100000000,file)
      assert(payload.equals(data(file)),file+' has different bytes on the server')
      bytes+=payload.length
    }
  }
  await Promise.all(Array.from({length:4},worker))
  for(const file of [release.trailer,release.trailerHD,release.voice]){
    const r=await fetch(root+file,{headers:{Range:'bytes=1024-4095'}})
    assert.equal(r.status,206,file)
    const original=data(file)
    assert.equal(r.headers.get('content-range'),'bytes 1024-4095/'+original.length)
    assert(Buffer.from(await r.arrayBuffer()).equals(original.subarray(1024,4096)))
  }
  console.log(files.length+' site files and '+bytes+' bytes match '+root+' including trailer and voice seeking.')
}finally{local?.server.close()}
