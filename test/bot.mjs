// A player made of code: finds its way with the same collision rules as a person, and only uses walk, look and the one button.
import { boatFits, from, hitsWall, jeepFits, tooWet, wrap } from '../src/game/vehicles.js';
import { BIKE, bikeInside } from '../src/game/bike.js';
import { makeGame } from '../src/game/game.js';
import { buildWorld, X, Z, U, V } from '../src/world/world.js';
import { makeRooms } from '../src/world/rooms.js';

export const DT = 1 / 60;
export function makeBot(quiet = true) {
  const log = [], w = buildWorld(), rooms = makeRooms();
  const g = makeGame(w, rooms, (name, data) => { log.push([name, data]); if (!quiet && ['say', 'journal', 'mode'].includes(name)) console.log('   ', name, data.text || data); }), p = g.p;
  const still = { fwd: 0, side: 0, jump: false, run: false, duck: false, fire: false, idle: 0 };
  const at = () => `${p.space || g.S.space} ${g.S.space === 'out' ? `${U(p.x).toFixed(1)},${V(p.z).toFixed(1)}` : `${p.x.toFixed(1)},${p.z.toFixed(1)}`} height ${p.y.toFixed(1)} ${g.S.mode}/${p.mode}`;
  const b = { g, w, rooms, log, at, still };
  b.wait = (seconds, input = {}) => { for (let t = 0; t < seconds; t += DT) g.step({ ...still, ...input }, DT); };
  function search(sx, sz, sy, goal, near, cell, open, limit = 150000) { // A* over a square grid; open() gives the new height or null
    const key = (i, j, y) => (i * 100003 + j) * 64 + Math.round(y) % 32, heap = [], seen = new Map(), push = n => { heap.push(n); let k = heap.length - 1; while (k) { const q = (k - 1) >> 1; if (heap[q].f <= heap[k].f) break; [heap[q], heap[k]] = [heap[k], heap[q]]; k = q; } };
    const pop = () => { const t = heap[0], l = heap.pop(); if (heap.length) { heap[0] = l; let k = 0; for (;;) { let c = 2 * k + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1].f < heap[c].f) c++; if (heap[k].f <= heap[c].f) break; [heap[k], heap[c]] = [heap[c], heap[k]]; k = c; } } return t; };
    const far = (i, j) => Math.hypot(sx + i * cell - goal[0], sz + j * cell - goal[1]); push({ i: 0, j: 0, y: sy, g: 0, f: far(0, 0), from: null }); let n = 0;
    while (heap.length && n++ < limit) {
      const c = pop(), k = key(c.i, c.j, c.y); if (seen.has(k)) continue; seen.set(k, 1);
      if (far(c.i, c.j) <= near) { const out = []; for (let q = c; q; q = q.from) out.push([sx + q.i * cell, sz + q.j * cell]); return out.reverse(); }
      for (let a = -1; a < 2; a++) for (let e = -1; e < 2; e++) { if ((!a && !e) ) continue; const y = open(sx + (c.i + a) * cell, sz + (c.j + e) * cell, c.y, Math.atan2(-a, -e)); if (y === null || (a && e && (open(sx + (c.i + a) * cell, sz + c.j * cell, c.y, Math.atan2(-a, 0)) === null || open(sx + c.i * cell, sz + (c.j + e) * cell, c.y, Math.atan2(0, -e)) === null))) continue; const cost = c.g + Math.hypot(a, e) * cell; if (!seen.has(key(c.i + a, c.j + e, y))) push({ i: c.i + a, j: c.j + e, y, g: cost, f: cost + far(c.i + a, c.j + e) * 1.05, from: c }); }
    }
    return null;
  }
  b.path = (x, z, near = 0.4, wet = false) => { const sp = g.sp(), J = g.S.jeep; return search(p.x, p.z, p.y, [x, z], near, 0.4, (a, c, y) => { const s = sp.surface(a, c, y + 0.7), h = s.h; if (g.S.space === 'out' && Math.hypot(a - J.x, c - J.z) < 1.8 && Math.hypot(a - J.x, c - J.z) < Math.hypot(p.x - J.x, p.z - J.z)) return null; if (Math.abs(h - y) > 0.7 || (!s.deck && s.steep > 0.8) || (!wet && h < sp.waterLevel(a, c) - 0.9) || hitsWall(sp, a, c, h, Math.hypot(a - p.x, c - p.z) < 1 ? 0.2 : 0.38)) return null; return h; }); };
  b.follow = (path, { run = true, limit = 300, near = 0.35, until = () => false, duck = false } = {}) => {
    let t = 0; const rescues = p.rescues;
    for (const q of path) while (Math.hypot(q[0] - p.x, q[1] - p.z) > near) { if (until()) return true; g.view.yaw = Math.atan2(p.x - q[0], p.z - q[1]); g.step({ ...still, fwd: 1, run, duck }, DT); if ((t += DT) > limit || p.rescues !== rescues) return until(); }
    return true;
  };
  b.go = (x, z, near = 0.4) => { const path = b.path(x, z, near); return path ? b.follow(path, { limit: 60 + path.length * 0.4 }) : false; };
  b.to = (x, y, near) => b.go(X(x), Z(y), near);
  b.warp = (x, y, h) => { const q = [X(x), Z(y)]; g.S.mode = 'foot'; p.x = q[0]; p.z = q[1]; p.y = w.surface(q[0], q[1], h ?? 1e4).h; p.mode = 'foot'; p.on = true; p.vy = 0; p.high = p.y; p.bit = p.back = null; p.safe = [p.x, p.z, p.y]; };
  // Walk up to something until the button offers `label`, then press it.
  b.use = (id, label) => {
    const item = () => { if (id === 'ball') return g.balls.list.filter(k => k.space === g.S.space && k.y > 0.4).map(k => ({ id, x: k.x, y: k.y, z: k.z, r: 0.4 })).sort((m, n) => Math.hypot(m.x - p.x, m.z - p.z) - Math.hypot(n.x - p.x, n.z - p.z)).slice(0, 4); const i = g.S.items[id]; return i?.at === 'world' && i.space === g.S.space ? [{ id, x: i.x, y: i.y, z: i.z, r: 0.5 }] : []; };
    const find = () => (g.S.items[id] || id === 'ball' ? item() : g.things().filter(t => t.id === id || t.id.startsWith(id))).sort((m, n) => Math.hypot(m.x - p.x, m.z - p.z) - Math.hypot(n.x - p.x, n.z - p.z));
    const look = () => { for (const t of find()) for (const off of [0, 0.3, -0.3, 0.6, -0.6]) { g.view.yaw = Math.atan2(p.x - t.x, p.z - t.z) + off; const said = g.prompt(); if (said && label.test(said) && (g.target?.id === t.id || g.target?.id.startsWith(id))) return true; } return false; };
    if (!look()) { for (const t of find()) { for (const near of [t.r + 0.6, t.r + 1.2, t.r + 1.6, t.r + 1.9, t.r + 3]) { const path = b.path(t.x, t.z, near); if (path && b.follow(path) && look()) break; } if (look()) break; } }
    if (!look()) { b.why = `${id}: wanted ${label}, offered "${g.prompt()}" at ${at()}`; return false; } g.act(); return true;
  };
  b.drive = (kind, points, { near = 5, limit = 400, slow = 7 } = {}) => {
    if (g.S.mode !== kind) return false;
    const v = g.S[kind]; let t = 0, stuck = 0;
    for (const [i, q] of points.entries()) { const last = i === points.length - 1; while (Math.hypot(q[0] - v.x, q[1] - v.z) > (last ? 2.5 : near)) {
      if (g.S.space !== b.space0) return true; const want = wrap(Math.atan2(v.x - q[0], v.z - q[1]) - v.yaw), gap = Math.hypot(q[0] - v.x, q[1] - v.z), top = last && gap < 9 ? 3 : Math.abs(want) > 0.5 ? 3.5 : slow; let fwd = v.v < top ? 1 : -0.6, side = -Math.max(-1, Math.min(1, want * 2.2));
      if (Math.abs(v.v) < 0.15) stuck += DT; else stuck = Math.max(0, stuck - DT * 0.5); if (stuck > 0.6) { for (let k = 0; k < 70; k++) g.step({ ...still, fwd: -1, side: want > 0 ? 0.7 : -0.7 }, DT); stuck = 0; t += 1.2; }
      g.step({ ...still, fwd, side }, DT); if ((t += DT) > limit) return false; } }
    for (let k = 0; k < 240 && Math.abs(v.v) > 0.4; k++) g.step({ ...still, fwd: v.v > 0 ? -0.5 : 0.3 }, DT); return true;
  };
  b.jeepTo = (x, y, near = 3, o) => { const v = g.S.jeep; b.space0 = 'out'; const path = search(v.x, v.z, v.y, [X(x), Z(y)], near, 1.5, (a, c, h, yaw) => { const s = w.surface(a, c, h + 1.2).h; return Math.abs(s - h) < 1.2 && jeepFits(w, a, c, s, yaw) && !hitsWall(w, a, c, s, 1.5) ? s : null; }); if (!path) return false; return b.drive('jeep', path.filter((_, i) => i % 3 === 2 || i === path.length - 1), { near: 3, ...o }); };
  b.bikePath = (x, y, near = 3, cell = 1) => { const v = g.S.bike; return search(v.x, v.z, v.y, [X(x), Z(y)], near, cell, (a, c, h, yaw) => { const s = w.surface(a, c, h + 1.2), n = s.h; return n - h < 1.3 && h - n < 1.6 && (s.deck || (!tooWet(w, a, c, n) && s.steep < (n > h ? BIKE.steep - 0.15 : 2.2))) && !bikeInside(w, a, c, n, yaw) ? n : null; }, 400000); };
  b.bikeTo = (x, y, near = 3, o) => { b.space0 = 'out'; const path = b.bikePath(x, y, near); return path ? b.drive('bike', path.filter((_, i) => i % 2 === 1 || i === path.length - 1), { near: 1.6, slow: 9, ...o }) : false; };
  b.boatTo = (x, z, near = 3, o) => { const v = g.S.boat, sp = g.sp(); b.space0 = g.S.space; const way = room => search(v.x, v.z, 0, [x, z], near, 2, (a, c, h, yaw) => (boatFits(sp, a, c, yaw) && !hitsWall(sp, a, c, 0, 1.6, 3) && (!room || Math.hypot(a - v.x, c - v.z) < 6 || Math.hypot(a - x, c - z) < 6 || [0.8, -0.8, 1.57].every(k => boatFits(sp, a, c, yaw + k))) ? 0 : null)), path = way(true) || way(false); /* with room to swing round, if there is any */ if (!path) return false; return b.drive('boat', path.filter((_, i) => i % 3 === 2 || i === path.length - 1), { near: 4, ...o }); };
  void from; return b;
}
