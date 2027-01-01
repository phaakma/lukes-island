// Spoilers! The far islands: the ruby, the door in the tunnel, the rings, and everything there is to do when you get there. No three.js.
import { clamp } from '../world/maths.js';
import { EDGE } from '../world/isles.js';
import { SLAB } from '../world/rooms.js';
import { U, V, X, Z } from '../world/world.js';
import { place, rescue, step } from '../player.js';
import { drive, hitsWall, wrap } from './vehicles.js';
import { CATCHES, GNOMES } from './text.js';
import { cosmicThings, cosmicWalk, fromShip, orbitThings, shipThings, toShip, wearing } from './starship.js';
import { LEADER, packStep, packThings } from './pack.js';
import { freshGlass, glassStep, glassThings, setGlass } from './glass.js';

export const ISLE_AREAS = { // name, how near, places: in the metres of each map
  west: [['Dragon', 50, [[368, 222]]], ['Fort', 34, [[476, 272]]], ['Camp', 30, [[385, 485]]], ['Rope bridge', 26, [[508, 547]]], ['Volcano', 62, [[380, 590]]], ['Cave', 26, [[487, 695]]], ['Castle', 52, [[215, 805]]], ['High Mountain', 46, [[672, 768], [702, 750]]], ['Gnomes', 32, [[712, 636]]], ['Old airfield', 52, [[612, 921]]], ['Hut', 26, [[537, 962]]], ['Landing', 22, [[449, 988]]], ['Tiny island', 18, [[715, 908]]]],
  north: [['Wolves', 48, [[598, 152], [652, 176], [606, 212]]], ['Fishing', 26, [[352, 482]]], ['Forest', 40, [[485, 476]]], ['Waterfall', 32, [[251, 600]]], ['Ship', 42, [[258, 710]]], ['Bunker', 20, [[512, 555]]], ['First shed', 16, [[383, 800]]], ['Second shed', 18, [[463, 818]]], ['Well', 16, [[379, 860]]]],
  glass: [['Library', 32, [[611, 755]]], ['Flower garden', 22, [[240, 836]]], ['Junkyard', 24, [[776, 459]]], ['Ring stop', 14, [[455, 602]]], ['Hill', 22, [[530, 530]]]],
};
export const ISLES = ['west', 'north', 'glass'], NAMES = { home: "Luke's Island", west: 'Dragon Island', north: 'Wolf Island', glass: 'Glass Island' };
const HERE = { vault: 'home', west: 'west', north: 'north', glass: 'glass' }, BUTTONS = [['home', 1.34], ['west', 1.145], ['north', 0.95], ['glass', 0.755]]; // the board beside every ring
const FIRST = { west: 'Warm rock, and a smell of matches. Somebody left a map here!', north: 'Whoosh! A garden shed. And somebody has left a map on the wall.', glass: 'Whoosh! A bus stop made of glass. And somebody has left a map on the seat.' }; // what he says the first time
const GLASSY = { Library: 'glasslib', Junkyard: 'junkyard' }; // pages for finding a place
const DINGHY = 9, GALLOP = 2.1, RING = 1.35, OUT = 2.3;

export function freshIsles(g, put) { // the parts of a new game that belong to the islands
  const { west, north } = g.rooms, D = west.spots.dinghy;
  put('timber', north.spots.wood, 'north'); put('rod', north.spots.rod, 'north'); put('dragonegg', west.spots.lostegg, 'west'); put('scuba', north.spots.scuba, 'north'); put('whistle', g.rooms.stream.spots.whistle, 'stream'); put('collar', g.rooms.stream.spots.collar, 'stream');
  return { ...freshGlass(g, put), ruby: false, portal: 'west', egg: false, ship: false, fire: false, collar: null, wolf: 0, wolves: north.spots.wolves.map(([x, y, z], i) => ({ x, y, z, yaw: 2.4 - i })), dinghy: { x: D.x, z: D.z, yaw: D.yaw, v: 0 } };
}
export function setIsles(g) { // make the islands agree with the state
  const s = g.S, { west, north, sea } = g.rooms; sea.slab.off = s.ruby; g.slab = g.roar = g.fish = 0; g.flight = g.called = null; g.side = 0; g.tank = 0; for (const v of s.wolves) v.v = 0;
  north.folk[north.spots.patch].hidden = north.folk[north.spots.shipsmoke].hidden = !s.ship; west.folk.find(f => f.kind === 'campfire').lit = s.fire; setGlass(g);
}

