// Generated from Blood by tools/bindings.mjs. Run npm run build to update.
export const abi = {"Ball":[["mode","u64",1,0],["x","f64",1,1],["y","f64",1,2],["vx","f64",1,3],["vy","f64",1,4],["timer","f64",1,5],["origin_x","f64",1,6],["origin_y","f64",1,7],["spin","f64",1,8],["power","f64",1,9],["dir","f64",1,10],["cool","f64",1,11],["hit_lock","f64",1,12],["flip_lock","f64",1,13],["lane_lock","f64",1,14],["orbit_lock","f64",1,15],["idle","f64",1,16],["loops","u64",1,17],["aim","u64",1,18]],"Post":[["x","f64",1,0],["y","f64",1,1],["r","f64",1,2],["kind","u64",1,3],["lit","f64",1,4]],"Rail":[["ax","f64",1,0],["ay","f64",1,1],["bx","f64",1,2],["by","f64",1,3],["r","f64",1,4],["kind","u64",1,5]],"Signal":[["kind","u64",1,0],["x","f64",1,1],["y","f64",1,2],["value","f64",1,3],["which","u64",1,4]],"Table":[["version","u64",1,0],["clock","f64",1,1],["seed","u64",1,2],["mode","u64",1,3],["district","u64",1,4],["bells","u64",1,5],["encore","u64",1,6],["won","u64",1,7],["remix","u64",1,8],["medals","u64",1,9],["best","f64",6,10],["contract","u64",1,16],["race_time","f64",1,17],["records","f64",6,18],["beacon","u64",1,24],["order","u64",1,25],["drive","u64",1,26],["tension","u64",1,27],["bank_run","u64",1,28],["parked","u64",1,29],["blueprint","u64",1,30],["run_score","f64",1,31],["score","f64",1,32],["highest","u64",1,33],["hits","u64",1,34],["launches","u64",1,35],["drains","u64",1,36],["orbits","u64",1,37],["splits","u64",1,38],["jackpots","u64",1,39],["pours","u64",1,40],["strikes","u64",1,41],["rescues","u64",1,42],["earned","f64",1,43],["ingots","f64",1,44],["ore","f64",1,45],["poured","u64",1,46],["progress","f64",1,47],["parts","u64",104,48],["rigs","u64",3,152],["layout","u64",1,155],["tactic","u64",1,156],["auto","u64",1,157],["guide","u64",1,158],["heat","f64",1,159],["pot","f64",1,160],["marks","u64",1,161],["forge_time","f64",1,162],["ripe_time","f64",1,163],["fired","u64",1,164],["chain","u64",1,165],["chain_time","f64",1,166],["last_hit","u64",1,167],["runes","u64",1,168],["pair","u64",1,169],["surge","f64",1,170],["shield","u64",1,171],["stars","u64",1,172],["vault","f64",1,173],["saves","f64",1,174],["post_time","f64",1,175],["nudge","f64",1,176],["catches","u64",1,177],["split_time","f64",1,178],["orbit_time","f64",1,179],["combo_lock","f64",1,180],["lane","u64",1,181],["hammer","f64",1,182],["feeder","f64",1,183],["wind","f64",1,184],["held","u64",1,185],["pull","f64",1,186],["wait","f64",1,187],["skill","u64",1,188],["angles","f64",2,189],["pulse","f64",2,191],["ai_cool","f64",2,193],["note","u64",1,195],["beat","f64",1,196],["cue","f64",1,197],["call","u64",1,198],["active","u64",1,199],["balls","Ball",4,200],["posts","Post",12,276],["post_count","u64",1,336],["rails","Rail",32,337],["rail_count","u64",1,529],["serial","u64",1,530],["signals","Signal",64,531]]}
export const sizes = {"u64":1,"f64":1,"Ball":19,"Post":5,"Rail":6,"Signal":5,"Table":851}
export const constants = {"DT":0.004166666666666667,"CX":276,"BALL_R":13,"LEFT_AXLE":145,"RIGHT_AXLE":407,"AXLE_Y":783,"PI":3.141592653589793,"CAP":999999999999,"EV_SHOOT":1,"EV_FLIP":2,"EV_BUMP":3,"EV_SLING":4,"EV_POUR":5,"EV_BURN":6,"EV_BELL":7,"EV_COIL":8,"EV_SPLIT":9,"EV_JACK":10,"EV_SAVE":11,"EV_DRAIN":12,"EV_NUDGE":13,"EV_HAMMER":14,"EV_BUY":15,"EV_DISTRICT":16,"EV_RING":17,"EV_FINALE":18,"EV_CHORD":19,"EV_CRADLE":20,"EV_COMBO":21,"EV_PRIZE":22,"EV_MEDAL":23,"EV_DUCT":24,"EV_SKILL":25,"EV_MAGNET":26,"EV_READY":27,"EV_POST":28,"EV_CLASH":29,"EV_DRIVE":30,"EV_ORDER":31,"EV_REMIX":32,"APPRENTICE":0,"FILED_FACE":1,"TWIN_DIE":2,"BACKBEAT":3,"VEIN":4,"ECHO_DIE":5,"BLAST_WHEEL":6,"RING_DIE":7,"SIEVE":8,"BELLOWS":9,"ALLOY":10,"HEART":11,"PRIMER":12,"FIREBRICK":13,"DAMPER":14,"GLOW":15,"RED_GATE":16,"FLARE":17,"VENT":18,"FIREBED":19,"LONG_FIRE":20,"SPARK_TAP":21,"SUNSPOT":22,"CROWN":23,"BLUE_SAND":24,"BELL_LIP":25,"MINT":26,"QUENCH":27,"BLOOM":28,"CLERK":29,"SHALLOW":30,"CHUTE":31,"TRIPLET":32,"MINT_RUN":33,"INSURANCE":34,"BEACON":35,"WINDER":36,"PAWLS":37,"GOVERNOR":38,"SCOOP":39,"SHUNT":40,"OILER":41,"BOILER":42,"ROUTER":43,"WAGES":44,"CLUTCH":45,"LONG_SHIFT":46,"GHOST":47,"MAGNET":48,"WINDING":49,"FARE":50,"GYRO":51,"SKYHOOK":52,"INDUCTION":53,"TURBINE":54,"DROP_CHUTE":55,"SWITCHBACK":56,"POLARITY":57,"AIRMAIL":58,"ECLIPSE":59,"TWO_FORK":60,"PRISM":61,"TWIN_SAVE":62,"DUET":63,"SPLINTER":64,"NEST":65,"TRIDENT":66,"RATTLE":67,"GUIDES":68,"KISS":69,"CHORUS":70,"QUARTET":71,"LONG_BATS":72,"QUICK":73,"VELVET":74,"APRON":75,"GATE":76,"PENDULUM":77,"CATCH_TAP":78,"KICKER":79,"SWEET":80,"EDGE":81,"NET":82,"LAST_CHANCE":83,"TWO_TONE":84,"PENDANT":85,"BREATH":86,"FOURTH":87,"HUSH":88,"TRIAD":89,"VAULT":90,"BEATER":91,"LIGHTNING":92,"SUSTAIN":93,"OVERTONE":94,"GRAND":95,"M_FORGE":96,"M_FIRE":97,"M_BANK":98,"M_AUTO":99,"M_ORBIT":100,"M_DUET":101,"M_FLIP":102,"M_BELL":103,"ACT_BUY":1,"ACT_REFUND":2,"ACT_ROUTE":3,"ACT_AUTOMATIC":4,"ACT_AIM":5,"ACT_DOCK":6,"ACT_LAYOUT":7,"ACT_RIG":8,"ACT_CAST":9,"ACT_FREE":10,"ACT_REPLAY":11,"ACT_CONCERT":12,"ACT_CHIME":13,"ACT_RELEASE":14,"ACT_DRIVE":15,"ACT_PIN":16}
export const parts = [
  {
    "name": "Apprentice Hammer",
    "description": "Turns 2 ore into 3 ingots every 3s. Works while you plan or step away.",
    "key": "APPRENTICE",
    "id": 0
  },
  {
    "name": "Cross-peen Face",
    "description": "Each bumper strike drops 1 extra ingot and 1 extra ore.",
    "key": "FILED_FACE",
    "id": 1
  },
  {
    "name": "Twin Dies",
    "description": "A hammer stroke can use 4 ore instead of 2 for up to 6 ingots.",
    "key": "TWIN_DIE",
    "id": 2
  },
  {
    "name": "Backbeat Cam",
    "description": "Every fourth hammer stroke makes 5 more ingots, free of ore costs.",
    "key": "BACKBEAT",
    "id": 3
  },
  {
    "name": "Copper Seams",
    "description": "The two triangular slings now knock loose 3 ore on contact.",
    "key": "VEIN",
    "id": 4
  },
  {
    "name": "Striker’s Echo",
    "description": "Every third bumper strike fires a bonus hammer stroke on the spot.",
    "key": "ECHO_DIE",
    "id": 5
  },
  {
    "name": "Blast Wheel",
    "description": "Cuts the hammer cycle from 3 to 2 seconds.",
    "key": "BLAST_WHEEL",
    "id": 6
  },
  {
    "name": "Singing Anvil",
    "description": "While your chain is at least 4, each hammer stroke pays 5 more.",
    "key": "RING_DIE",
    "id": 7
  },
  {
    "name": "Cinder Sieve",
    "description": "Riddle cooled slag into 2 fresh ore every second, including while away.",
    "key": "SIEVE",
    "id": 8
  },
  {
    "name": "Walking Bellows",
    "description": "Each hammer stroke with a star in play feeds 5 heat to the furnace.",
    "key": "BELLOWS",
    "id": 9
  },
  {
    "name": "Carillon Bronze",
    "description": "Each district bell adds 20% to all ingots made by the hammer.",
    "key": "ALLOY",
    "id": 10
  },
  {
    "name": "Heart of Brass",
    "description": "The first three marked strikes after a pour add 6 ore and double the strike payout.",
    "key": "HEART",
    "id": 11
  },
  {
    "name": "Coal Primer",
    "description": "Launch with 25 extra heat. A fresh spring can start a hot streak.",
    "key": "PRIMER",
    "id": 12
  },
  {
    "name": "Firebrick Teeth",
    "description": "Bumpers supply 9 extra heat per strike.",
    "key": "FIREBRICK",
    "id": 13
  },
  {
    "name": "Draught Damper",
    "description": "Heat fades half as quickly between strikes.",
    "key": "DAMPER",
    "id": 14
  },
  {
    "name": "White Gold",
    "description": "At 70 heat or more, strikes pay double ingots.",
    "key": "GLOW",
    "id": 15
  },
  {
    "name": "Red Gate",
    "description": "Unlocks the heat duct rig. A hit adds 24 heat and 5 to the pot.",
    "key": "RED_GATE",
    "id": 16
  },
  {
    "name": "Flash Furnace",
    "description": "Reaching 100 heat vents a flare for 20 ingots and 4s of double strike pay.",
    "key": "FLARE",
    "id": 17
  },
  {
    "name": "Pressure Tap",
    "description": "Nudging above 50 heat spends 20 heat to add 10 to the pot.",
    "key": "VENT",
    "id": 18
  },
  {
    "name": "Firebed",
    "description": "A drain preserves half of your remaining heat.",
    "key": "FIREBED",
    "id": 19
  },
  {
    "name": "Long Fire",
    "description": "Each consecutive hot pass adds another 25% to the next pour, up to 5 passes.",
    "key": "LONG_FIRE",
    "id": 20
  },
  {
    "name": "Ember Tap",
    "description": "Heat ducts add 8 ingots on contact and charge the splitter by 1.",
    "key": "SPARK_TAP",
    "id": 21
  },
  {
    "name": "Sunspot",
    "description": "A furnace flare calls a second star when the splitter is ready.",
    "key": "SUNSPOT",
    "id": 22
  },
  {
    "name": "Solar Crown",
    "description": "While a star is in play, heat never falls below 50.",
    "key": "CROWN",
    "id": 23
  },
  {
    "name": "Blue Sand",
    "description": "Each cool pour adds 9 to the pot, then pays 35% more.",
    "key": "BLUE_SAND",
    "id": 24
  },
  {
    "name": "Flared Lip",
    "description": "Widens the lit mold’s catch radius by 18 units.",
    "key": "BELL_LIP",
    "id": 25
  },
  {
    "name": "Bronze Mint",
    "description": "Each pour stamps 1 bonus ingot per 5 ore in reserve, up to 30.",
    "key": "MINT",
    "id": 26
  },
  {
    "name": "Quench Valve",
    "description": "A cool pour lifts the center safety post for 6 seconds.",
    "key": "QUENCH",
    "id": 27
  },
  {
    "name": "Second Bloom",
    "description": "Seed each new pot with 25% of the last pot, up to 120.",
    "key": "BLOOM",
    "id": 28
  },
  {
    "name": "Salvage Clerk",
    "description": "Recover 45% of a lost pot as ingots after an unprotected drain.",
    "key": "CLERK",
    "id": 29
  },
  {
    "name": "Shallow Cast",
    "description": "Light the mold in just 2 bumper strikes instead of 3.",
    "key": "SHALLOW",
    "id": 30
  },
  {
    "name": "Blue Chute",
    "description": "Pass down the left return lane with a lit mold to bank a cool pour.",
    "key": "CHUTE",
    "id": 31
  },
  {
    "name": "Triplet Stamp",
    "description": "Every third cool pour counts twice toward the district and adds 30 ingots.",
    "key": "TRIPLET",
    "id": 32
  },
  {
    "name": "Mint Rush",
    "description": "A cool pour grants 5 seconds of double strike pay.",
    "key": "MINT_RUN",
    "id": 33
  },
  {
    "name": "Last Ladle",
    "description": "If you drain with a lit mold and a pot of 60 or more, pour it first.",
    "key": "INSURANCE",
    "id": 34
  },
  {
    "name": "Lodestar",
    "description": "The mold draws in a free star 5 seconds after it lights.",
    "key": "BEACON",
    "id": 35
  },
  {
    "name": "Spring Winder",
    "description": "Automatically fires the next star after 1.5 seconds in the dock.",
    "key": "WINDER",
    "id": 36
  },
  {
    "name": "Auto-flippers",
    "description": "Let two clockwork arms time their own shots. You can still flip by hand.",
    "key": "PAWLS",
    "id": 37
  },
  {
    "name": "Flyball Governor",
    "description": "Widens the auto-flippers’ reach and improves the aim of automatic shots.",
    "key": "GOVERNOR",
    "id": 38
  },
  {
    "name": "Bucket Chain",
    "description": "A conveyor supplies 1 ore each second, even while away.",
    "key": "SCOOP",
    "id": 39
  },
  {
    "name": "Safety Shunt",
    "description": "The machine nudges a falling center ball clear when a nudge is ready.",
    "key": "SHUNT",
    "id": 40
  },
  {
    "name": "Midnight Oiler",
    "description": "Each automatic launch supplies 5 ore and 3 ingots.",
    "key": "OILER",
    "id": 41
  },
  {
    "name": "Boiler Tender",
    "description": "Every 12 seconds with the hammer running, gain 12 ore and 12 to the pot in play.",
    "key": "BOILER",
    "id": 42
  },
  {
    "name": "Two-way Valve",
    "description": "Unlock Smart routing. Take one hot pass, then bank the next mold hit.",
    "key": "ROUTER",
    "id": 43
  },
  {
    "name": "Overtime",
    "description": "Every automatic flip that connects earns 4 ingots.",
    "key": "WAGES",
    "id": 44
  },
  {
    "name": "Split Clutch",
    "description": "Auto-flippers reset twice as fast in multiball. A split also refills nudge.",
    "key": "CLUTCH",
    "id": 45
  },
  {
    "name": "Long Shift",
    "description": "Extend the away limit from 2 to 4 hours at the same quarter speed.",
    "key": "LONG_SHIFT",
    "id": 46
  },
  {
    "name": "Ghost Crew",
    "description": "The hammer also makes 5 ingots every second, even without ore.",
    "key": "GHOST",
    "id": 47
  },
  {
    "name": "Lodestone Shoes",
    "description": "Unlock the magnet rig. It sends a bumper hit straight around the orbit when ready.",
    "key": "MAGNET",
    "id": 48
  },
  {
    "name": "Silk Winding",
    "description": "Lengthen the gold spring skill window by 0.3 seconds.",
    "key": "WINDING",
    "id": 49
  },
  {
    "name": "Transit Tokens",
    "description": "Orbit rides pay 10 extra ingots and add 2 raw ore.",
    "key": "FARE",
    "id": 50
  },
  {
    "name": "Gyroscope",
    "description": "Shorten nudge recovery from 3.2 to 1.8 seconds.",
    "key": "GYRO",
    "id": 51
  },
  {
    "name": "Skyhook",
    "description": "Nudge a star above the slings into orbit when the magnet is ready.",
    "key": "SKYHOOK",
    "id": 52
  },
  {
    "name": "Induction Teeth",
    "description": "Every strike takes 1 second off the magnet cooldown.",
    "key": "INDUCTION",
    "id": 53
  },
  {
    "name": "Water Wheel",
    "description": "An orbit exit instantly restores your nudge.",
    "key": "TURBINE",
    "id": 54
  },
  {
    "name": "Zenith Drop",
    "description": "When the mold is lit, orbit exits guide the star into it.",
    "key": "DROP_CHUTE",
    "id": 55
  },
  {
    "name": "Switchback",
    "description": "Every second orbit doubles its ingot payout.",
    "key": "SWITCHBACK",
    "id": 56
  },
  {
    "name": "North Star",
    "description": "Pull free stars toward nearby bumpers from up to 135 units away.",
    "key": "POLARITY",
    "id": 57
  },
  {
    "name": "Airmail",
    "description": "Every third orbit awards a jackpot.",
    "key": "AIRMAIL",
    "id": 58
  },
  {
    "name": "Eclipse Gear",
    "description": "Hold either flipper through orbit exit to earn a second lap.",
    "key": "ECLIPSE",
    "id": 59
  },
  {
    "name": "Tuning Fork",
    "description": "Call a second star every 10 charge instead of 15. Bumper hits add 1.",
    "key": "TWO_FORK",
    "id": 60
  },
  {
    "name": "Prism Bumper",
    "description": "Unlock the splitter rig. Its strikes build 3 extra split charge.",
    "key": "PRISM",
    "id": 61
  },
  {
    "name": "Twin Catch",
    "description": "Every new split restores at least 6 seconds of ball save.",
    "key": "TWIN_SAVE",
    "id": 62
  },
  {
    "name": "Duet",
    "description": "Strikes during multiball pay double ingots.",
    "key": "DUET",
    "id": 63
  },
  {
    "name": "Splinter Steel",
    "description": "Each sling hit adds 1 to the splitter.",
    "key": "SPLINTER",
    "id": 64
  },
  {
    "name": "Twin Nest",
    "description": "Every second cool pour spawns an extra star if there is space.",
    "key": "NEST",
    "id": 65
  },
  {
    "name": "Trident",
    "description": "Raise the live limit from 2 stars to 3.",
    "key": "TRIDENT",
    "id": 66
  },
  {
    "name": "Rattle Chain",
    "description": "Multiball bumper hits also shed 5 ore apiece.",
    "key": "RATTLE",
    "id": 67
  },
  {
    "name": "Guiding Thread",
    "description": "Each multiball flip aims toward the mold while it is lit.",
    "key": "GUIDES",
    "id": 68
  },
  {
    "name": "Kissing Bells",
    "description": "A collision between two stars pays 12 ingots, once each half second.",
    "key": "KISS",
    "id": 69
  },
  {
    "name": "Flood Choir",
    "description": "Every multiball pour also triggers a jackpot.",
    "key": "CHORUS",
    "id": 70
  },
  {
    "name": "Quartet",
    "description": "Raise the live limit to 4. A charged split releases two stars at once.",
    "key": "QUARTET",
    "id": 71
  },
  {
    "name": "Extended Tips",
    "description": "Add 7 units of reach to each flipper, narrowing the drain.",
    "key": "LONG_BATS",
    "id": 72
  },
  {
    "name": "Snap Coils",
    "description": "Flippers rise 25% faster and launch stars a little harder.",
    "key": "QUICK",
    "id": 73
  },
  {
    "name": "Velvet Rest",
    "description": "A held flipper can cradle faster stars. Release to shoot.",
    "key": "VELVET",
    "id": 74
  },
  {
    "name": "Long Apron",
    "description": "Start a ball with 5 extra seconds of drain protection.",
    "key": "APRON",
    "id": 75
  },
  {
    "name": "Safety Piston",
    "description": "Each fresh launch raises the center post for 3 seconds.",
    "key": "GATE",
    "id": 76
  },
  {
    "name": "Pendulum",
    "description": "Time slows near the flippers as a rolling star approaches.",
    "key": "PENDULUM",
    "id": 77
  },
  {
    "name": "Catch Spring",
    "description": "Each cradle restores your nudge.",
    "key": "CATCH_TAP",
    "id": 78
  },
  {
    "name": "Return Kicker",
    "description": "The right return lane kicks the star back up the table and awards 5 ingots.",
    "key": "KICKER",
    "id": 79
  },
  {
    "name": "Gold Notch",
    "description": "A gold spring release lights the mold and adds 12 extra ingots.",
    "key": "SWEET",
    "id": 80
  },
  {
    "name": "Feather Edge",
    "description": "Manual strikes with the outer quarter of a flipper pay 9 ingots.",
    "key": "EDGE",
    "id": 81
  },
  {
    "name": "Sky Net",
    "description": "Completing an orbit restores at least 4 seconds of ball save.",
    "key": "NET",
    "id": 82
  },
  {
    "name": "Last Chance",
    "description": "A chain of 6 or more saves an unprotected drain and spends the chain.",
    "key": "LAST_CHANCE",
    "id": 83
  },
  {
    "name": "Two-tone Reed",
    "description": "Switching to a different bumper in a chain pays 2 extra ingots.",
    "key": "TWO_TONE",
    "id": 84
  },
  {
    "name": "Pendulum Chime",
    "description": "Crossing between outer bumpers adds 8 to the pot.",
    "key": "PENDANT",
    "id": 85
  },
  {
    "name": "Long Breath",
    "description": "Extends the time between chain hits from 3 to 5 seconds.",
    "key": "BREATH",
    "id": 86
  },
  {
    "name": "Perfect Fourth",
    "description": "Every fourth chain strike pays 7 more ingots.",
    "key": "FOURTH",
    "id": 87
  },
  {
    "name": "Held Breath",
    "description": "A cool pour grants one shield against a chain timeout.",
    "key": "HUSH",
    "id": 88
  },
  {
    "name": "Triad",
    "description": "Strike all three main bumpers to collect a bonus of 18 ingots.",
    "key": "TRIAD",
    "id": 89
  },
  {
    "name": "Bell Vault",
    "description": "Each bumper strike stores 2 more ingots in the next jackpot.",
    "key": "VAULT",
    "id": 90
  },
  {
    "name": "Golden Beater",
    "description": "The lit gold bumper pays 3 times its value. It moves after each hit.",
    "key": "BEATER",
    "id": 91
  },
  {
    "name": "Lightning Rod",
    "description": "A jackpot clears the magnet cooldown and launches a 5s double-pay rush.",
    "key": "LIGHTNING",
    "id": 92
  },
  {
    "name": "Sustain Pedal",
    "description": "A jackpot leaves 30% of its value in the next jackpot vault.",
    "key": "SUSTAIN",
    "id": 93
  },
  {
    "name": "Overtone",
    "description": "Each district bell adds 20% to every jackpot.",
    "key": "OVERTONE",
    "id": 94
  },
  {
    "name": "Grand Peal",
    "description": "Every 12th chain strike plays the whole carillon for a jackpot and a free split.",
    "key": "GRAND",
    "id": 95
  },
  {
    "name": "Power Hammer",
    "description": "+15% hammer yield per rank.",
    "key": "M_FORGE",
    "id": 96
  },
  {
    "name": "Furnace Lining",
    "description": "+12% strike value per rank while at 60 heat or higher.",
    "key": "M_FIRE",
    "id": 97
  },
  {
    "name": "Fine Sand",
    "description": "+12% to each pour per rank.",
    "key": "M_BANK",
    "id": 98
  },
  {
    "name": "Crew Shares",
    "description": "+1 ingot per rank on every fourth hammer stroke.",
    "key": "M_AUTO",
    "id": 99
  },
  {
    "name": "Loop Ticket",
    "description": "+5 ingots per rank on each orbit.",
    "key": "M_ORBIT",
    "id": 100
  },
  {
    "name": "Star Dust",
    "description": "+10% to strikes in multiball per rank.",
    "key": "M_DUET",
    "id": 101
  },
  {
    "name": "Return Ticket",
    "description": "+1 ingot per rank on every manual flipper return.",
    "key": "M_FLIP",
    "id": 102
  },
  {
    "name": "Deep Resonance",
    "description": "+15% jackpot value per rank.",
    "key": "M_BELL",
    "id": 103
  }
]
export const branches = [["Hammer","Automate the forge","Forging"],["Furnace","Keep stars hot","Heat"],["Mold","Bank big pours","Pour value"],["Clockwork","Run the table","Machine wages"],["Orbit","Bend the rails","Orbit pay"],["Splitter","Build multiball","Twin-strike pay"],["Flippers","Master the catch","Return pay"],["Chimes","Chase jackpots","Jackpot value"],["Mastery","Repeatable specialist training","Rank"]]
