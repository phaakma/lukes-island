// The far islands as you can just make them out from the top of the Mountain, and from nowhere lower.
import * as THREE from 'three';
import { outline } from '../world/isles.js';
import { GOLDEN } from './golden.js';

const FAR = 2900, LOW = 70, HIGH = 95; // metres away, and how high the eye must be to see nothing, or all of it
export function addHorizon(root) {
  const haze = new THREE.Color(GOLDEN.horizon), list = [];
  const make = (id, dx, dz, tint) => {
    const { points, nx, ny } = outline(id), pos = [], col = [], c = new THREE.Color(), n = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), sun = GOLDEN.sunDir.clone();
    const tri = (p, q, r) => { if (Math.max(p[1], q[1], r[1]) < 1) return; n.crossVectors(a.set(q[0] - p[0], q[1] - p[1], q[2] - p[2]), b.set(r[0] - p[0], r[1] - p[1], r[2] - p[2])).normalize(); c.setScalar(0.9 + 0.2 * Math.max(0, n.dot(sun))); for (const k of [p, q, r]) { pos.push(k[0], Math.max(-3, k[1]), k[2]); col.push(c.r, c.g, c.b); } };
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const k = j * (nx + 1) + i, A = points[k], B = points[k + 1], C = points[k + nx + 1], D = points[k + nx + 2]; tri(A, C, D); tri(A, D, B); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, fog: false })); m.visible = false; m.frustumCulled = false; root.add(m); const o = { m, dx, dz, tint: new THREE.Color(tint), top: points.reduce((q, p) => (p[1] > q[1] ? p : q)) }; list.push(o); return o;
  };
  const west = make('west', -FAR, 0, 0xcfc2ba); make('north', 0, -FAR, 0xc6c6bf); make('glass', FAR, 0, 0xc4d2cc);
  // a wisp of smoke over the volcano
  const wisp = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ fog: false, transparent: true, depthWrite: false, side: THREE.DoubleSide, color: 0xcbbfb8 })); { const v = []; for (let i = 0; i < 7; i++) { const q = k => { const t = k / 7; return [9 + t * 26, t * 95, t * t * 60]; }, [w0, h0, s0] = q(i), [w1, h1, s1] = q(i + 1 - (i === 6 ? 0.3 : 0)), w2 = i === 6 ? 4 : w1; v.push(0, h0, s0 - w0, 0, h0, s0 + w0, 0, h1, s1 + w2, 0, h0, s0 - w0, 0, h1, s1 + w2, 0, h1, s1 - w2); } wisp.geometry.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); }
  wisp.position.set(west.top[0], west.top[1] - 6, west.top[2]); wisp.renderOrder = 2; wisp.frustumCulled = false; west.m.add(wisp);
  return { list, update(eye, on) { const k = on ? Math.min(1, Math.max(0, (eye.y - LOW) / (HIGH - LOW))) : 0; for (const { m, dx, dz, tint } of list) { m.visible = k > 0; if (!m.visible) continue; m.position.set(eye.x + dx, 0, eye.z + dz); m.material.color.lerpColors(haze, tint, k); } wisp.material.opacity = k * 0.55; } };
}
