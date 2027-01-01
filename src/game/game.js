// The rules of the game: what is where, what can be done, and what happens. No three.js, so scripts can play it.
import * as L from '../world/layout.js';
import { clamp, pathDist } from '../world/maths.js';
import { X, Z, U, V } from '../world/world.js';
import { HIDDEN, trackAt, TRACK } from '../world/rooms.js';
import { TUNNEL } from '../world/below.js';
import { newPlayer, place, rescue, step } from '../player.js';
import { ITEMS, PARTS, NUDGES, DRINKS, HEAP, ROCKS } from './text.js';
import { baseStep, baseThings, setBase } from './base.js';
import { bikeHome, bikeStep, bikeThings, freshBike } from './bike.js';
import { boatFits, drive, from, hitsWall, jeepStop, LAUNCH, offshore, wrap, riverDepth } from './vehicles.js';
import { makeBalls } from './balls.js';
import { movers } from './movers.js';
import { board, docked, found, setLever, subAct, subStep, turnDial } from './deep.js';
import { freshBase, freshSubs, moor, sendHome, subThings } from './subs.js';
import { GOOD_AT, GOODS, RUBY, SIGHTS } from '../world/deep.js';
import { tubeStep, tubeThings } from './tube.js';
import { belowStep, belowThings, CODE } from './below.js';
import { mend, panelThings, START } from './fuses.js';
import { CHUTES, makeRides } from './ride.js';
import { AIR, diveStep, diveThings, diving, dry, washOut } from './dive.js';
import { aboard, airlock, dress, freshStar, jetStep, jetting, leap, setStar, starStep } from './starship.js';
import { soarStep, startSoaring, stopSoaring, under } from './soar.js';
import { EDGE } from '../world/isles.js';
import { FLOWERS, glideStep, pickFlower, teaDoes, teaFlight, teaKeys, teaPace } from './glass.js';
import { dinghyHome, dinghyStep, dragonStep, freshIsles, isleSlow, isleStep, isleStop, isleThings, isleWalk, setIsles, wolfAt, wolfStep } from './isles.js';

export const ESCAPE = 1000, FAR_OUT = 330;
export const AREAS = [ // name, how near, places
  ['Home Island', 45, [L.PLACES.Plane, L.PLACES.Crate]], ['Bay', 45, [L.PLACES.Bay, L.PLACES.Jetties]], ['Airfield', 62, [L.PLACES.Runway, L.PLACES.Hangars, [780, 660]]], ['Bridge', 26, [L.BRIDGE[0], L.BRIDGE[1]]],
  ['Outpost', 62, [L.PLACES.Outpost]], ['Hill', 34, [L.PLACES.Hill]], ['Mountain', 55, [L.PLACES['Mountain Wreck'], L.SUMMIT, [420, 290]]]];

