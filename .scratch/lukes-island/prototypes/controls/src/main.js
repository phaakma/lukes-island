// PROTOTYPE, throwaway. Three sets of controls on the real island, switchable while playing.
// Question: what are the controls for each activity on keyboard and mouse, and on touch?
import * as THREE from 'three';
import { buildWorld, X, Z } from '../../../../../src/world/world.js';
import { newPlayer, place, rescue, step } from '../../../../../src/player.js';
import { addLand } from '../../../../../src/render/land.js';
import { addScenery } from '../../../../../src/render/scenery.js';
import { makeFalls, makeSea } from '../../../../../src/render/water.js';
import { addMovers, addYard, BEAM, GUN, START, trackAt } from './yard.js';
import { makeControls } from './controls.js';
import { HELP, SCHEMES } from './schemes.js';

const $ = id => document.getElementById(id), SKY = 0xc9dfe6, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
const coarse = matchMedia('(pointer: coarse)').matches;
const renderer = new THREE.WebGLRenderer({ canvas: $('view'), antialias: !coarse, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, coarse ? 1.5 : 2)); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
const scene = new THREE.Scene(); scene.background = new THREE.Color(SKY); scene.fog = new THREE.Fog(SKY, 400, 3200);
const camera = new THREE.PerspectiveCamera(70, 1, 0.1, 3600); camera.rotation.order = 'YXZ';
scene.add(new THREE.HemisphereLight(0xe6f1ff, 0x8d8162, 1.6));
const sun = new THREE.DirectionalLight(0xffecc8, 2.6); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024);
Object.assign(sun.shadow.camera, { left: -45, right: 45, top: 45, bottom: -45, near: 1, far: 220 }); sun.shadow.normalBias = 0.5; scene.add(sun, sun.target);

const w = buildWorld(), { beam } = addYard(w), sea = makeSea(SKY), falls = makeFalls(w);
addLand(scene, w.main, false, w.waters); addLand(scene, w.home, true); addScenery(scene, w); scene.add(sea, falls);
const M = addMovers(scene, w), beamY = beam.cy;

const p = newPlayer(0, 0), view = { yaw: 0, pitch: 0 };
const G = { mode: 'foot', carrying: null, pack: [], ducked: false, right: false, s: 1, smashed: false, seen: {}, tips: true, playing: false, eye: 0, ladderHold: false, shot: 0, runFor: 0 };
const veh = {};
function reset() {
  Object.assign(veh, {
    jeep: { x: X(768), z: Z(648), y: 3.5, yaw: -Math.PI / 2, v: 0 },
    boat: { x: X(596.6), z: Z(567.8), y: 0, yaw: -0.41, v: 0 },
    plane: { x: X(607), z: Z(556), y: 0, yaw: -1.26, v: 0, pitch: 0, bank: 0, air: false },
  });
  Object.assign(G, { mode: 'foot', carrying: null, pack: [], right: false, s: 1, smashed: false });
  Object.assign(items.plug, { x: X(660), y: 4.4, z: Z(652), gone: false, on: null }); Object.assign(items.battery, { x: X(664), y: 3.5, z: Z(641), gone: false, on: null });
}
const items = { plug: { name: 'spark plug' }, battery: { name: 'battery', big: true } };
reset();

const c = makeControls($('view'), view, { action, tap, menu: () => menu(true), device: () => { describe(); }, refused: () => say('Click to look around') });

