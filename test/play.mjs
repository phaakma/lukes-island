// Plays the whole game: every part, every vehicle and each ending. Then the side trips. No spoilers in what it prints.
import { DT, makeBot } from './bot.mjs';
import { X, Z, U, V } from '../src/world/world.js';
import * as L from '../src/world/layout.js';
import { TRACK } from '../src/world/rooms.js';
import { NUDGES } from '../src/game/text.js';
import { R } from '../src/game/balls.js';
import { around, touch } from '../src/world/bounce.js';
import { movers } from '../src/game/movers.js';
import { inside } from '../src/world/stuff.js';
import { boatFits, jeepFits, jeepInside } from '../src/game/vehicles.js';

let failed = 0; const only = process.argv[2]?.toLowerCase();
const chain = { on: false };
const check = (name, ok, detail = '') => { if (!ok) failed++; console.log(ok ? 'ok  ' : 'FAIL', name.padEnd(46), ok ? '' : detail); if (!ok && chain.on) { console.log('stopped here: the rest depends on it'); process.exit(1); } return ok; };
let b, g, S, p;
const fresh = () => { b = makeBot(!process.argv.includes('-v')); ({ g } = b); p = g.p; g.start(); S = () => g.S; };
const use = (id, label, name = `${id}: ${label.source}`) => check(name, b.use(id, label), b.why);
const has = id => check(`  has the ${id}`, S().items[id].at !== 'world', b.at());
const part = (name, fn) => { if (only && !only.startsWith('-') && !name.toLowerCase().includes(only)) return; console.log('\n' + name); fn(); };