// ---- what is within reach ----
const pick = (g, key, list) => { const n = g.S.seen[key] || 0; g.S.seen[key] = n + 1; return list[n % list.length]; };
function ringThings(g, add) {
  const s = g.S, here = HERE[s.space], P = g.sp().spots.portal, [x, y, z] = P.panel;
  for (const [id, up] of BUTTONS) if (s.portal !== id) add('button-' + id, [x, y + up, z], 0.3, `Press the ${NAMES[id]} button`, () => {
    s.portal = id; s.quiet = 0; g.on('sound', 'click'); if (id === here) return g.say('Click. The ring goes dark. I am here already.'); g.on('sound', 'power'); g.say(`Click. The ring hums. Next stop: ${NAMES[id]}.`, 4);
  }, { up: true });
}
export function isleThings(g, t) {
  const s = g.S, { rooms } = g, hand = s.hand, sound = n => g.on('sound', n), say = (text, secs = 4) => g.say(text, secs), add = (id, [x, y, z], r, label, run, extra) => t.push({ id, x, y, z, r, label, run, ...extra });
  if (s.space === 'sea') {
    if (!s.ruby) add('slab', rooms.sea.spots.slab, 0.9, hand === 'ruby' ? 'Put the ruby in the hole' : 'Look at the smooth rock', () => {
      s.quiet = 0; if (hand !== 'ruby') { g.page('door'); return say('This rock is too smooth. There is a hole in it, cut like a huge jewel, with red dust in it.', 6); }
      s.hand = null; s.items.ruby.at = 'used'; s.ruby = true; g.slab = SLAB.seconds; sound('fit'); sound('grind'); g.page('slab'); say('Click. It fits! Rumble... the rock is moving. It was a DOOR!', 6);
    }); return;
  }
  if (HERE[s.space]) ringThings(g, add);
  if (s.space === 'west') westThings(g, add, sound, say); else if (s.space === 'north') northThings(g, add, sound, say); else if (s.space === 'glass') glassThings(g, add, sound, say); else if (s.space === 'bunker') bunkerThings(g, add, sound, say); else if (s.space === 'cosmic') cosmicThings(g, add); else if (s.space === 'ship') shipThings(g, add); else if (s.space === 'orbit') orbitThings(g, add);
}
function westThings(g, add, sound, say) {
  const s = g.S, S = g.rooms.west.spots, hand = s.hand;
  add('dragon', S.dragon, 4.6, hand === 'dragonegg' ? 'Give the egg back' : s.egg ? 'Climb on the dragon' : 'Say hello to the dragon', () => {
    s.quiet = 0; if (hand === 'dragonegg') { s.hand = null; s.items.dragonegg.at = 'used'; s.egg = true; roar(g); g.page('egg'); return say('The dragon sniffs it, purrs, and lowers a wing. I think she wants to give me a RIDE.', 6); }
    if (s.egg) { if (hand && hand !== 'ball') return say('I need both hands for holding on. I will put this down first.'); s.hand = null; return takeOff(g); }
    g.page('dragon'); roar(g); say('She opens one eye, and looks at her nests. She is counting. I think one egg is missing.', 6);
  }, { reach: 3.5 });
  S.babies.forEach((q, i) => add('baby' + i, q, 0.7, 'Tickle the baby dragon', () => { sound('squeak'); say(pick(g, 'baby', ['It sneezes. My eyebrows are warm now.', 'It rolls over. Its tummy is as hot as toast.', 'Hic! A tiny smoke ring.', 'It has chewed my bootlace. We are friends.'])); }));
  add('fire', S.fire, 0.9, s.fire ? 'Toast a marshmallow' : 'Light the campfire', () => { if (!s.fire) { s.fire = true; g.rooms.west.folk.find(f => f.kind === 'campfire').lit = true; sound('fizz'); return say('Crackle, crackle. That is better.'); } sound('munch'); say(pick(g, 'mallow', ['Golden brown. Perfect.', 'On fire. Also perfect.', 'I have now eaten six. Do not tell anybody.'])); });
  add('campnote', S.campnote, 0.8, 'Read the note', () => { g.page('camp'); g.on('note', { page: 'camp' }); });
  add('gate', S.gate, 1.2, 'Knock', () => { sound('bump'); say(pick(g, 'knock', ['Knock, knock. "Who is there?" says nobody.', 'The gate is open anyway. But it is polite to knock.'])); });
  add('throne', S.throne, 0.9, 'Sit on the throne', () => { sound('fanfare'); s.seen.king = 1; say('I am King Luke the First. My first law: more sandwiches.'); });
  add('crown', S.crown, 0.7, 'Try on the crown', () => { sound('gem'); say('It is made of very cold iron, and it comes right down to my nose.'); });
  add('cannon', S.cannon, 1, 'Fire the cannon', () => { const [x, y, z] = S.cannon, a = 0.6; const b = g.balls.add('west', x - Math.sin(a) * 2.2, y + 1.1, z - Math.cos(a) * 2.2, -Math.sin(a) * 26, 11, -Math.cos(a) * 26); b.tone = (s.seen.cannon = (s.seen.cannon || 0) + 1) % 5; sound('bang'); say('BOOM! It fires beach balls. Of course it does.'); });
  add('lookout', S.lookout, 0.9, 'Look out to sea', () => say('Sea, sea, sea, one dragon, sea.'));
  add('nogo', S.nogo, 0.7, 'Read the sign', () => { g.page('nogo'); g.on('note', { page: 'nogo' }); });
  add('gnomes', S.gnomes, 1, 'Shake hands with the chief gnome', () => { sound('squeak'); say(pick(g, 'gnome', GNOMES), 5); });
  S.planes.forEach((q, i) => add('old' + i, q, 2.2, 'Look at the old plane', () => say(['The tyres are flat, and there is a bird in the engine. The bird looks happy.', 'Somebody has painted a dragon on the nose. It is a very good likeness.'][i], 5)));
  add('hutnote', S.hutnote, 0.8, 'Read the note', () => { g.page('hut'); g.on('note', { page: 'hut' }); });
  add('dinghy', [s.dinghy.x, 1, s.dinghy.z], 1.6, 'Get in the little boat', () => { if (s.hand && s.hand !== 'ball') return say('There is no room for that and me. I will put it down first.'); s.hand = null; g.enter('dinghy'); }, { reach: 6 });
  add('castaway', S.islet, 1.4, 'Say hello', () => { sound('squeak'); g.page('islet'); say(pick(g, 'cast', ['"Hello!" No answer. It is a scarecrow. It has caught more fish than me.', 'He is a very good listener.'])); });
}
function northThings(g, add, sound, say) {
  const s = g.S, S = g.rooms.north.spots, hand = s.hand;
  packThings(g, add, sound, say);
  s.wolves.forEach((v, i) => add('wolf' + i, [v.x, v.y + 0.8, v.z], 1.1, g.has('collar') && s.collar === null ? 'Put the collar on the wolf' : i === s.collar ? 'Ride the leader of the pack' : 'Ride the wolf', () => {
    if (g.has('collar') && s.collar === null) { s.items.collar.at = 'used'; s.collar = i; s.quiet = 0; sound('gem'); sound('howl'); g.page('leader'); return say('Click. It glows! The other wolves are bowing. This one is the LEADER OF THE PACK.', 6); }
    if (hand && hand !== 'ball') return say('I need both hands for holding on to the fur. I will put this down first.'); s.hand = null; s.wolf = i; g.enter('wolf'); sound('howl'); g.page('wolf'); }, { reach: 2.4 }));
  if (!s.ship) add('hole', S.hole, 1.6, hand === 'timber' ? 'Mend the hole' : 'Look at the hole', () => {
    s.quiet = 0; if (hand !== 'timber') { g.page('ship'); return say('A hole as big as a cow. It wants some good timber. There was a wood on the map.', 5); }
    s.hand = null; s.items.timber.at = 'used'; s.ship = true; setShip(g); sound('hammer'); sound('horn'); g.page('shipmended'); say('Bang, bang, bang. Mended! And the old engine has woken up. TOOOOT!', 6);
  }, { reach: 3 });
  add('horn', S.horn, 0.7, 'Pull the horn', () => { sound(s.ship ? 'horn' : 'toot'); say(s.ship ? 'TOOOOOOT! Every wolf on the island is singing.' : 'Pfff. A spider falls out. There is no steam: she has a hole in her side.'); });
  add('wheel', S.wheel, 0.8, 'Turn the wheel', () => { sound('lever'); say(s.ship ? 'Left a bit. Right a bit. She floats, but she likes it here.' : 'Hard to port! The ship does not move. It is on a beach.'); });
  add('shiplog', S.shiplog, 0.8, "Read the captain's log", () => { g.page('shiplog'); g.on('note', { page: 'shiplog' }); });
  add('fishing', S.fishing, 1.6, g.has('rod') ? 'Cast a line' : 'Look at the fishing spot', () => { if (!g.has('rod')) return say('FISHING, says the sign. There are fish. There is no rod. There must be one in a shed.', 5); if (g.fish > 0) return; g.fish = 2.6; sound('throw'); say('Plop. Now, very quiet...', 2.4); });
  add('steps', S.steps, 1.3, 'Go down the steps', () => { const [x, , z] = g.rooms.bunker.spots.exit; g.go('bunker', x, z - 0.7, 0.5, 0); sound('hatch'); g.page('bunker'); });
  add('well', S.well, 1.1, 'Shout down the well', () => { sound('echo'); say(pick(g, 'well', ['"HELLO!" ... hello ... hello ... "Oi! I am trying to sleep!"', '"ECHO!" ... echo ... echo ... biscuit ...', '"WHO IS DOWN THERE?" ... nobody ... nobody ... go away ...']), 5); });
}
function bunkerThings(g, add, sound, say) {
  const s = g.S, S = g.rooms.bunker.spots;
  add('up', S.exit, 1.1, 'Go up the steps', () => { const [x, y, z] = g.rooms.north.spots.stepsout; g.go('north', x, z, y + 1, Math.PI); sound('hatch'); });
  add('window', S.window, 2.4, 'Wave at the fish', () => { sound('squeak'); say(pick(g, 'wave', ['A fish waves back. With what?', 'I am in the tank, and they have come to look at me.', 'One of them is pulling faces. So am I.'])); }, { reach: 2.4 });
  add('chart', S.chart, 1, 'Look at the chart', () => { g.page('chart'); g.on('note', { page: 'chart' }); });
  add('locker', S.locker, 0.6, 'Open the locker', () => { sound('click'); say(pick(g, 'locker', ['Forty-one left socks.', 'Still socks.', 'I took one. For luck.'])); });
  add('tins', S.tins, 0.9, 'Open a tin', () => { sound('munch'); say(pick(g, 'tins', ['Peaches! From 1943. A very good year for peaches.', 'Pudding. Probably.', 'The label says WOLF FOOD. It is not bad.'])); });
  add('radio', S.radio, 0.8, 'Try the radio', () => { sound('tick'); say(pick(g, 'radio', ['Crackle... "...and now, the weather. Wet. It is the sea."', 'Crackle... "...is that you, Finch? Bring the biscuits. Over."', 'Crackle... owooooo.']), 5); });
  add('scope', S.scope, 0.6, 'Look through the periscope', () => say('Waves, a wolf, more waves... and far, far away to the south, a mountain with a flat top. Home!', 5));
}
const roar = g => { g.roar = 2.4; g.on('sound', 'roar'); };
function setShip(g) { const { folk, spots: S } = g.rooms.north; folk[S.patch].hidden = folk[S.shipsmoke].hidden = false; }

