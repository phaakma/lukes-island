// PROTOTYPE - throwaway greybox for ticket 03. Controls here are minimal; ticket 04 owns them.
import * as THREE from 'three';
import { buildWorld, newPlayer, step, drop, travel, SPEED, T, TRAIL, JEEPTRACK, RUNWAY, R } from './world.js';

const $ = id => document.getElementById(id);
const touch = matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints > 1;
const SIZES = { small: 1, medium: 1.5, large: 2 }, LOADS = { bare: [0, 0], game: [2300, 700], heavy: [6500, 1600] };
const opt = { size: 'medium', gap: 'near', crossing: 'raft', load: 'game' };
const SKY = 0xbfd6de;

const renderer = new THREE.WebGLRenderer({ canvas: $('view'), antialias: !touch, powerPreference: 'high-performance' });
const ratio = Math.min(devicePixelRatio, touch ? 1.5 : 2); renderer.setPixelRatio(ratio);
renderer.shadowMap.enabled = true; renderer.info.autoReset = false; /* count the shadow pass too */ renderer.shadowMap.type = THREE.PCFShadowMap;
const scene = new THREE.Scene(); scene.background = new THREE.Color(SKY); scene.fog = new THREE.Fog(SKY, 400, 3200);
const cam = new THREE.PerspectiveCamera(70, 1, 0.25, 3600); cam.rotation.order = 'YXZ'; scene.add(cam);
scene.add(new THREE.HemisphereLight(0xeaf4ff, 0x8a8468, 1.7));
const sun = new THREE.DirectionalLight(0xfff0d8, 2.2); sun.shadow.mapSize.set(1024, 1024);
Object.assign(sun.shadow.camera, { left: -45, right: 45, top: 45, bottom: -45, near: 1, far: 220 }); sun.shadow.normalBias = 0.5; scene.add(sun, sun.target);

const water = new THREE.Mesh(new THREE.PlaneGeometry(9000, 9000).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
  transparent: true, uniforms: { t: { value: 0 }, sky: { value: new THREE.Color(SKY) }, far: { value: 3200 } },
  vertexShader: 'varying vec3 w;void main(){w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}',
  fragmentShader: `uniform float t,far;uniform vec3 sky;varying vec3 w;
  float n(vec2 p){return sin(p.x+t)*sin(p.y*1.3-t*.7)+.5*sin(p.x*2.1-p.y*1.7+t*1.3)+.25*sin(p.x*4.3+p.y*3.9-t*2.);}
  void main(){vec3 v=cameraPosition-w;float d=length(v);v/=d;float k=1./(1.+d*.012);vec2 p=w.xz*.35;
  vec3 N=normalize(vec3((n(p+vec2(.1,0.))-n(p))*k*1.4,1.,(n(p+vec2(0.,.1))-n(p))*k*1.4));
  float f=pow(1.-max(dot(N,v),0.),4.);vec3 c=mix(vec3(.13,.40,.46),sky,clamp(f,0.,.85));
  c+=pow(max(dot(reflect(-v,N),normalize(vec3(-.5,.75,.35))),0.),90.)*.6;
  gl_FragColor=vec4(mix(c,sky,smoothstep(400.,far,d)),mix(.8,1.,f));
  #include <colorspace_fragment>
  }` }));
water.renderOrder = 1; scene.add(water);

const lam = o => new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, ...o });
const landMat = lam(), boxMat = lam(), treeMat = lam(), rockMat = lam();
let W, root, P = null, yaw = 0, pitch = 0, trip, lastPlace;

function paint(g, hex) { const c = new THREE.Color(hex), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) c.toArray(a, i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; }
function merge(list) { // non-indexed position + colour + normal
  const gs = list.map(g => g.index ? g.toNonIndexed() : g), out = new THREE.BufferGeometry();
  for (const k of ['position', 'normal', 'color']) { const n = gs.reduce((s, g) => s + g.attributes[k].array.length, 0), a = new Float32Array(n); let o = 0; for (const g of gs) { a.set(g.attributes[k].array, o); o += g.attributes[k].array.length; } out.setAttribute(k, new THREE.BufferAttribute(a, 3)); }
  return out;
}
const segD = (x, y, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy))); return Math.hypot(x - a[0] - dx * t, y - a[1] - dy * t); };
const onPath = (x, y, p, w) => p.some((q, i) => i && segD(x, y, p[i - 1], q) < w);
const COL = Object.fromEntries(Object.entries({ sand: 0xd8c897, grass: 0x8f9f68, high: 0x7d8a60, rock: 0x918b80, peak: 0xb9b6ae, bed: 0x8a8a6c, track: 0xb29a70, tar: 0x77766f }).map(([k, v]) => [k, new THREE.Color(v)]));
const tracks = [TRAIL, JEEPTRACK, R.bayBridge, R.bridgeOutpost, R.bayHangars, R.hangarsBridge, R.bayWreck, [[350, 872], [360, 915], [375, 930]]];

