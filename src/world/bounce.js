// What a beach ball bounces off: every drawn thing as a simple shape, kept apart from the walls that stop Luke. No three.js.
import { homeAt, SUMMIT } from './layout.js';
import { clamp } from './maths.js';
import { grown } from './stuff.js';
import { X, Z } from './world.js';
import { BELOW, SUB } from './below.js';

const CELL = 4, OUT = { nx: 0, ny: 0, nz: 0, d: 0 };
// The three directions of something turned by yaw, then pitch, then roll (three.js order YXZ).
export function axes(yaw, pitch = 0, roll = 0) {
  const c = Math.cos(yaw), s = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch), cr = Math.cos(roll), sr = Math.sin(roll);
  return [[c * cr + s * sp * sr, cp * sr, -s * cr + c * sp * sr], [-c * sr + s * sp * cr, cp * cr, s * sr + c * sp * cr], [s * cp, -sp, c * cp]];
}
const bounds = (o, x, y, z, ex, ey, ez) => Object.assign(o, { x0: x - ex, x1: x + ex, y0: y - ey, y1: y + ey, z0: z - ez, z1: z + ez });
// round: which side a cylinder's length runs along (0, 1 or 2)
export function block(x, y, z, w, h, d, m = axes(0), round = -1, from = null) {
  const half = [w / 2, h / 2, d / 2]; let [a, b, c] = m; if (round >= 0) { const [i, j, k] = [[1, 0, 2], [0, 1, 2], [0, 2, 1]][round], r = (half[i] + half[k]) / 2, n = [half[i], half[j], half[k]]; [a, b, c] = [m[i], m[j], m[k]]; half[0] = half[2] = r; half[1] = n[1]; }
  const e = i => Math.abs(a[i]) * half[0] + Math.abs(b[i]) * half[1] + Math.abs(c[i]) * half[2];
  return bounds({ kind: 'block', x, y, z, half, a, b, c, round: round >= 0, from }, x, y, z, e(0), e(1), e(2));
}
export const egg = (x, y, z, r, up) => bounds({ kind: 'egg', x, y, z, r, up }, x, y, z, r, up, r);
// A cone points up, or hangs down when its top is given below its base.
export const cone = (x, z, r, base, tip) => { const low = Math.min(base, tip), top = Math.max(base, tip); return Object.assign(upright(x, z, r, low, top), { hangs: tip < base, top }); };
const upright = (x, z, r, low, top) => bounds({ kind: 'cone', x, z, r, low, tall: top - low }, x, (low + top) / 2, z, r, (top - low) / 2, r);
export function sheet(p, q, r) { const lo = i => Math.min(p[i], q[i], r[i]), hi = i => Math.max(p[i], q[i], r[i]); return { kind: 'sheet', p, q, r, x0: lo(0), x1: hi(0), y0: lo(1), y1: hi(1), z0: lo(2), z1: hi(2) }; }

