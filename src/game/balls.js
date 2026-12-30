// Beach balls: they bounce, roll, float, ride the river and pop. No three.js.
import { clamp, rng, segDist, signed } from '../world/maths.js';
import { TRACE } from '../world/terrain.js';
import { FALLS, BUNKERS } from '../world/layout.js';
import { U, V, X, Z } from '../world/world.js';

export const R = 0.42, MOST = 420;
// The lower river: from every part of it, which way is the sea? Worked out once, keeping away from the banks.
function riverFlow() {
  const C = 4, x0 = 320, y0 = 376, nx = 118, ny = 160, cost = new Float32Array(nx * ny), dist = new Float32Array(nx * ny).fill(1e9), to = new Int32Array(nx * ny).fill(-1);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const d = signed(TRACE.river, x0 + i * C, y0 + j * C); cost[j * nx + i] = d < 0.5 ? 0 : 1 + 14 / (1 + d); }
  const open = []; for (let k = 0; k < nx * ny; k++) if (cost[k]) { const x = x0 + (k % nx) * C, y = y0 + Math.floor(k / nx) * C; if (segDist(x, y, [698, 994], [760, 951])[0] < 14) { dist[k] = 0; open.push(k); } }
  for (let guard = 0; open.length && guard < 1e5; guard++) {
    let b = 0; for (let q = 1; q < open.length; q++) if (dist[open[q]] < dist[open[b]]) b = q; const k = open.splice(b, 1)[0], i = k % nx, j = Math.floor(k / nx);
    for (let a = -1; a <= 1; a++) for (let c = -1; c <= 1; c++) { const m = i + a, n = j + c, q = n * nx + m; if ((!a && !c) || m < 0 || n < 0 || m >= nx || n >= ny || !cost[q]) continue; const d = dist[k] + cost[q] * Math.hypot(a, c); if (d < dist[q] - 1e-4) { if (dist[q] > 1e8) open.push(q); dist[q] = d; to[q] = k; } }
  }
  return (x, z) => {
    const i = Math.round((U(x) - x0) / C), j = Math.round((V(z) - y0) / C); if (i < 0 || j < 0 || i >= nx || j >= ny) return null;
    let k = j * nx + i; if (to[k] < 0) return dist[k] === 0 ? [0.75, 0.66] : null;
    for (let n = 0; n < 3 && to[k] >= 0; n++) k = to[k];
    const dx = X(x0 + (k % nx) * C) - x, dz = Z(y0 + Math.floor(k / nx) * C) - z, l = Math.hypot(dx, dz) || 1; return [dx / l, dz / l];
  };
}
export function makeBalls(w, rooms) {
  const list = [], flowAt = riverFlow(), grids = {}, R0 = rng(77), fx = X(FALLS.x), stream = w.stream, pool = w.waters[0];
  const near = (space, sp, x, z) => {
    let g = grids[space]; if (!g || g.n !== sp.solids.length) { g = grids[space] = { n: sp.solids.length, m: new Map() }; for (const b of sp.solids) { const r = Math.hypot(b.w, b.d) / 2 + 1; for (let i = Math.floor((b.cx - r) / 6); i <= (b.cx + r) / 6; i++) for (let j = Math.floor((b.cz - r) / 6); j <= (b.cz + r) / 6; j++) { const k = i * 4096 + j; g.m.has(k) ? g.m.get(k).push(b) : g.m.set(k, [b]); } } }
    return g.m.get(Math.floor(x / 6) * 4096 + Math.floor(z / 6)) || [];
  };
  // Water at a place: its level and current. The river has five parts: above the falls, the pool, the stream, the lower river and the sea.
  const wet = { level: -99, fx: 0, fz: 0 };
  function water(b, sp) { // a raft with somebody paddling is not pulled to the middle
    const q = flow(b, sp), k = b.paddle; if (k) { q.fx += k[0]; q.fz += k[1]; } return q;
  }
  function flow(b, sp) {
    const free = b.paddle && Math.hypot(...b.paddle) > 1 ? 0 : 1;
    wet.fx = wet.fz = 0; if (b.space !== 'out') { wet.level = sp.waterLevel(b.x, b.z); return wet; }
    const { x, y, z } = b;
    if (y > 71 && Math.abs(x - fx) < 4.4 && z > Z(220) && z < Z(247.4)) { wet.level = FALLS.top - 0.25; wet.fx = (fx - x) * 0.4 * free; wet.fz = 3; return wet; }
    if (Math.hypot(x - pool.x, z - pool.z) < pool.r) { wet.level = pool.level; const s = stream[1], dx = s[0] - x, dz = s[2] - z, l = Math.hypot(dx, dz) || 1; wet.fx = dx / l * 2.2; wet.fz = dz / l * 2.2; return wet; }
    if (z >= stream[0][2] - 3 && z < stream.at(-1)[2]) {
      const k = clamp(Math.floor((z - stream[0][2]) / 3), 0, stream.length - 2), a = stream[k], c = stream[k + 1], t = clamp((z - a[2]) / 3, 0, 1), cx = a[0] + (c[0] - a[0]) * t;
      if (Math.abs(x - cx) < a[3] + 1.2) { wet.level = a[1] + (c[1] - a[1]) * t; wet.fx = (c[0] - a[0]) / 3 * 4 + (cx - x) * 1.4 * free; wet.fz = 4; return wet; }
    }
    wet.level = 0; const f = V(z) > 385 && y < 3 ? flowAt(x, z) : null; if (f) { wet.fx = f[0] * 3; wet.fz = f[1] * 3; } return wet;
  }
  function step(b, sp, dt) {
    const q = water(b, sp), deep = q.level + 0.1 - (b.y - R), under = clamp(deep / (R * 1.1), 0, 1), current = Math.hypot(q.fx, q.fz) > 0.1;
    b.vy -= 9.8 * dt; b.vy += under * 24 * dt;
    if (under > 0) { const k = Math.min(1, dt * (current ? 3 : 1.2)); b.vx += (q.fx - b.vx) * k; b.vz += (q.fz - b.vz) * k; b.vy -= b.vy * Math.min(1, dt * 5); } else { const k = dt * 0.35; b.vx -= b.vx * k; b.vz -= b.vz * k; }
    const px = b.x, pz = b.z; b.x += b.vx * dt; b.z += b.vz * dt; b.y += b.vy * dt;
    // Reach is the ball's own height, so a floating ball goes under the Bridge rather than onto it.
    const s = sp.surface(b.x, b.z, b.y - R + 0.45), floor = s.h + R; let on = false;
    if (b.y < floor) {
      const l = Math.hypot(s.sx, 1, s.sz), nx = -s.sx / l, ny = 1 / l, nz = -s.sz / l, vn = b.vx * nx + b.vy * ny + b.vz * nz; on = true;
      if (floor - b.y > 1.2 && under === 0 && b.vy > -6) { b.x = px; b.z = pz; b.vx *= -0.5; b.vz *= -0.5; } else b.y = floor;
      if (vn < 0) { const k = vn < -1.2 ? 1.62 : 1; b.vx -= vn * k * nx; b.vy -= vn * k * ny; b.vz -= vn * k * nz; if (vn < -2.5) b.hit = true; }
      const drag = Math.min(1, dt * (under > 0 ? 0.1 : 0.9)); b.vx -= b.vx * drag; b.vz -= b.vz * drag;
    }
    for (const o of near(b.space, sp, b.x, b.z)) {
      if (o.off || o.duck || Math.abs(b.y - o.cy) > o.h / 2 + R) continue;
      const c = Math.cos(o.rot), n = Math.sin(o.rot), ax = b.x - o.cx, az = b.z - o.cz, lx = ax * c - az * n, lz = ax * n + az * c, ex = clamp(lx, -o.w / 2, o.w / 2), ey = clamp(b.y - o.cy, -o.h / 2, o.h / 2), ez = clamp(lz, -o.d / 2, o.d / 2);
      let dx = lx - ex, dy = b.y - o.cy - ey, dz = lz - ez, d = Math.hypot(dx, dy, dz); if (d >= R) continue;
      if (d < 1e-5) { const a = o.w / 2 - Math.abs(lx), e = o.d / 2 - Math.abs(lz), t = o.h / 2 - Math.abs(b.y - o.cy); if (t < a && t < e) { dy = Math.sign(b.y - o.cy || 1); d = -t; } else if (a < e) { dx = Math.sign(lx || 1); d = -a; } else { dz = Math.sign(lz || 1); d = -e; } } else { dx /= d; dy /= d; dz /= d; }
      const wx = dx * c + dz * n, wz = -dx * n + dz * c, out = R - d; b.x += wx * out; b.y += dy * out; b.z += wz * out;
      const vn = b.vx * wx + b.vy * dy + b.vz * wz; if (vn < 0) { const k = vn < -1.2 ? 1.6 : 1; b.vx -= vn * k * wx; b.vy -= vn * k * dy; b.vz -= vn * k * wz; if (vn < -2.5) b.hit = true; } if (dy > 0.6) on = true;
    }
    const N = b.space === 'out' && w.spots.net;
    if (N && Math.abs(b.x - N.x) < 6 && Math.abs(b.z - N.z) < 6 && b.y > N.low - R && b.y < N.top + R * 0.5) {
      const c = Math.cos(N.rot), n = Math.sin(N.rot), side = (x, z) => (x - N.x) * n + (z - N.z) * c, a = side(px, pz), e = side(b.x, b.z);
      if (Math.abs((b.x - N.x) * c - (b.z - N.z) * n) < N.w / 2 && (Math.sign(a) !== Math.sign(e) || Math.abs(e) < R)) { const vn = b.vx * n + b.vz * c, s2 = Math.sign(a) || 1; b.x += n * (s2 * R - e); b.z += c * (s2 * R - e); if (vn * s2 < 0) { b.vx -= 1.4 * vn * n; b.vz -= 1.4 * vn * c; } }
    }
    const speed = Math.hypot(b.vx, b.vy, b.vz); b.floating = under > 0 && !on;
    b.still = (on && speed < 0.25 && s.steep < 0.3) || (b.floating && !current && speed < 0.15) ? b.still + dt : 0; b.sleep = b.still > 0.8;
    b.spin += Math.hypot(b.vx, b.vz) / R * dt * (b.floating ? 0.25 : 1); if (Math.hypot(b.vx, b.vz) > 0.1) b.face = Math.atan2(b.vx, b.vz);
  }
  const api = {
    list, water, float: step,
    add(space, x, y, z, vx = 0, vy = 0, vz = 0, keep = false) {
      if (list.length >= MOST) { const k = list.findIndex(b => !b.keep); list.splice(k, 1); }
      const b = { space, x, y, z, vx, vy, vz, keep, still: 0, sleep: false, spin: R0() * 6, face: R0() * 6, floating: false, wait: 0, tone: Math.floor(R0() * 6), id: api.next++ }; list.push(b); return b;
    }, next: 1,
    pop(b) { const k = list.indexOf(b); if (k >= 0) list.splice(k, 1); },
    // Hundreds fall into the sea in front of the bunkers, and some round the bunkers themselves.
    rain() {
      for (let i = 0; i < 290; i++) { const b = api.add('out', X(128 + R0() * 60), 32 + R0() * 38, Z(824 + R0() * 92), R0() - 0.5, 0, R0() - 0.5); b.wait = i * 0.022; }
      for (let i = 0; i < 64; i++) { const [x, y] = BUNKERS[i % 2], a = R0() * 6.28, r = 5 + R0() * 9; const b = api.add('out', X(x + 5 + Math.cos(a) * r * 0.8), 34 + R0() * 12, Z(y + Math.sin(a) * r), R0() * 2 - 1, 0, R0() * 2 - 1); b.wait = 1 + i * 0.05; }
    },
    step(spaceOf, p, dt, onHit) {
      for (const b of list) {
        if (b.wait > 0) { b.wait -= dt; continue; }
        const dx = b.x - p.x, dz = b.z - p.z, d = Math.hypot(dx, dz);
        if (p.space === b.space && d < 0.8 && b.y > p.y - 0.3 && b.y < p.y + 1.9) { const k = 2 + (p.speed || 0) * 1.1, l = d || 1; b.vx = dx / l * k; b.vz = dz / l * k; b.vy = Math.max(b.vy, 1.2 + (p.speed || 0) * 0.35); b.still = 0; b.sleep = false; }
        if (b.sleep) continue;
        b.hit = false; step(b, spaceOf(b.space), dt); if (b.hit && d < 40) onHit?.(b, d);
        if (b.y < -30 || (b.space === 'out' && Math.abs(b.x) + Math.abs(b.z) > 1800)) b.sleep = true;
      }
    },
    shoot(space, x, y, z, ax, ay, az) { // the nearest ball in the line of fire
      let best = null, near = 420; for (const b of list) { if (b.space !== space || b.wait > 0) continue; const dx = b.x - x, dy = b.y - y, dz = b.z - z, along = dx * ax + dy * ay + dz * az; if (along < 1 || along > near) continue; if (Math.hypot(dx - ax * along, dy - ay * along, dz - az * along) < R + 0.12 + along * 0.0035) { near = along; best = b; } } return best;
    },
    closest(space, x, y, z, reach) { let best = null, n = reach; for (const b of list) { if (b.space !== space || b.wait > 0 || Math.abs(b.y - y) > 2) continue; const d = Math.hypot(b.x - x, b.z - z); if (d < n) { n = d; best = b; } } return best; },
  };
  for (const [x, z] of w.spots.court) api.add('out', x, w.ground(x, z) + R, z, 0, 0, 0, true);
  return api;
}
