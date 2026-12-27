import {writeFileSync,readFileSync} from 'node:fs'
import {lines} from '../docs/play/js/lines.js'
import {gallery,picture} from '../docs/gallery.js'
const {title,upgrades}=JSON.parse(readFileSync('docs/upgrades.json'))
const slug='starbell-foundry'
const info={
  title,slug,play:'play/',repo:'https://github.com/nearbycoder/'+slug,
  cover:'art/aurora.webp',
  screenshots:gallery.map((_,i)=>picture(i)),
  trailer:'media/starbell-720.mp4',trailerHD:'media/starbell.mp4',
  poster:'media/poster.jpg',captions:'media/starbell.vtt',
  transcript:'media/transcript.txt',
  voice:'audio/welcome.mp3',voiceText:lines.welcome.text,voiceName:lines.welcome.speaker,
  wasm:'play/game.wasm',upgradeCount:upgrades.length,upgrades:'upgrades.json',
  tagline:'Catch a star. Cast a bell. Wake the city.'
}
writeFileSync('docs/release.json',JSON.stringify(info,null,2)+'\n')
