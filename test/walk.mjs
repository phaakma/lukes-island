// Scripted checks: can every place be reached, does every fall end safely, and are the sizes right?
import { buildWorld, X, Z, U, V } from '../src/world/world.js';
import * as L from '../src/world/layout.js';
import { pathDist } from '../src/world/maths.js';
import { TRACE } from '../src/world/terrain.js';
import { newPlayer, place, step, BAD_FALL, CLIFF, SPEED, STEEP } from '../src/player.js';

const w = buildWorld(), DT = 1 / 60;
let failed = 0;
const check = (name, ok, detail = '') => { if (!ok) failed++; console.log(ok ? 'ok  ' : 'FAIL', name.padEnd(44), detail); };
const at = p => `${U(p.x).toFixed(0)},${V(p.z).toFixed(0)} height ${p.y.toFixed(1)}`;

function start([x, y], from = 1e4) { const p = newPlayer(X(x), Z(y)); place(w, p, X(x), Z(y), from); return p; }
// Walk straight from point to point. `jumpAt` is called each step and can ask for a jump. With `steer`, step aside for a moment when stuck, as a person would.
function follow(p, points, { limit = 400, run = true, jumpAt = () => false, near = 0.6, steer = false, pace = 1 } = {}) {
  let t = 0, stuck = 0, aside = 0; const modes = {};
  for (const q of points) {
    const tx = X(q[0]), tz = Z(q[1]);
    while (Math.hypot(tx - p.x, tz - p.z) > near) {
      const n = Math.hypot(tx - p.x, tz - p.z);
      const ux = (tx - p.x) / n, uz = (tz - p.z) / n, side = aside > 0 ? 1 : 0, was = [p.x, p.z]; aside -= DT;
      step(w, p, { dx: side ? -uz : ux, dz: side ? ux : uz, run, jump: jumpAt(p), pace }, DT);
      stuck = !side && Math.hypot(p.x - was[0], p.z - was[1]) < 0.01 ? stuck + DT : 0; if (steer && stuck > 0.3) { stuck = 0; aside = 0.3; }
      t += DT; modes[p.mode] = (modes[p.mode] || 0) + DT;
      if (t > limit) return { ok: false, t, modes };
    }
  }
  return { ok: true, t, modes };
}
const push = (p, dx, dz, seconds, jump = false, run = true, pace = 1) => { const n = p.rescues; for (let t = 0; t < seconds && p.rescues === n; t += DT) { step(w, p, { dx, dz, run, jump: jump && t === 0, pace }, DT); } };
function route(name, points, opts = {}) {
  for (const [suffix, pts] of [['', points], [', back', [...points].reverse()]]) {
    const p = start(pts[0], opts.from), r = follow(p, pts.slice(1), opts);
    check(name + suffix, r.ok && p.rescues === (opts.rescues || 0), `${r.t.toFixed(0)} s, ends ${at(p)}${p.rescues ? `, ${p.rescues} rescues` : ''}`);
  }
}
const flat = path => path.map(p => p.slice(0, 2));

console.log('\nSizes');
const sea = Math.hypot(L.PLANE[0] - 592, L.PLANE[1] - 566);
check('Jetties to Plane about 245 m', Math.abs(sea - 245) < 5, `${sea.toFixed(0)} m, Life Raft ${(sea / SPEED.raft).toFixed(0)} s`);
let gap = Infinity;
for (const a of TRACE.home) for (const b of TRACE.mainland) gap = Math.min(gap, Math.hypot(a[0] + L.HOME_OFFSET[0] - b[0], a[1] + L.HOME_OFFSET[1] - b[1]));
{ let dry = '', low = ''; const s = w.stream; for (let i = 1; i < s.length; i++) for (const t of [0, 0.25, 0.5, 0.75]) { const [x, h, z, half] = s[i - 1].map((v, k) => v + (s[i][k] - v) * t), top = q => { let m = -99; for (let o = 0; o < 5; o++) m = Math.max(m, w.ground(x + q * (half + o), z)); return m; }; for (let k = -0.8; k < 0.81; k += 0.05) if (w.ground(x + k * half, z) > h - 0.02) { dry += ` ${V(z).toFixed(0)}`; break; } if (Math.min(top(-1), top(1)) < h - 1) low += ` ${V(z).toFixed(0)}`; }
  check('water right across the river, all the way down', !dry, dry); check('and banks to hold it in', !low, low); }
check('islands at least 140 m apart', gap >= 140, `${gap.toFixed(0)} m`);
for (const y of [820, 846, 872, 896]) {
  const top = w.ground(X(240), Z(y)), foot = w.ground(X(230), Z(y));
  check(`Outpost cliff at y=${y}`, top >= 10 && top <= 15 && foot < -1, `top ${top.toFixed(1)} m, sea floor ${foot.toFixed(1)} m`);
}
check('Hill about 28 m', Math.abs(w.ground(X(405), Z(1064)) - 28) < 1.5, `${w.ground(X(405), Z(1064)).toFixed(1)} m`);