function terrain(g, isHome) {
  const N = 28, { S } = W;
  for (let cj = 0; cj < g.ny; cj += N) for (let ci = 0; ci < g.nx; ci += N) {
    const w = Math.min(N, g.nx - ci), h = Math.min(N, g.ny - cj), pos = [], col = [], idx = [];
    for (let j = 0; j <= h; j++) for (let i = 0; i <= w; i++) {
      const k = (cj + j) * (g.nx + 1) + ci + i, x = g.x0 + (ci + i) * g.cell, y = g.y0 + (cj + j) * g.cell, H = g.h[k], u = H / S;
      const r = g.h[k + 1] ?? H, d = g.h[k + g.nx + 1] ?? H, slope = Math.hypot(r - H, d - H) / (g.cell * S);
      pos.push(W.X(x), H, W.Z(y));
      let c = u < 0 ? COL.bed : u < 1.5 ? COL.sand : u > 78 ? COL.peak : slope > 0.62 ? COL.rock : u > 14 ? COL.high : COL.grass;
      if (!isHome && u > 0) { if (segD(x, y, ...RUNWAY) < 11) c = COL.tar; else if (x > 640 && x < 740 && y > 715 && y < 790) c = COL.tar; else if (tracks.some(p => onPath(x, y, p, 3.2))) c = COL.track; }
      const v = 0.95 + 0.1 * Math.abs(Math.sin(k * 12.9)); col.push(c.r * v, c.g * v, c.b * v);
    }
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const a = j * (w + 1) + i, b = a + 1, c = a + w + 1, d = c + 1;
      if (Math.max(pos[a * 3 + 1], pos[b * 3 + 1], pos[c * 3 + 1], pos[d * 3 + 1]) < -5 * S) continue; idx.push(a, c, b, b, c, d); }
    if (!idx.length) continue;
    const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); q.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); q.setIndex(idx); q.computeVertexNormals();
    const m = new THREE.Mesh(q, landMat); m.receiveShadow = true; root.add(m);
  }
}
const cone = (r, h, y, c) => paint(new THREE.ConeGeometry(r, h, 8, 1, true).translate(0, y, 0), c);
const treeGeo = merge([paint(new THREE.CylinderGeometry(0.2, 0.32, 2, 5, 1, true).translate(0, 1, 0), 0x6f5a45), cone(2.3, 3.2, 3.2, 0x5f7a52), cone(1.8, 2.8, 4.9, 0x688559), cone(1.2, 2.4, 6.5, 0x739062)]);
const rockGeo = paint(new THREE.IcosahedronGeometry(1, 0), 0x8d877c);
function scenery([trees, rocks]) {
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), C = 170 * W.S;
  const put = (list, geo, mat, sc) => { const cells = {}; for (const t of list) (cells[Math.floor(t[0] / C) + ',' + Math.floor(t[2] / C)] ||= []).push(t);
    for (const l of Object.values(cells)) { const m = new THREE.InstancedMesh(geo, mat, l.length); l.forEach((t, i) => m.setMatrixAt(i, M.compose(new THREE.Vector3(t[0], t[1] - 0.15, t[2]), Q.setFromAxisAngle(up, t[4]), new THREE.Vector3(t[3], t[3] * sc, t[3])))); m.castShadow = m.receiveShadow = true; m.computeBoundingSphere(); root.add(m); } };
  put(W.scatter(trees, 7, 10), treeGeo, treeMat, 1.05); put(W.scatter(rocks, 99, 3), rockGeo, rockMat, 0.7);
}
function build(keep) {
  const at = P && keep ? [W.U(P.x), W.V(P.z), W.sample(P.x, P.z).home, W.off] : null;
  if (root) { scene.remove(root); root.traverse(o => { if (o.isInstancedMesh) o.dispose(); else if (o.geometry && o.geometry !== treeGeo && o.geometry !== rockGeo) o.geometry.dispose(); }); }
  W = buildWorld(SIZES[opt.size], opt.gap); root = new THREE.Group(); scene.add(root);
  terrain(W.main); terrain(W.home, true);
  const m = new THREE.Mesh(merge(W.boxes.map(b => paint(new THREE.BoxGeometry(b.w, b.h, b.d).rotateY(b.rot).translate(b.cx, b.cy, b.cz), b.col))), boxMat); m.castShadow = m.receiveShadow = true; root.add(m);
  { const pos = [], idx = []; W.stream.forEach(([x, y, z, w], i) => { pos.push(x - w, y, z, x + w, y, z); if (i) { const a = i * 2; idx.push(a - 2, a, a - 1, a - 1, a, a + 1); } });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); root.add(new THREE.Mesh(g, new THREE.MeshLambertMaterial({ color: 0x8fc3cc, side: THREE.DoubleSide }))); }
  scenery(LOADS[opt.load]);
  if (at) { const o = at[2] ? [W.off[0] - at[3][0], W.off[1] - at[3][1]] : [0, 0]; P = newPlayer(W.X(at[0] + o[0]), W.Z(at[1] + o[1])); drop(W, P); } else goTo('Plane');
  resetTrip(); table(); mapBase = null;
}
const LOOK = { Plane: 'Mountain', Crate: 'Plane', Bay: 'Jetties', Jetties: 'Plane', Runway: 'Hangars', Hangars: 'Runway', Bridge: 'Hangars', Outpost: 'Bridge', Hill: 'Mountain', 'Mountain Wreck': 'Bay', Mountain: 'Plane' };
function goTo(name) {
  const p = W.places[name], q = W.places[LOOK[name]]; P = newPlayer(W.X(p[0]), W.Z(p[1])); drop(W, P);
  yaw = Math.atan2(-(q[0] - p[0]), -(q[1] - p[1])); pitch = name === 'Mountain' || name === 'Hill' ? -0.12 : 0; resetTrip();
}

