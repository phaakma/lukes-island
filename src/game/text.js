import { westOfRiver } from '../world/terrain.js';
// The words of the game. The story text was agreed with Paul and Luke: see ticket 10 in .scratch.
export const PARTS = ['wing', 'engine', 'door', 'propeller', 'radiator'];
// pack = goes in the backpack, hand = carried in both hands, big = needs the Jeep's winch
export const ITEMS = {
  map: { name: 'map', kind: 'pack' }, key: { name: 'Boat Key', kind: 'pack' }, plug: { name: 'spark plug', kind: 'pack' }, poem: { name: 'poem', kind: 'pack' },
  diamond1: { name: 'diamond', kind: 'pack', gem: true }, diamond2: { name: 'diamond', kind: 'pack', gem: true }, lantern: { name: 'lantern', kind: 'pack' }, cavemap: { name: 'map of the Diamond Mine', kind: 'pack' },
  gem1: { name: 'diamond', kind: 'pack', gem: true }, gem2: { name: 'diamond', kind: 'pack', gem: true }, gem3: { name: 'diamond', kind: 'pack', gem: true }, gem4: { name: 'diamond', kind: 'pack', gem: true },
  chute1: { name: 'parachute', kind: 'pack' }, chute2: { name: 'parachute', kind: 'pack' }, chute3: { name: 'parachute', kind: 'pack' },
  battery: { name: 'battery', kind: 'hand' }, mgun: { name: 'machine gun', kind: 'hand' }, fuel: { name: 'fuel can', kind: 'hand' }, giant: { name: 'giant diamond', kind: 'hand', gem: true },
  propeller: { name: 'propeller', kind: 'hand', part: 'propeller' }, door: { name: 'cockpit door', kind: 'hand', part: 'cockpit door/window' }, radiator: { name: 'radiator', kind: 'hand', part: 'radiator' },
  engine: { name: 'engine', kind: 'big', part: 'engine' }, wing: { name: 'left wing', kind: 'big', part: 'left wing' }, planks: { name: 'planks', kind: 'big' },
  grapple: { name: 'grapple arm', kind: 'hand' }, gold1: { name: 'gold bar', kind: 'hand' }, gold2: { name: 'gold bar', kind: 'hand' }, gold3: { name: 'gold bar', kind: 'hand' }, pickaxe: { name: 'pick axe', kind: 'hand' }, divesuit: { name: 'diving suit', kind: 'hand' }, bell: { name: "ship's bell", kind: 'hand' },
  wheels: { name: 'pair of motorbike wheels', kind: 'hand' }, bikemotor: { name: 'motorbike engine', kind: 'hand' }, bikekey: { name: 'motorbike key', kind: 'pack' },
  ruby: { name: 'ruby', kind: 'hand', gem: true, light: true }, timber: { name: 'timber', kind: 'hand', light: true }, dragonegg: { name: 'dragon egg', kind: 'hand', light: true }, rod: { name: 'fishing rod', kind: 'pack' }, scuba: { name: 'scuba gear', kind: 'pack' }, whistle: { name: 'wolf whistle', kind: 'pack' }, collar: { name: 'glowing collar', kind: 'pack' }, // light: can go up a ladder and in the Life Raft
  circuit1: { short: 'circuit board', name: 'circuit board with a wheel on it', kind: 'pack' }, circuit2: { short: 'circuit board', name: 'circuit board with a propeller on it', kind: 'pack' },
};
export const PAGE_ONE = ["Well, that could have gone better. The storm has thrown my plane onto a tiny island. I'm fine. The plane isn't. I've had a good look, and I need:", "There's a bigger island across the water. Maybe I can find some parts there."];
export const LIST = [['wing', 'left wing'], ['engine', 'engine'], ['door', 'cockpit door/window'], ['propeller', 'propeller'], ['radiator', 'radiator']];
export const POEM = ['Where the old giant wears his cap of stone,', 'He weeps all day, but not alone.', 'Step behind his curtain of tears,', 'Where stars have slept a thousand years.'];
export const LAST_NOTE = 'We sail in an hour. The Sergeant says take only what we need, and nobody needs stars. If you followed my poem, well done. Take some. Leave some for the next explorer. T. Finch';
// Journal pages by id. `note` is copied from something found; `me` is Luke's remark.
export const PAGES = {
  map: { me: "Found an army map in a washed-up crate, with some tinned food. TOP SECRET, it says. Not any more! The big island is just called the Mainland. The Life Raft should get me there: I only have to walk into the sea." },
  boat: { title: 'Note in the Boat', note: "Key's at the Outpost. Spark plug's in the Hangar for cleaning. Fuel's in the shed.", me: 'A boat with no key, no spark plug and no fuel. So, a bathtub.' },
  jeep: { title: 'Note in the Jeep', note: "Battery flat AGAIN. Spare's at the Airfield.", me: 'An army Jeep, with a winch! Only the battery is flat.' },
  bridge: { title: 'Sign at the Bridge', note: 'NO VEHICLE ACCESS\nAwaiting repairs', me: 'I can walk across. A Jeep would go for a swim.' },
  log: { title: 'Hangar logbook', note: 'Lost two today. One down on the Hill, one low on the Mountain. Both crews safe.', me: 'Those planes are the same type as mine. Their parts will fit!' },
  wreck: { title: 'Note on the runway wreck', note: "Engine's on the stand in the Hangar. Radiator's gone to the Outpost for mending.", me: 'Same type of plane as mine. Somebody painted a name on this one. I approve.' },
  scrap: { title: 'Scrap of paper in a locker', note: "there's more where the water falls", me: 'It was wrapped round a diamond. A real one!' },
  poem: { title: 'Poem in an old tin', note: POEM.join('\n'), me: 'A poem, under a bunk. Signed T. Finch. What stars?' },
  finch: { title: 'The last note', note: LAST_NOTE, me: 'Thank you, Private Finch. I will leave plenty.' },
  boatready: { me: "Key, spark plug, fuel. The Boat runs! It coughs, it smokes, it leaks a bit. I love it." },
  allballs: { me: 'I popped every last beach ball. The shaking worked the bolts out of the gun, so it lifts right off its stand. Now, where did I leave the Jeep?' },
  gunjeep: { me: 'The gun fits on the Jeep. It fires all the way round, and it rains beach balls wherever I go. Best. Jeep. Ever.' },
  tube: { me: 'The Colonel had a secret door! Behind the bookcase. Now I know why he came back with sand on his boots.' },
  launch: { me: 'There is a yellow submarine down there! But the launch sequence circuits are damaged, and need to be repaired first. A fat yellow cable goes from it up through the ceiling.' },
  fuses: { me: 'I put the circuit boards back in the wall and got the levers right, and three fuses lit up. Something is humming. I wonder what I have just switched on.' },
  sub: { me: 'A real submarine, and it WORKS. A big lever for up and down, and dials for lights, sonar and sandwiches. The Navy thinks of everything. I wonder if I could go right round the island?' },
  beneath: { me: 'I took the submarine in through the sea cave UNDER the water. The lagoon has a hole in the bottom, and it goes on down, under the Mountain. Something is glowing in there.' },
  base: { me: 'The sea cave is a secret submarine base! There is a jetty, a control room, a map room, and a big pair of steel doors that says BISCUIT STORE. Nobody needs a door that thick for biscuits.' },
  barnacle: { me: 'It was never biscuits. There was a whole submarine behind those doors, sitting on railway tracks. She is called the Barnacle, and now there are two.' },
  arm: { me: 'I bolted a grapple arm on the front of the submarine. Now I can pick things up off the bottom of the sea, and drop them on a jetty.' },
  salvage: { me: 'Three gold bars, a pick axe, a diving suit and a bell. The whole sea bed, tidied up. If anybody asks, I am a salvage company.' },
  bike: { me: 'There was a motorbike under a sheet at the back of the Hangar! Somebody has had the wheels, the engine and the key off it. They cannot have gone far.' },
  bikeready: { me: 'Wheels on, engine in, key turned. BRRRRM! It is quick, it is skinny, and I think it would go right to the top of the Mountain.' },
  voyage: { me: 'I have seen everything there is to see down there. The shark says hello. So does the squid, ten times.' },
  jeepready: { me: 'The Jeep started first time. The horn sounds like a goose.' },
  bridgeready: { me: 'Planks down, Bridge fixed. I drove across with my eyes nearly open.' },
  mine: { me: "There's a tunnel behind the waterfall! Somebody dug this a very long time ago." },
  cavern: { me: 'I drove an ore cart through a wall. Behind it, the whole cave sparkles. These are DIAMONDS.' },
  cave: { me: 'A cave in the cliff, big enough for a ship. I could only have found it from the sea.' },
  through: { me: 'The sea cave goes all the way up to the mine. I have now climbed a mountain from the inside.' },
  below: { me: "There's a secret army bunker under the Outpost. I'm not writing down what's in it. It's SECRET." },
  cavemap: { title: 'Old map from the safe', note: "MY BEST FIND. Too big for my pockets, so I have shut it in. Push the rock that looks like a nose. J.H. 1867\n\nUnderneath, in pencil: We never did find the right rock. Whoever opens this safe is cleverer than us. Take the map and have a go! The Colonel", me: "It's a map of a diamond mine behind a waterfall. There's a room on it where there should only be wall." },
  giant: { me: "I pushed a rock on the nose, and the wall sank into the floor. Behind it was the biggest diamond in the WORLD. It won't fit in my backpack. I'll have to carry it, all the way back." },
  party: { me: "There's a beach party on the south beach. Music, drinks, volleyball. Nobody here. Am I early?" },
  lever: { me: 'I pulled a lever in a bunker. It rained beach balls. I have no further questions.' },
  chute: { me: 'A parachute! Folded by somebody careful, I hope. It only works from somewhere very high, and I would have to jump.' },
  jump: { me: 'I jumped off the top of the Mountain. On purpose! The parachute only works once, though.' },
  river: { me: 'The Life Raft goes down waterfalls. I screamed the whole way. Again!' },
  ruby: { me: 'I brought up a ruby from behind the underwater volcano. It is as big as my head, and it is warm. Somebody cut it into a very exact shape. As if it FITS something.' },
  door: { me: 'Halfway up the tunnel from the submarine base to the mine, one bit of wall is much too smooth. It has a hole in it, cut like a huge jewel, with red dust inside. Something lives there. Something red. The sort of thing that rolls to the bottom of the sea.' },
  slab: { me: 'The ruby was a KEY. The biggest, reddest key in the world. I put it in the hole and the whole rock slid away.' },
  portal: { me: 'A secret room, with a glowing ring in it! Beside it is a board with three buttons: Luke\'s Island, Dragon Island and Wolf Island. Only one stays in at a time. I am going to press one. Obviously I am.' },
  towest: { title: 'Dragon Island', me: 'I walked through the ring and came out in a cave on another island! Way off to the west. There is a map: a volcano, a castle, and something in the north that somebody has drawn with wings. To go home I only have to walk back through the ring.' },
  tonorth: { title: 'Wolf Island', me: 'I walked through the ring and came out in a garden shed, on an island far to the north. There is a map on the wall, with a shipwreck, a waterfall and a separate island for wolves. The ring in the shed goes home again.' },
  dragon: { me: 'There is a dragon. A REAL one. She keeps counting her eggs and sighing. One is missing. If I were a king with a castle and no manners, I know where I would have put it.' },
  egg: { me: 'The egg was in the castle, next to the throne. The dragon has it back, and now she lets me climb up between her wings.' },
  flight: { me: 'I rode a dragon. Right round the island, over the volcano and past the castle. I am never going to be able to explain this to anybody.' },
  camp: { title: 'Note at the camp', note: 'Day 9. Marshmallows gone. Dragon very polite, but sad. The king up at the castle took one of her eggs for his breakfast, then found that it would not crack.', me: 'So THAT is where it went.' },
  nogo: { title: 'Sign on the fence', note: 'NO GO ZONE\nBy order of the gnomes', me: 'They are only garden gnomes. They cannot move. ...That one was facing the other way.' },
  hut: { title: 'Note in the hut', note: 'Gone home by ring. Planes would not start. The little boat at the jetty is yours, if you bail it out. Say hello to the serpent. He is shy.', me: 'What serpent?' },
  serpent: { me: 'There is a sea serpent off the south coast. He is as long as a bus and he has the kindest face. We waved.' },
  islet: { me: 'One tiny island. One palm tree. One scarecrow, fishing. I have so many questions.' },
  westpeak: { me: 'The top of Dragon Island! I can see everything. The castle looks like a toy.' },
  wolf: { me: 'The wolves on the north island are as big as horses, and they let me ride. We went so fast that my ears bent. They can swim, too.' },
  ship: { me: 'A cargo ship, stuck on the beach, with a hole in her side as big as a cow. If I had some good timber I could mend that. The wood is on the other side of the island.' },
  scuba: { me: 'There was real SCUBA GEAR on the cargo ship: a mask, flippers and a tank. When I am in the water I can put it on, and stay under for ten whole minutes. I wonder what is at the bottom of that lake.' },
  diving: { me: 'I can breathe under water! I sound like a kettle. There is air for ten minutes, and the tank fills itself when I come up to the top.' },
  stream: { me: 'The lake on Wolf Island has a plug hole. An underground stream runs from the bottom of the lake, right under the hill, to the sea beside the cargo ship. There are carvings of wolves down there. Somebody hid things here, and I should look in all the corners.' },
  whistle: { me: 'A silver whistle, hidden in a side tunnel under the lake. When I blow it I hear nothing at all, so it must be for wolves. I shall try it back on dry land.' },
  collar: { me: 'There was a glowing collar in a chest, in the cave under the lake. It says: FOR THE LEADER OF THE PACK. It is much too big for me. It is just the right size for a wolf.' },
  called: { me: 'The whistle works. I blow, and a giant wolf comes galloping, wherever I am on Wolf Island. Best whistle ever.' },
  leader: { me: 'I put the collar on a wolf, and it glowed, and all the others bowed. Now she runs faster than the Jeep, and when I ride her THE WHOLE PACK runs with us. AWOOOO!' },
  shipmended: { me: 'I mended a SHIP. With a hammer. The engine woke up and the horn works, and every wolf on the island sang along.' },
  shiplog: { title: "Captain's log", note: 'Tuesday. Cargo: 900 garden gnomes and one ruby. Wednesday. Storm. Gnomes gone. Thursday. Ruby gone too, over the side, down by that hollow mountain. Friday. Hit a beach. Going fishing.', me: 'So that is where they all came from.' },
  fishing: { me: 'I have now caught three boots, a fish that did not want to be caught, and somebody else\'s hook. I love fishing.' },
  bunker: { me: 'Down the steps is a bunker UNDER the sea, with a window right along one side. The fish come and look at me. I think I am their television.' },
  chart: { title: 'Chart in the bunker', note: 'RING NETWORK\nM: inside the Mountain\nD: Dragon Island, in the cave\nW: Wolf Island, first shed\nPower: one large ruby. DO NOT LOSE THE RUBY.', me: 'They lost the ruby.' },
  ready: { me: 'All five parts are on. She looks like a plane again! Time to go home. Get fast on the water, then lift the nose.' },
};
export const NUDGES = [ // the first one that applies: [needed now, Luke's thought]
  [g => !g.visited('Outpost'), "I haven't looked around the Outpost properly yet."],
  [g => !g.visited('Airfield'), "There's an old Airfield on the Mainland. Airfields have plane parts."],
  [g => !g.found('battery') && !g.S.jeep.power, 'That Jeep only needs a battery. The Airfield huts might have a spare.'],
  [g => !g.S.jeep.power, 'I have a battery now, and the Jeep at the Outpost needs one.'],
  [g => !g.S.bridge && westOfRiver(g.S.jeep.x + 500, g.S.jeep.z + 650), "The Jeep can't cross the Bridge yet. There were planks by the Outpost workshop, and the Jeep has a winch."],
  [g => !g.found('key'), 'The Boat Key must hang in one of the Outpost buildings.'],
  [g => !g.found('plug'), "I haven't checked all the workbenches in the Hangars."],
  [g => !g.found('fuel'), 'There must be fuel in the shed near the Jetties.'],
  [g => !g.S.boat.ready, 'I have what the Boat needs. It is tied up at the Jetty.'],
  [g => !g.found('engine'), "There's an engine on a stand in a Hangar. The Jeep's winch could lift it."],
  [g => !g.found('radiator'), "The Outpost workshop looks like a place that mends radiators."],
  [g => !g.found('door'), 'One of the wrecks by the runway still has a good door.'],
  [g => !g.found('propeller'), 'I should have a look at the wreck low on the Mountain.'],
  [g => !g.found('wing'), 'The Jeep can get up the Hill, and there is a wreck up there with a good wing.'],
  [g => g.S.fitted.length < 5, 'I have found every part. The crane on the Jetty can swing big things from the Jeep onto the Boat.'],
  [() => true, 'She is ready to fly. Next stop: home. Unless I want one more look around.'],
];
export const ENDING = { page: 'Five parts, one leaky boat and a very old Jeep. She flies! Next stop: home. And a sandwich.', clue: 'I wonder where these came from…', airline: "LUKE'S AIRLINE", caption: 'First class only. Now boarding.', giant: 'P.S. The giant diamond had the window seat the whole way home.', credits: 'Map and story by Luke' };
// Time played, from the clock that only runs while playing. The timer on the screen ticks in minutes; the end tells it in full.
export const clock = t => { const m = Math.floor(t / 60), h = Math.floor(m / 60); return h ? `${h} h ${String(m % 60).padStart(2, '0')} min` : `${m} min`; };
export const timeTaken = t => { const s = Math.floor(t), say = (k, unit) => (k ? `${k} ${unit}${k === 1 ? '' : 's'}` : ''), all = [say(Math.floor(s / 3600), 'hour'), say(Math.floor(s / 60) % 60, 'minute'), say(s % 60, 'second')].filter(Boolean), last = all.pop() || '0 seconds'; return all.length ? `${all.join(', ')} and ${last}` : last; };
export const DRINKS = ['One coconut, please. Nobody? I will help myself.', 'It is orange, it has an umbrella in it, and it tastes of pineapple.', 'A sign says "Tab closed since 1944". I will risk it.', 'Ice! Where are they getting ICE?', 'That was my fourth. The seagull is judging me.'];
export const HEAP = ['A handful of stars!', 'And a few more. There is room next to my socks.', 'My backpack is starting to sparkle.', 'It clinks when I walk.', 'Leaving plenty for the next explorer.'];
export const ROCKS = ['It does not budge.', 'Nothing. This one looks more like a potato.', 'I push. The rock wins.', 'Nope. That is just a rock.', 'More of an ear, really. Nothing happens.'];
export const HELP = [
  ['Walk and look', 'WASD or arrows, and the mouse', 'Left thumb walks, right thumb looks'], ['Run', 'Hold Shift', 'Push the left thumb further out'],
  ['Jump', 'Space', 'Jump button'], ['Duck', 'Hold C', 'Duck button, on and off'], ['Everything else: pick up, get in, push, switch', 'E', 'The yellow button'],
  ['Scuba gear, in the water', 'E puts it on. W swims where you look, C goes down, Space comes up', 'The yellow button puts it on. Down and Up buttons', 'scuba'],
  ['Journal, map and menu', 'J, M and Esc', 'Buttons at the top'], ['Full screen', 'F11, or the button in the menu', 'The button with four corners, at the top. If it is not there, use Share, then Add to Home Screen'], ['Ladder', 'Walk into it. W up, S down', 'Walk into it. Push up, pull down'], ['Ledge', 'Walk along it. Only a jump takes you off', 'The same'],
  ['Life Raft', 'Walk into the sea or the river. Paddle to the bank to get out', 'The same'], ['Jeep and Boat', 'W go, S reverse, A and D steer', 'Left thumb goes, reverses and steers'],
  ['Plane', 'W and S speed, A and D turn, mouse lifts the nose', 'Left thumb: speed and turning. Right thumb lifts the nose'], ['Machine gun', 'Mouse aims, hold left button to fire', 'Right thumb aims, hold Fire'],
  ['Little submarine', 'W and S go, A and D steer, the mouse looks round. F pushes the lever down to dive, R pulls it up to rise. 1, 2 and 3 turn the dials. Stop beside any jetty to get out', 'Left thumb goes and steers. Slide the lever: up, stay or down. Tap a dial to turn it. Stop beside any jetty to get out', 'sub'], ['Motorbike', 'W go, S reverse, A and D steer, Shift for full speed', 'Left thumb goes and steers. Push it further out for full speed', 'bikeready'], ['Jeep with the gun on', 'W, A, S and D drive, the mouse aims, hold left button to fire', 'Left thumb drives, right thumb aims, hold Fire', 'gunjeep'],
]; // the last ones show up once their page is in the Journal
export const CATCHES = ['A boot! Size eleven.', 'Another boot. It does not match.', 'A FISH! A real one! It gives me a look, so I put it back.', 'A tin of fish. That feels like cheating.', 'Somebody else\'s hook. Somewhere, a fisherman is very excited.', 'A third boot. Who has THREE feet?', 'Something huge! It is... the island. I have hooked the island.'];
export const GNOMES = ['His hand is cold, and made of concrete. He has a very firm grip.', 'He says nothing. But he winked. I am nearly sure that he winked.', 'I counted them. Twenty-six. I counted them again. Twenty-seven.', 'Do not turn round. They are all looking at me. Hello, gnomes.'];
