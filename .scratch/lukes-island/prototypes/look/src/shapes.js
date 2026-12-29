// PROTOTYPE. Geometry helpers: everything is non-indexed with position, normal and colour, so it can be merged.
import * as THREE from 'three';
import { merge, paint } from '../../../../../src/render/geometry.js';
export { merge, paint };
const V = (x, y, z) => new THREE.Vector3(x, y, z);

export const box = (w, h, d, x, y, z, col, rx = 0, ry = 0, rz = 0) => paint(new THREE.BoxGeometry(w, h, d).applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz))).translate(x, y, z), col);
export function tube(a, b, r, col, sides = 6) {
  const p = V(...a), q = V(...b), g = new THREE.CylinderGeometry(r, r, p.distanceTo(q), sides);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), q.clone().sub(p).normalize()));
  return paint(g.translate((p.x + q.x) / 2, (p.y + q.y) / 2, (p.z + q.z) / 2), col);
}
// Turn a closed shape the right way out, whichever way its rings were listed.
function outwards(g) {
  const p = g.attributes.position.array; let volume = 0; const o = [p[0], p[1], p[2]];
  for (let i = 0; i < p.length; i += 9) { const [a, b, c] = [0, 3, 6].map(k => [0, 1, 2].map(j => p[i + k + j] - o[j])); volume += a[0] * (b[1] * c[2] - b[2] * c[1]) + a[1] * (b[2] * c[0] - b[0] * c[2]) + a[2] * (b[0] * c[1] - b[1] * c[0]); }
  if (volume >= 0) return g;
  for (const k of ['position', 'normal', 'color']) { const a = g.attributes[k].array; for (let i = 0; i < a.length; i += 9) for (let j = 0; j < 3; j++) { const s = a[i + 3 + j]; a[i + 3 + j] = a[i + 6 + j]; a[i + 6 + j] = s; } }
  const n = g.attributes.normal.array; for (let i = 0; i < n.length; i++) n[i] = -n[i];
  return g;
}
// A skin over rings of points. Rings must have equal length and run anticlockwise seen from the first ring's outside.
export function skin(rings, col, caps = [true, true], capCol = col) {
  const n = rings[0].length, pos = rings.flat(2), idx = [];
  for (let i = 1; i < rings.length; i++) for (let k = 0; k < n; k++) { const a = (i - 1) * n + k, b = (i - 1) * n + (k + 1) % n; idx.push(a, b, a + n, b, b + n, a + n); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  const out = [paint(g, col)];
  caps.forEach((on, e) => {
    if (!on) return;
    const r = rings[e ? rings.length - 1 : 0], c = [0, 1, 2].map(j => r.reduce((s, p) => s + p[j], 0) / n), p = [];
    for (let k = 0; k < n; k++) { const a = r[k], b = r[(k + 1) % n]; p.push(...c, ...(e ? a : b), ...(e ? b : a)); }
    const h = new THREE.BufferGeometry(); h.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); h.computeVertexNormals(); out.push(paint(h, capCol));
  });
  return outwards(merge(out));
}
// Rounded-square rings along z, from the front backwards: [z, middle height, half width, half height].
export const loft = (rows, sides, col, { x = 0, power = 3.4, caps, capCol } = {}) => skin(rows.map(([z, y, w, h]) => Array.from({ length: sides }, (_, k) => {
  const a = -(k + 0.5) / sides * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), f = e => Math.sign(e) * Math.abs(e) ** (2 / power);
  return [x + f(c) * w, y + f(s) * h, z];
})).map(r => r.reverse()), col, caps, capCol);

// A dark shell, slightly larger and inside out, which shows as an ink line. Same mesh, so no extra draw call.
export function inked(g, t, ink = 0x2b2622) {
  const src = g.index ? g.toNonIndexed() : g, p = src.attributes.position, n = src.attributes.normal, sum = new Map();
  const key = i => `${p.getX(i).toFixed(3)},${p.getY(i).toFixed(3)},${p.getZ(i).toFixed(3)}`;
  for (let i = 0; i < p.count; i++) { const k = key(i), s = sum.get(k) || V(0, 0, 0); s.add(V(n.getX(i), n.getY(i), n.getZ(i))); sum.set(k, s); }
  const pos = [], nor = [];
  for (let i = 0; i < p.count; i += 3) for (const j of [i, i + 2, i + 1]) {
    const s = sum.get(key(j)).clone().normalize(); pos.push(p.getX(j) + s.x * t, p.getY(j) + s.y * t, p.getZ(j) + s.z * t); nor.push(-s.x, -s.y, -s.z);
  }
  const shell = new THREE.BufferGeometry(); shell.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); shell.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  return merge([src, paint(shell, ink)]);
}
// Colour from dark at the bottom to light at the top.
export function shade(g, low, high, y0, y1) {
  const a = new THREE.Color(low), b = new THREE.Color(high), c = new THREE.Color(), p = g.attributes.position, out = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) c.lerpColors(a, b, Math.min(1, Math.max(0, (p.getY(i) - y0) / (y1 - y0)))).toArray(out, i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(out, 3)); return g;
}
export const triangles = g => (g.index ? g.index.count : g.attributes.position.count) / 3;
