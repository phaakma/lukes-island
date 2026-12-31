// Spoilers! The cave behind the waterfall, the star ship high above the islands, and the space around it. No three.js.
import { noise, smooth } from './maths.js';

const STEEL = 0x6c7274, STONE = 0x7d6f62, PALE = 0xe9eef2, GREY = 0xb9c4cc, NAVY = 0x2a3446, TEAL = 0x2ec4c6, ORANGE = 0xff8c42, GOLD = 0xd6a02c, LEAF = 0x4f9a4a, PINK = 0xf27ab8, VIOLET = 0x8f6cf0, RED = 0xd4453a, P = { solid: false };
export const SIGNS = ['sun', 'moon', 'comet', 'star'], ORDER = [2, 0, 3, 1]; // the four signs, and the order the cave paintings show them in: comet, sun, star, moon

// ---- behind the waterfall ----
const HALL = [0, -4, 7.6], SIDE = [17.5, -11, 4.2], PASS = [[5, -7], [10, -10.5], [14, -11]];
export const FALL = { z: 12.6, inZ: 10.6 }; // where the water comes down, seen from inside, and where he comes in
export function makeCosmic(makeSpace, pathDist) {
  const hall = (x, z) => Math.hypot(x - HALL[0], z - HALL[1]), side = (x, z) => Math.hypot(x - SIDE[0], z - SIDE[1]);
  const s = makeSpace({ id: 'cosmic', x0: -11, x1: 25, z0: -16, z1: 15, ambient: 0.14, colour: 'rock',
    open: (x, z) => hall(x, z) < HALL[2] + noise(x / 3, z / 3) * 0.5 || (Math.abs(x) < 2 && z > 0 && z < 14) || pathDist(x, z, PASS) < 1.4 || side(x, z) < SIDE[2],
    floor: (x, z) => (z > 5 ? -0.75 * smooth(6, 10, z) : 0), ceil: (x, z) => (z > 3 && Math.abs(x) < 3 ? 3.3 : Math.max(2.7, hall(x, z) < HALL[2] + 1 ? 3 + 4.5 * smooth(HALL[2], 1, hall(x, z)) : 0, side(x, z) < SIDE[2] + 1 ? 2.9 + 2.6 * smooth(SIDE[2], 0.5, side(x, z)) : 0)),
    level: (x, z) => (z > 6.5 ? -0.12 : -99),
    lamps: [[0, 2.2, 12, 0xbdf0ff, 12, 2], [-3.5, 2, -4, 0x7f8cff, 9, 1.1], [3.5, 2.4, -3, 0x4fe0c0, 9, 0.9], [0, 5.5, -5, 0xb98cff, 11, 1.1], [10, 1.6, -10.4, 0xff8fd0, 6, 0.8], [SIDE[0], 3.6, SIDE[1], 0xffd27a, 9, 1.9], [SIDE[0] + 2, 0.6, SIDE[1] + 2, 0x7fd8ff, 6, 0.8]] }), { spots: S } = s;
  const [x, z] = SIDE; s.put(x, 0, z, 1.5, 0.22, 1.5, STONE, { turn: 0.785 }); s.put(x, 0.22, z, 1.05, 0.14, 1.05, 0x8a7a6a); s.put(x, 0.36, z, 0.56, 0.62, 0.56, 0x9a8a78, { shape: 'y' }); s.put(x, 0.98, z, 0.8, 0.1, 0.8, 0xa89a88, { shape: 'y' }); S.bracelet = [x, 1.09, z];
  s.put(x - 1.35, 0, z + 0.5, 0.2, 0.85, 1.7, 0x8a7a6a, { turn: 0.12 }); s.sign('WEAR THE STAR, AND EVERY RING\nOPENS ON THE SKY', x - 1.48, 0.5, z + 0.5, -Math.PI / 2 + 0.12, 1.56, 0.5, 'carved'); S.words = [x - 1.4, 0.7, z + 0.5];
  for (let i = 0; i < 9; i++) { const a = i * 0.7 + 0.5, r = 6.2 + (i % 3) * 0.4, q = [Math.cos(a) * r, HALL[1] + Math.sin(a) * r]; if (Math.abs(q[0]) < 3 && q[1] > 0 || q[0] > 3.5 && q[1] < -5) continue; for (let k = 0; k < 3; k++) s.put(q[0] + Math.cos(k * 2.1) * 0.25, -0.1, q[1] + Math.sin(k * 2.1) * 0.25, 0.16, 0.5 + ((i + k) % 3) * 0.3, 0.16, [0x7f8cff, 0x4fe0c0, 0xb98cff][i % 3], { ...P, shape: 'y', tilt: 0.25 - k * 0.2, turn: i }); }
  // The paintings: which picture, where it is looked at from, which way, how high, and how wide.
  s.paintings = [{ art: 'ship', from: [0, 1.9, -4], yaw: 0, w: 6.4, h: 3.1 }, { art: 'ring', from: [0, 1.7, -4], yaw: 1.25, w: 5.2, h: 2.6 }, { art: 'signs', from: [0, 1.8, -4], yaw: 2.35, w: 4.8, h: 1.9 }, { art: 'sky', from: [0, 1.8, -4], yaw: -2.35, w: 4.6, h: 2.6 }, { art: 'star', from: [x, 1.8, z], yaw: -Math.PI / 2, w: 3.6, h: 2 }];
  S.paintings = s.paintings.slice(0, 4).map(({ from: [a, b, c], yaw }) => [a - Math.sin(yaw) * 6.9, b, c - Math.cos(yaw) * 6.9]); S.exit = FALL.z; return s;
}

