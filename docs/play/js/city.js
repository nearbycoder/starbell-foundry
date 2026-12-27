// Copy and art direction only. Table rules live in Blood.
export const city=[
 {name:'Low Quay',bell:'The Ferryman',order:'Cool pours',why:'Strike three bumpers. Call the star to the lit mold to pour.',change:'A bell hangs beside the left sling. Ring it to speed your next split.',story:'A kitchen window opens. Someone leans into the dark and whistles for the ferry. On a river black as oil, a single boat unties itself.',hint:'Forge ingots by hitting bumpers. Spending them never costs you progress.'},
 {name:'Kiln Row',bell:'The Red Kettle',order:'Hot strikes',why:'Hit bumpers at 60° or more. Side vents feed extra heat.',change:'Twin bronze bells now pay a jackpot when you ring both. The middle bumper travels.',story:'One bakery starts its ovens. Then the next. By the time the street lamps go out, two hundred loaves are lined up on the sill. Nobody remembers ordering the last six.',hint:'Try a hot pass, then switch to Cool to collect the pot.'},
 {name:'Glass Gardens',bell:'The Seed Keeper',order:'Triads',why:'Hit the sun, moon and star in any order. Lit rims show your set.',change:'A third bell joins the roof. A tram magnet whisks return shots into orbit.',story:'Warm glass ticks overhead. All along the greenhouse, the night flowers close. In the soil beneath them, six small seeds tap against their pots.',hint:'Find the moving star bumper. Its rim lights when you strike it.'},
 {name:'Cable Heights',bell:'The Conductor',order:'Orbit rides',why:'Climb either outside lane or roll down a return to catch the lift.',change:'A fourth bell answers from the other side. The outer bumpers orbit on moving pivots.',story:'The first tram climbs the incline, brakes singing. Its conductor pulls a cord twice. From somewhere below the track comes a third, much deeper note.',hint:'Fit a Lodestone or take the return lanes to ride the magnetic orbit.'},
 {name:'Tide Observatory',bell:'The Sounding Line',order:'Twin strikes',why:'Hit bumpers with two or more stars in play. Each strike builds split charge.',change:'A low fifth bell guards the center. Ring the whole set for a jackpot.',story:'The telescope swings away from the stars. Its keeper has drawn a map of the city on the floor. The little brass needle points straight down.',hint:'The silver ring around your chain fills as you hit bumpers. Fill it to split.'},
 {name:'Crown Works',bell:'First Light',order:'Jackpots',why:'Chain eight strikes, ring all five bells or bank after three hot passes.',change:'All six bells lift from the works and turn to face you. A voice comes up through the grate.',story:'We cast a bell for every district, but nobody came to wind the sun. Iona kneels on the cold tiles and lays an ear against the floor.',hint:'Keep a chain going. A jackpot sounds every eight strikes.'}
]
export const districts=city.map(c=>c.name)
export const branchIcons=['tool','furnace','mold','gear','orbit','split','flip','note','star']
export const driveNames=['Tidewheel','Salamander','Pendulum drive','Planet gear']
export const drives=[
  'Cool within 1.6s for +16 per bell. Every third cool pour pays ×3.5, lifts the safety post and adds 5 split charge.',
  'The first hot pass splits the star and cuts ball save. Strikes pay 20% more until you bank.',
  'Hammer yield ×2.25. Four strokes power an orbit on a return lane. Auto-flippers call a pour after 4s.',
  'Orbit pay ×3. The next three strikes add 18 ingots and 2 split charge. Eclipse Gear takes a second lap hands-free.'
]
export const seals=[
 ['Tide mark','Cool pours','All pours pay 15% more.'],
 ['Live coal','Hot passes','Launch with 12 more heat.'],
 ['Glass petal','Triads','Launch one strike closer to a lit mold.'],
 ['Tram token','Orbits','Every orbit brings 18 extra ore.'],
 ['Twin moons','Collisions','A split raises the safety post for 4 seconds.'],
 ['Sky key','Jackpots','A jackpot gives 3 seconds of ball save.']
]
export const rigs=['Plain bronze','Heat duct','Magnet','Splitter']
export const layouts=['Crown','Staggered','Wide']
export const endings=[
 {id:'remember',name:'Orrin',title:'The sky lifts',text:'On the last note, the dome rises a finger’s breadth. Ten thousand tired hands let go at once. The blue holds.'},
 {id:'home',name:'Orrin',title:'The long way home',text:'Orrin opens the trapdoor. Behind him the night shift comes up in pairs, lunch tins in hand. The ferryman gets out the good cups.'},
 {id:'morning',name:'Iona',title:'A proper morning',text:'Six warm loaves sit on the anvil. Iona breaks one in half and hands you the bigger piece. For once, nobody has to wind the sun.'}
]

export const remixes=[
  ['Countertide','The tide turns every four seconds. Stars float and cool pours pay double while the tide is high.'],
  ['Backdraft','A hot pass refills nudge and cuts the mold cooldown to 1.65s. Nudge while hot to blast stars upward and grow the pot.'],
  ['Looking glass','Every complete sun, moon and star set calls another star. A full table raises a safety post and gains five split charge instead.'],
  ['Night express','The first pair of bells run on lifts. Strike a moving bell to catch a ride on the magnetic orbit.'],
  ['Double eclipse','Nearby stars pull together. Each scoring collision refills nudge and adds five split charge.'],
  ['Change ringing','Strike the bell marked with a moving star to collect a jackpot. The star slips to the next bell.']
]
export function stopwatch(sec){
  if(!(sec>0))return '—'
  const tenths=Math.round(sec*10)
  return Math.floor(tenths/600)+':'+(tenths%600/10).toFixed(1).padStart(4,'0')
}
