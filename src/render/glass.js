// Glass Island's models: the glass itself, the bookcases, the flowers, the junk, and the tea things. beasts.js puts them in the world.
import * as THREE from 'three';
import { rng } from '../world/maths.js';
import { at, ball, box, drum, merge, paint, ring, tube } from './geometry.js';

const LEAF = 0x4f8f3a, MOSS = 0x6fa84a, DEEP = 0x2f6b3a, WOOD = 0x9c7b52, DARKWOOD = 0x6e5138, DARK = 0x1b1a1c, RUST = 0x9a5a34, STEEL = 0x8f979a, WHITE = 0xfffaf0, IRON = 0xe9eee6, TINT = [0xcfeee6, 0x9fdcc4, 0xa9cdf2], TAU = Math.PI * 2;
const oval = (rx, ry, rz, x, y, z, col, w = 8, h = 6) => paint(new THREE.SphereGeometry(1, w, h).scale(rx, ry, rz).translate(x, y, z), col);
const lump = (r, x, y, z, col, turn = 0, sy = 1) => paint(new THREE.DodecahedronGeometry(r).rotateY(turn).rotateZ(turn * 0.7).scale(1, sy, 1).translate(x, y, z), col);
// A leaf or petal: a pointed blade from the origin along +z, `up` radians above flat, turned to face `a`.
const blade = (long, wide, up, a, x, y, z, col) => { const g = new THREE.BufferGeometry(), w = wide / 2, m = long * 0.45; g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, w, 0.02, m, -w, 0.02, m, -w, 0.02, m, w, 0.02, m, 0, 0, long], 3)); g.computeVertexNormals(); return at(paint(g, col), x, y, z, -up, a); };
const fan = (n, long, wide, up, x, y, z, col, turn = 0) => Array.from({ length: n }, (_, i) => blade(long, wide, up, turn + i / n * TAU, x, y, z, col));
// A bell hanging from (x, y, z), open at the bottom.
const bell = (r, h, x, y, z, col) => paint(new THREE.CylinderGeometry(r * 0.35, r, h, 8, 1, true).translate(x, y - h / 2, z), col);