console.log('\nRoutes on foot');
for (const k of ['bayBridge', 'bridge', 'bridgeOutpost', 'outpostCliff', 'outpostHill', 'bayHangars', 'hangarsBridge', 'bayWreck', 'jettyBay', 'trailLow', 'sideEast', 'sideWest']) route(k, flat(L.PATHS[k]), { steer: k === 'sideEast' }); // its straight line brushes a steep edge
route('ladder', [[430, 313], [430, 298]]);
route('trailHigh', flat(L.TRAIL_HIGH));
const gapJump = p => p.on && p.mode === 'foot' && Math.abs(V(p.z) - 284.5) < 2 && Math.abs(U(p.x) - (L.GAP.west + L.GAP.east) / 2) < 1.75;
route('rock gap, running jump', [[412, 284.3], [394, 284.5]], { jumpAt: gapJump });
route('narrow ledge', [[395, 284.5], [391.8, 282.5], [369, 282.6], [367.5, 284]]);
route('behind the waterfall and into the alcove', [[367, 250], [364.5, 244.3], [350, 244.2], [350, 236]], { from: 61 });
for (const [x, y] of L.BUNKERS) route(`into the bunker at ${x},${y}`, [[256, 872], [250, y], [x, y]]);
{
  const p = start([434, 390]);
  const r = follow(p, [...flat(L.TRAIL_LOW).slice(2), [430, 306], [430, 298], ...flat(L.TRAIL_HIGH).slice(1, 5), [422, 283], [409, 284.3], [394, 284.5], [391.8, 282.5], [369, 282.6], [367.5, 284], [368, 262], [367, 250], [364.5, 244.3], [350, 244.2], [350, 236]], { jumpAt: gapJump });
  check('Mountain Wreck to the alcove in one go', r.ok && p.rescues === 0, `${r.t.toFixed(0)} s, ends ${at(p)}`);
}
{
  const p = start(L.homeAt(708, 208)), r = follow(p, [L.homeAt(680, 222), [640, 540], [625, 615]]);
  check('Life Raft, Home Island to the Bay', r.ok, `${r.t.toFixed(0)} s, ${Object.entries(r.modes).map(([k, v]) => `${k} ${v.toFixed(0)}`).join(', ')}`);
  route('Plane to the crate', [L.homeAt(708, 208), L.homeAt(740, 225), L.homeAt(802, 240)]);
  route('into a Hangar', [[690, 726], [664, 728], [664, 752]]);
  route('swim the river', [[592, 830], [470, 830]]);
  route('out of the sea onto the Jetty', [[640, 540], [596, 578], [588, 597]]);
}

console.log('\nFalls and Rescues');
const dist = (p, [x, y]) => Math.hypot(U(p.x) - x, V(p.z) - y);
{ // walk into the gap without jumping, from each side
  let p = start([409, 284.3]); push(p, -1, 0, 8, false, false);
  check('fall in the gap from the east', p.rescues > 0 && U(p.x) > L.GAP.east - 0.1, at(p));
  p = start([394, 284.5]); push(p, 1, 0, 8, false, false);
  check('fall in the gap from the west', p.rescues > 0 && U(p.x) < L.GAP.west + 0.1, at(p));
}
{
  let p = start([394, 284.5]); follow(p, [[391.8, 282.5], [380, 282.6]]); push(p, 0, 1, 3);
  check('ledge: pushing outwards is safe', p.rescues === 0 && p.y > 63, at(p));
  push(p, 0, 1, 0.1, true); push(p, 0, 1, 1); for (let i = 0; i < 300 && !p.rescues; i++) step(w, p, { dx: 0, dz: 0 }, DT);
  check('ledge: jumping off returns to its start', p.rescues === 1 && dist(p, [394, 284.5]) < 1.5, at(p));
}
{
  const p = start([430, 298.5]); follow(p, [[434, 302]]); push(p, 0, 1, 4);
  check('fall beside the ladder returns to its top', p.rescues >= 1 && p.y > L.LADDER.top - 1, at(p));
}
{
  const p = start([351, 244.4], L.FALLS.ledge + 1); push(p, 0, 1, 0.05, true); push(p, 0, 1, 1.5);
  const wet = p.mode === 'swim';
  const r = follow(p, [[356, 256], [367, 258]], { limit: 40 });
  check('jump into the pool, swim and walk out', wet && r.ok && p.rescues === 0, `${r.t.toFixed(0)} s, ends ${at(p)}`);
}
{
  const p = start([242, 872]); push(p, -1, 0, 6);
  const wet = p.mode !== 'foot', r = follow(p, [[222, 872], [222, 760], [262, 760], [262, 800]], { limit: 120 });
  check('off the Outpost cliff, then back by sea', wet && r.ok && p.rescues === 0, `${r.t.toFixed(0)} s, ends ${at(p)}`);
}

