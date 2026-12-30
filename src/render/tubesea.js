// Spoilers! What swims round the glass.
import * as THREE from 'three';
import { TUBE } from '../world/tube.js';
import { clamp, noise, rng } from '../world/maths.js';
import { at, merge, paint, ring, tube } from './geometry.js';
import { clock, coralShape, cruising, eelShape, eeling, fanShape, flapping, gliding, jellyShape, kelpShape, makeFish, many, moving, octopus, one, pulsing, rayShape, sharkShape, stoneShape, strew, sunlit, swaying, tuftShape, turtleShape } from './creatures.js';
import { solid } from './materials.js';
import { whaleShape } from './sealife.js';
import { floorOf, shaftsIn, specksIn, surfaceOf } from './underwater.js';

const { x0, x1, low, dome: DX, pipe, mid } = TUBE, Y = low + mid, DOME = Math.sqrt(33), TOP = 9, SEA = 0x2c6f86;
export function addTubeSea(scene) {
  const R = rng(77), E = { emissive: SEA }, cliff = { [-1]: x0 + 0.05, 1: x1 - 0.05 };
  // the floor of the sea, with a dip under the glass, and rock at both ends
  const bed = (x, z) => { const near = Math.abs(z), h = -9.6 + noise(x / 7, z / 7) * 1.3 + noise(x / 19 + 9, z / 19) * 2.2 * clamp((near - 6) / 14, 0, 1) + Math.max(0, near - 26) * 0.12; return Math.min(h, near < 5 ? -7.9 : 5); };
  const sand = (x, y, z, steep) => (steep > 0.35 ? 0x7f8a72 : noise(x / 5, z / 5) > 0.25 ? 0x7d9470 : 0xd8c795);
  const lit = (o = {}) => sunlit(solid({ ...E, ...o }), { low: -30, strength: 0.75 }), wall = [];
  scene.add(new THREE.Mesh(floorOf(x0 - 12, x1 + 12, -52, 52, 2, (x, z) => [x, bed(x, z), z], sand), lit()));
  for (const s of [-1, 1]) { // a rock face with a round hole for the glass
    const pos = [], P = (i, j) => { let z = i * 1.6, y = -13 + j * 1.6, d = Math.hypot(z, y - Y); if (d < 3) { const k = Math.max(pipe, d) / Math.max(d, 0.01); if (d < pipe + 0.9) { z *= (pipe + 0.02) / Math.max(d, 0.01); y = Y + (y - Y) * (pipe + 0.02) / Math.max(d, 0.01); } else z *= k; d = Math.hypot(z, y - Y); } const out = clamp((d - pipe) / 5, 0, 1); return [cliff[s] - s * (out * (1.6 + noise(z / 5 + s * 30, y / 5) * 2.4) - Math.abs(z) * 0.1 * out), y, z]; };
    for (let i = -33; i < 33; i++) for (let j = 0; j < 15; j++) { const cz = (i + 0.5) * 1.6, cy = -13 + (j + 0.5) * 1.6; if (Math.hypot(cz, cy - Y) < pipe * 0.75) continue; const q = [P(i, j), P(i + 1, j), P(i, j + 1), P(i + 1, j + 1)]; for (const [a, b, c] of [[0, 1, 2], [1, 3, 2]]) pos.push(...q[a], ...q[s > 0 ? b : c], ...q[s > 0 ? c : b]); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); wall.push(paint(g, 0x6d7464));
  }
  scene.add(new THREE.Mesh(merge(wall), sunlit(solid({ ...E, side: THREE.DoubleSide }), { low: -30, strength: 0.4, tag: 'wall' })));
  const top = surfaceOf(TOP, 400); top.u.deep.value.set(0x0b4c68); top.u.far.value = 50; scene.add(top);

  // the glass and its ribs
  const glass = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { t: clock, ball: { value: 0 }, tap: { value: 0 } }, vertexShader: 'varying vec3 w,n;void main(){w=position;n=normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `uniform float t,tap;varying vec3 w,n;void main(){bool d=abs(length(w-vec3(${DX}.,${low}.,0.))-${DOME.toFixed(3)})<.06;if(d&&length(w.yz-vec2(${Y.toFixed(2)},0.))<${pipe.toFixed(2)})discard;vec3 e=normalize(cameraPosition-w);float f=1.-abs(dot(e,normalize(n)));float s=pow(max(0.,sin(w.x*.7+w.y*1.9+w.z*1.3+.5)),24.)*.13;float r=length(w-vec3(${DX}.,-4.4,-5.4)),k=tap*pow(max(0.,sin(r*7.-t*13.)),8.)*exp(-r*.55);gl_FragColor=vec4(.7,.95,1.,.035+.42*f*f*f+s+k*.6);\n#include <colorspace_fragment>\n}` });
  const half = Math.sqrt(DOME ** 2 - pipe ** 2) - 0.02, len = DX - half - x0; for (const s of [-1, 1]) scene.add(new THREE.Mesh(new THREE.CylinderGeometry(pipe, pipe, len, 32, 1, true).rotateZ(Math.PI / 2).translate(DX + s * (half + len / 2), Y, 0), glass)); scene.add(new THREE.Mesh(new THREE.SphereGeometry(DOME, 40, 16, 0, Math.PI * 2, 0, Math.PI / 2).translate(DX, low, 0), glass));
  scene.children.forEach(m => { if (m.material === glass) m.renderOrder = 4; }); // over the top of the sea
  const BR = 0xb98a35, ribs = [], hoop = (x, r = pipe) => ring(r + 0.03, 0.055, BR, 6, 36).rotateY(Math.PI / 2).translate(x, Y, 0); for (let i = 0; i <= 5; i++) for (const s of [-1, 1]) ribs.push(hoop(DX + s * (half + (len - 0.1) * i / 5)));
  for (let i = 0; i < 6; i++) { const a = (i + 0.5) / 6 * Math.PI, pts = []; if (Math.abs(Math.cos(a)) > 0.93) continue; for (let k = 0; k <= 24; k++) { const b = k / 24 * Math.PI; pts.push([DX + Math.cos(b) * Math.cos(a) * (DOME + 0.03), low + Math.sin(b) * (DOME + 0.03), Math.cos(b) * Math.sin(a) * (DOME + 0.03)]); } for (let k = 0; k < 24; k++) ribs.push(tube(pts[k], pts[k + 1], 0.05, BR, 5)); }
  ribs.push(ring(DOME, 0.09, BR, 6, 60).rotateX(Math.PI / 2).translate(DX, low + 0.02, 0), paint(new THREE.CylinderGeometry(DOME, DOME * 0.75, 1.6, 30).translate(DX, low - 0.88, 0), 0x7d8478)); for (const x of [40, 46, 52, 76, 82, 88]) ribs.push(at(paint(new THREE.CylinderGeometry(0.22, 0.4, 3.4, 8), 0x7d8478), x, Y - pipe - 1.6, 0)); ribs.push(at(paint(new THREE.BoxGeometry(x1 - x0, 0.22, 1.9), 0x7d8478), DX, low - 0.24, 0));
  scene.add(new THREE.Mesh(merge(ribs), solid({ emissive: 0x4a7f8c, flatShading: false })));

  // the garden
  const spot = (n, inner, outer) => { const l = []; while (l.length < n) { const x = x0 + R() * (x1 - x0), z = (R() < 0.5 ? -1 : 1) * (inner + R() ** 1.5 * (outer - inner)); if (Math.hypot(x - DX, z) < 7.5) continue; l.push([x, bed(x, z) - 0.1, z]); } return l; };
  strew(scene, stoneShape(), lit(), spot(60, 5, 34), [0x7f8a78, 0x8f8a74, 0x6d7d78], 0.6, 3.4, 3); strew(scene, coralShape(), lit(), spot(90, 3.6, 22), [0xf0609a, 0xf27a4a, 0xf2c02b, 0xb46be0, 0xf0ede2], 0.9, 2.6, 4); strew(scene, fanShape(), lit(), spot(50, 3.6, 18), [0xe0608a, 0x9a6be0, 0xf2a03a], 0.9, 2.4, 6);
  strew(scene, tuftShape(), sunlit(swaying(E), { low: -30 }), spot(220, 3.4, 30), [0x5f9a4c, 0x7fae4a, 0x3f8f7a, 0xb06aa0], 0.8, 2.2, 7); strew(scene, kelpShape(), sunlit(swaying(E), { low: -30 }), spot(80, 8, 26), [0xffffff, 0xd8e8b0], 7, 13, 8);

  // and everybody in it
  const G = 0x2f6f80, fish = makeFish(scene, [
    { kind: 'slim', n: 46, size: 0.75, tones: [0xf2c02b, 0xffd84a], at: [50, -3.4, 7.5], across: 13, along: 3.2, speed: 1.6, spread: 2.4 }, { kind: 'slim', n: 60, size: 0.5, tones: [0x6fd0f0, 0x3f9fe0, 0xc8f0ff], at: [74, 0.2, 0], across: 20, along: 11, speed: 2.6, spread: 2.6, tight: 1 }, { kind: 'slim', n: 40, size: 0.9, tones: [0xe8f4f4, 0xb8d8e0], at: [66, 4.6, -2], across: 24, along: 13, speed: -2.4, spread: 3.5, tight: 0.8 },
    { kind: 'round', n: 14, size: 0.95, tones: [0xf27a2a, 0xf2902a], at: [48, -4.6, -6.6], across: 9, along: 2.6, speed: -1, spread: 1.8 }, { kind: 'round', n: 16, size: 0.85, tones: [0x4a5fd0, 0x2f7fd0, 0xf0609a], at: [80, -4.4, 6.8], across: 9, along: 2.8, speed: 1.1, spread: 2 }, { kind: 'round', n: 12, size: 1.15, tones: [0xf2c02b, 0xf0609a], at: [64, -4, 0], across: 9, along: 9, speed: 1.2, spread: 1.6, tight: 5 }, { kind: 'puffer', n: 6, size: 1, tones: [0xe8c86a], at: [84, -4.7, -7], across: 6, along: 2.6, speed: 0.6, spread: 2.2, tight: 5 }, { kind: 'puffer', n: 3, size: 1.5, tones: [0xf0a0a8], at: [57, -3.2, 9.5], across: 5, along: 2, speed: -0.5, spread: 1.4, tight: 5 },
  ], { emissive: G });
  const turtles = many(scene, turtleShape(), flapping({ emissive: G }), 3), rays = many(scene, rayShape(), gliding({ emissive: G }), 2), jellies = many(scene, jellyShape(), pulsing(), 9), shark = one(scene, sharkShape(true), cruising({ emissive: G }), 1), eels = many(scene, eelShape(), eeling({ emissive: G }), 2), whale = one(scene, whaleShape(), moving('bigtail', 'float tail=smoothstep(-1.,10.,position.z);transformed.y+=sin(t*.9-tail)*tail*tail*1.6;', { emissive: 0x2a6076, flatShading: false }));
  const tones = [0xf2a0d0, 0xa0c8ff, 0xffd0a0], c = new THREE.Color(); for (let i = 0; i < 9; i++) jellies.setColorAt(i, c.set(tones[i % 3]));
  const octo = octopus(scene, { emissive: 0x4a4a4a }); octo.scale.setScalar(1.15); octo.position.set(70.5, -8.2, -8.4); octo.rotation.y = Math.PI + 0.6;
  const specks = specksIn(500, 26), shafts = shaftsIn(24, 60, 22, TOP); scene.add(specks, shafts); const lure = { x: DX, y: -4.2, z: -8.4 };
  return { update(g, camera, dt) {
    const t = clock.value, tap = g.knock || 0, e = camera.position; glass.uniforms.tap.value = tap > 4 ? (tap - 4) / 2 : 0; fish.update(t, e, dt, tap > 0 ? lure : null);
    for (let i = 0; i < 3; i++) { const a = t * (0.09 + i * 0.02) + i * 2.2, rx = 16 + i * 5, rz = 8.5 + i * 2.5, y = [-2.4, 2.6, -0.4][i] + Math.sin(t * 0.3 + i) * 0.8; turtles.put(i, DX + Math.cos(a) * rx, y, Math.sin(a) * rz, Math.atan2(Math.sin(a) * rx, -Math.cos(a) * rz), 1.15 + i * 0.15, 0.05, 0.2); } turtles.instanceMatrix.needsUpdate = true;
    for (let i = 0; i < 2; i++) { const a = -t * 0.11 + i * 3, rx = 22, rz = 10 + i * 4; rays.put(i, DX + Math.cos(a) * rx, 1.6 + i * 1.8, Math.sin(a) * rz, Math.atan2(-Math.sin(a) * rx, Math.cos(a) * rz), 1.5 - i * 0.3, 0, -0.25); } rays.instanceMatrix.needsUpdate = true;
    for (let i = 0; i < 9; i++) jellies.put(i, 40 + i * 6 + Math.sin(t * 0.1 + i) * 2, 1 + (i % 3) * 1.8 + Math.sin(t * 0.35 + i * 2) * 1.2, (i % 2 ? 1 : -1) * (9 + (i % 4) * 2.5), i, 0.8 + (i % 3) * 0.35); jellies.instanceMatrix.needsUpdate = true;
    { const a = t * 0.075 + 1, rx = 25, rz = 11.5; shark.position.set(DX + Math.cos(a) * rx, -2.6 + Math.sin(t * 0.21) * 1.6, Math.sin(a) * rz); shark.rotation.y = Math.atan2(Math.sin(a) * rx, -Math.cos(a) * rz); shark.rotation.z = 0.12; }
    for (let i = 0; i < 2; i++) { const x = i ? 85 : 44, z = i ? 5.2 : -5.4, near = clamp(1 - (Math.hypot(e.x - x, e.z - z) - 5) / 6, 0, 1); eels.put(i, x, bed(x, z) + 0.6, z + (i ? 1.8 : -1.8) * (1 - near), i ? 0.3 : Math.PI + 0.3, 1.05, 0.55); } eels.instanceMatrix.needsUpdate = true;
    { const u = (t % 70) / 70; whale.visible = u < 0.5; whale.position.set(DX + 60 - u * 240, 5.2, -13 + Math.sin(u * 6) * 4); whale.rotation.y = Math.PI / 2; }
    octo.head.rotation.z = Math.sin(t * 0.8) * 0.06; octo.head.rotation.y = Math.sin(t * 0.37) * 0.3; specks.look(e, TOP, e.x > x0 - 4 && e.x < x1 + 4 ? 1 : 0); shafts.look(e, 0.9);
  } };
}