function onSheet({ p, q, r }, x, y, z) { // the nearest point of a triangle
  const ab = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], ac = [r[0] - p[0], r[1] - p[1], r[2] - p[2]], dot = (u, a, b, c) => u[0] * a + u[1] * b + u[2] * c, at = (v, w) => [p[0] + ab[0] * v + ac[0] * w, p[1] + ab[1] * v + ac[1] * w, p[2] + ab[2] * v + ac[2] * w];
  const d1 = dot(ab, x - p[0], y - p[1], z - p[2]), d2 = dot(ac, x - p[0], y - p[1], z - p[2]); if (d1 <= 0 && d2 <= 0) return p;
  const d3 = dot(ab, x - q[0], y - q[1], z - q[2]), d4 = dot(ac, x - q[0], y - q[1], z - q[2]); if (d3 >= 0 && d4 <= d3) return q;
  const vc = d1 * d4 - d3 * d2; if (vc <= 0 && d1 >= 0 && d3 <= 0) return at(d1 / (d1 - d3), 0);
  const d5 = dot(ab, x - r[0], y - r[1], z - r[2]), d6 = dot(ac, x - r[0], y - r[1], z - r[2]); if (d6 >= 0 && d5 <= d6) return r;
  const vb = d5 * d2 - d1 * d6; if (vb <= 0 && d2 >= 0 && d6 <= 0) return at(0, d2 / (d2 - d6));
  const va = d3 * d6 - d5 * d4; if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) { const w = (d4 - d3) / (d4 - d3 + d5 - d6); return at(1 - w, w); }
  const k = 1 / (va + vb + vc); return at(vb * k, vc * k);
}
// Does a ball of radius R touch this shape? If so: which way is out, and how far its middle is from the surface (negative inside).
export function touch(s, x, y, z, R, old) {
  if (s.from?.off || s.shut?.() || x < s.x0 - R || x > s.x1 + R || y < s.y0 - R || y > s.y1 + R || z < s.z0 - R || z > s.z1 + R) return null;
  const o = OUT; let nx, ny, nz, d;
  if (s.kind === 'block') {
    const { a, b, c, half: h } = s, dx = x - s.x, dy = y - s.y, dz = z - s.z, u = dx * a[0] + dy * a[1] + dz * a[2], v = dx * b[0] + dy * b[1] + dz * b[2], w = dx * c[0] + dy * c[1] + dz * c[2]; let e, f, g;
    if (s.round) {
      const r = Math.hypot(u, w) || 1e-6, k = Math.min(1, h[0] / r); e = u - u * k; f = v - clamp(v, -h[1], h[1]); g = w - w * k; d = Math.hypot(e, f, g);
      if (d < 1e-6) { if (h[1] - Math.abs(v) < h[0] - r) { e = g = 0; f = Math.sign(v) || 1; d = Math.abs(v) - h[1]; } else { e = u / r; f = 0; g = w / r; d = r - h[0]; } } else { e /= d; f /= d; g /= d; }
    } else {
      e = u - clamp(u, -h[0], h[0]); f = v - clamp(v, -h[1], h[1]); g = w - clamp(w, -h[2], h[2]); d = Math.hypot(e, f, g);
      if (d < 1e-6) { const i = h[0] - Math.abs(u), j = h[1] - Math.abs(v), k = h[2] - Math.abs(w); e = f = g = 0; if (j <= i && j <= k) { f = Math.sign(v) || 1; d = -j; } else if (i <= k) { e = Math.sign(u) || 1; d = -i; } else { g = Math.sign(w) || 1; d = -k; } } else { e /= d; f /= d; g /= d; }
    }
    if (d >= R) return null; nx = a[0] * e + b[0] * f + c[0] * g; ny = a[1] * e + b[1] * f + c[1] * g; nz = a[2] * e + b[2] * f + c[2] * g;
  } else if (s.kind === 'egg') {
    const dx = x - s.x, dy = y - s.y, dz = z - s.z, k = Math.hypot(dx / s.r, dy / s.up, dz / s.r) || 1e-6; nx = dx / s.r / s.r; ny = dy / s.up / s.up; nz = dz / s.r / s.r; const l = Math.hypot(nx, ny, nz) || 1; if (l === 1 && !ny) ny = 1; nx /= l; ny /= l; nz /= l; d = (dx * nx + dy * ny + dz * nz) * (1 - 1 / k); if (d >= R) return null;
  } else if (s.kind === 'cone') {
    const dx = x - s.x, dz = z - s.z, r = Math.hypot(dx, dz) || 1e-6, v = s.hangs ? s.top - y : y - s.low, L = Math.hypot(s.tall, s.r), slant = (r * s.tall + v * s.r - s.r * s.tall) / L; let e, f;
    if (v > 0 && slant < 0) { if (v < -slant) { e = 0; f = -1; d = -v; } else { e = s.tall / L; f = s.r / L; d = slant; } }
    else { let a = Math.min(r, s.r), b = 0; if (v > 0) { const t = clamp(((s.r - r) * s.r + v * s.tall) / L / L, 0, 1); a = s.r * (1 - t); b = s.tall * t; } e = r - a; f = v - b; d = Math.hypot(e, f) || 1e-6; e /= d; f /= d; }
    if (d >= R) return null; nx = dx / r * e; ny = s.hangs ? -f : f; nz = dz / r * e;
  } else {
    const q = onSheet(s, x, y, z); nx = x - q[0]; ny = y - q[1]; nz = z - q[2]; d = Math.hypot(nx, ny, nz); if (d >= R) return null;
    if (d < 1e-4) { nx = old[0] - q[0]; ny = old[1] - q[1]; nz = old[2] - q[2]; d = 0; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l; } else { nx /= d; ny /= d; nz /= d; }
  }
  o.nx = nx; o.ny = ny; o.nz = nz; o.d = d; return o;
}

