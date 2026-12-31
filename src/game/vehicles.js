// The Jeep, the Boat and the Plane. No three.js.
import { clamp } from '../world/maths.js';
import { TRACE } from '../world/terrain.js';
import { HOME_OFFSET } from '../world/layout.js';
import { inside, insideLong, lift } from '../world/stuff.js';
import { X, Z, V } from '../world/world.js';

export const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
export const from = (v, dx, dz) => [v.x + dx * Math.cos(v.yaw) + dz * Math.sin(v.yaw), v.z - dx * Math.sin(v.yaw) + dz * Math.cos(v.yaw)];
export const TOP = { jeep: 11, boat: 16.5, plane: 45 };
export const LAUNCH = { x: X(603), z: Z(330), yaw: 0.25 };
const COAST = [...TRACE.mainland, ...TRACE.home.map(([x, y]) => [x + HOME_OFFSET[0], y + HOME_OFFSET[1]])].map(([x, y]) => [X(x), Z(y)]);
export const offshore = (x, z) => { let d = 1e9; for (const c of COAST) d = Math.min(d, Math.hypot(c[0] - x, c[1] - z)); return d; };

// A wall, a tree or a large rock.
export function hitsWall(w, x, z, y, r, tall = 1.7) {
  if (inside(w, x, z, y, r, tall) > 0) return true;
  for (const b of w.solids) {
    if (b.off || b.cy - b.h / 2 > y + tall || b.cy + b.h / 2 < y + 0.5) continue;
    const ax = x - b.cx, az = z - b.cz, far = b.w + b.d + r; if (Math.abs(ax) > far || Math.abs(az) > far) continue;
    const c = Math.cos(b.rot), n = Math.sin(b.rot);
    if (Math.abs(ax * c - az * n) < b.w / 2 + r && Math.abs(ax * n + az * c) < b.d / 2 + r) return true;
  }
  return false;
}
// How far the Jeep's body reaches into a building, a tree or a large rock: 0 when it is clear.
const WADE = 0.4, FORD = 0.7, WIDE = 0.87, FRONT = 1.95, BACK = 1.85;
export function jeepInside(w, x, z, y, yaw) {
  let deep = insideLong(w, x, z, y, yaw, WIDE, FRONT, BACK);
  for (const a of [WIDE - FRONT, 0, BACK - WIDE]) {
    const [px, pz] = from({ x, z, yaw }, 0, a), h = w.surface(px, pz, y + 1).h;
    for (const b of w.solids) {
      if (b.off || b.cy - b.h / 2 > h + 1.7 || b.cy + b.h / 2 < h + 0.5) continue;
      const ax = px - b.cx, az = pz - b.cz, far = b.w + b.d + 1; if (Math.abs(ax) > far || Math.abs(az) > far) continue;
      const c = Math.cos(b.rot), n = Math.sin(b.rot); deep = Math.max(deep, Math.min(b.w / 2 + WIDE - Math.abs(ax * c - az * n), b.d / 2 + WIDE - Math.abs(ax * n + az * c)));
    }
  }
  return deep;
}
// How deep the running water of the river is over a height: 0 where there is none.
export function riverDepth(w, x, z, h) {
  const s = w.stream; if (!s.length) return 0; const i = (z - s[0][2]) / (s[1][2] - s[0][2]); if (i < 0 || i >= s.length - 1) return 0;
  const a = s[Math.floor(i)], b = s[Math.floor(i) + 1], k = i % 1, off = Math.abs(x - a[0] - (b[0] - a[0]) * k), half = a[3] + (b[3] - a[3]) * k;
  return off < half ? Math.max(0, a[1] + (b[1] - a[1]) * k - h) : 0;
}
// Too much water for a wheel, in the sea, the pool or the river. The rapids below the falls are shallow enough to cross: a long way round for those who find it.
export const tooWet = (w, x, z, h) => w.waterLevel(x, z) - h > WADE || riverDepth(w, x, z, h) > FORD;
// Can a vehicle stand here? `deep` is how far in the Jeep already is, so that it can always back out. The Jeep needs ground under all four wheels, so it cannot use the plank across the Bridge.
export function jeepFits(w, x, z, y, yaw, deep = 0) {
  const d = jeepInside(w, x, z, y, yaw); if (d > 0 && d > deep - 1e-6) return false;
  for (const [a, b] of [[-0.8, -1.2], [0.8, -1.2], [-0.8, 1.2], [0.8, 1.2]]) {
    const [px, pz] = from({ x, z, yaw }, a, b), s = w.surface(px, pz, y + 1);
    if ((!s.deck && tooWet(w, px, pz, s.h)) || (!s.deck && s.steep > 0.75) || Math.abs(s.h - y) > 1.4) return false;
  }
  return true;
}
// What is stopping the Jeep: 'steep', 'wet' or something else.
export function jeepStop(w, v) {
  for (const s of [-1, 1]) for (const a of [-0.8, 0.8]) { const [x, z] = from(v, a, s * 1.7), q = w.surface(x, z, v.y + 1); if (q.deck) continue; if (tooWet(w, x, z, q.h)) return 'wet'; if (q.steep > 0.7 || Math.abs(q.h - v.y) > 1.6) return 'steep'; }
}
export function boatFits(w, x, z, yaw) {
  for (const b of [-1.9, 0, 1.9]) { const [px, pz] = from({ x, z, yaw }, 0, b); if (w.surface(px, pz, 3).h > -0.6) return false; }
  if (w.bridge?.posts.some(q => [-1.9, 0, 1.9].some(b => { const [px, pz] = from({ x, z, yaw }, 0, b), ax = px - q.x, az = pz - q.z, c = Math.cos(q.rot), n = Math.sin(q.rot); return Math.abs(ax * c - az * n) < q.w / 2 + 1.1 && Math.abs(ax * n + az * c) < q.d / 2 + 1.1; }))) return false;
  return !hitsWall(w, x, z, 0, 1.1, 3);
}
// One step of driving. Returns 'bump', 'hop' (over a small rock), 'crash', 'splash', 'takeoff' or nothing.
export function drive(kind, v, w, i, nose, dt) {
  const plane = kind === 'plane', quick = kind === 'boat' ? 1.5 : 1, power = i.fwd * quick, turn = i.side;
  if (power > 0.1) v.v += (v.v < 0 ? 12 : plane ? 7 : 5) * power * dt; else if (power < -0.1) v.v += (v.v > 0 ? 10 : 4) * power * dt; else if (!v.air) v.v -= v.v * (kind === 'jeep' ? 1.2 : 0.5) * dt;
  v.v = clamp(v.v, v.air ? 16 : -3 * quick, TOP[kind]);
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
  const deep = kind === 'jeep' ? jeepInside(w, v.x, v.z, v.y, v.yaw) : 0, ok = () => (kind === 'jeep' ? jeepFits(w, x, z, v.y, yaw, deep) : boatFits(w, x, z, yaw)); let fits = ok();
  if (!fits && yaw !== v.yaw) { yaw = v.yaw; x = v.x - Math.sin(yaw) * v.v * dt; z = v.z - Math.cos(yaw) * v.v * dt; fits = ok(); } // no room to turn: go straight
  if (!fits) { const hard = Math.abs(v.v) > 3; v.v = 0; return hard ? 'bump' : undefined; }
  v.yaw = yaw; v.x = x; v.z = z;
  if (kind === 'jeep') { // stands on its wheels
    let rock = 0; const h = (a, b) => { const [px, pz] = from(v, a, b), s = w.surface(px, pz, v.y + 1), up = s.deck ? 0 : lift(w, px, pz); rock = Math.max(rock, up); return s.h + up; }, f = (h(-0.8, -1.2) + h(0.8, -1.2)) / 2, r = (h(-0.8, 1.2) + h(0.8, 1.2)) / 2, l = (h(-0.8, -1.2) + h(-0.8, 1.2)) / 2, q = (h(0.8, -1.2) + h(0.8, 1.2)) / 2, k = Math.min(1, dt * 12);
    const floor = (f + r) / 2, hop = rock > 0.05 && !v.rocky && Math.abs(v.v) > 1.5; v.rocky = rock > 0.05;
    if (hop) { v.up = 1.1 + Math.abs(v.v) * 0.11; v.v *= 0.93; }
    const was = v.hop || 0; if (v.up) { v.hop = was + v.up * dt; v.up -= 14 * dt; if (v.hop <= 0) v.hop = v.up = 0; } v.y += (floor - (v.y - was)) * k + (v.hop || 0) - was; // follows the ground, plus the hop
    v.pitch += (Math.atan2(f - r, 2.4) - v.pitch) * k; v.bank += (Math.atan2(q - l, 1.6) - v.bank) * k;
    if (hop) return 'hop';
  }
  if (plane) { v.bank = 0; if (v.v > 17 && nose > 0.06) { v.air = true; v.y = 0.05; v.pitch = 0.1; return 'takeoff'; } }
}