// ---- the flowers, in the order of the beds: about 0.6 m tall, standing at the origin ----
const FLOWER = [
  () => [tube([0, 0, 0], [0.03, 0.28, 0], 0.018, MOSS, 5), tube([0.03, 0.28, 0], [-0.03, 0.5, 0], 0.016, MOSS, 5), ...fan(4, 0.24, 0.1, 0.5, 0, 0.04, 0, LEAF), ...fan(7, 0.17, 0.09, 0.35, -0.03, 0.5, 0, 0xb45ad0), ball(0.06, -0.03, 0.53, 0, 0xf2e24a, 8, 6)], // wobbleweed: purple, with a big yellow middle
  () => [tube([0, 0, 0], [0, 0.56, 0], 0.016, DEEP, 5), ...fan(4, 0.26, 0.08, 0.9, 0, 0.02, 0, LEAF), ...[0, 1, 2, 3, 4].flatMap(i => { const a = i * 2.4, r = 0.13 - i * 0.018, y = 0.34 + i * 0.055, x = Math.cos(a) * r, z = Math.sin(a) * r; return [tube([0, y, 0], [x, y + 0.03, z], 0.007, DEEP, 4), bell(0.06 - i * 0.004, 0.1, x, y + 0.03, z, 0x3fa0f5), ball(0.014, x, y - 0.07, z, WHITE, 5, 4)]; })], // skybell: as blue as the sky
  () => [tube([0, 0, 0], [0, 0.48, 0], 0.03, 0x5d6b3a, 5), tube([0, 0.48, 0], [0.13, 0.5, 0], 0.022, 0x5d6b3a, 5), ...fan(3, 0.3, 0.16, 0.35, 0, 0.03, 0, 0x5f7a3a), bell(0.14, 0.24, 0.13, 0.51, 0, 0x8a5a2c), bell(0.11, 0.2, 0.13, 0.48, 0, 0x4a2a1a), ball(0.035, 0.13, 0.27, 0, 0xd9a441, 6, 5)], // grumblebell: one fat brown bell
  () => [tube([0, 0, 0], [0, 0.4, 0], 0.02, MOSS, 5), ...fan(4, 0.28, 0.12, 0.4, 0, 0.02, 0, LEAF), tube([0, 0.36, 0], [0, 0.6, 0], 0.07, 0xe9e2c8, 8), oval(0.07, 0.075, 0.14, 0, 0.6, 0.07, 0xe9e2c8), oval(0.05, 0.05, 0.05, 0, 0.6, 0.18, 0xc2b98a), tube([0, 0.42, 0], [0, 0.45, 0], 0.075, 0xd2503c, 8), tube([0, 0.48, 0], [0, 0.51, 0], 0.075, 0xd2503c, 8)], // sock lily: a striped sock, toes out
  () => [tube([0, 0, 0], [0, 0.44, 0], 0.014, MOSS, 5), ...fan(5, 0.2, 0.05, 1, 0, 0.02, 0, MOSS), ...fan(6, 0.22, 0.06, 0.9, 0, 0.42, 0, 0xffd21f), ...fan(6, 0.15, 0.05, 1.2, 0, 0.44, 0, 0xff8a1f, 0.5), ball(0.035, 0, 0.47, 0, 0xfff6c0, 6, 5)], // zoomdrop: a yellow spark
];
const PLANT = ['wobbleweed', 'skybell', 'grumblebell', 'socklily', 'zoomdrop'];
// how each one moves: lean x, lean z and turn, at a time and a place in the bed
const MOVE = [(t, k) => [Math.max(0, Math.sin(t * 1.6 + k)) * 0.45, 0, 0], (t, k) => [0, Math.sin(t * 0.9 + k) * 0.08, 0], (t, k) => { const q = (t + k * 1.7) % 5; return [0, q < 0.9 ? Math.sin(q * 45) * 0.07 : 0, 0]; }, (t, k) => [Math.sin(t * 0.7 + k) * 0.05, 0, Math.sin(t * 0.5 + k) * 0.2], (t, k) => [Math.sin(t * 13 + k) * 0.13, Math.cos(t * 17 + k * 2) * 0.13, t * 2 + k]];

const teapot = () => [oval(0.17, 0.115, 0.17, 0, 0.115, 0, 0x3f6f8f, 14, 9), drum(0.1, 0.02, 0, 0.225, 0, 0x2c5068, 14), ball(0.025, 0, 0.25, 0, 0xd9b45a, 8, 6), tube([0, 0.1, -0.14], [0, 0.2, -0.27], 0.028, 0x3f6f8f, 7), tube([0, 0.2, -0.27], [0, 0.215, -0.29], 0.032, 0x2c5068, 7), at(ring(0.14, 0.012, DARK, 5, 16), 0, 0.17, 0, 0, Math.PI / 2)];
const cup = () => [paint(new THREE.CylinderGeometry(0.055, 0.04, 0.09, 12).translate(0, 0.05, 0), 0xf6efe0), drum(0.075, 0.01, 0, 0.005, 0, 0xf6efe0, 14), drum(0.048, 0.004, 0, 0.096, 0, 0xb8863a, 12), at(ring(0.026, 0.008, 0xf6efe0, 5, 10), 0.065, 0.055, 0), drum(0.056, 0.012, 0, 0.078, 0, 0x3fa0f5, 12)];
export function glassItem(id) {
  if (PLANT.includes(id)) return FLOWER[PLANT.indexOf(id)];
  return { teapot, teabook: () => [box(0.44, 0.03, 0.56, 0, 0.015, 0, 0x2f7a5a), box(0.41, 0.07, 0.53, 0.01, 0.065, 0, 0xf2e8cc), box(0.44, 0.03, 0.56, 0, 0.115, 0, 0x2f7a5a), box(0.03, 0.13, 0.56, -0.215, 0.065, 0, 0x235f46), box(0.16, 0.01, 0.12, 0, 0.133, 0.03, 0xf2c14a), box(0.05, 0.01, 0.05, 0.1, 0.133, 0.03, 0xf2c14a), box(0.3, 0.01, 0.04, 0, 0.133, -0.17, 0xf2c14a), box(0.04, 0.012, 0.16, 0.06, 0.04, 0.33, 0xd2503c)],
    matches: () => [box(0.2, 0.07, 0.13, 0, 0.035, 0, 0xd23b2e), box(0.13, 0.005, 0.08, 0, 0.073, 0, 0xffe7a0), box(0.19, 0.045, 0.125, 0.06, 0.035, 0, 0xf0e4c4), ...[0, 1].flatMap(i => [at(box(0.012, 0.012, 0.13, 0, 0, 0, 0xe6cf9a), 0.19, 0.01, 0.02 + i * 0.07, 0, 0.5 + i), ball(0.013, 0.22 + i * 0.03, 0.012, 0.075 + i * 0.04, 0xb3261e, 5, 4)])] }[id] || null;
}