// ---- the ship: three decks, one beside the other in the plan, joined by stairs in the hall ----
const step = z => (Math.floor((z - 17) / 0.5 + 0.001) + 1) * 0.2, R = [ // west, east, north, south, floor, ceiling
  ['corridor', -1.5, 1.5, 6, 16, 0, 2.9], ['labdoor', -2.5, -1.5, 10, 12, 0, 2.5], ['lab', -15, -2.5, 7.5, 15, 0, 3.8], ['galleyway', -18, -15, 10, 12, 0, 2.5], ['galley', -27, -18, 7, 15, 0, 3.2],
  ['gardendoor', 1.5, 2.5, 10, 12, 0, 2.5], ['garden', 2.5, 15, 7.5, 15, 0, 5], ['gymway', 15, 18, 10, 12, 0, 2.5], ['gym', 18, 30, 3, 19, 0, 17],
  ['up', 6.5, 9, 17, 27, step, 9], ['down', -9, -6.5, 17, 27, z => -step(z), 9], ['terrace', -3, 9, 27, 30, 4, 9], ['landing', -9, -4, 27, 30, -4, 9], ['hall', -9, 9, 16, 27, 0, 9],
  ['upway', -1.5, 1.5, 30, 36, 4, 6.8], ['cabindoor', 1.5, 2.5, 32, 34, 4, 6.4], ['cabin', 2.5, 10, 31, 35, 4, 7], ['poddoor', -2.5, -1.5, 32, 34, 4, 6.4], ['pods', -9, -2.5, 31, 35, 4, 7], ['bridge', -7, 7, 36, 46, 4, 8], ['tunnel', -1.5, 1.5, 46, 51, 4, 6.8],
  ['lowway', -21, -9, 27, 30, -4, -1.2], ['lockdoor', -22, -21, 27.5, 29.5, -4, -1.5], ['airlock', -30, -22, 24, 32, -4, -0.4], ['engineway', -16, -14, 30, 35, -4, -1.4], ['engine', -26, -10, 35, 46, -4, 4]];