// ---- things you can use ----
const cartAt = () => trackAt(G.s, G.right);
function things() {
  const t = [];
  for (const [id, i] of Object.entries(items)) if (!i.gone && G.carrying !== id) t.push({ id, kind: 'take', x: i.x, y: i.y + 0.25, z: i.z, r: 0.4, hands: !!i.big, label: 'Pick up ' + i.name, run: () => take(id) });
  const k = cartAt();
  t.push({ id: 'cart', kind: 'use', x: k.x, y: 4.4, z: k.z, r: 1.1, hands: true, label: 'Push the cart', run: () => enter('cart') });
  t.push({ id: 'lever', kind: 'use', x: X(728), y: 4.4, z: Z(649.6), r: 0.6, label: 'Switch the track', run: () => { if (G.s > 10.5) return say('Pull the cart back first'); G.right = !G.right; done('switch'); } });
  t.push({ id: 'gun', kind: 'use', x: X(GUN[0]), y: 4.8, z: Z(GUN[1]), r: 0.7, hands: true, label: 'Use the gun', run: () => enter('gun') });
  for (const [id, name, r] of [['jeep', 'Jeep', 1.9], ['boat', 'Boat', 3.2], ['plane', 'Plane', 4]]) t.push({ id, kind: 'ride', x: veh[id].x, y: veh[id].y + 1, z: veh[id].z, r, label: `Get in the ${name}`, run: () => enter(id) });
  return t;
}
const gapTo = t => Math.hypot(t.x - p.x, t.z - p.z) - t.r;
function nearest(kind) {
  if (G.mode !== 'foot' || p.mode === 'ladder') return null;
  let best = null, score = 9;
  for (const t of things()) {
    if (kind && t.kind !== kind) continue;
    const d = Math.hypot(t.x - p.x, t.z - p.z), facing = -(Math.sin(view.yaw) * (t.x - p.x) + Math.cos(view.yaw) * (t.z - p.z)) / (d || 1);
    if (gapTo(t) > (t.kind === 'ride' && t.id !== 'jeep' ? 4 : 2.3) || Math.abs(t.y - p.y) > 2.6 || (facing < 0.3 && d > 1)) continue;
    const s = Math.max(0, gapTo(t)) - facing * 2; if (s < score) { score = s; best = t; }
  }
  return best;
}
const full = t => t?.hands && G.carrying;
function start(t) { if (!t) return; if (full(t)) return say(`Your hands are full. Put the ${items[G.carrying].name} down first`); t.run(); }
function take(id) {
  if (items[id].big) { G.carrying = id; items[id].on = null; } else { items[id].gone = true; G.pack.push(items[id].name); done('small'); say(`${items[id].name} is in your backpack`); }
}
function drop() {
  if (!G.carrying) return;
  if (p.mode !== 'foot' || !p.on) return say('Not here: wait until you are on dry land');
  const i = items[G.carrying]; let spot = [p.x, p.z];
  for (const d of [1.3, 0.9, 0.5]) { const x = p.x - Math.sin(view.yaw) * d, z = p.z - Math.cos(view.yaw) * d, h = w.surface(x, z, p.y + 0.75).h; if (Math.abs(h - p.y) < 0.8 && h > 0.2 && !hitsWall(x, z, p.y, 0.3)) { spot = [x, z]; break; } }
  Object.assign(i, { x: spot[0], z: spot[1], y: w.surface(...spot, p.y + 0.75).h, on: null }); G.carrying = null; done('carry');
}
function enter(mode) {
  G.mode = mode; c.gun = mode === 'gun'; c.calm(); G.ducked = false;
  if (veh[mode]) {
    if (G.carrying) { items[G.carrying].on = mode; say(`The ${items[G.carrying].name} goes in with you`); G.carrying = null; done('carry'); }
    veh[mode].v = 0; view.yaw = veh[mode].yaw; view.pitch = 0;
  }
  if (mode === 'gun') { view.yaw = 0; view.pitch = 0; }
  if (mode === 'cart') view.yaw = cartAt().rot;
}
const stopLabel = () => ({ jeep: 'Get out', boat: 'Get out', plane: 'Get out', gun: 'Step away', cart: 'Let go' })[G.mode] || (G.carrying ? `Put down ${items[G.carrying].name}` : null);
function stop() {
  if (G.mode === 'foot') return drop();
  const v = veh[G.mode];
  if (v) {
    if (v.air) return say('Land on the water first');
    if (Math.abs(v.v) > 2.5) return say('Slow down first');
    let x = v.x + Math.cos(v.yaw) * -2, z = v.z - Math.sin(v.yaw) * -2, y = v.y + 1;
    if (G.mode !== 'jeep') { // step ashore if land or a jetty is close, otherwise into the Life Raft
      let near = 9; y = 3;
      for (let r = 2; r <= 8; r += 1) for (let a = 0; a < 6.28; a += 0.35) { const nx = v.x + Math.cos(a) * r, nz = v.z + Math.sin(a) * r; if (r < near && w.surface(nx, nz, 3).h > 0.4) { near = r; x = nx; z = nz; } }
    }
    v.v = 0; place(w, p, x, z, y);
  } else if (G.mode === 'gun') place(w, p, X(GUN[0]), Z(GUN[1] + 1.4));
  G.mode = 'foot'; c.gun = false; c.calm(); G.eye = p.y + 1.65;
}
function action(a) {
  if (a.startsWith('scheme')) return setScheme(Object.keys(SCHEMES)[a[6] - 1]);
  if (a === 'next') return goTo(nextTask());
  if (!G.playing) return;
  if (a === 'stop') return stop();
  if (a === 'act') { if (G.mode !== 'foot') return stop(); const t = nearest(); return t && !full(t) ? start(t) : drop(); }
  if (a === 'take') return start(nearest('take'));
  if (a === 'drop') return G.mode === 'foot' ? drop() : undefined;
  if (a === 'ride') return veh[G.mode] ? stop() : start(nearest('ride'));
  if (a === 'use') return G.mode === 'gun' || G.mode === 'cart' ? stop() : start(nearest('use'));
}
const V3 = new THREE.Vector3();
function onScreen(t) { V3.set(t.x, t.y, t.z); const d = V3.distanceTo(camera.position); V3.project(camera); return V3.z > 1 ? null : { x: (V3.x + 1) / 2 * innerWidth, y: (1 - V3.y) / 2 * innerHeight, size: Math.min(400, t.r / d * innerHeight / 1.4), d }; }
function tap(x, y) {
  if (G.mode !== 'foot' || p.mode === 'ladder') return;
  let best = null, score = Infinity;
  for (const t of things()) { const s = onScreen(t); if (!s) continue; const off = Math.hypot(s.x - x, s.y - y); if (off < Math.max(46, s.size) && off + s.d * 8 < score) { score = off + s.d * 8; best = t; } }
  if (!best) return;
  if (gapTo(best) > (best.kind === 'ride' && best.id !== 'jeep' ? 5 : 3)) return gapTo(best) < 40 ? say('Walk a bit closer') : undefined;
  start(best);
}