const drawn = b => block(b.cx, b.cy, b.cz, b.w, b.h, b.d, axes(b.rot, b.tilt || 0), b.shape ? 'xyz'.indexOf(b.shape) : -1, b);
// Something with parts, each [across, up, along, width, height, depth], standing at a place.
export const placed = (parts, x, y, z, m) => parts.map(([a, b, c, w, h, d]) => block(x + m[0][0] * a + m[1][0] * b + m[2][0] * c, y + m[0][1] * a + m[1][1] * b + m[2][1] * c, z + m[0][2] * a + m[1][2] * b + m[2][2] * c, w, h, d, m));

// ---- aeroplanes: Luke's and the four Wrecks ----
const PLANE = [[0, 1.9, -1.45, 1.35, 1.25, 1.1], [0, 2.25, 0.35, 1.46, 1.95, 2.4], [0, 2.25, 2.3, 1.1, 1.4, 1.7], [0, 2.42, 4.2, 0.55, 0.7, 2.2], [-0.2, 3.38, -0.2, 1.5, 0.22, 1.8], [3.45, 3.4, -0.2, 5.9, 0.24, 1.7], [0, 2.62, 4.95, 3.5, 0.1, 0.95], [0, 3.25, 5.2, 0.1, 1.5, 1.1], [-1.35, 0.42, 0, 0.7, 0.72, 6.6], [1.35, 0.42, 0, 0.7, 0.72, 6.6]];
const FITTED = { 'left wing': [-3.7, 3.4, -0.2, 5.4, 0.24, 1.7], engine: [0, 1.9, -2.85, 1.15, 1.2, 1.75], propeller: [0, 1.9, -3.95, 1.6, 1.6, 0.3], radiator: [0, 1.15, -2.5, 0.6, 0.4, 1.3] };
export const planeParts = has => PLANE.concat(Object.keys(FITTED).filter(has).map(n => FITTED[n]));
export function wreckPose(w, k) { // how a Wreck lies on the ground
  const lie = (dx, dz) => { const [a, b] = k.at(dx, dz); return w.ground(a, b); };
  return { x: k.x, y: k.y - 0.12, z: k.z, yaw: k.rot, pitch: clamp((lie(0, -2.4) - lie(0, 2.4)) / 4.8, -0.12, 0.12) - 0.02, roll: clamp((lie(1.35, 0) - lie(-1.35, 0)) / 2.7, -0.12, 0.12) + (k.x * 7 % 2 > 1 ? 0.05 : -0.05) };
}
export function planePose(w) { // how the Plane lies on the beach
  const { x, z, yaw } = w.plane, c = Math.cos(yaw), s = Math.sin(yaw), under = (dx, dz) => w.ground(x + dx * c + dz * s, z - dx * s + dz * c), left = under(-1.35, 0), right = Math.max(under(1.35, 0), -0.45), end = dz => Math.max(-0.4, (under(-1.35, dz) + under(1.35, dz)) / 2);
  return { x, y: (left + right) / 2 - 0.1, z, yaw, pitch: (end(-2.4) - end(2.4)) / 4.8 - 0.035, roll: (right - left) / 2.7 };
}

