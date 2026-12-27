// Spotting sheet for the final English mix. These times are in the finished
// film, including intentional pauses. Bracketed cues are non-speech sounds.
import {writeFileSync} from 'node:fs'
const cues=[
  [.05,3.74,'[Chime and plucked strings]','Iona · This city forgot how to wake up.'],
  [4.08,6.92,'So I built an alarm clock.','[A lone horn answers]'],
  [7.45,9.68,'[Spring snaps. Drums.]','Mind the spring!'],
  [10.22,11.70,'Catch a star.'],
  [11.98,13.63,'Hammer the ore.','[Metal clanks]'],
  [14.03,16.78,'Let it cool in the mold,','[Steam hisses]'],
  [17.13,19.23,'or play it hot.'],
  [19.72,22.15,'Fit an apprentice hammer.','[Hammer clanks]'],
  [22.23,24.05,'Wind up the flippers.'],
  [24.32,27.38,'And if one star isn’t enough…'],
  [27.41,28.57,'[Chimes and steam]'],
  [28.64,32.04,'Cast a bell for every district.','[A deeper bell rings]'],
  [32.16,34.99,'[The music falls away]','But… listen.'],
  [35.06,38.99,'[A low bell answers]','Something down there is ringing back.'],
  [39.54,42.10,'[The brass returns]','Starbell Foundry.'],
  [42.48,44.57,'You’re on the morning shift.'],
  [44.62,46.31,'[A single silver chime]']
]
const stamp=t=>new Date(Math.round(t*1000)).toISOString().slice(11,23)
const vtt=cues.map(([start,end,...lines])=>stamp(start)+' --> '+stamp(end)+'\n'+lines.join('\n')).join('\n\n')
writeFileSync('docs/media/starbell.vtt','WEBVTT\n\n'+vtt+'\n')
const visuals=[
  [0,'In the last working bell foundry, a molten star rattles between sun, moon and star bumpers. A sleeping city lies beyond the arched windows. The score climbs as the camera pulls back from the Low Quay cabinet.'],
  [7,'A coiled spring compresses and fires the star around the arch. The left flipper catches its return. The star ricochets through a chain of eight strikes, lighting a jackpot.'],
  [13.73,'The casting mold glows turquoise. The star sweeps up into the bell. On a red enamel table in Kiln Row, two stars play a hot pass instead.'],
  [19.37,'In the workshop, the player fits the Apprentice Hammer. A tiny bronze hammer drops onto an ingot below the left flipper. The player fits Auto-flippers. A powered flipper hits the star straight back up the cabinet.'],
  [25.57,'The Tide Observatory table is inlaid with constellations. Another star joins the first two. A chain of bright impacts wins a jackpot.'],
  [28.93,'The player chooses Cast the bell. The first bell is called The Ferryman. The cabinet changes from the leafy Glass Gardens to the high trams of Cable Heights, then to Crown Works at dawn.'],
  [35.40,'In a blue vault, the six bells rise in a horseshoe above the flippers. A star hits the lit bell. A second star joins in as the player completes the first phrase.'],
  [41.23,'Iona stands on a balcony beside an enormous bronze bell. A star tumbles out in a trail of light. The title reads “Starbell Foundry”. Catch a star. Cast a bell. Wake the city. Play free in your browser.']
]
const transcript=cues.map(([start,,...lines])=>stamp(start).slice(3,8)+'  '+lines.join(' ')).join('\n')
writeFileSync('docs/media/transcript.txt',`STARBELL FOUNDRY
Gameplay trailer · English · 46 seconds
Narrated by Iona, forewoman of the bell foundry

Sound and dialogue

${transcript}

What happens on screen

${visuals.map(([t,description])=>stamp(t).slice(3,8)+'  '+description).join('\n\n')}

Play at https://nearbycoder.github.io/starbell-foundry/play/
`)
