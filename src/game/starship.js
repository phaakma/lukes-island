// Spoilers! The bracelet, the cave behind the waterfall, the star ship and its puzzles, and walking in space. No three.js.
import { clamp } from '../world/maths.js';
import { BITS, DISH, DOCK, FALL, ORDER, outside, regionAt, SIGNS, TETHER } from '../world/starship.js';

const OUT = 2.3, JET = [5, 9], REEL = 13, SONGS = [3, 4, 5], BEAT = 0.62; // metres in front of a ring; metres a second; how long each round of the star song is; seconds a note
export const LEAP = 1.55; // how much harder he jumps in the moon boots
export const jetting = g => g.S.mode === 'foot' && g.p.mode === 'jet';
export const wearing = (g, id) => g.has(id) && !!g.S.star.on[id];
export const leap = g => (wearing(g, 'moonboots') && (g.S.space === 'out' || !!g.sp().outdoor) ? LEAP : 1);

export function freshStar(g, put) {
  const { cosmic, ship, orbit } = g.rooms, S = ship.spots; put('bracelet', cosmic.spots.bracelet, 'cosmic'); put('crystal1', S.cell1, 'ship'); put('crystal2', S.cell2, 'ship'); put('crystal3', orbit.spots.cell3, 'orbit'); put('moonboots', S.boots, 'ship');
  return { on: {}, from: 'vault', song: false, cabin: false, power: 0, bits: [], dish: false };
}
export function setStar(g) { g.S.star = { ...freshStar(g, () => {}), ...g.S.star }; g.rooms.ship.cabin.off = g.S.star.cabin; g.song = null; g.keys = []; g.warp = 0; g.meteors = 0; g.reel = 0; g.jet = { vx: 0, vy: 0, vz: 0, puff: 0 }; g.wasZ = null; g.dance = 0; }
// Put on something from the backpack, or take it off again.
export function dress(g, id, on = true) {
  if (!g.has(id)) return; const was = g.S.star.on[id]; g.S.star.on[id] = on; g.S.quiet = 0; g.on('sound', on ? 'power' : 'click');
  if (id === 'bracelet') { if (on) g.page('worn'); g.say(on ? 'Click. It fits! It is warm, and it is humming the same note as the rings.' : was ? 'Off it comes. The humming stops.' : 'Into the backpack with it. I can put it on whenever I like.', 5); }
  else g.say(on ? 'Boing! I feel as light as a crisp.' : 'Ordinary boots again. Ordinary jumps, too.', 4);
}

// ---- through the waterfall ----
export function behindFalls(g) { // called every step on the north island
  const { p } = g, F = g.rooms.north.falls, was = g.wasZ; g.wasZ = p.z; if (was === null || was === undefined || !(p.z < was - 1e-4) || was - p.z > 2) return false;
  if (Math.abs(p.x - F.x) > 1.7 || p.z > F.lip + 1.3 || p.z < F.lip - 1.2 || p.y > F.bottom + 1.5) return false;
  if (g.S.mode === 'wolf') { if (!(g.far > 0)) { g.far = 8; g.say('The wolf puts its nose in the waterfall, and backs away. What is behind there? I will have to get off and look.', 6); } return false; }
  if (g.S.mode !== 'foot') return false; if (g.flying) { g.flying = false; } g.tank = 0; const first = !g.S.pages.includes('cosmic'); g.go('cosmic', 0, FALL.inZ, 0.5, 0); g.wasZ = null; g.on('sound', 'splash'); g.page('cosmic');
  g.say(first ? 'Brrr! Straight THROUGH the waterfall! And there is a cave behind it...' : 'Brrr! Back in the secret cave.', 5); return true;
}
export function cosmicWalk(g) { // and out again the same way
  const { p } = g; if (p.z < g.rooms.cosmic.spots.exit) return; const F = g.rooms.north.falls; g.go('north', F.x, F.lip + 3.4, F.bottom, Math.PI); g.wasZ = null; g.on('sound', 'splash');
}