// ---- walking about ----
// Called after every step on foot: the door, the rings, the lava, and the edge of the map.
export function isleWalk(g, old) {
  const s = g.S, { p, rooms } = g, go = g.go;
  if (s.space === 'sea') { if (s.ruby && !(g.slab > 0) && Math.abs(p.x - SLAB.x) < SLAB.wide / 2 && p.z > SLAB.in && p.z < SLAB.in + 2.5 && p.y > SLAB.y - 1) { go('vault', 0, 10.2, 1, 0); g.page('portal'); } return; }
  if (s.space === 'vault' && p.z > 11.2) return go('sea', SLAB.x, SLAB.z - 1.7, SLAB.y + 1, 0); if (s.space === 'cosmic') return cosmicWalk(g);
  const w = g.sp(), P = w.spots.portal;
  if (P) {
    const dx = p.x - P.x, dz = p.z - P.z, n = Math.sin(P.yaw), c = Math.cos(P.yaw), along = dx * n + dz * c, side = dx * c - dz * n;
    if (Math.abs(side) < RING && Math.abs(along) < 0.35 && Math.abs(p.y - P.y) < 1.5) { if (s.space === 'ship') return fromShip(g); if (wearing(g, 'bracelet')) return toShip(g); if (s.portal !== HERE[s.space]) return travel(g, s.portal); }
  }
  if (!w.outdoor) return;
  if (p.mode === 'afloat' && w.offshore(p.x, p.z) > EDGE) { p.x = old.x; p.z = old.z; if (!(g.far > 0)) { g.say('Just sea out there. It is much too far to paddle home.'); g.far = 6; } }
  const L = w.spots.lava; if (L && Math.hypot(p.x - L.x, p.z - L.z) < L.r + 1 && p.y < L.y + 0.7) { rescue(w, p); g.soft = 1; g.on('rescue'); g.on('sound', 'fizz'); g.say('Hot! Hot! HOT! My boots are smoking.', 4); }
}
export function travel(g, to) { // through the ring
  const s = g.S, space = to === 'home' ? 'vault' : to, P = g.rooms[space].spots.portal, first = to !== 'home' && !s.seen['map' + to]; s.portal = 'home'; s.quiet = 0;
  g.go(space, P.x + Math.sin(P.yaw) * OUT, P.z + Math.cos(P.yaw) * OUT, P.y + 1, P.yaw + Math.PI); g.on('sound', 'portal');
  if (first) { s.seen['map' + to] = 1; g.page('to' + to); g.say(FIRST[to], 6); } else g.say(to === 'home' ? 'Whoosh! Back inside the Mountain.' : `Whoosh! ${NAMES[to]}.`);
}

