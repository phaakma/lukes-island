// Dressing for the outdoors: roofs, the four Wrecks, bushes, writing, the Bridge repair and the beach party.
import * as THREE from 'three';
import { noise, rng } from '../world/maths.js';
import { at, ball, box, drum, merge, paint, shade, tube } from './geometry.js';
import { glow, signs, solid } from './materials.js';
import { planePieces } from './plane.js';

const WRECKS = {
  'Holly Dolly': { YELLOW: 0x7fa9a4, RED: 0xe0a0a8, GREY: 0xaab0a8, PATCH: 0xc9b48a }, 'The Talianator': { YELLOW: 0x6f7f4a, RED: 0xc8742c, GREY: 0x9a9d90, PATCH: 0x8c7a4a },
  "Sophia's Revenge": { YELLOW: 0x8a3b4c, RED: 0x2f2c33, GREY: 0x8f8d8c, PATCH: 0xb98a6a }, 'Nic Cage': { YELLOW: 0x5b7fa6, RED: 0xf0e6cc, GREY: 0xa2a7a8, PATCH: 0x9a8a70 },
};
const tri = (pos, col) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos.flat(), 3)); g.computeVertexNormals(); return paint(g, col); };
const quad = (a, b, c, d, col) => tri([a, b, c, a, c, d], col);

function roof(r) { // made at the origin, then turned and moved
  const l = [], over = r.arch ? 0.6 : 0.5, W = r.w / 2, D = r.d / 2, metal = 0x8d8f86, rust = 0x9a7a5e;
  if (r.arch) {
    const up = 3.6, n = 14, p = i => { const a = Math.PI * (1 - i / n); return [Math.cos(a) * (W + 0.35), Math.sin(a) ** 0.8 * up]; };
    for (let i = 0; i < n; i++) { const [x0, y0] = p(i), [x1, y1] = p(i + 1), len = Math.hypot(x1 - x0, y1 - y0); l.push(at(paint(new THREE.BoxGeometry(len + 0.05, 0.14, r.d + over * 2), [metal, 0x96988f, rust, metal, 0x86887f][(i * 3 + (r.w | 0)) % 5]), (x0 + x1) / 2, (y0 + y1) / 2, 0, 0, 0, Math.atan2(y1 - y0, x1 - x0))); }
    for (const z of [-D, -D + 0.3, D - 0.3, D]) { const f = []; for (let i = 0; i < n; i++) { const a = [...p(i), z], b = [...p(i + 1), z], c = [0, 0, z]; f.push(...(z === -D || z === D - 0.3 ? [c, a, b] : [c, b, a])); } l.push(tri(f, 0x9aa19c)); }
    for (let z = -D + 4; z < D - 1; z += 5) for (let i = 1; i < n; i++) { const a = p(i - 1), b = p(i); l.push(tube([a[0] * 0.98, a[1] - 0.16, z], [b[0] * 0.98, b[1] - 0.16, z], 0.07, 0x5c6060, 4)); }
  } else {
    const up = 1.35, a = Math.atan2(up, D + over), len = Math.hypot(D + over, up), col = [0x8b5e48, 0x7d6a55, 0x6f7a68][Math.round(r.w * 3 + r.d) % 3];
    for (const s of [-1, 1]) l.push(at(paint(new THREE.BoxGeometry(r.w + 0.8, 0.12, len), col), 0, up / 2 + 0.06 - over * 0.12, s * (D + over) / 2, s * a), ...[0.25, 0.5, 0.75].map(t => at(paint(new THREE.BoxGeometry(r.w + 0.84, 0.05, 0.08), 0x5d4a3a), 0, up * (1 - t) + 0.1, s * (D + over) * t, s * a)));
    for (const x of [-W, W]) for (const s of [-1, 1]) l.push(tri(s > 0 ? [[x + 0.15, 0, D], [x + 0.15, 0, -D], [x + 0.15, up * 0.92, 0]] : [[x - 0.15, 0, -D], [x - 0.15, 0, D], [x - 0.15, up * 0.92, 0]], 0xa39a86));
    for (let x = -W + 1.5; x < W; x += 2.4) l.push(tube([x, 0.05, -D], [x, 0.05, D], 0.07, 0x6e5138, 4)); l.push(box(r.w + 0.9, 0.12, 0.3, 0, up + 0.08, 0, 0x5d4a3a));
  }
  return merge(l).rotateY(r.rot).translate(r.cx, r.y, r.cz);
}
function bush([x, y, z, s, turn]) {
  const R = rng(Math.round(turn * 100) + 500), l = [];
  for (let i = 0; i < 5; i++) { const a = turn + i * 1.26, q = i ? s * 0.55 : 0, r = s * (i ? 0.55 + R() * 0.2 : 0.8), g = new THREE.IcosahedronGeometry(r, 1), p = g.attributes.position; for (let k = 0; k < p.count; k++) { const n = 1 + noise(p.getX(k) * 4 + i, p.getY(k) * 4 + p.getZ(k) * 3) * 0.35; p.setXYZ(k, p.getX(k) * n, p.getY(k) * n * 0.85, p.getZ(k) * n); } g.computeVertexNormals(); l.push(shade(g, 0x2f5336, 0x7f9a4d, -r, r).translate(x + Math.cos(a) * q, y + r * 0.6, z + Math.sin(a) * q)); }
  return l;
}
function palm([x, y, z, s, turn]) {
  const l = [], c = Math.cos(turn), n = Math.sin(turn), p = t => [x + c * t * t * 1.6 * s, y - 0.2 + t * 6.4 * s, z + n * t * t * 1.6 * s];
  for (let i = 0; i < 7; i++) { const a = p(i / 7), b = p((i + 1) / 7), g = new THREE.CylinderGeometry(0.15 * s * (1 - i * 0.05), 0.2 * s * (1 - i * 0.05), 1.02 * s, 7).toNonIndexed(); l.push(paint(g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize())).translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), i % 2 ? 0x9a7650 : 0x876443)); }
  const [tx, ty, tz] = p(1);
  for (let i = 0; i < 11; i++) { const a = turn + i * 2.4, up = 0.55 + (i % 3) * 0.3, len = 3.1 * s, d = [Math.cos(a), Math.sin(a)], q = (t, side) => { const w = Math.sin(Math.min(1, t * 1.15 + 0.08) * Math.PI) * 0.42 * s, drop = side ? w * 0.45 : 0; return [tx + d[0] * len * t - d[1] * side * w, ty + (up * t - 1.75 * t * t) * 1.5 * s - drop, tz + d[1] * len * t + d[0] * side * w]; };
    for (let k = 0; k < 5; k++) for (const side of [-1, 1]) { const A = q(k / 5, 0), B = q((k + 1) / 5, 0), C = q((k + 1) / 5, side), D = q(k / 5, side), col = side > 0 ? 0x6f9444 : 0x5a8040; l.push(side > 0 ? quad(A, D, C, B, col) : quad(A, B, C, D, col), side > 0 ? quad(A, B, C, D, 0x4a6b36) : quad(A, D, C, B, 0x4a6b36)); } }
  for (let i = 0; i < 3; i++) l.push(ball(0.15 * s, tx + Math.cos(i * 2.1) * 0.2 * s, ty - 0.18 * s, tz + Math.sin(i * 2.1) * 0.2 * s, 0x6e4a2c, 7, 5));
  return l;
}