// ---- the library ----
function bookcase(n) { // 8 m long along x, books on both sides
  const R = rng(70 + n), l = [box(8, 0.12, 0.7, 0, 0.06, 0, DARKWOOD), box(8, 0.08, 0.74, 0, 2.58, 0, DARKWOOD), box(7.9, 2.5, 0.05, 0, 1.3, 0, DARKWOOD)], COL = [0xa83a2e, 0x2f6b8f, 0x3f7a4a, 0xc79a3a, 0x6a4a86, 0xe3d8bc, 0x8a5a34, 0x23404f];
  for (const x of [-3.97, -1.33, 1.33, 3.97]) l.push(box(0.08, 2.56, 0.7, x, 1.3, 0, WOOD)); for (let j = 0; j < 4; j++) { const y = 0.14 + j * 0.61; if (j) l.push(box(7.9, 0.05, 0.68, 0, y - 0.03, 0, WOOD));
    for (const s of [-1, 1]) for (let x = -3.88; x < 3.75;) { const w = 0.09 + R() * 0.15, h = 0.32 + R() * 0.17; if (R() < 0.09 || Math.abs(Math.abs(x + w / 2) - 1.33) < 0.05 + w / 2) { x += 0.12; continue; } l.push(box(w - 0.012, h, 0.22, x + w / 2, y + h / 2, s * (0.17 + R() * 0.03), COL[R() * COL.length | 0], 0, 0, R() < 0.08 ? 0.16 : 0)); x += w; } }
  return l;
}
function fern(n) { const R = rng(30 + n), l = []; for (let i = 0; i < 11; i++) { const a = i / 11 * TAU + R() * 0.3, long = 0.7 + R() * 0.4, col = [LEAF, DEEP, MOSS][(i + n) % 3], out = k => [Math.sin(a) * k, Math.cos(a) * k]; let [x, z] = [0, 0], y = 0.05; [1.05, 0.5, -0.15].forEach((up, k) => { const step = long * 0.45; l.push(blade(step * 1.25, 0.24 - k * 0.05, up, a, x, y, z, col)); const [dx, dz] = out(step * Math.cos(up)); x += dx; z += dz; y += step * Math.sin(up); }); } return l; }
function apple() { const R = rng(8), l = [tube([0, -0.2, 0], [0.1, 1.5, 0.05], 0.17, DARKWOOD, 7), tube([0.1, 1.4, 0.05], [-0.5, 2.4, 0.2], 0.09, DARKWOOD, 6), tube([0.1, 1.4, 0.05], [0.7, 2.3, -0.2], 0.09, DARKWOOD, 6)]; for (const [x, y, z, r] of [[0, 2.9, 0, 1.05], [-0.8, 2.5, 0.3, 0.8], [0.9, 2.5, -0.2, 0.85], [0.1, 2.4, 0.8, 0.75], [-0.1, 2.5, -0.8, 0.75]]) { l.push(lump(r, x, y, z, [LEAF, 0x5a9a40, 0x467f34][l.length % 3], r * 9, 0.8)); for (let i = 0; i < 5; i++) { const a = R() * TAU, b = -0.5 + R() * 0.9; l.push(ball(0.09, x + Math.cos(a) * Math.cos(b) * r * 0.97, y + Math.sin(b) * r * 0.78, z + Math.sin(a) * Math.cos(b) * r * 0.97, 0xd8342c, 7, 5)); } } return l; }
function vine(n) { const R = rng(50 + n), l = []; for (let i = 0; i < 6; i++) { let x = -1.5 + i * 0.6 + R() * 0.2, y = 5.75; const end = 1 + R() * 2.8; while (y > end) { const nx = x + (R() - 0.5) * 0.3, ny = y - 0.45; l.push(tube([x, y, 0], [nx, ny, 0], 0.02, DEEP, 4)); for (const s of [0, 1]) l.push(blade(0.26, 0.2, -0.7, R() * TAU, nx, ny + s * 0.2, 0, [LEAF, MOSS, DEEP][R() * 3 | 0])); x = nx; y = ny; } } return l; }