// ---- riding ----
export const wolfAt = g => g.S.wolves[g.S.wolf];
export function wolfStep(g, i, dt) { // a wolf goes wherever Luke can go, only faster, and it can swim
  const { p, view } = g, w = g.sp(), v = wolfAt(g), old = { x: p.x, z: p.z }, sn = Math.sin(view.yaw), c = Math.cos(view.yaw), n = p.rescues, was = p.mode; w.ladder = null;
  step(w, p, { dx: i.side * c - i.fwd * sn, dz: -i.side * sn - i.fwd * c, run: i.run, jump: i.jump, pace: g.S.wolf === g.S.collar ? LEADER : GALLOP }, dt); if (p.rescues !== n) { g.soft = 1; g.on('rescue'); }
  if (p.mode === 'afloat' && w.offshore(p.x, p.z) > EDGE) { p.x = old.x; p.z = old.z; if (!(g.far > 0)) { g.say('The wolf turns round. Even wolves have a bedtime.'); g.far = 6; } }
  const dx = p.x - old.x, dz = p.z - old.z, d = Math.hypot(dx, dz); p.speed = d / dt > 40 ? 0 : d / dt; if (d > 0.01 && p.speed) v.yaw += wrap(Math.atan2(-dx, -dz) - v.yaw) * Math.min(1, dt * 8); Object.assign(v, { x: p.x, y: p.y, z: p.z }); if (p.mode !== was && p.mode === 'afloat') g.on('sound', 'splash');
  g.stride = (g.stride || 0) + (p.mode === 'foot' && p.on ? d : 0); if (g.stride > 2.6) { g.stride = 0; g.on('foot', { deck: w.surface(p.x, p.z, p.y + 0.3).deck, speed: p.speed }); } v.gone = (v.gone || 0) + d; if (v.gone > 60) g.S.did.wolf = true;
}
export function dinghyStep(g, i, dt) {
  const v = g.S.dinghy, { p, view } = g, w = g.rooms.west, was = v.yaw, r = drive('boat', v, w, { ...i, fwd: i.fwd * 0.7 }, 0, dt); v.v = clamp(v.v, -3, DINGHY); view.yaw += v.yaw - was;
  if (i.idle > 1.5 && Math.abs(v.v) > 1) { view.yaw -= wrap(view.yaw - v.yaw) * Math.min(1, dt * 2); view.pitch -= view.pitch * Math.min(1, dt * 2); } if (r === 'bump') g.on('sound', 'bump');
  if (w.offshore(v.x, v.z) > EDGE) { v.yaw += Math.PI; view.yaw += Math.PI; v.v = 2; g.say('Just sea out there. It is a very small boat.'); } v.gone = (v.gone || 0) + Math.abs(v.v) * dt; if (v.gone > 40) g.S.did.dinghy = true;
  Object.assign(p, { x: v.x, y: 0, z: v.z, mode: 'foot', speed: 0 });
}
// Round the island on a dragon: across, down, and how high, in map metres.
const LOOP = [[368, 222, 0], [410, 330, 34], [420, 470, 52], [330, 590, 66], [225, 700, 52], [160, 830, 42], [260, 980, 30], [450, 1050, 22], [640, 1060, 20], [790, 940, 40], [800, 760, 78], [690, 680, 92], [600, 560, 58], [620, 380, 40], [540, 190, 30], [420, 110, 26], [300, 150, 18]], TIME = 64;
function takeOff(g) { const s = g.S; g.fly = 0; g.from = [g.p.x, g.p.z, g.p.y]; const [x, y, z] = g.rooms.west.spots.dragon; g.flight = { x, y, z, yaw: 0, pitch: 0, bank: 0 }; roar(g); g.enter('dragon'); soar(g, 0); g.view.yaw = g.flight.yaw; g.view.pitch = 0; s.quiet = 0; g.say('Hold on to the spikes... Here we GOOOOO!', 5); }
function soar(g, dt) {
  const f = g.flight, base = g.rooms.west.spots.dragon, N = LOOP.length, at = t => { const k = t * N, i = Math.floor(k), u = k - i, q = n => LOOP[((n % N) + N) % N], a = q(i - 1), b = q(i), c = q(i + 1), d = q(i + 2); return [0, 1, 2].map(j => 0.5 * (2 * b[j] + (c[j] - a[j]) * u + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * u * u + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * u * u * u)); };
  const ease = t => { const e = 0.06; return t < e ? t * t / (2 * e) : t > 1 - e ? 1 - e - (1 - t) * (1 - t) / (2 * e) : t - e / 2; }, k = ease(clamp(g.fly / TIME, 0, 1)) / (1 - 0.06), A = at(k), B = at(k + 0.004), yaw = Math.atan2(-(B[0] - A[0]), -(B[1] - A[1])), far = Math.hypot(B[0] - A[0], B[1] - A[1]) || 1, turn = dt ? wrap(yaw - f.yaw) : 0, x = X(A[0]), z = Z(A[1]);
  const y = Math.max(base[1] + A[2], g.rooms.west.ground(x, z) + Math.min(12, A[2] + 1)); Object.assign(f, { x, z, y: dt ? f.y + (y - f.y) * Math.min(1, dt * 3) : y, yaw, pitch: clamp(Math.atan2(B[2] - A[2], far), -0.5, 0.5), bank: f.bank + (clamp(turn / (dt || 1) * 1.2, -0.7, 0.7) - f.bank) * Math.min(1, dt * 2) }); return turn;
}
export function dragonStep(g, i, dt) {
  const { p, view } = g, s = g.S; g.fly += dt; view.yaw += soar(g, dt); if (i.idle > 2) { view.yaw -= wrap(view.yaw - g.flight.yaw) * Math.min(1, dt * 1.2); view.pitch -= (view.pitch + 0.12) * Math.min(1, dt); }
  Object.assign(p, { x: g.flight.x, y: g.flight.y, z: g.flight.z, mode: 'foot', speed: 0 }); if (g.fly > TIME * 0.42 && !g.roared) { g.roared = true; roar(g); }
  if (g.fly >= TIME) { g.roared = false; const [x, z, y] = g.from; g.flight = null; s.mode = 'foot'; place(g.rooms.west, p, x, z, y + 0.5); g.soft = 1; g.on('mode', 'foot'); g.on('fade'); g.page('flight'); g.say('AGAIN! Again, again, again!', 4); }
}
// Get off, or say why not. Returns whether Luke is on his feet again.
export function isleStop(g, m, shore) {
  const s = g.S, { p } = g, w = g.sp(); if (m === 'dragon') { g.say('Not up here!'); return false; }
  if (m === 'dinghy') { const v = s.dinghy; if (Math.abs(v.v) > 2.5) { g.say('Slow down first'); return false; } const q = shore(v, w, 9, true) || shore(v, w, 8); if (!q) { g.say('Too far out. Go close to a beach, or the jetty.'); return false; } place(w, p, q[0], q[1], 3); return true; }
  if (p.mode !== 'foot' || !p.on) { g.say('Not here: the wolf is swimming, and it is deep.'); return false; }
  const v = wolfAt(g); for (const a of [Math.PI / 2, -Math.PI / 2, Math.PI, 0, 0.8, -0.8]) { const x = p.x - Math.sin(v.yaw + a) * 1.7, z = p.z - Math.cos(v.yaw + a) * 1.7, h = w.surface(x, z, p.y + 0.9); if (Math.abs(h.h - p.y) < 0.9 && (h.deck || h.steep < 0.8) && h.h > w.waterLevel(x, z) - 0.8 && !hitsWall(w, x, z, h.h, 0.42)) { place(w, p, x, z, h.h + 0.5); return true; } }
  g.say('No room to get off here'); return false;
}
export function dinghyHome(g) { const D = g.rooms.west.spots.dinghy; Object.assign(g.S.dinghy, { x: D.x, z: D.z, yaw: D.yaw, v: 0 }); }

