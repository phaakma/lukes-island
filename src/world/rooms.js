// Places inside the rock, each in a space of its own. A space answers the same questions as the island
// (surface, waterLevel, solids...), so the player and the balls move in it by the same rules. No three.js.
import { clamp, noise, pathDist, rng, segDist, smooth } from './maths.js';
import { kit } from './dressing.js';
import { baseCeil, baseOpen, baseShut, dressBase, LAMPS } from './base.js';
import { dressBelow, BELOW } from './below.js';
import { makeTube } from './tube.js';
import { makeFar } from './isles.js';
import { makeCosmic, makeOrbit, makeStarship } from './starship.js';
import { U, V } from './tools.js';

const WOOD = 0x9c7b52, DARKWOOD = 0x6e5138, STEEL = 0x6c7274, DARK = 0x35383a, KHAKI = 0xb3a274, OLIVE = 0x5f6b45, SACK = 0xb79d6e, CREAM = 0xf0e6cc;

// open(x, z), floor(x, z) and ceil(x, z) describe the hollow; walls are worked out from where it is open.
export function makeSpace(o) {
  const s = { cell: 1, rough: true, lamps: [], ambient: 0.2, level: () => -99, slopes: true, ...o, boxes: [], solids: [], decks: [], signs: [], spots: {}, ladders: [], ladder: null, bits: {}, paths: [] };
  const { cell, x0, z0, x1, z1 } = s, nx = Math.round((x1 - x0) / cell), nz = Math.round((z1 - z0) / cell), map = new Uint8Array(nx * nz); // 1 = open, 2 = open, but behind a hidden door
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const x = x0 + (i + 0.5) * cell, z = z0 + (j + 0.5) * cell; map[j * nx + i] = s.open(x, z) ? 1 : s.hide?.(x, z) ? 2 : 0; }
  s.nx = nx; s.nz = nz; s.is = (i, j) => i >= 0 && j >= 0 && i < nx && j < nz && map[j * nx + i] > 0; s.plain = (i, j) => s.is(i, j) && map[j * nx + i] === 1;
  const cellAt = f => (x, z) => f(Math.floor((x - x0) / cell), Math.floor((z - z0) / cell)); s.isOpen = cellAt(s.is); s.plainOpen = cellAt(s.plain); // plain: as it looks with the hidden door shut
  // Walls: runs of closed cells beside open ones, in pieces short enough for the player's collision check.
  const T = 1, piece = Math.round(12 / cell);
  const run = (n, m, test, make) => { for (let a = 0; a < m; a++) for (let b = 0; b < n;) { if (!test(b, a)) { b++; continue; } const from = b; while (b < n && b - from < piece && test(b, a)) b++; make(from, b, a); } };
  for (const d of [-1, 1]) {
    run(nx, nz, (i, j) => s.is(i, j) && !s.is(i, j + d), (a, b, j) => s.solids.push({ cx: x0 + (a + b) / 2 * cell, cz: z0 + (d < 0 ? j : j + 1) * cell + d * T / 2, cy: 0, w: (b - a) * cell, h: 300, d: T, rot: 0 }));
    run(nz, nx, (j, i) => s.is(i, j) && !s.is(i + d, j), (a, b, i) => s.solids.push({ cz: z0 + (a + b) / 2 * cell, cx: x0 + (d < 0 ? i : i + 1) * cell + d * T / 2, cy: 0, d: (b - a) * cell, h: 300, w: T, rot: 0 }));
  }
  const out = { h: 0, deck: null, sx: 0, sz: 0, steep: 0 };
  s.surface = (x, z, reach) => {
    out.h = s.floor(x, z); out.deck = null; out.sx = out.sz = 0;
    if (s.slopes) { out.sx = clamp((s.floor(x + 0.3, z) - s.floor(x - 0.3, z)) / 0.6, -3, 3); out.sz = clamp((s.floor(x, z + 0.3) - s.floor(x, z - 0.3)) / 0.6, -3, 3); }
    for (const k of s.decks) {
      if (k.off) continue; const dx = x - k.cx, dz = z - k.cz, c = Math.cos(k.rot), n = Math.sin(k.rot);
      if (Math.abs(dx * c - dz * n) <= k.w / 2 && Math.abs(dx * n + dz * c) <= k.d / 2 && k.top <= reach && k.top > out.h) { out.h = k.top; out.deck = k; out.sx = out.sz = 0; }
    }
    out.steep = Math.hypot(out.sx, out.sz); return out;
  };
  s.over = (x, z) => { let h = s.ceil(x, z); for (const l of s.ladders) if (Math.abs(x - l.x) < 3.2 && Math.abs(z - l.z) < 3.4) h = Math.max(h, l.top + 3); return h; }; // the ceiling, higher above ladders
  // As drawn, rock is lumpier than that. Balls keep below the lumps.
  s.lump = (x, z) => noise(x / 2.1 + 40, z / 2.1); const lumpy = (x, z) => { const n = s.lump(x, z); return Math.max(s.floor(x, z) + 2.4, s.over(x, z) + n * (n < 0 ? 0.75 : 0.25)); };
  s.roof = (x, z) => (s.rough ? Math.min(lumpy(x, z), lumpy(x + 0.5, z), lumpy(x - 0.5, z), lumpy(x, z + 0.5), lumpy(x, z - 0.5)) : s.over(x, z));
  s.ground = (x, z) => s.floor(x, z);
  s.waterLevel = (x, z) => s.level(x, z);
  s.sample = (x, z) => ({ h: s.floor(x, z), coast: s.raft && s.floor(x, z) < -0.7 ? -9 : 9 });
  s.safeGround = (x, z) => s.isOpen(x, z) && s.floor(x, z) > s.level(x, z);
  s.box = (cx, cy, cz, w, h, d, rot, col, { solid = true, rock = false, shape, tilt, hidden = false, duck = false } = {}) => { const b = { cx, cy, cz, w, h, d, rot, col, rock, shape, tilt, duck }; if (!hidden) s.boxes.push(b); if (solid) s.solids.push(b); return b; };
  s.put = (x, up, z, w, h, d, col, opt = {}) => s.box(x, s.floor(x, z) + up + h / 2, z, w, h, d, opt.turn || 0, col, opt);
  s.sign = (text, x, y, z, yaw, w, h, style = 'stencil') => s.signs.push({ text, x, y, z, yaw, w, h, style });
  // A rock step with a ladder on its south side.
  s.addLadder = (name, x, z, bottom, top, width, depth) => {
    s.box(x, (bottom + top) / 2 - 1, z - depth / 2, width, top - bottom + 2, depth, 0, 0x7d6f62, { rock: true }); s.decks.push({ cx: x, cz: z - depth / 2, w: width, d: depth, rot: 0, top: top + 0.04, bit: name });
    for (const a of [-0.32, 0.32]) s.box(x + a, (bottom + top) / 2 + 0.3, z + 0.18, 0.1, top - bottom + 1, 0.12, 0, DARKWOOD, { solid: false });
    for (let r = bottom + 0.3; r < top + 0.1; r += 0.4) s.box(x, r, z + 0.18, 0.64, 0.07, 0.08, 0, WOOD, { solid: false });
    s.ladders.push({ x, z, nx: 0, nz: 1, bottom, top: top + 0.04, bit: name }); s.bits[name] = { ends: [[U(x), V(z + 1.6)], [U(x), V(z - depth + 0.4)]] };
  };
  return s;
}
const blob = (list, x, z) => Math.min(...list.map(([a, b, r]) => Math.hypot(x - a, z - b) - r)) + noise(x / 3.5, z / 3.5) * 0.7;
const props = (s, x, z, side = 1.35, h = 2.35) => { for (const a of [-side, side]) s.put(x + a, 0, z, 0.2, h, 0.2, DARKWOOD, { solid: false }); s.put(x, h, z, side * 2 + 0.5, 0.22, 0.26, DARKWOOD, { solid: false }); };