// ---- the junkyard ----
const tyre = (x, y, z, rx, ry, r = 0.34) => at(ring(r, 0.12, DARK, 7, 14), x, y, z, rx, ry);
function heap(n) { const R = rng(90 + n), COL = [RUST, STEEL, 0x2f6b8f, 0xc79a3a, 0xa83a2e, WOOD, 0xdfe6e2, 0x3f7a4a, 0x55595c], l = [lump(1.55, 0, 0.1, 0, 0x6a5240, n, 0.62), lump(0.9, 0.9, 0.15, 0.3, 0x574536, n + 1, 0.6)];
  for (let i = 0; i < 46; i++) { const a = R() * TAU, r = Math.sqrt(R()) * 1.9, y = Math.max(0.12, 1.15 * (1 - (r / 2) ** 1.6)) + R() * 0.12, x = Math.cos(a) * r, z = Math.sin(a) * r, c = COL[R() * COL.length | 0], k = (i + n) % 6; if (k === 0) l.push(tyre(x, y + 0.05, z, Math.PI / 2 + R() - 0.5, R() * 6)); else if (k === 1) l.push(at(drum(0.2, 0.6, 0, 0, 0, c, 9), x, y + 0.1, z, R() * 3, R() * 6)); else if (k === 2) l.push(at(box(0.06, 0.06, 1.3 + R(), 0, 0, 0, c), x, y + 0.2, z, R() - 0.5, R() * 6)); else l.push(at(box(0.3 + R() * 0.6, 0.12 + R() * 0.4, 0.25 + R() * 0.5, 0, 0, 0, c), x, y, z, R() - 0.5, R() * 6, R() - 0.5)); }
  return n === 0 ? [...l, at(ring(0.36, 0.03, STEEL, 5, 16), 0.3, 1.7, 0, 0.3, 0.6), tube([0.3, 1.4, 0], [0, 1.1, 0], 0.03, 0xa83a2e, 5)] : n === 1 ? [...l, at(box(0.9, 0.62, 0.6, 0, 0, 0, 0x5b4632), -0.1, 1.5, 0, 0.1, 0.4, 0.15), at(box(0.66, 0.44, 0.05, 0, 0, 0, 0x9fc0b4), -0.22, 1.5, -0.3, 0.1, 0.4, 0.15)] : [...l, at(merge([paint(new THREE.CylinderGeometry(0.32, 0.06, 0.5, 10, 1, true), 0xd9a441), tube([0, -0.25, 0], [0, -1.1, 0], 0.035, 0xd9a441, 6)]), 0.1, 1.75, 0.1, 0.5, 0.8)];
}
function van() { const B = 0xd9784a, C = 0xf2e8cc, G = 0x2a3a40, l = [box(1.9, 0.75, 4.4, 0, 0.72, 0, B), box(1.9, 0.12, 4.4, 0, 1.15, 0, C), box(1.84, 0.85, 3.3, 0, 1.6, 0.5, B), box(1.9, 0.1, 3.5, 0, 2.07, 0.45, C), at(box(1.6, 0.75, 0.06, 0, 0, 0, G), 0, 1.53, -1.28, 0.28), box(1.5, 0.45, 0.06, 0, 1.68, 2.13, G), box(1.94, 0.16, 0.14, 0, 0.42, -2.22, STEEL), box(1.94, 0.16, 0.14, 0, 0.42, 2.22, STEEL), box(1.1, 0.24, 0.05, 0, 0.75, -2.22, DARK)];
  for (const s of [-1, 1]) { l.push(box(0.05, 0.5, 0.75, s * 0.93, 1.65, -0.6, G), box(0.05, 0.5, 1.1, s * 0.93, 1.65, 0.55, G), box(0.05, 0.5, 0.7, s * 0.93, 1.65, 1.6, G), at(drum(0.15, 0.06, 0, 0, 0, s < 0 ? 0xfff2c0 : DARK, 10), s * 0.7, 0.78, -2.22, Math.PI / 2), lump(0.3, s * 0.95, 0.5, -0.1, RUST, s, 0.4)); for (const z of [-1.4, 1.35]) l.push(box(0.36, 0.34, 0.5, s * 0.72, 0.17, z, 0x8a8478), at(drum(0.42, 0.08, 0, 0, 0, DARK, 12), s * 0.93, 0.56, z, 0, 0, Math.PI / 2)); }
  return [...l, ...fan(5, 0.5, 0.14, 0.9, 0.5, 2.1, 1.2, LEAF), ...fan(6, 0.4, 0.12, 1, -0.3, 1.1, -1.9, MOSS), at(drum(0.3, 0.05, 0, 0, 0, STEEL, 10), 1.3, 0.05, 1.9, 0.1)]; }