// ---- trips ----
const trips = [];
function resetTrip() { lastPlace = P ? W.placeAt(P.x, P.z) : null; trip = { t: 0, d0: P?.dist || 0, modes: {} }; }
const mmss = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
function trackTrip(dt) {
  const here = W.placeAt(P.x, P.z);
  if (here && here !== lastPlace) { if (lastPlace && trip.t > 3) { trips.unshift(`${lastPlace} to ${here}: ${mmss(trip.t)}, ${Math.round(P.dist - trip.d0)} m`); trips.length = Math.min(trips.length, 8); $('trips').textContent = trips.join('\n'); $('last').textContent = trips[0]; } resetTrip(); lastPlace = here; }
  else if (here) resetTrip(); else trip.t += dt;
  return here;
}
function table() {
  const t = travel(W), m = s => mmss(s), f = t.single;
  $('table').innerHTML = Object.entries(f).map(([k, d]) => `<tr><th>${k}<td>${Math.round(d / 10) * 10} m<td>${m(d / SPEED.walk)}<td>${m(d / SPEED.run)}`).join('');
  $('sea').textContent = `Home Island crossing: about ${Math.round(t.sea / 10) * 10} m. Life Raft ${m(t.sea / SPEED.raft)}, Boat ${m(t.sea / SPEED.boat)}.`;
  $('est').textContent = `Estimated travel in a whole game: ${Math.round(t.direct)} minutes if you know the way, about ${Math.round(t.explored)} while exploring.`;
}