part('Main story', () => {
  fresh(); chain.on = true;
  check('starts beside the Plane', S().space === 'out' && Math.hypot(p.x - b.w.plane.x, p.z - b.w.plane.z) < 25);
  use('plane', /Look at the Plane/); check('walks to the crate', b.to(...L.PLACES.Crate, 2.4), b.at()); use('map', /Open the crate/); has('map');
  // over the sea by Life Raft
  { const q = L.homeAt(680, 222); b.warp(...L.homeAt(708, 208)); b.follow([[X(q[0]), Z(q[1])], [X(640), Z(540)], [X(596), Z(578)], [X(588), Z(597)]], { limit: 200, near: 1 }); check('crosses in the Life Raft', !b.w.sample(p.x, p.z).home && p.mode === 'foot', b.at()); }
  use('boat', /Read the note/); use('boat', /Look at the Boat/);
  check('walks to the shed', b.to(547.8, 652, 1.5), b.at()); use('fuel', /Pick up the fuel can/); check('walks back to the Jetty', b.to(594, 580, 1.5), b.at()); use('boat', /Pour in the fuel/);
  check('walks to the Hangar', b.to(690, 726, 1), b.at()); use('plug', /Pick up the spark plug/); use('log', /Read the logbook/); use('engine', /Look at the engine/); use('diamond1', /Pick up the diamond/); use('diamond2', /Pick up the diamond/);
  use('wreck', /Read the note/); use('door', /Pick up the cockpit door/); check('walks to the airfield hut', b.to(745, 790, 3), b.at());
  use('battery', /cockpit door|battery/, 'battery: hands are full'); if (S().hand === 'door') g.act(); use('battery', /Pick up the battery/); check('carries the battery', S().hand === 'battery', String(S().hand));
  check('carries it to the Bridge', b.to(566, 778, 1), b.at()); use('sign', /Read the sign/); check('crosses the Bridge on foot', b.to(485, 793, 1), b.at()); check('reaches the Outpost', b.to(350, 860, 2), b.at());
  use('jeep', /Read the note/); use('jeep', /Fit the battery/); check('the Jeep has power', S().jeep.power);
  use('key', /Pick up the Boat Key/); use('radiator', /Pick up the radiator/); use('jeep', /Put the radiator/); use('poem', /Pick up the poem/);
  use('jeep', /Get in the Jeep/); check('drives to the planks', b.jeepTo(378, 858, 4), b.at()); g.stop(); check('gets out', S().mode === 'foot', b.at()); use('planks', /Winch the planks/); check('planks on the Jeep', S().jeep.load.includes('planks'));
  jeep(); check('drives to the Bridge', b.jeepTo(490, 792.5, 4), b.at()); g.stop(); use('bridge', /Lay the planks/); check('Bridge is fixed', S().bridge);
  const saved = g.save(); g.load(saved); check('a save loads the same', S().bridge && S().jeep.power && S().items.radiator.at === 'jeep' && S().space === 'out');
  jeep(); check('drives over the Bridge', b.jeepTo(572, 776, 4), b.at()); check('drives to the crane', b.jeepTo(568, 634, 4), b.at()); g.stop();
  // the spark plug and key go in the Boat
  use('boat', /Put the key in|Fit the spark plug/); use('boat', /Put the key in|Fit the spark plug/); check('the Boat runs', S().boat.ready);
  crane(); check('radiator on the Boat', S().boat.load.includes('radiator'), JSON.stringify(S().boat.load));
  jeep(); check('drives to the Hangar', b.jeepTo(664, 743, 2.5), b.at()); g.stop(); use('engine', /Winch|Look/); check('engine on the Jeep', S().items.engine.at === 'jeep', `${b.at()} ${b.log.filter(l => l[0] === 'say').at(-1)[1].text}`);
  function jeep() { b.to(U(S().jeep.x), V(S().jeep.z), 3.5); use('jeep', /Get in/); }
  function crane() { b.to(586.6, 609, 2); use('crane', /Lift .* onto the Boat/); }
  const boatTrip = names => {
    b.to(597, 573, 1.5); use('boat', /Get in the Boat/); check('sails to the Plane', b.boatTo(X(635), Z(330), 3), b.at()); g.stop(); check('steps ashore', S().mode === 'foot', b.at() + b.log.at(-1)[1].text);
    for (const n of names) { use('plane', /Fit the/); check(`${n} fitted`, S().fitted.includes(n), S().fitted.join()); }
    use('boat', /Get in the Boat/); check('sails back', b.boatTo(X(L.JETTY_BOAT.x), Z(L.JETTY_BOAT.y), 3), b.at()); g.stop(); check('steps onto the Jetty', S().mode === 'foot', b.at());
  };
  b.to(664, 733, 1); b.to(610, 690, 1); b.to(566, 646, 1); boatTrip(['radiator']); b.to(566, 646, 1); b.to(610, 690, 1);
  jeep(); check('drives to the crane', b.jeepTo(568, 634, 4), b.at()); g.stop(); crane(); boatTrip(['engine']);
  jeep(); check('drives to the Hill', b.jeepTo(582, 774, 2) && b.jeepTo(488, 792.5, 3) && b.jeepTo(402, 1066, 6, { limit: 600 }), b.at()); g.stop(); use('wing', /Winch the left wing/); jeep(); check('drives back to the crane', b.jeepTo(478, 798, 3, { limit: 600 }) && b.jeepTo(572, 776, 3) && b.jeepTo(568, 634, 4, { limit: 600 }), b.at()); g.stop(); crane(); boatTrip(['wing']);
  // door: carried by hand; propeller: from the Mountain
  const home = back => (back ? [[690, 726], [610, 690], [566, 646]] : [[566, 646], [610, 690], [690, 726]]).every(q => b.to(...q, 1.5)), up = [[566, 646], [500, 625], [470, 540], [440, 470], [436, 420]]; home(false);
  check('walks to the door', b.to(S().items.door.x + 500, S().items.door.z + 650, 2), b.at()); use('door', /Pick up/); check('carries it to the Boat', home(true) && b.to(594, 580, 1.5), b.at()); use('boat', /Put the cockpit door/);
  check('walks to the Mountain Wreck', up.every(q => b.to(...q, 1.5)) && b.to(434, 392, 2), b.at()); use('propeller', /Pick up/); check('carries it to the Boat', [...up].reverse().every(q => b.to(...q, 1.5)) && b.to(594, 580, 1.5), b.at()); use('boat', /Put the propeller|Get in/); if (S().mode === 'boat') g.stop(); boatTrip(['door', 'propeller']);
  check('all five parts are on', S().fitted.length === 5); chain.on = false;
});
const fly = () => {
  b.warp(...L.homeAt(708, 208)); use('plane', /Get in the Plane/); check('in the Plane, on the water', S().mode === 'plane' && S().plane.out); g.view.pitch = 0;
  const climb = (s, side = 0) => { for (let t = 0; t < s && !g.ended; t += DT) { g.view.pitch = p.y > 60 ? 0 : 0.2; g.step({ ...b.still, fwd: 1, side }, DT); } };
  climb(8); check('takes off', S().plane.air, `speed ${S().plane.v.toFixed(0)}`); climb(80); return g.ended;
};
part('Endings', () => {
  fresh(); for (const k of ['wing', 'engine', 'door', 'propeller', 'radiator']) { S().fitted.push(k); S().items[k].at = 'fitted'; } for (const k of ['diamond1', 'diamond2']) S().items[k].at = 'pack'; const story = g.save();
  g.load(story); check('ending with clue diamonds', fly()?.diamonds === 'clue'); g.keepExploring(); check('keep exploring puts Luke back', S().mode === 'foot' && !g.ended && S().fitted.length === 5, b.at());
  g.load(story); S().heap = true; check('ending with mine diamonds', fly()?.diamonds === 'mine'); g.load(story); for (const k of ['diamond1', 'diamond2']) S().items[k].at = 'world'; check('ending with none', fly()?.diamonds === 'none');
});
part('Mine', () => {
  fresh(); b.warp(350, 241, 61); use('mine', /Go into the dark/); check('in the mine', S().space === 'mine', b.at()); use('lantern', /Pick up/); check('blocked by the beam', !b.follow([[0, -14]], { limit: 5 }) && p.z > -10.5, b.at());
  check('ducks under it', b.follow([[0, -7], [0, -14], [0, -18.6]], { duck: true, limit: 40 }), b.at()); use('switch', /Switch the track/); use('cart', /Push the cart/); b.wait(12, { fwd: 1 }); check('breaks through', S().cart.smashed && S().cart.s > TRACK.far - 0.1, `${S().cart.s}`); g.stop();
  use('note', /Read the note/); use('heap', /Take some diamonds/); check('has mine diamonds', S().heap); use('crack', /Go down the tunnel/); check('still boarded up', S().space === 'mine'); use('slide', /Slide down/); check('lands in the pool outside', S().space === 'out' && p.y < 57, b.at());
  b.wait(1); { const ok = b.follow([[X(356), Z(256)], [X(367), Z(258)]], { limit: 40 }); check('swims out', ok, b.at()); }
});
part('Out of the water', () => {
  // dropped into any water indoors, Luke can always swim and walk out again; from the mine pool, whichever way he heads
  fresh(); for (const [i, n] of Object.keys(b.rooms).entries()) {
    const s = b.rooms[n], spots = []; for (let x = s.x0; x < s.x1; x += 1.5) for (let z = s.z0; z < s.z1; z += 1.5) if (s.isOpen(x, z) && s.floor(x, z) < s.waterLevel(x, z) - 0.3 && s.surface(x, z, 0.5).h < s.waterLevel(x, z)) spots.push([x, z]);
    const stuck = []; for (const [x, z] of spots.filter((q, k) => k % Math.ceil(spots.length / 40) === 0)) { let ways = 0; for (let a = 0; a < 8 && (n === 'mine' || !ways); a++) { S().space = p.space = n; S().mode = 'foot'; Object.assign(p, { x, z, y: s.waterLevel(x, z) - 1, vy: 0, on: true, mode: 'swim', high: 0, slide: 0, bit: null, back: null, safe: [x, z, 0], rescues: 0 }); g.view.yaw = a * Math.PI / 4; for (let t = 0; t < 30 && S().space === n && !(p.mode === 'foot' && p.on && p.y > s.waterLevel(p.x, p.z) + 0.05); t += DT) g.step({ ...b.still, fwd: 1 }, DT); if (!p.rescues && (S().space !== n || (p.mode === 'foot' && p.y > s.waterLevel(p.x, p.z)))) ways++; } if (ways < (n === 'mine' ? 8 : 1)) stuck.push([x, z, ways]); }
    check(`room ${i + 1}: nobody gets stuck in the water`, spots.length > 5 && !stuck.length, `${stuck.length} of ${spots.length} ${stuck.slice(0, 5).join(' / ')}`);
  }
});
part('Sea cave', () => {
  fresh(); const m = b.w.sites.seaMouth; p.x = m.outX; p.z = m.outZ; p.y = -1; p.mode = 'afloat'; b.follow([[m.x, m.z]], { limit: 60, until: () => S().space === 'sea' }); check('the Life Raft goes in', S().space === 'sea', b.at());
  b.follow([[0, 20], [0, 8], [-14, 4]], { limit: 60, near: 1 }); check('steps ashore', p.mode === 'foot', b.at()); for (const k of ['gem1', 'gem2']) use(k, /Pick up/);
  const up = (name, x, z) => { check(`reaches ${name}`, b.go(x, z + 0.95, 0.3), b.at()); b.follow([[x, z - 1.4]], { limit: 15, until: () => p.mode === 'foot' && p.z < z - 0.5, near: 0.4 }); check(`climbs ${name}`, p.mode === 'foot' && p.z < z, b.at()); };
  up('the first ladder', 14, -34.5); use('gem3', /Pick up/); up('the second ladder', -8, -61.5); use('gem4', /Pick up/); use('crack', /Push the boards/); check('comes out in the mine', S().space === 'mine', b.at()); use('crack', /Go down/); check('and back down', S().space === 'sea', b.at());
  const down = (x, z) => { b.go(x, z - 1.2, 0.3); b.follow([[x, z + 1.6]], { limit: 20, near: 0.5 }); return p.z > z; }; check('down the second ladder', down(-8, -61.5), b.at()); check('down the first ladder', down(14, -34.5), b.at()); check('back to the shore', b.go(5.2, -4, 1), b.at());
  // by Boat
  const B = S().boat; B.has = ['key', 'plug', 'fuel']; B.ready = true; S().pages.push('boat'); g.load(g.save()); const v = S().boat; Object.assign(v, { x: m.outX, z: m.outZ, yaw: m.yaw }); S().space = p.space = 'out'; g.enter('boat'); b.space0 = 'out'; b.drive('boat', [[m.x, m.z]], { limit: 60 }); check('the Boat goes in', S().space === 'sea' && v.space === 'sea', b.at());
  check('sails to the landing', b.boatTo(2, 3, 2), b.at()); g.stop(); check('gets out in the cave', S().mode === 'foot', b.at()); use('boat', /Get in/); b.space0 = 'sea'; b.drive('boat', [[0, 22], [0, 45]], { limit: 90 }); check('sails out again', S().space === 'out' && S().boat.space === 'out', b.at()); b.wait(2, { fwd: 1 }); check('and stays out', S().space === 'out', b.at());
});
part('Under the Outpost', () => {
  const names = { bunker: ['hatch0', 252, 846, 'up1'], store: ['hatch1', 378, 880, 'up2'], bridge: ['hatch2', null, null, 'up3'] };
  for (const [n, [id, x, y, up]] of Object.entries(names)) { fresh(); if (x) b.warp(x, y); else { const [a, c] = b.w.spots.bridgeBank; b.warp(U(a), V(c), 3); } use(id, /Open the/, `${n} entrance opens`); check(`  goes in`, S().space === 'below', b.at()); use(up, /Climb/, '  comes out again'); check('  outside', S().space === 'out', b.at()); b.wait(1); check('  on firm ground', p.rescues === 0 && p.mode === 'foot', b.at()); }
  fresh(); { const [a, c] = b.w.spots.bridgeBank; b.warp(566, 760); b.warp(U(a), V(c), 3); const n = b.path(X(485), Z(780), 6, true); check('the bank can be walked to', !!n, b.at()); }
  g.S.space = p.space = 'below'; p.x = 0; p.z = 0; p.y = 0; const seen = new Set(); let bad = [];
  for (const t of g.things().map(t => t.id)) { if (/^(up|call|safe|medal|trolley|scope)/.test(t)) continue; if (b.use(t, /./)) seen.add(t); else bad.push(b.why); if (S().mode !== 'foot') g.stop(); }
  check(`${seen.size} things can be reached`, !bad.length, bad.join('\n      ')); b.wait(12); check('all three ways join up', b.go(-4, 0, 1) && b.go(26, 8, 1) && b.go(150, -10, 2), b.at());
  use('call', /Call/); b.wait(12); use('trolley', /Ride/); g.view.yaw = Math.PI / 2; b.wait(16, { fwd: 1 }); check('the ride works', S().trolley < 80, `${S().trolley}`); g.stop(); check('gets off', b.go(66, -5, 1), b.at());
  use('safe', /Try/); check('a wrong guess does nothing', !g.trySafe([1, 2, 3])); { const { CODE } = b; void CODE; } 
});
part('Outpost fun', () => {
  fresh(); b.warp(252, 896); use('lever', /Pull the lever/); b.wait(20); const near = g.balls.list.filter(k => k.space === 'out'), wet = near.filter(k => k.x < X(232)).length; check('hundreds of beach balls', near.length > 300 && wet > 200 && near.length - wet > 30, `${near.length}, ${wet} in the water`);
  use('gun', /Use the gun/); const q = b.w.spots.guns[g.gun]; for (let i = 0; i < 25; i++) { const t = g.balls.list.filter(k => k.x < q.x - 20 && Math.abs(k.z - q.z) < 45)[0]; if (!t) break; const d = Math.hypot(t.x - q.x, t.z - q.z); g.view.yaw = Math.atan2(q.x - t.x, q.z - t.z); g.view.pitch = Math.atan2(t.y - q.y - 0.18, d); b.wait(0.15, { fire: true }); } check('shots pop them', S().popped > 8, `${S().popped} popped`); g.stop(); check('walks away from the gun', b.to(256, 872, 2), b.at());
  use('ball', /Pick up the beach ball/); check('carries one', S().hand === 'ball'); check('carries it to the road', b.to(345, 872, 2), b.at()); g.view.pitch = 0.2; b.w && g.act(); check('throws it', S().hand === null && !!g.thrown);
  { const n = g.balls.list.length; g.save(); check('popping makes fewer', n < 420); }
});
part('Bouncing balls', () => {
  const list = () => g.balls.list, clear = () => { list().length = 0; }, sp = n => (n === 'out' ? b.w : b.rooms[n]), D = R * 2;
  // how far the worst ball is sunk into anything that does not move, and into another ball
  const sunk = () => { let worst = 0, what = ''; for (const k of list()) if (!(k.wait > 0)) for (const s of around(sp(k.space), k.x, k.z)) { const t = touch(s, k.x, k.y, k.z, R, [k.x, k.y, k.z]); if (t && R - t.d > worst) { worst = R - t.d; what = `${s.kind} at ${k.space} ${k.space === 'out' ? [U(k.x).toFixed(1), V(k.z).toFixed(1)] : [k.x.toFixed(1), k.z.toFixed(1)]} height ${k.y.toFixed(1)}`; } } return [worst, what]; };
  const pairs = () => { let worst = 0; const l = list().filter(k => !(k.wait > 0)); l.forEach((m, i) => { for (let j = i + 1; j < l.length; j++) if (m.space === l[j].space) worst = Math.max(worst, D - Math.hypot(m.x - l[j].x, m.y - l[j].y, m.z - l[j].z)); }); return worst; };
  fresh(); clear(); b.warp(700, 700);
  { const y = b.w.ground(0, 0) + 40, one = g.balls.add('out', 0, y, 0, 6, 0, 0), two = g.balls.add('out', 3, y, 0, -6, 0, 0); let near = 9; for (let i = 0; i < 40; i++) { b.wait(DT); near = Math.min(near, two.x - one.x); } check('two balls bounce apart', near > D - 0.25 && one.vx < -2 && two.vx > 2, `${near.toFixed(2)} ${one.vx.toFixed(1)} ${two.vx.toFixed(1)}`); }
  // fired at every kind of thing, from all round it
  const shots = (name, space, x, y, z, far = 3.2, speed = 13) => { let worst = [0, ''], through = 0; for (let i = 0; i < 24; i++) { clear(); const a = i / 24 * 6.283, up = (i % 3) * 0.5, sx = x + Math.cos(a) * far, sz = z + Math.sin(a) * far, k = g.balls.add(space, sx, Math.max(y + up, sp(space).ground(sx, sz) + R), sz, -Math.cos(a) * speed, 0, -Math.sin(a) * speed); if (sunk()[0] > 0.02) continue; through++; for (let t = 0; t < 1.2; t += DT) { b.wait(DT); const q = sunk(); if (q[0] > worst[0]) worst = q; } void k; } check(`${name}: bounces off`, worst[0] < 0.2 && through > 5, `${worst[0].toFixed(2)} ${worst[1]}, ${through} shots`); };
  const T = b.w.trees.find(t => t[1] > 3 && t[1] < 12), K = b.w.rocks.find(t => t[1] > 1 && t[3] > 1), H = b.w.sites.hangar, wall = H.at(9, 0), RF = b.w.roofs;
  shots('a tree', 'out', T[0], T[1] + 0.8, T[2]); shots('its branches', 'out', T[0], T[1] + 3, T[2]); shots('a rock', 'out', K[0], K[1] + 0.4, K[2]); shots('a bush', 'out', b.w.bushes[0][0], b.w.bushes[0][1] + 0.6, b.w.bushes[0][2]); shots('a hangar', 'out', wall[0], H.floor + 1.2, wall[1], 6);
  for (const r of [RF.find(q => q.arch), RF.find(q => !q.arch)]) { let bad = 0, n = 0, what = ''; for (const dir of [1, -1]) for (let i = 0; i < 12; i++) { clear(); const c = Math.cos(r.rot), s = Math.sin(r.rot), a = ((i % 4) - 1.5) * r.w * 0.18, e = (Math.floor(i / 4) - 1) * r.d * 0.25, x = r.cx + a * c + e * s, z = r.cz - a * s + e * c, k = g.balls.add('out', x, r.y + (dir > 0 ? -0.6 : 6), z, 0, dir * 14, 0); if (sunk()[0] > 0.02) continue; n++; for (let t = 0; t < 1; t += DT) { b.wait(DT); const q = sunk(); if (q[0] > 0.2) { bad++; what = q.join(' '); } } if (dir > 0 && k.y > r.y + 5) bad++; } check(`a ${r.arch ? 'round' : 'pointed'} roof, from above and below`, !bad && n > 10, `${bad} of ${n} ${what}`); }
  shots('the marquee', 'out', X(b.w.spots.party.x ?? 0) || b.w.spots.party.at(0, 0)[0], b.w.spots.party.y + 3.5, b.w.spots.party.at(0, 0)[1], 9); shots('the net', 'out', b.w.spots.net.x, (b.w.spots.net.low + b.w.spots.net.top) / 2, b.w.spots.net.z, 3); b.w.wrecks.forEach((v, i) => shots(`Wreck ${i + 1}`, 'out', v.x, v.y + 2, v.z, 6));
  // every room: thrown about hard, they stay inside
  for (const n of Object.keys(b.rooms)) { const s = b.rooms[n]; if (!s?.isOpen) continue; clear(); S().space = 'out'; const spots = []; for (let x = -160; x < 200; x += 3.1) for (let z = -120; z < 60; z += 3.1) if (s.isOpen(x, z) && s.roof(x, z) - s.floor(x, z) > 1.6) spots.push([x, z]); for (let i = 0; i < 160; i++) { const [x, z] = spots[Math.floor(i * spots.length / 160)], a = i * 2.4; g.balls.add(n, x, s.floor(x, z) + 1, z, Math.cos(a) * 12, 5, Math.sin(a) * 12); } for (const k of [...list()]) if (around(s, k.x, k.z).some(q => touch(q, k.x, k.y, k.z, R, [k.x, k.y, k.z]))) list().splice(list().indexOf(k), 1); let out = 0, w = [0, '']; for (let t = 0; t < 4; t += DT) { b.wait(DT); if (Math.round(t / DT) % 4 === 0) { const q = sunk(); if (q[0] > w[0]) w = q; for (const k of list()) if (!s.isOpen(k.x, k.z) || k.y > s.roof(k.x, k.z) + 0.05 || k.y < s.floor(k.x, k.z) - 0.05) { out++; w[1] += ` out ${k.x.toFixed(1)},${k.y.toFixed(1)},${k.z.toFixed(1)}`; } } } check(`room ${Object.keys(b.rooms).indexOf(n) + 1}: ${list().length > 40 ? 'balls stay in' : 'too few balls'}`, !out && w[0] < 0.3 && list().length > 40, `${out} out, ${w[0].toFixed(2)} ${w[1].slice(0, 200)}`); }
  // things that move
  { fresh(); clear(); b.warp(700, 700); const J = S().jeep, inside = k => movers(g).some(s => s.space === k.space && (touch(s, k.x, k.y, k.z, R, [k.x, k.y, k.z])?.d ?? 9) < R - 0.25); let bad = 0; for (let i = 0; i < 24; i++) { const a = i / 24 * 6.283, k = g.balls.add('out', J.x + Math.cos(a) * 4, J.y + 1, J.z + Math.sin(a) * 4, -Math.cos(a) * 13, 1, -Math.sin(a) * 13); for (let t = 0; t < 0.8; t += DT) { b.wait(DT); if (inside(k)) bad++; } clear(); } check('the parked Jeep', !bad, `${bad}`);
    J.power = true; g.enter('jeep'); const f = [-Math.sin(J.yaw), -Math.cos(J.yaw)]; for (let i = 0; i < 5; i++) { const x = J.x + f[0] * (4 + i), z = J.z + f[1] * (4 + i); g.balls.add('out', x, b.w.ground(x, z) + R, z).sleep = true; } let deep = 0; for (let t = 0; t < 3; t += DT) { g.step({ ...b.still, fwd: 1 }, DT); for (const k of list()) if (inside(k)) deep++; } check('the moving Jeep knocks them away', deep < 6 && list().some(k => k.spin && !k.sleep || Math.hypot(k.vx, k.vz) > 0), `${deep}`); g.stop(); }
  // thrown with a wall right in front
  { fresh(); clear(); const h = H.at(0, 0); let bad = 0, n = 0; for (let a = 0; a < 6.28; a += 0.4) { b.warp(700, 700); p.x = h[0]; p.z = h[1]; p.y = H.floor; g.view.yaw = a; b.wait(3, { fwd: 1 }); const from = [p.x, p.z]; clear(); g.S.hand = 'ball'; g.view.pitch = 0; g.act(); const k = list()[0]; if (!k) continue; n++; if (sunk()[0] > 0.45) bad++; b.wait(0.6); const [u, v] = [k.x - from[0], k.z - from[1]]; if (-u * Math.sin(a) - v * Math.cos(a) > 2.5 && sunk()[0] > 0.2) bad++; } check('thrown right against a wall', !bad && n > 5, `${bad} of ${n}`); }
  // hundreds at once
  { fresh(); b.warp(252, 896); g.balls.rain(); let slow = 0, sum = 0, n = 0; for (let t = 0; t < 40; t += DT) { const a = performance.now(); b.wait(DT); const ms = performance.now() - a; sum += ms; n++; slow = Math.max(slow, ms); } check('hundreds settle without overlapping', pairs() < 0.12, pairs().toFixed(2)); check('and none sinks into anything', sunk()[0] < 0.2, sunk().join(' ')); check('and quickly', sum / n < 5, `${(sum / n).toFixed(2)} ms`); if (process.argv.includes('-v')) console.log('ms', (sum / n).toFixed(2), slow.toFixed(1), 'awake', list().filter(k => !k.sleep).length); }
  // down the river, under the Bridge
  { clear(); b.warp(700, 700); const q = b.w.stream.at(-1); for (let i = 0; i < 100; i++) g.balls.add('out', q[0] + (i % 5) - 2, q[1] + 1 + Math.floor(i / 5) * 0.9, q[2] - 4); let t = 0; const home = () => list().filter(k => V(k.z) > 930 || U(k.x) > 690).length; while (t < 600 && home() < 96) { b.wait(5); t += 5; } check('a crowd of balls reaches the sea', home() >= 96, `${home()} after ${t} s: ${list().filter(k => V(k.z) <= 930).slice(0, 6).map(k => [U(k.x).toFixed(0), V(k.z).toFixed(0), k.y.toFixed(1), k.sleep])}`); }
});
part('Beach party', () => {
  fresh(); b.warp(604, 985); use('bar', /Have a drink/); use('music', /Turn the music/); use('lounger', /Lie down/); check('lies down', S().mode === 'lounger'); b.wait(2); g.stop(); check('gets up again', S().mode === 'foot' && b.to(640, 1000, 2), b.at()); check('in the Journal', S().pages.includes('party'));
  use('ball', /Pick up/); g.view.yaw = 0; g.view.pitch = 0.5; g.act(); b.wait(3); check('throws a ball', S().hand === null);
});
part('River ride', () => {
  fresh(); b.warp(350, 236, 74); b.wait(0.5); const y0 = p.y; let t = 0, wet = 0; while (t < 400 && !(p.y < 0 && !g.rides.rafting)) { b.wait(0.5); t += 0.5; if (p.mode === 'afloat') wet += 0.5; if (process.argv.includes('-v') && t % 10 === 0) console.log('   ', t, b.at()); }
  check('floats from above the falls to the sea', p.y < 0 && p.rescues === 0 && wet > t * 0.9, `${t} s from ${y0.toFixed(0)}, ${wet} s afloat, ${b.at()}`); check('in the Journal', S().pages.includes('river'));
  const bad = []; for (const [x, y] of [[346, 256], ...b.w.stream.filter((q, i) => i % 6 === 2 && q[1] - b.w.ground(q[0], q[2]) > 0.3).map(q => [U(q[0]), V(q[2])]), [529, 831], [441, 641], [585, 897]]) { let ways = 0, on = 0; for (const a of [0, 1, 2, 3]) { b.warp(x, y); b.wait(1.2); if (p.mode === 'afloat') on++; g.view.yaw = a * Math.PI / 2; for (let k = 0; k < 40 && p.mode === 'afloat'; k++) b.wait(0.5, { fwd: 1 }); if (p.mode === 'foot') ways++; } if (ways < 2 || on < 4) bad.push(`${x.toFixed(0)},${y}: ${on} ${ways}`); } check('the river floats the raft, with ways out', !bad.length, bad.join('  '));
  let fell = 0; for (const x of [345, 348, 350, 352, 355]) { b.warp(x, 246, 74); b.wait(8, { fwd: 1 }); if (p.rescues) fell++; p.rescues = 0; g.view.yaw = Math.PI; } check('nobody is hurt jumping the falls', fell === 0, `${fell} rescues`);
});
part('Walking speed', () => {
  const far = (pace, run) => { fresh(); g.pace = pace; b.warp(735, 695); g.view.yaw = 0; b.wait(0.2); const z = p.z; b.wait(2, { fwd: 1, run }); return (z - p.z) / 2; };
  for (const [pace, run, want] of [[undefined, false, 3], [1, true, 6], [0.5, false, 1.5], [0.5, true, 3], [3, false, 9], [3, true, 18]]) { const v = far(pace, run); check(`speed ${pace ?? 'usual'}${run ? ', running' : ''}`, Math.abs(v - want) < want * 0.04, v.toFixed(2)); }
  // flat out at the walls of a hangar, from inside: nothing lets Luke through
  fresh(); g.pace = 3; const h = b.w.sites.hangar, c = h.at(0, 0); let out = 0; for (let a = 0; a < 6.28; a += 0.13) { p.x = c[0]; p.z = c[1]; p.y = h.floor; p.on = true; p.mode = 'foot'; g.view.yaw = a; b.wait(2.5, { fwd: 1, run: true }); const e = h.at(1, 0), f = h.at(0, 1), dx = p.x - c[0], dz = p.z - c[1], side = dx * (e[0] - c[0]) + dz * (e[1] - c[1]), back = dx * (f[0] - c[0]) + dz * (f[1] - c[1]); if (back > 14 || (Math.abs(side) > 17 && back > -14)) out++; } check('walls still hold at top speed', out === 0, String(out)); // the open door is at the front
});
part('Boat up the river', () => {
  fresh(); const B = S().boat; B.has = ['key', 'plug', 'fuel']; B.ready = true; S().pages.push('boat'); B.load = ['engine']; S().items.engine.at = 'boat'; Object.assign(B, { x: X(735), z: Z(972), yaw: 0.8 }); S().mode = 'boat';
  check('sails in from the sea and up to the Bridge', b.boatTo(X(530), Z(815), 3), b.at()); { const j = L.RIVER_JETTY[1]; check('sails to the river Jetty', b.boatTo(X(j[0] + 3), Z(j[1]), 1.5), b.at()); g.stop(); check('steps onto the river Jetty', S().mode === 'foot' && p.y > 1 && p.mode === 'foot', b.at()); check('walks up to the road and back', b.to(485, 797, 1.5) && b.to(j[0] - 2, j[1], 1), b.at()); use('boat', /Get in/); }
  check('sails under the Bridge', b.boatTo(X(521), Z(750), 3), b.at());
  check('sails on to the top of the flat water', b.boatTo(X(372), Z(402), 5), b.at()); let top = 1e9, said = b.log.length; for (let t = 0; t < 25; t += DT) { g.step({ ...b.still, fwd: 1 }, DT); top = Math.min(top, V(S().boat.z)); }
  check('the falls stop it', top > 370 && S().mode === 'boat' && S().boat.v < 0.5 && b.log.slice(said).some(l => l[0] === 'say'), `${top.toFixed(0)} ${b.at()}`); check('it can turn round and sail back out', b.boatTo(X(530), Z(815), 3, { limit: 600 }) && b.boatTo(X(735), Z(972), 4, { limit: 600 }), b.at()); check('with its load still on board', S().boat.load.includes('engine'));
});
part('Solid things', () => {
  fresh(); const { w } = b, flat = (x, z, r) => { const h = w.ground(x, z); for (let a = 0; a < 6.28; a += 0.4) for (const q of [r / 2, r]) { const s = w.surface(x + Math.cos(a) * q, z + Math.sin(a) * q, h + 2); if (s.deck || s.steep > 0.45 || s.h < 1 || Math.abs(s.h - h) > 2.5) return false; } return true; };
  const alone = ([x, y, z, s], r) => flat(x, z, r) && [...w.trees, ...w.rocks].every(q => (q[0] === x && q[2] === z) || Math.hypot(q[0] - x, q[2] - z) > r + 2.5) && !w.solids.some(q => Math.hypot(q.cx - x, q.cz - z) < r + Math.hypot(q.w, q.d) / 2);
  const big = w.rocks.filter(r => r[3] > 1.1), small = w.rocks.filter(r => r[3] < 1.1); check('rocks are clearly small or clearly large', small.length > 200 && big.length > 200 && small.every(r => r[3] < 0.95) && big.every(r => r[3] >= 1.2), `${small.length} ${big.length}`);
  // Luke runs at each one from eight sides, on and off the middle, jumping too
  const charge = (list, name, pace) => { let deep = 0, through = 0, stuck = 0, n = 0; g.pace = pace; for (const [x, , z, s] of list) for (let k = 0; k < 8; k++) { const a = k * 0.785, off = (k % 3 - 1) * 0.15; b.warp(U(x + Math.cos(a) * (s * 2 + 3)), V(z + Math.sin(a) * (s * 2 + 3))); if (inside(w, p.x, p.z, p.y, 0.4) > 0 || w.surface(p.x, p.z, p.y + 1).steep > 0.6) continue; n++;
    g.view.yaw = Math.atan2(Math.cos(a), Math.sin(a)) + off * 0.3; let close = 1e9; for (let i = 0; i < 150; i++) { g.step({ ...b.still, fwd: 1, run: true, jump: k % 2 && i % 50 === 20 }, DT); deep = Math.max(deep, inside(w, p.x, p.z, p.y, 0.4)); close = Math.min(close, Math.hypot(p.x - x, p.z - z)); } if (close < 0.28 * s + 0.35) through++;
    const at = [p.x, p.y, p.z], home = Math.atan2(x - p.x, z - p.z); let free = false; for (let q = 0; q < 8 && !free; q++) { p.x = at[0]; p.y = p.high = at[1]; p.z = at[2]; p.on = true; g.view.yaw = home + q * 0.785; b.wait(1.5, { fwd: 1 }); free = Math.hypot(p.x - at[0], p.z - at[2]) > 2.5; } if (!free) stuck++; } g.pace = 1; check(`Luke cannot walk through ${name}`, n > 40 && deep < 0.05 && !through, `${n} tries, ${deep.toFixed(2)} m in, ${through} through`); check(`and can always walk away from ${name}`, stuck === 0, `${stuck} of ${n}`); };
  charge(w.trees.filter((q, i) => i % 40 === 0 && flat(q[0], q[2], 4)).slice(0, 25), 'trees', 1); charge(w.trees.filter((q, i) => i % 40 === 5 && flat(q[0], q[2], 4)).slice(0, 25), 'trees at top speed', 3); charge(big.filter(q => flat(q[0], q[2], 4)).slice(0, 25), 'large rocks', 1);
  { let bad = 0, n = 0; for (const [x, , z, s] of w.trees.filter((q, i) => i % 60 === 3 && flat(q[0], q[2], 4))) { b.warp(U(x + 0.3), V(z)); n++; const q = [p.x, p.z]; g.step({ ...b.still, fwd: 0 }, DT); if (Math.hypot(p.x - q[0], p.z - q[1]) > 0.1) bad++; g.view.yaw = -Math.PI / 2; b.wait(3, { fwd: 1 }); if (inside(w, p.x, p.z, p.y, 0.4) > 0.05 && Math.hypot(p.x - x, p.z - z) < 1) bad++; } check('somebody who lands in a tree can walk out', n > 10 && !bad, `${bad} of ${n}`); }
  // the Jeep
  S().jeep.power = true; const J = S().jeep, start = (x, z, yaw) => { Object.assign(J, { x, z, y: w.surface(x, z, 1e4).h, yaw, v: 0, pitch: 0, bank: 0, up: 0, hop: 0, rocky: false }); b.warp(U(x + 3), V(z)); g.enter('jeep'); };
  const ram = (list, name) => { let n = 0, deep = 0, loud = 0, moving = 0, held = 0; for (const [x, z, r] of list) for (let k = 0; k < 6; k++) for (const back of [false, true]) { const a = k * 1.047 + 0.2, d = r + (back ? 5 : 8), sx = x + Math.cos(a) * d, sz = z + Math.sin(a) * d, yaw = Math.atan2(Math.cos(a), Math.sin(a)) + (back ? Math.PI : 0) + (k % 3 - 1) * 0.08; if (V(sz) < 530 || jeepInside(w, sx, sz, w.surface(sx, sz, 1e4).h, yaw) > 0 || !flat(sx, sz, 3)) continue; start(sx, sz, yaw); n++; const was = b.log.length;
      for (let i = 0; i < 260; i++) { g.step({ ...b.still, fwd: back ? -1 : 1 }, DT); deep = Math.max(deep, jeepInside(w, J.x, J.z, J.y, J.yaw)); } if (!back && b.log.slice(was).some(l => l[0] === 'sound' && l[1] === 'bump')) loud++; if (Math.hypot(J.x - x, J.z - z) < r * 0.6) moving++; const at = [J.x, J.z]; for (let i = 0; i < 180; i++) g.step({ ...b.still, fwd: back ? 1 : -1 }, DT); if (Math.hypot(J.x - at[0], J.z - at[1]) < 0.6) held++; }
    check(`the Jeep stops at ${name}`, n > 20 && deep < 0.02 && !moving && loud > n / 5, `${n} tries, ${deep.toFixed(2)} m in, ${moving} through, ${loud} bumps`); check(`and can drive away from ${name}`, held === 0, `${held} of ${n}`); };
  const drives = q => V(q[2]) > 550 && flat(q[0], q[2], 9); ram(w.trees.filter(drives).slice(0, 12).map(q => [q[0], q[2], q[3]]), 'trees'); ram(big.filter(drives).slice(0, 12).map(q => [q[0], q[2], q[3]]), 'large rocks');
  ram(w.solids.filter(q => q.h > 1.5 && q.h < 12 && q.w + q.d > 5 && V(q.cz) > 550 && flat(q.cx, q.cz, 2)).slice(0, 40).map(q => [q.cx, q.cz, Math.min(q.w, q.d) / 2 + 0.3]), 'buildings');
  { let n = 0, stopped = 0, low = 9, high = 0, hops = 0; for (const [x, , z, s] of small.filter(q => V(q[2]) > 550 && alone(q, 5)).slice(0, 20)) for (const a of [0, 1.6, 3.1, 4.7]) { const yaw = Math.atan2(Math.cos(a), Math.sin(a)), sx = x + Math.cos(a) * 8 + Math.cos(yaw) * 0.8, sz = z + Math.sin(a) * 8 - Math.sin(yaw) * 0.8; start(sx, sz, yaw); if (Array.from({ length: 21 }, (_, i) => [sx - Math.sin(yaw) * i, sz - Math.cos(yaw) * i]).some(([a, c]) => jeepInside(w, a, c, w.ground(a, c), yaw) > 0 || !flat(a, c, 2))) continue; J.v = 7; n++; const was = b.log.length; let top = 0; for (let i = 0; i < 100; i++) { g.step({ ...b.still, fwd: 1 }, DT); top = Math.max(top, J.hop || 0); } if (J.v < 3) stopped++; low = Math.min(low, top); high = Math.max(high, top); if (b.log.slice(was).some(l => l[0] === 'sound' && l[1] === 'bump')) hops++; }
    check('the Jeep bounces over small rocks and keeps going', n > 15 && !stopped && hops === n && low > 0.08 && high < 0.5, `${n} tries, ${stopped} stopped, ${hops} hops, ${low.toFixed(2)} to ${high.toFixed(2)} m up`); }
});

