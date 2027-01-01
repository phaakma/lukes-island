// Draws the game: the place the player is in, everything that moves there, and the view.
import * as THREE from 'three';
import { NORTH, toWorld } from '../world/deep.js';
import { homeAt } from '../world/layout.js';
import { HIDDEN, SLAB, trackAt } from '../world/rooms.js';
import { X, Z } from '../world/world.js';
import { ITEMS } from '../game/text.js';
import { MOST } from '../game/balls.js';
import { known, pose } from '../game/subs.js';
import { addLand } from './land.js';
import { makeDeep } from './deep.js';
import { addTubeSea } from './tubesea.js';
import { clock as sway } from './creatures.js';
import { addDressing } from './dress.js';
import { at as turned, box, drum, ring, tube } from './geometry.js';
import { makeInterior } from './interior.js';
import { solid } from './materials.js';
import { BALL_COLOURS, ballMaterial, ballShape, makeBoat, makeCanopy, makeCart, makeGun, makeItem, makeJeep, makeLever, makeRaft, mover } from './models.js';
import { makeMood } from './mood.js';
import { addPanel } from './panel.js';
import { makeParticles } from './particles.js';
import { makePlane } from './plane.js';
import { addScenery, rest, restPlane } from './scenery.js';
import { addSealife } from './sealife.js';
import { makeBase } from './base.js';
import { makeSecret } from './secret.js';
import { addLight, makeSky } from './sky.js';
import { makeBike, WHEEL } from './bike.js';
import { atHome } from '../game/bike.js';
import { makeSubmarine } from './submarine.js';
import { makeFalls, makeSea } from './water.js';
import { farItem, makeDinghy, makeFlyer, makeWolf } from './beasts.js';
import { addHorizon } from './horizon.js';
import { addDiving } from './diver.js';
import { makeIsleScene } from './isle.js';
import { makePortal, makeSlab } from './portal.js';
import { addSpeck, makeCave, makeOrbitScene, makeShip } from './starship.js';
import { wearing } from '../game/starship.js';
import { teaDoes } from '../game/glass.js';

const SEAT = { jeep: [-0.4, 1.78, 0.25], boat: [0, 1.75, 0.6], plane: [-0.33, 2.72, 0.05], bike: [0, 1.46, 0.42], wolf: [0, 2.5, 0.35], dragon: [0, 1.1, 0.4], dinghy: [0, 1.5, 0.55] }, GEM = [0.07, 0.25, 0.32], BIG = [0, 0.05, 0.09], RED = [0.75, 0.5, 0.5], NONE = [0, 0, 0];
const HOLD = { propeller: [0, -0.75, -1.35, 0.7], door: [0, -0.95, -1.3, 0.85], radiator: [0, -0.72, -1.05, 0.8], battery: [0, -0.62, -0.9, 0.9], mgun: [0.1, -0.75, -0.9, 0.9], fuel: [0.22, -0.72, -0.85, 0.9], giant: [0, -1.0, -1.1, 0.9], ball: [0, -0.42, -1.0, 0.95], grapple: [0, -0.62, -0.6, 0.55], wheels: [0, -0.85, -1.25, 0.85], bikemotor: [0, -0.75, -0.95, 0.9], gold1: [0, -0.5, -0.8, 1], gold2: [0, -0.5, -0.8, 1], gold3: [0, -0.5, -0.8, 1], pickaxe: [0.1, -0.6, -0.95, 0.9], divesuit: [0, -0.95, -1.15, 0.8], bell: [0, -0.8, -1.05, 0.85], ruby: [0, -0.52, -0.95, 0.8], timber: [0.1, -0.72, -1.15, 0.85], dragonegg: [0, -0.78, -1.05, 0.9], teapot: [0.12, -0.55, -0.8, 1] };
const LOADS = { jeep: { engine: [0, 0.75, 1.05], wing: [0, 1.95, 0.4], planks: [0, 2.14, 0.6], giant: [0.42, 0.95, 0.25], ball: [0.38, 1.35, 0.3], small: [[-0.36, 0.7, 1.05], [0.36, 0.7, 1.05], [0, 0.7, 1.35], [0, 1, 1.0]] }, boat: { engine: [0, 0.12, -1.45], giant: [0, 0.12, 1.75], wing: [0.98, 0.62, 0.1], ball: [-0.55, 0.85, 1.0], small: [[-0.5, 0.12, 1.5], [0.5, 0.12, 1.5], [0, 0.12, -1.3], [0.4, 0.12, 0.4]] } };
const TURRET = 2.45, turnTo = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;