// ---- input ----
const keys = {}, stick = { id: null, x: 0, y: 0 }, look = { id: null }; let playing = false, runBtn = false, jumpNow = false;
const canvas = $('view');
addEventListener('keydown', e => { if (e.target.tagName === 'INPUT') return; keys[e.code] = true; if (!playing) return; if (e.code === 'Space') { jumpNow = true; e.preventDefault(); } if (e.code === 'KeyM') toggleMap(); if (e.code.startsWith('Arrow')) e.preventDefault(); });
addEventListener('keyup', e => keys[e.code] = false);
const clear = () => { for (const k in keys) keys[k] = false; stick.id = look.id = null; stick.x = stick.y = 0; knob(); };
addEventListener('blur', clear); document.addEventListener('visibilitychange', () => { if (document.hidden) clear(); });
const turn = (dx, dy, k) => { yaw -= dx * k; pitch = Math.max(-1.45, Math.min(1.45, pitch - dy * k)); };
function knob(sx, sy) { const s = $('stick'); s.hidden = stick.id === null; if (sx !== undefined) { s.style.left = sx + 'px'; s.style.top = sy + 'px'; } s.firstElementChild.style.transform = `translate(${stick.x * 44}px,${stick.y * 44}px)`; }
canvas.addEventListener('pointerdown', e => {
  if (!playing) return; try { canvas.setPointerCapture(e.pointerId); } catch {}
  if (e.pointerType === 'mouse') { look.id = e.pointerId; look.x = e.clientX; look.y = e.clientY; lock(); return; }
  if (e.clientX < innerWidth * 0.45 && stick.id === null) { stick.id = e.pointerId; stick.sx = e.clientX; stick.sy = e.clientY; stick.x = stick.y = 0; knob(e.clientX, e.clientY); }
  else if (look.id === null) { look.id = e.pointerId; look.x = e.clientX; look.y = e.clientY; }
});
canvas.addEventListener('pointermove', e => {
  if (document.pointerLockElement === canvas) return turn(e.movementX, e.movementY, 0.0022);
  if (e.pointerId === stick.id) { let x = (e.clientX - stick.sx) / 55, y = (e.clientY - stick.sy) / 55; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } stick.x = x; stick.y = y; knob(); }
  else if (e.pointerId === look.id) { turn(e.clientX - look.x, e.clientY - look.y, 0.005); look.x = e.clientX; look.y = e.clientY; }
});
const up = e => { if (e.pointerId === stick.id) { stick.id = null; stick.x = stick.y = 0; knob(); } if (e.pointerId === look.id) look.id = null; };
canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up); canvas.addEventListener('contextmenu', e => e.preventDefault());
function lock() { if (document.pointerLockElement) return; try { canvas.requestPointerLock()?.catch?.(() => {}); } catch {} }
$('run').addEventListener('pointerdown', e => { e.preventDefault(); runBtn = !runBtn; $('run').setAttribute('aria-pressed', runBtn); });
$('jump').addEventListener('pointerdown', e => { e.preventDefault(); jumpNow = true; });

// ---- menu ----
function menu(open) { playing = !open; $('menu').hidden = !open; $('hud').hidden = open; clear(); if (open) document.exitPointerLock?.(); }
$('play').onclick = e => { menu(false); if (!touch || e.pointerType === 'mouse') lock(); }; $('open').onclick = () => menu(true); $('mapbtn').onclick = () => toggleMap();
document.querySelectorAll('[data-opt]').forEach(f => f.addEventListener('change', e => { const k = f.dataset.opt; opt[k] = e.target.value; if (k !== 'crossing') build(true); }));
$('go').innerHTML = Object.keys(LOOK).map(k => `<button type="button">${k}</button>`).join(''); $('go').onclick = e => { if (e.target.tagName === 'BUTTON') { goTo(e.target.textContent); menu(false); } };
$('copy').onclick = () => navigator.clipboard.writeText($('result').textContent).then(() => $('copy').textContent = 'Copied', () => $('copy').textContent = 'Select the text to copy it');

// ---- Mountain test: one slow turn at the summit ----
let test = null; const born = performance.now();
$('test').onclick = () => { goTo('Mountain'); pitch = -0.2; menu(false); test = { t: -2, f: [], calls: 0, tris: 0, y0: yaw }; };
function endTest() {
  const f = test.f.sort((a, b) => a - b), avg = f.reduce((a, b) => a + b, 0) / f.length, slow = f[Math.floor(f.length * 0.95)];
  const gl = renderer.getContext(), ext = gl.getExtension('WEBGL_debug_renderer_info');
  $('result').textContent = `Mountain view, ${opt.load} scenery, ${opt.size} island\nAverage ${(1000 / avg).toFixed(0)} fps, slowest 5% ${(1000 / slow).toFixed(0)} fps, worst frame ${f.at(-1).toFixed(0)} ms\nUp to ${test.calls} draw calls, ${Math.round(test.tris / 1000)}k triangles\nScreen ${innerWidth} x ${innerHeight}, pixel ratio ${ratio} of ${devicePixelRatio}\nGraphics: ${ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : 'hidden'}\nMinutes since opening: ${((performance.now() - born) / 60000).toFixed(0)}`;
  $('resultbox').hidden = false; test = null; menu(true); $('resultbox').scrollIntoView();
}