part('Jetty crane', () => {
  fresh(); const { w } = b, B = S().boat, [[ax, ay], [bx, by]] = L.LONG_JETTY, n = Math.hypot(bx - ax, by - ay), ux = (bx - ax) / n, uy = (by - ay) / n, yaw = Math.atan2(-ux, -uy); let tried = 0, off = 0, far = 0;
  const lift = (x, y) => { Object.assign(S().jeep, { x: X(575), z: Z(627), load: ['engine'] }); S().items.engine.at = 'jeep'; Object.assign(B, { x: X(x), z: Z(y), yaw, load: [], space: 'out' }); b.warp(585, 607, 3); if (!b.use('crane', /Use the crane|onto the Boat/)) return null; return B.load.includes('engine'); };
  for (let d = 0; d <= n + 2; d += 2) for (const s of [-3.4, 3.4]) { const x = ax + ux * d - uy * s, y = ay + uy * d + ux * s; if (!boatFits(w, X(x), Z(y), yaw)) continue; tried++; if (!lift(x, y)) off++; } check('the crane reaches a Boat anywhere along the Jetty', tried > 15 && !off, `${off} of ${tried}`);
  for (const [x, y] of [[640, 580], [530, 570]]) if (lift(x, y) !== false) far++; check('but not one out at sea', !far, String(far));
  { // and back again
    const J = S().jeep, set = (jeep, boat, near) => { for (const k of ['engine', 'wing', 'radiator', 'propeller']) S().items[k] = { ...S().items[k], at: 'world', space: 'out', x: 0, z: 0, y: 0 }; J.load = jeep; B.load = boat; for (const k of jeep) if (k !== 'planks') S().items[k].at = 'jeep'; for (const k of boat) S().items[k].at = 'boat'; Object.assign(J, near ? { x: X(575), z: Z(627) } : { x: X(700), z: Z(700) }); Object.assign(B, { x: X(592.5), z: Z(603), yaw, space: 'out' }); b.warp(585, 607, 3); }, at = k => S().items[k].at;
    set(['planks'], ['engine'], true); use('crane', /Lift the engine onto the Jeep/); check('the engine is off the Boat and on the Jeep', at('engine') === 'jeep' && !B.load.length && J.load.join() === 'planks,engine', JSON.stringify([J.load, B.load]));
    use('crane', /Lift the engine onto the Boat/); check('and can go back again', at('engine') === 'boat' && B.load.join() === 'engine' && J.load.join() === 'planks');
    set([], ['radiator', 'propeller'], true); use('crane', /Lift everything onto the Jeep/); check('small parts go together', J.load.length === 2 && !B.load.length);
    set([], ['wing'], false); use('crane', /Lift the left wing onto the Jetty/); check('with no Jeep it goes on the Jetty', at('wing') === 'world' && Math.abs(S().items.wing.y - 1.25) < 0.05 && !B.load.length, JSON.stringify(S().items.wing)); g.load(g.save()); check('and is still there after loading', S().items.wing.at === 'world' && S().items.wing.y > 1);
    use('crane', /Lift the left wing onto the Boat/); check('and back on the Boat', at('wing') === 'boat' && S().boat.load.join() === 'wing');
    use('crane', /Lift the left wing onto the Jetty/); Object.assign(S().jeep, { x: S().items.wing.x - 3, z: S().items.wing.z + 6, power: true, y: 1.25 }); S().pages.push('jeep'); check('the Jeep can winch it off the Jetty', b.use('wing', /Winch the left wing/) && at('wing') === 'jeep', b.why);
  }
  { const c = w.solids.filter(q => Math.hypot(q.cx - X(L.CRANE[0]), q.cz - Z(L.CRANE[1])) < 0.2).sort((p, q) => q.w - p.w)[0]; let gap = 0; for (const s of [-1, 1]) for (const t of [-1, 1]) if (w.ground(c.cx + s, c.cz + t) < c.cy - c.h / 2) gap++; check('the crane stands on a block that reaches the sea bed', c.w > 2 && !gap && Math.abs(c.cy + c.h / 2 - 1.25) < 0.05, JSON.stringify(c)); }
  check('Luke can walk round the crane on its block', b.to(588.1, 607.2, 0.4) && Math.abs(p.y - 1.25) < 0.05, b.at());
  Object.assign(S().boat, { x: X(587.6), z: Z(607.5), yaw, load: [] }); check('a Boat saved where the block is', !boatFits(w, S().boat.x, S().boat.z, yaw)); g.load(g.save()); check('is moved clear on loading', boatFits(w, S().boat.x, S().boat.z, S().boat.yaw) && Math.hypot(S().boat.x - X(587.6), S().boat.z - Z(607.5)) < 6, JSON.stringify(S().boat));
});