// ---- roofs, as they are drawn ----
function roofShapes(r) {
  const l = [], W = r.w / 2, D = r.d / 2, c = Math.cos(r.rot), n = Math.sin(r.rot), at = ([a, y, b]) => [r.cx + a * c + b * n, r.y + y, r.cz - a * n + b * c];
  if (r.arch) {
    const N = 14, p = i => { const a = Math.PI * (1 - i / N); return [Math.cos(a) * (W + 0.35), Math.sin(a) ** 0.8 * 3.6]; };
    for (let i = 0; i < N; i++) { const [xa, ya] = p(i), [xb, yb] = p(i + 1), [x, y, z] = at([(xa + xb) / 2, (ya + yb) / 2, 0]); l.push(block(x, y, z, Math.hypot(xb - xa, yb - ya) + 0.05, 0.14, r.d + 1.2, axes(r.rot, 0, Math.atan2(yb - ya, xb - xa)))); for (const e of [-D, D]) l.push(sheet(at([0, 0, e]), at([xa, ya, e]), at([xb, yb, e]))); }
  } else {
    const up = 1.35, over = 0.5, a = Math.atan2(up, D + over), len = Math.hypot(D + over, up);
    for (const s of [-1, 1]) { const [x, y, z] = at([0, up / 2 + 0.06 - over * 0.12, s * (D + over) / 2]); l.push(block(x, y, z, r.w + 0.8, 0.12, len, axes(r.rot, s * a)), sheet(at([s * W, 0, D]), at([s * W, 0, -D]), at([s * W, up * 0.92, 0]))); }
    { const [x, y, z] = at([0, up + 0.08, 0]); l.push(block(x, y, z, r.w + 0.9, 0.12, 0.3, axes(r.rot))); } // along the top
    for (let x = -W + 1.5; x < W; x += 2.4) { const [a, y, b] = at([x, 0.05, 0]); l.push(block(a, y, b, 0.14, 0.14, r.d, axes(r.rot))); } // beams
  }
  return l;
}
export function marquee(P) { // the cloth roof, as sheets of [across, up, along]
  const W = P.w / 2 + 0.3, D = P.d / 2 + 0.3, eave = 3, N = 14, peak = x => 5.4 - 0.55 * Math.sin(Math.abs(Math.cos(x / P.w * Math.PI * 1.5)) * Math.PI / 2); return { W, D, eave, N, peak };
}
function party(w) {
  const S = w.spots, l = [], P = S.party, { W, D, eave, N, peak } = marquee(P), at = (a, y, b) => { const [x, z] = P.at(a, b); return [x, P.y + y, z]; }, four = (a, b, c, d) => l.push(sheet(a, b, c), sheet(a, c, d));
  for (let i = 0; i < N; i++) for (const s of [-1, 1]) { const a = -W + 2 * W * i / N, b = a + 2 * W / N, mid = x => (peak(x) + eave) / 2 - 0.28, A = at(a, peak(a), 0), B = at(b, peak(b), 0), C = at(b, mid(b), s * D / 2), E = at(a, mid(a), s * D / 2); four(A, B, C, E); four(E, C, at(b, eave, s * D), at(a, eave, s * D)); }
  for (const s of [-1, 1]) l.push(sheet(at(s * W, eave, -D), at(s * W, eave, D), at(s * W, peak(W), 0)));
  for (const [x, y, z] of S.umbrellas || []) l.push(cone(x, z, 1.5, y - 0.45, y + 0.12));
  for (const [x, y, z, s, turn] of S.palms) { // a leaning trunk, and its leaves
    const p = t => [x + Math.cos(turn) * t * t * 1.6 * s, y - 0.2 + t * 6.4 * s, z + Math.sin(turn) * t * t * 1.6 * s];
    for (let i = 0; i < 7; i++) { const a = p(i / 7), b = p((i + 1) / 7), v = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], n = Math.hypot(...v), flat = Math.hypot(v[0], v[2]); l.push(block((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, 0.38 * s, n, 0.38 * s, axes(Math.atan2(v[0], v[2]), Math.atan2(flat, v[1])), 1)); }
    const [a, b, c] = p(1); l.push(egg(a, b + 0.1 * s, c, 2.3 * s, 0.7 * s));
  }
  l.push(egg(S.disco[0], S.disco[1] + 0.15, S.disco[2], 0.36, 0.36)); const N2 = S.net; l.push(block(N2.x, (N2.low + N2.top) / 2, N2.z, N2.w, N2.top - N2.low, 0.04, axes(N2.rot))); return l;
}