function snapper() { const G = 0x4f9a3a, lip = s => at(merge([paint(new THREE.SphereGeometry(0.42, 12, 6, 0, TAU, 0, Math.PI / 2).scale(1, 0.55, 1.25), G), paint(new THREE.CircleGeometry(0.4, 14).rotateX(Math.PI / 2).scale(1, 1, 1.25), 0xd8345a), ...Array.from({ length: 9 }, (_, i) => { const a = (i + 0.5) / 9 * Math.PI; return paint(new THREE.ConeGeometry(0.045, 0.16, 5).rotateX(Math.PI).translate(Math.cos(a) * 0.36, -0.06, Math.sin(a) * 0.46), WHITE); })]), 0, 0, 0, 0, 0, s < 0 ? Math.PI : 0); return { top: lip(1), low: lip(-1), stalk: merge([tube([0, 0, -0.2], [0.15, 0.6, -0.3], 0.1, DEEP, 7), tube([0.15, 0.6, -0.3], [0, 1.15, 0], 0.085, G, 7), ...fan(7, 0.9, 0.34, 0.35, 0, 0.03, -0.2, LEAF), ...[-1, 1].flatMap(s => fan(3, 0.3, 0.14, 0.6, s * 1.6, 0.02, 0.2, MOSS, s))]), eyes: merge([-1, 1].flatMap(s => [ball(0.09, s * 0.2, 0.22, 0.2, WHITE, 8, 6), ball(0.045, s * 0.2, 0.25, 0.27, DARK, 6, 5)])) }; }

// ---- the glass: every pane of a building in one see-through shape, and its iron bars in another ----
let pane = null;
function glazing(f, { mesh, node, shared }) {
  const pos = [], col = [], c = new THREE.Color(), g = new THREE.BufferGeometry(); for (const [a, b, d, e, tint] of f.panes) { pos.push(...a, ...b, ...d, ...a, ...d, ...e); c.set(TINT[tint]); for (let i = 0; i < 6; i++) col.push(c.r, c.g, c.b); }
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals();
  pane ||= new THREE.MeshPhongMaterial({ vertexColors: true, side: THREE.DoubleSide, transparent: true, opacity: 0.24, depthWrite: false, shininess: 90, specular: 0x99aaaa }); const m = new THREE.Mesh(g, pane); m.renderOrder = 2; // after the sea
  return node(0, 0, 0, mesh(f.bars.map(([a, b, r]) => tube(a, b, r, IRON, r > 0.055 ? 6 : 4)), shared), m);
}

