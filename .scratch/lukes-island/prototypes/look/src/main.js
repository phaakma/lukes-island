// PROTOTYPE, throwaway. What should the island look like? Three looks on the real Home Island beach, switched with #a, #b and #c.
import * as THREE from 'three';
import { buildWorld, X, Z } from '../../../../../src/world/world.js';
import * as L from '../../../../../src/world/layout.js';
import { newPlayer, place, step } from '../../../../../src/player.js';
import { makeInput, touch } from '../../../../../src/input.js';
import { LOOKS, makeLook, plant } from './looks.js';
import { depthPicture } from './seasky.js';

const $ = id => document.getElementById(id), O = L.HOME_OFFSET, H = (x, y) => [X(x + O[0]), Z(y + O[1])];
const w = buildWorld();
for (const k of ['boxes', 'solids']) w[k] = w[k].filter(b => b.col !== 0xd9a441); // the blocky stand-in Plane
// The Plane lies along the beach at the water's edge, nose south, tilted with the sand.
const [px, pz] = H(692.5, 214), yaw = Math.atan2(0.2, -0.98), flat = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), yaw);
const lie = (dx, dz) => { const v = new THREE.Vector3(dx, 0, dz).applyQuaternion(flat); return w.ground(px + v.x, pz + v.z); };
const left = lie(-1.35, 0), right = Math.max(lie(1.35, 0), -0.45), nose = Math.max(-0.4, (lie(-1.35, -2.4) + lie(1.35, -2.4)) / 2), tail = Math.max(-0.4, (lie(-1.35, 2.4) + lie(1.35, 2.4)) / 2);
const at = { pos: new THREE.Vector3(px, (left + right) / 2 - 0.1, pz), turn: flat.clone().multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler((nose - tail) / 4.8 - 0.035, 0, (right - left) / 2.7))) };
w.solids.push({ cx: px, cy: 1.6, cz: pz, w: 3.4, h: 3, d: 6.4, rot: yaw });

const plants = plant(w), tex = depthPicture(w), made = {};
const renderer = new THREE.WebGLRenderer({ canvas: $('view'), antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, touch ? 1.5 : 2)); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.info.autoReset = false;
const camera = new THREE.PerspectiveCamera(70, 1, 0.2, 3600); camera.rotation.order = 'YXZ';
const view = { yaw: 0, pitch: 0 }, player = newPlayer(0, 0), canvas = $('view');
canvas.requestPointerLock = undefined; // drag to look, so the buttons stay clickable
const input = makeInput(canvas, view);

const VIEWS = { // standing at, looking at, up or down
  Plane: [H(701.8, 218.6), H(692.8, 213.4), 0.06], Beach: [H(702, 244), H(694, 214), 0], Trees: [H(702, 217), H(722, 226), 0.14], Mainland: [H(697, 226), [X(400), Z(300)], 0.03], 'Mountain top': [[X(L.SUMMIT[0]), Z(L.SUMMIT[1])], H(698, 214), -0.12],
};
let look, eye = 0, fixed = false;
function go(name) { const [[x, z], [a, b], up] = VIEWS[name]; place(w, player, x, z); eye = player.y + 1.65; view.yaw = Math.atan2(x - a, z - b); view.pitch = up; }
function show(id) { look = made[id] ||= makeLook(id, w, at, plants, tex); look.plane.repaired(fixed); for (const b of $('looks').children) b.setAttribute('aria-pressed', b.dataset.id === id); }
const pick = id => { show(id); try { history.replaceState(null, '', '#' + id); } catch { /* the address is only a convenience */ } };
const fromHash = () => show(LOOKS[location.hash.slice(1)] ? location.hash.slice(1) : 'a');
$('looks').innerHTML = Object.entries(LOOKS).map(([id, l]) => `<button type="button" data-id="${id}">${id.toUpperCase()} ${l.name}</button>`).join('');
$('looks').onclick = e => { if (e.target.dataset.id) pick(e.target.dataset.id); };
$('top').innerHTML = Object.keys(VIEWS).map(k => `<button type="button" data-view="${k}">${k}</button>`).join('') + '<button type="button" id="fix" aria-pressed="false">Repaired Plane</button>';
$('top').onclick = e => { if (e.target.dataset.view) go(e.target.dataset.view); if (e.target.id === 'fix') { fixed = !fixed; e.target.setAttribute('aria-pressed', fixed); look.plane.repaired(fixed); } e.target.blur(); };
addEventListener('hashchange', fromHash);
addEventListener('keydown', e => { const id = 'abc'[+e.key - 1]; if (id) pick(id); });
function size() { renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); }
addEventListener('resize', size); size();

let last = performance.now(), behind = 0, frames = 0, since = last;
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min((now - last) / 1000, 0.1); last = now;
  for (behind += dt; behind > 1 / 60; behind -= 1 / 60) { step(w, player, input.read(), 1 / 60); input.jumped(); }
  const target = player.y + (player.mode === 'swim' ? 1.25 : player.mode === 'afloat' ? 2.1 : 1.65);
  eye += (target - eye) * Math.min(1, dt * 14); if (Math.abs(target - eye) > 4) eye = target;
  camera.position.set(player.x, eye, player.z); camera.rotation.set(view.pitch, view.yaw, 0);
  look.update(camera, player, now / 1000 % 3600);
  renderer.info.reset(); renderer.render(look.scene, camera); frames++;
  if (now - since > 500) { const i = renderer.info.render; $('info').textContent = `${Math.round(frames * 1000 / (now - since))} fps, ${i.calls} calls, ${Math.round(i.triangles / 1000)}k triangles`; frames = 0; since = now; }
}
document.body.classList.toggle('touch', touch);
go('Plane'); fromHash(); input.setActive(true); requestAnimationFrame(frame);
window.proto = { go, view, player, renderer, get look() { return look; }, VIEWS };
