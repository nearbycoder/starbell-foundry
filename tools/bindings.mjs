// Audit a simple subset of Blood's C ABI and write compact, browser-ready metadata.
// No simulation values are inferred by the client. See src/table.blood.
import { readFileSync, writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'

const source = readFileSync('src/table.blood', 'utf8')
const catalogue = readFileSync('src/parts.blood', 'utf8')
const abi = {}
const sizes = { u64: 1, f64: 1 }
for (const [, name, fields] of source.matchAll(/@repr\(C\).*?\npub struct (\w+) \{([^]*?)\n\}/g)) {
  const rows = []
  let size = 0
  for (let line of fields.trim().split('\n')) {
    line = line.split('//')[0].trim()
    if (!line) continue
    const [, field, type, count] = line.match(/^(\w+): \[?(\w+)(?:; (\d+)\])? = /) ?? []
    assert(field && sizes[type], 'Unrecognized field ' + line)
    rows.push([field, type, Number(count || 1), size])
    size += sizes[type] * Number(count || 1)
  }
  abi[name] = rows
  sizes[name] = size
}
const module = await WebAssembly.compile(readFileSync(process.argv[2]))
assert.deepEqual(WebAssembly.Module.imports(module), [], 'The game must be freestanding')
const { exports: wasm } = await WebAssembly.instantiate(module)
wasm.__wasm_call_ctors?.()
assert.equal(wasm.game_size(), sizes.Table * 8, 'C ABI layout mismatch')

const branches = [...catalogue.matchAll(/^\/\/ Branch (.+)$/gm)].map(row => row[1].split('|'))
const parts = [...catalogue.matchAll(/^\/\/\/ (.+?) \| (.+)\npub const (\w+): u64 = (\d+)$/gm)]
  .map(([,name,description,key,id], n) => {
    assert.equal(n, Number(id))
    return {name, description, key, id:n}
  })
assert.equal(parts.length,104)
assert.equal(new Set(parts.map(item=>item.name)).size,104)
assert.equal(branches.length,9)
const constants = Object.fromEntries(
  [...(source+'\n'+catalogue+'\n'+readFileSync('src/controls.blood','utf8')).matchAll(/^pub const (\w+): (?:u64|f64) = ([0-9.]+)$/gm)]
    .map(([,name,num])=>[name, Number(num)])
)
const code=['// Generated from Blood by tools/bindings.mjs. Run npm run build to update.']
for (const [name,data] of Object.entries({abi,sizes,constants,parts,branches})) {
  code.push('export const '+name+' = '+JSON.stringify(data,null, name === 'parts' ? 2 : 0))
}
writeFileSync('docs/play/js/layout.js',code.join('\n')+'\n')
console.log('Checked',sizes.Table*8,'state bytes,',parts.length,'parts, zero host imports.')

// A small, spoiler-free index for the collection guide. Repeatable training
// is deliberately outside the unique part count.
const upgrades=parts.slice(0,96).map(({id,name,description,key})=>({
  id:key.toLowerCase().replaceAll('_','-'),branch:branches[Math.floor(id/12)][0],name,description
}))
writeFileSync('docs/upgrades.json',JSON.stringify({title:'Starbell Foundry',upgrades})+'\n')
