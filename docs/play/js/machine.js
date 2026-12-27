// One simulation instance. Only a validated candidate may replace a running table.
import {abi,sizes,constants} from './layout.js'
export {constants as K, branches, parts} from './layout.js'

function view(type,index,real,integer) {
  const result = {}
  for (const [name,kind,count,offset] of abi[type]) {
    const i = index + offset
    if (kind in abi) {
      result[name]=Array.from({length:count},(_,j)=>view(kind,i+sizes[kind]*j,real,integer))
    } else if (count === 1) {
      Object.defineProperty(result,name,{get:kind === 'u64'?()=>integer[i*2]:()=>real[i],enumerable:true})
    } else if (kind === 'u64') {
      const array = []
      for(let j=0;j<count;j++) Object.defineProperty(array,j,{get:()=>integer[(i+j)*2],enumerable:true})
      result[name] = array
    } else {
      result[name]=real.subarray(i,i+count)
    }
  }
  return result
}

export class Machine {
  constructor(module,seed=8271) {
    const wasm = this.wasm = new WebAssembly.Instance(module,{}).exports
    wasm.__wasm_call_ctors?.()
    const bytes=wasm.game_size()
    if(bytes!==sizes.Table*8) throw new Error('Update in progress. Refresh to load the latest parts.')
    this.ptr = wasm.blood_alloc(bytes,16) >>> 0
    if(!this.ptr) throw new Error('No space for a table.')
    this.memory = new Uint8Array(wasm.memory.buffer,this.ptr,bytes)
    const real=new Float64Array(wasm.memory.buffer,this.ptr,bytes/8)
    const integer=new Uint32Array(wasm.memory.buffer,this.ptr,bytes/4)
    this.s=view('Table',0,real,integer)
    this.wasm.game_start(this.ptr,seed)
    this.last=0
  }
  part(id,field=0) { return this.wasm.game_part(this.ptr,id,field) }
  preview(id,fit=false) { return this.wasm.game_preview(this.ptr,id,Number(fit)) }
  stat(field) { return this.wasm.game_stat(this.ptr,field) }
  aim(ball) {
    return Math.atan2(this.wasm.game_aim(this.ptr,ball,0),-this.wasm.game_aim(this.ptr,ball,1))
  }
  act(action,value=0,extra=0) { return this.wasm.game_action(this.ptr,action,value,extra) }
  step(ticks,keys=0) { this.wasm.game_step(this.ptr,ticks,keys) }
  plan(seconds) { this.wasm.game_plan(this.ptr,seconds) }
  away(seconds) { return this.wasm.game_offline(this.ptr,seconds) }
  // Consume in program order. A stalled browser may drop *cosmetic* signals.
  read(callback) {
    const s=this.s
    if(this.last>s.serial)this.last=0 // The next campaign starts a fresh signal queue.
    this.last=Math.max(this.last,s.serial-64)
    while(this.last<s.serial) callback({...s.signals[this.last++%64]})
  }
  static async load(url=new URL('../game.wasm',import.meta.url)) {
    const response=await fetch(url)
    if(!response.ok) throw new Error('The foundry could not load its engine.')
    return WebAssembly.compile(await response.arrayBuffer())
  }
}
export const HZ=Math.round(1/constants.DT)
