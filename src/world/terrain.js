// Height of the land at any point, then sampled onto a 4 m grid shared by the picture and the walking.
import T from './trace.json' with { type: 'json' };
import { clamp, smooth, lerp, segDist, pathDist, signed, noise } from './maths.js';
import * as L from './layout.js';

const PADS = [ // flat building sites: x, y, radius, height
  [492, 792, 16, 3.2], [566, 778, 16, 3.2], [690, 760, 62, 3.5], [750, 800, 34, 3.5],
  [660, 645, 26, 3.5], [710, 643, 26, 3.5], [760, 641, 26, 3.5], [800, 640, 22, 3.5], [560, 645, 18, 2.6], [430, 385, 12, 9],
  [620, 1000, 19, 1.7], [646, 995, 16, 1.5], // the beach by the river mouth
  [318, 857, 12.5, 12.51], [366, 842, 12.5, 13.00], [336, 905, 12.5, 12.93], [380, 890, 12.5, 13.00]]; // Outpost buildings
const LESSER_PEAKS = [[453, 205, 72, 46], [318, 222, 60, 44], [345, 262, 58, 40]]; // x, y, height, radius

function mountain(x, y) {
  const dx = x - L.SUMMIT[0], dy = y - L.SUMMIT[1];
  let h = L.PEAK * Math.max(0, 1 - Math.hypot(dx / (dx < 0 ? 125 : 108), dy / (dy < 0 ? 46 : 165)));
  for (const [a, b, p, r] of LESSER_PEAKS) h = Math.max(h, p * Math.max(0, 1 - Math.hypot(x - a, y - b) / r));
  return h;
}
// Crag bands: shelves with steep rock between them, so the trail is the way up.
const BAND = 13;
function crags(h, m) {
  const t = h / BAND, i = Math.floor(t);
  return lerp(h, BAND * (i + smooth(0.5, 0.95, t - i)), 0.9 * smooth(6, 20, m));
}
// Level a strip along a path. Heights are blended between nearby legs, so sharp corners stay walkable.
function carve(h, x, y, path, core, fade) {
  let best = Infinity, sum = 0, total = 0;
  for (let i = 1; i < path.length; i++) {
    const [d, t] = segDist(x, y, path[i - 1], path[i]), weight = Math.exp(-d / 1.5);
    best = Math.min(best, d); sum += weight * lerp(path[i - 1][2], path[i][2], t); total += weight;
  }
  return best >= fade ? h : lerp(sum / total, h, smooth(core, fade, best));
}
// The trail is two pieces with a rock step between them, where the ladder stands.
function carveTrail(h, x, y) {
  return pathDist(x, y, L.TRAIL_LOW) < pathDist(x, y, L.TRAIL_HIGH) ? carve(h, x, y, L.TRAIL_LOW, 8.5, 15) : carve(h, x, y, L.TRAIL_HIGH, 6, 13); // room for the Jeep below the ladder
}
const outpost = y => smooth(775, 812, y) * (1 - smooth(926, 962, y)); // north to south extent of the plateau

function landBase(x, y, d) {
  const plateau = x < 480 ? outpost(y) : 0;
  if (d < 1.5 && x < 300 && plateau > 0) { // deep water below the cliff
    return lerp(d < 0 ? Math.max(d * 0.22, -9) : 1, Math.min(-3, d * 0.22), smooth(0.3, 0.7, plateau));
  }
  let h = d < 0 ? Math.max(d * 0.22, -9) : 3.5 * smooth(0, 32, d) + 0.4 * Math.min(d, 1);
  if (d <= 0) return h;
  h += noise(x / 38, y / 38) * 1.3 * smooth(15, 60, d);
  const m = mountain(x, y);
  if (m > 0) h = crags(h + m * (1 + 0.1 * noise(x / 14, y / 14)) * smooth(0, 14, d), m);
  h += L.HILLTOP * smooth(1.05, 0.2, Math.hypot((x - 407) / 84, (y - 1068) / 60));
  if (plateau > 0) h = lerp(h, L.CLIFF + smooth(290, 345, x), plateau * smooth(1, 4, d) * (1 - smooth(388, 470, x)));
  for (const [px, py, r, ph] of PADS) h = lerp(ph, h, smooth(r * 0.75, r * 1.4, Math.hypot(x - px, y - py)));
  if (y < 490) h = carveTrail(h, x, y);
  if (y > 770 && y < 900 && x > 340) h = carve(h, x, y, L.OUTPOST_ROAD, 4.5, 16);
  if (y > 860) h = carve(h, x, y, L.HILL_ROAD, 4.5, 15);
  return h;
}

// Where the river banks are along an east-west line, from the west.
const crossings = y => {
  const o = [];
  for (let i = 0, j = T.river.length - 1; i < T.river.length; j = i++) {
    const a = T.river[i], b = T.river[j];
    if ((a[1] > y) !== (b[1] > y)) o.push((b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]);
  }
  return o.sort((p, q) => p - q);
};
// Is a place (map units) on the Outpost's side of the river?
export const westOfRiver = (x, y) => { const c = crossings(y); return c.length ? x < c[0] : y > 700; };

// Upstream river: centreline and falling water level, from the pool down to sea level at y = 392.
const RIVER_TOP = 268;
export const STREAM = (() => {
  const out = []; let level = L.POOL.level;
  for (let y = RIVER_TOP; y <= 392; y += 3) {
    const [l, r] = crossings(y), x = (l + r) / 2;
    level = Math.min(level, Math.max(0, landBase(x, y, signed(T.mainland, x, y)) - 3));
    out.push([x, y, level * (1 - smooth(365, 392, y)), (r - l) / 2]);
  }
  return out;
})();
function streamLevel(y) {
  const i = clamp((y - RIVER_TOP) / 3, 0, STREAM.length - 1.001), k = Math.floor(i);
  return lerp(STREAM[k][2], STREAM[k + 1][2], i - k);
}