// ---- moving ----
function hitsWall(x, z, y, r) {
  for (const b of w.solids) {
    if (b === beam || b.cy - b.h / 2 > y + 1.7 || b.cy + b.h / 2 < y + 0.5) continue;
    const ax = x - b.cx, az = z - b.cz, k = Math.cos(b.rot), n = Math.sin(b.rot);
    if (Math.abs(ax * k - az * n) < b.w / 2 + r && Math.abs(ax * n + az * k) < b.d / 2 + r) return true;
  }
  return false;
}
const inTunnel = () => Math.abs(p.x - X(BEAM.x)) < 1.9 && Math.abs(p.z - Z(BEAM.y)) < 1.7 && p.y < 4;
const LADDER = w.ladder, NONE = { ...LADDER, x: 1e6 };
function walk(i, dt) {
  G.ducked = i.duck || (G.ducked && inTunnel()); beam.cy = G.ducked ? 1e4 : beamY;
  if (G.ducked && inTunnel()) done('duck');
  w.ladder = G.carrying ? NONE : LADDER;
  const s = Math.sin(view.yaw), k = Math.cos(view.yaw), slow = G.ducked ? 0.55 : 1, was = p.mode, wasTop = p.y > LADDER.top - 0.4;
  let dx = (i.side * k - i.fwd * s) * slow, dz = (-i.side * s - i.fwd * k) * slow;
  if (p.mode === 'ladder') { // forward is always up, wherever you look
    if (G.ladderHold && Math.abs(i.fwd) < 0.1) G.ladderHold = false;
    const up = G.ladderHold ? -1 : i.fwd; dx = -LADDER.nx * up; dz = -LADDER.nz * up;
  }
  const { rescues } = p, y0 = p.y;
  step(w, p, { dx, dz, run: i.run && !G.ducked, jump: i.jump && !G.ducked }, dt);
  if (was === 'foot' && p.mode === 'ladder') G.ladderHold = wasTop; // stepping on from the top: keep going down until you let go
  if (was === 'ladder' && p.mode === 'foot' && p.y > y0) done('ladder');
  if (p.rescues !== rescues) say('Back to safety');
  for (const id of ['jeep', 'cart']) { const o = id === 'jeep' ? veh.jeep : cartAt(), r = id === 'jeep' ? 1.7 : 1.2, x = p.x - o.x, z = p.z - o.z, d = Math.hypot(x, z) || 1; if (d < r && Math.abs(p.y - 3.5) < 2) { p.x = o.x + x / d * r; p.z = o.z + z / d * r; } }
  G.runFor = i.run && Math.hypot(dx, dz) > 0.5 && p.mode === 'foot' ? G.runFor + dt : G.runFor; if (G.runFor > 1.5) done('run');
  if (Math.hypot(p.x - X(672), p.z - Z(646)) < 1.3 && p.y > 4.5) done('jump');
  if (p.x > X(709.5) && p.x < X(714) && p.y > 6.5) done('ledge');
  if (p.mode === 'afloat') { G.rowed = (G.rowed || 0) + Math.hypot(dx, dz) * dt; if (G.rowed > 3) done('raft'); }
}
function free(id, x, z, y) {
  if (id === 'jeep') { const s = w.surface(x, z, y + 1); return s.h > 0.5 && (s.deck || s.steep < 0.7) && Math.abs(s.h - y) < 1 && !hitsWall(x, z, y, 1.1); }
  return w.surface(x, z, 3).h < -0.7;
}
function drive(id, i, dt) {
  const v = veh[id], was = v.yaw, sch = c.scheme, plane = id === 'plane', top = { jeep: 9, boat: 9, plane: 32 }[id];
  let power = i.fwd, turn = i.side, nose = view.pitch;
  if (sch === 'jobs') { power = plane ? i.power : clamp(i.pedal, -1, 1); nose = -i.fwd * 0.4; }
  if (sch === 'tap') turn = clamp(-wrap(view.yaw - v.yaw) * 2.5, -1, 1);
  if (power > 0.1) v.v += (v.v < 0 ? 12 : plane ? 7 : 5) * power * dt; else if (power < -0.1) v.v += (v.v > 0 ? 10 : 4) * power * dt; else if (!v.air) v.v -= v.v * (id === 'jeep' ? 1.2 : 0.5) * dt;
  v.v = clamp(v.v, v.air ? 16 : -3, top);
  const bite = v.air ? 0.8 : clamp(v.v / 3, -1, 1) * (plane ? 0.8 : 1.1);
  v.yaw -= turn * bite * dt;
  if (sch !== 'tap') { // the view turns with the vehicle, then drifts back to straight ahead
    view.yaw += v.yaw - was;
    if (performance.now() - c.lastLook > 1500 && Math.abs(v.v) > 1) { view.yaw -= wrap(view.yaw - v.yaw) * Math.min(1, dt * 2); if (!(plane && sch === 'one')) view.pitch -= view.pitch * Math.min(1, dt * 2); }
  }
  const nx = v.x - Math.sin(v.yaw) * v.v * dt, nz = v.z - Math.cos(v.yaw) * v.v * dt;
  if (plane && v.air) {
    v.pitch += (clamp(nose, -0.45, 0.45) - v.pitch) * Math.min(1, dt * 2.5); v.bank += (-turn * 0.5 - v.bank) * Math.min(1, dt * 3);
    v.x = nx; v.z = nz; v.y += v.v * Math.sin(v.pitch) * dt; v.y = Math.min(v.y, 220);
    const land = w.ground(nx, nz);
    if (land > -0.7 ? v.y < land + 1 : false) { say('Bump! Back on the water'); Object.assign(v, { x: X(607), z: Z(556), y: 0, yaw: -1.26, v: 0, pitch: 0, bank: 0, air: false }); view.yaw = v.yaw; view.pitch = 0; }
    else if (v.y <= 0) { v.y = 0; v.air = false; v.pitch = v.bank = 0; v.v = Math.min(v.v, 14); done('plane'); say('Splashdown!'); }
    if (Math.hypot(v.x, v.z) > 1800) { v.yaw += Math.PI; view.yaw += Math.PI; v.x *= 0.98; v.z *= 0.98; say('Turned back towards the island'); }
  } else if (free(id, nx, nz, v.y)) {
    v.x = nx; v.z = nz; if (id === 'jeep') v.y = w.surface(nx, nz, v.y + 1).h;
    if (plane) { v.bank = 0; if (v.v > 17 && nose > 0.06) { v.air = true; v.y = 0.05; v.pitch = 0.1; } }
  } else v.v = 0;
  v.gone = (v.gone || 0) + Math.abs(v.v) * dt; if (v.gone > 40 && !plane) done(id);
  p.x = v.x; p.z = v.z; p.y = v.y;
}
function push(i, dt) {
  const end = G.right ? (G.smashed ? 27 : 25) : 25;
  G.s = clamp(G.s + i.fwd * 1.8 * dt, 1, end);
  if (G.right && G.s > 24.5 && !G.smashed) { G.smashed = true; say('Smash!'); done('cart'); }
  const a = trackAt(G.s - 1.7, G.right); p.x = a.x; p.z = a.z; p.y = 3.5; p.vy = 0; p.on = true;
}
const tracers = []; { const g = new THREE.BoxGeometry(0.05, 0.05, 2), m = new THREE.MeshBasicMaterial({ color: 0xffe08a }); for (let i = 0; i < 12; i++) { const t = new THREE.Mesh(g, m); t.visible = false; scene.add(t); tracers.push({ m: t, d: new THREE.Vector3(), life: 0 }); } }
let nextTracer = 0; const aim = new THREE.Vector3(), rel = new THREE.Vector3();
function shoot(i, dt) {
  view.yaw = clamp(wrap(view.yaw), -1.1, 1.1); view.pitch = clamp(view.pitch, -0.35, 0.6);
  p.x = X(GUN[0]) + Math.sin(view.yaw) * 0.9; p.z = Z(GUN[1]) + Math.cos(view.yaw) * 0.9; p.y = 3.5; G.shot -= dt; M.flash.visible = i.fire && G.shot > 0.05;
  if (!i.fire || G.shot > 0) return;
  G.shot = 0.11; aim.set(-Math.sin(view.yaw) * Math.cos(view.pitch), Math.sin(view.pitch), -Math.cos(view.yaw) * Math.cos(view.pitch));
  const t = tracers[nextTracer++ % 12]; t.d.copy(aim); t.life = 0.7; t.m.visible = true; t.m.position.copy(M.gun.position).addScaledVector(aim, 1.5); t.m.rotation.copy(M.gun.rotation);
  for (const b of M.barrels) { rel.copy(b.m.position).sub(camera.position); const along = rel.dot(aim); if (along > 0 && rel.addScaledVector(aim, -along).length() < 1) { b.vy = 6; b.up = true; done('gun'); } }
}

