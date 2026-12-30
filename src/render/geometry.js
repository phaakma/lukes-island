import * as THREE from 'three';
import { noise } from '../world/maths.js';

export function paint(g, hex) {
  const c = new THREE.Color(hex), n = g.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) c.toArray(a, i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  return g;
}
export function merge(list) {
  const gs = list.map(g => (g.index ? g.toNonIndexed() : g)), out = new THREE.BufferGeometry();
  for (const k of ['position', 'normal', 'color']) {
    const a = new Float32Array(gs.reduce((s, g) => s + g.attributes[k].array.length, 0)); let o = 0;
    for (const g of gs) { a.set(g.attributes[k].array, o); o += g.attributes[k].array.length; }
    out.setAttribute(k, new THREE.BufferAttribute(a, 3));
  }
  return out;
}
// A block, or for rock a block with a roughened surface. The top stays level, so feet meet it.
export function blockGeometry(b) {
  if (b.shape || b.tilt) {
    const round = Math.min(b.w, b.h, b.d) > 0.5 || b.h > 2 ? 12 : 8;
    let g = b.shape ? new THREE.CylinderGeometry(0.5, 0.5, 1, round) : new THREE.BoxGeometry(1, 1, 1);
    if (b.shape === 'x') g.rotateZ(Math.PI / 2); if (b.shape === 'z') g.rotateX(Math.PI / 2);
    g.scale(b.w, b.h, b.d); if (b.tilt) g.rotateX(b.tilt);
    return paint(g.rotateY(b.rot).translate(b.cx, b.cy, b.cz), b.col);
  }
  if (!b.rock) return paint(new THREE.BoxGeometry(b.w, b.h, b.d).rotateY(b.rot).translate(b.cx, b.cy, b.cz), b.col);
  const n = v => Math.max(1, Math.min(8, Math.round(v / 2.2)));
  const g = new THREE.BoxGeometry(b.w, b.h, b.d, n(b.w), n(b.h), n(b.d)).rotateY(b.rot).translate(b.cx, b.cy, b.cz), p = g.attributes.position;
  const small = Math.min(b.w, b.h, b.d) < 4 ? 0.22 : 0.5;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), level = y > b.cy + b.h / 2 - 0.01;
    // Move corners inwards or outwards by position, so shared corners stay joined.
    p.setX(i, x + noise(y * 0.9 + 7, z * 0.8 + x) * small * Math.sign(x - b.cx) * (level ? 0.3 : 1));
    p.setZ(i, z + noise(y * 0.7 + 31, x * 0.8 + z) * small * Math.sign(z - b.cz) * (level ? 0.3 : 1));
  }
  const q = paint(g.toNonIndexed(), b.col), c = q.attributes.color;
  for (let i = 0; i < c.count; i += 3) { const v = 0.9 + 0.2 * Math.abs(Math.sin(i * 7.3)); for (let k = i; k < i + 3; k++) c.setXYZ(k, c.getX(k) * v, c.getY(k) * v, c.getZ(k) * v); }
  q.computeVertexNormals();
  return q;
}

// ---- building shapes in code: every piece has position, normal and colour and no index, so pieces can be merged ----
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

// Colour from dark at the bottom to light at the top.
export function shade(g, low, high, y0, y1) {
  const a = new THREE.Color(low), b = new THREE.Color(high), c = new THREE.Color(), p = g.attributes.position, out = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) c.lerpColors(a, b, Math.min(1, Math.max(0, (p.getY(i) - y0) / (y1 - y0)))).toArray(out, i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(out, 3)); return g;
}

export const at = (g, x, y, z, rx = 0, ry = 0, rz = 0) => g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ'))).translate(x, y, z);
export const drum = (r, h, x, y, z, col, sides = 12, r2 = r) => paint(new THREE.CylinderGeometry(r2, r, h, sides).translate(x, y, z), col);
export const ball = (r, x, y, z, col, w = 12, h = 8) => paint(new THREE.SphereGeometry(r, w, h).translate(x, y, z), col);
export const ring = (r, t, col, a = 8, b = 24) => paint(new THREE.TorusGeometry(r, t, a, b), col);
