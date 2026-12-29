import * as THREE from 'three';
import { buildWorld, X, Z } from './world/world.js';
import { PLACES, HOME_OFFSET } from './world/layout.js';
import { newPlayer, place, rescue, step } from './player.js';
import { addLand } from './render/land.js';
import { addScenery } from './render/scenery.js';
import { makeFalls, makeSea } from './render/water.js';
import { makeInput, touch } from './input.js';
import { makeReview } from './review.js';

const $ = id => document.getElementById(id);
const SKY = 0xc9dfe6;
const options = { heavy: new URLSearchParams(location.search).has('heavy') };

const renderer = new THREE.WebGLRenderer({ canvas: $('view'), antialias: !touch, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, touch ? 1.5 : 2));
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.info.autoReset = false; // so the shadow pass is counted too
const scene = new THREE.Scene(); scene.background = new THREE.Color(SKY); scene.fog = new THREE.Fog(SKY, 400, 3200);
const camera = new THREE.PerspectiveCamera(70, 1, 0.2, 3600); camera.rotation.order = 'YXZ';
scene.add(new THREE.HemisphereLight(0xe6f1ff, 0x8d8162, 1.6));
const sun = new THREE.DirectionalLight(0xffecc8, 2.6); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024);
Object.assign(sun.shadow.camera, { left: -45, right: 45, top: 45, bottom: -45, near: 1, far: 220 }); sun.shadow.normalBias = 0.5;
scene.add(sun, sun.target);

const w = buildWorld(), sea = makeSea(SKY), falls = makeFalls(w);
addLand(scene, w.main, false, w.waters); addLand(scene, w.home, true); scene.add(sea, falls);
addScenery(scene, w, ...(options.heavy ? [6500, 1600] : []));

const player = newPlayer(0, 0), view = { yaw: 0, pitch: 0 }, canvas = $('view');
const input = makeInput(canvas, view);
let playing = false, eye = 0, fade = 0;
function menu(open) { playing = !open; $('menu').hidden = !open; $('hud').hidden = open; if (open) review.cancel(); input.setActive(!open); }
function goTo(x, z, from) { place(w, player, x, z, from); eye = player.y + 1.65; }
const review = makeReview({ goTo, menu, renderer, view, options });
$('play').onclick = e => { menu(false); if (!touch || e.pointerType === 'mouse') input.lock(); };
$('open').onclick = () => menu(true);
$('stuck').onclick = () => { rescue(w, player); menu(false); };

function size() { renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); }
addEventListener('resize', size); size();

let last = performance.now(), behind = 0, frames = 0, since = last, worst = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const ms = now - last, dt = Math.min(ms / 1000, 0.1); last = now;
  review.before(ms);
  if (playing && !review.testing) {
    const was = player.rescues;
    for (behind += dt; behind > 1 / 60; behind -= 1 / 60) { step(w, player, input.read(), 1 / 60); input.jumped(); }
    if (player.rescues !== was) { fade = 1; eye = player.y + 1.65; }
    $('place').textContent = { afloat: 'On the Life Raft', swim: 'Swimming', ladder: 'On the ladder' }[player.mode] || review.placeAt(player.x, player.z) || 'Between places';
  }
  if (fade > 0) { fade = Math.max(0, fade - dt / 1.4); $('fade').style.opacity = Math.min(1, fade * 1.6); }
  const target = player.y + (player.mode === 'swim' ? 1.25 : player.mode === 'afloat' ? 2.1 : 1.65);
  eye += (target - eye) * Math.min(1, dt * 14); if (Math.abs(target - eye) > 4) eye = target;
  camera.position.set(player.x, eye, player.z); camera.rotation.set(view.pitch, view.yaw, 0);
  sea.position.set(player.x, 0, player.z); sea.material.uniforms.t.value = falls.material.uniforms.t.value = now / 1000 % 3600;
  sun.target.position.set(player.x, player.y, player.z); sun.position.set(player.x - 50, player.y + 80, player.z + 35);
  renderer.info.reset(); renderer.render(scene, camera);
  const info = renderer.info.render; review.after(info);
  frames++; worst = Math.max(worst, ms);
  if (now - since > 500) {
    $('fps').textContent = `${Math.round(frames * 1000 / (now - since))} fps, worst ${Math.round(worst)} ms, ${info.calls} calls, ${Math.round(info.triangles / 1000)}k triangles`;
    frames = 0; worst = 0; since = now;
  }
}
document.body.classList.toggle('touch', touch);
review.go('Plane'); requestAnimationFrame(frame);
window.island = { w, player, view, review, menu, goTo, info: renderer.info, camera, places: PLACES, X, Z, HOME_OFFSET, scene, THREE, input };