export function makeGame(w, rooms, on = () => {}) {
  const p = newPlayer(0, 0), view = { yaw: 0, pitch: 0 }, O = w.spots, wreck = n => w.wrecks.find(k => k.name === n);
  const spaceOf = id => (id === 'out' ? w : rooms[id]);
  const g = { p, view, on, w, rooms, balls: null, shell: null, count: 0, show: 0, calling: null, gun: 0, shot: 0, lie: 0, hold: false, soft: 1, label: null, target: null, before: null, ended: null };
  const beside = (name, dx, dz, yaw = 0) => { const k = wreck(name), [x, z] = k.at(dx, dz); return [x, w.surface(x, z, k.y + 2).h, z, k.rot + yaw]; };

  function fresh() {
    const S = { v: 1, t: 0, quiet: 0, space: 'out', mode: 'foot', hand: null, items: {}, pages: [], nudged: [], areas: [], seen: {}, did: {}, fitted: [], bridge: false, heap: false, crack: false, secret: false, safe: false, music: true, radio: 0, gramophone: false, peach: false, fed: false, toot: 0, trolley: TUNNEL.from + 0.8, popped: 0, gunfree: -1, shelf: false, sights: [], lit: false, levers: [...START], ended: false,
      jeep: { x: X(L.JEEP_START.x), z: Z(L.JEEP_START.y), y: 0, yaw: L.JEEP_START.yaw, v: 0, pitch: 0, bank: 0, power: false, load: [] },
      boat: { x: X(L.JETTY_BOAT.x), z: Z(L.JETTY_BOAT.y), y: 0, yaw: L.JETTY_BOAT.yaw, v: 0, load: [], has: [], ready: false, space: 'out' },
      plane: { x: w.plane.x, z: w.plane.z, y: 0, yaw: w.plane.yaw, v: 0, pitch: 0, bank: 0, air: false, out: false }, cart: { s: 0.6, right: false, smashed: false } };
    S.jeep.y = w.ground(S.jeep.x, S.jeep.z);
    const put = (id, [x, y, z, yaw = 0], space = 'out') => { S.items[id] = { at: 'world', space, x, y, z, yaw }; };
    put('map', O.crate); put('compass', O.compass); put('key', O.key); put('plug', O.plug); put('poem', O.poem); put('diamond1', O.diamond1); put('diamond2', O.diamond2); put('radiator', O.radiator); put('battery', O.battery); put('fuel', O.fuel); put('engine', O.engine); put('planks', [...O.planks, O.planksTurn]);
    put('propeller', beside("Sophia's Revenge", -2.4, -3.4, 0.6)); put('door', beside('Nic Cage', -2, -0.6, 0.3)); put('wing', beside('Holly Dolly', -4.4, 0.4, 0.25));
    put('lantern', rooms.mine.spots.lantern, 'mine'); put('cavemap', rooms.below.spots.safe, 'below'); put('giant', rooms.mine.spots.giant, 'mine'); rooms.sea.spots.gems.forEach((q, i) => put('gem' + (i + 1), q, 'sea'));
    S.subs = freshSubs(); S.sub = 'yellow'; S.base = freshBase(); S.bike = freshBike(w); for (const id of ['wheels', 'bikemotor', 'bikekey']) put(id, O[id]); S.landed = []; for (const id of GOODS) { const [x, y, z] = GOOD_AT[id]; S.items[id] = { at: 'deep', x, y, z, yaw: x }; }
    CHUTES.forEach((id, i) => put(id, CHUTE_AT[i]())); S.items.mgun = { at: 'none' }; put('circuit1', O.circuit1); put('circuit2', O.circuit2); put('grapple', rooms.sea.spots.crate, 'sea');
    S.items.ruby = { at: 'deep', x: RUBY[0], y: RUBY[1], z: RUBY[2], yaw: 0.4 }; { const { ruby, ...more } = freshIsles(g, put); Object.assign(S, more, { ruby }); } S.star = freshStar(g, put); return S;
  }
  const S = () => g.S, CHUTE_AT = [() => { const h = w.sites.hangar, [x, z] = h.at(-16.1, 7.6); return [x, h.floor, z, 0.4]; }, () => { const h = w.sites.hangar2, [x, z] = h.at(15.9, 5.4); return [x, h.floor, z, 1.9]; }, () => beside("Sophia's Revenge", 1.3, 2.6, 0.5)];
  g.putChute = id => { const [x, y, z, yaw] = CHUTE_AT[CHUTES.indexOf(id)](); g.S.items[id] = { at: 'world', space: 'out', x, y, z, yaw }; }; g.wall = (x, z, y, r) => hitsWall(w, x, z, y, r);
  function apply() { // make the world agree with the state
    const s = g.S; w.bridge.fix(s.bridge); rooms.mine.boards.off = s.cart.smashed; rooms.mine.door.off = s.secret; g.door = 0; rooms.below.shelf.off = s.shelf; rooms.below.shelfOpen.off = !s.shelf; g.shelf = g.knock = 0; g.sub = g.sea = null; g.gate = g.hiss = 0; g.spin = null; setBase(g); setIsles(g); setStar(g);
    const i = w.solids.indexOf(w.plane.solid); if (s.plane.out && i >= 0) w.solids.splice(i, 1); if (!s.plane.out && i < 0) w.solids.push(w.plane.solid);
    g.shell = { x: 5.4, z: 4.6, yaw: 0, i: 0, rest: 3, happy: 0, walk: 0, t: 0 }; g.balls = makeBalls(w, rooms); g.rides ||= makeRides(g, { sound }); g.rides.reset(); g.landed = null; g.count = g.show = 0; g.calling = null; g.ended = null; g.label = g.target = null; p.duck = false; g.flying = g.aloft = g.warned = false;
  }
  g.start = () => { g.S = fresh(); g.before = null; apply(); const [x, y] = L.PLACES.Plane; place(w, p, X(x), Z(y)); p.space = 'out'; view.yaw = Math.atan2(p.x - w.plane.x, p.z - w.plane.z); view.pitch = 0; on('start'); };
  g.save = () => { const s = g.S, wet = diving(g) ? dry(g) : s.space === 'orbit' ? airlock(g) : null, land = wet ? wet.p : s.mode === 'dragon' ? g.from : p.mode === 'fly' ? (under(g, heavyHand()).firm ? [p.x, p.z, p.y] : p.safe) : p.mode === 'ladder' || p.mode === 'chute' || (p.mode === 'foot' && !p.on) ? p.safe : [p.x, p.z, p.y]; if (s.mode === 'sub') return JSON.stringify({ ...s, space: 'deep', subs: { ...s.subs, [g.sub.id]: { ...s.subs[g.sub.id], y: g.sub.y } }, p: [g.sub.x, g.sub.z, g.sub.y, view.yaw, view.pitch] }); return JSON.stringify({ ...s, space: wet?.space || s.space, mode: ['jeep', 'boat', 'plane', 'bike', 'dinghy'].includes(s.mode) ? s.mode : 'foot', p: [...land, view.yaw, view.pitch] }); };
  g.load = text => {
    const s = JSON.parse(text); if (s.v !== 1 || !s.p) throw new Error('Old save'); { const f = fresh(); g.S = { ...f, ...s, items: { ...f.items, ...Object.fromEntries(Object.entries(s.items).filter(([id]) => ITEMS[id])) } }; /* things that older versions had are left out */ if (g.S.items.ruby.at === 'deep') g.S.items.ruby = f.items.ruby; /* it used to lie where nobody could find it */ for (const id of CHUTES) if (g.S.items[id].at === 'used') g.putChute(id); for (const i of Object.values(g.S.items)) if (i.at === 'world' && i.space === 'out' && i.moved) i.y = w.surface(i.x, i.z, i.y + 1.2).h; /* the land may have changed since */ if (!g.S.lit && g.S.pages.includes('sub')) mend(g.S); /* the submarine used to work without */ } apply(); const [x, z, y, yaw, pitch] = s.p; p.space = s.space;
    if (s.plane.air) Object.assign(g.S.plane, LAUNCH, { y: 0, v: 0, air: false, pitch: 0, bank: 0 });
    { const v = g.S.boat; if (v.space === 'out' && !boatFits(w, v.x, v.z, v.yaw)) out: for (let r = 0.3; r < 8; r += 0.3) for (let a = 0; a < 6.28; a += 0.3) { const q = v.x + Math.cos(a) * r, t = v.z + Math.sin(a) * r; if (boatFits(w, q, t, v.yaw)) { v.x = q; v.z = t; break out; } } } // something new was built where it was left
    if (s.mode === 'sub') { board(g); Object.assign(p, { x, z, y, mode: 'foot', on: true, vy: 0 }); } else { for (const v of Object.values(g.S.subs)) v.y = 0; place(spaceOf(s.space), p, x, z, y + 0.5); } view.yaw = yaw; view.pitch = pitch; for (const k of ['jeep', 'boat', 'plane', 'bike', 'dinghy']) g.S[k].v = 0; Object.assign(g.S.bike, { fly: false, bank: 0 }); if (s.hand === 'ball') g.S.hand = 'ball'; on('start');
  };

  // ---- small helpers ----
  g.say = (text, seconds = 3) => on('say', { text, seconds });
  const sound = n => on('sound', n), name = id => (id === 'ball' ? 'beach ball' : ITEMS[id].name), an = id => 'the ' + name(id);
  g.found = id => g.S.items[id].at !== 'world' || !!g.S.items[id].moved; g.visited = a => g.S.areas.includes(a); g.has = id => g.S.items[id].at === 'pack';
  g.page = id => { if (g.S.pages.includes(id)) return; g.S.pages.push(id); g.S.quiet = 0; on('journal', id); };
  const did = id => { g.S.did[id] = true; };
  g.sp = () => spaceOf(g.S.space);
  const parts = v => v.load.filter(id => id !== 'planks' && id !== 'ball'), big = id => ITEMS[id]?.kind === 'big', heavyHand = () => g.S.hand && g.S.hand !== 'ball' && !ITEMS[g.S.hand].light; // light things can go up ladders and in the Life Raft
  function room(v, id) { if (id === 'ball') return !v.load.includes('ball'); if (id === 'planks') return v === g.S.jeep && !v.load.includes('planks'); const l = parts(v); return big(id) ? !l.length : !l.some(big); }
  g.take = id => {
    const i = g.S.items[id], k = ITEMS[id]; g.S.quiet = 0; i.moved = true; sound(k.gem ? 'gem' : 'pick');
    if (k.kind === 'pack') { i.at = 'pack'; g.say(k.gem ? 'A diamond! A real one!' : `The ${k.name} is in your backpack`); } else { i.at = 'hand'; g.S.hand = id; g.put = null; }
    if (id === 'giant' && !g.S.pages.includes('giant')) { g.page('giant'); g.say('It is ENORMOUS! It will never fit in my backpack. I will have to carry it.', 5); }
    if (id === 'teabook') { g.page(id); on('note', { page: id }); } if (FLOWERS.includes(id)) pickFlower(g, id);
    if (id === 'map') g.page('map'); if (id === 'compass') { g.page(id); g.say('A compass! Now I will always know which way I am facing.', 5); } if (id === 'poem') { g.page('poem'); on('note', { id: 'poem', taken: true }); } if (id === 'diamond2') g.page('scrap'); if (CHUTES.includes(id)) g.page('chute'); if (id === 'scuba' || id === 'whistle' || id === 'collar') g.page(id); if (id === 'key' || id === 'plug' || id === 'fuel') on('found', id); if (id === 'moonboots') { dress(g, id); g.page(id); } if (id === 'crystal1' || id === 'crystal2' || id === 'crystal3') g.page('crystals'); if (id === 'bracelet') { g.page(id); on('bracelet'); } // in the backpack until he says that he wants to wear it
  };
  g.dress = (id, on) => dress(g, id, on);
  function go(space, x, z, y, yaw, how = 'fade') { // to another place, behind a short fade
    g.S.space = p.space = space; place(spaceOf(space), p, x, z, y); if (yaw !== undefined) view.yaw = yaw; view.pitch = 0; g.soft = 1; p.duck = false; on(how); on('space', space);
  }
  g.go = go;
  g.leaveBelow = hatch => {
    if (hatch === 'bunker') { const [x, y, z] = O.hatchBunker; go('out', x - 0.2, z + 1.2, y + 1, Math.PI / 2); }
    if (hatch === 'store') { const [x, y, z] = O.hatchStore, [a, b] = w.sites.store.at(2.2, 1.2); go('out', a, b, y + 1, w.sites.store.rot); }
    if (hatch === 'bridge') { const [x, z] = O.bridgeBank; go('out', x, z, 1.8, Math.atan2(O.hatchBridge[0] - x, O.hatchBridge[2] - z)); }
    sound('hatch');
  };
  const intoBelow = (hatch, x, z, yaw) => ({ label: hatch === 'bridge' ? 'Open the steel door' : 'Open the hatch', hands: true, run: () => { go('below', x, z, 0.5, yaw); sound('hatch'); g.page('below'); g.S.seen['in' + hatch] = 1; } });

  // ---- things within reach ----
  function vehicleThings(t, id) {
    const s = g.S, v = s[id], hand = s.hand, Name = id === 'jeep' ? 'Jeep' : 'Boat', works = id === 'jeep' ? v.power : v.ready, y = v.y + 1, push = (dz, r, label, run, reach) => { const [x, z] = from(v, 0, dz); t.push({ id: id + dz, x, y, z, r, label, run, reach }); }, reach = id === 'boat' ? 7.5 : 2.3;
    const stow = () => { v.load.push(hand); s.hand = null; if (hand !== 'ball') s.items[hand].at = id; sound('stow'); }, small = parts(v).filter(k => !big(k)).at(-1) || (v.load.includes('ball') ? 'ball' : null), heavy = v.load.filter(big);
    // front: get in, or whatever it needs first
    if (!s.pages.includes(id)) push(-0.7, 1.2, 'Read the note', () => { g.page(id); on('note', { page: id }); }, reach);
    else if (id === 'jeep' && !v.power) push(-0.7, 1.2, hand === 'battery' ? 'Fit the battery' : 'Look at the Jeep', () => { if (hand !== 'battery') return g.say('Flat battery. It just goes "tick".'); s.hand = null; s.items.battery.at = 'used'; v.power = true; sound('engine'); g.page('jeepready'); g.say('It runs!'); }, reach);
    else if (id === 'boat' && !v.ready) {
      const give = ['key', 'plug'].find(k => g.has(k)) || (hand === 'fuel' ? 'fuel' : null);
      push(-0.7, 1.4, give === 'key' ? 'Put the key in' : give === 'plug' ? 'Fit the spark plug' : give ? 'Pour in the fuel' : 'Look at the Boat', () => {
        if (!give) { const need = ['key', 'plug', 'fuel'].filter(k => !v.has.includes(k)).map(k => ({ key: 'a key', plug: 'a spark plug', fuel: 'fuel' })[k]); return g.say(`The Boat still needs ${need.join(need.length > 2 ? ', ' : ' and ').replace(/, ([^,]*)$/, ' and $1')}.`); }
        v.has.push(give); s.items[give].at = 'used'; if (give === 'fuel') s.hand = null; sound('stow'); s.quiet = 0; if (v.has.length === 3) { v.ready = true; sound('engine'); g.page('boatready'); g.say('Cough, cough... it runs!'); } else g.say(give === 'fuel' ? 'Glug, glug, glug.' : 'It fits.');
      }, reach);
    } else push(-0.7, 1.4, `Get in the ${Name}`, () => { if (hand) { if (!room(v, hand)) return g.say(`No room for ${an(hand)}. One big thing, or the small ones.`); stow(); } g.enter(id); }, reach);
    if (id === 'jeep' && hand === 'mgun' && v.power) push(0.5, 1.6, 'Bolt the gun onto the Jeep', () => { s.hand = null; s.items.mgun.at = 'mounted'; s.quiet = 0; sound('hammer'); did('mount'); g.page('gunjeep'); g.say('Bang, bang, clonk. Now THAT is a Jeep.', 4); }, reach);
    // back: loading
    const back = id === 'jeep' ? 1.9 : 1.8;
    if (hand && hand !== 'planks' && !(id === 'jeep' && hand === 'mgun' && v.power) && !(id === 'boat' && hand === 'fuel' && !v.ready)) push(back, 0.9, `Put ${an(hand)} in the ${Name}`, () => { if (!room(v, hand)) return g.say(`No room for ${an(hand)}. One big thing, or the small ones.`); stow(); }, reach);
    else if (small) push(back, 0.9, `Take out ${an(small)}`, () => { v.load.splice(v.load.indexOf(small), 1); s.hand = small; if (small !== 'ball') s.items[small].at = 'hand'; sound('pick'); }, reach);
    else if (id === 'jeep' && heavy.length && works) push(back, 0.9, `Lower ${an(heavy.at(-1))}`, () => { const k = heavy.at(-1), [x, z] = from(v, 0, 3.4); if (hitsWall(w, x, z, v.y, 0.8)) return g.say('No room behind the Jeep.'); v.load.splice(v.load.indexOf(k), 1); Object.assign(s.items[k], { at: 'world', space: 'out', x, z, y: w.surface(x, z, v.y + 1).h, yaw: v.yaw }); sound('winch'); }, reach);
  }
  const near = (a, x, z) => Math.hypot(a.x - x, a.z - z);
  // What the Jetty crane would do now: load the Boat from the Jeep or the Jetty or, if there is nothing to load, empty the Boat again.
  function craneJob() {
    const s = g.S, jeep = s.jeep, boat = s.boat, close = near(jeep, O.crane[0], O.crane[2]) <= 45, moored = boat.space === 'out' && pathDist(U(boat.x), V(boat.z), L.LONG_JETTY) <= 12;
    const what = l => (l.length > 1 ? 'everything' : an(l[0])), done = (l, where) => { sound('winch'); did('crane'); s.quiet = 0; g.say(`Swing... and down. ${l.length > 1 ? 'Everything' : 'The ' + name(l[0])} is on the ${where}.`); };
    const empty = (v, l) => { v.load = v.load.filter(k => !l.includes(k)); }, fill = (v, id, l) => { v.load.push(...l); for (const k of l) s.items[k].at = id; };
    const onJeep = parts(jeep), lying = Object.keys(s.items).filter(k => big(k) && s.items[k].at === 'world' && s.items[k].space === 'out' && near(s.items[k], O.crane[0], O.crane[2]) < 7).slice(0, 1), load = close && onJeep.length ? onJeep : lying, aboard = parts(boat);
    if (load.length && !moored) return { why: 'The Boat has to be beside this Jetty.' };
    if (load.length && load.every(k => room(boat, k))) return { label: `Lift ${what(load)} onto the Boat`, run: () => { if (load === onJeep) empty(jeep, load); fill(boat, 'boat', load); done(load, 'Boat'); } };
    if (close && onJeep.length) return { why: 'The Boat is full: one big part, or the small ones together.' };
    if (moored && aboard.length && close) return { label: `Lift ${what(aboard)} onto the Jeep`, run: () => { empty(boat, aboard); fill(jeep, 'jeep', aboard); done(aboard, 'Jeep'); } };
    if (moored && aboard.length && !lying.length) return { label: `Lift ${what(aboard)} onto the Jetty`, run: () => { // in a row along the middle of the deck
      const [[ax, ay], [bx, by]] = L.LONG_JETTY, n = Math.hypot(bx - ax, by - ay), ux = (bx - ax) / n, uy = (by - ay) / n, d = (U(O.crane[0]) - ax) * ux + (V(O.crane[2]) - ay) * uy; empty(boat, aboard);
      aboard.forEach((k, q) => { const e = d + q * 0.9, x = X(ax + ux * e), z = Z(ay + uy * e); Object.assign(s.items[k], { at: 'world', space: 'out', x, z, y: w.surface(x, z, 3).h, yaw: Math.atan2(-ux, -uy) }); }); done(aboard, 'Jetty');
    } };
    if (lying.length) return { why: 'The Boat is full: one big part, or the small ones together.' };
    return { why: onJeep.length ? 'The Jeep has to be nearer the crane.' : 'The crane moves things between the Jeep, the Jetty and the Boat. There is nothing to move.' };
  }
  // Into the Plane goes the giant diamond too, if it is in Luke's arms, in the Boat alongside or lying close by.
  function loadPlane() {
    const s = g.S, i = s.items.giant, v = s.plane, by = i.at === 'hand' || (i.at === 'boat' && s.boat.space === 'out' && near(s.boat, v.x, v.z) < 28) || (i.at === 'world' && i.space === 'out' && near(i, v.x, v.z) < 12); g.before = g.save(); if (!by) return;
    if (i.at === 'hand') s.hand = null; if (i.at === 'boat') s.boat.load.splice(s.boat.load.indexOf('giant'), 1); i.at = 'plane'; g.say('The giant diamond gets the window seat. Seat belt on!', 5);
  }
  function outThings(t) {
    const s = g.S, add = (id, [x, y, z], r, label, run, extra) => t.push({ id, x, y, z, r, label, run, ...extra });
    for (const id of ['jeep', 'boat']) if (s[id].space !== 'sea') vehicleThings(t, id); subThings(g, t); bikeThings(g, t);
    if (s.items.planks.at === 'jeep' && !s.bridge) for (const q of O.bridgeEnds) if (near(s.jeep, q[0], q[2]) < 48) add('bridge', q, 1.5, 'Lay the planks', () => { s.bridge = true; w.bridge.fix(true); s.items.planks.at = 'used'; s.jeep.load.splice(s.jeep.load.indexOf('planks'), 1); sound('hammer'); g.page('bridgeready'); g.say('Bang, bang, bang. The Bridge is fixed!'); }, { reach: 4 });
    if (!s.pages.includes('bridge')) for (const q of O.bridgeSigns) add('sign', q, 0.6, 'Read the sign', () => { g.page('bridge'); on('note', { page: 'bridge' }); });
    add('log', O.log, 0.6, 'Read the logbook', () => { g.page('log'); on('note', { page: 'log' }); }); { const k = wreck('The Talianator'), [x, z] = k.at(-1.2, -0.4); if (!s.pages.includes('wreck')) add('wreck', [x, k.y + 1.2, z], 1, 'Read the note', () => { g.page('wreck'); on('note', { page: 'wreck' }); }); }
    // the Jetty crane
    if (Math.hypot(O.crane[0] - p.x, O.crane[2] - p.z) < 8) { const c = craneJob(); add('crane', O.crane, 0.7, c.label || 'Use the crane', c.run || (() => g.say(c.why, 4))); }
    // the Plane
    if (!s.plane.out) {
      const can = [s.hand, ...(s.boat.space === 'out' && near(s.boat, w.plane.x, w.plane.z) < 28 ? s.boat.load : [])].filter(k => PARTS.includes(k)), fit = can.find(k => k !== 'propeller' || s.fitted.includes('engine')), five = s.fitted.length === 5;
      add('plane', [w.plane.x, 1.5, w.plane.z], 3.2, five ? 'Get in the Plane' : fit ? `Fit ${an(fit)}` : can.length ? 'Fit the propeller' : 'Look at the Plane', () => {
        if (five) { loadPlane(); s.plane.out = true; apply2(); Object.assign(s.plane, LAUNCH, { y: 0, v: 0 }); if (s.hand) { if (s.hand !== 'ball') s.items[s.hand].at = 'used'; s.hand = null; } g.soft = 1; on('fade'); return g.enter('plane'); }
        if (!fit) return g.say(can.length ? 'The propeller needs an engine to go on.' : `She still needs ${5 - s.fitted.length} part${s.fitted.length === 4 ? '' : 's'}. Poor thing.`, 4);
        s.fitted.push(fit); if (s.hand === fit) s.hand = null; else s.boat.load.splice(s.boat.load.indexOf(fit), 1); s.items[fit].at = 'fitted'; s.quiet = 0; sound('hammer'); on('found', fit); g.say(['One on, four to go.', 'Two on. She looks better already.', 'Three on. More plane than hole!', 'Four on. Just one to go!', 'All five! She is ready to fly.'][s.fitted.length - 1], 4); if (s.fitted.length === 5) g.page('ready');
      }, { reach: 3 });
    } else add('plane', [s.plane.x, 1.5, s.plane.z], 3, 'Get in the Plane', () => { if (s.hand && s.hand !== 'ball' && s.hand !== 'giant') return g.say(`Put ${an(s.hand)} down first.`); if (s.hand === 'ball') s.hand = null; loadPlane(); g.enter('plane'); }, { reach: 6 });
    // Outpost
    O.guns.forEach((q, i) => { const free = s.gunfree === i; if (free && s.items.mgun.at !== 'none') return; add('gun', [q.x, q.y, q.z], 0.7, free ? 'Take the gun' : 'Use the gun', () => { if (free) { g.take('mgun'); return g.say('Heavy! It would look good on the Jeep.', 4); } g.gun = i; g.enter('gun'); }, { hands: true }); });
    add('lever', O.lever, 0.3, 'Pull the lever', () => { if (g.pulled > 0) return g.say('Clunk. It needs a moment to fill up again.'); g.pulled = 12; sound('lever'); g.balls.rain(); g.page('lever'); g.say('Clunk. Rumble... Look at the window!', 4); });
    { const e = [[O.hatchBunker, intoBelow('bunker', -4.4, 0, -Math.PI / 2)], [O.hatchStore, intoBelow('store', 27.5, 8.5, 0.2)], [O.hatchBridge, intoBelow('bridge', 153, -10, Math.PI / 2)]]; e.forEach(([q, a], i) => add('hatch' + i, q, 0.7, a.label, a.run, a)); }
    if (s.shelf) add('hatchhome', O.hatchHome, 0.7, 'Open the hatch', () => { go('tube', 125.6, 0, 0.5, Math.PI / 2); sound('hatch'); }, { hands: true }); // it was well hidden until now
    panelThings(g, add);
    // Mountain
    add('mine', [X(350), L.FALLS.ledge + 1, Z(235)], 0.8, 'Go into the dark', () => { go('mine', 0, 0, 0.5, 0); g.page('mine'); }, { hands: true });
    // the party
    if (Math.hypot(p.x - O.party.x, p.z - O.party.z) < 45) {
      add('bar', O.bar, 1.6, 'Have a drink', () => { const n = s.seen.bar || 0; s.seen.bar = n + 1; sound('slurp'); g.say(DRINKS[n % DRINKS.length], 4); });
      add('music', O.music, 0.7, s.music ? 'Turn the music off' : 'Turn the music on', () => { s.music = !s.music; sound('click'); });
      O.loungers.forEach((q, i) => add('lounger', [q.x, q.y + 0.4, q.z], 0.8, 'Lie down', () => { g.lie = i; g.enter('lounger'); }));
    }
  }
  function apply2() { const i = w.solids.indexOf(w.plane.solid); if (i >= 0) w.solids.splice(i, 1); }
  function things() {
    const s = g.S, t = [], add = (id, [x, y, z], r, label, run, extra) => t.push({ id, x, y, z, r, label, run, ...extra });
    for (const [id, i] of Object.entries(s.items)) {
      if (i.at !== 'world' || i.space !== s.space || id === 'cavemap' || (id === 'crystal2' && !s.star.song) || (id === 'giant' && !s.secret) || Math.hypot(i.x - p.x, i.z - p.z) > 9) continue; const k = ITEMS[id];
      if (k.kind !== 'big') { add(id, [i.x, i.y + 0.2, i.z], 0.4, id === 'map' ? 'Open the crate' : `Pick up the ${k.short || k.name}`, () => { if (s.hand && k.kind === 'hand') return g.say(`Your hands are full. Put ${an(s.hand)} down first.`); g.take(id); }, { item: true, full: k.kind === 'hand' && s.hand }); continue; }
      const j = s.jeep, close = j.power && near(j, i.x, i.z) < 16;
      add(id, [i.x, i.y + 0.5, i.z], id === 'wing' ? 2 : 1.2, close ? `Winch ${an(id)} onto the Jeep` : `Look at ${an(id)}`, () => { s.quiet = 0; if (!close) return g.say(id === 'planks' ? 'Good strong planks. Too heavy to carry: I need the Jeep and its winch.' : 'Far too heavy for me. This needs a winch.', 4); if (!room(j, id)) return g.say('The Jeep is full: one big part, or the small ones together.', 4); i.at = 'jeep'; i.moved = true; j.load.push(id); sound('winch'); on('found', id); g.say(`${name(id)[0].toUpperCase() + name(id).slice(1)} aboard!`); });
    }
    const b = g.balls.closest(s.space, p.x, p.y + 0.4, p.z, 2.2); if (b && !s.hand) add('ball', [b.x, b.y, b.z], 0.4, 'Pick up the beach ball', () => { g.balls.pop(b); s.hand = 'ball'; g.tone = b.tone; sound('ball'); did('ball'); });
    if (heavyHand()) for (const l of ladders(g.sp())) if (Math.abs(p.y - l.top) < 0.9) add('lower', [l.x, l.top + 0.8, l.z], 0.5, `Lower ${an(s.hand)} down the ladder`, () => { // then climb down after it
      const k = s.hand, x = l.x + l.nx * 1.5, z = l.z + l.nz * 1.5; Object.assign(s.items[k], { at: 'world', space: s.space, x, z, y: g.sp().surface(x, z, l.bottom + 1).h, yaw: view.yaw }); s.hand = null; sound('winch'); did('drop'); g.say(`Gently... gently... ${an(k)} is at the bottom.`); }, { reach: 1.6 });
    if (s.space === 'out') outThings(t);
    else if (s.space === 'mine') {
      const M = rooms.mine.spots, c = trackAt(s.cart.s, s.cart.right);
      add('out', M.exit, 0.8, 'Go back outside', () => go('out', X(350), Z(237.6), L.FALLS.ledge + 1, Math.PI), {}); add('cart', [c.x, 0.9, c.z], 0.9, 'Push the cart', () => g.enter('cart'), { hands: true });
      add('switch', M.lever, 0.5, 'Switch the track', () => { if (s.cart.s > TRACK.fork + 0.2) return g.say('Pull the cart back first.'); s.cart.right = !s.cart.right; sound('lever'); });
      add('note', M.note, 0.7, 'Read the note', () => { g.page('finch'); on('note', { page: 'finch' }); }); if (!s.seen.initials) add('initials', [-1.6, 1.5, -6.6], 0.3, 'Look at the letters', () => { s.seen.initials = 1; g.say('"J.H. 1867." Who was J.H.? The rock is not telling.', 5); });
      M.heaps.forEach((q, i) => add('heap', [q[0], 0.6, q[2]], q[3], 'Take some diamonds', () => { const n = s.seen.heap || 0; s.seen.heap = n + 1; s.heap = true; sound('gem'); g.say(HEAP[Math.min(n, 4)]); }));
      add('slide', M.slide, 1.1, 'Slide down', () => { sound('slide'); go('out', X(348), Z(257), L.POOL.level, 0); g.say('Wheeee... SPLASH!'); });
      rooms.mine.knobs.forEach((k, i) => { if (i || !s.secret) add('rock' + i, [k.x, k.y, k.z], 0.25, 'Push the rock', () => {
        if (i) { const n = s.seen.rock || 0; s.seen.rock = n + 1; sound('bump'); return g.say(ROCKS[n % ROCKS.length]); }
        s.secret = true; s.quiet = 0; g.door = HIDDEN.seconds; sound('grind'); g.say('Click. Rumble... the WALL is moving!', 5); }, { reach: 1.3 }); });
      add('crack', M.crack, 1.3, 'Go down the tunnel', () => { if (!s.crack) return g.say('Boarded up, from the other side. Cold air comes through, and it smells of the sea.', 5); const q = rooms.sea.spots.crack; go('sea', q[0], q[2] + 1.6, q[1], Math.PI); });
    } else if (s.space === 'sea') {
      const C = rooms.sea.spots; if (s.boat.space === 'sea') vehicleThings(t, 'boat'); subThings(g, t); baseThings(g, t); isleThings(g, t);
      add('crack', C.crack, 1.3, s.crack ? 'Climb into the mine' : 'Push the boards', () => { const first = !s.crack; s.crack = true; if (first) { sound('smash'); g.page('through'); } const q = rooms.mine.spots.crack; go('mine', q[0], q[2] + 1.8, 0.5, Math.PI); if (first) g.say('Crack! The boards fall in. Wait... is this a mine?', 5); });
    } else if (s.space === 'below') t.push(...belowThings(g, rooms.below)); else if (s.space === 'tube') t.push(...tubeThings(g, rooms.tube)); else isleThings(g, t);
    diveThings(g, add);
    return t;
  }
  g.things = things;
  const gap = t => Math.hypot(t.x - p.x, t.z - p.z) - t.r;
  function nearest() {
    if (g.S.mode !== 'foot' || p.mode === 'ladder' || p.mode === 'chute') return null; let best = null, score = 99;
    for (const t of things()) {
      const d = Math.hypot(t.x - p.x, t.z - p.z), facing = -(Math.sin(view.yaw) * (t.x - p.x) + Math.cos(view.yaw) * (t.z - p.z)) / (d || 1);
      if (gap(t) > (t.reach || 2) || Math.abs(t.y - p.y - 0.8) > 2.2 || (facing < 0.35 && d > 0.9)) continue;
      const q = Math.max(0, gap(t)) - facing * 2.2 - (t.item ? 0.7 : 0) + (t.id === g.put ? 3 : 0) + (t.aim ? 2 * d * Math.sqrt(Math.max(0, 1 - facing * facing)) : 0) /* small things side by side */ + (t.up ? 6 * Math.abs(Math.atan2(t.y - p.y - 1.55, Math.max(d, 0.6)) - view.pitch) : 0) /* one above another */ + (t.full || (t.hands && g.S.hand) ? 6 : 0) + (t.last ? 6 : 0) /* what he can do anywhere, if there is nothing else */; if (q < score) { score = q; best = t; }
    }
    return best;
  }

  // ---- doing things ----
  g.enter = mode => {
    const s = g.S; if (g.flying) { g.flying = false; p.mode = 'foot'; p.on = true; } s.mode = mode; p.duck = false; p.vy = 0; g.soft = 1; const v = s[mode];
    if (mode === 'wolf') { const k = wolfAt(g); place(g.sp(), p, k.x, k.z, k.y + 0.5); view.yaw = k.yaw; view.pitch = 0; }
    if (['jeep', 'boat', 'plane', 'bike', 'dinghy'].includes(mode)) { v.v = 0; view.yaw = v.yaw; view.pitch = 0; sound(mode === 'jeep' ? 'horn' : 'engine'); }
    if (mode === 'gun') { view.yaw = Math.PI / 2; view.pitch = -0.12; } if (mode === 'cart') view.yaw = trackAt(s.cart.s, s.cart.right).rot; if (mode === 'lounger') { view.yaw = O.loungers[g.lie].yaw; view.pitch = 0.05; } if (mode === 'trolley') view.yaw = s.trolley < 100 ? -Math.PI / 2 : Math.PI / 2; if (mode === 'scope') { view.yaw = Math.PI / 2; view.pitch = 0.06; }
    on('mode', mode);
  };
  g.dive = id => { board(g, id); g.S.space = p.space = 'deep'; Object.assign(p, { x: g.sub.x, y: 0, z: g.sub.z }); g.enter('sub'); view.yaw = g.sub.yaw; view.pitch = 0; on('fade'); on('space', 'deep'); sound('hatch'); g.page('sub'); };
  g.dial = (id, by) => turnDial(g, id, by); g.lever = n => setLever(g, n); g.ashore = (v, sp, reach) => shore(v, sp, reach, true); g.docked = () => docked(g);
  const STOP = { jeep: 'Get out', boat: 'Get out', plane: 'Get out', bike: 'Get off', gun: 'Step away', cart: 'Let go', lounger: 'Get up', scope: 'Step away', trolley: 'Get off', safe: 'Step away', wolf: 'Get off', dinghy: 'Get out', dragon: 'Hold on!' };
  function shore(v, sp, reach, decks = false) { let best = null, far = reach; for (let r = 1.6; r <= reach; r += 0.7) for (let a = 0; a < 6.28; a += 0.3) { const x = v.x + Math.cos(a) * r, z = v.z + Math.sin(a) * r; if (r < far && sp.surface(x, z, 3).h > 0.4 && (!decks || sp.surface(x, z, 3).deck) && !hitsWall(sp, x, z, sp.surface(x, z, 3).h, 0.4)) { far = r; best = [x, z, sp.surface(x, z, 3).deck]; } } return best; }
  g.stop = () => {
    const s = g.S, m = s.mode, v = s[m], sp = g.sp(); if ((m === 'wolf' || m === 'dinghy' || m === 'dragon') && !isleStop(g, m, shore)) return;
    if (m === 'jeep' || m === 'bike') {
      if (Math.abs(v.v) > 2.5 || v.fly) return g.say('Slow down first'); let spot = null, slope = null, wet = false;
      for (const [a, b] of m === 'bike' ? [[-1, 0], [1, 0], [0, 1.7], [0, -1.7], [-1, 1], [1, 1]] : [[-1.8, 0], [1.8, 0], [0, 2.9], [0, -2.9], [-1.8, 1.5], [1.8, 1.5]]) { const [x, z] = from(v, a, b), h = w.surface(x, z, v.y + 1); if (Math.abs(h.h - v.y) < 1.3 && !hitsWall(w, x, z, h.h, 0.42)) { if (!h.deck && [[0, 0], [1.5, 0], [-1.5, 0], [0, 1.5], [0, -1.5]].some(([c, d]) => riverDepth(w, x + c, z + d, w.ground(x + c, z + d)) > 0.15)) { wet = true; continue; } if (!h.deck && h.steep > 0.8) { slope ||= [x, z, h.h + 0.5]; continue; } spot = [x, z, h.h + 0.5]; break; } } spot ||= slope; // somewhere flat enough to walk away from, if there is one
      if (!spot) return g.say(wet ? 'Not in the river! Drive to the bank first.' : 'No room to get out here'); // the river would carry Luke off, with no way back up to the Jeep
      place(w, p, ...spot);
    } else if (m === 'boat') {
      if (Math.abs(v.v) > 2.5) return g.say('Slow down first'); const q = (s.space === 'out' && shore(v, sp, 8, true)) || shore(v, sp, near(v, w.plane.x, w.plane.z) < 24 ? 13 : 8), ok = q && (s.space === 'sea' || q[2] || near(v, w.plane.x, w.plane.z) < 24);
      if (!ok) return g.say('The Boat only stops at the Jetties and beside the Plane.', 4); place(sp, p, q[0], q[1], 3);
    } else if (m === 'plane') {
      if (v.air) return g.say('Land on the water first'); if (Math.abs(v.v) > 2.5) return g.say('Slow down first'); const q = shore(v, w, 9); if (q) place(w, p, q[0], q[1], 3); else { const [x, z] = from(v, -3, 0); place(w, p, x, z, 3); }
    } else if (m === 'gun') { const q = O.guns[g.gun]; place(w, p, q.x + 1.6, q.z, q.floor + 0.5); } else if (m === 'lounger') { const q = O.loungers[g.lie], x = q.x + Math.cos(q.yaw) * -1.1, z = q.z + Math.sin(q.yaw) * 1.1; place(w, p, x, z, q.y + 0.5); }
    else if (m === 'trolley') place(sp, p, clamp(s.trolley, TUNNEL.from, TUNNEL.to + 3), TUNNEL.z + 1.4, 0.5); else if (m === 'safe') on('safe', false); else if (m === 'sub') { const q = moor(g); if (!q) return g.say('Not here: come up beside a jetty first.', 3); const u = g.sub; if (q.dock) Object.assign(s.subs[u.id], { x: 0, z: 2, yaw: 0 }); g.sub = g.sea = null; go(q.space, q.x, q.z, q.y, q.dock ? Math.PI / 2 : undefined); sound('hatch'); }
    s.mode = 'foot'; if (v && typeof v === 'object') v.v = 0; g.soft = 1; on('mode', 'foot');
  };
  g.trySafe = c => { const s = g.S; if (c.some((n, i) => n !== CODE[i])) { sound('click'); return false; } s.safe = true; sound('fanfare'); g.stop(); g.say('Click. Click. CLUNK. It opens!', 4); return true; };
  function drop() {
    const s = g.S, id = s.hand, sp = g.sp(); if (!id) return;
    if (id === 'ball') { const c = Math.cos(view.pitch), k = [-Math.sin(view.yaw) * c, Math.sin(view.pitch), -Math.cos(view.yaw) * c]; s.hand = null; const b = g.balls.add(s.space, ...g.balls.reach(sp, [p.x, p.y + 1.45, p.z], [p.x + k[0] * 0.95, p.y + 1.45 + k[1] * 0.4, p.z + k[2] * 0.95]), k[0] * 11, k[1] * 11 + 2.2, k[2] * 11, true); b.own = 0.35; b.tone = g.tone || 0; g.thrown = b; sound('throw'); return; }
    if (p.mode !== 'foot' || !p.on) return g.say('Not here: wait until you are on dry land'); let spot = null;
    for (const d of [1.2, 0.8, 0.4, 0]) { const x = p.x - Math.sin(view.yaw) * d, z = p.z - Math.cos(view.yaw) * d, h = sp.surface(x, z, p.y + 0.75).h; if (Math.abs(h - p.y) < 0.8 && h > sp.waterLevel(x, z) + 0.2 && !hitsWall(sp, x, z, p.y, 0.3)) { spot = [x, h, z]; break; } }
    if (!spot) return g.say('Not here: find some flat ground'); Object.assign(s.items[id], { at: 'world', space: s.space, x: spot[0], y: spot[1], z: spot[2], yaw: view.yaw }); s.hand = null; g.put = id; sound('stow'); did('drop');
  }
  g.act = () => {
    const s = g.S; if (g.ended) return; if (s.mode === 'sub') return subAct(g).run(); if (s.mode !== 'foot') return g.stop(); if (p.mode === 'ladder') return; const t = nearest();
    if (!t) return drop(); if (t.full || (t.hands && s.hand)) return s.hand === 'ball' || t.full ? drop() : g.say(`You need both hands. Put ${an(s.hand)} down first.`); s.quiet = Math.min(s.quiet, 540); t.run();
  };
  g.prompt = () => { const s = g.S; if (g.ended) return null; if (s.mode === 'sub') return subAct(g).label; if (s.mode !== 'foot') return STOP[s.mode]; if (p.mode === 'ladder') return null; const t = nearest(); g.target = t; if (t && !t.full && !(t.hands && s.hand)) return t.label; return s.hand ? (s.hand === 'ball' ? 'Throw the beach ball' : `Put down ${an(s.hand)}`) : null; };

  // ---- moving ----
  const ladders = sp => (sp.all ||= sp.ladders?.length ? sp.ladders : sp.ladder ? [sp.ladder] : []);
  // Developer Mode: fly, or come down again.
  g.soar = (up = !g.flying) => {
    if (!g.S || g.ended || up === !!g.flying) return; if (jetting(g)) return g.say('I AM flying. In space!'); if (diving(g)) return g.say('Not under water. Take off the scuba gear first.'); if (!up) { if (stopSoaring(g, heavyHand()).sinks) g.say(`The Life Raft would sink with ${an(g.S.hand)} in it. Back to dry land.`, 4); return; }
    if (g.S.mode !== 'foot') return g.say('Not from in here. Get out first.'); startSoaring(g); g.soft = 1;
  };
  function soar(i, dt) {
    const s = g.S, old = { x: p.x, z: p.z }; soarStep(g, i, dt, (x, z) => (s.space === 'out' ? offshore(x, z) - FAR_OUT : g.sp().offshore(x, z) - EDGE));
    if (s.space === 'out') { const m = w.sites.seaMouth; if (p.y < 4 && near(p, m.x, m.z) < 6) { const C = rooms.sea.spots.start; go('sea', C[0], C[2], 0, 0); g.page('cave'); } } else if (s.space === 'sea' && p.z > rooms.sea.spots.mouth) leaveCave(); else isleWalk(g, old);
  }
  function dive(i, dt) {
    const s = g.S, far = (x, z) => (s.space === 'out' ? offshore(x, z) - FAR_OUT : g.sp().outdoor ? g.sp().offshore(x, z) - EDGE : 0); diveStep(g, i, dt, far);
    if (s.space === 'out') { const m = w.sites.seaMouth; if (near(p, m.x, m.z) < 6) { const C = rooms.sea.spots.start; go('sea', C[0], C[2], 0, 0); g.page('cave'); } }
  }
  function walk(i, dt) {
    if (g.flying) return soar(i, dt); if (g.S.space === 'orbit') return jetStep(g, i, dt); if (teaFlight(g, i)) { const old = { x: p.x, z: p.z }; glideStep(g, i, dt, heavyHand()); return isleWalk(g, old); } i = teaKeys(g, i); if (p.mode === 'dive') return dive(i, dt); if (g.S.space === 'stream') return washOut(g); // nobody can be in there without the gear on
    const s = g.S, sp = g.sp(), low = sp.solids.some(b => b.duck && Math.abs(p.x - b.cx) < b.w / 2 + 0.45 && Math.abs(p.z - b.cz) < b.d / 2 + 0.45); p.duck = i.duck || (p.duck && low);
    const heavy = heavyHand(), all = ladders(sp); let lad = null, n = 1e9; for (const l of all) { const d = Math.hypot(l.x - p.x, l.z - p.z) + Math.min(Math.abs(p.y - l.bottom), Math.abs(p.y - l.top)) * 0.2; if (d < n) { n = d; lad = l; } } sp.ladder = heavy ? null : lad;
    const sn = Math.sin(view.yaw), k = Math.cos(view.yaw), slow = p.duck ? 0.55 : 1, was = p.mode, top = lad && p.y > lad.top - 0.4, old = { x: p.x, y: p.y, z: p.z, on: p.on, high: p.high };
    let dx = (i.side * k - i.fwd * sn) * slow, dz = (-i.side * sn - i.fwd * k) * slow;
    if (p.mode === 'ladder' && sp.ladder) { if (g.hold && Math.abs(i.fwd) < 0.1) g.hold = false; const up = g.hold ? -1 : i.fwd; dx = -lad.nx * up; dz = -lad.nz * up; } // forward is always up, wherever you look
    const { rescues } = p, out = s.space === 'out';
    if (p.mode === 'chute') { g.rides.glide(i, dt); if (offshore(p.x, p.z) > FAR_OUT) { p.x = old.x; p.z = old.z; } if (p.mode !== 'chute') { g.soft = 1; if (p.mode === 'afloat') sound('splash'); } return; }
    if (out) g.rides.leap(i.jump); if (!(out && !heavy && g.rides.river(dx, dz, i.jump, dt))) { step(sp, p, { dx, dz, run: i.run && !p.duck, jump: i.jump && !p.duck, pace: teaPace(g), leap: leap(g) }, dt); if (out && !heavy) { g.rides.catch(old, rescues); if (g.rides.open()) return; } }
    if (was === 'foot' && p.mode === 'ladder') { g.hold = top; did('ladder'); }
    if (p.rescues !== rescues) { g.soft = 1; on('rescue'); }
    if (p.mode === 'afloat' && was !== 'afloat' && heavy) { // too heavy for the Life Raft
      if (was === 'foot' && !old.on) rescue(sp, p); else { Object.assign(p, old); p.mode = was; p.vy = 0; } g.say(`The Life Raft would sink with ${an(s.hand)} in it. The Boat could take it.`, 4);
    }
    if (p.mode === 'afloat') { if (was === 'foot') sound('splash'); did('raft'); }
    if (s.space === 'out' && Math.abs(p.y - s.jeep.y) < 2) { const a = p.x - s.jeep.x, b = p.z - s.jeep.z, d = Math.hypot(a, b) || 1; if (d < 1.55) { p.x = s.jeep.x + a / d * 1.55; p.z = s.jeep.z + b / d * 1.55; } }
    if (s.space === 'out' && p.mode === 'foot' && Math.abs(p.y - s.bike.y) < 1.2) { const a = p.x - s.bike.x, b = p.z - s.bike.z, d = Math.hypot(a, b) || 1; if (d < 0.75) { p.x = s.bike.x + a / d * 0.75; p.z = s.bike.z + b / d * 0.75; } }
    if (p.mode === 'afloat' && s.space === 'out' && offshore(p.x, p.z) > FAR_OUT) { p.x = old.x; p.z = old.z; if (!(g.far > 0)) { g.say('Just sea out there. Back to the islands.'); g.far = 6; } }
    p.speed = Math.hypot(p.x - old.x, p.z - old.z) / dt; if (p.speed > 40) p.speed = 0; if (p.mode === 'afloat' && s.space === 'out' && g.rides.rafting) p.speed = Math.min(p.speed, 6); g.stride = (g.stride || 0) + (p.mode === 'foot' && p.on ? p.speed * dt : 0); if (g.stride > (p.speed > 4 ? 2.2 : 1.5)) { g.stride = 0; on('foot', { deck: sp.surface(p.x, p.z, p.y + 0.3).deck, speed: p.speed }); } if (i.run && p.mode === 'foot' && p.speed > 4) did('run');
    // the way into the sea cave and out again
    if (s.space === 'out' && (p.mode === 'afloat' || p.mode === 'swim')) { const m = w.sites.seaMouth; if (near(p, m.x, m.z) < 6) { const C = rooms.sea.spots.start; go('sea', C[0], C[2], 0, 0); g.page('cave'); } }
    else if (s.space === 'sea' && p.z > rooms.sea.spots.mouth) leaveCave(); else if (s.space !== 'out') isleWalk(g, old);
  }
  function leaveCave() { const m = w.sites.seaMouth; go('out', m.outX, m.outZ, 0, m.yaw); }
  function ride(i, dt) {
    const s = g.S, id = s.mode, v = s[id], sp = g.sp(), was = v.yaw, r = drive(id, v, sp, i, view.pitch, dt); view.yaw += v.yaw - was;
    if (i.idle > 1.5 && Math.abs(v.v) > 1 && !(i.fire && id === 'jeep')) { view.yaw -= wrap(view.yaw - v.yaw) * Math.min(1, dt * 2); if (id !== 'plane') view.pitch -= view.pitch * Math.min(1, dt * 2); }
    if (r === 'hop') sound('bump');
    if (r === 'bump') { sound('bump'); const stop = id === 'jeep' && jeepStop(w, v); if (stop === 'steep') g.say('Too steep for the Jeep. I will have to walk from here.', 4); else if (stop === 'wet') g.say('Too deep for the Jeep.'); else if (id === 'jeep' && !s.bridge && O.bridgeEnds.some(q => near(v, q[0], q[2]) < 6)) g.say('The Bridge is broken here. A Jeep needs more than one plank.', 4); }
    if (r === 'bump' && id === 'boat' && s.space === 'out' && V(v.z) < 410 && U(v.x) < 400) g.say('This is as far as she floats. Listen to that waterfall!', 4);
    if (r === 'splash') { sound('splash'); g.say('Splashdown!'); } if (r === 'takeoff') { sound('takeoff'); did('fly'); }
    if (r === 'crash') { Object.assign(v, LAUNCH, { y: 0, v: 0, pitch: 0, bank: 0, air: false }); view.yaw = v.yaw; view.pitch = 0; on('fade'); sound('crash'); g.say('Bump! Back on the water, and not a scratch on her.', 4); }
    v.gone = (v.gone || 0) + Math.abs(v.v) * dt; if (v.gone > 50) did(id);
    p.x = v.x; p.z = v.z; p.y = v.y; p.mode = 'foot'; p.speed = 0; g.far = Math.max(0, (g.far || 0) - dt);
    if (id === 'boat') {
      if (s.space === 'out') { const m = w.sites.seaMouth; if (near(v, m.x, m.z) < 6) { v.space = 'sea'; const C = rooms.sea.spots.start, sp0 = Math.min(v.v, 4); go('sea', C[0], C[2], 0, 0); Object.assign(v, { x: C[0], z: C[2], yaw: 0, v: sp0 }); p.x = v.x; p.z = v.z; g.page('cave'); } else if (offshore(v.x, v.z) > FAR_OUT) { v.yaw += Math.PI; view.yaw += Math.PI; v.v = 2; g.say('Just sea out there. Back to the islands.'); } }
      else if (v.z > rooms.sea.spots.mouth) { v.space = 'out'; leaveCave(); const m = w.sites.seaMouth; Object.assign(v, { x: m.outX, z: m.outZ, yaw: m.yaw, v: 3 }); p.x = v.x; p.z = v.z; }
    }
    if (id === 'plane') { const d = v.air || v.v > 1 ? offshore(v.x, v.z) : 0; g.away = d; if (d > ESCAPE && v.air && !s.ended) { s.ended = true; g.ended = { diamonds: s.heap ? 'mine' : ['diamond1', 'diamond2', 'gem1', 'gem2', 'gem3', 'gem4'].some(g.has) ? 'clue' : 'none', giant: s.items.giant.at === 'plane', time: s.t }; if (g.before) g.before = JSON.stringify({ ...JSON.parse(g.before), t: s.t }); /* the flight home counts, even if he keeps exploring */ on('ending', g.ended); } else if (!v.air && d > FAR_OUT * 2) { v.yaw += Math.PI; view.yaw += Math.PI; v.v = 3; } }
  }
  function pushCart(i, dt) {
    const c = g.S.cart, last = c.s, end = c.right ? (c.smashed ? TRACK.far : TRACK.smash) : TRACK.end; c.s = clamp(c.s + i.fwd * 1.8 * dt, 0.6, end); g.rolling = Math.abs(c.s - last) / dt;
    if (c.right && c.s >= TRACK.smash && !c.smashed) { c.smashed = true; rooms.mine.boards.off = true; sound('smash'); on('smash'); g.page('cavern'); g.say('SMASH! Straight through. And behind it...', 4); }
    const a = trackAt(Math.max(0, c.s) - 1.5, c.right); p.x = a.x; p.z = a.z; p.y = 0; p.on = true;
  }
  // Fire from q the way Luke is looking. `land` stops shots at a hill, for a gun that can go anywhere.
  function burst(q, i, dt, land) {
    g.shot -= dt; g.firing = i.fire; if (!i.fire || g.shot > 0) return null; g.shot = 0.11; const c = Math.cos(view.pitch), a = [-Math.sin(view.yaw) * c, Math.sin(view.pitch), -Math.cos(view.yaw) * c]; let b = g.balls.shoot('out', q.x, q.y + 0.18, q.z, ...a);
    if (b && land && hidden(q, b)) b = null; if (b) { g.balls.pop(b); g.S.popped++; on('pop', b); } on('shot', { q, a, far: b ? Math.hypot(b.x - q.x, b.z - q.z) : 300 }); return b;
  }
  const hidden = (q, b) => { const n = Math.ceil(Math.hypot(b.x - q.x, b.z - q.z) / 1.5); for (let k = 1; k < n; k++) { const t = k / n; if (w.ground(q.x + (b.x - q.x) * t, q.z + (b.z - q.z) * t) > q.y + 0.18 + (b.y - q.y) * t + 0.1) return true; } return false; };
  // Every ball from the sky has to go. Those that no gun can hit are blown back over the sea, so there is always something to aim at.
  const inSight = b => O.guns.some(q => { const dx = b.x - q.x, dz = b.z - q.z, h = Math.hypot(dx, dz), up = Math.atan2(b.y - q.y - 0.18, h); return h > 1.5 && h < 330 && Math.abs(wrap(Math.atan2(-dx, -dz) - Math.PI / 2)) < 0.9 && up > -0.45 && up < 0.55 && !hidden(q, b); });
  g.loose = () => g.balls.list.filter(b => !b.keep && b.space === 'out');
  function tally(b, dt) {
    const s = g.S; if (s.gunfree >= 0) return; g.dry = b ? 0 : (g.dry || 0) + dt; g.look = (g.look || 0) + dt; if (!b && g.look < 1) return; if (!b) g.look = 0; const left = g.loose();
    if (b && !b.keep && !left.length) { s.gunfree = g.gun; s.quiet = 0; sound('fanfare'); g.page('allballs'); g.stop(); return g.say('That was the last one! Every single beach ball. And this gun has worked loose...', 6); }
    if (left.length && left.length < 100 && !(g.pulled > 0) && !left.some(k => k.wait > 0)) { const lost = left.filter(k => !inSight(k)); if (left.length - lost.length < 6 && lost.length) { g.balls.gust(lost); g.say('A gust of wind! There are the ones that were hiding.', 4); } else if (left.length < 15 && g.dry > 20) { g.dry = 0; g.balls.gust(left); g.say('The wind has got them. Here they come again!'); } }
  }
  g.mounted = () => g.S.items.mgun.at === 'mounted'; g.turret = () => { const v = g.S.jeep, [x, z] = from(v, 0, 0.55); return { x, y: v.y + 2.45, z }; };
  function jeepGun(i, dt) {
    burst(g.turret(), i, dt, true); if (g.S.mode === 'jeep') did0(i.fire); g.dry = (g.dry || 0) + dt; if (g.dry < 1) return; g.dry = 0; const v = g.S.jeep, close = g.balls.list.filter(b => b.space === 'out' && near(b, v.x, v.z) < 90).length;
    if (close < 10 && g.S.t > (g.next || 0)) { g.next = g.S.t + 20; g.balls.shower(v.x, v.z); g.say('Here come more beach balls!'); }
  }
  const did0 = fired => { if (fired) did('jeepgun'); };
  function shoot(i, dt) {
    view.yaw = Math.PI / 2 + clamp(wrap(view.yaw - Math.PI / 2), -0.95, 0.95); view.pitch = clamp(view.pitch, -0.5, 0.6); const q = O.guns[g.gun]; p.x = q.x + Math.sin(view.yaw) * 0.95; p.z = q.z + Math.cos(view.yaw) * 0.95; p.y = q.floor;
    if (i.fire) did('gun'); tally(burst(q, i, dt), dt);
  }

  g.step = (i, dt) => {
    const s = g.S; if (!s || g.ended) return; s.t += dt; s.quiet += dt; g.pulled = Math.max(0, (g.pulled || 0) - dt); if (g.door > 0) { g.door = Math.max(0, g.door - dt); if (g.door < 0.6) rooms.mine.door.off = true; } g.far = Math.max(0, (g.far || 0) - dt); const m = s.mode;
    if (m === 'foot') walk(i, dt); else if (m === 'jeep' || m === 'boat' || m === 'plane') ride(i, dt); else if (m === 'bike') bikeStep(g, i, dt); else if (m === 'wolf') wolfStep(g, i, dt); else if (m === 'dinghy') dinghyStep(g, i, dt); else if (m === 'dragon') dragonStep(g, i, dt); else if (m === 'cart') pushCart(i, dt); else if (m === 'gun') shoot(i, dt); else if (m === 'sub') subStep(g, i, dt); else if (m === 'lounger') { const q = O.loungers[g.lie]; p.x = q.x; p.z = q.z; p.y = q.y; }
    else if (m === 'trolley') { g.calling = null; g.tv = (g.tv || 0) + ((view.yaw < 0 ? 1 : -1) * i.fwd * 6 - (g.tv || 0) * 0.5) * dt; g.tv = clamp(g.tv, -11, 11); const n = clamp(s.trolley + g.tv * dt, TUNNEL.from + 0.8, TUNNEL.to); if (n === s.trolley) g.tv = 0; s.trolley = n; p.x = n; p.z = TUNNEL.z; p.y = 0.45; g.rolling = Math.abs(g.tv); }
    if (m !== 'trolley') g.tv = 0; if (m !== 'cart' && m !== 'trolley') g.rolling = 0; if (m === 'jeep' && g.mounted()) jeepGun(i, dt); else if (m !== 'gun') g.firing = false;
    if (g.S !== s) return;
    p.space = m === 'sub' || m === 'jeep' || m === 'boat' || m === 'plane' || m === 'bike' || m === 'dinghy' || m === 'dragon' ? 'none' : s.space; if (m !== 'foot' && m !== 'wolf') p.speed = 0; g.balls.step(spaceOf, p, dt, (b, d) => on('bounce', b, d), movers(g)); p.space = s.space;
    baseStep(g, dt); belowStep(g, dt); tubeStep(g, dt); isleStep(g, dt); starStep(g, dt);
    g.slow = (g.slow || 0) + dt; if (g.slow < 0.5) return; g.slow = 0; isleSlow(g);
    if (s.space === 'out') { for (const [a, r, list] of AREAS) if (!s.areas.includes(a) && p.y < 200 && !s.plane.air && list.some(([x, y]) => Math.hypot(U(p.x) - x, V(p.z) - y) < r)) { s.areas.push(a); s.quiet = Math.min(s.quiet, 400); on('area', a); } if (Math.hypot(p.x - O.party.x, p.z - O.party.z) < 16) g.page('party'); }
    if (s.quiet > 600) { const n = NUDGES.findIndex(q => q[0](g)); s.quiet = 0; if (s.nudged.at(-1) !== n) { s.nudged.push(n); s.pages.push('nudge' + n); on('journal', 'nudge' + n); } }
  };
  // "I'm stuck": back to somewhere safe, with whatever was being carried.
  g.stuck = what => {
    const s = g.S; if (g.ended) return;
    if (what === 'jeep' || (!what && s.mode === 'jeep')) { const v = s.jeep; Object.assign(v, { x: X(L.JEEP_START.x), z: Z(L.JEEP_START.y), yaw: L.JEEP_START.yaw, v: 0, pitch: 0, bank: 0 }); v.y = w.ground(v.x, v.z); if (s.mode === 'jeep') { view.yaw = v.yaw; p.x = v.x; p.z = v.z; p.y = v.y; } on('fade'); return g.say('The Jeep is back at the Outpost, with everything in it.', 4); }
    if (what === 'boat' || (!what && s.mode === 'boat')) { const v = s.boat, riding = s.mode === 'boat'; Object.assign(v, { x: X(L.JETTY_BOAT.x), z: Z(L.JETTY_BOAT.y), yaw: L.JETTY_BOAT.yaw, v: 0, space: 'out' }); if (riding) { s.space = p.space = 'out'; view.yaw = v.yaw; p.x = v.x; p.z = v.z; p.y = 0; on('space', 'out'); } on('fade'); return g.say('The Boat is back at the Jetty, with everything in it.', 4); }
    if (what === 'bike' || (!what && s.mode === 'bike')) { bikeHome(g); on('fade'); return g.say('The motorbike is back in the Hangar.', 4); }
    if (s.mode === 'dinghy') { dinghyHome(g); view.yaw = s.dinghy.yaw; Object.assign(p, { x: s.dinghy.x, z: s.dinghy.z, y: 0 }); on('fade'); return g.say('The little boat is back at its jetty.', 4); }
    if (s.mode === 'dragon') return g.say('Not up here!'); if (s.mode === 'wolf') { s.mode = 'foot'; on('mode', 'foot'); }
    if (s.mode === 'sub') { const { dials, id } = g.sub; sendHome(g, id); board(g); Object.assign(g.sub.dials, dials); view.yaw = g.sub.yaw; view.pitch = 0; on('fade'); return g.say('Back in the dock. Nobody saw that.', 4); }
    if (what === 'sub') { for (const [id, v] of Object.entries(s.subs)) if (!v.dry) sendHome(g, id); on('fade'); return g.say('Every submarine is back where it belongs.', 4); }
    if (s.mode === 'plane') { Object.assign(s.plane, LAUNCH, { y: 0, v: 0, pitch: 0, bank: 0, air: false }); view.yaw = LAUNCH.yaw; view.pitch = 0; return on('fade'); }
    if (s.mode !== 'foot') return g.stop(); if (s.space === 'stream') return washOut(g); if (s.space === 'orbit') { aboard(g); return on('rescue'); } rescue(g.sp(), p); g.soft = 1; on('rescue');
  };
  g.visit = m => { // straight to a bookmark, on foot, with whatever is being carried
    const s = JSON.parse(g.save()), { flying } = g; g.load(JSON.stringify({ ...s, portal: s.portal === m.space ? 'home' : s.portal, space: m.space, mode: 'foot', p: [m.x, m.z, spaceOf(m.space).surface(m.x, m.z, 400).h, m.yaw, m.pitch] })); g.soft = 1; if (flying) startSoaring(g); on('space', m.space);
  };
  g.keepExploring = () => { const b = g.before; g.load(b); g.S.ended = false; g.before = b; g.ended = null; };

  // A hint for what is in front of the player now, until they have done it once.
  g.tip = T => {
    const s = g.S, d = s.did, m = s.mode, at = (x, y, r) => s.space === 'out' && Math.hypot(p.x - X(x), p.z - Z(y)) < r; if (g.ended) return '';
    if (m === 'sub') { const u = g.sub, n = found(g); if (g.sea.squid?.phase === 'hug') return T ? 'Tap the dials!' : 'Try the dials: 1, 2, 3!'; if (!d.lever) return T ? 'Slide the lever: DOWN dives, UP rises, middle stays' : 'F pushes the lever down to dive. R pulls it up to rise'; if (u.t < 25 && u.part === 'dock') return T ? 'Left thumb drives. Look about with the right' : 'W goes, A and D steer. The mouse looks about'; return `Found: ${n} of ${SIGHTS.length}${u.sonarText ? `. ${u.sonarText}` : ''}`; }
    if (m === 'cart') return T ? 'Left thumb: push up to push, down to pull back' : 'W pushes, S pulls back'; if (m === 'trolley') return Math.abs(g.tv) < 1 ? (T ? 'Left thumb: push up to go' : 'W to go') : ''; if (m === 'scope' || m === 'lounger') return ''; if (m === 'gun') return d.gun ? (s.popped ? `Popped: ${s.popped}${s.gunfree < 0 && g.loose().length ? `. To go: ${g.loose().length}` : ''}` : '') : T ? 'Right thumb aims. Hold Fire' : 'Mouse aims. Hold the left button to fire';
    if (m === 'jeep' && g.mounted()) return d.jeepgun ? `Popped: ${s.popped}` : T ? 'Left thumb drives, right thumb aims. Hold Fire' : 'W, A, S, D drive. The mouse aims. Hold the left button to fire';
    if (m === 'bike') return d.bike ? '' : T ? 'Left thumb rides. Push it right out for full speed' : 'W goes, S reverses, A and D steer. Shift for full speed';
    if (m === 'wolf') return d.wolf ? '' : T ? 'Left thumb runs. Push it right out to gallop. Jump jumps!' : 'W, A, S, D run. Shift gallops, and Space jumps'; if (m === 'dragon') return '';
    if (m === 'jeep' || m === 'boat' || m === 'dinghy') return d[m] ? '' : T ? 'Left thumb: up goes, down reverses, sideways steers' : 'W goes, S reverses, A and D steer';
    if (m === 'plane') return s.plane.air ? (g.away > 150 ? `${(g.away / 1000).toFixed(1)} km from the island` : d.away ? '' : 'Fly wherever you like. Home is far out to sea') : T ? 'Left thumb up for speed, then lift the nose with your right thumb' : 'Hold W for speed, then lift the nose with the mouse';
    if (g.aloft) return teaDoes(g) !== 'fly' ? '' : T ? 'Left thumb flies where you look. Up and Down buttons. Touch the ground to land' : 'W flies where you look, Shift goes faster. Space goes up, C goes down'; if (teaDoes(g) === 'fly') return T ? 'Jump to lift off' : 'Space to lift off';
    if (p.mode === 'fly') return g.air.t > 12 ? '' : T ? 'Left thumb flies where you look. Push it right out to go fast' : 'W flies where you look, Shift goes fast. Space goes up, C goes down. L lands';
    if (p.mode === 'dive') return g.tank < AIR && !d.dive || !d.dive ? (T ? 'Left thumb swims where you look. Down dives, Up comes up' : 'W swims where you look. C goes down, Space comes up') : '';
    if (p.mode === 'jet') return (d.jet || 0) > 6 ? `${s.star.bits.length < 8 ? `Bits of star: ${s.star.bits.length} of 8` : ''}` : T ? 'Left thumb flies where you look. Up and Down buttons. Yellow reels you in' : 'W flies where you look. Space goes up, C goes down. E reels you in';
    if (s.space === 'cosmic' && g.has('bracelet') && !s.star.on.bracelet && !s.pages.includes('starship')) return T ? 'The bracelet is in your backpack: open the Journal' : 'The bracelet is in your backpack: press J';
    if (p.mode === 'chute') return T ? 'Left thumb steers. Up goes faster, down goes slower' : 'A and D steer. W goes faster, S goes slower'; if (g.rides.rafting) return s.t % 40 < 12 || !d.river ? (T ? 'Paddle to the bank to get out. Jump hops' : 'Paddle to the bank to get out. Space hops') : '';
    if (p.mode === 'ladder') return T ? 'Push up to climb, pull down to go down' : 'W goes up, S goes down';
    if (s.space === 'mine' && Math.abs(p.z + 10) < 2.6 && !p.duck && Math.abs(p.x) < 2) return T ? 'Tap Duck to get under' : 'Hold C to duck';
    const l = g.sp().all?.find(q => Math.hypot(q.x - p.x, q.z - p.z) < 3 && Math.abs(q.bottom - p.y) < 1.5); if (l) return heavyHand() ? 'You need both hands for the ladder' : d.ladder ? '' : 'Walk into the ladder to climb';
    if (heavyHand() && !d.drop && s.space === 'out') return 'Your hands are full: no ladders, and no Life Raft'; if (at(410, 284, 6) && !d.gap) return T ? 'Run, then jump' : 'Run, then Space to jump'; if (at(391, 283, 4)) return 'Walk along the ledge. You cannot fall unless you jump';
    if (s.t < 40 && !d.run) return T ? 'Left thumb walks. Push it further out to run' : 'Hold Shift to run'; if (!d.raft && s.t > 45 && w.sample(p.x, p.z).home && w.sample(p.x, p.z).coast < 14) return 'Walk into the sea to launch the Life Raft'; return '';
  };

  return g;
}