export function makeStage(canvas, w, rooms, { touch = false, heavy = false } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, touch ? 1.5 : 2)); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.info.autoReset = false;
  const camera = new THREE.PerspectiveCamera(70, 1, 0.2, 3600); camera.rotation.order = 'YXZ';
  const out = new THREE.Scene(), trees = heavy ? (w.trees = w.plant(6500)) : w.trees, sky = makeSky(), sea = makeSea(w), falls = makeFalls(w), lights = addLight(out);
  addLand(out, w, trees); out.add(sky, sea, falls); const scenery = addScenery(out, w, trees, heavy ? (w.rocks = w.strew(1600)) : w.rocks), dressing = addDressing(out, w), panel = addPanel(out, w), mood = makeMood({ scene: out, sky, sea, falls, lights });
  addSpeck(out); const horizon = addHorizon(out), inside = {}; let gate = null, slab = null, warm = 0, secret = null, base = null, tubeSea = null, readied = 0;
  const room = id => { if (!inside[id]) { inside[id] = id === 'deep' ? makeDeep(particles, w) : rooms[id].outdoor ? makeIsleScene(rooms[id], particles, { touch, heavy }) : id === 'cosmic' ? makeCave(rooms[id]) : id === 'ship' ? makeShip(rooms[id], w, rooms) : id === 'orbit' ? makeOrbitScene(rooms[id], w, rooms) : makeInterior(rooms[id]); if (id === 'tube') tubeSea = addTubeSea(inside[id].scene); if (id === 'sea') { base = makeBase(inside[id], w, rooms.sea); slab = makeSlab(SLAB); inside.sea.scene.add(slab.group); const q = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 4).rotateY(Math.PI).translate(SLAB.x, SLAB.y + 1.4, SLAB.in + 0.5), new THREE.ShaderMaterial({ vertexShader: 'varying vec2 u;void main(){u=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 u;void main(){float r=length((u+vec2(0.,.25))*vec2(1.5,1.2));gl_FragColor=vec4(mix(vec3(.07,.2,.25),vec3(.008,.009,.011),smoothstep(0.,1.15,r)),1.);\n#include <colorspace_fragment>\n}' })); inside.sea.scene.add(q); /* the glow of the ring, seen past the slab */ } if (id === 'vault') { gate = makePortal(rooms.vault.spots.portal); inside.vault.scene.add(gate.group); } if (id === 'below') secret = makeSecret(inside[id], w, rooms.below); } return inside[id]; };

  // ---- things that move ----
  const body = solid({ flatShading: false }), plane = makePlane(body), jeep = makeJeep(), boat = makeBoat(), raft = makeRaft(), canopy = makeCanopy(), cart = makeCart(), mineLever = makeLever(), wallLever = makeLever(0xb8352a, 0.5), hatch = mover([drum(0.62, 0.22, 0, 0.05, 0, 0x6c7274, 20), drum(0.52, 0.1, 0, 0.2, 0, 0x66734a, 20), turned(ring(0.2, 0.035, 0xd6a02c, 6, 18), 0, 0.29, 0, Math.PI / 2), box(0.4, 0.04, 0.04, 0, 0.28, 0, 0xd6a02c), box(0.24, 0.12, 0.2, 0, 0.18, 0.56, 0x35383a)]), guns = w.spots.guns.map(() => makeGun()), roofGun = makeGun(), post = mover([tube([0, 0.7, 0.55], [0, TURRET - 0.08, 0.55], 0.05, 0x3a3f42), tube([-0.5, 0.75, 0.9], [0, TURRET - 0.5, 0.55], 0.035, 0x3a3f42), tube([0.5, 0.75, 0.9], [0, TURRET - 0.5, 0.55], 0.035, 0x3a3f42)]), items = {}, moored = { yellow: makeSubmarine('yellow'), grey: makeSubmarine('grey') }, particles = makeParticles(), sealife = addSealife(out, w, particles);
  const boards = mover([0, 1, 2, 3, 4, 5].map(i => box(0.1, 2.7 + (i % 3) * 0.12, 0.8, 5.35 + (i % 2) * 0.09, 1.35, -30.6 + i * 0.88, i % 2 ? 0x9c7b52 : 0x86684a, 0, 0, (i * 7 % 5 - 2) * 0.012)).concat([box(0.12, 0.24, 5.2, 5.24, 0.8, -28.4, 0x6e5138), box(0.12, 0.24, 5.2, 5.24, 1.95, -28.4, 0x6e5138)]));
  const flying = Array.from({ length: 7 }, (_, i) => mover([box(0.1, 2.4, 0.7, 0, 0, 0, i % 2 ? 0x9c7b52 : 0x86684a)])); let smash = 0, diver = null;
  const oneBall = () => { const m = new THREE.Mesh(ballShape(), ballMaterial(false)); m.castShadow = true; return m; }, handBall = oneBall(), loadBall = { jeep: oneBall(), boat: oneBall() };
  const many = (shape, casts) => { const m = new THREE.InstancedMesh(shape, ballMaterial(true), MOST); m.castShadow = casts; m.receiveShadow = false; m.frustumCulled = false; m.geometry.setAttribute('tone', new THREE.InstancedBufferAttribute(new Float32Array(MOST * 3), 3).setUsage(THREE.DynamicDrawUsage)); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); return m; }, nearBalls = many(ballShape(18, 10), true), farBalls = many(ballShape(6, 4), false), tones = BALL_COLOURS.map(c => new THREE.Color(c));
  const tracers = Array.from({ length: 8 }, () => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 5), new THREE.MeshBasicMaterial({ color: 0xffe9a0 })); m.life = 0; return m; }), splashes = [];
  for (const o of [plane.group, jeep, boat, camera, raft, canopy]) o.rotation.order = 'YXZ'; for (const o of [...guns, roofGun]) o.rotation.order = 'YXZ'; jeep.add(post); wallLever.position.set(...w.spots.lever);
  const hold = new THREE.Group(); camera.add(hold); rest(w, hatch, w.spots.hatchHome[0], w.spots.hatchHome[2], 0, -0.05); const landed = { space: 'out', afloat: false }; { const [a, b] = homeAt(706.5, 220.5); rest(w, raft, X(a), Z(b), 0.7, 0.1); }

  const wolves = rooms.north.spots.wolves.map((_, i) => makeWolf(i)), flyer = makeFlyer(), dinghy = makeDinghy(); for (const m of [...wolves, flyer, dinghy]) m.rotation.order = 'YXZ';
  let cur = 'out', scene = out, eye = 0, snap = null, last = new THREE.Vector3(), slip = new THREE.Vector3(), lastMode = '', lever = 0, flash = 0, gunKick = 0, film = null, stride = 0, dust = 0, heap = 99;
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(0, 0, 0, 'YXZ'), P = new THREE.Vector3(), S1 = new THREE.Vector3(1, 1, 1), V3 = new THREE.Vector3();
  const open = () => cur === 'out' || !!rooms[cur]?.outdoor; // under the sky
  const lamp = (o, x, y, z, base = NONE) => { const l = open() ? NONE : inside[cur].light(x, y, z); o.traverse(m => { if (m.material?.emissive && m.material.type === 'MeshLambertMaterial' && !m.material.transparent) m.material.emissive.setRGB(l[0] + base[0], l[1] + base[1], l[2] + base[2]); }); };
  const show = (o, space, x, y, z, base) => { const on = space === cur; o.visible = on; if (!on) return false; if (o.parent !== scene) scene.add(o); if (x !== undefined) lamp(o, x, y + 0.5, z, base); return true; };

  // Positions between two steps of the game, so that motion is smooth on every screen.
  const take = g => ({ p: [g.p.x, g.p.y, g.p.z], jeep: { ...g.S.jeep }, boat: { ...g.S.boat }, plane: { ...g.S.plane }, bike: { ...g.S.bike }, dinghy: { ...g.S.dinghy }, dragon: g.flight && { ...g.flight }, wolf: { ...g.S.wolves?.[g.S.wolf] }, trolley: g.S.trolley, cart: g.S.cart.s, sub: g.sub && { ...g.sub }, S: g.S, space: g.S.space, mode: g.S.mode });
  const mix = (a, b, k) => (Math.abs(a - b) > 5 ? b : a + (b - a) * k);

  const bike = makeBike(), bikeSheet = bike.heap; let bare = 0, roll2 = 0;
  function drawBike(s, v, dt) {
    const b = s.bike, has = id => b.fitted.includes(id), lit = [0.16, 0.16, 0.14]; bare = b.covered ? 0 : Math.min(1, bare + dt * 1.6); if (!show(bike, 'out', v.x, v.y, v.z, lit)) { bikeSheet.visible = false; return; }
    bike.position.set(v.x, v.y, v.z); bike.rotation.set(v.pitch, v.yaw, v.bank); bike.motor.visible = has('bikemotor'); bike.key.visible = has('bikekey'); bike.blocks.visible = !has('wheels'); roll2 -= b.v * dt / WHEEL; for (const w1 of bike.wheels) { w1.visible = has('wheels'); w1.rotation.x = roll2; }
    bike.sheet.visible = bare < 1; bike.sheet.scale.set(1 - bare * 0.3, 1 - bare * 0.8, 1); bike.sheet.position.set(bare * 1.4, Math.sin(bare * Math.PI) * 0.9, 0); if (show(bikeSheet, 'out')) { const h = atHome(w); bikeSheet.visible = bare >= 1; bikeSheet.position.set(h.x, h.y, h.z); bikeSheet.rotation.set(0, h.yaw, 0); lamp(bikeSheet, h.x, h.y + 0.5, h.z, lit); }
  }
  // what moves on the far islands: the wolves, the little boat, and the dragon while Luke rides it
  function drawFar(g, v, time, dt, bob, px, py, pz) {
    const s = g.S, ridden = s.mode === 'wolf' && !film ? s.wolf : -1;
    wolves.forEach((m, i) => { const q = s.wolves?.[i]; if (!q || !show(m, 'north', q.x, q.y, q.z)) return void (m.visible = false); const on = i === ridden, a = on ? { x: px, y: py, z: pz, yaw: v.wolf.yaw } : q, wet = on ? g.p.mode === 'afloat' : q.y < rooms.north.waterLevel(q.x, q.z) - 0.9; m.collar.visible = s.collar === i; m.position.set(a.x, a.y, a.z); m.rotation.set(0, a.yaw, 0); if (Math.hypot(a.x - camera.position.x, a.z - camera.position.z) < 220) m.pace(on ? g.p.speed || 0 : q.v || 0, dt, wet); else m.visible = false; });
    if (v.dinghy && show(dinghy, 'west', v.dinghy.x, 0, v.dinghy.z)) { const q = v.dinghy, slow = 1 - Math.min(1, Math.abs(q.v) / 5); dinghy.position.set(q.x, bob(q.x, q.z), q.z); dinghy.rotation.set(Math.sin(time * 1.1) * 0.02 * slow + Math.min(0.08, Math.abs(q.v) * 0.012), q.yaw, Math.sin(time * 1.4) * 0.03 * slow); } else dinghy.visible = false;
    if (v.dragon && s.mode === 'dragon' && !film && show(flyer, 'west')) { const q = v.dragon; flyer.position.set(q.x, q.y, q.z); flyer.rotation.set(q.pitch, q.yaw, q.bank); flyer.flap(time); } else flyer.visible = false;
  }
  function drawItems(g, time, alpha) {
    const s = g.S; hold.clear();
    for (const id in s.items) {
      const i = s.items[id]; if (id === 'map') continue; let m = items[id]; const sunk = i.at === 'deep' && cur === 'deep', here = (sunk || i.at === 'world' && i.space === cur) && (id !== 'cavemap' || s.safe) && (id !== 'giant' || s.secret) && Math.hypot(i.x - g.p.x, i.z - g.p.z) < 130, inHand = s.hand === id && !film, load = ((i.at === 'jeep' || i.at === 'boat') && !film) || i.at === 'plane' || i.at === 'sub';
      if (!here && !inHand && !load) { if (m) m.visible = false; continue; } if (!m) { m = items[id] = farItem(id) || makeItem(id); m.rotation.order = 'YXZ'; }
      const base = id === 'ruby' ? RED : id === 'giant' ? BIG : m.gem ? GEM : m.lamp ? [0.35, 0.25, 0.1] : NONE; m.visible = true; m.scale.setScalar(1);
      if (here) { show(m, sunk ? 'deep' : i.space, i.x, i.y, i.z, base); m.position.set(i.x, i.y + (m.gem ? 0.03 : 0), i.z); m.rotation.set(0, i.yaw || 0, 0); if (sunk && id === 'ruby') m.scale.setScalar(3); /* or nobody would see it down there */ if (ITEMS[id].kind === 'pack' && Math.random() < 0.012 && Math.hypot(i.x - g.p.x, i.z - g.p.z) < 12) particles.add(i.x + (Math.random() - 0.5) * 0.25, i.y + 0.15 + Math.random() * 0.25, i.z + (Math.random() - 0.5) * 0.25, 0, 0.12, 0, 0xfff2b8, 0.05, 0.9, 0); }
      else if (inHand) { const h = HOLD[id]; hold.add(m); m.position.set(h[0], h[1], h[2]); m.rotation.set(0.12, id === 'propeller' ? 0 : 0.15, 0); m.scale.setScalar(h[3]); lamp(m, g.p.x, g.p.y + 1, g.p.z, base); }
      else if (i.at === 'sub') { const id2 = Object.keys(s.subs).find(k => s.subs[k].load === id), own = g.sub?.id === id2; if (own && !film) { inside.deep.nose.add(m); m.position.set(0, -1.02, -3.45); } else { moored[id2].add(m); m.position.set(0, -0.55, -8.8); } m.rotation.set(0, 0.5, 0); lamp(m, g.p.x, 1, g.p.z, id === 'ruby' ? RED : [0.2, 0.2, 0.2]); }
      else if (i.at === 'plane') { plane.group.add(m); m.position.set(0.36, 1.86, -0.15); m.rotation.set(0, 0.3, 0); lamp(m, 0, 0, 0, base); }
      else { const v = i.at === 'jeep' ? jeep : boat, L = LOADS[i.at], n = s[i.at].load.filter(k => !L[k]).indexOf(id), q = L[id] || L.small[n % 4]; v.add(m); m.position.set(...q); m.rotation.set(0, id === 'propeller' ? 0.4 * n : 0, id === 'wing' && i.at === 'boat' ? 1.35 : 0); if (!L[id]) m.scale.setScalar(id === 'battery' ? 1 : 0.62); lamp(m, s[i.at].x, 1, s[i.at].z, base); }
    }
    handBall.visible = s.hand === 'ball' && !film; if (handBall.visible) { const h = HOLD.ball; hold.add(handBall); handBall.position.set(h[0], h[1], h[2]); handBall.rotation.set(0.5, 0.4, 0.3); handBall.material.tone.value.copy(tones[g.tone || 0]); lamp(handBall, g.p.x, g.p.y + 1, g.p.z); }
    for (const k of ['jeep', 'boat']) { const b = loadBall[k], v = k === 'jeep' ? jeep : boat; if (b.visible = s[k].load.includes('ball')) { v.add(b); b.position.set(...LOADS[k].ball); b.material.tone.value.copy(tones[g.tone || 0]); } }
    hold.position.y = Math.sin(stride * 4.2) * 0.012;
  }
  function drawBalls(g) {
    let n = 0, f = 0; const eyeAt = camera.position;
    for (const b of g.balls.list) { if (b.space !== cur || b.wait > 0) continue; const d = Math.hypot(b.x - eyeAt.x, b.y - eyeAt.y, b.z - eyeAt.z); if (d > 1200) continue; const m = d < 26 ? nearBalls : farBalls, i = m === nearBalls ? n++ : f++; m.setMatrixAt(i, M.compose(P.set(b.x, b.y, b.z), Q.setFromEuler(E.set(b.spin, b.face, 0.35)), S1)); tones[b.tone].toArray(m.geometry.attributes.tone.array, i * 3); }
    for (const [m, c] of [[nearBalls, n], [farBalls, f]]) { m.count = c; m.visible = c > 0; if (!c) continue; if (m.parent !== scene) scene.add(m); lamp(m, g.p.x, g.p.y + 1, g.p.z); m.instanceMatrix.needsUpdate = m.geometry.attributes.tone.needsUpdate = true; }
  }
  const foam = (x, z, n, k = 1, y = 0.05) => { for (let i = 0; i < n; i++) particles.add(x + (Math.random() - 0.5) * k, y, z + (Math.random() - 0.5) * k, (Math.random() - 0.5) * 1.2 * k, 0.4 + Math.random() * 1.5 * k, (Math.random() - 0.5) * 1.2 * k, 0xf4fffb, 0.09 * k, 0.7, 6); };
  const waterAt = (x, z) => (rooms[cur]?.waterLevel?.(x, z) ?? 0) + 0.05;
  const at = (v, dx, dz) => [v.x + dx * Math.cos(v.yaw) + dz * Math.sin(v.yaw), v.z - dx * Math.sin(v.yaw) + dz * Math.cos(v.yaw)];

  const stage = {
    renderer, camera, mood, particles, plane, out, scene: out, tableau: null, get space() { return cur; }, scenery, sealife, room,
    set film(f) { film = f; }, get film() { return film; },
    before(g) { snap = take(g); }, prepare(id) { if (id !== 'out') renderer.compile(room(id).scene, camera); },
    reset(g) { snap = null; eye = 0; slip.set(0, 0, 0); lastMode = ''; particles.clear(); landed.afloat = false; if (g.S.did.raft === undefined) { const [a, b] = homeAt(706.5, 220.5); landed.space = 'out'; rest(w, raft, X(a), Z(b), 0.7, 0.1); } },
    size(width, height) { renderer.setSize(width, height, false); camera.aspect = width / height; camera.updateProjectionMatrix(); },
    event(name, d, g) {
      if (name === 'pop') { const c = BALL_COLOURS[d.tone]; if (d.space === cur) particles.burst(d.x, d.y, d.z, 26, 5, [c, 0xffffff], 0.16, 0.6, 9, 1.5); }
      if (name === 'shot') { flash = 0.05; gunKick = 1; const t = tracers.find(q => q.life <= 0) || tracers[0], { q, a, far } = d, down = a[1] < 0 ? (q.y + 0.1) / -a[1] : 1e9; t.life = Math.min(far, down, 300) / 260; t.v = a; t.position.set(q.x + a[0] * 1.6, q.y + a[1] * 1.6 - 0.02, q.z + a[2] * 1.6); t.lookAt(q.x + a[0] * 50, q.y + a[1] * 50, q.z + a[2] * 50); if (down < far && w.ground(q.x + a[0] * down, q.z + a[2] * down) < 0) splashes.push([down / 260, q.x + a[0] * down, q.z + a[2] * down]); }
      if (name === 'smash') { smash = 2.4; flying.forEach((m, i) => { m.position.set(5.5, 1.3, -30.6 + i * 0.75); m.rotation.set(0, 0, 0); m.v = [3 + Math.random() * 4, 1 + Math.random() * 2.5, (Math.random() - 0.5) * 3]; m.r = [(Math.random() - 0.5) * 5, (Math.random() - 0.5) * 4, -2 - Math.random() * 3]; }); particles.burst(5.5, 1.3, -28.4, 90, 3.2, [0xb09878, 0x8a7663, 0x6e5138], 0.16, 1.3, 4, 0.8); }
      if (name === 'sound' && (d === 'breathe' || d === 'bubbles')) { const p = g.p, n = d === 'breathe' ? 7 : 26; for (let i = 0; i < n; i++) particles.add(p.x - Math.sin(g.view.yaw) * 1.4 + (Math.random() - 0.5) * 0.7, p.y + 0.75 + Math.random() * 0.2, p.z - Math.cos(g.view.yaw) * 1.4 + (Math.random() - 0.5) * 0.7, (Math.random() - 0.5) * 0.4, 0.9 + Math.random() * 0.8, (Math.random() - 0.5) * 0.4, 0xe6fdff, 0.05 + Math.random() * 0.05, 1.3, -0.4); }
      if (name === 'sound' && (d === 'splash' || d === 'crash')) { const v = g.S.mode === 'plane' ? g.S.plane : g.p; particles.splash(v.x, v === g.p && v.mode === 'afloat' ? v.y + 1 : 0.05, v.z, d === 'crash' || g.S.mode === 'plane' ? 120 : 45, g.S.mode === 'plane' ? 1.8 : 1); }
      if (name === 'sound' && d === 'bump') { const v = g.S[g.S.mode]; if (v?.x && !rooms[cur]?.outdoor) { const [x, z] = at(v, 0, -2); particles.burst(x, v.y + 0.6, z, 14, 1.6, [0xc7b08a], 0.14, 0.7, 3, 0.6); } }
      if (name === 'bounce' && d.space === cur && d.floating) particles.splash(d.x, 0.02, d.z, 5, 0.6);
    },
    update(g, view, dt, time, alpha = 1, opts = {}) {
      const s = g.S, p = g.p; if (snap && (snap.S !== s || snap.space !== s.space || snap.mode !== s.mode)) snap = null; const o = snap, k = o ? alpha : 1;
      const px = o ? mix(o.p[0], p.x, k) : p.x, py = o ? mix(o.p[1], p.y, k) : p.y, pz = o ? mix(o.p[2], p.z, k) : p.z, v = {}; for (const id of ['jeep', 'boat', 'plane', 'bike', 'dinghy', 'dragon', 'wolf']) { const b = id === 'dragon' ? g.flight : id === 'wolf' ? s.wolves?.[s.wolf] : s[id]; if (!b) continue; const a = o?.[id] || b; v[id] = { ...b, x: mix(a.x, b.x, k), y: mix(a.y, b.y, k), z: mix(a.z, b.z, k), yaw: turnTo(a.yaw, b.yaw, k), pitch: mix(a.pitch || 0, b.pitch || 0, k), bank: mix(a.bank || 0, b.bank || 0, k) }; }
      const want = film ? film.space || 'out' : s.mode === 'scope' ? 'out' : s.mode === 'sub' && g.sub ? pose(g.sub).space.replace('below', 'deep') : s.space, crossed = s.mode === 'sub' && !film && want !== cur; if (want !== cur || !scene.children.includes(camera)) { cur = want; scene = cur === 'out' ? out : room(cur).scene; scene.add(camera, particles.points); particles.clear(); slip.set(0, 0, 0); lastMode = ''; }
      stage.scene = scene; let sub = null; if (s.mode === 'sub' && g.sub && !film) { const a = o?.sub || g.sub, b = g.sub; sub = Math.hypot(a.x - b.x, a.z - b.z) > 4 ? { ...b } : { ...b, x: mix(a.x, b.x, k), y: mix(a.y, b.y, k), z: mix(a.z, b.z, k), yaw: turnTo(a.yaw, b.yaw, k) }; }
      for (const id in moored) { // the submarines that nobody is in
        const m = moored[id], v1 = s.subs[id], q = pose(v1), raw = cur === 'deep' && !v1.dry; if (g.sub?.id === id && s.mode === 'sub' || !show(m, raw ? 'deep' : q.space, raw ? v1.x : q.x, 0, raw ? v1.z : q.z)) { m.visible = false; continue; } const rock = v1.dry ? 0 : Math.sin(time * 1.1 + v1.x) * 0.035; m.position.set(raw ? v1.x : q.x, q.y + rock, raw ? v1.z : q.z); m.rotation.set(0, raw ? v1.yaw : q.yaw, rock * 0.4); m.arm.visible = v1.arm; }

      // ---- vehicles ----
      const bob = (x, z, q = 1) => Math.sin(time * 1.1 + x * 0.3) * 0.035 * q - 0.02;
      if (show(jeep, 'out', 0, 0, 0)) { jeep.position.set(v.jeep.x, v.jeep.y, v.jeep.z); jeep.rotation.set(v.jeep.pitch, v.jeep.yaw, v.jeep.bank); }
      if (show(boat, s.boat.space, v.boat.x, 0, v.boat.z)) { const slow = 1 - Math.min(1, Math.abs(s.boat.v) / 6); boat.position.set(v.boat.x, bob(v.boat.x, v.boat.z), v.boat.z); boat.rotation.set(Math.sin(time * 0.9) * 0.012 * slow + Math.min(0.09, Math.abs(s.boat.v) * 0.008), v.boat.yaw, Math.sin(time * 1.25) * 0.02 * slow); }
      drawBike(s, v.bike, dt); drawFar(g, v, time, dt, bob, px, py, pz);
      const f = film?.plane; if (show(plane.group, 'out')) {
        const flying2 = f || s.plane.out; for (const n in plane.parts) plane.parts[n].visible = !!f || s.plane.out || s.fitted.some(id => ITEMS[id].part === n);
        if (f) { plane.group.position.set(f.x, f.y, f.z); plane.group.rotation.set(f.pitch || 0, f.yaw || 0, f.bank || 0); } else if (s.plane.out) { plane.group.position.set(v.plane.x, v.plane.y - 0.35 + (s.plane.air ? 0 : bob(v.plane.x, v.plane.z)), v.plane.z); plane.group.rotation.set(v.plane.pitch, v.plane.yaw, v.plane.bank); } else restPlane(w, plane.group);
        const r = plane.parts.propeller, spin = f ? f.spin ?? 30 : s.mode === 'plane' ? 14 + Math.abs(s.plane.v) * 0.8 : 0; if (flying2 && spin) { r.angle = (r.angle || 0) + spin * dt; r.matrixAutoUpdate = false; r.matrix.makeTranslation(0, 1.9, 0).multiply(M.makeRotationZ(r.angle)).multiply(M.makeTranslation(0, -1.9, 0)); } else if (!r.matrixAutoUpdate) { r.matrixAutoUpdate = true; r.updateMatrix(); }
      }
      { // the Life Raft waits on the beach until it is first used, then is only seen under the player: ashore it is in the backpack
        const here = p.mode === 'afloat' && s.mode === 'foot' && !film; if (here) { const dx = px - raft.position.x, dz = pz - raft.position.z; if (!landed.afloat || landed.space !== s.space) raft.rotation.set(0, view.yaw, 0); else if (Math.hypot(dx, dz) > 0.004) raft.rotation.y = turnTo(raft.rotation.y, Math.atan2(-dx, -dz), Math.min(1, dt * 2.5)); raft.position.set(px, py + 1 + Math.sin(time * 1.4) * 0.03 - (g.rides.rafting ? -0.1 : 0.12), pz); raft.rotation.x += (Math.max(-0.7, Math.min(0.5, (g.rides.rafting ? g.rides.fall : 0) * 0.09)) - raft.rotation.x) * Math.min(1, dt * 5); landed.space = s.space; }
        landed.afloat = here; if (here || !g.S.did.raft) show(raft, landed.space, raft.position.x, 0, raft.position.z); else raft.visible = false; }
      { // the parachute: open overhead, then a heap of cloth where it came down
        const c = !film && g.rides.chute, q = g.landed; canopy.visible = false; if (c && show(canopy, 'out')) { const open = Math.min(1, c.t / 0.7), full = open < 1 ? open * (2.1 - 1.1 * open) : 1, w1 = opts.calm ? 0 : 1; canopy.position.set(px, py + 1.4, pz); canopy.rotation.set(Math.sin(time * 1.3) * 0.03 * w1, c.yaw, -c.bank * 0.5 + Math.sin(time * 0.9) * 0.03 * w1); canopy.scale.set(full * 0.9 + 0.1, 0.4 + open * 0.6, full * 0.9 + 0.1); canopy.lines.visible = true; heap = 0; }
        else if (q && !film && (heap += dt) < 25 && cur === 'out') { show(canopy, 'out'); const d = Math.min(1, heap / 1.4), sink = Math.max(0, heap - (q.wet ? 3 : 20)) * 0.12; canopy.scale.set(1, 1 - d * 0.93, 1); canopy.rotation.set(0, q.yaw, 0); canopy.position.set(q.x - Math.sin(q.yaw) * d * 5, q.y + (1.4 - 1.55 * d) + (q.wet ? 0.95 : 0) - sink, q.z - Math.cos(q.yaw) * d * 5); canopy.lines.visible = d < 0.4; }
      }
      if (show(cart, 'mine')) { const c = trackAt(o ? mix(o.cart, s.cart.s, k) : s.cart.s, s.cart.right); cart.position.set(c.x, 0.12, c.z); cart.rotation.y = c.rot; lamp(cart, c.x, 1, c.z); }
      if (show(mineLever, 'mine', 1.3, 0.6, -23.2)) { mineLever.position.set(1.3, 0, -23.2); mineLever.rotation.z += ((s.cart.right ? -0.5 : 0.5) - mineLever.rotation.z) * Math.min(1, dt * 9); }
      show(boards, 'mine', 4.6, 1, -28.4); boards.visible &&= !s.cart.smashed; if (smash > 0) smash -= dt; flying.forEach((m, i) => { if (show(m, 'mine') && smash > 0) { m.v[1] -= 9 * dt; m.position.x += m.v[0] * dt; m.position.y += m.v[1] * dt; m.position.z += m.v[2] * dt; if (m.position.y < 0.15 + i * 0.03) { m.position.y = 0.15 + i * 0.03; m.v = m.v.map(q => q * 0.6); m.r = m.r.map(q => q * 0.6); } m.rotation.x += m.r[0] * dt; m.rotation.y += m.r[1] * dt; m.rotation.z += m.r[2] * dt; lamp(m, m.position.x, 1, m.position.z); } else m.visible = false; });
      if (cur === 'mine') { const t = s.secret ? 1 - (g.door || 0) / HIDDEN.seconds : 0; inside.mine.hidden(t, time); if (t > 0.12 && t < 1 && dt) for (let i = 0; i < 3; i++) particles.add(HIDDEN.x - Math.random() * 0.7, Math.random() < 0.7 ? 0.1 : 3.2, HIDDEN.z0 + Math.random() * (HIDDEN.z1 - HIDDEN.z0), -0.6 * Math.random(), 0.3, Math.random() - 0.5, 0xb09878, 0.2, 1.2, 0.6); }
      if (show(hatch, 'out')) { hatch.visible = !!s.shelf; }
      if (cur === 'out') panel.update(g, dt);
      if (show(wallLever, 'out')) { const pull = (g.pulled || 0) > 0 ? 1 : 0; lever += (pull - lever) * Math.min(1, dt * (pull ? 12 : 0.8)); wallLever.rotation.z = 0.5 + lever * 1.9; }
      flash -= dt; gunKick *= Math.exp(-dt * 18); guns.forEach((m, i) => { if (!show(m, 'out')) return; if (!film && s.gunfree === i && s.items.mgun.at !== 'none') return void (m.visible = false); const q = w.spots.guns[i], used = s.mode === 'gun' && g.gun === i && !film; m.position.set(q.x, q.y, q.z); m.rotation.set(used ? view.pitch : -0.06, used ? view.yaw : Math.PI / 2 + (i ? 0.12 : -0.15), 0); if (used) m.position.addScaledVector(V3.set(Math.sin(view.yaw), 0, Math.cos(view.yaw)), gunKick * 0.05); m.flash.visible = used && flash > 0; m.flash.rotation.z = time * 60; });
      { const up = g.mounted() && !film; post.visible = up; if (show(roofGun, 'out') && up) { const used = s.mode === 'jeep'; jeep.updateMatrixWorld(); roofGun.position.set(0, TURRET, 0.55).applyMatrix4(jeep.matrixWorld); roofGun.rotation.set(used ? view.pitch : -0.1, used ? view.yaw : jeep.rotation.y, 0); if (used) roofGun.position.addScaledVector(V3.set(Math.sin(view.yaw), 0, Math.cos(view.yaw)), gunKick * 0.05); roofGun.flash.visible = used && flash > 0; roofGun.flash.rotation.z = time * 60; } else roofGun.visible = false; }
      for (const t of tracers) { if (t.life > 0) { t.life -= dt; t.position.x += t.v[0] * 260 * dt; t.position.y += t.v[1] * 260 * dt; t.position.z += t.v[2] * 260 * dt; show(t, 'out'); } else t.visible = false; } for (let i = splashes.length - 1; i >= 0; i--) if ((splashes[i][0] -= dt) < 0) { if (cur === 'out') particles.splash(splashes[i][1], 0.05, splashes[i][2], 12, 1.3); splashes.splice(i, 1); }

      // ---- the view ----
      const mode = film ? 'film' : s.mode; let fov = 70, roll = 0;
      if (inside.deep) inside.deep.nose.visible = !!sub; if (film) { film.camera(camera); }
      else if (sub) { const d = room('deep'), n = d.nose, e = camera.position.copy(d.place(sub, time, opts.calm)); if (cur === 'out') { const q = toWorld(e.x, e.z, n.rotation.y); e.set(q.x, e.y, q.z); n.rotation.y = q.yaw; } else if (cur === 'sea') e.x -= NORTH; n.position.copy(e); if (n.parent !== scene) scene.add(n); if (cur !== 'deep') n.grip(0); n.claw.visible = s.subs[sub.id].arm; if (crossed) foam(e.x, e.z, 30, 3); eye = 0; fov = 74; }
      else if (SEAT[mode]) {
        const m = mode === 'wolf' ? wolves[s.wolf] : { jeep, boat, bike, dinghy, dragon: flyer }[mode] || plane.group; m.updateMatrixWorld(); camera.position.set(...SEAT[mode]).applyMatrix4(m.matrixWorld); if (mode === 'plane') roll = v.plane.bank * 0.6; if (mode !== 'plane') roll = m.rotation.z * (opts.calm ? 0 : mode === 'dragon' ? 0.6 : 0.35); if (mode === 'dragon') fov = 76; if (mode === 'jeep' && g.mounted()) { const c = Math.cos(view.pitch); camera.position.copy(roofGun.position).add(V3.set(Math.sin(view.yaw) * c * 0.95, 0.2 - Math.sin(view.pitch) * 0.95, Math.cos(view.yaw) * c * 0.95)); fov = 58; } if (mode === 'plane' && s.plane.air) fov = 74;
      } else {
        if (p.mode === 'foot' && p.on) stride += Math.min(p.speed || 0, 8) * dt; const sway = opts.calm ? 0 : Math.sin(stride * 4.2) * Math.min(0.03, (p.speed || 0) * 0.007), high = mode === 'lounger' ? 0.6 : mode === 'trolley' ? 0.95 : p.mode === 'swim' || p.mode === 'dive' || p.mode === 'jet' ? 1.25 : p.mode === 'afloat' ? (g.rides.rafting ? 2.25 : 2.05) : p.mode === 'chute' ? 1.5 : p.duck ? 0.95 : 1.65, target = py + high; if (!eye || p.mode === 'fly' || p.mode === 'dive' || p.mode === 'jet' || Math.abs(target - eye) > 3) eye = target; eye += (target - eye) * Math.min(1, dt * 14);
        if (mode === 'gun') { const q = w.spots.guns[g.gun], c = Math.cos(view.pitch); camera.position.set(q.x + Math.sin(view.yaw) * c * 0.95, q.y + 0.2 - Math.sin(view.pitch) * 0.95, q.z + Math.cos(view.yaw) * c * 0.95); fov = 46; }
        else if (mode === 'scope') { camera.position.set(X(239), 15.2, Z(870)); fov = 32; }
        else camera.position.set(mode === 'trolley' ? (o ? mix(o.trolley, s.trolley, k) : s.trolley) : px, eye + (p.mode === 'foot' ? sway : 0), pz); if (mode === 'gun' || mode === 'scope') eye = 0; if (p.mode === 'chute' && g.rides.chute && !opts.calm) roll = -g.rides.chute.bank * 0.35 + Math.sin(time * 0.9) * 0.015; if (g.rides.rafting && !opts.calm) roll = Math.sin(time * 2.1) * 0.02; if (teaDoes(g) === 'poison' && !opts.calm) roll = Math.sin(time * 1.5) * 0.07;
      }
      if (!film) { // ease from one position to the next when getting in or out of something
        if (g.soft) { g.soft = 0; slip.copy(last).sub(camera.position); if (slip.length() > 7 || !lastMode) slip.set(0, 0, 0); } const drive1 = mode === 'dragon' ? g.flight : s[mode], yawLag = o && drive1?.yaw !== undefined && v[mode] ? turnTo(0, drive1.yaw - v[mode].yaw, 1) : sub && cur === 'out' ? Math.PI / 2 : 0; slip.multiplyScalar(Math.exp(-dt * 7)); camera.position.add(slip); last.copy(camera.position); lastMode = mode; camera.rotation.set(view.pitch, view.yaw - yawLag, roll); const now = camera.fov + (fov - camera.fov) * Math.min(1, dt * 8); if (Math.abs(now - camera.fov) > 0.01) camera.fov = now; }
      const close = open() && mode !== 'gun' && mode !== 'plane' && mode !== 'film' && mode !== 'dragon' ? 0.2 : cur === 'orbit' ? 0.3 : 0.08, tall = camera.aspect < 1 ? 1.12 : 1; if (camera.near !== close || camera.shown !== camera.fov * tall) { camera.near = close; const keep = camera.fov; camera.shown = keep * tall; camera.fov = keep * tall; camera.updateProjectionMatrix(); camera.fov = keep; }

      { // the whales and dolphins make room for whoever is on the water
        const on = []; if (!film) { if (s.space === 'out' && p.y < 12) on.push({ x: px, z: pz, speed: s[mode]?.v ?? p.speed ?? 0 }); if (s.boat.space === 'out' || s.mode === 'sub' && cur === 'out') on.push(s.mode === 'sub' && cur === 'out' ? { x: px, z: pz, speed: g.sub.v } : s.boat); if (s.plane.out && s.plane.y < 12) on.push(s.plane); if (landed.space === 'out') on.push({ x: raft.position.x, z: raft.position.z, speed: 0 }); }
        sealife.update(dt, on.map(q => ({ x: q.x, z: q.z, speed: q.speed ?? q.v })), camera, cur === 'out'); }

      // ---- spray, dust and smoke ----
      if ((dust -= dt) < 0) {
        dust = 0.045; if (mode === 'boat' && Math.abs(s.boat.v) > 1.5) { const [a, b] = at(s.boat, 0, 2.7); foam(a, b, 1 + Math.floor(Math.abs(s.boat.v) / 5), 1); for (const e of [-1, 1]) { const [c, d] = at(s.boat, e * 0.7, -2.2); foam(c, d, 1, 0.6); } } if (mode === 'dinghy' && Math.abs(s.dinghy.v) > 1) { const [a, b] = at(s.dinghy, 0, 1.6); foam(a, b, 1 + Math.floor(Math.abs(s.dinghy.v) / 4), 0.6); } if (mode === 'wolf' && p.speed > 2) { if (p.mode === 'afloat') foam(px, pz, 1, 0.7, waterAt(px, pz)); else if (p.speed > 5) particles.add(px + (Math.random() - 0.5) * 0.6, py + 0.15, pz + (Math.random() - 0.5) * 0.6, Math.random() - 0.5, 0.5, Math.random() - 0.5, 0xb8ab84, 0.24, 0.8, -0.2); }
        if (mode === 'plane' && !s.plane.air && s.plane.v > 3) for (const e of [-1.35, 1.35]) { const [a, b] = at(s.plane, e, 0.5); foam(a, b, 1 + Math.floor(s.plane.v / 9), 0.9 + s.plane.v / 24); }
        if (mode === 'jeep' && Math.abs(s.jeep.v) > 4) { const [a, b] = at(s.jeep, Math.random() < 0.5 ? -0.8 : 0.8, 1.5); particles.add(a, s.jeep.y + 0.2, b, (Math.random() - 0.5), 0.5, (Math.random() - 0.5), 0xd9c39a, 0.35, 0.9, -0.2); } if (mode === 'bike' && !s.bike.fly && Math.abs(s.bike.v) > 5) { const [a, b] = at(s.bike, 0, 0.9); particles.add(a, s.bike.y + 0.12, b, (Math.random() - 0.5), 0.6, (Math.random() - 0.5), 0xd9c39a, 0.26, 0.8, -0.2); } if (p.mode === 'afloat' && s.mode === 'foot' && p.speed > 1) { const n = g.rides.rafting ? 2 + Math.round(Math.min(6, Math.abs(g.rides.fall))) : 1; foam(px + (Math.random() - 0.5) * (n > 1 ? 2.4 : 1), pz + (Math.random() - 0.5) * (n > 1 ? 2.4 : 1), n, n > 1 ? 1 : 0.5, py + 1.05); }
        if (cur === 'out' && g.show > 0 && Math.random() < 0.11) { const x = X(60 + Math.random() * 130), z = Z(800 + Math.random() * 150), y = 38 + Math.random() * 40, c = [[0xffd36a, 0xffffff], [0xff6f8a, 0xffd0dc], [0x7fe3ff, 0xffffff], [0x9dff8a, 0xfff3a0], [0xffa14a, 0xff5a3a]][Math.floor(Math.random() * 5)]; particles.burst(x, y, z, 110, 17, c, 0.9, 2.1, 5, 2); stage.onBang?.(Math.hypot(x - camera.position.x, z - camera.position.z)); }
        if (cur === 'out' && s.toot > 0) dust = 0.045;
      }

      drawItems(g, time, alpha); drawBalls(g); particles.update(dt);
      if (cur === 'out') { for (const m of [sky, sea, falls]) m.material.uniforms.t.value = time % 3600; sky.position.copy(camera.position); sea.position.set(camera.position.x, 0, camera.position.z); lights(camera.position); horizon.update(camera.position, !film); scenery.update(camera, time % 3600); dressing.update(time, s.music); (diver ||= addDiving(out, w, [sky, sea, falls])).update(camera, time % 3600); }
      else if (open()) { sway.value = time % 3600; inside[cur].update(camera, time % 3600, dt, g); }
      else if (cur === 'deep') { if (sub) inside.deep.update(camera, time % 3600, g, sub, dt); }
      else { sway.value = time % 3600; if (cur === 'tube') tubeSea.update(g, camera, dt); inside[cur].update(camera, time % 3600, s.items.lantern.at === 'pack', dt, g); if (cur === 'sea') { base.update(g, time, dt, particles); slab.update(s.ruby ? 1 - (g.slab || 0) / SLAB.seconds : 0, !!s.ruby, time); } if (cur === 'vault') { gate.update(time, 'home', s.portal || 'home', wearing(g, 'bracelet')); const n = warm++; if (n === 4) stage.prepare('west'); else if (n === 24) stage.prepare('north'); else if (n === 44) stage.prepare('glass'); } if (cur === 'below') { secret.update(g, time, dt); const n = readied++; if (n === 3) stage.prepare('deep'); else if (n === 45) stage.prepare('tube'); } } // made ready early, so that nothing sticks on the way in
    },
    picture(g, m, c) { // a small view of a place, drawn in a corner of the canvas and copied out. The next frame covers it
      const cam = new THREE.PerspectiveCamera(66, c.width / c.height, 0.2, 3600), V = renderer.getViewport(new THREE.Vector4()), k = renderer.getPixelRatio(), W = c.width / k, H = c.height / k; cam.rotation.order = 'YXZ'; cam.position.set(m.x, (m.space === 'out' ? w : rooms[m.space]).surface(m.x, m.z, 400).h + 1.9, m.z); cam.rotation.set(m.pitch, m.yaw, 0); cam.updateMatrixWorld();
      const place = m.space === 'out' ? out : room(m.space).scene; if (place === out) { sky.position.copy(cam.position); sea.position.set(m.x, 0, m.z); lights(cam.position); horizon.update(cam.position, true); scenery.update(cam, 0); } else if (rooms[m.space].outdoor) inside[m.space].still(cam, g); else { inside[m.space].update(cam, 0, false); if (m.space === 'sea') { base.update(g, 0, 0, null); slab.update(g.S.ruby ? 1 : 0, !!g.S.ruby, 0); } if (m.space === 'vault') gate.update(0, 'home', g.S.portal || 'home'); }
      const p = particles.points.visible; particles.points.visible = false; renderer.setViewport(0, 0, W, H); renderer.render(place, cam); renderer.setViewport(V); particles.points.visible = p; c.getContext('2d').drawImage(canvas, 0, canvas.height - c.height, c.width, c.height, 0, 0, c.width, c.height);
    },
    render() { renderer.info.reset(); if (stage.tableau) renderer.render(stage.tableau.scene, stage.tableau.camera); else renderer.render(scene, camera); return renderer.info.render; },
  };
  return stage;
}
