// Spoilers! The creatures and odd things of the far islands, made in code. Heads face -z, except gnomes and tents, which face +z.
import * as THREE from 'three';
import { noise, rng } from '../world/maths.js';
import { at, ball, box, drum, merge, paint, ring, tube } from './geometry.js';
import { solid } from './materials.js';
import { moving } from './creatures.js';
import { glassFolk, glassItem } from './glass.js';

const DARK = 0x1b1a1c, WHITE = 0xfffaf0, IVORY = 0xf2e3bb, WOOD = 0x9c7b52, DARKWOOD = 0x6e5138, STEEL = 0x8f979a, RED = 0xc0392b, PINK = 0xf0808a, STRAW = 0xd9b45a;
const V = (x, y, z) => new THREE.Vector3(x, y, z), C = new THREE.Color();
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), mod = (n, k) => (((n | 0) % k) + k) % k;
let shared = null, soft = null, lights = null; // the materials
const mats = () => { if (!shared) { shared = solid(); soft = solid({ side: THREE.DoubleSide }); lights = new THREE.MeshBasicMaterial({ vertexColors: true }); } };
const mesh = (list, m = shared, shadow = true) => { const q = new THREE.Mesh(list.isBufferGeometry ? list : merge(list), m); q.castShadow = q.receiveShadow = shadow; return q; };
const node = (x = 0, y = 0, z = 0, ...kids) => { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.order = 'YXZ'; if (kids.length) g.add(...kids); return g; };
const kept = {}, keep = (key, make) => kept[key] || (kept[key] = make());

// ---- shapes ----
// Triangles from a list of points, three at a time, with a colour for each triangle.
function faces(tris, colours) {
  const pos = new Float32Array(tris.length * 9), col = new Float32Array(tris.length * 9);
  tris.forEach((t, i) => { C.set(Array.isArray(colours) ? colours[i] : colours); t.forEach((p, k) => { pos.set(p, i * 9 + k * 3); C.toArray(col, i * 9 + k * 3); }); });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.computeVertexNormals(); return g;
}
// A body, neck or tail: rings round a path of [x, y, z, half width, half height]. The underneath can be another colour.
function snake(path, col, { sides = 10, belly = null, low = -0.55, over = null, caps = true } = {}) {
  let last = null; const P = path.map(p => V(p[0], p[1], p[2])), rings = path.map((p, i) => {
    const t = P[Math.min(i + 1, P.length - 1)].clone().sub(P[Math.max(i - 1, 0)]).normalize(), side = t.clone().cross(Math.abs(t.y) > 0.9995 ? V(0, 0, 1) : V(0, 1, 0)).normalize(); if (last && side.dot(last) < 0) side.negate(); last = side; const up = side.clone().cross(t);
    return Array.from({ length: sides }, (_, k) => { const a = (k + 0.5) / sides * Math.PI * 2; return P[i].clone().addScaledVector(side, Math.cos(a) * p[3]).addScaledVector(up, Math.sin(a) * (p[4] ?? p[3])).toArray(); });
  }), tris = [], cols = [];
  for (let i = 1; i < rings.length; i++) for (let k = 0; k < sides; k++) { const j = (k + 1) % sides, h = Math.sin((k + 1) / sides * Math.PI * 2), c = belly !== null && h < low ? belly : over !== null && h > 0.7 ? over : col; tris.push([rings[i - 1][k], rings[i][k], rings[i - 1][j]], [rings[i - 1][j], rings[i][k], rings[i][j]]); cols.push(c, c); }
  if (caps) for (const [r, p, end] of [[rings[0], P[0], false], [rings.at(-1), P.at(-1), true]]) for (let k = 0; k < sides; k++) { const j = (k + 1) % sides; tris.push(end ? [p.toArray(), r[j], r[k]] : [p.toArray(), r[k], r[j]]); cols.push(col); }
  return faces(tris, cols);
}
const oval = (rx, ry, rz, x, y, z, col, w = 12, h = 9) => paint(new THREE.SphereGeometry(1, w, h).scale(rx, ry, rz).translate(x, y, z), col);
const cone = (r, h, x, y, z, col, rx = 0, ry = 0, rz = 0, sides = 8) => at(paint(new THREE.ConeGeometry(r, h, sides).translate(0, h / 2, 0), col), x, y, z, rx, ry, rz); // stands on its base, then tipped
const lump = (r, x, y, z, col, sx = 1, sy = 1, sz = 1, turn = 0) => paint(new THREE.DodecahedronGeometry(r).rotateY(turn).rotateZ(turn * 0.7).scale(sx, sy, sz).translate(x, y, z), col);
const flat = (pts, col) => faces(pts.slice(2).map((p, i) => [pts[0], pts[i + 1], p]), col); // a fan, one side only: draw it with the two-sided material
const spikes = (path, n, size, col, lift = 0.9) => Array.from({ length: n }, (_, i) => { const f = i / (n - 1) * (path.length - 1), k = Math.min(path.length - 2, Math.floor(f)), u = f - k, m = j => path[k][j] * (1 - u) + path[k + 1][j] * u, s = size * (1 - 0.45 * Math.abs(i / (n - 1) - 0.4)); return cone(s * 0.45, s, m(0), m(1) + ((path[k][4] ?? path[k][3]) * (1 - u) + (path[k + 1][4] ?? path[k + 1][3]) * u) * lift, m(2), col, 0.45, 0, 0, 4); });
// A big friendly eye looking along -z (or +z when f = -1), with a glint.
const eye = (x, y, z, r, iris = 0x6b3b16, f = 1) => [ball(r, x, y, z, WHITE, 12, 9), ball(r * 0.66, x * 0.985, y, z - r * 0.5 * f, iris, 10, 8), ball(r * 0.4, x * 0.98, y, z - r * 0.85 * f, DARK, 8, 6), ball(r * 0.17, x * 0.98 + r * 0.22, y + r * 0.28, z - r * 1.17 * f, 0xffffff, 6, 5)];