// ---- map ----
let mapBase = null, mapOn = false; const mc = $('map'), mx = mc.getContext('2d');
function toggleMap() { mapOn = mc.hidden = mapOn; mapOn = !mapOn; mc.hidden = !mapOn; }
function drawMap() {
  const vx = 160, vy = 50 + Math.min(0, W.off[1]), vw = 730 + W.off[0], vh = 1180 - vy, w = 300, k = w / vw, q = 2;
  if (!mapBase) { mapBase = document.createElement('canvas'); mapBase.width = w * q; mapBase.height = vh * k * q; const c = mapBase.getContext('2d'); c.scale(k * q, k * q); c.translate(-vx, -vy); c.fillStyle = '#eadbb5'; c.fillRect(vx, vy, vw, vh); c.lineWidth = 4; c.strokeStyle = '#2b2723';
    const poly = (p, f, o = [0, 0]) => { c.beginPath(); p.forEach(a => c.lineTo(a[0] + o[0], a[1] + o[1])); c.closePath(); c.fillStyle = f; c.fill(); c.stroke(); };
    poly(T.mainland, '#b9bf7c'); poly(T.home, '#b9bf7c', W.off); poly(T.river, '#7fb0bd'); poly(T.hill, '#8f9a55');
    c.fillStyle = '#2b2723'; c.font = `${11 / k}px system-ui`; for (const n in W.places) { const p = W.places[n]; c.fillRect(p[0] - 5, p[1] - 5, 10, 10); if (n !== 'Crate' && n !== 'Jetties' && n !== 'Runway') c.fillText(n, p[0] + 12, p[1] + 8); }
    mc.width = mapBase.width; mc.height = mapBase.height; mc.style.width = w + 'px'; }
  mx.setTransform(1, 0, 0, 1, 0, 0); mx.drawImage(mapBase, 0, 0); mx.translate((W.U(P.x) - vx) * k * q, (W.V(P.z) - vy) * k * q); mx.rotate(-yaw); mx.fillStyle = '#b3261e'; mx.beginPath(); mx.moveTo(0, -16); mx.lineTo(10, 11); mx.lineTo(-10, 11); mx.fill();
}

// ---- loop ----
function size() { renderer.setSize(innerWidth, innerHeight, false); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); }
addEventListener('resize', size); size();
let last = performance.now(), acc = 0, frames = 0, since = last, worst = 0, eye = 0;
function frame(now) {
  requestAnimationFrame(frame); const ms = now - last; last = now; const dt = Math.min(ms / 1000, 0.1);
  if (playing && !test) {
    const f = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0) - stick.y, s = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0) + stick.x;
    const run = keys.ShiftLeft || keys.ShiftRight || runBtn, c = Math.cos(yaw), n = Math.sin(yaw);
    acc += dt; while (acc > 1 / 60) { step(W, P, s * c - f * n, -s * n - f * c, run, jumpNow, opt.crossing, 1 / 60); jumpNow = false; acc -= 1 / 60; }
    const here = trackTrip(dt);
    $('place').textContent = here || (P.mode === 'afloat' ? (opt.crossing === 'raft' ? 'On the Life Raft' : 'In the Boat') : P.mode === 'swim' ? 'Swimming the river' : 'Between places'); $('timer').textContent = here ? '' : mmss(trip.t);
  }
  if (test) { test.t += ms / 1000; yaw = test.y0 + Math.max(0, test.t) / 24 * Math.PI * 2; if (test.t > 0) test.f.push(ms); $('place').textContent = 'Testing the Mountain view'; $('timer').textContent = mmss(Math.max(0, 24 - test.t)); }
  const tall = P.mode === 'foot' ? 1.65 : P.mode === 'swim' ? 1.25 : 2.1; eye += (P.y + tall - eye) * Math.min(1, dt * 14); if (Math.abs(P.y + tall - eye) > 4) eye = P.y + tall;
  cam.position.set(P.x, eye, P.z); cam.rotation.set(pitch, yaw, 0); water.material.uniforms.t.value = now / 1000; water.position.set(P.x, 0, P.z);
  sun.castShadow = opt.load !== 'bare'; sun.target.position.set(P.x, P.y, P.z); sun.position.set(P.x - 50, P.y + 80, P.z + 35);
  renderer.info.reset(); renderer.render(scene, cam); const i = renderer.info.render;
  if (test) { test.calls = Math.max(test.calls, i.calls); test.tris = Math.max(test.tris, i.triangles); if (test.t > 24) endTest(); }
  frames++; worst = Math.max(worst, ms); if (now - since > 500) { $('fps').textContent = `${Math.round(frames * 1000 / (now - since))} fps, worst ${Math.round(worst)} ms, ${i.calls} calls, ${Math.round(i.triangles / 1000)}k triangles`; frames = 0; worst = 0; since = now; }
  if (mapOn && playing) drawMap();
}
document.body.classList.toggle('touch', touch);
build(false); requestAnimationFrame(frame);
window.greybox = { THREE, scene, cam, renderer, goTo, menu, opt, build, get W() { return W; }, get P() { return P; }, get yaw() { return yaw; } };