part('Jeep anywhere', () => {
  fresh(); const { w } = b, J = S().jeep; J.power = true; S().pages.push('jeep'); const put = (x, y, yaw) => { Object.assign(J, { x: X(x), z: Z(y), y: w.surface(X(x), Z(y), 1e4).h, yaw, v: 0, up: 0, hop: 0, pitch: 0, bank: 0 }); if (S().mode === 'jeep') g.stop(); b.warp(x + 3, y); g.enter('jeep'); return jeepFits(w, J.x, J.z, J.y, yaw); };
  // everywhere it can get to from a place, as squares of 1.5 m
  const reach = (x, y, from = 0) => { const sx = X(x), sz = Z(y), seen = new Set(['0,0']), q = [[0, 0, w.surface(sx, sz, 1e4).h]]; for (let h = 0; h < q.length; h++) { const [i, j, c] = q[h]; for (let a = -1; a < 2; a++) for (let e = -1; e < 2; e++) { const k = (i + a) + ',' + (j + e); if (seen.has(k)) continue; const px = sx + (i + a) * 1.5, pz = sz + (j + e) * 1.5, s = w.surface(px, pz, c + 1.2).h; if (V(pz) < from || Math.abs(s - c) > 1.3 || !jeepFits(w, px, pz, s, Math.atan2(-a, -e))) continue; seen.add(k); q.push([i + a, j + e, s]); } } return q.map(([i, j, h]) => [U(sx + i * 1.5), V(sz + j * 1.5), h]); };
  const got = (l, x, y, r = 5) => l.some(p => Math.hypot(p[0] - x, p[1] - y) < r), west = reach(345, 850), east = reach(560, 778);
  check('it cannot cross the broken Bridge', !jeepFits(w, X(521), Z(785), 1.5, 1.57)); check('but the rapids are a way round', got(west, 560, 778, 12) && got(east, 480, 793, 6)); check('and nowhere further down the river', !got(reach(345, 850, 400), 560, 778, 12));
  { put(345, 850, 0.5); const ok = b.jeepTo(420, 440, 5, { limit: 900 }); const hint = NUDGES.find(q => q[1].includes("can't cross the Bridge"))[0]; check('no hint about the Bridge once it is over the river', !hint(g)); check('drives from the Outpost through the rapids', ok && !S().bridge, b.at()); const back = b.jeepTo(345, 850, 5, { limit: 900 }); check('and back again', back, b.at()); check('the hint is back there', hint(g)); }
  { let n = 0, bad = ''; for (let x = 346; x < 394; x += 3) for (let y = 360; y < 380; y += 3) { if (!put(x, y, -1.57)) continue; g.stop(); if (S().mode === 'jeep') { n++; continue; } b.wait(3); if (p.mode !== 'foot' || Math.hypot(p.x - J.x, p.z - J.z) > 5) bad += ` ${x},${y}`; } check('Luke stays in the Jeep in the rapids, and is never swept away from it', n > 10 && !bad, n + bad); } check('it can go up the Mountain', Math.max(...east.filter(p => p[1] < 480).map(p => p[2])) > 25); check('and to the Mountain Wreck', got(east, 434, 395, 14));
  check('it can drive with its wheels in the sea', east.filter(p => p[2] < 0.05).length > 200 && Math.min(...east.map(p => p[2])) > -0.45);
  check('starts on the way up', put(440, 470, 0)); { const y0 = J.y; const ok = b.jeepTo(438, 408, 4); check('drives up to the Mountain', ok && J.y > y0 + 1, b.at()); }
  { put(440, 470, 0); g.view.yaw = 0; let top = 0, bad = 0; const was = b.log.length; for (let i = 0; i < 1800; i++) { g.step({ ...b.still, fwd: 1 }, DT); top = Math.max(top, J.y); if (J.y < w.surface(J.x, J.z, J.y + 1).h - 1) bad++; } check('stops where it gets too steep, and says so', top > 4 && !bad && Math.abs(J.v) < 0.5 && b.log.slice(was).some(l => l[0] === 'say' && /steep|deep/i.test(l[1].text)), `${top.toFixed(1)} ${b.at()} ${b.log.slice(was).filter(l => l[0] === 'say').map(l => l[1].text).join('|')}`); const at = [J.x, J.z]; for (let i = 0; i < 240; i++) g.step({ ...b.still, fwd: -1 }, DT); check('and can back away', Math.hypot(J.x - at[0], J.z - at[1]) > 1.5, b.at()); }
  { let n = 0, bad = 0, wet = 0; for (const [x, y] of east.filter((p, i) => p[2] < 0.6 && p[2] > 0.3 && i % 40 === 0).slice(0, 30)) { const s = w.sample(X(x), Z(y)); let yaw = 0, low = 9; for (let a = 0; a < 6.28; a += 0.3) { const h = w.ground(X(x) - Math.sin(a) * 6, Z(y) - Math.cos(a) * 6); if (h < low) { low = h; yaw = a; } } if (!put(x, y, yaw) || low > -0.6) continue; void s; n++; for (let i = 0; i < 400; i++) { g.step({ ...b.still, fwd: 1 }, DT); wet = Math.min(wet, w.ground(J.x, J.z)); } const at = [J.x, J.z]; for (let i = 0; i < 240; i++) g.step({ ...b.still, fwd: -1 }, DT); if (Math.hypot(J.x - at[0], J.z - at[1]) < 1) bad++; } check('driven at the sea, it stops in the shallows and can come back', n > 8 && !bad && wet > -0.6, `${bad} of ${n}, ${wet.toFixed(2)}`); }
});

