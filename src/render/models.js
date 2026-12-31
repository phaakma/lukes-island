// Everything that moves or can be picked up, made in code. Fronts face -z and each stands on y = 0.
import * as THREE from 'three';
import { at, ball, box, drum, loft, merge, paint, ring, tube } from './geometry.js';
import { planePieces } from './plane.js';
import { keyParts, motorParts, wheelPair } from './bike.js';
import { solid } from './materials.js';
import { clawParts } from './submarine.js';

const WOOD = 0x9c7b52, DARKWOOD = 0x6e5138, OLIVE = 0x66734a, OLIVE2 = 0x515d3a, STEEL = 0x767d80, DARK = 0x2c2f30, RED = 0xb8352a, CREAM = 0xf0e6cc, BRASS = 0xd6a02c, GREEN = 0x3f5f4a, KHAKI = 0xb3a274;
// A thing with a material of its own, so it can be lit by the lamps wherever it is.
export function mover(list, { smooth = false } = {}) { const m = new THREE.Mesh(merge([].concat(list)), solid({ flatShading: !smooth })); m.castShadow = m.receiveShadow = true; return m; }
const group = (...l) => { const g = new THREE.Group(); g.add(...l); return g; };
const wheel = (x, z, r = 0.42) => [paint(new THREE.CylinderGeometry(r, r, 0.26, 16).rotateZ(Math.PI / 2).translate(x, r, z), DARK), paint(new THREE.CylinderGeometry(r * 0.52, r * 0.52, 0.28, 12).rotateZ(Math.PI / 2).translate(x, r, z), OLIVE2)];

