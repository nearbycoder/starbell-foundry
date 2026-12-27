import {decorate,mark} from './marks.js'
import {gallery,picture} from './gallery.js'
import {Machine} from './play/js/machine.js'
import {keys} from './play/js/storage.js'
import {lines} from './play/js/lines.js'

const $=id=>document.getElementById(id)
const all=(selector,root=document)=>Array.from(root.querySelectorAll(selector))
const show=(id,s)=>$(id).textContent=s
const read=key=>{try{return localStorage.getItem(key)}catch{return null}}
function preferences(){try{return JSON.parse(read(keys.settings))||{}}catch{return {}}}
decorate()
for(let i=0;i<31;i++){
  const fleck=document.createElement('i')
  fleck.style.cssText='left:'+(22+i*19.34%78)+'%;bottom:'+(5+i*7.7%33)+'%;animation-duration:'+(6+i%12)+'s;animation-delay:-'+(i%19*1.4)+'s'
  document.querySelector('.emberCloud').append(fleck)
}

const controls={
  pointer:['Tap Launch or pull down the spring','Press either half of the table','Tap Nudge','Tap Pour, Stay hot or Ring','Tap the Cool or Hot switch','Open Workshop','Tap Cast bell when lit'],
  keyboard:['Tap or hold Space, then release','← and →, A and D, or J and L','↑, Z or X','Space when lit','C','W · Esc to close','B when lit'],
  pad:['Tap or hold A, then release','Shoulders or triggers','X or D-pad left and right','A when lit','B','Y · D-pad to move · A to fit','D-pad up when lit']
}
function choose(mode){
  for(const b of all('[data-kind]'))b.setAttribute('aria-pressed',b.dataset.kind===mode)
  $('bindings').innerHTML=['Launch','Flip','Nudge','Call a star','Cool / Hot','Workshop','Cast a bell'].map((name,i)=>
    '<div><dt>'+name+'</dt><dd>'+controls[mode][i]+'</dd></div>').join('')
}
for(const b of all('[data-kind]'))b.onclick=()=>choose(b.dataset.kind)
choose(matchMedia('(pointer:coarse)').matches?'pointer':'keyboard')

const voice=$('iona'),film=$('trailer'),listen=$('listen')
function stopVoice(){
  voice.pause()
  voice.currentTime=0
}
function markPlaying(){
  listen.setAttribute('aria-pressed',!voice.paused)
  listen.querySelector('i').innerHTML=mark(voice.paused?'sound':'pause',17)
}
voice.onplaying=voice.onpause=voice.onended=markPlaying
listen.onclick=()=>{
  if(!voice.paused)return stopVoice()
  voice.currentTime=0
  voice.play().catch(markPlaying)
}
function modal(id){
  stopVoice()
  $(id).showModal()
  $(id).scrollTop=0
}
let filmStarted=false
for(const el of all('[data-open]'))el.onclick=()=>{
  modal(el.dataset.open)
  if(el.dataset.open==='film'){
    if(!filmStarted){
      film.muted=!!preferences().mute
      if(film.textTracks[0])film.textTracks[0].mode=preferences().captions===false?'disabled':'showing'
      filmStarted=true
    }
    film.play().catch(()=>{})
  }
}
for(const el of all('[data-close]'))el.onclick=()=>el.closest('dialog').close()
for(const dlg of all('dialog'))dlg.onclick=e=>{
  if(e.target!==dlg)return
  const r=dlg.getBoundingClientRect()
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dlg.close()
}
$('film').onclose=()=>film.pause()
document.addEventListener('visibilitychange',()=>{
  if(document.hidden){film.pause();stopVoice();stopChimes()}
})