{ // wander off the trail onto a shelf, then fall off it
  const pace = 6 / SPEED.walk, p = start([414, 262]); follow(p, [[414, 256], [404, 249], [390, 256]], { limit: 30, pace }); // at 6 m/s: at some speeds he slides down here instead of falling
  const shelf = at(p); push(p, -1, 0.8, 8, false, false, pace);
  check('a fall from a mountain shelf returns to the path', p.rescues >= 1 && pathDist(U(p.x), V(p.z), L.TRAIL_HIGH) < 9, `${p.rescues} rescues, from ${shelf} to ${at(p)}`);
}

console.log('\nJeep roads: height changes along the middle and across a 3 m wide track');
for (const [name, path] of [['Bridge to Outpost', L.OUTPOST_ROAD], ['Outpost to the Hill', L.HILL_ROAD], ['Outpost to the cliff', L.CLIFF_PATH]]) {
  let grade = 0, lean = 0, length = 0;
  for (let i = 1; i < path.length; i++) {
    const [a, b] = [path[i - 1], path[i]], n = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / n, uy = (b[1] - a[1]) / n;
    length += n;
    for (let s = 0; s + 4 <= n; s += 1) {
      const h = (d, side) => w.ground(X(a[0] + ux * d - uy * side), Z(a[1] + uy * d + ux * side));
      grade = Math.max(grade, Math.abs(h(s + 4, 0) - h(s, 0)) / 4); lean = Math.max(lean, Math.abs(h(s, 1.5) - h(s, -1.5)) / 3);
    }
  }
  check(name, grade < 0.27 && lean < 0.27, `${length.toFixed(0)} m, steepest ${(grade * 100).toFixed(0)}%, most sideways lean ${(lean * 100).toFixed(0)}%`);
}

console.log('\nJeep roads: room for a vehicle, 2 m either side of the middle');
{
  const trees = w.scatter(4000, 7, 0, true); // far more than the game plants
  const roads = [['Bridge to Outpost', L.OUTPOST_ROAD], ['Outpost to the Hill', L.HILL_ROAD], ['Outpost to the cliff', L.CLIFF_PATH]];
  const blocked = (wx, wz, y) => w.solids.some(b => {
    const dx = wx - b.cx, dz = wz - b.cz, c = Math.cos(b.rot), n = Math.sin(b.rot);
    return b.cy + b.h / 2 > y + 0.3 && b.cy - b.h / 2 < y + 2.4 && Math.abs(dx * c - dz * n) < b.w / 2 && Math.abs(dx * n + dz * c) < b.d / 2;
  });
  const hits = path => {
    const out = [];
    for (let i = 1; i < path.length; i++) {
      const [a, b] = [path[i - 1], path[i]], n = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / n, uy = (b[1] - a[1]) / n;
      for (let d = 0; d <= n; d += 0.25) for (let side = -2; side <= 2; side += 0.25) {
        const x = a[0] + ux * d - uy * side, y = a[1] + uy * d + ux * side;
        if (blocked(X(x), Z(y), w.ground(X(x), Z(y)))) out.push(`${x.toFixed(0)},${y.toFixed(0)}`);
      }
    }
    return [...new Set(out)];
  };
  check('the test notices a building in the way', hits([[318, 845], [318, 870]]).length > 0);
  for (const [name, path] of roads) {
    const found = hits(path), tree = Math.min(...trees.map(([x, , z]) => pathDist(U(x), V(z), path)));
    check(name, !found.length && tree > 4, `nearest tree ${tree.toFixed(1)} m${found.length ? ', blocked at ' + found.slice(0, 4).join(' ') : ''}`);
  }
  let narrow = 0; const [a, b] = L.BRIDGE, n = Math.hypot(b[0] - a[0], b[1] - a[1]); // the damaged middle is meant to be too narrow
  for (let d = 0.5; d < n - 0.5; d += 0.25) if (d / n < 0.41 || d / n > 0.59) for (const side of [-2, 2]) {
    const x = X(a[0] + (b[0] - a[0]) * d / n - (b[1] - a[1]) / n * side), z = Z(a[1] + (b[1] - a[1]) * d / n + (b[0] - a[0]) / n * side);
    if (!w.surface(x, z, 4).deck || blocked(x, z, 3.32)) narrow++;
  }
  check('Bridge, either side of the broken middle', !narrow, narrow ? `${narrow} narrow spots` : '4 m wide');
}