export const BUBBLE = [0, 57, 7.3], GYM_PULL = 0.2;
export const regionAt = (x, z) => R.find(r => x >= r[1] && x < r[2] && z >= r[3] && z < r[4])?.[0] || (Math.hypot(x, z) < 6.5 ? 'portal' : Math.hypot(x - BUBBLE[0], z - BUBBLE[1]) < BUBBLE[2] ? 'bubble' : null);
const FLOOR = { portal: 0, bubble: 4 }, CEIL = { portal: 5, bubble: 11 };
export function makeStarship(makeSpace, ringAt) {
  const find = new Map(R.map(r => [r[0], r])), of = (k, x, z) => { const n = regionAt(x, z), r = find.get(n); if (!r) return n ? (k === 5 ? FLOOR : CEIL)[n] : k === 5 ? 0 : 3; return typeof r[k] === 'function' ? r[k](z) : r[k]; };
  const s = makeSpace({ id: 'ship', x0: -33, x1: 33, z0: -9, z1: 67, cell: 0.5, rough: false, slopes: false, ambient: 0.3, colour: 'ship', open: (x, z) => !!regionAt(x, z), floor: (x, z) => of(5, x, z), ceil: (x, z) => of(6, x, z),
    lamps: [[0, 2.4, -1.5, 0x7fd8ff, 10, 1.4], [0, 4.4, 3, 0xe8f4ff, 10, 1.1], [0, 2.7, 9, 0xe8f4ff, 7, 0.9], [0, 2.7, 14, 0xe8f4ff, 7, 0.9], [-5.5, 3.5, 11, 0xd9ccff, 9, 1], [-12, 3.5, 11, 0xd9ccff, 9, 1], [-22.5, 3, 11, 0xffe2b8, 10, 1.3], [5.5, 4.4, 11, 0xf2ffd8, 10, 1.2], [12, 4.4, 11, 0xf2ffd8, 10, 1.2],
      [24, 4, 11, 0x9fd0ff, 15, 1.3], [24, 13, 11, 0xffc8f0, 16, 1.5], [-3, 7.5, 21, 0xe8f4ff, 14, 1.5], [4, 7.5, 24, 0xe8f4ff, 14, 1.5], [-7.5, -1.2, 26, 0xffa85a, 9, 1.1], [0, 6.5, 33, 0xe8f4ff, 7, 0.9], [6, 6.6, 33, 0xffd9a0, 8, 1.3], [-6, 6.6, 33, 0x9fb8ff, 8, 1.1], [-4, 7.4, 40, 0xa8e0ff, 10, 1.1], [4, 7.4, 40, 0xa8e0ff, 10, 1.1], [0, 6.4, 48.5, 0x7fd8ff, 6, 0.8], [0, 9, 57, 0xcfe6ff, 12, 0.7],
      [-12, -1.6, 28.5, 0xffa85a, 8, 0.9], [-18, -1.6, 28.5, 0xffa85a, 8, 0.9], [-26, -0.9, 28, 0xffe0d0, 10, 1.3], [-15, -1.8, 33, 0xffa85a, 6, 0.8], [-18, 1, 38, 0x6fd8ff, 13, 1.2], [-23, 0, 43, 0xffa85a, 10, 0.9], [-13, 0, 43, 0xffa85a, 10, 0.9]] }), { spots: S, put } = s;
  s.pull = (x, z) => (x > 18 ? GYM_PULL : 1); // hardly any gravity in the bouncing room
  s.regions = R; s.windows = [['w', -27, 8.5, 13.5, 1, 2.4], ['e', 30, 6, 16, 2, 6], ['e', 30, 6, 16, 9, 14], ['w', -30, 25, 26.5, -2.8, -1.5], ['w', -30, 29.5, 31, -2.8, -1.5], ['s', 46, -6.5, -2, 4.9, 7.2], ['s', 46, 2, 6.5, 4.9, 7.2]]; // side, where, from, to, bottom, top
  s.doors = [[-2, 11, 1, 0], [2, 11, 1, 0], [-15.5, 11, 1, 0], [15.5, 11, 1, 0], [0, 15.5, 0, 0], [0, 30.5, 0, 4], [-2, 33, 1, 4], [0, 46.5, 0, 4], [-21.5, 28.5, 1, -4], [-15, 34.5, 0, -4]].map(([x, z, side, floor]) => ({ x, z, side, floor })); // they slide open by themselves
  // arrivals
  ringAt(s, 0, 0, -3, 0, false); put(0, 0, -3, 5.4, 0.04, 2.4, NAVY, P); for (const e of [-1, 1]) { put(e * 4.9, 0, 0, 0.9, 0.45, 2.6, GREY); put(e * 4.9, 0.45, 0, 0.8, 0.1, 2.5, TEAL, P); } s.sign('WELCOME ABOARD\nPlease wipe your boots', 5.6, 2.2, -2.6, -Math.PI / 2 + 0.45, 2.4, 0.7, 'neon');
  s.sign('MUSIC ROOM', -1.48, 2.05, 8.9, Math.PI / 2, 1.5, 0.32, 'neon'); s.sign('GARDEN', 1.48, 2.05, 8.9, -Math.PI / 2, 1.2, 0.32, 'neon'); S.beam = [[3, 0, 20.5, 'the main hall', 0], [-4.6, 4, 38, 'the bridge', Math.PI], [-12.5, -4, 37.5, 'the engine room', Math.PI / 2]]; for (const [x, , z] of S.beam) { put(x, 0, z, 1.7, 0.08, 1.7, NAVY, { ...P, shape: 'y' }); put(x, 0.08, z, 1.35, 0.03, 1.35, TEAL, { ...P, shape: 'y' }); }
  // music room: four lights that sing
  S.pads = [[-13, 9.2], [-13, 13.2], [-9.4, 13.8], [-9.4, 8.6]].map(([x, z]) => [x, 1.15, z]); for (const [x, , z] of S.pads) { put(x, 0, z, 0.7, 0.9, 0.7, GREY, { shape: 'y' }); put(x, 0.9, z, 0.82, 0.08, 0.82, NAVY, { shape: 'y' }); } S.song = [-11, 1.1, 11.2]; put(-11, 0, 11.2, 0.9, 1, 0.6, NAVY, { turn: Math.PI / 2 }); put(-11, 1, 11.2, 0.7, 0.06, 0.45, TEAL, { ...P, turn: Math.PI / 2 }); S.cell2 = [-14.2, 1.02, 14.2]; put(-14.2, 0, 14.2, 0.8, 1, 0.8, PALE, { shape: 'y' });
  put(-5, 0, 14.4, 3, 0.9, 0.7, GREY); for (let i = 0; i < 5; i++) put(-6.2 + i * 0.6, 0.9, 14.4, 0.16, 0.35 + i % 3 * 0.12, 0.16, [PINK, TEAL, ORANGE, VIOLET, LEAF][i], { ...P, shape: 'y' }); S.jars = [-5, 1.1, 14.2]; s.sign('SING IT BACK TO ME', -14.97, 2.7, 11.2, Math.PI / 2, 2.6, 0.45, 'neon');
  // galley
  put(-22.5, 0, 14.5, 7, 0.95, 0.8, PALE); put(-22.5, 0.95, 14.5, 7, 0.06, 0.86, NAVY, P); put(-20, 0, 7.5, 1.4, 2.2, 0.9, NAVY); put(-20, 1.05, 7.98, 0.9, 0.6, 0.04, ORANGE, P); S.food = [-20, 1.3, 8]; for (const [x, z] of [[-24.6, 9.6], [-24.6, 12.2]]) { put(x, 0, z, 0.2, 0.75, 0.2, STEEL, { shape: 'y' }); put(x, 0.75, z, 1.5, 0.07, 1.5, PALE, { shape: 'y' }); for (const e of [-1.15, 1.15]) put(x, 0, z + e, 0.5, 0.45, 0.5, ORANGE, { shape: 'y' }); }
  put(-24.6, 0.82, 9.6, 0.3, 0.14, 0.3, 0xc98a4a, { ...P, shape: 'y' }); S.loo = [-18.7, 0.6, 13]; put(-18.7, 0, 13, 0.6, 0.5, 0.6, PALE, { shape: 'y' }); put(-18.45, 0.5, 13, 0.2, 0.7, 0.6, PALE); s.sign('GALLEY\nToday: everything', -18.02, 2.2, 9, -Math.PI / 2, 1.9, 0.6, 'neon');
  // garden
  for (const [x, z, w, d] of [[5, 8.6, 3.4, 1.4], [5, 13.8, 3.4, 1.6], [11, 8.6, 5, 1.4], [11, 13.8, 5, 1.6]]) { put(x, 0, z, w, 0.5, d, PALE); put(x, 0.5, z, w - 0.2, 0.05, d - 0.2, 0x4a3626, P); for (let i = 0; i < w * 3; i++) { const a = x - w / 2 + 0.3 + i / 3, b = z + Math.sin(i * 2.4 + x) * d * 0.32, h = 0.4 + Math.abs(Math.sin(i * 1.7 + z)) * 1.1; put(a, 0.5, b, 0.07, h, 0.07, LEAF, { ...P, shape: 'y' }); put(a, 0.5 + h, b, 0.34, 0.2, 0.34, [PINK, VIOLET, ORANGE, 0x7ff0d0, 0xffe066][(i + (x | 0)) % 5], { ...P, shape: 'y' }); } } S.blorp = [13.6, 0.5, 11]; S.gnome = [3.3, 0.5, 13.7]; s.sign('GARDEN\nDo not feed the plants. They feed you', 2.52, 3.5, 11, Math.PI / 2, 3.6, 0.7, 'neon');
  // the bouncing room
  s.sign('NO GRAVITY PAST THIS DOOR\nMind the ceiling', 16.5, 2.1, 10.02, 0, 2.6, 0.4, 'neon'); s.pads = [[21, 6.5, 2.8, TEAL], [27, 9, 5.6, PINK], [21.5, 14.5, 8.4, ORANGE], [27, 15.5, 11.2, VIOLET]]; for (const [x, z, top, c] of s.pads) { s.box(x, top - 0.12, z, 3, 0.24, 3, 0, c, P); s.box(x, top - 0.34, z, 2, 0.2, 2, 0, NAVY, P); s.decks.push({ cx: x, cz: z, w: 3, d: 3, rot: 0, top, bit: null }); } S.cell1 = [27, 11.22, 15.5];
  // hall
  put(-1, 0, 22.5, 3.2, 0.7, 3.2, NAVY, { shape: 'y' }); put(-1, 0.7, 22.5, 3.4, 0.08, 3.4, TEAL, { ...P, shape: 'y' }); S.holo = [-1, 1.2, 22.5]; S.robot = [-4.2, 0.9, 18.6]; s.solids.push({ cx: -4.2, cy: 0.9, cz: 18.6, w: 0.7, h: 1.8, d: 0.7, rot: 0 });
  const rail = (x, z, w, d, y) => { s.box(x, y + 1, z, Math.max(w, 0.08), 0.08, Math.max(d, 0.08), 0, TEAL, P); s.box(x, y + 0.5, z, Math.max(w, 0.05), 0.05, Math.max(d, 0.05), 0, GREY, P); const n = Math.round(Math.max(w, d) / 1.6); for (let i = 0; i <= n; i++) s.box(x + w * (i / n - 0.5), y + 0.5, z + d * (i / n - 0.5), 0.07, 1, 0.07, 0, GREY, P); s.box(x, y + 1.2, z, Math.max(w, 0.12), 2.4, Math.max(d, 0.12), 0, 0, { hidden: true }); };
  rail(-6.4, 22.75, 0, 8.5, 0); rail(-4.7, 26.9, 3.4, 0, 0); rail(1.75, 27.1, 9.5, 0, 4); s.sign('UP: BRIDGE, BEDS, BIG VIEW', 7.75, 3, 16.02, 0, 2.3, 0.4, 'neon'); s.sign('DOWN: ENGINE, AIRLOCK', -7.75, 2.2, 16.02, 0, 2.3, 0.4, 'neon'); s.sign('STAR SHIP TUATARA', 3, 7.7, 29.97, Math.PI, 5.4, 0.9, 'neon');
  // upper deck
  S.lock = [1.4, 5.3, 31.2]; put(1.46, 0.85, 31.2, 0.08, 1.15, 0.5, NAVY, P); s.cabin = s.box(2, 5.5, 33, 0.5, 5, 2.2, 0, 0, { hidden: true }); s.sign('CAPTAIN ONLY\nThe old signs, in the old order', 1.48, 6.45, 31.2, -Math.PI / 2, 1.5, 0.36, 'neon'); s.sign('BEDS', -1.48, 6.3, 31.2, Math.PI / 2, 0.8, 0.28, 'neon');
  put(8.9, 0, 32, 1.8, 0.5, 1.6, NAVY); put(8.9, 0.5, 32, 1.7, 0.14, 1.5, RED, P); put(5.5, 0, 31.5, 2, 0.8, 0.8, 0x8a5a34); put(5.5, 0.8, 31.5, 0.5, 0.04, 0.36, 0xf0e6cc, P); S.caplog = [5.5, 5, 31.6]; put(9.4, 0, 34.4, 0.9, 0.5, 0.7, 0x8a5a34); put(9.4, 0.5, 34.4, 0.94, 0.06, 0.74, GOLD, P); S.boots = [9.4, 4.58, 34.4]; S.teddy = [8.3, 4.8, 32]; put(8.2, 0.64, 32.3, 0.26, 0.3, 0.22, 0xb07a44, { ...P, shape: 'y' }); put(8.2, 0.92, 32.3, 0.22, 0.2, 0.2, 0xb07a44, P); for (const e of [-0.09, 0.09]) { put(8.2, 1.09, 32.3 + e, 0.06, 0.08, 0.08, 0xb07a44, P); put(8.08, 0.66, 32.3 + e, 0.22, 0.1, 0.09, 0x9a683a, P); }
  for (const x of [-8.2, -6.2, -4.2]) { put(x, 0, 34.1, 1.2, 0.6, 1.7, PALE); put(x, 0.6, 34.1, 1.05, 0.12, 1.55, VIOLET, P); put(x, 0.72, 34.7, 0.7, 0.12, 0.35, PALE, P); } S.pod = [-6.2, 4.9, 33.9];
  for (const e of [-1, 1]) { put(e * 6.3, 0, 41.5, 1.1, 0.9, 6, NAVY); put(e * 6.05, 0.9, 41.5, 0.7, 0.08, 5.8, TEAL, P); for (let i = 0; i < 9; i++) put(e * 6.05, 0.98, 39 + i * 0.6, 0.12, 0.05, 0.12, [RED, GOLD, LEAF, PINK][i % 4], P); put(e * 3.6, 0, 44.2, 2.4, 0.8, 0.8, NAVY); put(e * 3.6, 0.8, 44.1, 2.2, 0.07, 0.6, ORANGE, P); } put(0, 0, 40.5, 1.5, 0.15, 1.5, NAVY, { ...P, shape: 'y' }); put(0, 0.15, 40.5, 0.9, 0.35, 0.8, RED); put(0, 0.5, 40.15, 0.9, 1.1, 0.16, RED); for (const e of [-0.5, 0.5]) put(e, 0.5, 40.55, 0.14, 0.26, 0.7, GREY, P); S.chair = [0, 4.9, 40.6]; S.radio = [6, 5, 39.5]; S.redknob = [-6, 5, 43]; s.sign('THE BRIDGE\nPlease do not press everything', 0, 7.45, 36.02, 0, 3.4, 0.6, 'neon'); s.sign('BIG VIEW', 0, 7.4, 45.98, Math.PI, 1.8, 0.4, 'neon');
  // the glass bubble
  { const [x, z] = BUBBLE; put(x + 4.6, 0, z + 2.6, 0.5, 1.1, 0.5, NAVY, { shape: 'y' }); s.box(x + 4.6, 5.45, z + 2.7, 0.24, 1.1, 0.24, 0.9, GOLD, { ...P, shape: 'z' }); S.telescope = [x + 4.6, 5.3, z + 2.6]; put(x - 4.4, 0, z + 3, 1.8, 0.42, 0.7, RED, { turn: 0.9 }); S.bench = [x - 4.4, 4.7, z + 3]; }
  // lower deck
  s.sign('AIRLOCK: STRAIGHT ON\nENGINE: FIRST LEFT', -12, -2, 27.02, 0, 2.4, 0.5, 'neon'); s.sign('NO SUIT, NO SPACEWALK', -26, -1.1, 24.02, 0, 3, 0.4, 'danger'); S.suit = [-24, -3, 24.7]; put(-24, 0, 24.3, 1.4, 2.3, 0.4, NAVY); S.hatch = [-29.6, -2.8, 28]; put(-29.85, 0, 28, 0.3, 2.9, 2.5, GREY, P); put(-29.68, 0.15, 28, 0.1, 2.6, 2.1, ORANGE, P); put(-29.6, 1.5, 28, 0.1, 0.6, 0.6, NAVY, { ...P, shape: 'x' }); put(-23, 0, 31.4, 1.4, 0.45, 0.8, GREY); S.lock0 = [-26.5, 28]; put(-28, 0, 24.4, 0.6, 1.4, 0.6, RED, { shape: 'y' });
  s.solids.push({ cx: -18, cz: 41, cy: 0, w: 4, h: 300, d: 4, rot: 0 }, { cx: -18, cz: 41, cy: 0, w: 4, h: 300, d: 4, rot: Math.PI / 4 }); S.core = [-18, 0, 41]; put(-18, 0, 41, 5, 0.5, 5, NAVY, { ...P, shape: 'y' }); put(-18, 7.4, 41, 5, 0.6, 5, NAVY, { ...P, shape: 'y' }); S.sockets = [-20, -18, -16].map(x => [x, -2.95, 37.2]); for (const [x, , z] of S.sockets) { put(x, 0, z, 0.6, 0.95, 0.6, GREY); put(x, 0.95, z, 0.72, 0.08, 0.72, NAVY); }
  for (const [x, z] of [[-25, 37.5], [-25, 44.5], [-11, 44.5]]) { put(x, 0, z, 1.4, 3, 1.4, GREY, { shape: 'y' }); put(x, 3, z, 1, 0.4, 1, ORANGE, { ...P, shape: 'y' }); } for (const x of [-25, -11]) s.box(x, 1.5, 41, 0.3, 0.3, 10, 0, ORANGE, { ...P, shape: 'z' }); s.sign('STAR ENGINE\nNeeds 3 crystals. Not included', -18, 1.4, 45.97, Math.PI, 4, 0.9, 'neon');
  return s;
}

