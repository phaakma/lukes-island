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