// ---- things to try ----
const TASKS = [
  ['run', 'Walk, then run', START, [672, 646]], ['small', 'Pick up the spark plug', [658.6, 650.3], [660, 652]], ['carry', 'Pick up the battery, carry it and put it down', [662.3, 642.2], [664, 641]],
  ['jump', 'Jump onto the crate', [667, 646], [672, 646]], ['duck', 'Duck through the low tunnel', [678, 646], [684, 646]], ['ladder', 'Climb the ladder', [697, 648], [697, 644]], ['ledge', 'Edge along the ledge', [698, 642.1], [705, 642.1]],
  ['switch', 'Switch the cart track', [726.8, 647.8], [728, 649.6]], ['cart', 'Push the cart through the boards', [716.5, 652], [730, 652]], ['gun', 'Fire the machine gun and hit a barrel', [752, 642], [752, 623]],
  ['jeep', 'Drive the Jeep', [766.2, 650.6], [768, 648]], ['raft', 'Take the Life Raft out', [620, 614], [612, 585]], ['boat', 'Drive the Boat', [599, 571], [596.6, 567.8]], ['plane', 'Fly the Plane and land on the water', [602.8, 562.3], [607, 556]],
];
const nextTask = () => TASKS.find(t => !G.seen[t[0]]) || TASKS[0];
function goTo([id, , at, to]) {
  if (veh.plane.air) Object.assign(veh.plane, { x: X(607), z: Z(556), y: 0, yaw: -1.26, v: 0, pitch: 0, bank: 0, air: false });
  if (['jeep', 'boat', 'plane'].includes(id) && !(Math.hypot(veh[id].x - X(to[0]), veh[id].z - Z(to[1])) < 4)) { const keep = { carrying: G.carrying, pack: G.pack, s: G.s, right: G.right, smashed: G.smashed }, it = JSON.stringify(items); reset(); Object.assign(G, keep); const back = JSON.parse(it); for (const k in back) Object.assign(items[k], back[k]); }
  if (id === 'cart' && G.s > 10) { G.s = 1; G.smashed = false; }
  for (const k in veh) veh[k].v = 0;
  G.mode = 'foot'; c.gun = false; c.calm(); G.ducked = false; G.runFor = 0; place(w, p, X(at[0]), Z(at[1]));
  view.yaw = Math.atan2(at[0] - to[0], at[1] - to[1]); view.pitch = id === 'small' || id === 'carry' ? -0.35 : id === 'plane' || id === 'boat' ? -0.15 : 0; G.eye = p.y + 1.65; list();
}
function done(id) { if (G.seen[id]) return; G.seen[id] = true; $('tick').textContent = 'Done: ' + TASKS.find(t => t[0] === id)[1]; $('tick').classList.add('show'); clearTimeout(done.t); done.t = setTimeout(() => $('tick').classList.remove('show'), 2200); list(); }
function list() {
  const t = TASKS.find(x => !G.seen[x[0]]), n = TASKS.filter(x => G.seen[x[0]]).length;
  $('todo').textContent = t ? t[1] : 'All done. Try the next set of controls'; $('count').textContent = `${n} of ${TASKS.length} done`;
  $('go').innerHTML = TASKS.map(([id, name]) => `<button type="button" data-id="${id}" class="${G.seen[id] ? 'did' : ''}">${G.seen[id] ? '✓ ' : ''}${name}</button>`).join('');
}
let sayT = 0; function say(m) { $('say').textContent = m; sayT = 2.4; }

