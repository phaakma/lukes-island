// Whales and dolphins: where each one is, moment by moment. They only ever swim, dive and leap: nothing can hurt them.
// No three.js, so scripts can test it.
import * as L from './layout.js';
import { clamp, lerp, rng, signed, smooth } from './maths.js';
import { TRACE } from './terrain.js';
import { U, V, X, Z } from './world.js';

export const SHORE = 100; // metres that every part of a whale or a sea dolphin keeps from land
export const WHALES = 30, PODS = 8, POD = 7, WHALE = 20, DOLPHIN = 4;
const HOME = TRACE.home.map(p => L.homeAt(...p)), EX = X(L.SUMMIT[0]), EZ = Z(L.SUMMIT[1]), TURN = Math.PI * 2;
export const fromShore = (x, z) => -Math.max(signed(TRACE.mainland, U(x), V(z)), signed(HOME, U(x), V(z)));

// In from the sea, up the river to where the rapids start, round, and out again. Map points along the deep middle.
const UPRIVER = [[735, 1000], [727, 973], [714, 945], [688, 922], [655, 911], [620, 903], [585, 897], [558, 886], [542, 870], [533, 850], [530.5, 830], [531, 803], [529, 785], [524, 768], [515, 751], [497, 725], [468, 695], [449, 665], [441, 635], [435, 605], [429, 575], [414, 545], [398, 515], [383, 487], [373, 460]];
const ROUTE = [...UPRIVER, [375, 448], [370, 439], [363, 443], [363.5, 455], [371, 472], ...UPRIVER.slice(0, -1).reverse().slice(1), [760, 1060], [815, 1150], [900, 1230], [1000, 1220], [1020, 1130], [940, 1080], [830, 1060]];
function measured(points) { // a smooth closed line through the points, with a place for every metre
  const fine = [], n = points.length, out = []; let need = 0;
  for (let i = 0; i < n; i++) for (let k = 0; k < 40; k++) { const [a, b, c, d] = [-1, 0, 1, 2].map(j => points[(i + j + n) % n]), t = k / 40; fine.push([0, 1].map(j => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3))); }
  fine.push(fine[0]); for (let i = 1; i < fine.length; i++) { const [a, b] = [fine[i - 1], fine[i]], d = Math.hypot(b[0] - a[0], b[1] - a[1]); while (need <= d) { out.push([X(lerp(a[0], b[0], need / d)), Z(lerp(a[1], b[1], need / d))]); need++; } need -= d; }
  return out;
}
export const RIVER_RUN = measured(ROUTE);
const along = m => { const n = RIVER_RUN.length, q = ((m % n) + n) % n, i = Math.floor(q), a = RIVER_RUN[i], b = RIVER_RUN[(i + 1) % n]; return [lerp(a[0], b[0], q - i), lerp(a[1], b[1], q - i)]; };
const BRIDGE_AT = [X(529), Z(785)];

// Three turning circles added together: a wandering path that never leaves its patch, and never stops, as the first circle is always the fastest.
const wander = (R, [r1, s1], [r2, s2], [r3, s3]) => { const way = R() < 0.5 ? -1 : 1, q = (r, s, k) => ({ r, w: s / r * k * way * (0.9 + R() * 0.2), a: R() * TURN }); return [q(r1, s1, 1), q(r2, s2, -1), q(r3, s3, 1)]; };
const swim = (c, t) => { let x = c.home.x, z = c.home.z, vx = 0, vz = 0; for (const { r, w, a } of c.path) { const s = Math.sin(w * t + a), k = Math.cos(w * t + a); x += r * k; z += r * s; vx -= r * w * s; vz += r * w * k; } return { x, z, yaw: Math.atan2(-vx, -vz), speed: Math.hypot(vx, vz) }; };