console.log('\nShortcuts and traps (land only, 1 m squares)');
{
  const [x0, y0, W, H] = [200, 145, 660, 1020], h = new Float32Array(W * H), steep = new Float32Array(W * H), s = [0, 0];
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const k = j * W + i; h[k] = w.main.at(x0 + i, y0 + j, w.main.h, s) ?? -9; steep[k] = Math.hypot(...s); }
  const water = k => Math.hypot(x0 + k % W - L.POOL.x, y0 + Math.floor(k / W) - L.POOL.y) < L.POOL.r + 1.5 ? L.POOL.level : 0;
  const feet = k => Math.max(h[k], water(k) - 1), climbable = (a, b) => (feet(b) <= water(b) || steep[b] <= STEEP) && feet(b) - feet(a) < 1.6;
  const around = (k, visit) => { const i = k % W, j = (k - i) / W; for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) { const a = i + di, b = j + dj; if (a >= 0 && b >= 0 && a < W && b < H) visit(b * W + a); } };
  // Everywhere that can be reached. Drops down a cliff add up, and too long a drop is a Rescue, not a route.
  const fill = (start, anyFall = false) => {
    const drop = new Float32Array(W * H).fill(Infinity), todo = [start]; drop[start] = 0;
    while (todo.length) { const a = todo.pop(); around(a, b => {
      const down = feet(a) - feet(b); if (down < 0 && !climbable(a, b)) return;
      const total = anyFall ? 0 : Math.max(0, down) + (steep[a] > CLIFF ? drop[a] : 0); if (total > BAD_FALL && steep[b] > CLIFF || total > BAD_FALL + 0.5) return;
      const left = steep[b] > CLIFF ? total : 0; if (left < drop[b] - 0.01) { drop[b] = left; todo.push(b); }
    }); }
    return drop.map(d => (d < Infinity ? 1 : 0));
  };
  // Everywhere that can certainly get back to a point: long steep drops do not count.
  const fillBack = start => {
    const seen = new Uint8Array(W * H), todo = [start]; seen[start] = 1;
    while (todo.length) { const b = todo.pop(); around(b, a => {
      if (seen[a] || !(feet(b) <= feet(a) ? feet(a) - feet(b) < BAD_FALL && !(steep[a] > CLIFF && steep[b] > CLIFF) : climbable(a, b))) return;
      seen[a] = 1; todo.push(a);
    }); }
    return seen;
  };
  const id = ([x, y]) => (Math.round(y) - y0) * W + Math.round(x) - x0;
  const from = fill(id([434, 390])), to = fillBack(id([434, 390])), toLadder = fillBack(id([430, 298])), toLedge = fillBack(id([368, 270]));
  for (const [name, p] of [['top of the ladder', [430, 298]], ['summit', L.SUMMIT], ['path west of the ledge', [368, 270]], ['pool bank', [368, 256]]]) check(`no way round to the ${name}`, !from[id(p)]);
  check('flood fill does reach the foot of the ladder', from[id([430, 313])]);
  const upper = fill(id([430, 298]));
  for (const [name, p] of [['path west of the ledge', [368, 270]], ['pool bank', [368, 256]]]) check(`from the trail, no way round to the ${name}`, !upper[id(p)]);
  check('flood fill from the ladder does reach the summit', upper[id(L.SUMMIT)]); check('and the rock gap', upper[id([411, 284])]);
  // Traps: gentle ground with no way off, not even by falling (a Rescue goes back to the path). The ladder and the ledge both lead out, so reaching them counts.
  const count = (seen, label) => { const spots = []; for (let k = 0; k < seen.length; k++) if (seen[k] && !to[k] && !toLadder[k] && !toLedge[k] && steep[k] <= STEEP && h[k] > 0) spots.push(k);
    const groups = []; const left = new Set(spots); for (const k of spots) { if (!left.has(k)) continue; const q = [k]; left.delete(k); let n = 0, m = k; while (q.length) { const c = q.pop(); n++; m = c; for (const d of [1, -1, W, -W, W + 1, W - 1, -W + 1, -W - 1]) if (left.delete(c + d)) q.push(c + d); } 
      const out = fill(m, true); let free = false; for (let j = 0; j < out.length && !free; j++) free = out[j] && (to[j] || toLadder[j] || toLedge[j]);
      if (!free) groups.push([n, x0 + m % W, y0 + Math.floor(m / W), +h[m].toFixed(0)]); }
    groups.sort((a, b) => b[0] - a[0]); check(label, groups.length === 0, groups.slice(0, 12).map(g => `${g[0]} m2 at ${g[1]},${g[2]} (${g[3]} m)`).join('; ')); };
  count(from, 'no traps reachable from below'); count(upper, 'no traps reachable from the trail'); count(fill(id([368, 256])), 'no traps reachable from the pool');
}

console.log(failed ? `\n${failed} FAILED` : '\nALL PASSED');
process.exitCode = failed ? 1 : 0;