// ---- what the screen shows ----
function tip() {
  const T = c.device === 'touch', s = c.scheme, near = (x, y, r) => Math.hypot(p.x - X(x), p.z - Z(y)) < r;
  if (G.mode === 'cart') return T ? 'Left thumb: push up to push, down to pull back' : 'W pushes, S pulls back';
  if (G.mode === 'gun') return G.seen.gun ? '' : T ? (s === 'tap' ? 'Hold and drag your right thumb to aim and fire' : 'Right thumb aims. Hold Fire') : 'Mouse aims. Hold the left button to fire';
  if (veh[G.mode]) { if (G.seen[G.mode]) return ''; const h = HELP[s].find(r => r[0].startsWith(G.mode === 'plane' ? 'Plane' : 'Jeep')); return h[T ? 2 : 1] + (G.mode === 'plane' && !veh.plane.air ? '. Get fast, then lift the nose' : ''); }
  if (p.mode === 'ladder') return T ? 'Push up to climb, pull down to go down' : 'W goes up, S goes down';
  if (near(697, 645, 3) && p.y < 5) return G.carrying ? 'You need both hands for the ladder' : G.seen.ladder ? '' : 'Walk into the ladder to climb';
  if (near(672, 646, 4) && !G.seen.jump) return T ? 'Jump gets you onto low things' : 'Space to jump onto low things';
  if (near(684, 646, 4) && !G.seen.duck) return T ? 'Tap Duck to get under' : c.sticky ? 'Press C to duck' : 'Hold C to duck';
  if (near(700, 642, 2.5) && p.y > 6 && !G.seen.ledge) return 'Walk along the ledge. You cannot fall unless you jump';
  if (near(620, 595, 16) && !G.seen.raft) return 'Walk into the sea to launch the Life Raft';
  if (G.carrying === 'battery' && !G.seen.carry) return 'Your hands are full: no ladders, cart or gun until you put it down';
  if (!G.seen.run && near(...START, 14)) return T ? (s === 'jobs' ? 'Left thumb walks. Tap Run to run' : 'Left thumb walks. Push it further out to run') : c.sticky ? 'Press Shift to run' : 'Hold Shift to run';
  return '';
}
const cap = (k, t) => `<kbd>${k}</kbd> ${t}`;
function hud() {
  const s = c.scheme, T = c.device === 'touch', foot = G.mode === 'foot', gun = G.mode === 'gun', ride = !!veh[G.mode], plane = G.mode === 'plane', st = stopLabel(), pad = [], onFoot = foot && p.mode !== 'ladder';
  let keysLine = [];
  if (s === 'one') {
    const t = nearest(), label = !foot ? st : t && !full(t) ? t.label : st;
    if (gun) pad.push({ id: 'fire', label: 'Fire', at: [0, 0], big: 1 }, { id: 'act', label: st, at: [1.3, 0] });
    else pad.push({ id: 'act', label: label || '', at: [0, 0], big: 1, off: !label });
    if (foot) pad.push({ id: 'jump', label: 'Jump', at: [1.3, 0] }, { id: 'duck', label: 'Duck', at: [0, 1.3] });
    if (label) keysLine.push(cap('E', label));
  } else if (s === 'tap') {
    if (foot) pad.push({ id: 'jump', label: 'Jump', at: [0, 0] }, { id: 'duck', label: 'Duck', at: [0, 1] });
    if (st) { pad.push({ id: 'stop', label: st, pill: 1 }); keysLine.push(cap('Right-click', st)); }
  } else {
    const k = n => nearest(n);
    if (foot) {
      pad.push({ id: 'jump', label: 'Jump', at: [0, 0] }, { id: 'duck', label: 'Duck', at: [0, 1] }, { id: 'run', label: 'Run', at: [1, 0] }, { id: 'use', label: 'Use', at: [1, 1], off: !k('use') },
        { id: 'take', label: 'Take', at: [2, 0], off: !k('take') }, { id: 'drop', label: 'Drop', at: [2, 1], off: !G.carrying }, { id: 'ride', label: 'In/Out', at: [0, 2], off: !k('ride') });
      for (const [key, kind] of [['E', 'take'], ['F', 'ride'], ['R', 'use']]) if (k(kind)) keysLine.push(cap(key, k(kind).label)); if (G.carrying) keysLine.push(cap('Q', st));
    } else if (ride) { pad.push(...(plane ? [{ id: 'fast', label: 'Faster', at: [0, 0] }, { id: 'slow', label: 'Slower', at: [1, 0] }] : [{ id: 'go', label: 'Go', at: [0, 0] }, { id: 'back', label: 'Back', at: [1, 0] }]), { id: 'ride', label: 'In/Out', at: [0, 2] }); keysLine.push(cap('F', st)); }
    else { if (gun) pad.push({ id: 'fire', label: 'Fire', at: [0, 0] }); pad.push({ id: 'use', label: st, at: [1, 1] }); keysLine.push(cap('R', st)); }
  }
  c.setPad(T ? pad : []);
  const line = !T && G.tips ? keysLine.join('&emsp;') : ''; if (hud.line !== line) { hud.line = line; $('keysline').innerHTML = line; $('keysline').hidden = !line; }
  const text = sayT > 0 ? $('say').textContent : G.tips ? tip() : ''; if ($('say').textContent !== text) $('say').textContent = text; $('say').hidden = !text;
  $('cross').hidden = T || !(s === 'tap' && onFoot || gun) && !onFoot;
  // "Tap the thing": name the things within reach, right where they are.
  const tags = s === 'tap' && onFoot ? things().filter(t => gapTo(t) < (t.kind === 'ride' && t.id !== 'jeep' ? 5 : 3)) : [];
  const el = $('tags'); while (el.children.length < tags.length) el.append(document.createElement('span'));
  [...el.children].forEach((e, i) => { const t = tags[i], q = t && onScreen(t); e.hidden = !q; if (q) { e.textContent = t.label; e.style.transform = `translate(-50%,-50%) translate(${clamp(q.x, 80, innerWidth - 80)}px,${clamp(q.y - 34, 90, innerHeight - 40)}px)`; } });
  $('bag').textContent = G.pack.length ? 'Backpack: ' + G.pack.join(', ') : ''; $('bag').hidden = !G.pack.length;
}
function describe() {
  const s = c.scheme, T = c.device === 'touch', n = Object.keys(SCHEMES).indexOf(s) + 1;
  document.body.classList.toggle('touch', T);
  $('scheme').innerHTML = `<b>${n} of 3</b> ${SCHEMES[s].name}`;
  $('pick').innerHTML = Object.entries(SCHEMES).map(([id, q], i) => `<button type="button" data-id="${id}" aria-pressed="${id === s}"><b>${i + 1}. ${q.name}</b><span>${q.about}</span></button>`).join('');
  $('how').innerHTML = HELP[s].map(r => `<tr><th>${r[0]}</th><td>${r[T ? 2 : 1]}</td></tr>`).join(''); $('howfor').textContent = T ? 'on touch' : 'on keyboard and mouse';
  $('keysonly').hidden = T;
}
function setScheme(s) { if (!SCHEMES[s] || s === c.scheme) return; c.scheme = s; c.clear(); G.seen = {}; G.runFor = 0; G.rowed = 0; for (const k in veh) veh[k].gone = 0; try { history.replaceState(null, '', '#' + s); } catch { /* fine */ } describe(); list(); if (G.playing) say(SCHEMES[s].name); }
const cycle = d => { const k = Object.keys(SCHEMES); setScheme(k[(k.indexOf(c.scheme) + d + 3) % 3]); };
function menu(open) { G.playing = !open; c.active = !open; c.clear(); if (open) c.unlock(); $('menu').hidden = !open; $('hud').hidden = open; }