// ---- dragons ----
const SKIN = { big: [0x55975a, 0xffe4a0, 0xdd7038, 0x3f7d4a], flyer: [0x55975a, 0xffe4a0, 0xdd7038, 0x3f7d4a] };
// A head with its neck joint at the origin, about 2.4 long. The jaw and the eyelids are separate.
function dragonHead([G, B, W, D]) {
  const top = [oval(0.72, 0.62, 0.78, 0, 0.18, -0.35, G), snake([[0, 0.1, -0.6, 0.58, 0.42], [0, 0.05, -1.3, 0.45, 0.33], [0, 0.04, -1.9, 0.4, 0.29], [0, 0.02, -2.15, 0.24, 0.18]], G, { sides: 10, belly: B, low: -0.6 }),
    oval(0.44, 0.16, 0.34, 0, 0.3, -1.82, G)];
  for (const s of [-1, 1]) top.push(oval(0.14, 0.13, 0.16, s * 0.2, 0.37, -1.96, G), ball(0.06, s * 0.2, 0.42, -2.08, DARK, 8, 6),
    ...eye(s * 0.4, 0.55, -0.82, 0.27), tube([s * 0.2, 0.86, -0.94], [s * 0.62, 0.9, -0.82], 0.055, D, 6),
    snake([[s * 0.36, 0.66, -0.2, 0.17], [s * 0.52, 1.12, 0.1, 0.11], [s * 0.6, 1.36, 0.55, 0.02]], IVORY, { sides: 6 }),
    flat([[s * 0.62, 0.38, -0.05], [s * 1.25, 0.72, 0.3], [s * 1.02, 0.36, 0.42], [s * 1.12, 0.05, 0.45], [s * 0.64, 0.08, 0.1]], W),
    cone(0.06, 0.17, s * 0.27, -0.14, -1.78, IVORY, Math.PI), oval(0.17, 0.12, 0.3, s * 0.5, -0.02, -0.75, PINK));
  top.push(cone(0.1, 0.3, 0, 0.74, -0.3, W, 0.5, 0, 0, 4), cone(0.11, 0.34, 0, 0.78, 0.05, W, 0.7, 0, 0, 4));
  const jaw = [snake([[0, 0, 0, 0.5, 0.17], [0, -0.05, -0.7, 0.4, 0.14], [0, -0.02, -1.45, 0.3, 0.12], [0, 0.02, -1.68, 0.14, 0.07]], B, { sides: 10 }), oval(0.25, 0.04, 0.65, 0, 0.11, -0.75, 0xb8404a)];
  const lids = []; for (const s of [-1, 1]) lids.push(oval(0.36, 0.36, 0.38, s * 0.4, 0.55, -0.85, G), box(0.34, 0.04, 0.05, s * 0.4, 0.47, -1.22, DARK));
  return { top, jaw, lids };
}
function headRig(skin) {
  const h = keep('head' + skin, () => { const q = dragonHead(SKIN[skin]); return { top: merge(q.top), jaw: merge(q.jaw), lids: merge(q.lids) }; });
  const g = node(), top = mesh(h.top, soft), jaw = node(0, -0.2, -0.45, mesh(h.jaw)), lids = mesh(h.lids, shared, false); lids.visible = false; g.add(top, jaw, lids); g.jaw = jaw; g.lids = lids; return g;
}
// One wing, lying out along +x (s = 1) or -x: an arm, long fingers and the skin between them. In two parts, so it can bend.
function wingParts(s, [G, , W, D]) {
  const P = (x, y, z) => [s * x, y, z], elbow = P(3.6, 0.35, -0.7), m = (a, b, c) => flat([a, b, c], W), lightW = 0xeb8a42;
  const sag = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - 0.1, (a[2] + b[2]) / 2 - 0.55];
  const i0 = P(0, -0.1, 2.0), i1 = P(1.9, 0, 1.75), i2 = P(3.6, 0.3, 2.5);
  const inner = [tube(P(0, 0, -0.2), elbow, 0.2, D, 7), ball(0.25, ...elbow, D, 8, 6), m(P(0, 0, -0.2), elbow, i1), m(P(0, 0, -0.2), i1, i0), m(elbow, i2, i1), cone(0.09, 0.45, ...elbow, IVORY, -1, 0, 0, 5)];
  const o = (x, y, z) => P(x - 3.6, y - 0.35, z + 0.7), root = [0, 0, 0], wrist = o(5.8, 0.55, -1.1), tips = [o(8.9, 0.4, -0.4), o(8, 0.15, 1.5), o(6.3, 0.05, 2.4), o(3.6, 0.3, 2.5)];
  const outer = [tube(root, wrist, 0.15, D, 7), ball(0.19, ...wrist, D, 8, 6), cone(0.09, 0.5, ...wrist, IVORY, -1.2, 0, 0, 5)];
  for (let i = 0; i < 3; i++) outer.push(tube(wrist, tips[i], 0.075, D, 5));
  for (let i = 0; i < 3; i++) { const a = tips[i], b = tips[i + 1], c = sag(a, b); outer.push(flat([wrist, a, c], i % 2 ? W : lightW), flat([wrist, c, b], i % 2 ? W : lightW)); }
  outer.push(m(root, wrist, tips[3]));
  return { inner, outer, elbow };
}
// The big dragon lying down, about 14 m long.
function bigDragon() {
  const skin = SKIN.big, [G, B, W, D] = skin, parts = keep('dragon', () => {
    const trunk = [[0, 1.25, 3.4, 0.75, 0.8], [0, 1.45, 2.4, 1.35, 1.3], [0, 1.45, 0.8, 1.45, 1.4], [0, 1.5, -0.8, 1.45, 1.45], [0, 1.6, -2.1, 1.15, 1.2], [0, 1.75, -2.9, 0.7, 0.75]];
    const body = [snake(trunk, G, { sides: 14, belly: B, low: -0.45 }), ...spikes(trunk, 9, 0.62, W)];
    for (const s of [-1, 1]) {
      body.push(oval(0.75, 1.05, 1.15, s * 1.25, 1.05, 2.2, G), snake([[s * 1.75, 0.6, 2.3, 0.42], [s * 1.9, 0.28, 1.2, 0.35, 0.28], [s * 1.95, 0.22, 0.3, 0.32, 0.24]], G), oval(0.45, 0.28, 0.6, s * 1.95, 0.22, 0, G),
        oval(0.6, 0.8, 0.7, s * 1.05, 1.15, -2.0, G), snake([[s * 1.3, 1.0, -2.1, 0.45], [s * 1.35, 0.32, -2.7, 0.36, 0.28], [s * 1.05, 0.25, -3.9, 0.3, 0.24]], G), oval(0.42, 0.28, 0.55, s * 1.0, 0.24, -4.15, G));
      for (const k of [-1, 0, 1]) body.push(cone(0.09, 0.3, s * 1.0 + k * 0.23, 0.17, -4.6, IVORY, -1.5, 0, 0, 5), cone(0.09, 0.3, s * 1.95 + k * 0.23, 0.15, -0.46, IVORY, -1.5, 0, 0, 5));
    }
    const wings = [-1, 1].map(s => { const w = wingParts(s, skin), inner = merge(w.inner), outer = merge(w.outer); return { inner, outer, elbow: w.elbow }; });
    const tailPath = [[0, 1.2, 3.1, 0.85, 0.8], [0.35, 0.8, 4.4, 0.62, 0.6], [1.3, 0.5, 5.4, 0.45], [2.55, 0.35, 5.7, 0.33]], tip = [[0, 0, 0, 0.33, 0.33], [1.1, -0.05, -0.35, 0.22], [1.8, -0.02, -1.25, 0.13], [1.95, 0, -2.0, 0.08]];
    body.push(snake(tailPath, G, { belly: B }), ...spikes(tailPath, 5, 0.4, W));
    const end = [snake(tip, G, { belly: B }), flat([[1.93, 0, -1.9], [2.6, 0.02, -2.4], [2.0, 0.05, -3.2], [1.4, 0.02, -2.35]], W), ...spikes(tip.slice(0, 3), 3, 0.24, W)];
    const neck = [snake([[0, -0.15, 0.2, 0.95, 0.95], [0, 0.55, -0.7, 0.68], [0, 1.25, -1.25, 0.56], [0, 1.65, -1.85, 0.5]], G, { sides: 12, belly: B }), ...spikes([[0, 0, 0.1, 0.9, 0.9], [0, 0.55, -0.7, 0.68, 0.68], [0, 1.25, -1.25, 0.56, 0.56], [0, 1.65, -1.85, 0.5, 0.5]], 6, 0.42, W)];
    return { body: merge(body), end: merge(end), neck: merge(neck), wings };
  });
  const root = node(), trunk = node(0, 0, 0, mesh(parts.body, soft)), tail = node(2.55, 0.35, 5.7, mesh(parts.end, soft)), neck = node(0, 1.9, -2.6, mesh(parts.neck)), head = headRig('big'); head.position.set(0, 1.65, -1.85); neck.add(head);
  parts.wings.forEach((w, i) => { const s = i ? 1 : -1, wing = node(s * 1.4, 2.4, -1.1, mesh(w.inner, soft), node(...w.elbow, mesh(w.outer, soft))); wing.scale.set(0.74, 0.74, 0.45); wing.rotation.set(1.8, -s * 1.3, 0); wing.children[1].rotation.set(0, -s * 0.3, 0); wing.children[1].scale.setScalar(0.6); trunk.add(wing); });
  root.add(trunk, tail, neck); Object.assign(root, { trunk, tail, neck, head, puff: 0, yawTo: 0, pitch: 0, roar: 0 }); return root;
}
// The same dragon in the air, with Luke on its back: the origin is the saddle.
export function makeFlyer() {
  mats(); const skin = SKIN.flyer, [G, B, W, D] = skin, g = node();
  const trunk = [[0, -1.15, 3, 0.45, 0.45], [0, -1.05, 2, 0.95, 0.85], [0, -1.15, 0.4, 1.05, 0.95], [0, -1.2, -1.1, 1.15, 1.0], [0, -1.1, -2.2, 0.8, 0.75]];
  const neck = [[0, -1.05, -1.9, 0.7, 0.68], [0, -0.85, -2.9, 0.5, 0.5], [0, -0.7, -3.8, 0.42, 0.42], [0, -0.5, -4.5, 0.4, 0.4]], tail = [[0, -1.1, 2.7, 0.55, 0.52], [0, -1.25, 4.4, 0.38], [0, -1.4, 6, 0.24], [0, -1.35, 7.6, 0.1]];
  const l = [snake(trunk, G, { sides: 14, belly: B, low: -0.45 }), snake(neck, G, { sides: 12, belly: B }), snake(tail, G, { belly: B }), ...spikes(neck, 6, 0.34, W), ...spikes(tail, 9, 0.38, W),
    flat([[0, -1.35, 7.4], [0.75, -1.3, 8], [0, -1.32, 9], [-0.75, -1.3, 8]], W),
    // saddle, blanket and a strap to hang on to
    oval(0.62, 0.14, 0.75, 0, -0.2, 0.3, RED), oval(0.45, 0.14, 0.5, 0, -0.14, 0.35, DARKWOOD), box(0.7, 0.3, 0.16, 0, -0.08, 0.86, DARKWOOD, -0.25),
    tube([-0.22, -0.2, -0.45], [-0.18, 0.12, -0.5], 0.04, DARKWOOD), tube([0.22, -0.2, -0.45], [0.18, 0.12, -0.5], 0.04, DARKWOOD), tube([-0.19, 0.12, -0.5], [0.19, 0.12, -0.5], 0.055, IVORY, 8)];
  for (const s of [-1, 1]) l.push(oval(0.5, 0.6, 0.75, s * 0.85, -1.5, 1.6, G), snake([[s * 0.95, -1.8, 1.6, 0.26], [s * 0.9, -2.0, 2.6, 0.2], [s * 0.85, -1.95, 3.2, 0.17]], G), snake([[s * 0.8, -1.6, -1.2, 0.28], [s * 0.85, -2.1, -0.7, 0.2], [s * 0.8, -2.15, -0.2, 0.16]], G));
  const head = headRig('flyer'); head.position.set(0, -0.5, -4.45); head.scale.setScalar(0.82); g.add(mesh(l, soft), head);
  const wings = [-1, 1].map(s => { const w = wingParts(s, skin), inner = node(s * 0.7, -0.75, -0.9, mesh(w.inner, soft)), outer = node(...w.elbow, mesh(w.outer, soft)); inner.add(outer); inner.scale.setScalar(0.94); g.add(inner); return { s, inner, outer }; });
  g.flap = time => { for (const { s, inner, outer } of wings) { inner.rotation.z = s * (0.06 + 0.36 * Math.sin(time * 2.3)); outer.rotation.z = s * 0.34 * Math.sin(time * 2.3 - 1.1); } head.position.y = -0.5 + Math.sin(time * 2.3 + 2) * 0.07; head.lids.visible = time % 4.7 < 0.13; };
  g.flap(0); return g;
}