// ---- the Diamond Mine: dug in the 1800s, found again by the soldiers ----
export const POOL = { x: 34, z: -37, r: 4.4, level: -0.15 };
export const TRACK = { start: [0, -19.5], fork: 5.5, end: 12, right: [0.9162, -0.4008], smash: 10.4, far: 13.4 };
export function trackAt(s, right) {
  const T = TRACK, [x, z] = T.start; if (s <= T.fork || !right) return { x, z: z - s, rot: 0 };
  const k = s - T.fork; return { x: x + T.right[0] * k, z: z - T.fork + T.right[1] * k, rot: Math.atan2(-T.right[0], -T.right[1]) };
}
// A room nobody knows about, and the door to it. z0 and z1 are its sides; x is where the cave wall was.
export const HIDDEN = { x: 38, z0: -23, z1: -20, room: [45.4, -21.5, 4.1], seconds: 3.6 };
function makeMine() {
  const H = HIDDEN, [hx, hz, hr] = H.room;
  const caves = [[20, -28, 11], [30, -36, 9.5], [31, -21, 7], [12.5, -28.5, 4]], deep = (x, z) => (x > 9 && z < -13 && z > -47 ? blob(caves, x, z) : 9);
  const s = makeSpace({ id: 'mine', x0: -6, x1: 52, z0: -54, z1: 4, ambient: 0.17, colour: 'rock',
    hide: (x, z) => (x > H.x && x < H.x + 4 && z > H.z0 && z < H.z1) || (x > 40 && Math.hypot(x - hx, z - hz) < hr),
    open: (x, z) => (Math.abs(x) < 1.7 && z > -17.5 && z < 2) || (Math.abs(x) < 5 && z > -33 && z < -17) || (x >= 5 && x < 11 && z > -31 && z < -26) || deep(x, z) < 0 || (Math.abs(x - 25) < 1.6 && z < -42 && z > -52),
    floor: (x, z) => { const d = Math.hypot(x - POOL.x, z - POOL.z); return d < POOL.r ? -2 * smooth(POOL.r, 0, d) : 0; },
    ceil: (x, z) => { const f = deep(x, z); if (x > 40.5 && Math.abs(z - hz) < 6) return 2.8 + 2.6 * smooth(4.6, 1.5, Math.hypot(x - hx, z - hz)); return Math.abs(x) < 5 && z < -17 ? 4 : f < 0 ? 3 + 8 * smooth(0, 9, -f) : 2.8; },
    level: (x, z) => (Math.hypot(x - POOL.x, z - POOL.z) < POOL.r + 0.5 ? POOL.level : -99),
    lamps: [[0, 1.8, 1, 0xffe3b8, 9, 1.5], [0, 2, -7, 0xff9d4a, 6, 0.5], [0, 2, -14.5, 0xff9d4a, 6, 0.5], [-3.5, 2.4, -20, 0xffa85a, 9, 0.9], [3.5, 2.4, -31, 0xffa85a, 8, 0.7], [16, 3, -36, 0xffa85a, 10, 0.7], [POOL.x, 6, POOL.z, 0xfff0cc, 15, 2.6], [31, 2, -16, 0xcfe9ee, 8, 0.8], [25, 2, -47, 0xffa85a, 6, 0.4]],
    hiddenLamps: [[hx, 3.6, hz, 0x9fe4ff, 10, 2.1], [H.x + 2.5, 2, hz, 0x9fe4ff, 5, 0.5]] });
  const { spots: S } = s, k = kit(s.put);
  for (const z of [-1.5, -5.5, -13.5]) props(s, 0, z); for (const z of [-19, -24, -29]) props(s, 0, z, 4.4, 3.5); for (const x of [7, 10]) { s.put(x, 0, -30.4, 0.2, 2.4, 0.2, DARKWOOD, { solid: false }); s.put(x, 0, -26.5, 0.2, 2.4, 0.2, DARKWOOD, { solid: false }); s.put(x, 2.4, -28.4, 0.24, 0.2, 4.6, DARKWOOD, { solid: false }); }
  // a fallen roof beam, to duck under
  s.box(0, 2.1, -10, 3.6, 1.6, 0.5, 0, DARKWOOD, { hidden: true, duck: true }); s.box(0, 1.55, -10, 3.4, 0.35, 0.35, 0, DARKWOOD, { solid: false, tilt: 0.1 }); s.box(0.3, 1.9, -10.1, 3.2, 0.3, 0.2, 0.06, WOOD, { solid: false }); s.box(0, 2.45, -10, 3.2, 0.8, 0.6, 0, 0x7d6f62, { rock: true, solid: false });
  S.beam = [0, 1, -10];
  S.lantern = [1.35, 1.35, -2.6]; s.put(1.45, 1.75, -2.6, 0.3, 0.05, 0.05, STEEL, { solid: false });
  s.sign('J.H. 1867', -1.62, 1.5, -6.6, Math.PI / 2, 0.9, 0.3, 'carved');
  // rails
  const rail = (a, b) => { const n = Math.hypot(b[0] - a[0], b[1] - a[1]), rot = Math.atan2(b[0] - a[0], b[1] - a[1]), c = Math.cos(rot), q = Math.sin(rot); for (const e of [-0.45, 0.45]) s.box((a[0] + b[0]) / 2 + c * e, 0.12, (a[1] + b[1]) / 2 - q * e, 0.08, 0.1, n, rot, STEEL, { solid: false }); for (let d = 0.4; d < n; d += 0.9) s.box(a[0] + (b[0] - a[0]) * d / n, 0.04, a[1] + (b[1] - a[1]) * d / n, 1.4, 0.08, 0.24, rot, DARKWOOD, { solid: false }); };
  rail([0, -18], [0, -31.6]); { const a = trackAt(TRACK.fork, true), b = trackAt(TRACK.far + 1.6, true); rail([a.x, a.z], [b.x, b.z]); }
  s.put(0, 0, -32.3, 1.6, 0.9, 0.4, DARKWOOD);
  S.lever = [1.3, 1, -23.2]; S.boards = [5.35, 0, -28.4]; s.boards = s.box(5.35, 1.3, -28.4, 0.3, 2.8, 5.2, 0, WOOD, { hidden: true });
  // what the miners left
  for (const [x, z, t] of [[-4, -19, 0.2], [-4.2, -20.1, 0.7], [-3.4, -18.4, 1.2], [4, -18.6, 0.4]]) { s.put(x, 0, z, 0.8, 0.45, 0.55, SACK, { turn: t }); s.put(x, 0.42, z, 0.3, 0.12, 0.3, SACK, { turn: t, solid: false }); }
  for (const [x, z, t] of [[-4.5, -24, 0.3], [-4.6, -26.5, -0.2], [13, -32.4, 0.6]]) { s.box(x, 0.7, z, 0.06, 1.4, 0.06, t, WOOD, { solid: false, tilt: 0.25 }); s.box(x, 1.35, z - 0.15, 0.06, 0.09, 0.9, t + 1.5, STEEL, { solid: false }); }
  k.drum(-4.3, -30, DARKWOOD); k.drum(-3.5, -30.6, DARKWOOD); k.crate(4.2, -31.8, 0.8, 0, 0.3, WOOD);
  // what the soldiers left
  k.crate(15.5, -36.2, 0.9, 0, 0.3); k.crate(16.7, -36.6, 0.7, 0, 0.8); S.note = [15.5, 0.85, -36]; s.put(15.3, 0.77, -36.1, 0.3, 0.02, 0.22, CREAM, { solid: false }); s.put(16.7, 0.62, -36.6, 0.34, 0.2, 0.34, OLIVE, { solid: false, shape: 'y' }); s.put(14.6, 0, -35.6, 0.16, 0.14, 0.16, STEEL, { solid: false, shape: 'y' });
  S.heaps = [[24, 0, -22, 1.5], [21.5, 0, -33, 1.1], [28, 0, -29, 0.8], [13.5, 0, -25.6, 0.7], [37.5, 0, -30.5, 0.9], [23.6, 0, -40.4, 0.8]];
  S.exit = [0, 1.2, 1.6]; S.slide = [32, 0.6, -15.2]; S.crack = [25, 1.2, -51.4]; S.pool = [POOL.x, POOL.level, POOL.z];
  s.put(25, 0, -51.7, 2.9, 2.3, 0.14, DARKWOOD, { solid: false }); s.put(25, 1.1, -51.55, 2.9, 0.2, 0.1, STEEL, { solid: false });
  s.cave = { deep, caves };
  // diamonds set in the walls and roof: the first of them are large enough to bounce off
  const R = rng(9), glints = s.glints = []; for (let n = 0; n < 9000 && glints.length < 620; n++) { const x = 9 + R() * 34, z = -47 + R() * 34, d = deep(x, z); if (d > 0 || !s.plainOpen(x, z)) continue; if (R() < 0.5) glints.push([x, s.ceil(x, z) - 0.15, z]); else if (d > -1.6) { const a = Math.atan2(z + 31, x - 25); glints.push([x + Math.cos(a) * 0.4, 0.4 + R() * (s.ceil(x, z) - 0.6), z + Math.sin(a) * 0.4]); } }
  s.stones = glints.slice(0, 420).map((p, i) => [...p, 0.08 + (i * 0.37 % 1) ** 2 * 0.3]);
  // the hidden door: nothing is set in it, and the stone that opens it is one of several around the walls
  const onDoor = ([x, y, z]) => x > H.x - 1.1 && y < 3.1 && z > H.z0 - 0.4 && z < H.z1 + 0.4; s.glints = glints.filter(q => !onDoor(q)); s.stones = s.stones.filter(q => !onDoor(q));
  s.hiddenAt = H; s.door = s.box(H.x + 0.5, 0, (H.z0 + H.z1) / 2, 1, 300, H.z1 - H.z0, 0, 0, { hidden: true });
  s.knobs = [[34, -23.95, 1, 0], [34, -17.6, 1, 0.12], [33, -26.4, 1, -0.1], [30, -36, 0.75, -0.66], [30, -36, -0.4, -0.9], [20, -28, -0.75, 0.66], [22, -28, -0.2, -1], [20, -28, 0.1, 1], [28, -20, -0.35, 1]].map(([x, z, a, c]) => { const n = Math.hypot(a, c); a /= n; c /= n; while (s.plainOpen(x + a * 0.1, z + c * 0.1)) { x += a * 0.1; z += c * 0.1; } return { x, y: 1.35, z, dx: a, dz: c }; });
  s.put(hx, 0, hz, 1.05, 0.5, 1.05, 0x7d6f62, { rock: true, turn: 0.4 }); s.put(hx, 0.5, hz, 0.72, 0.16, 0.72, 0x8a7663, { turn: 0.1 }); S.giant = [hx, 0.62, hz, 0.3];
  { const q = rng(27); for (let i = 0; i < 90; i++) { const a = q() * 6.28, up = q(), c = [hx + Math.cos(a) * (hr - 0.15), 0.2 + up * 2.7, hz + Math.sin(a) * (hr - 0.15)]; if (c[0] < hx - 2.6 && Math.abs(c[2] - hz) < 2.3) continue; s.glints.push(c); s.stones.push([...c, 0.1 + q() ** 2 * 0.34]); } }
  return s;
}