$('play').onclick = () => { menu(false); if (c.device === 'keys') c.lock(); };
$('open').onclick = () => menu(true); $('prev').onclick = () => cycle(-1); $('nextscheme').onclick = () => cycle(1); $('next').onclick = () => goTo(nextTask());
$('pick').onclick = e => { const b = e.target.closest('button'); if (b) setScheme(b.dataset.id); };
$('go').onclick = e => { const b = e.target.closest('button'); if (b) { goTo(TASKS.find(t => t[0] === b.dataset.id)); $('play').onclick(); } };
$('hold').onchange = () => { c.sticky = $('hold').value === 'once'; }; $('tips').onchange = () => { G.tips = $('tips').value === 'on'; };
$('stuck').onclick = () => { if (G.mode === 'foot') rescue(w, p); else goTo(TASKS.find(t => t[0] === G.mode)); $('play').onclick(); };
addEventListener('hashchange', () => setScheme(location.hash.slice(1)));

function size() { renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); }
addEventListener('resize', size); size();

function draw(dt, now) {
  const v = veh[G.mode], seat = { jeep: [-0.4, 1.75, 0.25], boat: [0, 1.7, 0.6], plane: [0, 1.95, -0.2] }[G.mode];
  for (const k of ['jeep', 'boat', 'plane']) { const o = veh[k]; M[k].position.set(o.x, o.y + (k === 'jeep' ? 0 : Math.sin(now / 700) * 0.05), o.z); M[k].rotation.set(o.pitch || 0, o.yaw, o.bank || 0, 'YXZ'); }
  M.prop.rotation.z += dt * (G.mode === 'plane' ? 12 + veh.plane.v : 0);
  if (v) { V3.set(...seat).applyEuler(M[G.mode].rotation).add(M[G.mode].position); camera.position.copy(V3); camera.rotation.set(view.pitch + (G.mode === 'plane' && c.scheme === 'jobs' ? v.pitch : 0), view.yaw, (v.bank || 0) * 0.5); G.eye = V3.y; }
  else {
    const wet = p.mode === 'swim' ? 1.25 : p.mode === 'afloat' ? 2.1 : G.ducked ? 0.95 : 1.65, target = p.y + wet;
    G.eye += (target - G.eye) * Math.min(1, dt * 14); if (Math.abs(target - G.eye) > 4) G.eye = target;
    camera.position.set(p.x, G.eye, p.z); camera.rotation.set(view.pitch, view.yaw, 0);
  }
  M.raft.visible = G.mode === 'foot' && p.mode === 'afloat'; M.raft.position.set(p.x, 0.1, p.z);
  const k = cartAt(); M.cart.position.set(k.x, 3.6, k.z); M.cart.rotation.y = k.rot;
  M.lever.position.set(X(728), 3.5, Z(649.6)); M.lever.rotation.z = G.right ? -0.5 : 0.5;
  const e = trackAt(26.2, true); M.boards.position.set(e.x, G.smashed ? 2.75 : 3.5, e.z); M.boards.rotation.set(0, e.rot + Math.PI / 2, G.smashed ? 1.4 : 0);
  M.gun.position.set(X(GUN[0]), 4.85, Z(GUN[1])); M.gun.rotation.set(G.mode === 'gun' ? view.pitch : 0, G.mode === 'gun' ? view.yaw : 0, 0, 'YXZ'); if (G.mode !== 'gun') M.flash.visible = false;
  for (const [id, i] of Object.entries(items)) {
    const m = M[id]; m.visible = !i.gone;
    if (i.on) { const o = M[i.on]; V3.set(0.3, i.on === 'jeep' ? 1 : 0.6, 1.3).applyEuler(o.rotation).add(o.position); i.x = V3.x; i.y = V3.y; i.z = V3.z; }
    if (G.carrying === id) { V3.set(0, -0.62, -0.95).applyEuler(camera.rotation).add(camera.position); m.position.copy(V3); m.rotation.set(0, view.yaw, 0); } else { m.position.set(i.x, i.y, i.z); m.rotation.y = 0.4; }
  }
  for (const b of M.barrels) if (b.up) { b.vy -= 12 * dt; b.m.position.y += b.vy * dt; b.m.rotation.x += dt * 7; if (b.m.position.y < b.rest) { b.m.position.y = b.rest; b.m.rotation.x = 0; b.up = false; } }
  for (const t of tracers) if (t.life > 0) { t.life -= dt; t.m.position.addScaledVector(t.d, 90 * dt); t.m.visible = t.life > 0; }
  sea.position.set(p.x, 0, p.z); sea.material.uniforms.t.value = falls.material.uniforms.t.value = now / 1000 % 3600;
  sun.target.position.set(p.x, p.y, p.z); sun.position.set(p.x - 50, p.y + 80, p.z + 35);
  camera.updateMatrixWorld(); renderer.render(scene, camera);
}
let last = performance.now(), behind = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min((now - last) / 1000, 0.1); last = now; sayT -= dt;
  if (G.playing) for (behind += dt; behind > 1 / 60; behind -= 1 / 60) { const i = c.read(), h = 1 / 60; if (G.mode === 'foot') walk(i, h); else if (G.mode === 'cart') push(i, h); else if (G.mode === 'gun') shoot(i, h); else drive(G.mode, i, h); }
  draw(dt, now); if (G.playing) hud();
}
if (SCHEMES[location.hash.slice(1)]) c.scheme = location.hash.slice(1);
goTo(TASKS[0]); describe(); requestAnimationFrame(frame);
window.proto = { G, p, veh, view, c, items, goTo: id => goTo(TASKS.find(t => t[0] === id)), menu, X, Z, onScreen, things, setScheme };