// ---- outside ----
// The hull as a few round shapes, for drawing and for bumping into: middle, half sizes. Balls that are long are engines. Up is y, the bow is south.
export const HULL = [{ at: [0, 0, 0], r: [13, 5, 30] }, { at: [0, 3.4, -4], r: [7, 4, 14] }, { at: [0, 0.4, 33], r: [6.6, 6.6, 6.6], glass: true }, { at: [18, -1, -14], r: [3.4, 3.4, 18], engine: true }, { at: [-18, -1, -14], r: [3.4, 3.4, 18], engine: true }, { at: [-13, 0, 14], r: [2.4, 2.2, 2.2], lock: true }, { at: [-40, -13, -18], r: [2.2, 2.2, 2.2], junk: true }];
export const DOCK = { x: -17, y: -1, z: 14, yaw: Math.PI / 2 }, TETHER = 62, DISH = [0, 10.2, -8];
export const BITS = [[-24, 6, 26], [-14, 13, 2], [6, 15, 14], [20, 6, 24], [30, 3, -4], [10, -12, 8], [-14, -15, 24], [-30, -4, -6]];
export function outside(x, y, z, r = 0.8) { // push a point out of the hull
  for (const h of HULL) { const a = h.r.map(v => v + r), q = [(x - h.at[0]) / a[0], (y - h.at[1]) / a[1], (z - h.at[2]) / a[2]], n = Math.hypot(...q); if (n >= 1) continue;
    if (n < 0.01) { y = h.at[1] + a[1]; continue; } let g = q.map((v, i) => v / a[i]); const m = Math.hypot(...g), d = (1 - n) / m; x += g[0] / m * d; y += g[1] / m * d; z += g[2] / m * d; }
  return [x, y, z];
}
export function makeOrbit(makeSpace) {
  const s = makeSpace({ id: 'orbit', x0: -100, x1: 100, z0: -100, z1: 100, cell: 10, rough: false, slopes: false, ambient: 1, open: () => true, floor: () => -300, ceil: () => 300, level: () => -999, lamps: [] }), S = s.spots; s.solids.length = 0;
  S.cell3 = [-36.4, -12.5, -16.5]; S.dish = DISH; S.duck = [9, 13, 26]; S.bubble = [0, 0.8, 40.4]; S.dock = [-15.6, 0, 14]; return s;
}
