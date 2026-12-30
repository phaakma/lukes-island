// How the whales and dolphins look. All of one kind are drawn in one call. Fronts face -z.
import * as THREE from 'three';
import { DOLPHIN, makeSealife, WHALE } from '../world/sealife.js';
import { ball, loft, merge, skin } from './geometry.js';
import { solid } from './materials.js';

// A flat fin between a root and a tip, each [x, y, z of the front, z of the back, thickness].
export const fin = (root, tip, col, up = false) => skin([root, tip].map(([x, y, a, b, t]) => { const m = a + (b - a) * 0.4, o = (k, z) => (up ? [x + k, y, z] : [x, y + k, z]); return [o(0, a), o(t, m), o(0, b), o(-t, m)]; }), col);
// Dark above and pale below, with the change at a height that follows the body.
export function twoTone(g, dark, pale, edge) {
  const a = new THREE.Color(dark), b = new THREE.Color(pale), p = g.attributes.position, c = g.attributes.color, q = new THREE.Color();
  for (let i = 0; i < p.count; i++) { const k = Math.min(1, Math.max(0, (edge(p.getZ(i)) - p.getY(i)) * 4 + 0.5)); q.lerpColors(a, b, k).toArray(c.array, i * 3); }
  return g;
}
export const both = f => [-1, 1].map(f);
export function whaleShape() { // 20 m long
  const D = 0x4a6880, body = twoTone(loft([[-10, -0.5, 0.5, 0.45], [-9.3, -0.4, 1.35, 1.15], [-7.5, -0.15, 2, 1.85], [-5, 0, 2.35, 2.2], [-2, 0, 2.45, 2.3], [1, 0.05, 2.15, 2.05], [4, 0.15, 1.45, 1.5], [6.5, 0.25, 0.8, 0.95], [8.6, 0.3, 0.36, 0.5], [9.5, 0.3, 0.2, 0.25]], 14, D, { power: 2.3 }), D, 0xe9e4d6, z => -0.55 + Math.max(0, -z - 3) * 0.15 - Math.max(0, z) * 0.06);
  return merge([body, fin([0, 1.75, 2.6, 5, 0.22], [0, 2.75, 4.6, 5.3, 0.05], D, true), ...both(s => fin([s * 1.9, -0.9, -5.2, -2.8, 0.25], [s * 5.6, -1.9, -1.9, -0.9, 0.06], D)), ...both(s => fin([s * 0.1, 0.3, 8.2, 9.9, 0.22], [s * 3.4, 0.45, 10.2, 10.9, 0.05], D)),
    ...both(s => ball(0.26, s * 1.86, 0.8, -6.7, 0xf6f1e4, 10, 6)), ...both(s => ball(0.17, s * 2.0, 0.82, -6.78, 0x14181b, 8, 6))]);
}
export function dolphinShape() { // 4 m long
  const D = 0x5d7f96, body = twoTone(loft([[-2, -0.1, 0.05, 0.05], [-1.72, -0.09, 0.11, 0.09], [-1.55, 0, 0.24, 0.24], [-1.2, 0.02, 0.35, 0.36], [-0.5, 0.02, 0.43, 0.45], [0.3, 0.03, 0.37, 0.4], [1, 0.05, 0.21, 0.25], [1.7, 0.06, 0.07, 0.1]], 9, D, { power: 2.2 }), D, 0xf0ede2, () => -0.12);
  return merge([body, fin([0, 0.38, -0.25, 0.45, 0.06], [0, 0.88, 0.4, 0.58, 0.015], D, true), ...both(s => fin([s * 0.33, -0.17, -0.85, -0.45, 0.05], [s * 0.85, -0.42, -0.35, -0.15, 0.015], D)), ...both(s => fin([s * 0.02, 0.06, 1.5, 1.85, 0.05], [s * 0.62, 0.08, 1.88, 2.05, 0.015], D)), ...both(s => ball(0.045, s * 0.31, 0.05, -1.32, 0x14181b, 6, 4))]);
}
// The back half of the body beats up and down.
export function swimming(length, sway) {
  const m = solid({ flatShading: false }), old = m.onBeforeCompile;
  m.onBeforeCompile = s => { old(s); s.vertexShader = 'attribute float beat;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\nfloat tail=smoothstep(-.1,.5,position.z/${length.toFixed(1)});transformed.y+=sin(beat-tail*1.6)*tail*tail*${sway.toFixed(2)};`); };
  m.customProgramCacheKey = () => 'sealife' + length; return m;
}
export function addSealife(scene, w, particles) {
  const life = makeSealife(w), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(0, 0, 0, 'YXZ'), P = new THREE.Vector3(), S = new THREE.Vector3(), rand = k => (Math.random() - 0.5) * k; life.t = Math.random() * 5000; life.step(0);
  const many = (shape, material, list) => { const m = new THREE.InstancedMesh(shape, material, list.length); m.frustumCulled = false; m.geometry.setAttribute('beat', new THREE.InstancedBufferAttribute(new Float32Array(list.length), 1).setUsage(THREE.DynamicDrawUsage)); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(m); return m; };
  const sets = [[many(whaleShape(), swimming(WHALE, 0.8), life.whales), life.whales], [many(dolphinShape(), swimming(DOLPHIN, 0.22), life.dolphins), life.dolphins]];
  let eye = P;
  const happened = (what, a) => {
    const fx = -Math.sin(a.yaw), fz = -Math.cos(a.yaw), far = Math.hypot(a.x - eye.x, a.z - eye.z);
    if (what === 'blow') { const x = a.x + fx * 6 * a.size, z = a.z + fz * 6 * a.size, y = a.y + 2.1 * a.size, k = far > 250 ? 1.5 : 1; for (let i = 0; i < 16; i++) { const v = 5 + Math.random() * 6; particles.add(x + rand(0.4), y, z + rand(0.4), rand(1.8), v, rand(1.8), 0xffffff, (0.7 + Math.random() * 0.7) * k, 1.5 + Math.random() * 0.8, 6); } }
    else if (what === 'crash') for (let i = 0; i < 60; i++) { const q = rand(16); particles.add(a.x + fx * q + rand(4), 0.1, a.z + fz * q + rand(4), rand(9), 4 + Math.random() * 8, rand(9), i % 3 ? 0xffffff : 0xcfeef0, 0.6 + Math.random() * 0.8, 1.8, 9); }
    else if (far < 160) particles.splash(a.x + fx * 1.6, 0.05, a.z + fz * 1.6, 7, 0.9);
    else for (let i = 0; i < 3; i++) particles.add(a.x + fx * 1.6 + rand(2), 0.2, a.z + fz * 1.6 + rand(2), rand(1), 2 + Math.random() * 2, rand(1), 0xffffff, 1.3, 0.9, 6); // seen from the Mountain
  };
  const draw = () => { for (const [m, list] of sets) { list.forEach((a, i) => { m.setMatrixAt(i, M.compose(P.set(a.x, a.y, a.z), Q.setFromEuler(E.set(a.pitch, a.yaw, 0)), S.setScalar(a.size))); m.geometry.attributes.beat.array[i] = a.beat; }); m.instanceMatrix.needsUpdate = m.geometry.attributes.beat.needsUpdate = true; } };
  draw();
  return { life, update(dt, threats, camera, seen) { if (!dt) return; eye = camera.position.clone(); life.step(dt, threats, seen ? happened : undefined); if (seen) draw(); } };
}
