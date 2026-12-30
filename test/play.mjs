// Plays the whole game: every part, every vehicle and each ending. Then the side trips. No spoilers in what it prints.
import { DT, makeBot } from './bot.mjs';
import { X, Z, U, V } from '../src/world/world.js';
import * as L from '../src/world/layout.js';
import { TRACK } from '../src/world/rooms.js';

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
  function crane() { b.to(586.6, 609, 2); use('crane', /Use the crane/); }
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
  const far = (pace, run) => { fresh(); g.pace = pace; b.warp(735, 640); g.view.yaw = 0; b.wait(0.2); const z = p.z; b.wait(2, { fwd: 1, run }); return (z - p.z) / 2; };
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
part('Parachute', () => {
  fresh(); const CH = ['chute1', 'chute2', 'chute3'], spots = Object.fromEntries(CH.map(k => [k, [S().items[k].x, S().items[k].z]])); for (const k of CH) { b.warp(k === 'chute3' ? 434 : k === 'chute1' ? 664 : 716, k === 'chute3' ? 392 : 733); use(k, /Pick up the parachute/); }
  const jump = (yaw, steer = {}) => { b.warp(...L.SUMMIT, 1e4); p.rescues = 0; g.view.yaw = yaw; b.wait(0.2); let t = 0; for (; t < 6 && p.mode === 'foot' && p.y > 80; t += DT) g.step({ ...b.still, fwd: 1, run: true, jump: p.on && t > 0.35 }, DT); const ok = p.mode === 'chute'; for (t = 0; t < 120 && p.mode === 'chute'; t += DT) g.step({ ...b.still, ...steer }, DT); return [ok, t]; };
  { b.warp(...L.SUMMIT); const s = g.save(), [ok, t] = jump(0); check('opens after a jump to the north', ok, b.at()); check('floats down slowly into the sea', t > 15 && p.y < 1, `${t.toFixed(0)} s, ${b.at()}`); b.wait(1); check('and into the Life Raft', p.mode === 'afloat' && p.rescues === 0, b.at()); check('one parachute is used up', ['chute1', 'chute2', 'chute3'].filter(g.has).length === 2);
    { const [q] = CH.filter(k => !g.has(k)), now = S().items[q]; check('and it is back where it was found', now.at === 'world' && now.x === spots[q][0] && now.z === spots[q][1], JSON.stringify(now)); const [u, v2] = q === 'chute3' ? [434, 392] : [q === 'chute1' ? 664 : 716, 733]; b.warp(u, v2); use(q, /Pick up the parachute/, 'it can be picked up again'); }
    for (const yaw of [0.8, 1.6, 2.4, 3.1, 3.9, 4.7, 5.5]) { g.load(s); const [o, d] = jump(yaw, { fwd: yaw > 3 ? 1 : 0 }); b.wait(1.5); check(`lands safely, heading ${yaw}`, o && d < 119 && p.rescues === 0 && p.mode !== 'chute', `${o} ${d.toFixed(0)} s ${p.rescues} ${b.at()}`); }
    g.load(s); b.warp(...L.SUMMIT); g.view.yaw = 0; b.wait(6, { fwd: 1 }); check('walking off does not open it', ['chute1', 'chute2', 'chute3'].every(g.has)); }
  for (const k of CH) S().items[k].at = 'used'; g.load(g.save()); check('an older save gets its used ones back', CH.every(k => S().items[k].at === 'world' && S().items[k].x === spots[k][0]));
});
part('Rules', () => {
  fresh(); check('walking speed is a number before the first step', p.speed === 0); b.warp(...L.homeAt(708, 208)); S().items.radiator.at = 'hand'; S().hand = 'radiator'; const q = L.homeAt(680, 222); b.follow([[X(q[0]), Z(q[1])]], { limit: 20 }); check('no Life Raft with a heavy part', p.mode === 'foot' && b.log.some(l => l[1]?.text?.includes('would sink')), b.at());
  b.warp(430, 313, 46); b.follow([[X(430), Z(300)]], { limit: 6 }); check('no ladder with a heavy part', p.y < 47, b.at()); S().hand = 'ball'; b.warp(430, 313, 46); b.follow([[X(430), Z(298.5)]], { limit: 10, near: 0.5 }); check('but a beach ball is fine', p.y > 49, b.at());
  S().hand = null; S().t = 0; S().quiet = 601; b.wait(1); check('a hint after ten quiet minutes', S().pages.some(k => k.startsWith('nudge'))); g.stuck(); check('stuck: rescued', p.rescues > 0);
});
console.log(failed ? `\n${failed} FAILED` : '\nALL PASSED'); process.exitCode = failed ? 1 : 0;