// Rock face, pool and banks at the waterfall.
function fallsSite(x, y, h) {
  const { FALLS: F, POOL: P } = L, side = Math.abs(x - F.x);
  if (side > 27 || y < 212 || y > 274) return h;
  const near = 1 - smooth(15, 27, side);
  if (y <= 241) return lerp(h, side < 3 ? F.top - 0.8 : F.top + 0.8, smooth(212, 226, y) * near);
  const r = Math.hypot(x - P.x, y - P.y);
  if (y > 262 && x > 334 && x < 357) return y < 269 ? P.level - 0.5 : Math.min(h, P.level - 0.5); // outflow, as wide as the river
  if (r < P.r) return lerp(P.floor, P.level + 0.5, clamp((r - 7) / (P.r - 7), 0, 1));
  const bank = lerp(Math.max(h, P.level + 1), P.level + 0.7, 1 - smooth(P.r, P.r + 9, r));
  return y < 254 ? Math.min(bank, F.ledge - 2) : bank; // keep the land below the ledge
}
// The hollow below the rock gap and the narrow ledge.
function hollow(x, y, h) {
  const { GAP: G, LEDGE: E } = L;
  if (x > E.west && x < 394 && y > 254 && y < 283) return y > 278 ? 62 : Math.max(h, 76); // rock wall above the ledge
  if (x > 395 && x < 405 && y > 274 && y <= 284) return 49;                          // gully under the gap
  if (x > E.west && x < 405 && y >= 283 && y < 306) return Math.min(h, lerp(47, h, smooth(292, 306, y)));
  return h;
}

function mainHeight(x, y) {
  let d = signed(T.mainland, x, y);
  let h = landBase(x, y, d);
  if (d > -12) {
    const r = signed(T.river, x, y);
    if (y >= RIVER_TOP) {
      const upstream = y < 380, level = y < 392 ? streamLevel(y) : 0;
      if (r > 0) h = y < 365 ? level - 0.5 : Math.min(h, level - (upstream ? 0.5 : 0.3 + Math.min(r * 0.3, 2.4)));
      else if (r > -12) {
        h = lerp(level + 0.2, h, smooth(0, 12, -r));
        if (y < 374) h = Math.max(h, lerp(streamLevel(y) + 0.3 + 0.4 * smooth(0, 3, -r), h, smooth(6, 12, -r))); // a bank to hold the water in, even near the coast
      }
    }
    if (y > 930) h = Math.min(h, lerp(-2.4, h, smooth(7, 14, segDist(x, y, [698, 994], [760, 951])[0]))); // river mouth
    if (y > 205 && y < 310 && x > 315 && x < 445) {
      h = fallsSite(x, y, h);
      h = carve(h, x, y, L.SIDE_PATH_WEST, 3.6, 9);
      h = hollow(x, y, h);
      h = x > 405 ? carve(h, x, y, L.SIDE_PATH_EAST, 3.8, 9) : h;
      h = x > 412 ? carveTrail(h, x, y) : h;
    }
  }
  { const C = L.SEA_CAVE, [n] = segDist(x, y, C.inner, C.outer); if (n < C.wide + 1) { h = Math.min(h, -4); d = Math.min(d, -6); } } // the way into the sea cave
  return [h, d];
}
function homeHeight(x, y) {
  const d = signed(T.home, x, y);
  let h = d < 0 ? Math.max(d * 0.22, -9) : 5 * smooth(0, 38, d) + 0.4 * Math.min(d, 1);
  if (d > 0) h += 9 * smooth(1, 0, Math.hypot((x - 795) / 45, (y - 150) / 50)) + noise(x / 20, y / 20) * smooth(5, 25, d);
  return [h, d];
}

export const CELL = 4;
export function makeGrid(fn, x0, y0, nx, ny, ox = 0, oy = 0) {
  const h = new Float32Array((nx + 1) * (ny + 1)), coast = new Float32Array(h.length);
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) {
    const k = j * (nx + 1) + i;
    [h[k], coast[k]] = fn(x0 + i * CELL, y0 + j * CELL);
  }
  const g = { x0: x0 + ox, y0: y0 + oy, nx, ny, h, coast };
  // Value (and slope) at a point, using the same triangles as the picture. Null when off the grid.
  g.at = (x, y, arr = h, slope = null) => {
    const u = (x - g.x0) / CELL, v = (y - g.y0) / CELL;
    if (u < 0 || v < 0 || u >= nx || v >= ny) return null;
    const i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, k = j * (nx + 1) + i;
    const p = arr[k], q = arr[k + 1], r = arr[k + nx + 1], s = arr[k + nx + 2], upper = a + b <= 1;
    if (slope) { slope[0] = (upper ? q - p : s - r) / CELL; slope[1] = (upper ? r - p : s - q) / CELL; }
    return upper ? p + (q - p) * a + (r - p) * b : s + (r - s) * (1 - a) + (q - s) * (1 - b);
  };
  return g;
}
let main, home; // worked out once, and shared: nothing changes them
export const makeMainland = () => main ||= makeGrid(mainHeight, 196, 140, 168, 262);
export const makeHome = () => home ||= makeGrid(homeHeight, 662, 58, 52, 60, ...L.HOME_OFFSET);
export { T as TRACE };