// ---- babies and eggs ----
const BABY = [[0x6fbf6a, 0xf6dd96, 0xf08a3c], [0x5aa8d8, 0xfbe7bd, 0xf2b63c], [0xe8804a, 0xfbe0a8, 0xc94f4f], [0xa985d0, 0xf7dcc4, 0xe86a92]];
function babyShape(n) {
  const [G, B, W] = BABY[n], body = [oval(0.24, 0.26, 0.25, 0, 0.32, 0.02, G), oval(0.17, 0.21, 0.1, 0, 0.3, -0.18, B), oval(0.28, 0.25, 0.26, 0, 0.66, -0.08, G), oval(0.16, 0.12, 0.15, 0, 0.59, -0.3, G),
    oval(0.1, 0.02, 0.05, 0, 0.53, -0.4, 0xb8404a), snake([[0, 0.28, 0.2, 0.13], [0, 0.12, 0.45, 0.08], [0.14, 0.08, 0.62, 0.04]], G, { sides: 7 }), flat([[0.12, 0.08, 0.6], [0.24, 0.1, 0.66], [0.2, 0.12, 0.78], [0.1, 0.1, 0.68]], W)];
  for (const s of [-1, 1]) body.push(oval(0.1, 0.09, 0.15, s * 0.15, 0.08, -0.08, G), oval(0.07, 0.11, 0.07, s * 0.2, 0.34, -0.17, G), ...eye(s * 0.12, 0.72, -0.27, 0.095), oval(0.055, 0.04, 0.03, s * 0.2, 0.61, -0.29, PINK), ball(0.018, s * 0.05, 0.62, -0.445, DARK, 6, 4),
    cone(0.045, 0.15, s * 0.13, 0.86, -0.02, IVORY, 0.4, 0, -s * 0.4, 6), flat([[s * 0.24, 0.72, -0.04], [s * 0.44, 0.84, 0.04], [s * 0.33, 0.66, 0.07]], W));
  body.push(...[0, 1, 2].map(i => cone(0.04, 0.1, 0, 0.9 - i * 0.14 - i * i * 0.03, 0.04 + i * 0.13, W, 0.5 + i * 0.3, 0, 0, 4)));
  const wing = s => merge([tube([0, 0, 0], [s * 0.34, 0.2, 0.08], 0.022, G, 5), flat([[0, 0, 0], [s * 0.34, 0.2, 0.08], [s * 0.36, -0.02, 0.14], [s * 0.24, 0.02, 0.14], [s * 0.18, -0.1, 0.16], [s * 0.08, -0.04, 0.12]], W)]);
  return { body: merge(body), wings: [wing(-1), wing(1)] };
}
function egg(r, tall, n) { // speckled, standing on y = 0
  const [base, spot] = [[0xf1e6c8, 0x8a6a3c], [0xcfe3d0, 0x4f8f6a], [0xf2d3b8, 0xc0603c], [0xd7dcf0, 0x6a6ab0]][mod(n, 4)];
  const g = new THREE.IcosahedronGeometry(1, 5), p = g.attributes.position, R = rng(mod(n, 4) * 13 + 5), col = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i += 3) { const u = R(); C.set(u < 0.13 ? spot : base).multiplyScalar(0.95 + R() * 0.08); for (let k = 0; k < 3; k++) C.toArray(col, (i + k) * 3); }
  for (let i = 0; i < p.count; i++) { const y = p.getY(i), w = r * (1 - 0.14 * y); p.setXYZ(i, p.getX(i) * w, (y + 1) * tall / 2, p.getZ(i) * w); }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.deleteAttribute('uv'); g.computeVertexNormals(); return g;
}

// ---- the garden gnome: 0.9 high, faces +z ----
const HATS = [0xd23b2e, 0x2f6fd0, 0x2f9a52, 0xe0a526, 0x8a4fb8];
function gnomeShape(n) {
  const hat = HATS[n], coat = HATS[(n + 2) % 5], l = [drum(0.19, 0.3, 0, 0.23, 0, coat, 10, 0.12), drum(0.175, 0.06, 0, 0.2, 0, DARK, 10, 0.165), box(0.07, 0.06, 0.02, 0, 0.2, 0.175, 0xf2c14a),
    ball(0.13, 0, 0.47, 0.01, 0xf2b78f, 10, 8), ball(0.045, 0, 0.47, 0.15, 0xee9a80, 8, 6), cone(0.13, 0.27, 0, 0.43, 0.1, WHITE, Math.PI - 0.28), oval(0.075, 0.03, 0.035, -0.055, 0.425, 0.14, WHITE), oval(0.075, 0.03, 0.035, 0.055, 0.425, 0.14, WHITE),
    drum(0.17, 0.03, 0, 0.56, -0.005, hat, 12), cone(0.145, 0.34, 0, 0.565, -0.015, hat, -0.16)];
  for (const s of [-1, 1]) l.push(oval(0.075, 0.055, 0.11, s * 0.085, 0.045, 0.045, DARKWOOD), box(0.07, 0.07, 0.07, s * 0.075, 0.09, 0, 0x4a5568), tube([s * 0.13, 0.36, 0], [s * 0.21, 0.22, 0.05], 0.045, coat, 6), ball(0.045, s * 0.215, 0.205, 0.055, 0xf2b78f, 7, 5),
    ball(0.02, s * 0.05, 0.505, 0.125, DARK, 7, 5), ball(0.03, s * 0.085, 0.455, 0.105, PINK, 7, 5));
  return merge(l);
}