export function addDressing(root, w) {
  const S = w.spots, mat = solid(), add = (list, m = mat) => { const q = new THREE.Mesh(merge(list), m); q.castShadow = q.receiveShadow = true; root.add(q); return q; };
  const groups = {}; for (const r of w.roofs) (groups[Math.round(r.cx / 160) + ',' + Math.round(r.cz / 160)] ||= []).push(roof(r)); Object.values(groups).forEach(l => add(l));
  add(w.bushes.flatMap(bush), solid({ flatShading: false }));

  // ---- the four Wrecks, each without the parts that somebody took ----
  const names = [];
  for (const k of w.wrecks) {
    const { main, pieces } = planePieces(WRECKS[k.name]), list = [...main, ...Object.entries(pieces).filter(([n]) => !k.has.includes(n)).flatMap(e => e[1])], lie = (dx, dz) => { const [a, b] = k.at(dx, dz); return w.ground(a, b); };
    const pitch = Math.max(-0.12, Math.min(0.12, (lie(0, -2.4) - lie(0, 2.4)) / 4.8)) - 0.02, roll = Math.max(-0.12, Math.min(0.12, (lie(1.35, 0) - lie(-1.35, 0)) / 2.7)) + (k.x * 7 % 2 > 1 ? 0.05 : -0.05);
    const M = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(pitch, k.rot, roll, 'YXZ')).setPosition(k.x, k.y - 0.12, k.z), rust = merge(list), c = rust.attributes.color, p = rust.attributes.position;
    for (let i = 0; i < p.count; i += 3) { const n = noise(p.getX(i) * 1.3 + k.x, p.getZ(i) * 1.1 + p.getY(i) * 1.4), t = n > 0.25 ? 0.72 : 0.94 + n * 0.12; for (let q = i; q < i + 3; q++) c.setXYZ(q, c.getX(q) * t, c.getY(q) * t * 0.97, c.getZ(q) * t * 0.92); }
    add([rust.applyMatrix4(M)]);
    const door = k.has.includes('cockpit door/window'); names.push({ text: k.name, x: 0.755, y: 1.87, z: 0.35, yaw: Math.PI / 2, w: 2.15, h: 0.78, style: 'name', by: M }, { text: k.name, x: -0.775, y: door ? 1.8 : 1.87, z: door ? 0.92 : 0.35, yaw: -Math.PI / 2, w: door ? 1.12 : 2.15, h: door ? 0.5 : 0.78, style: 'name', by: M });
  }
  const writing = signs([...w.signs, ...names]); root.add(writing);

  // ---- the Bridge, once mended ----
  const k = w.bridge.deck, n = Math.ceil(k.d / 0.42), planks = add(Array.from({ length: n }, (_, i) => at(paint(new THREE.BoxGeometry(k.w, 0.12, 0.38), i % 3 ? 0xc39a63 : 0xb0884f), (i * 7 % 5 - 2) * 0.04, -0.06, -k.d / 2 + (i + 0.5) * k.d / n, 0, (i * 5 % 3 - 1) * 0.012)));
  planks.position.set(k.cx, k.top, k.cz); planks.rotation.y = k.rot;

  // ---- the party ----
  const P = S.party, PINK = 0xf27a9b, CREAM = 0xfff3df, W = P.w / 2 + 0.3, D = P.d / 2 + 0.3, cloth = [], bulbs = [], AQUA = 0x43b8b0, YELLOW = 0xf2c14a, R = rng(3);
  const eave = 3.0, peaks = x => 5.4 - 0.55 * Math.sin(Math.abs(Math.cos(x / P.w * Math.PI * 1.5)) * Math.PI / 2), N = 14;
  for (let i = 0; i < N; i++) { const x0 = -W + 2 * W * i / N, x1 = -W + 2 * W * (i + 1) / N, col = i % 2 ? CREAM : PINK;
    for (const s of [-1, 1]) { const y0 = peaks(x0), y1 = peaks(x1), m = 0.5, sag = 0.28, A = [x0, y0, 0], B = [x1, y1, 0], C = [x1, (y1 + eave) / 2 - sag, s * D * m], E = [x0, (y0 + eave) / 2 - sag, s * D * m], F = [x1, eave, s * D], G = [x0, eave, s * D]; cloth.push(quad(A, B, C, E, col), quad(E, C, F, G, col), tri([[x0, eave, s * D], [x1, eave, s * D], [(x0 + x1) / 2, eave - 0.5, s * D]], i % 2 ? PINK : CREAM)); } }
  for (const s of [-1, 1]) for (let i = 0; i < 10; i++) { const z0 = -D + 2 * D * i / 10, z1 = -D + 2 * D * (i + 1) / 10, h = z => eave + (peaks(W) - eave) * (1 - Math.abs(z) / D); cloth.push(tri([[s * W, eave - 0.02, z0], [s * W, eave - 0.02, z1], [s * W, eave - 0.5, (z0 + z1) / 2]], i % 2 ? PINK : CREAM)); if (h(z0) + h(z1) > eave * 2.3) cloth.push(quad([s * W, eave, z0], [s * W, eave, z1], [s * W, h(z1) - 0.05, z1], [s * W, h(z0) - 0.05, z0], i % 2 ? CREAM : PINK)); }
  const party = l => merge(l).rotateY(P.rot).translate(P.x, P.y, P.z), local = (dx, y, dz) => { const [a, b] = P.at(dx, dz); return [a, y, b]; };
  const marquee = party(cloth.splice(0)); // the rest is made where it stands
  // bunting from the marquee to the palms and poles, and small lamps along the edges
  const string = (a, b, sag, flags) => { const len = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), n2 = Math.round(len / 0.55), q = t => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - Math.sin(t * Math.PI) * sag, a[2] + (b[2] - a[2]) * t]; for (let i = 0; i < n2; i++) { const u = q(i / n2), v = q((i + 1) / n2); cloth.push(tube(u, v, 0.012, 0x4a4036, 3)); const col = [PINK, YELLOW, AQUA, CREAM, 0xe8662c][i % 5]; if (flags) { const d = [(v[0] - u[0]) * 0.8, (v[1] - u[1]) * 0.8, (v[2] - u[2]) * 0.8]; cloth.push(tri([u, [u[0] + d[0], u[1] + d[1], u[2] + d[2]], [u[0] + d[0] / 2, u[1] + d[1] / 2 - 0.42, u[2] + d[2] / 2]], col)); } else bulbs.push(ball(0.055, v[0], v[1] - 0.07, v[2], [0xffe08a, 0xff9ab4, 0x9af0e6, 0xffd0a0][i % 4], 6, 4)); } };
  const corner = (sx, sz) => local(sx * W, P.y + eave, sz * D), top = q => { const s = q[3]; return [q[0] + Math.cos(q[4]) * 1.2 * s, q[1] + 5.4 * s, q[2] + Math.sin(q[4]) * 1.2 * s]; }, palms = S.palms, near = c => palms.map(top).sort((a, b) => Math.hypot(a[0] - c[0], a[2] - c[2]) - Math.hypot(b[0] - c[0], b[2] - c[2]))[0];
  for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const c = corner(sx, sz); string(c, near(c), 1, true); }
  for (const [a, b] of [[[-1, 1], [1, 1]], [[-1, -1], [1, -1]], [[-1, -1], [-1, 1]], [[1, -1], [1, 1]]]) string(corner(...a), corner(...b), 0.35, false); string(local(-W, P.y + 4, 0), local(W, P.y + 4, 0), 0.5, false);
  (S.umbrellas || []).forEach(([x, y, z, i]) => { const cols = [[PINK, CREAM], [AQUA, CREAM], [YELLOW, CREAM], [0xe8662c, CREAM], [0x8a6fc0, CREAM]][i % 5]; for (let a = 0; a < 10; a++) { const p = q => [x + Math.cos(q * 0.628) * 1.5, y - 0.45, z + Math.sin(q * 0.628) * 1.5]; cloth.push(tri([[x, y + 0.12, z], p(a + 1), p(a)], cols[a % 2])); } });
  add([marquee, ...cloth], solid({ side: THREE.DoubleSide }));
  add(palms.flatMap(palm)); root.add(new THREE.Mesh(merge(bulbs), glow()));
  { // the net
    const n2 = S.net, l = []; for (let x = -n2.w / 2; x <= n2.w / 2 + 0.01; x += 0.2) l.push(box(0.018, n2.top - n2.low, 0.018, x, (n2.top + n2.low) / 2 - n2.y, 0, 0x3a4340)); for (let y = n2.low; y < n2.top; y += 0.2) l.push(box(n2.w, 0.018, 0.018, 0, y - n2.y, 0, 0x3a4340)); for (const y of [n2.low, n2.top]) l.push(box(n2.w, 0.07, 0.03, 0, y - n2.y, 0, 0xfff3df)); const net = add(l); net.position.set(n2.x, n2.y, n2.z); net.rotation.y = n2.rot; }
  // the mirror ball and its spots of light on the dance floor
  const disco = new THREE.Mesh(merge([paint(new THREE.IcosahedronGeometry(0.36, 2), 0xdfe8ee), drum(0.02, 0.9, 0, 0.75, 0, 0x35383a, 5)]), solid({ emissive: 0x556070 })); disco.position.set(S.disco[0], S.disco[1] + 0.15, S.disco[2]); root.add(disco);
  const spots = new THREE.Mesh(merge(Array.from({ length: 26 }, (_, i) => { const a = i * 2.4, r = 0.5 + Math.sqrt(R()) * 2.6; return paint(new THREE.CircleGeometry(0.1 + R() * 0.12, 8).rotateX(-Math.PI / 2).translate(Math.cos(a) * r, i * 0.0006, Math.sin(a) * r), [0xff9ab4, 0x9af0e6, 0xffe08a, 0xffffff][i % 4]); })), glow({ transparent: true, opacity: 0.75, depthWrite: false, blending: THREE.AdditiveBlending })); spots.position.set(S.disco[0], P.y + 0.16, S.disco[2]); root.add(spots);
  return { planks, update(time, on) { planks.visible = w.bridge.fixed; spots.visible = on; if (on) { disco.rotation.y = time * 0.9; spots.rotation.y = -time * 0.45; } } };
}