// ---- the rings, when he has the bracelet on ----
export function toShip(g) {
  const s = g.S, P = g.rooms.ship.spots.portal, first = !s.pages.includes('starship'); s.star.from = s.space; s.quiet = 0; g.go('ship', P.x + Math.sin(P.yaw) * OUT, P.z + Math.cos(P.yaw) * OUT, P.y + 1, P.yaw + Math.PI); g.on('sound', 'portal'); g.on('sound', 'gem'); g.page('starship');
  g.say(first ? 'WHOOSH! That is not where the button said. Hang on... is that SPACE out there?' : 'Whoosh! Back on the star ship.', 6);
}
export function fromShip(g) {
  const s = g.S, space = g.rooms[s.star.from]?.spots.portal ? s.star.from : 'vault', P = g.rooms[space].spots.portal; s.quiet = 0; g.go(space, P.x + Math.sin(P.yaw) * OUT, P.z + Math.cos(P.yaw) * OUT, P.y + 1, P.yaw + Math.PI); g.on('sound', 'portal'); g.say('Whoosh! Right back where I was. My ears popped.', 4);
}

// ---- what is within reach ----
const pick = (g, key, list) => { const n = g.S.seen[key] || 0; g.S.seen[key] = n + 1; return list[n % list.length]; };
const NAMES = { sun: 'the sun', moon: 'the moon', comet: 'the comet', star: 'the star' };
export function cosmicThings(g, add) {
  const S = g.rooms.cosmic.spots, say = (a, b = 5) => g.say(a, b), worn = !!g.S.items.bracelet.moved;
  add('words', S.words, 0.6, 'Read the stone', () => { g.page('words'); say('"Wear the star, and every ring opens on the sky." Whoever wrote that had very neat handwriting.', 6); });
  const text = ['A ship, with people waving at it. It is over three islands. OUR three islands!', worn ? 'Somebody walks into a ring, with a star on their wrist. Now where have I seen that?' : 'Somebody is walking into a ring. There is a star on their wrist, and stars all around.', 'Four signs in a row: comet, sun, star, moon. It looks important. I will write that down.', 'Planets, and dots, and lines. It is a map. I think we are the small one.'];
  S.paintings.forEach((q, i) => add('painting' + i, q, 1.4, 'Look at the painting', () => { if (i === 2) g.page('signs'); g.on('sound', 'echo'); say(text[i], 6); }, { reach: 3 }));
}
export function shipThings(g, add) {
  const s = g.S, t = s.star, S = g.rooms.ship.spots, { p } = g, sound = n => g.on('sound', n), say = (a, b = 4) => g.say(a, b), power = t.power === 3, on = regionAt(p.x, p.z);
  S.beam.forEach(([x, y, z], i) => { const [a, b, c, name, yaw] = S.beam[(i + 1) % S.beam.length]; if (Math.hypot(p.x - x, p.z - z) < 1.6) add('beam' + i, [x, y + 0.9, z], 0.8, `Beam to ${name}`, () => { sound('portal'); s.quiet = 0; g.go('ship', a, c, b + 0.5, yaw); say(pick(g, 'beam', ['Fzzzzip! All of me is here. I counted.', 'Fzzzzip! It tickles.', 'Fzzzzip! I arrived before my socks did.']), 3); }); });
  add('robot', S.robot, 0.8, 'Talk to the robot', () => { sound('squeak'); g.page('robot'); g.dance = 2; say(power ? pick(g, 'botdone', ['"BEEP. CAPTAIN LUKE. THE CHAIR IS YOURS. IT IS ON THE BRIDGE."', '"BEEP. BEST CAPTAIN IN 300 YEARS. ALSO THE ONLY ONE."', '"BEEP. DO YOU WANT TO SEE MY DANCE?" It dances. It is all elbows.']) : pick(g, 'bot', ['"BEEP. HELLO. I AM BOLT. THE ENGINE HAS STOPPED. IT WANTS THREE CRYSTALS."', '"BEEP. ONE CRYSTAL FLOATS WHERE NOTHING IS HEAVY. PAST THE GARDEN."', '"BEEP. ONE CRYSTAL COMES OUT WHEN YOU SING. IN THE MUSIC ROOM."', '"BEEP. ONE CRYSTAL FELL OUTSIDE. I LOOKED FOR IT. THEN I FELL OUTSIDE."', '"BEEP. THE CAPTAIN LOCKED THE CABIN WITH FOUR OLD SIGNS. THEY ARE PAINTED IN A CAVE."']), 6); });
  add('holo', S.holo, 1.7, 'Look at the glowing islands', () => { g.page('holo'); say('Three tiny islands made of light. There is a tiny me on one of them. No, that is a crumb.', 5); });
  // the music room
  if (!t.song) { const G = g.song; S.pads.forEach((q, i) => add('pad' + i, q, 0.4, `Touch the ${['red', 'yellow', 'green', 'blue'][i]} light`, () => touch(g, i))); add('song', S.song, 0.5, G ? 'Hear the star song again' : 'Play the star song', () => { const round = G?.round || 0; sing(g, round); g.page('song'); say(round ? 'Listen...' : 'It sings, and the lights join in. I think I have to copy it.', 3); }); }
  add('jars', S.jars, 1.3, 'Smell the jars', () => { sound('fizz'); say(pick(g, 'jars', ['Strawberries, and thunder.', 'My gran\'s house. How?', 'Do not smell the green one. I smelled the green one.'])); });
  // galley
  add('food', S.food, 0.8, 'Press the food button', () => { sound('munch'); say(pick(g, 'food', ['Ping! A cheese sandwich. It knew.', 'Ping! A cheese sandwich, but blue.', 'Ping! Soup, in the shape of a cube.', 'Ping! One pea. It is a very good pea.', 'Ping! A whole roast dinner in a biscuit. I love space.'])); });
  add('loo', S.loo, 0.5, 'Use the space toilet', () => { sound('whistle'); say(pick(g, 'loo', ['WHOOOOSH. Nobody told me it was THAT strong.', 'It says: THANK YOU, PLEASE COME AGAIN.', 'I am only going to look at it, from here.'])); });
  // garden
  add('blorp', S.blorp, 0.9, 'Say hello to the blob', () => { sound('squeak'); g.dance = 3; g.page('blorp'); say(pick(g, 'blorp', ['"Blorp," it says. It has three eyes, and all of them like me.', 'I tickle it. It turns pink, then yellow, then a sort of tartan.', '"Blorp blorp." I think that was a joke. I laugh anyway.', 'It has eaten my shoelace. It gives it back, plaited.']), 5); });
  add('stowaway', S.gnome, 0.5, 'Look behind the flowers', () => { sound('squeak'); g.page('stowaway'); say(pick(g, 'stow', ['A GNOME! In SPACE! He looks very pleased with himself.', 'He has not moved. But he is wearing sunglasses now.', 'I salute. He does not salute back. He is on holiday.']), 5); });
  // the captain's door and cabin
  if (!t.cabin) { const [x, y, z] = S.lock; SIGNS.forEach((n, i) => add('sign-' + n, [x, y + 0.36 - i * 0.24, z], 0.3, `Press ${NAMES[n]}`, () => press(g, i), { up: true })); }
  add('caplog', S.caplog, 0.8, "Read the captain's log", () => { g.page('caplog'); g.on('note', { page: 'caplog' }); });
  add('teddy', S.teddy, 0.6, 'Hug the teddy', () => { sound('squeak'); say(pick(g, 'teddy', ['A star captain with a teddy. I like this captain.', 'His name is on his foot: SIR BUTTONS.'])); });
  add('pods', S.pod, 2, 'Try the bed', () => { sound('fizz'); say(pick(g, 'pods', ['It floats me a little way up. Best bed EVER. Five more minutes...', 'It sings to you in whale. Zzzz... no! Things to do!'])); });
  // bridge
  add('chair', S.chair, 0.9, power ? 'Make it so: light speed!' : "Sit in the captain's chair", () => { if (!power) { sound('click'); return say('It squeaks. "ENGINE ASLEEP," says the screen. "PLEASE BRING CRYSTALS."', 5); } if (g.warp > 0) return; g.warp = 11; s.quiet = 0; sound('takeoff'); g.page('warp'); say('Light speed! Once round the galaxy, please, and home in time for tea!', 5); });
  add('radio', S.radio, 1, 'Use the radio', () => { sound('tick'); if (!t.dish) return say('Shhhhhhh. Just hiss. There is a picture of a dish on it, with a red cross.', 5); g.page('radio'); say(pick(g, 'spaceradio', ['"Hello Luke! This is the Moon. Could you turn your light down?"', '"Your pizza is 400 years away. Sorry about the wait."', '"...and at number one, for the ten thousandth week: Whale Song."', '"Is that the ship? It is me, the captain. Did you water the plants?"']), 6); });
  add('knob', S.redknob, 1, 'Press the big red button', () => { sound('toot'); g.meteors = 9; s.seen.meteors = 1; say(pick(g, 'red', ['PARP. Then... oh, LOOK. Shooting stars!', 'PARP! More shooting stars! It never gets old.']), 5); });
  // the big view
  add('telescope', S.telescope, 0.7, 'Look through the telescope', () => { sound('tick'); g.page('bigview'); say(pick(g, 'scope', ["Luke's Island! I can see my Jeep. It is parked very badly.", 'Dragon Island. She is asleep. Every snore is a tiny cloud.', 'Wolf Island. They are howling at the moon. No: at ME.', 'The sea. Is that a sock? It IS a sock.', 'The beach party. They have started without me!']), 5); });
  add('bench', S.bench, 0.9, 'Sit and look', () => say(pick(g, 'bench', ['Everything I know is down there. It all fits under my boot.', 'So quiet. You can almost hear the clouds go by.', 'If I dropped a sandwich, how long would it take?']), 5));
  // down below
  S.sockets.forEach((q, i) => { if (i >= t.power) add('socket' + i, q, 0.5, ['crystal1', 'crystal2', 'crystal3'].some(g.has) ? 'Put in a crystal' : 'Look at the empty hole', () => fit(g)); });
  if (on === 'airlock' || on === 'lockdoor') { add('suit', S.suit, 0.9, g.suit ? 'Take the space suit off' : 'Put on the space suit', () => { g.suit = !g.suit; sound(g.suit ? 'hatch' : 'stow'); g.page('suit'); say(g.suit ? 'Helmet, boots, jet pack, and a line so I cannot get lost. Hello, my name is Space Luke.' : 'Off with the suit. My hair is all squashed.', 5); });
    add('spacehatch', S.hatch, 1.2, 'Open the outer door', () => { if (!g.suit) { sound('click'); return say('Not without a suit! My sandwiches would freeze. And me.'); } if (s.hand && s.hand !== 'ball') return say('I need both hands out there. I will put this down first.'); s.hand = null; launch(g); }, { reach: 1.8 }); }
}
function touch(g, i) {
  const G = g.song, t = g.S.star; g.lit = { i, t: 0.35 }; g.on('sound', 'tone' + i); if (!G) return; if (G.show >= 0) return; g.S.quiet = 0;
  if (G.list[G.at] !== i) { G.at = 0; G.show = 0; G.wait = 1.1; g.on('sound', 'slide'); return g.say('Bzzt. Not quite. Here it comes again...', 3); }
  G.at++; if (G.at < G.list.length) return;
  if (G.round < SONGS.length - 1) { g.say(['Yes! Now a longer bit.', 'Yes! One more, and it is a long one.'][G.round], 3); return sing(g, G.round + 1, 1.3); }
  g.song = null; t.song = true; g.on('sound', 'fanfare'); g.page('sung'); g.say('THAT IS IT! The whole room sings, and the glass slides off the crystal.', 5);
}
function sing(g, round, wait = 0.5) { let n = Math.floor(g.S.t * 7 + round * 13); const list = []; for (let i = 0; i < SONGS[round]; i++) { n = (n * 1103515245 + 12345) & 0x7fffffff; let k = (n >> 8) % 4; if (k === list.at(-1)) k = (k + 1) % 4; list.push(k); } g.song = { round, list, at: 0, show: 0, wait }; }
function press(g, i) {
  const t = g.S.star; g.S.quiet = 0; g.on('sound', 'tone' + i); g.keys.push(i); const n = g.keys.length; if (n < 4) return; const ok = g.keys.every((k, q) => k === ORDER[q]); g.keys = [];
  if (!ok) { g.on('sound', 'slide'); g.page('lockpad'); return g.say('Bzzt. The door sticks out its tongue. The old signs, in the old order... Where did I see them?', 5); }
  t.cabin = true; g.rooms.ship.cabin.off = true; g.on('sound', 'fanfare'); g.on('sound', 'hatch'); g.page('cabin'); g.say('Comet, sun, star, moon. Swish! The captain left the light on.', 5);
}
function fit(g) {
  const s = g.S, t = s.star, id = ['crystal1', 'crystal2', 'crystal3'].find(g.has); if (!id) return g.say(`It wants a crystal. ${3 - t.power} more to go.`, 4); s.items[id].at = 'used'; t.power++; s.quiet = 0; g.on('sound', 'fit'); g.on('sound', 'power');
  if (t.power < 3) return g.say(t.power === 1 ? 'Click. A deep, sleepy hum. Two more!' : 'Click. The floor is purring. ONE more!', 4);
  g.on('sound', 'fanfare'); g.on('sound', 'engine'); g.meteors = 14; g.page('captain'); g.say('CLICK. WHOOOOM! Every light comes on. "BEEP," says Bolt. "THE SHIP IS YOURS, CAPTAIN LUKE."', 7);
}

