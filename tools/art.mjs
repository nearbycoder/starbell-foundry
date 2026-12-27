// Package the original, full-size paintings. The cabinet and inlays are
// rendered separately by docs/play/js. No image service is needed to rebuild.
import {execFileSync} from 'node:child_process'
import {readFileSync,mkdirSync} from 'node:fs'
const images=JSON.parse(readFileSync('studio/art/prompts.json','utf8'))
mkdirSync('docs/art',{recursive:true})
for(const {name} of images){
  execFileSync('magick',['studio/art/'+name+'.png','-strip','-quality',name==='aurora'?'92':'90','docs/art/'+name+'.webp'])
}
console.log('Packed '+images.length+' paintings.')