export function makeJeep() {
  const body = [
    box(1.5, 0.2, 3.3, 0, 0.56, 0, DARK), box(1.36, 0.42, 1.25, 0, 0.92, -1.12, OLIVE), box(1.42, 0.08, 1.3, 0, 1.15, -1.1, OLIVE2), box(1.3, 0.5, 0.08, 0, 0.9, -1.78, OLIVE), // bonnet
    ...[-0.42, -0.28, -0.14, 0, 0.14, 0.28, 0.42].map(x => box(0.06, 0.34, 0.03, x, 0.9, -1.83, DARK)), ...[-0.56, 0.56].map(x => at(drum(0.12, 0.06, 0, 0, 0, CREAM), x, 0.98, -1.84, Math.PI / 2)), box(1.75, 0.14, 0.12, 0, 0.52, -1.92, DARK),
    ...[-0.86, 0.86].flatMap(x => [box(0.34, 0.06, 1.05, x, 0.98, -1.15, OLIVE2), box(0.34, 0.06, 1, x, 0.98, 1.15, OLIVE2), box(0.06, 0.3, 0.95, x * 0.84, 0.72, -0.05, OLIVE), box(0.06, 0.42, 1.55, x * 0.86, 0.98, 1.0, OLIVE)]),
    box(1.44, 0.06, 2.4, 0, 0.66, 0.55, OLIVE2), box(1.5, 0.42, 0.06, 0, 0.98, 1.76, OLIVE), box(1.4, 0.26, 0.1, 0, 1.1, -0.52, OLIVE), // floor, tail, dashboard
    ...[-0.72, 0.72].map(x => tube([x, 1.15, -0.55], [x, 2.12, -0.42], 0.03, OLIVE2)), tube([-0.72, 1.2, -0.55], [0.72, 1.2, -0.55], 0.03, OLIVE2), tube([-0.72, 2.12, -0.42], [0.72, 2.12, -0.42], 0.03, OLIVE2),
    ...[-0.38, 0.38].flatMap(x => [box(0.5, 0.12, 0.5, x, 0.98, 0.32, KHAKI), box(0.5, 0.5, 0.1, x, 1.24, 0.6, KHAKI, 0.15)]), at(ring(0.19, 0.022, DARK, 6, 18), -0.4, 1.34, -0.28, -0.7), tube([-0.4, 1.34, -0.28], [-0.4, 1.1, -0.5], 0.02, DARK),
    ...[[-0.82, -1.15], [0.82, -1.15], [-0.82, 1.15], [0.82, 1.15]].flatMap(p => wheel(...p)), box(0.02, 0.3, 0.3, 0, 1.2, -1.1, CREAM, 0, 0, Math.PI / 2), // white patch on the bonnet
    at(drum(0.12, 0.5, 0, 0, 0, STEEL), 0, 1.0, 1.55, 0, 0, Math.PI / 2), tube([-0.4, 0.85, 1.65], [-0.2, 2.1, 2.05], 0.045, BRASS), tube([0.4, 0.85, 1.65], [0.2, 2.1, 2.05], 0.045, BRASS), tube([-0.2, 2.1, 2.05], [0.2, 2.1, 2.05], 0.045, BRASS), tube([0, 1.05, 1.55], [0, 2.1, 2.05], 0.015, DARK), // winch
  ];
  return mover(body);
}
export function makeBoat() {
  const row = (z, w, low, high) => { const p = []; for (let i = 0; i <= 8; i++) { const a = i / 8 * Math.PI; p.push([-Math.cos(a) * w, high - Math.sin(a) ** 0.6 * (high - low), z]); } return p; }, hull = (k, s) => { // open shell: outside and inside
    const rows = [[-3.0, 0.06, 0.45, 0.95], [-2.5, 0.55, 0.1, 0.85], [-1.6, 0.95, -0.25, 0.75], [0, 1.12, -0.35, 0.68], [1.6, 1.08, -0.3, 0.7], [2.6, 0.95, -0.15, 0.75]].map(([z, w, l, h]) => row(z * k, w * k, l + (1 - k) * 0.6, h)), pos = [];
    for (let i = 1; i < rows.length; i++) for (let j = 0; j < 8; j++) { const a = rows[i - 1][j], b = rows[i - 1][j + 1], c = rows[i][j], d = rows[i][j + 1]; pos.push(...(s ? [a, b, c, b, d, c] : [a, c, b, b, c, d]).flat()); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); return g;
  };
  return mover([paint(hull(1, false), 0x3f6f8a), paint(hull(0.95, true), CREAM), box(1.9, 0.95, 0.1, 0, 0.27, 2.58, 0x3f6f8a), box(1.9, 0.07, 4.4, 0, 0.08, 0.3, WOOD), ...[-1.1, 1.1].map(x => box(0.12, 0.08, 3.4, x, 0.74, 0.6, DARKWOOD)), tube([-1.05, 0.78, -1.3], [-0.1, 0.96, -2.95], 0.05, DARKWOOD), tube([1.05, 0.78, -1.3], [0.1, 0.96, -2.95], 0.05, DARKWOOD),
    box(1.3, 0.85, 0.45, 0, 0.5, -0.45, WOOD), box(1.4, 0.06, 0.55, 0, 0.95, -0.45, DARKWOOD), at(ring(0.2, 0.025, DARK, 6, 18), 0, 1.12, -0.14, -0.6), tube([0, 1.12, -0.14], [0, 0.95, -0.4], 0.025, STEEL), ...[-0.6, 0.6].map(x => tube([x, 0.95, -0.6], [x, 1.5, -0.7], 0.025, STEEL)), tube([-0.6, 1.5, -0.7], [0.6, 1.5, -0.7], 0.025, STEEL),
    box(1.8, 0.08, 0.4, 0, 0.42, 0.95, WOOD), box(0.7, 0.5, 0.6, 0, 0.35, 2.05, STEEL), drum(0.07, 0.5, 0.2, 0.8, 2.05, DARK, 8), at(ring(0.27, 0.07, 0xe8662c, 8, 16), 0.85, 0.55, 1.5, 0, 0.9, 0)]);
}
export function makeRaft() {
  return mover([paint(new THREE.TorusGeometry(1.05, 0.27, 12, 28).rotateX(Math.PI / 2).scale(1, 1, 1.35).translate(0, 0.27, 0), 0xe8662c), paint(new THREE.CylinderGeometry(1, 1, 0.08, 28).scale(1, 1, 1.35).translate(0, 0.14, 0), 0x4b4f4c),
    box(1.7, 0.12, 0.3, 0, 0.38, 0.2, 0xf2c14a), tube([-0.6, 0.6, -0.9], [0.8, 0.5, 1.1], 0.03, WOOD), box(0.2, 0.03, 0.5, 0.86, 0.5, 1.2, WOOD, 0, 0.6)], { smooth: true });
}
// The open parachute. Its middle hangs over the player's shoulders, and it faces -z.
export function makeCanopy() {
  const N = 16, rows = 5, R = 3.7, colours = [0xe8662c, 0xfaf4e4], pos = [], col = [], c = new THREE.Color(), rim = [], point = (i, j) => { const a = i / N * Math.PI * 2, b = j / rows * 1.32, puff = 1 + 0.05 * (i % 2) * Math.sin(b), r = Math.sin(b) * R * puff; return [Math.cos(a) * r, 2.9 + Math.cos(b) * 2.7, Math.sin(a) * r * 0.86 - 0.7]; };
  for (let i = 0; i < N * 2; i++) for (let j = 0; j < rows; j++) { const p = (k, q) => { const o = k % 2 ? 1 : 0, v = point(k / 2, q); return o ? [v[0] * 1.05, v[1] + 0.06 * q / rows, (v[2] + 0.7) * 1.05 - 0.7] : v; }; const A = p(i, j), B = p(i + 1, j), C = p(i, j + 1), D = p(i + 1, j + 1); c.set(colours[Math.floor(i / 2) % 2]); for (const v of [A, B, C, B, D, C]) { pos.push(...v); col.push(c.r, c.g, c.b); } if (j === rows - 1 && i % 2 === 0) rim.push(C); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals(); const m = new THREE.Group(), cloth = new THREE.Mesh(g, solid({ side: THREE.DoubleSide, flatShading: false })); cloth.castShadow = true; m.add(cloth);
  const lines = mover([...rim.map(v => tube(v, [v[0] > 0 ? 0.34 : -0.34, 0.5, -0.12], 0.012, 0xf3ead2, 4)), ...[-0.34, 0.34].map(x => tube([x, 0.52, -0.12], [x * 0.8, -0.5, 0.05], 0.03, 0x59633a, 6))]); m.add(lines); m.cloth = cloth; m.lines = lines; return m;
}
export function makeCart() {
  const side = [-0.62, 0.62].map(x => box(0.08, 0.7, 1.7, x, 0.95, 0, DARKWOOD, 0, 0, -x * 0.25)), ends = [-0.85, 0.85].map(z => box(1.25, 0.7, 0.08, 0, 0.95, z, DARKWOOD, z * 0.18));
  return mover([...side, ...ends, box(1.1, 0.08, 1.6, 0, 0.62, 0, DARKWOOD), box(1.2, 0.12, 1.9, 0, 0.45, 0, STEEL), ...[-0.62, 0.62].flatMap(x => [box(0.1, 0.06, 1.8, x * 1.13, 1.3, 0, STEEL), ...[-0.55, 0.55].map(z => at(drum(0.27, 0.1, 0, 0, 0, STEEL), x * 0.78, 0.28, z, 0, 0, Math.PI / 2))]), tube([-0.45, 1.15, 0.95], [-0.45, 1.25, 1.15], 0.04, STEEL), tube([0.45, 1.15, 0.95], [0.45, 1.25, 1.15], 0.04, STEEL), tube([-0.45, 1.25, 1.15], [0.45, 1.25, 1.15], 0.04, STEEL), ...[[0.2, 1.0, 0.3], [-0.2, 0.95, -0.3], [0.1, 0.95, -0.5]].map(p => at(paint(new THREE.IcosahedronGeometry(0.3, 0), 0x8d7c6c), ...p))]);
}
export const makeLever = (col = RED, h = 0.9) => { const arm = mover([tube([0, 0, 0], [0, h, 0], 0.035, STEEL), ball(0.09, 0, h, 0, col)]); return arm; };
const gunParts = () => [tube([0, 0, 0.2], [0, 0, -1.25], 0.05, DARK, 10), at(drum(0.085, 0.7, 0, 0, 0, STEEL), 0, 0, -0.6, Math.PI / 2), box(0.15, 0.2, 0.6, 0, 0, 0.25, DARK), box(0.24, 0.22, 0.22, 0.2, 0.02, 0.2, OLIVE), tube([-0.12, -0.02, 0.55], [-0.12, 0.12, 0.68], 0.025, WOOD), tube([0.12, -0.02, 0.55], [0.12, 0.12, 0.68], 0.025, WOOD), box(0.03, 0.09, 0.03, 0, 0.12, -1.15, DARK), box(0.03, 0.07, 0.03, 0, 0.12, 0.1, DARK)];
export function makeGun() {
  const gun = mover(gunParts()), flash = new THREE.Mesh(merge([at(paint(new THREE.ConeGeometry(0.16, 0.6, 6), 0xffe08a), 0, 0, -1.6, -Math.PI / 2), at(paint(new THREE.IcosahedronGeometry(0.16, 0), 0xfff6d0), 0, 0, -1.35)]), new THREE.MeshBasicMaterial({ vertexColors: true })); flash.visible = false; gun.add(flash); gun.flash = flash; return gun;
}

// ---- things to pick up ----
export const gemShape = (r = 0.12) => new THREE.CylinderGeometry(r * 0.62, r, r * 0.45, 8).translate(0, r * 0.22, 0);
const gem = (r = 0.13) => { const g = merge([paint(gemShape(r).translate(0, r * 0.75, 0), 0xd8f6ff), paint(new THREE.ConeGeometry(r, r * 0.75, 8).rotateX(Math.PI).translate(0, r * 0.375, 0), 0xb6e6f5)]); return g; };
const centred = (name, dx, dy, dz) => merge(planePieces().pieces[name]).translate(dx, dy, dz);
const pack = () => [box(0.42, 0.5, 0.22, 0, 0.27, 0, 0x6f7a48), box(0.36, 0.42, 0.06, 0, 0.27, -0.13, 0x59633a), box(0.44, 0.04, 0.24, 0, 0.18, 0, CREAM), box(0.44, 0.04, 0.24, 0, 0.38, 0, CREAM), ...[-0.12, 0.12].map(x => tube([x, 0.48, 0.1], [x * 1.3, 0.06, 0.16], 0.022, CREAM)), at(ring(0.05, 0.012, RED, 6, 12), 0.24, 0.34, 0.02, 0, Math.PI / 2)];
const circuit = icon => () => [box(0.36, 0.025, 0.36, 0, 0.0125, 0, 0x2f7d4f), box(0.3, 0.03, 0.03, 0, 0.015, 0.185, BRASS), box(0.36, 0.006, 0.02, 0, 0.027, -0.15, BRASS), ...[-0.13, -0.045, 0.045, 0.13].map((x, i) => box(0.05, 0.03, 0.035, x, 0.035, 0.135, i % 2 ? DARK : RED)), ...[-1, 1].map(k => drum(0.018, 0.05, k * 0.15, 0.05, -0.12, STEEL, 8)), ...icon.map(g => g.translate(0, 0.031, -0.02))];
const LEATHER = 0x7a4a2c, gold = () => [[0, 0, 0], [0.24, 0, 0.02], [0.12, 0.13, 0]].map(([x, y, z], i) => { const g = new THREE.CylinderGeometry(0.1, 0.15, 0.13, 4, 1).rotateY(Math.PI / 4).scale(1, 1, 2.2).translate(x - 0.12, y + 0.065, z); return paint(g, i % 2 ? 0xf2b81e : 0xffcf3f); });
export const ITEM = {
  circuit0: circuit([at(ring(0.05, 0.011, CREAM, 6, 16), -0.03, 0, 0, Math.PI / 2), ...[-0.5, 0, 0.5].map(a => box(0.06, 0.012, 0.016, 0.075 * Math.cos(a) + 0.01, 0, 0.13 * Math.sin(a), CREAM, 0, -a))]),
  circuit1: circuit([at(ring(0.085, 0.012, CREAM, 6, 20), 0, 0, 0, Math.PI / 2), drum(0.024, 0.02, 0, 0, 0, CREAM, 10), ...[0, 1, 2].map(i => at(box(0.085, 0.012, 0.016, 0.042, 0, 0, CREAM), 0, 0, 0, 0, i * 2.094 - 0.52))]),
  circuit2: circuit([drum(0.026, 0.024, 0, 0, 0, CREAM, 10), ...[0, 1, 2].map(i => at(paint(new THREE.CylinderGeometry(0.034, 0.034, 0.012, 14).scale(1, 1, 1.75).translate(0, 0, -0.062), CREAM), 0, 0, 0, 0, i * 2.094))]),
  chute1: pack, chute2: pack, chute3: pack,
  key: () => [at(ring(0.06, 0.016, BRASS, 6, 12), 0, 0.16, 0), box(0.03, 0.16, 0.02, 0, 0.03, 0, BRASS), box(0.07, 0.025, 0.02, 0.03, -0.03, 0, BRASS), box(0.1, 0.13, 0.03, 0.02, 0.27, 0, RED)],
  compass: () => [drum(0.17, 0.06, 0, 0.03, 0, BRASS, 20), drum(0.145, 0.012, 0, 0.062, 0, CREAM, 20), at(ring(0.155, 0.018, BRASS, 6, 24), 0, 0.064, 0, Math.PI / 2), at(paint(new THREE.ConeGeometry(0.024, 0.11, 4), RED), 0, 0.078, -0.055, -Math.PI / 2), at(paint(new THREE.ConeGeometry(0.024, 0.11, 4), DARK), 0, 0.078, 0.055, Math.PI / 2), drum(0.018, 0.03, 0, 0.08, 0, BRASS, 8), at(ring(0.045, 0.012, BRASS, 6, 12), 0, 0.035, -0.215, Math.PI / 2)],
  plug: () => [drum(0.05, 0.12, 0, 0.12, 0, CREAM, 8), drum(0.07, 0.06, 0, 0.06, 0, STEEL, 6), drum(0.02, 0.07, 0, 0.21, 0, STEEL, 6), drum(0.035, 0.05, 0, 0.02, 0, STEEL, 8)],
  poem: () => [box(0.34, 0.16, 0.24, 0, 0.08, 0, RED), box(0.36, 0.04, 0.26, 0, 0.16, 0, BRASS), box(0.2, 0.01, 0.14, 0.02, 0.185, 0, CREAM, 0, 0.2)],
  lantern: () => [drum(0.11, 0.05, 0, 0.025, 0, DARK), drum(0.085, 0.18, 0, 0.14, 0, 0xffd98a, 10), drum(0.11, 0.05, 0, 0.255, 0, DARK, 12, 0.05), at(ring(0.1, 0.012, DARK, 5, 14), 0, 0.33, 0)],
  cavemap: () => [box(0.34, 0.012, 0.26, 0, 0.02, 0, 0xd9c08a), box(0.17, 0.012, 0.25, -0.06, 0.035, 0.01, 0xe6d3a0, 0, 0.12), box(0.05, 0.006, 0.012, 0.09, 0.03, 0.04, RED, 0, 0.8), box(0.05, 0.006, 0.012, 0.09, 0.03, 0.04, RED, 0, -0.8)],
  giant: () => [paint(new THREE.CylinderGeometry(0.25, 0.42, 0.2, 8).translate(0, 0.66, 0), 0xe9fcff), paint(new THREE.CylinderGeometry(0.42, 0.42, 0.05, 8).translate(0, 0.535, 0), 0xffffff), paint(new THREE.CylinderGeometry(0.42, 0.2, 0.29, 8).rotateY(Math.PI / 8).translate(0, 0.365, 0), 0xbdeafa), paint(new THREE.ConeGeometry(0.21, 0.22, 8).rotateX(Math.PI).rotateY(Math.PI / 8).translate(0, 0.11, 0), 0x9adcf2)],
  mgun: () => gunParts().map(g => g.translate(0, 0.2, 0.3)),
  battery: () => [box(0.5, 0.34, 0.3, 0, 0.17, 0, DARK), box(0.52, 0.05, 0.32, 0, 0.34, 0, 0x4a5052), drum(0.04, 0.08, -0.16, 0.4, 0, RED, 8), drum(0.04, 0.08, 0.16, 0.4, 0, STEEL, 8), box(0.3, 0.14, 0.31, 0, 0.17, 0, BRASS)],
  fuel: () => [box(0.36, 0.46, 0.18, 0, 0.23, 0, RED), box(0.3, 0.06, 0.12, 0, 0.49, 0, RED), box(0.06, 0.05, 0.05, 0.12, 0.54, 0, DARK), ...[-0.08, 0, 0.08].map(x => box(0.025, 0.05, 0.16, x, 0.55, 0, RED)), tube([-0.13, 0.1, -0.095], [0.13, 0.36, -0.095], 0.012, 0x8a231b), tube([0.13, 0.1, -0.095], [-0.13, 0.36, -0.095], 0.012, 0x8a231b)],
  propeller: () => [at(centred('propeller', 0, -1.9, 3.92), 0, 0.16, 0, Math.PI / 2).scale(0.8, 0.8, 0.8)],
  door: () => [at(centred('cockpit door/window', 0.73, -1.9, 0.18), 0, 0.04, 0, 0, 0, Math.PI / 2)],
  radiator: () => [centred('radiator', 0, -0.9, 2.5), ...[-0.2, -0.1, 0, 0.1, 0.2].map(x => box(0.03, 0.34, 0.02, x, 0.27, -0.72, DARK))],
  engine: () => [centred('engine', 0, -1.28, 2.85)],
  wing: () => [at(centred('left wing', 3.6, -3.3, 0.15), 0, 0.3, 0, 0, Math.PI / 2, 0).scale(0.82, 0.82, 0.82)],
  wheels: wheelPair, bikemotor: motorParts, bikekey: keyParts,
  grapple: () => [merge(clawParts()).scale(0.75, 0.75, 0.75).translate(0, 0.32, 0.9)],
  gold1: gold, gold2: gold, gold3: gold,
  pickaxe: () => [tube([0, 0.06, -0.55], [0, 0.06, 0.5], 0.03, WOOD, 8), at(paint(new THREE.ConeGeometry(0.045, 0.42, 6), STEEL), 0.22, 0.06, 0.45, 0, 0.18, -Math.PI / 2), at(paint(new THREE.ConeGeometry(0.045, 0.42, 6), STEEL), -0.22, 0.06, 0.45, 0, -0.18, Math.PI / 2), box(0.12, 0.1, 0.1, 0, 0.06, 0.48, STEEL)],
  divesuit: () => [ball(0.24, 0, 1.02, 0, BRASS, 16, 12), drum(0.27, 0.08, 0, 0.8, 0, BRASS, 16), at(drum(0.13, 0.06, 0, 0, 0, DARK, 14), 0, 1.04, -0.22, Math.PI / 2), at(ring(0.13, 0.022, 0xf2d27a, 6, 16), 0, 1.04, -0.25), ...[-1, 1].map(s => at(drum(0.07, 0.05, 0, 0, 0, DARK, 10), s * 0.23, 1.04, 0, 0, 0, Math.PI / 2)), loft([[-0.17, 0.52, 0.2, 0.24], [0, 0.52, 0.27, 0.27], [0.17, 0.52, 0.2, 0.24]], 12, 0xc2a86a), ...[-1, 1].flatMap(s => [tube([s * 0.24, 0.68, 0], [s * 0.38, 0.3, -0.06], 0.075, 0xc2a86a, 8), ball(0.08, s * 0.39, 0.26, -0.07, LEATHER, 8, 6), box(0.17, 0.3, 0.2, s * 0.12, 0.2, 0, 0xc2a86a), box(0.18, 0.09, 0.32, s * 0.12, 0.045, -0.05, STEEL)])],
  bell: () => [paint(new THREE.LatheGeometry([[0.02, 0.62], [0.14, 0.6], [0.2, 0.48], [0.23, 0.24], [0.34, 0.06], [0.36, 0.02], [0.3, 0.03]].map(p => new THREE.Vector2(...p)), 18), BRASS), ball(0.07, 0, 0.07, 0, DARK, 8, 6), at(ring(0.08, 0.024, BRASS, 6, 14), 0, 0.69, 0), at(ring(0.235, 0.012, 0xf2d27a, 6, 20), 0, 0.26, 0, Math.PI / 2)],
  planks: () => [0, 1, 2].flatMap(i => [0, 1, 2].map(j => box(0.42, 0.09, 4.2, -0.45 + j * 0.45, 0.05 + i * 0.11, (i * 5 + j * 3) % 4 * 0.08, i % 2 ^ j % 2 ? 0xc39a63 : WOOD))),
};
for (const k of ['diamond1', 'diamond2', 'gem1', 'gem2', 'gem3', 'gem4']) ITEM[k] = () => [gem()];
export function makeItem(id) {
  const m = mover(ITEM[id](), { smooth: id === 'engine' });
  if (/^(diamond|gem|giant)/.test(id)) { m.gem = true; m.material.emissive.set(0x4a8a9a); m.material.emissiveIntensity = 1; }
  if (id === 'lantern') m.lamp = true; return m;
}
// ---- the beach ball: six coloured stripes. The first colour changes from ball to ball ----
export function ballShape(sides = 18, rows = 10) {
  const g = new THREE.SphereGeometry(0.42, sides, rows).toNonIndexed(), p = g.attributes.position, c = new Float32Array(p.count * 3), t = new Float32Array(p.count);
  for (let i = 0; i < p.count; i += 3) { const x = (p.getX(i) + p.getX(i + 1) + p.getX(i + 2)) / 3, z = (p.getZ(i) + p.getZ(i + 1) + p.getZ(i + 2)) / 3, y = (p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3, a = Math.floor((Math.atan2(z, x) + Math.PI) / (Math.PI / 3)); for (let k = i; k < i + 3; k++) { c.set([1, 1, 1], k * 3); t[k] = a % 2 && Math.abs(y) < 0.39 ? 1 : 0; } }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.setAttribute('band', new THREE.BufferAttribute(t, 1)); return g;
}
export const BALL_COLOURS = [0xe8402c, 0x2f7fd0, 0xf2b01e, 0x2fa15a, 0xf0609a, 0xe8662c];
export function ballMaterial(instanced) { // white and one other colour, given by the instance
  const m = solid({ flatShading: false }), old = m.onBeforeCompile; m.tone = { value: new THREE.Color(BALL_COLOURS[0]) }; m.onBeforeCompile = s => { old(s); s.uniforms.tone = m.tone;
    s.vertexShader = 'attribute float band;varying float vBand;' + (instanced ? 'attribute vec3 tone;varying vec3 vTone;' : '') + '\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\nvBand=band;${instanced ? 'vTone=tone;' : ''}`);
    s.fragmentShader = 'varying float vBand;' + (instanced ? 'varying vec3 vTone;' : 'uniform vec3 tone;') + '\n' + s.fragmentShader.replace('#include <color_fragment>', `diffuseColor.rgb=mix(vec3(.95),${instanced ? 'vTone' : 'tone'},step(.5,vBand));`); };
  m.customProgramCacheKey = () => 'ball' + !!instanced; return m;
}