// ---- the sea cave: open to the sea, with a way up to the mine ----
const CLIMB = [[[14, -16, 1.2], [14, -35.5, 4]], [[14, -35.5, 9], [14, -44, 10], [-6, -46, 15], [-8, -62.5, 18]], [[-8, -62.5, 23.5], [-8, -66, 24], [6, -73, 27], [6, -84, 28.5]]];
function makeSeaCave() {
  const caves = [[0, 8, 20], [-15, -4, 16], [14, -6, 17], [0, 29, 9], [0, 40, 7.5]], grotto = [-8, -53, 7];
  const hall = (x, z) => (z > -26 ? blob(caves, x, z) : 9), lagoon = (x, z) => Math.min(Math.hypot(x, z - 12) - 13, z > 12 ? Math.abs(x) - 5.5 : 99);
  const climb = (x, z) => { let best = 1e9, h = 0; for (const path of CLIMB) for (let i = 1; i < path.length; i++) { const [d, t] = segDist(x, z, path[i - 1], path[i]); const e = d + (path === CLIMB[0] && z < -35.5 || path === CLIMB[1] && (z > -35.5 || (z < -62.5 && x < 0)) || path === CLIMB[2] && z > -62.5 ? 50 : 0); if (e < best) { best = e; h = path[i - 1][2] + (path[i][2] - path[i - 1][2]) * t; } } return [best > 40 ? best - 50 : best, h]; };
  const niche = (x, z) => x > 0 && x < 3 && z > -44 && z < -41;
  const floor = (x, z) => { if (niche(x, z)) return SLAB.y; if (z > -17.5) { const g = lagoon(x, z); return g < 0 ? Math.max(-5, g * 0.7) : 1.2 * smooth(0, 6, g); } return climb(x, z)[1]; };
  const s = makeSpace({ id: 'sea', x0: -56, x1: 48, z0: -88, z1: 44, ambient: 0.13, colour: 'rock', raft: true,
    open: (x, z) => hall(x, z) < 0 && !baseShut(x, z) || baseOpen(x, z) || (z < -15 && climb(x, z)[0] < 1.75) || niche(x, z) || Math.hypot(x - grotto[0], z - grotto[1]) < grotto[2],
    floor, ceil: (x, z) => { const f = hall(x, z), b = baseCeil(x, z); if (b && f >= 0) return b; if (b && x > 0) return Math.max(b, 3.4 + 19 * smooth(0, 15, -f)); if (f < 0 && z > -24) return Math.max(3.4 + 19 * smooth(0, 15, -f) * (z > 24 ? 0.4 : 1), floor(x, z) + 3); const g = grotto[2] - Math.hypot(x - grotto[0], z - grotto[1]); return floor(x, z) + 3 + (g > 0 ? 5 * smooth(0, 5, g) : 0); },
    level: (x, z) => (z > -17.5 && lagoon(x, z) < 1 ? 0 : -99),
    lamps: [[0, 4, 41, 0xfff0d4, 34, 3.4], [0, 14, 6, 0x4fc3d8, 34, 1.1], [-16, 9, -6, 0x55d6c2, 22, 0.8], [15, 9, -8, 0x55d6c2, 22, 0.8], [7, 2.4, -4.5, 0xffa85a, 10, 1.1], [14, 6, -29, 0xffa85a, 9, 0.6], [14, 12, -42, 0xffa85a, 9, 0.6], [-8, 21, -53, 0x6fe0d0, 14, 1.3], [-8, 21, -60, 0xffa85a, 7, 0.5], [-5, 26, -67, 0xffa85a, 8, 0.5], [6, 30, -79, 0xffa85a, 9, 0.7], ...LAMPS] });
  const { spots: S } = s, k = kit(s.put);
  s.decks.push({ cx: 5.2, cz: 0.5, w: 2.6, d: 13, rot: 0, top: 0.95, bit: null }); s.box(5.2, 0.8, 0.5, 2.6, 0.24, 13, 0, WOOD, { solid: false }); for (const z of [-3, 1.5, 6]) for (const x of [4.1, 6.3]) s.box(x, -1.2, z, 0.24, 5, 0.24, 0, DARKWOOD, { solid: false, shape: 'y' });
  s.addLadder('climb1', 14, -34.5, 3.86, 9, 5, 2); s.addLadder('climb2', -8, -61.5, 17.8, 23.5, 5, 2);
  // an old rowing boat, nets and lamps by the landing
  for (const [x, z, t] of [[-10, -6, 0.5]]) { s.put(x, 0, z, 1.3, 0.12, 3.4, DARKWOOD, { turn: t }); for (const e of [-0.65, 0.65]) s.put(x + Math.cos(t) * e, 0.1, z - Math.sin(t) * e, 0.1, 0.45, 3.4, WOOD, { turn: t }); s.put(x, 0.4, z, 1.3, 0.06, 0.3, WOOD, { turn: t, solid: false }); }
  k.crate(8.6, -4.2, 0.9, 0, 0.3, WOOD); k.crate(9.7, -4.8, 0.7, 0, 1, WOOD); k.drum(8.2, -5.6, DARKWOOD); s.put(7.4, 0, -4.5, 0.12, 2.2, 0.12, DARKWOOD); s.put(7.4, 2, -4.3, 0.18, 0.26, 0.18, 0xffc46a, { solid: false });
  for (const [x, z, r] of [[-26, -9.6, 2.6], [23, -14, 2.8], [26, -3, 2.2], [-6, -15, 2], [3, -13, 1.4], [22, -9, 1.5]]) s.put(x, -0.5, z, r, r * 0.8, r * 0.9, 0x7d6f62, { rock: true, turn: x });
  // miners' camp in the grotto
  k.crate(-12, -50, 0.7, 0, 0.4, WOOD); s.put(-11, 0, -56, 1.9, 0.12, 0.8, KHAKI, { turn: 0.5, solid: false }); s.put(-10.6, 0.12, -56.5, 0.4, 0.12, 0.3, CREAM, { turn: 0.5, solid: false }); s.put(-5, 0, -56.6, 0.5, 0.3, 0.5, DARK, { shape: 'y', solid: false }); s.put(-5, 0.3, -56.6, 0.22, 0.2, 0.22, STEEL, { shape: 'y', solid: false }); s.sign('UP TO THE STARS\nMind your head. J.H.', -14.6, 17.7, -53, Math.PI / 2, 1.8, 0.6, 'carved');
  s.put(-12, 0.56, -50, 0.2, 0.28, 0.2, 0xffc46a, { solid: false });
  for (const [x, z] of [[14, -30], [14, -41], [3, -45], [-8, -65], [6, -79]]) { const a = 1.3; for (const e of [-a, a]) s.put(x + (x === 3 ? 0 : e), 0, z + (x === 3 ? e : 0), 0.18, 2.5, 0.18, DARKWOOD, { solid: false }); s.put(x, 2.5, z, x === 3 ? 0.2 : 3, 0.2, x === 3 ? 3 : 0.2, DARKWOOD, { solid: false }); }
  s.put(6, 0, -84.9, 2.9, 2.4, 0.14, DARKWOOD, { solid: false }); s.put(6, 1.1, -84.75, 2.9, 0.2, 0.1, STEEL, { solid: false });
  S.crack = [6, 29.6, -84.4]; S.gems = [[-27.2, 0.1, -7.2], [24.8, 0.1, -15.2], [-13.4, 0.1, -55], [7.3, 0.1, -76.5]].map(([x, u, z]) => [x, floor(x, z) + u, z]);
  S.start = [0, 0, 33]; S.mouth = 40; S.dock = { x: 1.9, z: 3, yaw: 0 }; s.lagoon = lagoon; s.worms = [caves, grotto];
  dressBase(s, k);
  s.slab = s.box(SLAB.x, SLAB.y + 1.5, SLAB.z, SLAB.wide + 0.4, 5, 0.5, 0, 0, { hidden: true }); S.slab = [SLAB.x, SLAB.y + 1.25, SLAB.z - 0.4]; s.put(SLAB.x, 0, -41.15, 3, 3, 0.1, 0x0b0d10, { solid: false });
  // points of rock that hang from the roof: [x, bottom, z, length]
  const R = rng(19); s.spikes = []; for (let n = 0; n < 700 && s.spikes.length < 70; n++) { const x = -34 + R() * 68, z = -26 + R() * 50; if (baseCeil(x, z) || !s.isOpen(x, z) || !s.isOpen(x + 1.5, z) || !s.isOpen(x - 1.5, z)) continue; const h = s.ceil(x, z), k = 0.8 + R() * 2.4; if (h >= 7) s.spikes.push([x, h + 0.5 - k, z, k]); }
  return s;
}