// ---- walking in space ----
export function launch(g) {
  g.flying = false;
  g.go('orbit', DOCK.x, DOCK.z, 0, DOCK.yaw); Object.assign(g.p, { x: DOCK.x - 1.5, y: DOCK.y, z: DOCK.z, mode: 'jet', on: false, vy: 0, bit: null, back: null, slide: 0, duck: false }); g.jet = { vx: -1.2, vy: 0, vz: 0, puff: 0 }; g.reel = 0; g.on('sound', 'fizz'); const first = !g.S.pages.includes('spacewalk'); g.page('spacewalk');
  g.say(first ? 'Whoa. WHOA. I am in SPACE. There is no down! Oh. THERE is down. It is a long way down.' : 'Out I go. Hello again, everything.', 6);
}
export function aboard(g) { const [x, z] = g.rooms.ship.spots.lock0; g.go('ship', x, z, -3.5, -Math.PI / 2); g.reel = 0; g.on('sound', 'hatch'); }
export const airlock = g => { const [x, z] = g.rooms.ship.spots.lock0; return { space: 'ship', p: [x, z, -4] }; }; // where a game saved out there starts
export function orbitThings(g, add) {
  const S = g.rooms.orbit.spots, { p } = g, s = g.S, t = s.star, say = (a, b = 4) => g.say(a, b), self = [p.x, p.y + 0.8, p.z], high = (q, r) => [q[0], clamp(p.y + 0.8, q[1] - r, q[1] + r), q[2]]; // things out here are as tall as they are wide
  add('dock', high(S.dock, 2.5), 2, 'Go back inside', () => { aboard(g); say('Hissss. Clunk. It is very noisy in here, after that.'); }, { reach: 3 });
  if (!t.dish) add('dish', high(S.dish, 2), 1.6, 'Straighten the dish', () => { t.dish = true; s.quiet = 0; g.on('sound', 'hammer'); g.page('dish'); say('Bonk, bonk, twist. Straight as a ruler! Now the radio on the bridge might work.', 5); }, { reach: 2.6 });
  add('duck', high(S.duck, 1), 0.6, 'Squeak the duck', () => { g.on('sound', 'squeak'); s.seen.duck = (s.seen.duck || 0) + 1; g.page('duck'); say(pick(g, 'duck2', ['A rubber duck. In space. It squeaks, and nobody can hear it.', 'Squeak. It spins round and round. So do I.']), 5); }, { reach: 2.4 });
  add('bubble', high(S.bubble, 4), 1, 'Wave at the window', () => { g.on('sound', 'squeak'); say(pick(g, 'bub', ['Bolt waves back with both arms. Then a third arm. Where was he keeping THAT?', 'I press my nose on the glass. My helmet, I mean. Bonk.'])); }, { reach: 3 });
  add('reel', self, 0, g.reel > 0 ? 'Stop the winch' : 'Reel me in', () => { g.reel = g.reel > 0 ? 0 : 16; g.on('sound', 'winch'); if (g.reel) say('Whirrrrr! Home, please.', 2); }, { last: true });
}
export function jetStep(g, i, dt) {
  const { p, view, jet: v } = g, sn = Math.sin(view.yaw), c = Math.cos(view.yaw), flat = Math.cos(view.pitch), speed = JET[i.run ? 1 : 0], old = [p.x, p.y, p.z];
  let dx = -sn * flat * i.fwd + c * i.side, dy = Math.sin(view.pitch) * i.fwd + (i.rise || i.jump ? 1 : 0) - (i.sink ? 1 : 0), dz = -c * flat * i.fwd - sn * i.side; const push = Math.hypot(dx, dy, dz), n = Math.max(1, push);
  if (g.reel > 0) { // the winch pulls him in, and he slides round the ship on the way
    g.reel -= dt; const a = DOCK.x - p.x, b = DOCK.y - p.y, e = DOCK.z - p.z, d = Math.hypot(a, b, e); if (d < 1.6 || g.reel <= 0) { aboard(g); return g.say('Clunk! Reeled in like a fish.', 3); } const k = Math.min(1, dt * 3), q = Math.min(REEL, d * 1.5 + 2); v.vx += (a / d * q - v.vx) * k; v.vy += (b / d * q - v.vy) * k; v.vz += (e / d * q - v.vz) * k;
  } else { const k = Math.min(1, dt * (push > 0.05 ? 1.7 : 0.55)); v.vx += (dx / n * speed - v.vx) * k; v.vy += (dy / n * speed - v.vy) * k; v.vz += (dz / n * speed - v.vz) * k; } // he drifts on a little, but the jets always stop him
  let x = p.x + v.vx * dt, y = p.y + v.vy * dt, z = p.z + v.vz * dt; [x, y, z] = outside(x, y + 0.9, z); y -= 0.9;
  const a = x - DOCK.x, b = y - DOCK.y, e = z - DOCK.z, d = Math.hypot(a, b, e); if (d > TETHER) { x = DOCK.x + a / d * TETHER; y = DOCK.y + b / d * TETHER; z = DOCK.z + e / d * TETHER; const out = (v.vx * a + v.vy * b + v.vz * e) / d; if (out > 0) { v.vx -= a / d * out * 1.3; v.vy -= b / d * out * 1.3; v.vz -= e / d * out * 1.3; } if (!(g.far > 0)) { g.far = 7; g.on('sound', 'bump'); g.say('Twang! That is all the line there is. Good old line.', 3); } }
  Object.assign(p, { x, y, z, mode: 'jet', on: false, vy: 0 }); p.high = p.under = y; p.speed = Math.hypot(x - old[0], y - old[1], z - old[2]) / dt; if (dt) { v.vx = (x - old[0]) / dt; v.vy = (y - old[1]) / dt; v.vz = (z - old[2]) / dt; }
  v.puff = Math.max(0, v.puff - dt); if (push > 0.3 && !v.puff) { v.puff = 0.5; g.on('sound', 'jet'); } if (push > 0.3) g.S.did.jet = (g.S.did.jet || 0) + dt;
  BITS.forEach((q, i) => { const s = g.S.star; if (s.bits.includes(i) || Math.hypot(q[0] - x, q[1] - y - 1, q[2] - z) > 2.2) return; s.bits.push(i); g.S.quiet = 0; g.on('sound', 'gem'); const left = BITS.length - s.bits.length; if (left) return g.say(left === BITS.length - 1 ? 'A bit of star! It is fizzing in my glove. I can see more of them.' : `Got one! ${left} more bit${left === 1 ? '' : 's'} of star to catch.`, 3); g.on('sound', 'fanfare'); g.meteors = 14; g.page('stardust'); g.say('ALL the star bits! They jump out of my glove, and join up, and... wow.', 6); });
}