// Can the top of the Mountain see this bit of sea?
export function inSight(w, x, z, y = 1) {
  const n = Math.hypot(x - EX, z - EZ), eye = w.surface(EX, EZ, 400).h + 1.65;
  for (let d = 2; d < n; d += d < 60 ? 2 : 6) { const t = d / n; if (w.ground(lerp(EX, x, t), lerp(EZ, z, t)) > lerp(eye, y, t)) return false; }
  return true;
}
// The guns in the Bunkers fire west, so nobody swims there: everyone keeps east of the island's most western point.
export const WEST = X(Math.min(...TRACE.mainland.map(p => p[0])));
const bearingOf = share => lerp(-0.5, 3.3, share); // from the Mountain, clockwise from north: what that leaves, from just west of north round to just west of south

export function makeSealife(w, seed = 15) {
  const R = rng(seed), patches = [];
  // A patch of sea on each bearing from the Mountain, so there is something to see to the north, east and south.
  function patch(bearing, reach) {
    const spots = [];
    for (let i = 0; i < 600; i++) {
      const a = bearing + (R() - 0.5) * 0.36, d = 120 + R() * 1250, x = EX + Math.sin(a) * d, z = EZ - Math.cos(a) * d, shore = fromShore(x, z);
      if (shore > SHORE + reach + 2 && shore < 520 && x > WEST + reach + 2) spots.push({ x, z, shore });
    }
    const p = { spots, reach }; settle(p); patches.push(p); return p;
  }
  // The best spot for a patch: clear of the others, in plain sight, and not far out.
  function settle(p) {
    for (const q of p.spots) { const gap = Math.min(20, ...patches.map(o => (o === p ? 99 : Math.hypot(o.x - q.x, o.z - q.z) - o.reach - p.reach))); q.score = (gap < 0 ? gap * 9 : gap) - q.shore * 0.2; }
    p.spots.sort((m, n) => n.score - m.score); const clear = q => (q.clear ??= [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].every(([i, j]) => inSight(w, q.x + i * p.reach * 0.7, q.z + j * p.reach * 0.7))), { x, z } = p.spots.find(clear) || p.spots[0]; p.x = x; p.z = z;
  }
  const pods = Array.from({ length: PODS }, (_, i) => ({ home: patch(bearingOf((i + 0.5) / PODS), 70), path: wander(R, [36, 4.6], [14, 1.5], [7, 0.8]) }));
  const whales = Array.from({ length: WHALES }, (_, i) => ({ home: patch(bearingOf((i + 0.5) / WHALES), 48), path: wander(R, [24, 2.2], [8, 0.8], [4, 0.4]), size: 0.85 + R() * 0.25, every: 80, from: (i % 8) * 10 + R() * 3, breath: R() * 9, hide: 0 }));
  const dolphins = pods.flatMap(pod => Array.from({ length: POD }, (_, i) => ({ pod, side: (i % 3 - 1) * 4.2 + (R() - 0.5) * 2, back: (Math.floor(i / 3) - 1) * 6.5 + (R() - 0.5) * 2.5, size: 1.1 + R() * 0.25, every: 3.4 + R() * 1.6, from: R() * 5, high: 1.2 + R() * 1.2, hide: 0 })));
  for (let i = 0; i < 6; i++) patches.forEach(settle); // move over, now that everyone has a place
  for (const i of [0, 1]) dolphins.push({ river: true, side: i ? 1.3 : -1.3, back: i * 5.5, size: 0.82, every: 4.3 + i * 0.7, from: i * 2, high: 0.8, hide: 0 });
  let t = 0; const life = { whales, dolphins, get t() { return t; }, set t(v) { t = v; } };

  // Whoever is on the water is given room: an animal in the way goes down, and comes back up behind them.
  function duck(a, half, threats, dt) {
    const near = threats.some(q => { const dx = a.x - q.x, dz = a.z - q.z, along = clamp(dx * Math.sin(a.yaw) + dz * Math.cos(a.yaw), -half, half); return Math.hypot(dx - Math.sin(a.yaw) * along, dz - Math.cos(a.yaw) * along) < 7 + (Math.abs(q.speed) + a.speed) * 2.2; });
    a.hide = clamp(a.hide + (near ? dt / 1.5 : -dt / 4), 0, 1); return smooth(0, 1, a.hide);
  }
  // Moves everything on by `dt`. `threats` are { x, z, speed } on the water. Tells `on` about blows and splashes.
  life.step = (dt, threats = [], on = () => {}) => {
    t += dt;
    for (const c of whales) {
      Object.assign(c, swim(c, t)); const turn = (t + c.from) / c.every, k = (turn % 1) * c.every, big = Math.floor(turn) % 4 === 3, was = c.y; let y = -0.35 + Math.sin(t * 0.55 + c.from) * 0.3, pitch = Math.cos(t * 0.55 + c.from) * 0.025;
      if (k < 13) { // down, with the tail in the air. One time in four, back up with a leap
        const down = smooth(1, 6, k), leap = big ? clamp((k - 8.2) / 3, 0, 1) : 0; pitch -= 0.55 * smooth(0, 2.4, k) * (1 - smooth(3.6, 6.5, k)); y = lerp(y, -7, down * (1 - smooth(8.5, 13, k)));
        if (leap > 0 && leap < 1) { y = -7 + 7 * leap + 9.5 * Math.sin(leap * Math.PI) ** 1.2; pitch = 1.05 * Math.cos(leap * Math.PI * 0.62) * smooth(0, 0.15, leap); } else if (big && k >= 11.2) { y = lerp(-3, y, smooth(11.2, 13, k)); y = lerp(0, y, smooth(11.2, 11.7, k)); pitch = -0.38 * (1 - smooth(11.2, 13, k)); }
      }
      const h = duck(c, WHALE / 2, threats, dt); c.y = Math.min(y, lerp(y, -6.5, h)); c.pitch = pitch * (1 - h) - h * (1 - h) * 0.6; c.beat = t * 1.5 + c.from; c.up = c.y > -1.6;
      if (big && was > 0.3 && k > 11 && k < 11.8 && c.said !== Math.floor(turn) && !h) { c.said = Math.floor(turn); on('crash', c); }
      if ((c.breath -= dt) < 0) { if (c.up && Math.abs(c.pitch) < 0.2) { c.breath = 6 + R() * 5; on('blow', c); } else c.breath = 0.4; }
    }
    const lead = new Map(pods.map(p => [p, swim(p, t)]));
    for (const d of dolphins) {
      if (d.river) {
        const m = t * 5 - d.back, [ax, az] = along(m - 1.5), [bx, bz] = along(m + 1.5), n = Math.hypot(bx - ax, bz - az) || 1, ux = (bx - ax) / n, uz = (bz - az) / n; Object.assign(d, { x: (ax + bx) / 2 - uz * d.side, z: (az + bz) / 2 + ux * d.side, yaw: Math.atan2(-ux, -uz), speed: 5 });
      } else { const q = lead.get(d.pod), c = Math.cos(q.yaw), s = Math.sin(q.yaw), side = d.side + Math.sin(t * 0.31 + d.from) * 0.9; Object.assign(d, { x: q.x + side * c + d.back * s, z: q.z - side * s + d.back * c, yaw: q.yaw, speed: q.speed }); }
      const turn = (t + d.from) / d.every, k = turn % 1, high = d.high * (Math.floor(turn) % 3 === 0 ? 1 : 0.35) * (d.river ? smooth(14, 26, Math.hypot(d.x - BRIDGE_AT[0], d.z - BRIDGE_AT[1])) : 1), h = duck(d, DOLPHIN / 2, threats, dt), a = k / 0.4;
      // Out of the water in a curve, then along just under it with the fin showing.
      const y = a < 1 ? -0.12 + Math.sin(a * Math.PI) * high : -0.12 - Math.sin((a - 1) / 1.5 * Math.PI) * 0.16, slope = a < 1 ? Math.cos(a * Math.PI) * high * Math.PI / (0.4 * d.every) : 0;
      const was = d.pitch || 0; d.y = lerp(y, d.river ? -1.45 : -3, h); d.pitch = was + (Math.atan2(slope, d.speed) * 1.15 * (1 - h) - was) * Math.min(1, dt * 9); d.beat = t * 7 + d.from; d.up = d.y > -0.5;
      if (d.was < 1 && a >= 1 && high > 0.6 && h < 0.1) on('splash', d); d.was = a;
    }
  };
  life.step(0); return life;
}