// ---- and one more ----
function makeBelow() {
  const find = (x, z) => BELOW.rects.find(r => x >= r[0] && x < r[1] && z >= r[2] && z < r[3]), W = BELOW.water, wet = (x, z) => x > W[0] && x < W[1] && z > W[2] && z < W[3];
  const s = makeSpace({ id: 'below', x0: BELOW.x0, x1: BELOW.x1, z0: BELOW.z0, z1: BELOW.z1, cell: 0.5, rough: false, slopes: false, ambient: 0.2, colour: 'concrete', lamps: BELOW.lamps,
    open: (x, z) => !!find(x, z), floor: (x, z) => (wet(x, z) ? -4 : 0), ceil: (x, z) => find(x, z)?.[4] ?? 2.8, level: (x, z) => (wet(x, z) ? W[4] : -99) });
  dressBelow(s, kit(s.put)); return s;
}

// ---- behind the slab in the side of the climb: a round room with a ring in it ----
export const SLAB = { x: 1.5, z: -42.3, y: 13, wide: 3, high: 2.7, seconds: 3.4, in: -41.9 }; // the slab in the south wall of the tunnel, and how far through it the vault begins
function makeVault() {
  const s = makeSpace({ id: 'vault', x0: -9, x1: 9, z0: -9, z1: 13, ambient: 0.16, colour: 'rock', open: (x, z) => Math.hypot(x, z) < 6.8 + noise(x / 3, z / 3) * 0.5 || (Math.abs(x) < 1.5 && z > 5 && z < 12),
    floor: () => 0, ceil: (x, z) => (z > 6.4 ? 2.9 : 3 + 4 * smooth(6.8, 1, Math.hypot(x, z))), lamps: [[0, 2.2, -2.6, 0x7fd8ff, 11, 1.7], [0, 5, 1, 0xffd9a0, 10, 0.7], [0, 2, 10, 0xffa85a, 6, 0.6]] });
  ringAt(s, 0, 0, -3, 0); for (let i = 0; i < 7; i++) { const a = 0.75 + i * 0.94; if (i === 0 || Math.abs(a - 4.71) < 0.7) continue; const x = Math.cos(a) * 5.4, z = Math.sin(a) * 5.4; if (z > 4.2) continue; s.put(x, 0, z, 0.7, 2.6, 0.6, 0x84705f, { rock: true, turn: -a }); }
  s.sign('THREE ISLANDS\nONE DOOR', -1.42, 1.7, 8.2, Math.PI / 2, 1.5, 0.5, 'carved'); s.spots.exit = [0, 1.2, 11.7]; return s;
}
// A ring to walk through, and a board of buttons beside it. The same on every island; see isles.js for theirs.
function ringAt(s, x, y, z, yaw, board = true) { const c = Math.cos(yaw), n = Math.sin(yaw), at = [x + c * 2.75 + n * 0.7, y, z - n * 2.75 + c * 0.7]; s.spots.portal = { x, y, z, yaw, panel: at }; for (const e of [-1.95, 1.95]) s.box(x + c * e, y + 1.8, z - n * e, 0.7, 3.6, 0.6, yaw, 0, { hidden: true }); if (board) s.box(at[0], y + 0.8, at[2], 0.7, 1.6, 0.3, yaw, 0, { hidden: true }); }