// ---- camp, plane and island things ----
function tentShape(n) { // opening faces +z
  const c = [0xcdb88a, 0x9aa070, 0xb98a68][n], c2 = [0xb7a276, 0x858c60, 0xa47656][n], w = 1.35, h = 1.85, d = 1.5, y = -0.15, A = [-w, y, -d], B2 = [w, y, -d], Dd = [-w, y, d], E = [w, y, d], T = [0, h, d], U = [0, h, -d];
  return merge([flat([A, U, T, Dd], c), flat([B2, E, T, U], c2), flat([A, B2, U], c2), flat([Dd, T, [-0.45, y, d + 0.02]], c), flat([E, [0.45, y, d + 0.02], T], c), flat([[-0.45, y, d], T, [-0.9, 0.1, d + 0.35]], c2), flat([[0.45, y, d], [0.9, 0.1, d + 0.35], T], c2),
    flat([[-1.2, 0.02, -1.4], [1.2, 0.02, -1.4], [1.2, 0.02, 1.4], [-1.2, 0.02, 1.4]], 0x6a5a44), tube([0, y, d], [0, h + 0.18, d], 0.04, DARKWOOD), tube([0, h, -d], [0, h, d], 0.035, DARKWOOD),
    tube([0, h, d], [0, 0, d + 1.1], 0.012, IVORY, 4), tube([0, h, -d], [0, 0, -d - 1.1], 0.012, IVORY, 4), box(0.3, 0.02, 0.45, -w * 0.52, 0.95, 0.2, c2, 0, 0, Math.atan2(h, w))]);
}
function fireShape() {
  const l = []; for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283; l.push(lump(0.17, Math.cos(a) * 0.62, 0.07, Math.sin(a) * 0.62, i % 2 ? 0x8a8378 : 0x6f685f, 1.1, 0.75, 1, i)); }
  for (let i = 0; i < 4; i++) { const a = i * 1.6; l.push(tube([Math.cos(a) * 0.45, 0.04, Math.sin(a) * 0.45], [-Math.cos(a) * 0.12, 0.28, -Math.sin(a) * 0.12], 0.07, i % 2 ? DARKWOOD : 0x3c2c22, 6)); }
  return merge(l);
}
const flames = () => keep('flames', () => [[0.3, 0.85, 0xf0641e, 0, 0], [0.2, 0.65, 0xffa326, 0.13, 0.07], [0.12, 0.45, 0xffe566, -0.1, 0.12]].map(([r, h, c, x, z]) => paint(new THREE.ConeGeometry(r, h, 6).translate(0, h / 2, 0), c).translate(x, 0, z)));
function flagShape(red) { // hangs from the top of a pole at the origin, out along +x
  const W = 1.5, H = 0.9, nx = 9, ny = 6, tris = [], cols = [], back = red ? RED : 0x2f64b0, mark = red ? 0xf2c14a : WHITE, P = (i, j) => [0.08 + i / nx * W, -0.05 - j / ny * H, 0];
  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const c = (red ? j === 2 || j === 3 : Math.abs(i - 4) + Math.abs(j - 2.5) < 2.6) ? mark : back; tris.push([P(i, j), P(i, j + 1), P(i + 1, j)], [P(i + 1, j), P(i, j + 1), P(i + 1, j + 1)]); cols.push(c, c); }
  return faces(tris, cols);
}
function planeShape(n) { // a small 1940s plane, about 9 long, nose along -z, wheels on the ground
  const [body, trim, mark] = [[0x8a9870, 0xf2c14a, 0x2f64b0], [0xc3c9c6, RED, RED]][n], Y = 1.45;
  const l = [snake([[0, Y, -3.6, 0.55], [0, Y, -2.8, 0.66, 0.7], [0, Y, -1, 0.66, 0.75], [0, Y + 0.05, 1, 0.52, 0.62], [0, Y + 0.2, 3, 0.28, 0.38], [0, Y + 0.3, 4.7, 0.1, 0.16]], body, { sides: 12 }),
    at(drum(0.66, 0.6, 0, 0, 0, trim, 14, 0.6), 0, Y, -3.75, -Math.PI / 2), at(drum(0.4, 0.06, 0, 0, 0, DARK, 12), 0, Y, -4.06, Math.PI / 2), cone(0.18, 0.4, 0, Y, -4.05, STEEL, -Math.PI / 2),
    box(0.14, 2.3, 0.05, 0, Y, -4.14, DARKWOOD, 0, 0, 0.5), box(0.15, 0.3, 0.055, -0.5, Y + 0.92, -4.14, 0xf2c14a, 0, 0, 0.5), box(0.15, 0.3, 0.055, 0.5, Y - 0.92, -4.14, 0xf2c14a, 0, 0, 0.5),
    oval(0.42, 0.45, 1.05, 0, Y + 0.62, -0.6, 0x9fd0dc), box(0.06, 0.5, 0.06, 0, Y + 0.85, -1.25, body, -0.6), box(0.7, 0.07, 0.07, 0, Y + 1.04, -0.65, body),
    flat([[0, Y + 0.45, 3.6], [0, Y + 1.7, 4.5], [0, Y + 1.7, 4.95], [0, Y + 0.35, 4.95]], trim), flat([[0.01, Y + 0.45, 3.6], [0.01, Y + 1.7, 4.5], [0.01, Y + 1.7, 4.95], [0.01, Y + 0.35, 4.95]], trim)];
  for (const s of [-1, 1]) {
    l.push(snake([[s * 0.4, 1.05, -1.3, 0.9, 0.11], [s * 2.5, 1.2, -1.3, 0.75, 0.09], [s * 4.3, 1.35, -1.25, 0.55, 0.06], [s * 4.8, 1.39, -1.2, 0.2, 0.03]], body, { sides: 8 }),
      box(1.1, 0.07, 0.75, s * 0.75, Y + 0.3, 4.3, body), drum(0.42, 0.03, s * 3.2, 1.37, -1.3, mark, 14), drum(0.24, 0.032, s * 3.2, 1.377, -1.3, WHITE, 14),
      tube([s * 1.15, 1.05, -1.6], [s * 1.25, 0.38, -1.95], 0.07, STEEL), at(drum(0.38, 0.24, 0, 0, 0, DARK, 14), s * 1.32, 0.38, -1.95, 0, 0, Math.PI / 2), at(drum(0.16, 0.27, 0, 0, 0, STEEL, 10), s * 1.32, 0.38, -1.95, 0, 0, Math.PI / 2));
  }
  l.push(tube([0, Y - 0.2, 4], [0, 0.18, 4.25], 0.05, STEEL), at(drum(0.18, 0.12, 0, 0, 0, DARK, 10), 0, 0.18, 4.25, 0, 0, Math.PI / 2));
  return merge(l);
}
function sockShape() { // from the top of its pole, out along +x
  const tris = [], cols = [], n = 10, R = i => 0.34 - i * 0.04, ringAt = i => Array.from({ length: n }, (_, k) => { const a = k / n * 6.283; return [i * 0.38, Math.cos(a) * R(i), Math.sin(a) * R(i)]; });
  for (let i = 0; i < 5; i++) { const a = ringAt(i), b = ringAt(i + 1); for (let k = 0; k < n; k++) { const j = (k + 1) % n; tris.push([a[k], b[k], a[j]], [a[j], b[k], b[j]]); cols.push(i % 2 ? WHITE : 0xe8662c, i % 2 ? WHITE : 0xe8662c); } }
  return merge([faces(tris, cols), ring(0.34, 0.03, STEEL, 5, 12).rotateY(Math.PI / 2)]);
}
function palmShape() {
  const trunk = [[0, -0.2, 0, 0.28], [0.15, 1.6, 0, 0.2], [0.45, 3.2, 0, 0.17], [0.95, 4.6, 0, 0.14]], l = [snake(trunk, 0x9a7a4c, { sides: 7 })];
  for (let i = 1; i < 9; i++) l.push(at(ring(0.21 - i * 0.008, 0.025, 0x7d613c, 4, 8).rotateX(Math.PI / 2), 0.95 * (i / 9) ** 1.6, i * 0.5, 0));
  for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283, c = Math.cos(a), s = Math.sin(a), P = (r, y, w) => [0.95 + c * r - s * w, 4.6 + y, s * r + c * w], col = i % 2 ? 0x4f8a3a : 0x6aa344;
    for (const w of [-1, 1]) l.push(flat([P(0, 0, 0), P(0.9, 0.55, w * 0.42), P(1.8, 0.4, 0)], col), flat([P(0.9, 0.55, w * 0.42), P(2.0, 0.15, w * 0.34), P(1.8, 0.4, 0)], col), flat([P(1.8, 0.4, 0), P(2.0, 0.15, w * 0.34), P(2.9, -0.65, 0)], col)); }
  for (const [x, z] of [[0.75, 0.15], [1.1, -0.12], [1.05, 0.18]]) l.push(ball(0.17, x, 4.42, z, 0x6e4a28, 8, 6));
  return merge(l);
}
function castawayShape() { // a scarecrow fishing, facing -z
  const l = [tube([0, 0, 0.05], [0, 1.1, 0.05], 0.06, DARKWOOD), snake([[0, 0.75, 0, 0.26, 0.2], [0, 1.1, 0, 0.3, 0.22], [0, 1.38, 0, 0.2, 0.17]], 0x4f7fa8), box(0.16, 0.14, 0.03, 0.1, 1.0, -0.22, RED, 0, 0, 0.3),
    ball(0.21, 0, 1.6, 0, 0xd8bf8a, 10, 8), drum(0.46, 0.04, 0, 1.74, 0, STRAW, 14), cone(0.24, 0.28, 0, 1.75, 0, STRAW, 0, 0, 0, 12), drum(0.215, 0.06, 0, 1.79, 0, RED, 12), ring(0.045, 0.012, DARK, 5, 10).translate(0.09, 1.65, -0.2), ring(0.045, 0.012, DARK, 5, 10).translate(-0.09, 1.65, -0.2), box(0.16, 0.015, 0.02, 0, 1.5, -0.2, DARK)];
  for (const s of [-1, 1]) { l.push(tube([s * 0.2, 1.28, 0], [s * 0.34, 1.0, -0.3], 0.07, 0x4f7fa8), tube([s * 0.34, 1.0, -0.3], [0.06, 1.02, -0.55], 0.06, 0x4f7fa8), tube([s * 0.12, 0.78, 0], [s * 0.2, 0.05, -0.15], 0.085, 0x6e5a44)); for (const k of [-1, 0, 1]) l.push(cone(0.02, 0.18, s * 0.2 + k * 0.04, 0.12, -0.15, STRAW, Math.PI, 0, k * 0.4, 4), cone(0.02, 0.16, k * 0.07 + s * 0.05, 1.44, -0.13, STRAW, Math.PI - 0.3, 0, k * 0.3, 4)); }
  l.push(tube([0.06, 0.92, -0.35], [0.06, 2.0, -2.2], 0.022, WOOD, 5), tube([0.06, 2.0, -2.2], [0.06, -0.6, -2.5], 0.005, WHITE, 3), ball(0.07, 0.06, 0.02, -2.43, RED, 8, 6), ring(0.06, 0.018, STEEL, 5, 8).rotateY(Math.PI / 2).translate(0.06, 1.03, -0.53));
  return merge(l);
}
function lampShape() { // a lantern on a short chain: the flame is at the origin
  const l = [drum(0.14, 0.05, 0, -0.18, 0, DARK, 8), drum(0.15, 0.09, 0, 0.2, 0, DARK, 8, 0.04), ring(0.05, 0.012, DARK, 5, 10).translate(0, 0.29, 0), tube([0, 0.32, 0], [0, 0.75, 0], 0.012, DARK, 4)];
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.78; l.push(tube([Math.cos(a) * 0.11, -0.16, Math.sin(a) * 0.11], [Math.cos(a) * 0.11, 0.17, Math.sin(a) * 0.11], 0.012, 0xb08a3c, 4)); }
  return { frame: merge(l), flame: merge([oval(0.09, 0.14, 0.09, 0, 0, 0, 0xffd27a, 8, 6)]) };
}
function patchShape() { // new planks over the hole: x is outwards, 4 along z, 2.3 high, centred
  const l = [], R = rng(8); for (let i = 0; i < 6; i++) { const y = -0.96 + i * 0.385; l.push(box(0.1, 0.36, 4.1 + R() * 0.2, R() * 0.03, y, (R() - 0.5) * 0.1, i % 2 ? 0xd8b06c : 0xc99a58, (R() - 0.5) * 0.02)); for (const z of [-1.9, -0.65, 0.65, 1.9]) l.push(ball(0.035, 0.09, y, z, 0x4a4a4a, 6, 4)); }
  for (const z of [-1.6, 1.6]) l.push(box(0.08, 2.45, 0.24, 0.1, 0, z, 0xb88a4c));
  l.push(box(0.07, 0.2, 3.5, 0.11, 0, 0, 0xb88a4c, 0.55)); return merge(l);
}