// ---- every step, wherever Luke is ----
export function isleStep(g, dt) {
  const s = g.S, { p } = g; if (g.slab > 0) { g.slab = Math.max(0, g.slab - dt); if (!g.slab) g.rooms.sea.slab.off = true; } g.roar = Math.max(0, (g.roar || 0) - dt);
  if (g.fish > 0) { g.fish -= dt; if (g.fish <= 0 && s.space === 'north') { g.on('sound', 'splash'); g.say(pick(g, 'fish', CATCHES), 5); if (s.seen.fish >= 4) g.page('fishing'); } }
  glassStep(g, dt); if (s.space === 'north') packStep(g, dt); if (s.space !== 'west') return; const S = g.rooms.west.spots, near = (q, r) => Math.hypot(q[0] - p.x, q[2] - p.z) < r;
  if (s.mode !== 'dragon' && near(S.serpent, 34) !== !!g.hello) { g.hello = !g.hello; if (g.hello) { g.on('sound', 'whale'); if (g.S.pages.includes('serpent')) g.say('The sea serpent blows me a bubble.'); else { g.page('serpent'); g.say('A SEA SERPENT! It is... waving? With which bit?', 5); } } }
  if (near(S.gnomes, 45)) for (const f of g.rooms.west.folk) if (f.kind === 'gnome') { const dx = f.x - p.x, dz = f.z - p.z, d = Math.hypot(dx, dz) || 1; if (-(Math.sin(g.view.yaw) * dx + Math.cos(g.view.yaw) * dz) / d < 0.25) f.yaw = Math.atan2(-dx, -dz); } // they only move when nobody is looking
}
export function isleSlow(g) { // twice a second
  const s = g.S, list = ISLE_AREAS[s.space]; if (!list) return; s.seen['map' + s.space] ||= 1; if (s.mode === 'dragon') return; const { p } = g;
  for (const [a, r, places] of list) { const id = `${s.space}:${a}`; if (!s.areas.includes(id) && places.some(([x, y]) => Math.hypot(U(p.x) - x, V(p.z) - y) < r)) { s.areas.push(id); if (GLASSY[a] && s.space === 'glass') g.page(GLASSY[a]); s.quiet = Math.min(s.quiet, 400); g.on('area', a); } }
  if (s.space === 'west' && Math.hypot(p.x - g.rooms.west.spots.peak[0], p.z - g.rooms.west.spots.peak[2]) < 9 && p.on) g.page('westpeak');
}