// ---- the underground stream, from the lake to the sea on the north island: full of water to the roof ----
const GOLD = 0xd6a02c, STONE = 0x9a958b, FLOW = [[0, -6], [0, 8], [5, 20], [-5, 34], [-4, 48], [7, 60], [9, 74], [1, 86], [0, 102]], NOOK = [[7, 60], [15, 63], [19, 58]], CAVE = [-6, 42];
export function flowAt(x, z) { // which way the stream runs here
  let best = 1e9, dir = [0, 1]; for (let i = 1; i < FLOW.length; i++) { const a = FLOW[i - 1], b = FLOW[i], [d] = segDist(x, z, a, b); if (d < best) { best = d; const n = Math.hypot(b[0] - a[0], b[1] - a[1]); dir = [(b[0] - a[0]) / n, (b[1] - a[1]) / n]; } } return dir;
}
function makeStream() {
  const way = (x, z) => pathDist(x, z, FLOW), nook = (x, z) => pathDist(x, z, NOOK), cave = (x, z) => Math.hypot(x - CAVE[0], z - CAVE[1]);
  const s = makeSpace({ id: 'stream', x0: -20, x1: 26, z0: -6, z1: 102, slopes: true, ambient: 0.2, colour: 'rock', level: () => 60, open: (x, z) => way(x, z) < 2.5 + noise(x / 4, z / 4) * 0.5 || cave(x, z) < 8.5 + noise(x / 3, z / 3) * 0.7 || nook(x, z) < 1.7 || Math.hypot(x - 19, z - 58) < 2.8,
    floor: (x, z) => noise(x / 5, z / 5) * 0.35 - 1.3 * smooth(8, 3, cave(x, z)), ceil: (x, z) => 3.9 + noise(x / 6 + 9, z / 6) * 0.4 + 3.6 * smooth(8.5, 3, cave(x, z)) - 0.5 * smooth(3, 1, nook(x, z)),
    lamps: [[0, 2.6, -2, 0x9be8f0, 13, 1.7], [3.6, 0.6, 17, 0x4fe0c0, 8, 0.9], [-3.4, 0.6, 29, 0x7f8cff, 8, 0.9], [-6, 4.6, 42, 0x58e0d8, 13, 1.4], [-9.5, 0.4, 45, 0xffb066, 7, 1.1], [5, 0.7, 57, 0x4fe0c0, 7, 0.9], [19, 1.2, 58, 0xffd27a, 7, 1.4], [8, 0.6, 70, 0x7f8cff, 8, 0.9], [2, 0.6, 83, 0x4fe0c0, 7, 0.8], [0, 2.4, 98, 0x7fd8ff, 14, 1.8]] }), { spots: S } = s, P = { solid: false };
  // glowing coral and weed along the way, so that nobody loses it
  for (const [x, z, c] of [[3.6, 17, 0x4fe0c0], [-3.6, 29, 0x7f8cff], [5, 57, 0x4fe0c0], [9.6, 70, 0x7f8cff], [1.6, 83, 0x4fe0c0], [-12, 38, 0x58e0d8], [-2, 48, 0x58e0d8]]) for (let i = 0; i < 4; i++) { const a = i * 1.7 + x, q = 0.25 + i * 0.12; s.put(x + Math.cos(a) * q, -0.1, z + Math.sin(a) * q, 0.12, 0.5 + (i % 3) * 0.35, 0.12, c, { ...P, shape: 'y', turn: a }); }
  // the cave in the middle: a boat that went down the plug hole, and the collar in its chest
  s.put(-9.4, 0, 44.5, 1.7, 0.7, 4.2, DARKWOOD, { turn: 0.5 }); s.put(-9.4, 0.7, 44.5, 1.3, 0.05, 3.7, 0x2b1d12, { ...P, turn: 0.5 }); s.put(-7.4, -0.1, 40, 0.9, 0.55, 0.6, WOOD, { turn: -0.4 }); s.put(-7.4, 0.45, 40, 0.94, 0.08, 0.64, GOLD, { ...P, turn: -0.4 }); S.collar = [-7.4, s.floor(-7.4, 40) + 0.55, 40];
  // the nook: easy to swim straight past
  s.put(19, -0.1, 57.6, 0.8, 0.7, 0.8, STONE, { rock: true }); S.whistle = [19, s.floor(19, 57.6) + 0.62, 57.6];
  s.sign('TO THE SEA', 5.4, 1.9, 21.6, -Math.PI / 2 - 0.5, 2, 0.5); s.sign('THE PACK\nCAME THIS WAY', -13.4, 2, 42, Math.PI / 2, 2.2, 0.8, 'carved');
  S.lake = { z: -2.5, x: 0, inZ: 3, yaw: Math.PI }; S.sea = { z: 98, x: 0, inZ: 93, yaw: 0 }; return s;
}