let frame=0
function slide(i){
  frame=(i+gallery.length)%gallery.length
  const [,title,info,alt]=gallery[frame]
  for(const id of ['caption','lightTitle'])show(id,title)
  for(const id of ['chapter','largeCaption'])show(id,info)
  for(const id of ['scene','large']){
    if(id==='large'&&!$('light').open)continue
    const image=$(id)
    image.alt=alt
    image.src=picture(frame)
  }
  for(const [n,btn] of Array.from($('dashes').children).entries())btn.setAttribute('aria-current',frame===n?'true':'false')
}
for(const [i,[,title]] of gallery.entries()){
  const button=document.createElement('button')
  button.setAttribute('aria-label','Show '+title)
  button.onclick=()=>slide(i)
  $('dashes').append(button)
}
slide(0)
$('expand').onclick=()=>{modal('light');slide(frame)}
for(const b of all('[data-step]'))b.onclick=()=>slide(frame+Number(b.dataset.step))
window.addEventListener('keydown',e=>{
  if(e.ctrlKey||e.metaKey||e.altKey||e.repeat)return
  if($('light').open||e.target.closest('.photographs')){
    if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
      e.preventDefault()
      slide(frame+(e.key==='ArrowLeft'?-1:1))
    }
  }
  if($('chime').open&&['1','2','3'].includes(e.key)){
    e.preventDefault()
    chooseTooth(Number(e.key))
  }
})

// The lock uses the same Blood library as the table. Render every sound as
// text too, so the puzzle remains playable in silence or with reduced motion.
const chime=$('chime'),peal=$('peal')
const pads=all('[data-tooth]'),letters=['','Sun','Moon','Star']
const bells=new Set()
let lock,round=0,tooth=0,active=false,schedule=0,muted=!!preferences().mute
let known=!!read(keys.chime)
function reveal(){
  $('locker').classList.toggle('unsealed',known)
  if(known)$('locker').querySelector('.keyhole').innerHTML=mark('ok',15)
}
function speaker(){
  $('lockSound').innerHTML=mark(muted?'mute':'sound',21)
  $('lockSound').setAttribute('aria-label',muted?'Unmute chimes':'Mute chimes')
}
speaker()
reveal()
function stopChimes(){
  for(const bell of bells)bell.pause()
  bells.clear()
}
$('lockSound').onclick=()=>{
  muted=!muted
  speaker()
  if(muted)stopChimes()
}
function sound(n){
  if(muted||document.hidden)return
  const note=new Audio(n?'audio/ding.mp3':'audio/surprise.mp3')
  note.volume=n ? .49 : .85
  note.preservesPitch=false
  note.playbackRate=[1,.78,1,1.24][n]
  bells.add(note)
  note.onended=()=>bells.delete(note)
  note.play().catch(()=>bells.delete(note))
}
const delay=ms=>new Promise(done=>setTimeout(done,ms))
function animate(n){
  const el=pads[n-1]
  el.classList.add('active')
  clearTimeout(el.end)
  el.end=setTimeout(()=>el.classList.remove('active'),315)
  sound(n)
}
function progress(){
  all('.wheels i').forEach((w,i)=>w.classList.toggle('open',round>i))
}
function melody(){
  const result=[]
  for(let i=0;i<5;i++){
    const n=lock.game_lock_tooth(round,i)
    if(!n)break
    result.push(n)
  }
  return result
}
function hear(message){
  const seq=melody()
  show('heard',message+' '+seq.map(n=>letters[n]).join(' · ')+(tooth?'  ('+tooth+' of '+seq.length+')':''))
}
async function playPattern(){
  if(!lock||peal.disabled)return
  const order=++schedule
  active=false
  tooth=0
  if(round===3){
    round=0
    progress()
  }
  peal.disabled=true
  show('peal','Listening…')
  const notes=[]
  for(const i of melody()){
    if(order!==schedule)return
    notes.push(letters[i])
    show('heard','Wheel '+(round+1)+' · '+notes.join(' · '))
    animate(i)
    await delay(570)
  }
  if(order!==schedule)return
  peal.disabled=false
  show('peal','Replay')
  active=true
  hear('Your turn.')
}
peal.onclick=playPattern
function chooseTooth(n){
  if(!lock||peal.disabled)return
  animate(n)
  if(!active)return
  const result=lock.game_lock_try(round,tooth,n)
  if(result===0){tooth=0;hear('Try again from the start.');return}
  if(result===1){tooth++;hear('Your turn.');return}
  active=false
  round++
  progress()
  if(result===2){
    show('heard','Wheel '+round+' clicks into place. Listen for the next pattern.')
    show('peal','Next pattern')
  }else{
    known=true
    reveal()
    try{
      localStorage.setItem(keys.chime,'1')
      localStorage.setItem(keys.settings,JSON.stringify({...preferences(),midnight:true}))
      $('reward').hidden=false
      show('heard','Iona · “'+lines.surprise.text+'”')
    }catch{
      show('heard','You opened the lock! Allow local storage to keep the midnight finish.')
    }
    show('peal','Play again')
    if(preferences().speech!==0)sound(0)
  }
}
for(const b of pads)b.onclick=()=>chooseTooth(Number(b.dataset.tooth))
$('locker').onclick=async()=>{
  modal('chime')
  round=tooth=0
  active=false
  progress()
  $('reward').hidden=!known
  show('peal','Listen')
  show('heard','Listen, then play the notes with the buttons or keys 1, 2 and 3. The pattern also appears here.')
  peal.disabled=true
  try{
    lock??=new WebAssembly.Instance(await Machine.load(),{}).exports
    peal.disabled=false
    if(chime.open)peal.focus()
  }catch{show('heard','The lock didn’t load. Reopen it to try again.')}
}
chime.onclose=()=>{
  schedule++
  stopChimes()
  pads.forEach(el=>el.classList.remove('active'))
}