// ---- the sea serpent: its head along -z, about 18 long ----
const SEA = 0x2f9f94, BELLY = 0xf6dc8a, FRILL = 0xf08a3c;
function serpentParts() {
  const neckPath = [[0, -1.2, -2.6, 0.95], [0, 0.4, -3.8, 0.78], [0, 2.0, -4.3, 0.62], [0, 3.3, -4.2, 0.55], [0, 4.0, -4.7, 0.5]];
  const neck = [snake(neckPath, SEA, { sides: 12, belly: BELLY, low: -0.5 }), ...[[0.5, -3.1], [1.5, -3.45], [2.6, -3.62], [3.55, -3.65]].map(([y, z]) => cone(0.16, 0.62, 0, y, z, FRILL, 1.25, 0, 0, 4))];
  const loop = (long, high, r) => { const path = Array.from({ length: 9 }, (_, i) => { const a = i / 8 * Math.PI; return [0, Math.sin(a) * high - 0.4, -Math.cos(a) * long, r]; }); return merge([snake(path, SEA, { sides: 10, belly: BELLY }), ...[2, 3, 4, 5, 6].map(i => cone(r * 0.3, r * 0.95, 0, path[i][1] + r * 0.85, path[i][2], FRILL, (i - 4) * 0.3 + 0.2, 0, 0, 4))]); };
  const tail = [snake([[0, -0.8, 0, 0.42], [0, 0.6, 0.6, 0.3], [0, 1.5, 1.3, 0.12]], SEA, { sides: 8, belly: BELLY }), flat([[0, 1.35, 1.15], [0, 2.5, 1.5], [0, 1.8, 1.9], [0, 2.0, 2.8], [0, 1.1, 1.8]], FRILL)];
  const top = [oval(0.68, 0.6, 0.75, 0, 0.1, -0.3, SEA), snake([[0, 0, -0.6, 0.55, 0.4], [0, -0.04, -1.25, 0.46, 0.32], [0, -0.05, -1.7, 0.36, 0.26], [0, -0.07, -1.9, 0.2, 0.14]], SEA, { belly: BELLY, low: -0.4 }), oval(0.3, 0.045, 0.3, 0, -0.27, -1.5, 0xb8404a)];
  for (const s of [-1, 1]) top.push(...eye(s * 0.36, 0.5, -0.74, 0.27, 0x1f6fa0), ball(0.06, s * 0.15, 0.17, -1.82, DARK, 6, 5), oval(0.16, 0.11, 0.12, s * 0.48, -0.05, -0.85, PINK),
    tube([s * 0.3, 0.6, -0.15], [s * 0.5, 1.15, 0.1], 0.045, SEA, 6), ball(0.13, s * 0.5, 1.18, 0.1, FRILL, 8, 6),
    flat([[s * 0.55, 0.45, -0.1], [s * 1.35, 0.8, 0.25], [s * 1.0, 0.3, 0.35], [s * 1.3, -0.15, 0.3], [s * 0.55, -0.1, 0.05]], FRILL));
  return { neck: merge(neck), top: merge(top), loops: [loop(2.0, 2.2, 0.72), loop(1.8, 1.85, 0.62), loop(1.5, 1.45, 0.5)], tail: merge(tail) };
}
function serpent() {
  const p = keep('serpent', serpentParts), g = node(), neck = node(0, 0, 0, mesh(p.neck, soft)), head = node(0, 4.1, -4.75, mesh(p.top, soft)); neck.add(head);
  const loops = p.loops.map((s, i) => node(0, 0, 0.4 + i * 4.4, mesh(s))), tail = node(0, 0, 12, mesh(p.tail, soft)); g.add(neck, tail, ...loops); Object.assign(g, { neck, head, loops, tail }); return g;
}

// ---- lava: a slow swirl ----
const lavaMat = () => keep('lava', () => new THREE.ShaderMaterial({ fog: true, uniforms: { ...THREE.UniformsLib.fog, t: { value: 0 } },
  vertexShader: '#include <fog_pars_vertex>\nvarying vec2 p;void main(){p=position.xz;vec4 mvPosition=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*mvPosition;\n#include <fog_vertex>\n}',
  fragmentShader: '#include <fog_pars_fragment>\nuniform float t;varying vec2 p;void main(){float r=length(p),a=atan(p.y,p.x)+r*2.6-t*.12;vec2 q=vec2(cos(a),sin(a))*r*4.;float n=sin(q.x*1.7+sin(q.y*1.3+t*.3))+sin(q.y*2.1-t*.21+sin(q.x))+sin((q.x+q.y)*3.1+t*.4)*.5;vec3 c=mix(vec3(.35,.05,.02),vec3(1.,.32,.02),smoothstep(-.9,.3,n));c=mix(c,vec3(1.,.82,.2),smoothstep(.55,1.7,n));c*=1.-.45*smoothstep(.85,1.,r);gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n#include <fog_fragment>\n}' }));

