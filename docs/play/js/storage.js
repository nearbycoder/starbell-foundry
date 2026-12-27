import {Machine} from './machine.js'
import {abi,sizes} from './layout.js'

// Only the state through the ball array travels. The workshop rebuilds the
// cabinet and event queue on restore. A bad save never mutates the live table.
const fields=[]
function visit(name, start) {
  for(const [key,kind,count,offset] of abi[name]){
    if(name==='Table' && key==='posts')break
    for(let n=0;n<count;n++){
      const i=start+offset+n*sizes[kind]
      if(kind in abi)visit(kind,i)
      else fields[i]=kind
    }
  }
}
visit('Table',0)
const byteCount=fields.length*8
const FILE='starbell-foundry'
export const keys={main:FILE+'.1', previous:FILE+'.previous', undo:FILE+'.undo', settings:FILE+'.settings', chime:FILE+'.chime'}
const bad=()=>{throw Error('That file is incomplete or belongs to another game. Your foundry is unchanged.')}

// Adler-32 detects accidental damage. Exports are local, editable records.
function check(text) {
  let a=1,b=0
  for(let i=0;i<text.length;i++){
    a=(a+text.charCodeAt(i))%65521
    b=(b+a)%65521
  }
  return ((b<<16|a)>>>0).toString(16).padStart(8,'0')
}
export function serialize(machine,stamp=Date.now()){
  const data=btoa(String.fromCharCode(...machine.memory.subarray(0,byteCount)))
  return JSON.stringify({game:FILE,format:1,stamp,data,check:check(stamp+'.'+data)})
}
export function inspect(module,source) {
  if(typeof source!=='string'||source.length>32768)bad()
  let obj
  try{obj=JSON.parse(source)}catch{bad()}
  if(!obj||obj.game!==FILE||obj.format!==1||!Number.isSafeInteger(obj.stamp)||obj.stamp<0||
    typeof obj.data!=='string'||check(obj.stamp+'.'+obj.data)!==obj.check)bad()
  let raw
  try{raw=atob(obj.data)}catch{bad()}
  if(raw.length!==byteCount)bad()
  const m=new Machine(module)
  const mem=m.memory
  for(let i=0;i<raw.length;i++)mem[i]=raw.charCodeAt(i)
  const values=new DataView(mem.buffer,mem.byteOffset,byteCount)
  for(let i=0;i<fields.length;i++){
    if(fields[i]==='u64'){
      if(values.getUint32(i*8+4,true)!==0||values.getUint32(i*8,true)>3000000000)bad()
    }else{
      const x=values.getFloat64(i*8,true)
      if(!Number.isFinite(x)||Math.abs(x)>999999999999)bad()
    }
  }
  if(!m.wasm.game_restore(m.ptr))bad()
  return {machine:m,stamp:obj.stamp}
}

export function catchUp(machine,stamp,now=Date.now()){
  const elapsed=Math.max(0,Math.floor((now-stamp)/1000))
  const s=machine.s
  if(elapsed<1||!s.parts[0]||s.mode===2)return null
  const ore=s.ore, ingots=s.ingots, strikes=s.strikes
  const credited=machine.away(elapsed)
  return {elapsed,credited,ore:s.ore-ore,ingots:s.ingots-ingots,strikes:s.strikes-strikes}
}

export class Vault {
  constructor(module,storage){
    this.module=module
    this.ok=true
    try{
      this.store=storage||globalThis.localStorage
      this.store.getItem(keys.main)
    }catch{this.ok=false}
  }
  get(key){
    try{return this.store?.getItem(key)||null}catch{this.ok=false;return null}
  }
  put(key,value){
    try{if(this.store){this.store.setItem(key,value);return true}}catch{}
    this.ok=false
    return false
  }
  resume(){
    const primary=this.get(keys.main)
    const backup=this.get(keys.previous)
    for(const [source,recovered] of [[primary,false],[backup,true]]){
      if(source)try{
        const loaded=inspect(this.module,source)
        this.last=source
        return {...loaded,recovered}
      }catch{/* try the prior known-good write */}
    }
    return {machine:null,corrupt:!!(primary||backup)}
  }
  save(machine,stamp=Date.now()){
    const next=serialize(machine,stamp)
    if(this.last && this.last!==next)this.put(keys.previous,this.last)
    const ok=this.put(keys.main,next)
    if(ok)this.last=next
    return ok
  }
  backup(machine){
    this.undo=serialize(machine)
    this.put(keys.undo,this.undo)
  }
  recover(){
    const source=this.undo||this.get(keys.undo)
    if(!source)return null
    return inspect(this.module,source)
  }
}

export function download(machine){
  const link=document.createElement('a')
  link.href=URL.createObjectURL(new Blob([serialize(machine)],{type:'application/json'}))
  link.download='starbell-shift-'+new Date().toISOString().slice(0,10)+'.json'
  document.body.append(link)
  link.click()
  link.remove()
  setTimeout(()=>URL.revokeObjectURL(link.href),2000)
}