// A standard pad can launch the game, work the lock and browse the gallery
// without a pointer. Ignore held controls until a physical press arrives.
let previous=[],index=-1
function padsNow(){
  try{return navigator.getGamepads?.()||[]}catch{return []}
}
function padLoop(){
  const pad=padsNow()[index]
  if(!pad?.connected){
    index=-1
    previous=[]
    if(document.querySelector('[data-kind=pad]').getAttribute('aria-pressed')==='true')choose(matchMedia('(pointer:coarse)').matches?'pointer':'keyboard')
    for(const other of padsNow())if(other)connect(other)
    return
  }
  requestAnimationFrame(padLoop)
  const state=pad.buttons.map(b=>b.pressed)
  state[14]||=pad.axes[0]<-.58
  state[15]||=pad.axes[0]>.58
  state[12]||=pad.axes[1]<-.58
  state[13]||=pad.axes[1]>.58
  const pressed=i=>state[i]&&!previous[i]
  if(![0,1,9,12,13,14,15].some(pressed)){previous=state;return}
  const dlg=document.querySelector('dialog[open]')
  const targets=all('a[href],button:enabled,video',dlg||document).filter(b=>b.offsetWidth&&b.offsetHeight&&!b.closest('[hidden],.skip'))
  const at=targets.indexOf(document.activeElement)
  if(pressed(1)&&dlg)dlg.close()
  else if(pressed(0)||pressed(9)){
    if(at<0&&!dlg)$('play').click()
    else if(targets[at]===film){if(film.paused)film.play().catch(()=>{});else film.pause()}
    else targets[Math.max(0,at)]?.click()
  }else if($('light').open&&(pressed(14)||pressed(15)))slide(frame+(pressed(14)?-1:1))
  else if(pressed(12)||pressed(13)||pressed(14)||pressed(15)){
    const n=at<0?Math.max(0,targets.indexOf($('play'))):(at+(pressed(12)||pressed(14)?-1:1)+targets.length)%targets.length
    targets[n]?.focus({preventScroll:true})
    targets[n]?.scrollIntoView({block:'nearest'})
  }
  previous=state
}
function connect(pad){
  if(!pad.connected||pad.mapping!=='standard'||index!==-1)return
  index=pad.index
  if(pad.buttons.some(b=>b.pressed))previous=pad.buttons.map(b=>b.pressed)
  choose('pad')
  if(document.activeElement===document.body)$('play').focus({preventScroll:true})
  requestAnimationFrame(padLoop)
}
window.addEventListener('gamepadconnected',e=>connect(e.gamepad))
for(const pad of padsNow())if(pad)connect(pad)