// ---- everything in a place ----
export function makeFolk(list, particles) {
  mats(); const group = new THREE.Group(), items = [], clock = { value: 0 }, smokers = [], eye3 = V(0, 0, 0), look = V(0, 0, 0), P = V(0, 0, 0), Q = new THREE.Quaternion(), M = new THREE.Matrix4(), S = V(0, 0, 0);
  const flagMat = moving('flag', 'float k=position.x;transformed.z+=sin(t*5.-position.x*4.2)*.14*k;transformed.y+=sin(t*3.1-position.x*3.)*.05*k-k*k*.04;', { uniforms: { t: clock }, side: THREE.DoubleSide });
  const still = (key, make, m = shared, shadow = true) => mesh(keep(key, make), m, shadow);
  // the local direction from a model to the camera
  const toEye = (o, out) => { const dx = eye3.x - o.position.x, dz = eye3.z - o.position.z, c = Math.cos(o.rotation.y), s = Math.sin(o.rotation.y), k = o.scale.x; return out.set((dx * c - dz * s) / k, (eye3.y - o.position.y) / k, (dx * s + dz * c) / k); };
  // turn a head towards the camera, gently
  const watch = (head, x, y, z, near, dt, most = 1.15) => { const dx = look.x - x, dy = look.y - y, dz = look.z - z; const yaw = near ? clamp(wrap(Math.atan2(-dx, -dz)), -most, most) : 0, pitch = near ? clamp(Math.atan2(dy, Math.hypot(dx, dz)), -0.4, 0.4) : 0, k = Math.min(1, dt * 2); head.rotation.y += (yaw - head.rotation.y) * k; head.rotation.x += (pitch - head.rotation.x) * k; };
  list.forEach((f, i) => {
    let o = null, step = null; const n = f.n | 0, size = f.size || 1, phase = i * 1.93;
    switch (f.kind) {
      case 'dragon': o = bigDragon(); step = (t, dt, d, g) => {
        const roar = (g?.roar || 0) > 0 ? 1 : 0; o.roar += (roar - o.roar) * Math.min(1, dt * 4);
        o.trunk.scale.set(1 + 0.012 * Math.sin(t * 1.25), 1 + 0.025 * Math.sin(t * 1.25), 1); o.tail.rotation.y = Math.sin(t * 0.9) * 0.14 + Math.sin(t * 2.7) * 0.04;
        toEye(o, look); watch(o.head, 0, 3.55, -4.45, d < 40 * size, dt); o.head.rotation.x += o.roar * 0.11 * Math.min(1, dt * 60); o.head.rotation.x = Math.min(o.head.rotation.x, 0.4);
        o.neck.rotation.x = Math.sin(t * 1.25) * 0.02 + o.roar * 0.16; o.head.jaw.rotation.x = -0.06 - o.roar * 0.6; o.head.lids.visible = !o.roar && t % 4.3 < 0.16;
        if (roar && particles && d < 120) { o.puff += dt * 90; o.updateMatrixWorld(true); o.head.localToWorld(P.set(0, -0.12, -2.25)); o.head.getWorldQuaternion(Q); const dir = S.set(0, 0.06, -1).applyQuaternion(Q); for (; o.puff >= 1; o.puff--) { const v = (6 + Math.random() * 4) * size, r = () => (Math.random() - 0.5) * 2.4; particles.add(P.x, P.y, P.z, dir.x * v + r(), dir.y * v + r(), dir.z * v + r(), [0xff6a1a, 0xffa326, 0xffd84a][Math.random() * 3 | 0], (0.3 + Math.random() * 0.45) * size, 0.55 + Math.random() * 0.35, -2); } } else o.puff = 0;
      }; break;
      case 'baby': { const s = keep('baby' + mod(n, 4), () => babyShape(mod(n, 4))), body = node(0, 0, 0, mesh(s.body, soft)), wings = s.wings.map((w, k) => node((k ? 1 : -1) * 0.17, 0.46, 0.14, mesh(w, soft, false))); body.add(...wings); o = node(0, 0, 0, body); o.face = f.yaw;
        step = (t, dt, d) => { const beat = (t + phase) % 3.6, up = beat < 1.4 ? Math.abs(Math.sin(beat / 1.4 * Math.PI * 3)) : 0; body.position.y = up * 0.22; body.scale.y = 1 + up * 0.08 - (beat < 1.4 ? (1 - up) * 0.04 : 0); wings.forEach((w, k) => { w.rotation.y = (k ? 1 : -1) * Math.sin(t * (up ? 16 : 2.2) + phase) * (up ? 0.6 : 0.15); });
          if (d < 14) o.face = Math.atan2(o.position.x - eye3.x, o.position.z - eye3.z); o.rotation.y += wrap(o.face - o.rotation.y) * Math.min(1, dt * 3); body.rotation.z = Math.sin(t * 0.8 + phase) * 0.05; }; } break;
      case 'egg': o = node(0, 0, 0, still('egg' + mod(n, 4), () => egg(0.39, 1.02, n))); step = t => { const q = (t + phase * 2) % 9; o.children[0].rotation.z = q < 0.8 ? Math.sin(q * 24) * 0.07 * (0.8 - q) : 0; }; break;
      case 'gnome': o = node(0, 0, 0, still('gnome' + mod(n, 5), () => gnomeShape(mod(n, 5)), shared, false)); break;
      case 'lava': { const g = keep('disc', () => new THREE.CircleGeometry(1, 40).rotateX(-Math.PI / 2)); o = node(0, 0, 0, new THREE.Mesh(g, lavaMat())); step = t => { lavaMat().uniforms.t.value = t; }; } break;
      case 'smoke': smokers.push(f); return;
      case 'shipsmoke': o = node(); o.puff = 0; step = (t, dt, d) => { if (!particles || d > 160) return; o.puff += dt * 5; for (; o.puff >= 1; o.puff--) particles.add(f.x + Math.random() * 0.4 - 0.2, f.y, f.z + Math.random() * 0.4 - 0.2, 0.5 + Math.random() * 0.4, 1.6 + Math.random() * 0.5, Math.random() * 0.4 - 0.2, Math.random() < 0.5 ? 0x9a9a98 : 0xc4c2bc, 0.9 + Math.random() * 0.8, 3.2, -0.15); }; break;
      case 'tent': o = node(0, 0, 0, still('tent' + mod(n, 3), () => tentShape(mod(n, 3)), soft)); break;
      case 'campfire': { const fire = node(0, 0.05, 0, ...flames().map(g => new THREE.Mesh(g, lights))); o = node(0, 0, 0, still('fire', fireShape), fire); o.puff = 0;
        step = (t, dt, d) => { fire.visible = !!f.lit; if (!f.lit) return; fire.children.forEach((q, k) => { q.scale.set(1 + 0.12 * Math.sin(t * 9 + k * 2), 0.85 + 0.25 * Math.abs(Math.sin(t * (6.3 + k) + k * 4)), 1); q.rotation.y = t * (k + 1) * 0.7; });
          if (particles && d < 40) { o.puff += dt * 5; for (; o.puff >= 1; o.puff--) particles.add(f.x, f.y + 0.5, f.z, (Math.random() - 0.5) * 0.5, 1 + Math.random(), (Math.random() - 0.5) * 0.5, 0xffb340, 0.05, 1.1, -0.4); } }; step(0, 0, 999); } break;
      case 'flag': o = node(0, 0, 0, still('flag' + (n > 0 ? 1 : 0), () => flagShape(n <= 0), flagMat, false), still('knob', () => merge([ball(0.09, 0, 0.04, 0, 0xf2c14a, 8, 6)]))); o.children[0].frustumCulled = false; break;
      case 'oldplane': o = node(0, 0, 0, still('plane' + mod(n, 2), () => planeShape(mod(n, 2)), soft)); break;
      case 'windsock': o = node(0, 0, 0, still('sock', sockShape, soft)); step = t => { const q = o.children[0]; q.rotation.z = -0.22 + Math.sin(t * 2.1) * 0.08 + Math.sin(t * 5.3) * 0.03; q.rotation.y = Math.sin(t * 0.7) * 0.18; }; break;
      case 'palm': o = node(0, 0, 0, still('palm', palmShape, soft)); break;
      case 'castaway': o = node(0, 0, 0, still('castaway', castawayShape)); break;
      case 'lamp': { const s = keep('lamp', lampShape); o = node(0, 0, 0, mesh(s.frame), new THREE.Mesh(s.flame, lights)); step = t => { o.children[1].scale.setScalar(1 + Math.sin(t * 11) * 0.05 + Math.sin(t * 7.3) * 0.04); }; } break;
      case 'patch': o = node(0, 0, 0, still('patch', patchShape)); break;
      case 'serpent': o = serpent(); step = (t, dt, d) => { o.neck.position.y = Math.sin(t * 1.1) * 0.28; o.loops.forEach((q, k) => { q.position.y = Math.sin(t * 1.1 - (k + 1) * 0.9) * 0.3; }); o.tail.position.y = Math.sin(t * 1.1 - 3.6) * 0.3; o.tail.rotation.y = Math.sin(t * 0.8) * 0.3; toEye(o, look); watch(o.head, 0, 4.1 + o.neck.position.y, -4.75, d < 80, dt, 1.3); o.head.rotation.z = Math.sin(t * 0.6) * 0.08; }; break;
      default: { const made = glassFolk(f, { mesh, node, keep, still, soft, shared, particles }); if (!made) return; [o, step = null] = made; }
    }
    o.position.set(f.x, f.y, f.z); o.rotation.y = f.yaw || 0; if (f.kind === 'lava') o.scale.set(size, 1, size); else o.scale.setScalar(size); o.visible = !f.hidden; group.add(o); items.push({ f, o, step });
  });
  // volcano smoke: soft blobs that rise, swell and fade to nothing, big enough to be seen from far away
  const PUFFS = 18; let smoke = null;
  if (smokers.length) {
    const m = new THREE.MeshLambertMaterial({ color: 0xbfb8b2, emissive: 0x3a3634, flatShading: true, transparent: true, opacity: 0.62, depthWrite: false });
    smoke = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), m, smokers.length * PUFFS); smoke.frustumCulled = false; smoke.instanceMatrix.setUsage(THREE.DynamicDrawUsage); group.add(smoke);
  }
  const blow = t => { let k = 0; for (const f of smokers) for (let j = 0; j < PUFFS; j++) { const u = (t * 0.045 + j / PUFFS) % 1, z = f.size || 1, r = f.hidden ? 0 : (3.5 + u * 14) * z * Math.min(1, u * 8) * (1 - u * u * u) * (1 + 0.2 * Math.sin(j * 5)); P.set(f.x + (u * u * 16 + Math.sin(j * 2.4 + t * 0.2) * (1 + u * 3)) * z, f.y + u * 72 * z, f.z + (u * u * 7 + Math.cos(j * 2.4 + t * 0.17) * (1 + u * 3)) * z); Q.setFromAxisAngle(S.set(0.3, 1, 0.2).normalize(), j + t * 0.1); smoke.setMatrixAt(k++, M.compose(P, Q, S.set(r, r * 0.8, r))); } smoke.instanceMatrix.needsUpdate = true; };
  if (smoke) blow(0);
  const facing = V(0, 0, 0);
  return {
    group,
    update(camera, time, dt, g) {
      camera.getWorldPosition(eye3); camera.getWorldDirection(facing); clock.value = time; const wide = Math.atan(Math.tan((camera.fov || 70) * Math.PI / 360) * (camera.aspect || 1.6)) + 0.2;
      for (const { f, o, step } of items) {
        o.visible = !f.hidden && !(f.kind === 'dragon' && g?.S?.mode === 'dragon'); if (!o.visible) continue;
        const dx = o.position.x - eye3.x, dz = o.position.z - eye3.z, d = Math.hypot(dx, dz);
        if (f.kind === 'gnome') { if (d > 6 && d < 200) { const flatLook = Math.hypot(facing.x, facing.z) || 1, seen = Math.acos(clamp((dx * facing.x + dz * facing.z) / d / flatLook, -1, 1)) < wide; if (!seen) o.rotation.y += clamp(wrap(Math.atan2(-dx, -dz) - o.rotation.y), -dt * 3, dt * 3); } continue; }
        if (step && (d < 200 || f.kind === 'lava' || f.kind === 'campfire')) step(time, dt, d, g);
      }
      if (smoke) blow(time);
    },
  };
}

