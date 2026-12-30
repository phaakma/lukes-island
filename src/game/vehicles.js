// The Jeep, the Boat and the Plane. No three.js.
import { clamp } from '../world/maths.js';
import { TRACE } from '../world/terrain.js';
import { HOME_OFFSET } from '../world/layout.js';
import { X, Z, V } from '../world/world.js';

export const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
export const from = (v, dx, dz) => [v.x + dx * Math.cos(v.yaw) + dz * Math.sin(v.yaw), v.z - dx * Math.sin(v.yaw) + dz * Math.cos(v.yaw)];
export const TOP = { jeep: 11, boat: 11, plane: 45 };
export const LAUNCH = { x: X(603), z: Z(330), yaw: 0.25 };
const COAST = [...TRACE.mainland, ...TRACE.home.map(([x, y]) => [x + HOME_OFFSET[0], y + HOME_OFFSET[1]])].map(([x, y]) => [X(x), Z(y)]);
export const offshore = (x, z) => { let d = 1e9; for (const c of COAST) d = Math.min(d, Math.hypot(c[0] - x, c[1] - z)); return d; };

export function hitsWall(w, x, z, y, r, tall = 1.7) {
  for (const b of w.solids) {
    if (b.off || b.cy - b.h / 2 > y + tall || b.cy + b.h / 2 < y + 0.5) continue;
    const ax = x - b.cx, az = z - b.cz, far = b.w + b.d + r; if (Math.abs(ax) > far || Math.abs(az) > far) continue;
    const c = Math.cos(b.rot), n = Math.sin(b.rot);
    if (Math.abs(ax * c - az * n) < b.w / 2 + r && Math.abs(ax * n + az * c) < b.d / 2 + r) return true;
  }
  return false;
}
// Can a vehicle stand here? The Jeep needs ground under all four wheels, so it cannot use the plank across the Bridge.
export function jeepFits(w, x, z, y, yaw) {
  if (V(z) < 520 || hitsWall(w, x, z, y, 1)) return false;
  for (const [a, b] of [[-0.8, -1.2], [0.8, -1.2], [-0.8, 1.2], [0.8, 1.2]]) {
    const [px, pz] = from({ x, z, yaw }, a, b), s = w.surface(px, pz, y + 1);
    if (s.h < 0.15 || (!s.deck && s.steep > 0.75) || Math.abs(s.h - y) > 1.4) return false;
  }
  return true;
}
export function boatFits(w, x, z, yaw) {
  for (const b of [-1.9, 0, 1.9]) { const [px, pz] = from({ x, z, yaw }, 0, b); if (w.surface(px, pz, 3).h > -0.6) return false; }
  if (w.bridge?.posts.some(q => [-1.9, 0, 1.9].some(b => { const [px, pz] = from({ x, z, yaw }, 0, b), ax = px - q.x, az = pz - q.z, c = Math.cos(q.rot), n = Math.sin(q.rot); return Math.abs(ax * c - az * n) < q.w / 2 + 1.1 && Math.abs(ax * n + az * c) < q.d / 2 + 1.1; }))) return false;
  return !hitsWall(w, x, z, 0, 1.1, 3);
}
// One step of driving. Returns 'bump', 'crash', 'splash', 'takeoff' or nothing.
export function drive(kind, v, w, i, nose, dt) {
  const plane = kind === 'plane', power = i.fwd, turn = i.side;
  if (power > 0.1) v.v += (v.v < 0 ? 12 : plane ? 7 : 5) * power * dt; else if (power < -0.1) v.v += (v.v > 0 ? 10 : 4) * power * dt; else if (!v.air) v.v -= v.v * (kind === 'jeep' ? 1.2 : 0.5) * dt;
  v.v = clamp(v.v, v.air ? 16 : -3, TOP[kind]);
  let yaw = v.yaw - turn * (v.air ? 0.8 : clamp(v.v / 3, -1, 1) * (plane ? 0.8 : 1.1)) * dt;
  let x = v.x - Math.sin(yaw) * v.v * dt, z = v.z - Math.cos(yaw) * v.v * dt;
  if (plane && v.air) {
    v.pitch += (clamp(nose, -0.45, 0.45) - v.pitch) * Math.min(1, dt * 2.5); v.bank += (-turn * 0.5 - v.bank) * Math.min(1, dt * 3);
    v.yaw = yaw; v.x = x; v.z = z; v.y = Math.min(v.y + v.v * Math.sin(v.pitch) * dt, 260);
    const land = w.ground(x, z);
    if (land > -0.7 && v.y < land + 1) return 'crash';
    if (v.y <= 0) { Object.assign(v, { y: 0, air: false, pitch: 0, bank: 0, v: Math.min(v.v, 14) }); return 'splash'; }
    return;
  }
  const ok = () => (kind === 'jeep' ? jeepFits(w, x, z, v.y, yaw) : boatFits(w, x, z, yaw)); let fits = ok();
  if (!fits && yaw !== v.yaw) { yaw = v.yaw; x = v.x - Math.sin(yaw) * v.v * dt; z = v.z - Math.cos(yaw) * v.v * dt; fits = ok(); } // no room to turn: go straight
  if (!fits) { const hard = Math.abs(v.v) > 3; v.v = 0; return hard ? 'bump' : undefined; }
  v.yaw = yaw; v.x = x; v.z = z;
  if (kind === 'jeep') { // stands on its wheels
    const h = (a, b) => { const [px, pz] = from(v, a, b); return w.surface(px, pz, v.y + 1).h; }, f = (h(-0.8, -1.2) + h(0.8, -1.2)) / 2, r = (h(-0.8, 1.2) + h(0.8, 1.2)) / 2, l = (h(-0.8, -1.2) + h(-0.8, 1.2)) / 2, q = (h(0.8, -1.2) + h(0.8, 1.2)) / 2, k = Math.min(1, dt * 12);
    v.y += ((f + r) / 2 - v.y) * k; v.pitch += (Math.atan2(f - r, 2.4) - v.pitch) * k; v.bank += (Math.atan2(q - l, 1.6) - v.bank) * k;
  }
  if (plane) { v.bank = 0; if (v.v > 17 && nose > 0.06) { v.air = true; v.y = 0.05; v.pitch = 0.1; return 'takeoff'; } }
}