// ---- the bunker under the water, on the north island ----
export const GLASS = { x0: -7, x1: 7, y0: 0.7, y1: 2.9, z: -14.2 }; // the long window on to the sea
function makeBunker() {
  const R = [[-1.5, 1.5, -2, 12, 2.8], [-8, 8, -14, -2, 3.7], [-8, -1.5, 2, 8, 2.9], [1.5, 8, 2, 8, 2.9]], find = (x, z) => R.find(r => x >= r[0] && x < r[1] && z >= r[2] && z < r[3]);
  const s = makeSpace({ id: 'bunker', x0: -10, x1: 10, z0: -16, z1: 14, cell: 0.5, rough: false, slopes: false, ambient: 0.22, colour: 'concrete', open: (x, z) => !!find(x, z) && !(Math.abs(Math.abs(x) - 1.75) < 0.25 && z >= 2 && z < 8 && (z < 4 || z > 6)), floor: () => 0, ceil: (x, z) => find(x, z)?.[4] ?? 2.8,
    lamps: [[0, 2.4, 9, 0xffd9a0, 8, 1], [-4.5, 2.4, 5, 0xffd9a0, 8, 1], [4.5, 2.4, 5, 0xffd9a0, 8, 1], [-4, 2.4, -12.5, 0x58c8e8, 11, 1.4], [4, 2.4, -12.5, 0x58c8e8, 11, 1.4], [0, 3.2, -5, 0xffd9a0, 9, 0.9]] }), { spots: S } = s, k = kit(s.put), P = { solid: false };
  for (let i = 0; i < 6; i++) s.put(0, 0, 9.4 + i * 0.44, 2.6, (i + 1) * 0.4, 0.46, 0x8f8c80, i < 1 ? P : {}); S.exit = [0, 1, 8.9]; // the steps up
  k.table(0, -6, 4, 1.6); s.put(0, 0.8, -6, 1.6, 0.03, 1.1, CREAM, P); S.chart = [0, 0.9, -6]; for (const x of [-5.4, 5.4]) { s.put(x, 0, -12.4, 1.6, 0.42, 0.6, 0xb3261e); s.put(x, 0.42, -12.1, 1.6, 0.6, 0.14, 0xb3261e, P); } S.window = [0, 1.6, -13.6];
  k.bunk(-6.8, 3.4); k.bunk(-6.8, 6.4); k.locker(-3, 7.5, Math.PI); k.locker(-3.8, 7.5, Math.PI, OLIVE); S.locker = [-3, 1.1, 7.2]; k.table(5, 7.2, 3, 0.9); k.shelf(5, 2.4, 3); for (let i = 0; i < 4; i++) s.put(4 + i * 0.55, 0.8, 7.2, 0.4, 0.3, 0.4, [0xc2913a, 0xb3261e, OLIVE, STEEL][i], { solid: false, shape: 'y' }); S.tins = [4.8, 1, 7.1]; s.put(-7.4, 0, -6, 0.9, 1.1, 2, DARK); s.put(-7.2, 1.1, -6, 0.5, 0.5, 1.4, STEEL, P); S.radio = [-7, 1.4, -6]; s.put(0, 0, -10, 0.3, 3.6, 0.3, STEEL, { shape: 'y' }); s.put(0, 1.3, -9.8, 0.7, 0.3, 0.3, DARK, P); S.scope = [0, 1.5, -9.7];
  s.sign('UNDERWATER LOUNGE\nNo tapping on the glass', 0, 3.25, -2.12, Math.PI, 3.4, 0.6); s.sign('BUNKER W', 0, 2.35, 7.9, 0, 1.6, 0.4); return s;
}
export const makeRooms = () => ({ mine: makeMine(), sea: makeSeaCave(), below: makeBelow(), tube: makeTube(makeSpace), vault: makeVault(), bunker: makeBunker(), stream: makeStream(), cosmic: makeCosmic(makeSpace, pathDist), ship: makeStarship(makeSpace, ringAt), orbit: makeOrbit(makeSpace), ...makeFar() });