// ---- the giant wolves: nose along -z, feet at the origin ----
const FUR = [[0x9aa0a4, 0xe8e4da, 0x6f767c], [0xf2efe8, 0xfffdf6, 0xd4cfc4], [0x6b4a32, 0xc9a478, 0x49301f]];
export function makeWolf(n) {
  mats(); const k = mod(n, 3), [F, P, D] = FUR[k], p = keep('wolf' + k, () => {
    const back = [[0, 1.24, 1.0, 0.24, 0.26], [0, 1.22, 0.7, 0.42, 0.4], [0, 1.2, 0.1, 0.39, 0.37], [0, 1.18, -0.45, 0.48, 0.47], [0, 1.24, -0.85, 0.36, 0.4]];
    const body = [snake(back, F, { sides: 12, belly: P, low: -0.45, over: D }), oval(0.3, 0.36, 0.2, 0, 1.12, -0.82, P), snake([[0, 1.33, -0.7, 0.34, 0.36], [0, 1.66, -1.02, 0.24, 0.25], [0, 1.83, -1.14, 0.2]], F, { belly: P, low: -0.4 })];
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) body.push(cone(0.07, 0.19, s * (0.27 - i * 0.03), 1.5 - i * 0.14, -0.86 - i * 0.05, i ? P : F, 2.4, 0, -s * 0.5, 4));
    if (k === 0) { body.push(at(ring(0.27, 0.075, 0xd23b2e, 6, 16).rotateX(Math.PI / 2), 0, 1.63, -0.99, 0.75), flat([[-0.27, 1.55, -1.29], [0.27, 1.55, -1.29], [0, 1.12, -1.2]], 0xd23b2e), ball(0.08, 0.2, 1.62, -0.82, 0xb02a20, 7, 5)); for (const [x, y] of [[-0.09, 1.45], [0.1, 1.46], [0, 1.31]]) body.push(ball(0.022, x, y, -1.29, WHITE, 5, 4)); }
    // the head, from a joint at the top of the neck
    const head = [oval(0.3, 0.27, 0.29, 0, 0.1, -0.08, F), snake([[0, 0.03, -0.22, 0.2, 0.15], [0, -0.01, -0.45, 0.14, 0.11], [0, 0.0, -0.64, 0.11, 0.09]], P), oval(0.1, 0.045, 0.22, 0, 0.09, -0.43, F), oval(0.085, 0.07, 0.07, 0, 0.06, -0.66, DARK),
      snake([[0, -0.11, -0.18, 0.14, 0.05], [0, -0.17, -0.4, 0.1, 0.04], [0, -0.17, -0.53, 0.06, 0.025]], P), snake([[0, -0.12, -0.4, 0.06, 0.02], [0, -0.15, -0.58, 0.075, 0.018], [0, -0.27, -0.64, 0.05, 0.015]], PINK, { sides: 8 })];
    for (const s of [-1, 1]) head.push(oval(0.13, 0.13, 0.15, s * 0.21, 0.0, -0.09, P), ...eye(s * 0.13, 0.17, -0.29, 0.07, 0xc98a1a), oval(0.085, 0.03, 0.06, s * 0.13, 0.27, -0.28, P),
      cone(0.14, 0.36, s * 0.18, 0.28, -0.02, F, 0.1, 0, -s * 0.22, 4), cone(0.08, 0.25, s * 0.183, 0.31, -0.085, PINK, 0.1, 0, -s * 0.22, 4));
    const leg = front => merge(front ? [oval(0.17, 0.3, 0.2, 0, -0.08, 0, F), snake([[0, -0.1, 0, 0.13], [0, -0.62, 0.02, 0.095], [0, -0.96, -0.02, 0.085]], F, { sides: 8 }), oval(0.13, 0.085, 0.17, 0, -1.02, -0.07, P)]
      : [oval(0.19, 0.34, 0.27, 0, -0.08, 0, F), snake([[0, -0.2, -0.02, 0.15], [0, -0.58, 0.2, 0.095], [0, -0.96, 0.03, 0.08]], F, { sides: 8 }), oval(0.13, 0.085, 0.17, 0, -1.02, -0.03, P)]);
    const tail = [snake([[0, 0, 0, 0.14], [0, 0.04, 0.3, 0.23], [0, 0.2, 0.6, 0.19], [0, 0.4, 0.78, 0.09]], F, { sides: 9 }), cone(0.1, 0.24, 0, 0.36, 0.74, P, 0.85, 0, 0, 7)];
    return { body: merge(body), head: merge(head), front: leg(true), rear: leg(false), tail: merge(tail) };
  });
  const g = node(), body = node(0, 0, 0, mesh(p.body, soft)), head = node(0, 1.86, -1.16, mesh(p.head)), tail = node(0, 1.34, 0.95, mesh(p.tail));
  const legs = [[-1, -0.6, 'front', 0], [1, -0.6, 'front', Math.PI], [-1, 0.68, 'rear', Math.PI * 1.25], [1, 0.68, 'rear', Math.PI * 0.25]].map(([s, z, kind, off]) => { const q = node(s * 0.3, 1.1, z, mesh(p[kind])); q.off = off; q.front = kind === 'front'; return q; });
  body.add(head, tail); g.add(body, ...legs); let phase = 0, time = k * 2.1, stride = 0, wet = 0;
  g.pace = (speed, dt, swimming) => {
    const v = Math.abs(speed); time += dt; wet += ((swimming ? 1 : 0) - wet) * Math.min(1, dt * 5); stride += ((swimming ? 1 : Math.min(1, v / 2)) - stride) * Math.min(1, dt * 6); phase += dt * (swimming ? 6 + v : 2.5 + v * 1.25) * (stride > 0.02 ? 1 : 0) * Math.sign(speed || 1);
    for (const q of legs) { const a = phase + (swimming ? q.off * 1.0 : q.off); q.rotation.x = Math.sin(a) * stride * (swimming ? 0.55 : 0.3 + Math.min(0.35, v * 0.05)) + wet * (q.front ? 0.45 : -0.45); q.position.y = 1.1 + Math.max(0, Math.cos(a)) * stride * 0.09 * (1 - wet); }
    body.position.y = Math.abs(Math.sin(phase)) * stride * 0.06 * (1 - wet) + Math.sin(time * 2) * 0.008;
    head.rotation.x = Math.sin(phase * 2) * stride * 0.05 + wet * 0.18 + Math.sin(time * 0.9) * 0.03; head.rotation.y = Math.sin(time * 0.53) * 0.12 * (1 - stride);
    tail.rotation.y = Math.sin(time * (stride > 0.5 ? 4 : 7)) * (0.45 - stride * 0.25); tail.rotation.x = stride * 0.2;
  };
  g.collar = mesh(keep('packcollar', () => merge([at(ring(0.3, 0.06, 0x8ff6ff, 6, 18).rotateX(Math.PI / 2), 0, 1.56, -0.94, 0.75), ball(0.09, 0, 1.36, -1.24, 0xfff2b0, 8, 6)]))); g.collar.material = new THREE.MeshBasicMaterial({ vertexColors: true }); g.collar.visible = false; body.add(g.collar);
  g.pace(0, 0, false); return g;
}