function plants(sp, l) { // trees and rocks
  for (const [x, y, z, s] of sp.trees) { const t = s * grown(x, z), f = y - 0.1 * s; l.push(block(x, f + 0.9 * t, z, 0.54 * s, 2.4 * t, 0.54 * s, undefined, 1), cone(x, z, 2.45 * s, f + 1.3 * t, f + 9.9 * t)); }
  for (const [x, y, z, s] of sp.rocks) l.push(egg(x, y - 0.2 * s, z, 1.08 * s, 0.8 * 0.7 * s * grown(x, z)));
}
function build(sp) {
  const l = [], known = new Set(sp.boxes), out = !!sp.bridge;
  for (const b of out ? sp.boxes : sp.boxes.concat(sp.solids.filter(k => !known.has(k) && !k.duck))) {
    const top = b.cy + b.h / 2;
    if (b.h < 0.16 && !b.tilt && (top < sp.ground(b.cx, b.cz) + 0.14 || sp.decks.some(k => Math.abs(top - k.top) < 0.03 && Math.hypot(b.cx - k.cx, b.cz - k.cz) < k.d / 2 + k.w / 2))) continue; // flat on the floor: planks, rugs, rails and painted lines
    l.push(drawn(b));
  }
  for (const q of sp.signs) if (q.w) l.push(block(q.x, q.y, q.z, q.w, q.h, 0.03, axes(q.yaw)));
  if (!out) {
    if (sp.id === 'mine') { for (const [x, , z, r] of sp.spots.heaps) l.push(cone(x, z, r * 1.05, -0.05, r * 0.6)); for (const [x, y, z, r] of sp.stones) if (r > 0.1) l.push(egg(x, y, z, r * 0.85, r * 0.85)); for (const k of sp.knobs) l.push(egg(k.x, k.y, k.z, 0.3, 0.3)); }
    if (sp.id === 'sea') for (const [x, y, z, k] of sp.spikes) l.push(cone(x, z, k * 0.28, y + k, y));
    if (sp.id === 'below') {
      const { x, z } = SUB, [x0, x1, z0, z1] = BELOW.water, [mx, my, mz] = sp.spots.model, [gx, gy, gz] = sp.spots.gramophone, tube = (a, b, c, r, h) => block(x + a, b, z + c, r * 2, h, r * 2, undefined, 1);
      l.push(block(x, -0.95, z, 2.6, 2.6, 13), block(x, -0.8, z - 6.7, 1.3, 1.2, 1), block(x, -0.7, z + 5.6, 3.9, 0.1, 0.8), block(x, 0, z + 6.8, 0.08, 1, 0.9), tube(0, 2.6, -0.5, 0.42, 0.4), tube(0.2, 3.1, -1.2, 0.07, 1.6), ...[-1, 1].map(s => block(x + s * 1.15, 0.72, z, 0.05, 0.72, 10)));
      l.push(egg(gx - 0.1, gy + 0.4, gz - 0.1, 0.4, 0.45), cone(mx + (SUMMIT[0] - 530) / 260, mz + (SUMMIT[1] - 635) / 260, 0.45, my, my + 0.9));
      for (const [a, b, w, d] of [[x0 - 0.5, (z0 + z1) / 2, 1, z1 - z0 + 2], [x1 + 0.5, (z0 + z1) / 2, 1, z1 - z0 + 2], [(x0 + x1) / 2, z0 - 0.5, x1 - x0, 1], [(x0 + x1) / 2, z1 + 0.5, x1 - x0, 1]]) l.push(block(a, -2.05, b, w, 4.1, d)); // the sides of the water
    }
    if (sp.outdoor) plants(sp, l); return l;
  }
  const k = sp.bridge.deck; l.push(Object.assign(block(k.cx, k.top - 0.2, k.cz, k.w, 0.4, k.d, axes(k.rot)), { shut: () => !sp.bridge.fixed }));
  sp.roofs.forEach(r => l.push(...roofShapes(r))); l.push(...party(sp));
  for (const v of sp.wrecks) { const q = wreckPose(sp, v); l.push(...placed(planeParts(n => !v.has.includes(n)), q.x, q.y, q.z, axes(q.yaw, q.pitch, q.roll))); }
  for (const [x, y, z, s] of sp.bushes) l.push(egg(x, y + 0.45 * s, z, 1.1 * s, 0.75 * s));
  plants(sp, l);
  for (const [x, y, turn] of [[703, 226, 0.5], [699.5, 199, 2.1]]) { const [a, b] = homeAt(x, y), wx = X(a), wz = Z(b); l.push(block(wx, sp.ground(wx, wz) + 0.22, wz, 3.6, 0.4, 0.4, axes(turn), 0)); } // driftwood
  for (const q of sp.spots.guns) l.push(block(q.x - 0.5, q.y, q.z, 1.7, 0.2, 0.2));
  return l;
}
const grids = new WeakMap(), NONE = [];
export function around(sp, x, z) { // the shapes near a place
  let m = grids.get(sp); if (!m) { grids.set(sp, m = new Map()); for (const s of build(sp)) for (let i = Math.floor((s.x0 - 0.9) / CELL); i <= (s.x1 + 0.9) / CELL; i++) for (let j = Math.floor((s.z0 - 0.9) / CELL); j <= (s.z1 + 0.9) / CELL; j++) { const k = i * 4096 + j; m.has(k) ? m.get(k).push(s) : m.set(k, [s]); } }
  return m.get(Math.floor(x / CELL) * 4096 + Math.floor(z / CELL)) || NONE;
}