part('Parachute', () => {
  fresh(); const CH = ['chute1', 'chute2', 'chute3'], spots = Object.fromEntries(CH.map(k => [k, [S().items[k].x, S().items[k].z]])); for (const k of CH) { b.warp(k === 'chute3' ? 434 : k === 'chute1' ? 664 : 716, k === 'chute3' ? 392 : 733); use(k, /Pick up the parachute/); }
  const jump = (yaw, steer = {}, aim = null) => { b.warp(...L.SUMMIT, 1e4); p.rescues = 0; g.view.yaw = yaw; b.wait(0.2); let t = 0; for (; t < 6 && p.mode === 'foot' && p.y > 80; t += DT) g.step({ ...b.still, fwd: 1, run: true, jump: p.on && t > 0.35 }, DT); const ok = p.mode === 'chute'; for (t = 0; t < 120 && p.mode === 'chute'; t += DT) { if (aim !== null) { g.view.yaw = aim; if (b.w.sample(p.x, p.z).home && b.w.ground(p.x, p.z) > 1) aim += 0.02; } g.step({ ...b.still, ...steer }, DT); } return [ok, t]; };
  b.warp(...L.SUMMIT); S().t = 100; check('no hint at the top: it is a secret', !g.tip(false) && !g.tip(true), g.tip(false));
  { b.warp(...L.SUMMIT); const s = g.save(), [ok, t] = jump(0); check('opens after a jump to the north', ok, b.at()); check('floats down slowly into the sea', t > 15 && p.y < 1, `${t.toFixed(0)} s, ${b.at()}`); b.wait(1); check('and into the Life Raft', p.mode === 'afloat' && p.rescues === 0, b.at()); check('one parachute is used up', ['chute1', 'chute2', 'chute3'].filter(g.has).length === 2);
    { const [q] = CH.filter(k => !g.has(k)), now = S().items[q]; check('and it is back where it was found', now.at === 'world' && now.x === spots[q][0] && now.z === spots[q][1], JSON.stringify(now)); const [u, v2] = q === 'chute3' ? [434, 392] : [q === 'chute1' ? 664 : 716, 733]; b.warp(u, v2); use(q, /Pick up the parachute/, 'it can be picked up again'); }
    for (const yaw of [0.8, 1.6, 2.4, 3.1, 3.9, 4.7, 5.5]) { g.load(s); const [o, d] = jump(yaw, { fwd: yaw > 3 ? 1 : 0 }); b.wait(1.5); check(`lands safely, heading ${yaw}`, o && d < 119 && p.rescues === 0 && p.mode !== 'chute', `${o} ${d.toFixed(0)} s ${p.rescues} ${b.at()}`); }
    { const [hx, hy] = L.PLACES.Plane, aim = Math.atan2(X(L.SUMMIT[0]) - X(hx), Z(L.SUMMIT[1]) - Z(hy)); for (const off of [-0.12, 0, 0.12]) { g.load(s); const [o, d] = jump(0, { fwd: 1 }, aim + off); b.wait(0.5); check(`far enough for Home Island, ${off} off the line`, o && w0(), `${d.toFixed(0)} s ${b.at()}`); } function w0() { return p.y > 0.3 && b.w.sample(p.x, p.z).home; } }
    g.load(s); b.warp(...L.SUMMIT); g.view.yaw = 0; b.wait(6, { fwd: 1 }); check('walking off does not open it', ['chute1', 'chute2', 'chute3'].every(g.has)); }
  for (const k of CH) S().items[k].at = 'used'; g.load(g.save()); check('an older save gets its used ones back', CH.every(k => S().items[k].at === 'world' && S().items[k].x === spots[k][0]));
});
part('Rules', () => {
  fresh(); check('walking speed is a number before the first step', p.speed === 0); b.warp(...L.homeAt(708, 208)); S().items.radiator.at = 'hand'; S().hand = 'radiator'; const q = L.homeAt(680, 222); b.follow([[X(q[0]), Z(q[1])]], { limit: 20 }); check('no Life Raft with a heavy part', p.mode === 'foot' && b.log.some(l => l[1]?.text?.includes('would sink')), b.at());
  b.warp(430, 313, 46); b.follow([[X(430), Z(300)]], { limit: 6 }); check('no ladder with a heavy part', p.y < 47, b.at()); S().hand = 'ball'; b.warp(430, 313, 46); b.follow([[X(430), Z(298.5)]], { limit: 10, near: 0.5 }); check('but a beach ball is fine', p.y > 49, b.at());
  S().hand = null; S().t = 0; S().quiet = 601; b.wait(1); check('a hint after ten quiet minutes', S().pages.some(k => k.startsWith('nudge'))); g.stuck(); check('stuck: rescued', p.rescues > 0);
});
console.log(failed ? `\n${failed} FAILED` : '\nALL PASSED'); process.exitCode = failed ? 1 : 0;