// ---- the little rowing boat with its motor: bow to -z, the water at y = 0 ----
export function makeDinghy() {
  mats(); const OUT = 0x2f7f9a, IN = 0xf2e2c0, st = [[-1.55, 0.02, 0.06, 0.55], [-1.15, 0.38, -0.08, 0.5], [-0.5, 0.64, -0.17, 0.43], [0.3, 0.7, -0.2, 0.4], [1.0, 0.64, -0.17, 0.41], [1.45, 0.55, -0.1, 0.43]], N = 10;
  const row = ([z, w, l, h], k = 1) => Array.from({ length: N + 1 }, (_, i) => { const a = i / N * Math.PI; return [-Math.cos(a) * w * k, h - Math.sin(a) ** 0.55 * (h - l) * k, z]; });
  const shell = (k, col, inside) => { const rows = st.map(s => row(s, k)), tris = []; for (let i = 1; i < rows.length; i++) for (let j = 0; j < N; j++) { const a = rows[i - 1][j], b = rows[i - 1][j + 1], c = rows[i][j], d = rows[i][j + 1]; tris.push(...(inside ? [[a, b, c], [b, d, c]] : [[a, c, b], [b, c, d]])); } return faces(tris, col); };
  // half the width of the inside at height y
  const half = ([, w, l, h], y) => { const q = clamp((h - y) / ((h - l) * 0.93), 0, 1), s = q ** (1 / 0.55), a = Math.asin(s); return Math.cos(a) * w * 0.93; };
  const floor = [], l = [shell(1, OUT, false), shell(0.93, IN, true)], Y = 0.11;
  for (let i = 1; i < st.length; i++) { const a = st[i - 1], b = st[i], p = half(a, Y), q = half(b, Y); floor.push(flat([[-p, Y, a[0]], [p, Y, a[0]], [q, Y, b[0]], [-q, Y, b[0]]], i % 2 ? 0xb48a58 : 0xa67c4c)); }
  for (let i = 1; i < st.length; i++) for (const s of [-1, 1]) { const a = st[i - 1], b = st[i]; l.push(tube([s * a[1] * 0.965, a[3], a[0]], [s * b[1] * 0.965, b[3], b[0]], 0.04, DARKWOOD, 6)); }
  const last = st.at(-1), t = row(last); l.push(flat(t, OUT), flat(t.map(([x, y, z]) => [x * 0.95, y, z - 0.03]), IN), box(1.14, 0.07, 0.11, 0, 0.43, 1.45, DARKWOOD),
    box(1.16, 0.05, 0.3, 0, 0.23, 0.68, WOOD), box(1.06, 0.05, 0.26, 0, 0.26, -0.62, WOOD), box(0.5, 0.05, 0.3, 0, 0.36, -1.14, WOOD), ball(0.06, 0, 0.6, -1.52, 0xf2c14a, 8, 6), tube([0, 0.04, -1.54], [0, 0.57, -1.55], 0.045, DARKWOOD, 6),
    // the outboard
    box(0.2, 0.14, 0.14, 0, 0.45, 1.52, DARK), oval(0.16, 0.15, 0.22, 0, 0.64, 1.68, RED), box(0.33, 0.04, 0.3, 0, 0.6, 1.68, WHITE), box(0.09, 0.75, 0.13, 0, 0.18, 1.68, STEEL), box(0.03, 0.17, 0.05, 0, -0.24, 1.73, DARK), tube([0, 0.6, 1.53], [0.24, 0.55, 1.12], 0.025, DARK, 6), tube([0.24, 0.55, 1.12], [0.29, 0.54, 1.02], 0.04, DARK, 6));
  for (const s of [-1, 1]) l.push(tube([s * 0.34, 0.17, -0.6], [s * 0.45, 0.18, 0.75], 0.025, WOOD, 6), at(box(0.11, 0.025, 0.34, 0, 0, 0, RED), s * 0.32, 0.17, -0.74, 0, s * 0.08), ring(0.05, 0.015, STEEL, 5, 10).rotateX(Math.PI / 2).translate(s * 0.66, 0.46, 0.2));
  return node(0, 0, 0, mesh([...l, ...floor], soft));
}

// ---- things to find ----
const gem = () => { const l = [new THREE.CylinderGeometry(0.13, 0.22, 0.11, 8).translate(0, 0.255, 0), new THREE.CylinderGeometry(0.22, 0.02, 0.2, 8).translate(0, 0.1, 0)].map((g, i) => paint(g, i ? 0xc0142c : 0xe8243c).scale(1, 1, 0.8)), g = merge(l), c = g.attributes.color; for (let i = 0; i < c.count; i += 3) { const k = [1, 0.7, 1.25, 0.85][(i / 3) % 4]; for (let j = i; j < i + 3; j++) c.setXYZ(j, c.getX(j) * k, c.getY(j) * k, c.getZ(j) * k); } g.computeVertexNormals(); return g; };
export const rubyShape = gem;
export function farItem(id) {
  const make = {
    ruby: () => [gem()],
    timber: () => [...[0, 1, 2].map(i => box(0.16, 0.07, 1.3, -0.17 + i * 0.17, 0.035, i * 0.03 - 0.03, i % 2 ? 0xd8b06c : 0xc99a58)), ...[0, 1, 2].map(i => box(0.16, 0.07, 1.3, -0.15 + i * 0.16, 0.108, 0.04 - i * 0.04, i % 2 ? 0xc99a58 : 0xd8b06c)), ...[-0.4, 0.4].map(z => box(0.56, 0.17, 0.05, 0, 0.075, z, 0xa8904c))],
    rod: () => [tube([0, 0.05, 0.9], [0, 0.04, 0.5], 0.032, DARKWOOD), tube([0, 0.04, 0.5], [0, 0.025, -1], 0.014, WOOD, 5), at(drum(0.07, 0.05, 0, 0, 0, STEEL, 10), 0.05, 0.07, 0.48, 0, 0, Math.PI / 2), tube([0, 0.04, -1], [0.18, 0.015, -0.45], 0.004, WHITE, 3), ball(0.045, 0.18, 0.045, -0.45, RED, 8, 6)],
    dragonegg: () => [egg(0.23, 0.6, 2)],
    scuba: () => [drum(0.13, 0.62, 0, 0.13, 0, 0xf2b21c, 12).rotateX(Math.PI / 2).translate(0, 0.13, -0.1), drum(0.05, 0.12, 0, 0, 0, STEEL, 8).rotateX(Math.PI / 2).translate(0, 0.13, 0.27), box(0.34, 0.03, 0.05, 0, 0.27, -0.2, DARK), box(0.34, 0.03, 0.05, 0, 0.27, 0.06, DARK), ...[-1, 1].map(e => at(box(0.17, 0.03, 0.46, 0, 0, 0, 0x1f7fd0), e * 0.33, 0.03, 0.02, 0, e * 0.15)), box(0.28, 0.12, 0.05, 0, 0.09, 0.42, 0x9fe6f2), box(0.32, 0.03, 0.07, 0, 0.165, 0.42, DARK), box(0.32, 0.03, 0.07, 0, 0.02, 0.42, DARK), tube([0, 0.13, 0.33], [0.24, 0.05, 0.4], 0.018, DARK, 5)],
    whistle: () => [drum(0.075, 0.09, 0, 0, 0, 0xe8eef2, 14).rotateZ(Math.PI / 2).translate(0, 0.1, 0), box(0.085, 0.05, 0.15, 0, 0.145, -0.11, 0xe8eef2), box(0.05, 0.02, 0.03, 0, 0.175, -0.05, DARK), ring(0.035, 0.008, 0xffd76a, 5, 10).translate(0, 0.1, 0.11), tube([0, 0.1, 0.14], [0.13, 0.01, 0.24], 0.01, RED, 4)],
    collar: () => [ring(0.21, 0.045, 0x8ff6ff, 7, 20).rotateX(Math.PI / 2).translate(0, 0.06, 0), ball(0.07, 0, 0.06, 0.25, 0xfff2b0, 8, 6)],
    bracelet: () => [ring(0.17, 0.03, 0xffd76a, 7, 26).scale(1, 1, 1.9).rotateX(Math.PI / 2 - 0.5).translate(0, 0.13, 0), at(paint(new THREE.OctahedronGeometry(0.085), 0xaef6ff), 0, 0.22, 0.15, 0, 0.6), ...[-1, 1].map(e => ball(0.035, e * 0.12, 0.2, 0.09, 0xc9a2ff, 7, 5))],
    ...Object.fromEntries([1, 2, 3].map(n => ['crystal' + n, () => [at(paint(new THREE.OctahedronGeometry(0.17).scale(0.7, 1.5, 0.7), 0x9ff4ff), 0, 0.27, 0), at(paint(new THREE.OctahedronGeometry(0.1).scale(0.7, 1.5, 0.7), 0xd9b8ff), 0.12, 0.15, 0.05, 0, 0, -0.5), at(paint(new THREE.OctahedronGeometry(0.09).scale(0.7, 1.5, 0.7), 0xffc8ee), -0.11, 0.14, 0.03, 0, 0, 0.5)]])),
    moonboots: () => [-1, 1].flatMap(e => [box(0.17, 0.3, 0.2, e * 0.13, 0.25, 0.06, 0xf2f4f8), box(0.18, 0.13, 0.36, e * 0.13, 0.12, -0.02, 0xf2f4f8), box(0.2, 0.06, 0.4, e * 0.13, 0.03, -0.02, 0x37d6c8), box(0.18, 0.05, 0.21, e * 0.13, 0.38, 0.06, 0xff8ad0)]),
  }[id] || glassItem(id);
  if (!make) return null;
  mats(); const m = new THREE.Mesh(merge(make()), solid(glassItem(id) ? { side: THREE.DoubleSide } : {})); m.castShadow = m.receiveShadow = true; if (id === 'whistle' || id === 'collar' || id === 'bracelet' || id.startsWith('crystal')) m.gem = true; if (id === 'bracelet') m.material.emissive.set(0x504840); if (id === 'ruby') { m.material.emissive.set(0xb0b0b0); m.gem = true; } return m;
}