// A model for one of `w.folk`, and what it does each frame, or null for a kind that is not ours.
export function glassFolk(f, tools) {
  const { mesh, node, still, keep, soft, shared, particles } = tools, n = f.n | 0, one = (key, make, m = soft, shadow = true) => node(0, 0, 0, still('glass' + key, () => merge(make()), m, shadow));
  switch (f.kind) {
    case 'glazing': return [glazing(f, tools)];
    case 'bookcase': return [one('books' + n % 3, () => bookcase(n % 3), shared)];
    case 'fern': return [one('fern' + n, () => fern(n), soft, false)];
    case 'apple': return [one('apple', apple)];
    case 'vine': return [one('vine' + n, () => vine(n), soft, false)];
    case 'heap': return [one('heap' + n, () => heap(n))];
    case 'van': return [one('van', van)];
    case 'cup': return [one('cup', cup)];
    case 'teapot': { const o = one('teapot', teapot), lid = o.children[0]; o.puff = 0; return [o, (t, dt, d) => { const s = f.steam || 0; lid.rotation.z = s > 1 ? Math.sin(t * 40) * 0.05 : 0; if (!s || !particles || d > 40) return; o.puff += dt * (s > 1 ? 22 : 4); for (; o.puff >= 1; o.puff--) particles.add(f.x + (Math.random() - 0.5) * 0.1, f.y + 0.4, f.z + (Math.random() - 0.5) * 0.1, (Math.random() - 0.5) * 0.3, 0.7 + Math.random() * 0.5, (Math.random() - 0.5) * 0.3, 0xf4fffb, 0.13 * s, 1.2, -0.3); }]; }
    case 'bed': {
      if (n === 5) { const s = keep('snapper', snapper), top = mesh(s.top, soft), low = mesh(s.low, soft), head = node(0, 1.2, 0.1, low, top); top.add(mesh(s.eyes, shared, false)); return [node(0, 0, 0, mesh(s.stalk, soft), head), (t, dt, d) => { const q = t % 3.4, open = d < 7 ? 0.25 + 0.45 * Math.abs(Math.sin(t * 2.4)) : q < 0.3 ? 0.7 * Math.sin(q / 0.3 * Math.PI) : 0.12; top.rotation.x = -open; low.rotation.x = open * 0.5; head.rotation.y = Math.sin(t * 0.8) * 0.35; head.position.y = 1.2 + Math.sin(t * 1.7) * 0.05; }]; }
      const R = rng(n + 5), list = []; for (let j = 0; j < 4; j++) for (let i = 0; i < 8; i++) { const x = -2.5 + i * 0.71 + (R() - 0.5) * 0.3, z = -1.15 + j * 0.76 + (R() - 0.5) * 0.3; if (Math.hypot(x + 1, z - 1.35) > 0.5) list.push([x, z, 0.85 + R() * 0.4, R() * TAU]); } // a gap for the one Luke can pick
      const q = new THREE.InstancedMesh(keep('flower' + n, () => merge(FLOWER[n]())), soft, list.length), D = new THREE.Object3D(); D.rotation.order = 'XZY'; q.castShadow = q.receiveShadow = true; q.frustumCulled = false;
      const move = t => { list.forEach(([x, z, s, a], i) => { const [rx, rz, ry] = MOVE[n](t, i * 1.3); D.position.set(x, 0, z); D.rotation.set(rx, n === 3 ? ry : a + ry, rz); D.scale.setScalar(s); D.updateMatrix(); q.setMatrixAt(i, D.matrix); }); q.instanceMatrix.needsUpdate = true; }; move(0); return [node(0, 0, 0, q), (t, dt, d) => { if (d < 45) move(t); }];
    }
  }
  return null;
}