// ---- every step ----
export function starStep(g, dt) {
  const s = g.S; if (s.space === 'north') behindFalls(g); else g.wasZ = null; g.warp = Math.max(0, (g.warp || 0) - dt); g.meteors = Math.max(0, (g.meteors || 0) - dt); g.dance = Math.max(0, (g.dance || 0) - dt); if (g.lit) { g.lit.t -= dt; if (g.lit.t <= 0) g.lit = null; }
  if (s.space !== 'ship' && s.space !== 'orbit') { g.suit = false; g.song = null; return; } if (s.space !== 'ship') return; const on = regionAt(g.p.x, g.p.z), G = g.song; if (g.suit && on && on !== 'airlock' && on !== 'lockdoor') { g.suit = false; g.on('sound', 'stow'); g.say('The suit goes back on its hook. Ship rules.', 3); }
  if (on === 'bubble' && !s.pages.includes('view')) { g.page('view'); g.say('Oh WOW. There they are. All of them. I can cover my whole island with my thumb!', 6); } if (on === 'gym' && !s.pages.includes('gym')) { g.page('gym'); g.say('I weigh about as much as a sandwich. BOING!', 4); }
  if (G && G.show >= 0) { G.wait -= dt; if (G.wait <= 0) { if (G.show >= G.list.length) { G.show = -1; return; } const i = G.list[G.show++]; G.wait = BEAT; g.lit = { i, t: BEAT * 0.7 }; g.on('sound', 'tone' + i); } }
}
