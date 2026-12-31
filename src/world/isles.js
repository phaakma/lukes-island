// Spoilers! The two far islands as places to walk about in. They answer the same questions as the main island in world.js, so everything that moves there works here too. No three.js.
import { FAR, NORTH, WEST } from './far.js';
import { clamp, lerp, noise, pathDist, rng, segDist, signed, smooth } from './maths.js';
import { kit } from './dressing.js';
import { CELL, makeGrid } from './terrain.js';
import { makeTools, U, V, X, Z } from './tools.js';

const ROCK = 0x7d6f62, STONE = 0x9a958b, DARKSTONE = 0x7f7a72, BRICK = 0xa0573f, WOOD = 0x9c7b52, DARKWOOD = 0x6e5138, POST = 0x7a6040, STEEL = 0x6c7274, DARK = 0x35383a, RED = 0xb3261e, CREAM = 0xf0e6cc, RUST = 0x8d4a32, GOLD = 0xd6a02c, PLAIN = { solid: false };
export const LAVA = { r: 10, deep: 9 }, EDGE = 260; // EDGE: how far out to sea the Life Raft may go
const away = (x, y, [a, b]) => Math.hypot(x - a, y - b);

// ---- the shape of the land ----
const beach = d => (d <= 0 ? Math.max(d * 0.26, -9) : 3.5 * smooth(0, 32, d) + 0.4 * Math.min(d, 1));
// Level a place out: [x, y, radius, height], or two points for a strip.
const level = (h, d, dist, r, to) => lerp(to, h, smooth(r, r * 1.7 + 4, dist));
const cone = (x, y, [a, b, r, high]) => high * clamp((r - away(x, y, [a, b])) / r, 0, 1);
function westHeight(x, y) {
  let d = -1e9; for (const p of WEST.land) d = Math.max(d, signed(p, x, y)); let h = beach(d); if (d < -30) return [h, d];
  const v = away(x, y, WEST.volcano), W = WEST;
  h += (noise(x / 34, y / 34) * 1.6 + noise(x / 11, y / 11) * 0.3) * smooth(8, 50, d) + 9 * smooth(95, 10, away(x, y, [335, 160])) * smooth(0, 30, d);
  { const m = W.mountain.map(q => cone(x, y, q)), k = Math.max(...m); h += (k + noise(x / 9, y / 9) * 1.4 * smooth(4, 22, k)) * smooth(0, 26, d); }
  h += 33 * clamp((56 - v) / 45, 0, 1) * smooth(0, 14, d); if (v < LAVA.r + 1) h = Math.min(h, 37) - LAVA.deep * smooth(LAVA.r + 1, 3, v);
  for (const p of W.pits) { const e = Math.hypot((x - p[0]) / 1.35, y - p[1]); h = level(h, d, e, 13, 6.5) - 1.9 * smooth(8.5, 4.5, e); }
  for (const [p, r, to] of [[W.dragon, 17, 9], [W.camp, 13, 4.6], [W.castle, 26, 6], [W.fort, 17, 4.6], [W.cave, 13, 6.4], [W.gnomes, 17, 6], [W.hut, 7, 4]]) h = level(h, d, away(x, y, p), r, to);
  if (d > -14) for (const p of W.bridge) h = level(h, d, away(x, y, p), 3.2, 3.05);
  { const s = segDist(x, y, ...W.runway)[0]; h = level(h, d, s, 11, 4.4); } { const s = away(x, y, W.jetty[0]); if (s < 9 && d > 0) h = level(h, d, s, 2, 1.25); }
  return [h, d];
}
export const LAKE = 4.2;
function northHeight(x, y) {
  const N = NORTH; let d = -1e9; for (const p of N.land) d = Math.max(d, signed(p, x, y)); let h = beach(d); if (d < 0) h = Math.max(d * 0.34, -9); if (d < -30) return [h, d];
  h += (noise(x / 40, y / 40) * 1.5 + noise(x / 12, y / 12) * 0.25) * smooth(8, 45, d) + 13 * smooth(70, 6, away(x, y, [640, 150])) * smooth(0, 40, d) + 11 * smooth(90, 8, away(x, y, [375, 640])) * smooth(0, 45, d) + 7 * smooth(80, 10, away(x, y, [400, 330])) * smooth(0, 40, d);
  const [lx, ly, a, b] = N.lake, e = Math.hypot((x - lx) / a, (y - ly) / b), [rx, ry] = N.rocks; h = level(h, d, away(x, y, [lx, ly]), 34, 5) - 3.6 * smooth(1.02, 0.5, e);
  h -= 3.6 * smooth(1, 0.45, Math.hypot(x - rx - 5, y - ry - 27) / 15) * smooth(0.5, 1.02, e); // the lake reaches right in under the waterfall
  for (const m of N.mouths) h -= Math.max(0, h - m.bed) * smooth(8.5, 4.5, away(x, y, m.front)); // room to swim at each end of the underground stream
  { const q = Math.hypot((x - rx) / 1.25, y - ry); if (y < ry + 19) h += 17 * smooth(27, 11, q) * smooth(ry + 17, ry + 11, y) * smooth(0, 9, d); } // the rocks: a slope on the north side and a cliff over the lake
  for (const [p, r, to] of [[N.sheds[0], 9, 5], [N.sheds[1], 8, 4.6], [N.well, 5, 4.6], [N.shipside, 6, 3.6], [N.steps, 9, 4.4], [N.wood, 4, 5]]) h = level(h, d, away(x, y, p), r, to);
  if (away(x, y, N.fishing[0]) < 6 && d > 0) h = level(h, d, away(x, y, N.fishing[0]), 1.6, 1.2);
  return [h, d];
}
const grids = {}, gridOf = id => (grids[id] ||= makeGrid(id === 'west' ? westHeight : northHeight, ...FAR[id].box));

// ---- a place to walk about in ----
function makeIsle(L) {
  const main = gridOf(L.id), boxes = [], solids = [], decks = [], waters = [], sites = {}, roofs = [], signs = [], spots = {}, folk = [];
  function sample(wx, wz, slope = null) {
    const x = U(wx), y = V(wz), h = main.at(x, y, main.h, slope); if (h !== null) return { h, coast: main.at(x, y, main.coast), home: false };
    if (slope) slope[0] = slope[1] = 0; const a = clamp(x, main.x0, main.x0 + main.nx * CELL - 0.01), b = clamp(y, main.y0, main.y0 + main.ny * CELL - 0.01); return { h: -9, coast: main.at(a, b, main.coast) - Math.hypot(x - a, y - b), home: false };
  }
  const ground = (x, z) => sample(x, z).h, slope = [0, 0], surf = { h: 0, deck: null, sx: 0, sz: 0, steep: 0 };
  function surface(wx, wz, reach) {
    surf.h = sample(wx, wz, slope).h; surf.deck = null; [surf.sx, surf.sz] = slope;
    for (const k of decks) { if (k.off) continue; const dx = wx - k.cx, dz = wz - k.cz, c = Math.cos(k.rot), n = Math.sin(k.rot); if (Math.abs(dx * c - dz * n) <= k.w / 2 && Math.abs(dx * n + dz * c) <= k.d / 2 && k.top <= reach && k.top > surf.h) { surf.h = k.top; surf.deck = k; surf.sx = surf.sz = 0; } }
    surf.steep = Math.hypot(surf.sx, surf.sz); return surf;
  }
  const waterLevel = (x, z) => { for (const p of waters) if (Math.hypot(x - p.x, z - p.z) < p.r) return p.level; return 0; };
  const safeGround = (x, z, y) => y < 22 && !(L.volcano && away(U(x), V(z), L.volcano) < 14);
  const T = makeTools({ ground, boxes, solids, decks, roofs, sites }), at = (p, up = 0) => { const x = X(p[0]), z = Z(p[1]); return [x, ground(x, z) + up, z]; };
  // A thing drawn by a model of its own (render/beasts.js): what it is, where, which way it faces, how large.
  const add = (kind, p, yaw = 0, size = 1, more = {}) => { const [x, y, z] = at(p, more.up || 0), f = { kind, x, y, z, yaw, size, ...more }; folk.push(f); return f; };
  const wall = (x, z, r, high, up = 0) => solids.push({ cx: x, cy: ground(x, z) + up + high / 2, cz: z, w: r * 2, h: high, d: r * 2, rot: 0 });
  const sign = (text, x, y, z, yaw, w, h, style = 'stencil') => signs.push({ text, x, y, z, yaw, w, h, style });
  // A board on a post, to be read from the side it faces.
  const post = (text, p, yaw, w = 1.9, h = 0.7, style = 'stencil') => { const [x, y, z] = at(p); T.box(x, y + 0.9, z, 0.14, 1.9, 0.14, yaw, POST); T.box(x, y + 1.55, z, w + 0.1, h + 0.1, 0.08, yaw, DARKWOOD, PLAIN); sign(text, x + Math.sin(yaw) * 0.16, y + 1.55, z + Math.cos(yaw) * 0.16, yaw, w, h, style); };
  // Things put down inside a building, measured from its middle.
  const inSite = s => (dx, up, dz, w, h, d, col, { turn = 0, ...o } = {}) => { const [a, b] = s.at(dx, dz); return T.box(a, s.floor + up + h / 2, b, w, h, d, s.rot + turn, col, o); };
  // The way home: a ring to walk through, and the board of buttons beside it. It faces (sin yaw, cos yaw).
  const portal = (x, y, z, yaw) => { const c = Math.cos(yaw), n = Math.sin(yaw), side = 2.75, fwd = 0.7; spots.portal = { x, y, z, yaw, panel: [x + c * side + n * fwd, y, z - n * side + c * fwd] }; for (const e of [-1.95, 1.95]) solids.push({ cx: x + c * e, cy: y + 1.8, cz: z - n * e, w: 0.7, h: 3.6, d: 0.6, rot: yaw }); solids.push({ cx: spots.portal.panel[0], cy: y + 0.8, cz: spots.portal.panel[2], w: 0.7, h: 1.6, d: 0.3, rot: yaw }); };
  const w = { id: L.id, isle: L, outdoor: true, main, home: null, sample, ground, surface, safeGround, waterLevel, boxes, solids, decks, waters, plane: null, ladder: null, ladders: [], bits: {}, wrecks: [], sites, roofs, signs, posters: [], bushes: [], bridge: null, spots, folk, tracks: L.tracks, runway: L.runway || null, stream: [], offshore: (x, z) => -sample(x, z).coast };
  // Trees stand thick in the forests and thin elsewhere, and keep off tracks and clearings.
  const keep = []; w.clear = (p, r) => keep.push([p, r]);
  const scatter = (count, seed, tree) => {
    const R = rng(seed), out = [], sl = [0, 0];
    for (let guard = 0; out.length < count && guard < count * 60; guard++) {
      const x = main.x0 + R() * main.nx * CELL * 0.999, y = main.y0 + R() * main.ny * CELL * 0.999, size = 0.75 + R() * 0.7, turn = R() * 6.28, luck = R(), coast = main.at(x, y, main.coast); if (coast < (tree ? 9 : 3)) continue; const h = main.at(x, y, main.h, sl); if (h < 0.8 || Math.hypot(...sl) > 0.8) continue;
      const wood = L.forests.some(f => signed(f, x, y) > noise(x / 14, y / 14) * 9); if (tree ? luck > (wood ? 1 : 0.09) : luck > (wood ? 0.5 : 0.8)) continue; if (keep.some(([p, r]) => away(x, y, p) < r) || L.tracks.some(t => pathDist(x, y, t) < 3.6) || (L.runway && segDist(x, y, ...L.runway)[0] < 15) || (w.shun && w.shun(x, y, tree))) continue;
      out.push([X(x), h, Z(y), tree ? size : size < 1.17 ? 0.4 + (size - 0.75) * 0.85 : 1.5 + (size - 1.17) * 2.5, turn]);
    }
    return out;
  };
  w.plant = (count = 1700) => scatter(count, L.id === 'west' ? 21 : 33, true); w.strew = (count = 480) => scatter(count, L.id === 'west' ? 5 : 8, false);
  return { w, T, at, add, wall, sign, post, inSite, portal };
}

// ---- west: the dragon, the castle and the volcano ----
function makeWest() {
  const L = WEST, { w, T, at, add, wall, sign, post, inSite, portal } = makeIsle(L), { spots: S, solids } = w, { box, block, building, deck, piles, turned } = T, ground = (x, y) => w.ground(X(x), Z(y));
  for (const [p, r] of [[L.dragon, 24], ...L.pits.map(p => [p, 19]), ...L.babies.map(p => [p, 6]), [L.camp, 13], [L.castle, 30], [L.fort, 21], [L.cave, 17], [L.gnomes, 20], [L.hut, 9], [L.volcano, 58], ...L.bridge.map(p => [p, 9]), [L.jetty[0], 9]]) w.clear(p, r); w.shun = (x, y, tree) => tree && ground(x, y) > 30;
  // the dragon family
  { const [x, y] = L.dragon; add('dragon', L.dragon, -2.4, 1); S.dragon = at(L.dragon, 2); for (const [dx, dy, r, h] of [[0, 0, 2.6, 4], [2.8, 3.3, 2, 3], [-2.2, -3, 1.8, 3]]) wall(X(x + dx), Z(y + dy), r, h); }
  S.babies = L.babies.map((p, i) => { add('baby', p, i * 1.9, 0.8 + i * 0.12, { n: i }); return at(p, 0.6); });
  S.nests = L.pits.map((p, i) => { const [x, y] = p, n = i === 0 ? 2 : 3; for (let k = 0; k < 13; k++) { const a = k / 13 * 6.283; box(X(x + Math.cos(a) * 8.6), ground(x + Math.cos(a) * 8.6, y + Math.sin(a) * 6.5) + 0.05, Z(y + Math.sin(a) * 6.5), 3.4, 0.34, 0.4, -a + 1.3 + (k % 3) * 0.3, k % 2 ? DARKWOOD : WOOD, PLAIN); } for (let k = 0; k < n; k++) { const q = [x - 2.2 + k * 2.2, y + (k % 2) * 1.6 - 0.5]; add('egg', q, k, 1, { n: k + i }); wall(X(q[0]), Z(q[1]), 0.5, 1.2); } return at([x + (i ? 0 : 2.4), y + (i ? -2.6 : 0.4)], 0.1); });
  // the volcano, with a warning on the way up
  S.crater = at(L.volcano); S.lava = { x: S.crater[0], y: S.crater[1] + 2.6, z: S.crater[2], r: 7 }; add('lava', L.volcano, 0, S.lava.r, { up: 2.6 }); add('smoke', L.volcano, 0, 1, { up: 3 }); post('VOLCANO\nIt only smokes a little', [417, 541], 0.5, 2.2, 0.8, 'warning');
  // the abandoned camp
  { const [x, y] = L.camp; add('tent', [x - 5, y - 4], 0.5); add('tent', [x + 5.4, y - 3], -0.6, 1, { n: 1 }); add('campfire', [x, y + 1.5]); S.fire = at([x, y + 1.5], 0.4); wall(X(x), Z(y + 1.5), 0.5, 0.5);
    for (const [dx, dy, t] of [[-2.6, 2.6, 0.7], [2.7, 2.4, -0.7], [0.2, 5, 1.57]]) { const [a, b, c] = at([x + dx, y + dy]); box(a, b + 0.22, c, 0.5, 0.45, 2, t, DARKWOOD, { shape: 'z' }); } const put = (dx, up, dz, ww, h, d, col, { turn = 0, ...o } = {}) => { const [a, b, c] = at([x + dx, y + dz]); return box(a, b + up + h / 2, c, ww, h, d, turn, col, o); }, k = kit(put); k.crate(8.6, 3, 0.8, 0, 0.4); k.crate(-8.4, 2.2, 0.7, 0, 0.9); k.drum(9.6, 1.8, STEEL); put(8.6, 0.7, 3, 0.34, 0.03, 0.26, CREAM, PLAIN); S.campnote = at([x + 8.6, y + 3], 0.8); for (const e of [-3.5, 3]) { wall(X(x + (e < 0 ? -5 : 5.4)), Z(y - (e < 0 ? 5.6 : 4.6)), 0.7, 1.6); } }
  // the bridge between the two lands, high enough to paddle under
  { const [a, b] = L.bridge, top = 3.12; deck(a, b, 3, top); const n = Math.hypot(b[0] - a[0], b[1] - a[1]), rot = Math.atan2(b[0] - a[0], b[1] - a[1]), c = Math.cos(rot), q = Math.sin(rot); for (let i = 0; i <= 9; i++) for (const s of [-1.45, 1.45]) { const x = X(a[0]) + q * n * i / 9 + c * s, z = Z(a[1]) + c * n * i / 9 - q * s; box(x, top + 0.5, z, 0.14, 1.1, 0.14, rot, POST, PLAIN); } for (const s of [-1.45, 1.45]) box((X(a[0]) + X(b[0])) / 2 + c * s, top + 0.95, (Z(a[1]) + Z(b[1])) / 2 - q * s, 0.12, 0.12, n, rot, WOOD); for (const t of [0.3, 0.7]) for (const s of [-1.3, 1.3]) box(X(lerp(a[0], b[0], t)) + c * s, top / 2 - 2.3, Z(lerp(a[1], b[1], t)) - q * s, 0.4, top + 4, 0.4, rot, POST, { shape: 'y' }); S.bridge = at(a); }
  // the castle: four walls, two towers beside the gate, a walk along the top and a hall
  { const [cx, cy] = L.castle, f = ground(cx, cy), H = 5, x0 = cx - 18, x1 = cx + 18, y0 = cy - 15, y1 = cy + 15, lo = f - 1.5, st = { deck: true };
    block(x0, x1, y0, y0 + 2, lo, f + H, STONE, st); block(x0, x1, y1 - 2, y1, lo, f + H, STONE, st); block(x0, x0 + 2, y0 + 2, y1 - 2, lo, f + H, STONE, st); block(x1 - 2, x1, y0 + 2, cy - 3, lo, f + H, STONE, st); block(x1 - 2, x1, cy + 3, y1 - 2, lo, f + H, STONE, st); block(x1 - 2, x1, cy - 3, cy + 3, f + 3.9, f + H, STONE, st);
    for (const s of [-1, 1]) { const ty = cy + s * 7; block(x1 - 1, x1 + 5, ty - 3, ty + 3, lo, f + 10, DARKSTONE); for (const [a, b] of [[0, 0], [2.4, 0], [4.8, 0], [0, 4.8], [2.4, 4.8], [4.8, 4.8], [0, 2.4], [4.8, 2.4]]) block(x1 - 1 + a, x1 + 0.2 + a, ty - 3 + b, ty - 1.8 + b, f + 10, f + 11, DARKSTONE, PLAIN); block(x1 + 1.9, x1 + 2.1, ty - 0.1, ty + 0.1, f + 10, f + 14.5, POST, PLAIN); add('flag', [x1 + 2, ty], 0, 1, { up: 14.4 - ground(x1 + 2, ty) + f, n: s }); for (const u of [3.4, 6.6]) block(x1 + 4.95, x1 + 5.06, ty - 0.3, ty + 0.3, f + u, f + u + 1.4, DARK, PLAIN); }
    for (let x = x0; x < x1 - 2; x += 2.4) for (const y of [y0, y1 - 0.4]) block(x, x + 1.2, y, y + 0.4, f + H, f + H + 0.9, STONE); for (let y = y0 + 2.4; y < y1 - 2; y += 2.4) block(x0, x0 + 0.4, y, y + 1.2, f + H, f + H + 0.9, STONE);
    for (let i = 0; i < 8; i++) block(cx - 3 + i * 1.1, cx - 1.9 + i * 1.1 + (i === 7 ? 1.4 : 0), y0 + 2, y0 + 4.6, lo, f + (i + 1) * H / 8 + 0.01, DARKSTONE, st); // steps to the top
    building('hall', x0 + 8, cy + 1, 13, 10, 4.2, -Math.PI / 2, STONE, 3); const s = w.sites.hall, put = inSite(s), k = kit(put); k.table(0, -0.4, 5, 1.2); for (const e of [-1.4, 1.4]) put(e, 0, 0.9, 0.5, 0.5, 0.5, DARKWOOD, PLAIN); put(0, 0, 3.6, 2.2, 0.35, 1.8, RED, {}); put(0, 0.35, 3.9, 1.1, 0.5, 0.9, GOLD); put(0, 0.85, 4.3, 1.1, 1.3, 0.2, GOLD); for (const e of [-4.4, 4.4]) { put(e, 0, 4.2, 0.12, 1.7, 0.12, DARK, PLAIN); put(e, 1.7, 4.2, 0.3, 0.24, 0.3, 0xffb45a, { ...PLAIN, shape: 'y' }); } put(0, 2.2, 4.8, 3.2, 1.6, 0.05, RED, PLAIN); k.crate(5, 2.4, 0.8, 0, 0.3, WOOD); { const [a, b] = s.at(0, 3.75); S.throne = [a, s.floor + 0.9, b]; } { const [a, b] = s.at(-3.6, 2.6); S.lostegg = [a, s.floor, b]; put(-3.6, 0, 2.6, 1.5, 0.05, 1.5, RED, PLAIN); }
    { const [a, , b] = at([cx + 6, cy + 9]); box(a, f + 0.5, b, 1.8, 1, 1.8, 0, STONE, { shape: 'y' }); S.crown = [a, f + 1.05, b]; } sign('KEEP OUT\n(unless you knock)', X(x1 + 5.12), f + 2.3, Z(cy + 7), Math.PI / 2, 2.2, 0.8, 'carved'); S.gate = [X(x1 + 1), f + 1.4, Z(cy)]; S.walltop = [X(cx + 8), f + H, Z(y0 + 1)]; }
  // the old wooden fort: poles all round, a gate on the south-east side, and a lookout
  { const [cx, cy] = L.fort, f = ground(cx, cy), R = 11; for (let i = 0; i < 72; i++) { const a = i / 72 * 6.2832, x = cx + Math.cos(a) * R, y = cy + Math.sin(a) * R; if (Math.abs(a - 0.35) < 0.17) continue; const tall = 3.6 + (i * 7 % 5) * 0.14; box(X(x), f + tall / 2 - 0.6, Z(y), 0.86, tall + 1, 0.86, 0, i % 3 ? POST : DARKWOOD, { ...PLAIN, shape: 'y' }); } for (let i = 0; i < 36; i++) { const a = (i + 0.5) / 36 * 6.2832; if (Math.abs(a - 0.35) < 0.2) continue; solids.push({ cx: X(cx + Math.cos(a) * R), cy: f + 1.5, cz: Z(cy + Math.sin(a) * R), w: 0.8, h: 5, d: 2.05, rot: -a }); }
    for (const e of [-0.19, 0.19]) { const a = 0.35 + e; box(X(cx + Math.cos(a) * R), f + 2.2, Z(cy + Math.sin(a) * R), 0.5, 5.6, 0.5, 0, DARKWOOD, { shape: 'y' }); } box(X(cx + Math.cos(0.35) * R), f + 4.7, Z(cy + Math.sin(0.35) * R), 0.4, 0.4, 5, -0.35, DARKWOOD, PLAIN);
    for (let i = 0; i < 5; i++) block(cx - 1.6 + i * 0.8, cx - 0.8 + i * 0.8, cy - 6, cy - 4.4, f - 0.5, f + (i + 1) * 0.5, WOOD, { deck: true }); block(cx + 2.4, cx + 6.2, cy - 7.4, cy - 3.4, f + 2.3, f + 2.55, WOOD, { deck: true, solid: false }); for (const [a, b] of [[2.7, -7.1], [5.9, -7.1], [2.7, -3.7], [5.9, -3.7]]) block(cx + a - 0.15, cx + a + 0.15, cy + b - 0.15, cy + b + 0.15, f - 0.5, f + 2.3, POST); S.lookout = [X(cx + 4.3), f + 2.55, Z(cy - 5.4)]; block(cx + 5.9, cx + 6.1, cy - 7.2, cy - 7, f + 2.5, f + 6.4, POST, PLAIN); add('flag', [cx + 6, cy - 7.1], 0, 0.8, { up: 6.3 - ground(cx + 6, cy - 7.1) + f, n: 3 });
    const put = (dx, up, dz, ww, h, d, col, { turn = 0, ...o } = {}) => box(X(cx + dx), f + up + h / 2, Z(cy + dz), ww, h, d, turn, col, o), k = kit(put); k.crate(-6.6, 3, 1, 0, 0.3, WOOD); k.crate(-6.9, 4.4, 0.7, 0, 0.7, WOOD); k.drum(-5.4, 5.3, DARKWOOD); put(-6, 0, -4, 0.5, 0.5, 2.2, DARK, { turn: 0.6, shape: 'z' }); S.cannon = [X(cx - 6), f + 0.6, Z(cy - 4)]; }
  // the cave, with the way home inside it
  { const [cx, cy] = L.cave, f = ground(cx, cy), g = { rock: true }, B = (dx0, dx1, dy0, dy1, lo, hi, o = g) => block(cx + dx0, cx + dx1, cy + dy0, cy + dy1, f + lo, f + hi, ROCK, o); // the mouth looks south
    B(-7.5, -4.4, -6, 6, -1, 6.4); B(4.4, 7.6, -6, 6.4, -1, 5.8); B(-6.5, 6.5, -9, -5.4, -1, 7); B(-6.5, 6.6, -7.5, 5.4, 4.4, 7.4); B(-4.6, -2.2, 3.4, 6.6, -1, 5); B(2.3, 4.6, 3.6, 7, -1, 5); B(-3, 4, -8, 0, 7, 9.4); B(-10, -6, -3, 4, -1, 3.4); B(6.6, 10, -5, 2, -1, 3); block(cx - 4.5, cx + 4.5, cy - 5.5, cy + 5, f - 0.5, f + 0.05, 0x6d6157, { deck: true, solid: false });
    portal(X(cx), f + 0.05, Z(cy - 3.4), 0); S.cave = [X(cx), f, Z(cy + 9)]; add('lamp', [cx - 3.6, cy + 1.5], 0, 1, { up: 1.6 }); }
  // the no go zone, and what it is that nobody may see
  { const [cx, cy] = L.gnomes, F = L.fence; for (let i = 1; i < F.length; i++) { const [a, b] = [F[i - 1], F[i]], n = Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 4); for (let k = 0; k < n; k++) { const q = [lerp(a[0], b[0], k / n), lerp(a[1], b[1], k / n)], [x, y, z] = at(q); if (y < 0.5 || (i === 2 && k === n - 2)) continue; const yaw = Math.atan2(b[0] - a[0], b[1] - a[1]); box(x, y + 0.5, z, 0.16, 1.5, 0.16, 0, k % 2 ? RED : CREAM); const e = [lerp(a[0], b[0], (k + 1) / n), lerp(a[1], b[1], (k + 1) / n)], [x2, y2, z2] = at(e); if (y2 < 0.5 || (i === 2 && k === n - 3)) continue; for (const u of [0.55, 1.05]) box((x + x2) / 2, (y + y2) / 2 + u, (z + z2) / 2, 0.05, 0.05, 4, yaw, DARK, PLAIN); } }
    post('NO GO ZONE\nReally. Do not.', [669, 625], -1.9, 2.4, 0.9, 'danger'); post('TURN BACK\nLast chance', [680, 636], -1.6, 2, 0.8, 'warning'); S.nogo = at([671, 626], 1.4);
    for (let i = 0; i < 26; i++) { const a = i * 2.4, r = 1.6 + Math.sqrt(i) * 1.9, q = [cx + Math.cos(a) * r, cy + Math.sin(a) * r]; add('gnome', q, Math.atan2(675 - q[0], 632 - q[1]), 0.8 + (i * 7 % 5) * 0.09, { n: i }); wall(X(q[0]), Z(q[1]), 0.22, 0.9); } S.gnomes = at(L.gnomes, 0.5); }
  // the old airfield, the hut and the jetty
  L.planes.forEach(([x, y, r], i) => { add('oldplane', [x, y], r, 1, { n: i }); const a = turned(X(x), Z(y), r); for (const [dz, ww, d] of [[0, 1.5, 4], [3, 0.9, 3]]) { const [px, pz] = a(0, dz); solids.push({ cx: px, cy: ground(x, y) + 1.2, cz: pz, w: ww, h: 2, d, rot: r }); } }); S.planes = L.planes.map(([x, y]) => at([x, y], 1.4)); { const [x, y, z] = at([668, 868]); box(x, y + 2, z, 0.14, 5, 0.14, 0, POST); add('windsock', [668, 868], 0.6, 1, { up: 4.4 }); }
  building('hut', ...L.hut, 5, 4.4, 2.8, 2.9, 0x8f7a60, 1.4); { const s = w.sites.hut, put = inSite(s), k = kit(put); k.bunk(-1.6, 0.8); k.table(1.2, 1.4, 1.4, 0.8); put(1.2, 0.8, 1.4, 0.3, 0.03, 0.22, CREAM, PLAIN); const [a, b] = s.at(1.2, 1.4); S.hutnote = [a, s.floor + 0.9, b]; }
  deck(...L.jetty, 2.4, 1.25); piles(...L.jetty, 2.4, 1.25); { const [a, b] = L.jetty, r = Math.atan2(b[0] - a[0], b[1] - a[1]); S.jetty = [X(b[0]), 1.25, Z(b[1])]; S.dinghy = { x: X(b[0] - 3.4), z: Z(b[1] + 1.4), yaw: r + Math.PI }; }
  S.serpent = [X(L.serpent[0]), 0, Z(L.serpent[1])]; w.folk.push({ kind: 'serpent', x: S.serpent[0], y: 0, z: S.serpent[2], yaw: 1.3, size: 1 }); { add('palm', [712, 905], 0.4, 1.1); wall(X(712), Z(905), 0.3, 5); add('castaway', [717, 910], 2.6); wall(X(717), Z(910), 0.3, 1.4); S.islet = at([717, 910], 0.9); }
  S.peak = at([672, 768]); w.trees = w.plant(); w.rocks = w.strew(); return w;
}

// ---- north: the wolves, the shipwreck and the bunker under the water ----
function makeNorth() {
  const L = NORTH, { w, T, at, add, wall, sign, post, inSite, portal } = makeIsle(L), { spots: S, solids, decks } = w, { box, block, building, deck, piles, turned } = T, ground = (x, y) => w.ground(X(x), Z(y)), [lx, ly] = L.lake;
  for (const [p, r] of [[L.fishing[0], 7], [L.wood, 5], [[lx, ly], 42], [L.shipside, 12], [L.steps, 11], ...L.sheds.map(p => [p, 12]), [L.well, 7], ...L.wolves.map(p => [p, 8])]) w.clear(p, r);
  w.waters.push({ x: X(lx), z: Z(ly), r: 39, level: LAKE });
  // the waterfall: off the rocks and into the lake
  { const [rx, ry] = L.rocks, x = rx + 5, top = ground(x, ry + 9) + 0.25, y1 = ry + 24; const R = (dx0, dx1, dy0, dy1, lo, hi) => block(x + dx0, x + dx1, ry + dy0, ry + dy1, lo, hi, ROCK, { rock: true }); R(-9, -2.8, 9, 17, -2, top + 1.4); R(2.8, 9.5, 8, 17.5, -2, top + 1.8); R(-3, 3, 9, 16.4, -2, top - 0.35); R(-13, -8, 10, 18, -2, top - 4); R(9, 14, 10, 19, -2, top - 5); w.falls = { x: X(x), z0: Z(ry + 9), lip: Z(ry + 16.6), z1: Z(y1 - 4), top, bottom: LAKE, half: 2.4 }; S.falls = [X(x), LAKE, Z(y1)]; S.lake = [X(lx + 20), ground(lx + 20, ly + 24), Z(ly + 24)]; }
  // the fishing spot, on a jetty in the middle of the winding water
  deck(...L.fishing, 2.2, 1.25); piles(...L.fishing, 2.2, 1.25); { const [, b] = L.fishing; S.fishing = [X(b[0]), 1.3, Z(b[1])]; const [x, , z] = at([b[0] + 0.7, b[1] - 1.2]); box(x, 1.5, z, 0.5, 0.45, 0.5, 0, DARKWOOD); post('FISHING SPOT\nTiddlers go back', [354, 447], 0.3, 2, 0.75); }
  // the hidden wood, under a lean-to in the forest
  { const [x, y, z] = at(L.wood), [a, b] = L.wood; S.wood = [x, y, z]; for (const [dx, dz] of [[-1.8, -1.2], [1.8, -1.2]]) block(a + dx - 0.1, a + dx + 0.1, b + dz - 0.1, b + dz + 0.1, y - 0.5, y + 1.9, POST); box(x, y + 1.35, z - 0.4, 4.4, 0.1, 2.6, 0, 0x5b6b3f, { ...PLAIN, tilt: 0.42 }); for (let i = 0; i < 6; i++) box(x + 2.6 + (i % 2) * 0.1, y + 0.15 + Math.floor(i / 2) * 0.26, z - 0.6 + (i % 2) * 0.4, 0.34, 0.24, 2.8, 0.1, i % 2 ? WOOD : DARKWOOD, PLAIN); }
  // the cargo ship: gone aground, with a hole in her side
  { const [sx, sy, rot] = L.ship, at2 = turned(X(sx), Z(sy), rot), D = 4, put = (dx, up, dz, ww, h, d, col, { turn = 0, ...o } = {}) => { const [a, b] = at2(dx, dz); return box(a, up + h / 2, b, ww, h, d, rot + turn, col, o); }, floor = (dx, dz, ww, d, top) => { const [cx, cz] = at2(dx, dz); decks.push({ cx, cz, w: ww, d, rot, top, bit: null }); }, spot = (dx, up, dz) => { const [a, b] = at2(dx, dz); return [a, up, b]; };
    put(0, -5, 0, 11, 5.6, 34, 0x7c2f28); put(0, 0.6, 0, 11.1, 3.4, 34, RUST); put(0, D - 0.08, 0, 10.8, 0.1, 34, 0x74695c, PLAIN); floor(0, 0, 11, 34, D); // the hull; its bow points along +z
    put(0, -5, 18.5, 8.2, 9, 3.2, RUST); put(0, -5, 21.2, 5, 9.4, 2.6, RUST); put(0, -5, 23.2, 2.2, 10, 1.8, RUST); floor(0, 18.5, 8.2, 3.2, D); floor(0, 21.2, 5, 2.6, D + 0.4); put(0, -5, -18, 9, 9, 2.2, RUST); floor(0, -18, 9, 2.2, D);
    for (const s of [-1, 1]) for (const [a, b] of s > 0 ? [[-17, -2.2], [2.2, 17]] : [[-17, 17]]) { const m = (a + b) / 2; put(s * 5.3, D, m, 0.12, 1, b - a, CREAM, { ...PLAIN }); const [cx, cz] = at2(s * 5.4, m); solids.push({ cx, cy: D + 0.9, cz, w: 0.3, h: 1.8, d: b - a, rot }); } { const [cx, cz] = at2(0, -19); solids.push({ cx, cy: D + 0.9, cz, w: 9, h: 1.8, d: 0.3, rot }); const [ex, ez] = at2(0, 22.6); solids.push({ cx: ex, cy: D + 1.2, cz: ez, w: 6, h: 1.8, d: 0.3, rot }); }
    for (const [dx, dz, c, up] of [[-2.6, 12, 0x2f6b8f, 0], [2.6, 12.6, 0xb5542e, 0], [-2.4, 12.2, 0x5f7a3a, 2.4], [-2.6, 6.2, 0xc2913a, 0]]) { put(dx, D + up, dz, 2.4, 2.4, 5.4, c); for (let i = -2; i <= 2; i++) put(dx, D + up + 0.1, dz + i * 1.05, 2.5, 2.2, 0.1, DARK, PLAIN); }
    // the wheelhouse, open to the front
    put(-3.7, D, -11.5, 0.3, 2.8, 7, CREAM); put(3.7, D, -11.5, 0.3, 2.8, 7, CREAM); put(0, D, -15, 7.7, 2.8, 0.3, CREAM); put(-2.4, D, -8, 2.9, 2.8, 0.3, CREAM); put(2.4, D, -8, 2.9, 2.8, 0.3, CREAM); put(0, D + 2.2, -8, 2, 0.6, 0.3, CREAM); put(0, D + 2.8, -11.5, 8.2, 0.3, 7.8, 0x55636b); put(1.2, D + 3.1, -13, 1.9, 3.4, 1.9, RED, { shape: 'y' }); put(1.2, D + 5.6, -13, 2, 0.6, 2, DARK, { ...PLAIN, shape: 'y' }); put(-2.4, D + 3.1, -10, 0.16, 5, 0.16, POST, { ...PLAIN, shape: 'y' });
    put(0, D, -13.6, 2.4, 1, 0.7, DARKWOOD); put(0, D + 1, -13.2, 1.1, 1.1, 0.1, WOOD, { ...PLAIN, shape: 'z' }); put(-2.6, D, -11, 1.2, 0.8, 0.8, WOOD); put(-2.6, D + 0.8, -11, 0.34, 0.03, 0.26, CREAM, PLAIN); S.shiplog = spot(-2.6, D + 0.9, -11); S.wheel = spot(0, D + 1.5, -13.2); S.horn = spot(2.9, D + 1.5, -13.5); put(3.4, D + 1.2, -13.5, 0.2, 0.5, 0.2, GOLD, { ...PLAIN, shape: 'y' }); S.shipdeck = spot(1.5, D, 3);
    put(-3.4, D, -3.4, 1.7, 0.5, 0.9, DARKWOOD); put(-4.3, D, -3.4, 0.1, 1.7, 1.9, WOOD); S.scuba = spot(-3.4, D + 0.5, -3.4); sign('SCUBA', ...spot(-4.22, D + 1.45, -3.4), rot + Math.PI / 2, 1.1, 0.34); // the diver's bench
    { const [cx, cz] = at2(5.62, 6.5); put(5.54, 0.5, 6.5, 0.12, 2.3, 4, 0x14100e, PLAIN); put(5.6, 1, 7.9, 0.1, 1.4, 1, 0x14100e, PLAIN); S.patch = w.folk.length; w.folk.push({ kind: 'patch', x: cx, y: 1.7, z: cz, yaw: rot, size: 1, hidden: true }); S.hole = spot(16.5, 3.4, 6.5); } // to be mended from the bank
    { const [a, b] = at2(5.4, 0), [c, d] = at2(19.5, 0); deck([U(a), V(b)], [U(c), V(d)], 1.8, D + 0.02); } add('shipsmoke', L.ship, 0, 1, { hidden: true, up: 0 }); const f = w.folk.at(-1), [fx, fz] = at2(1.2, -13); Object.assign(f, { x: fx, y: D + 6.4, z: fz }); S.shipsmoke = w.folk.length - 1; sign('SOGGY SUE', ...spot(5.66, 2.9, -6), rot + Math.PI / 2, 4.4, 0.9, 'name'); }
  // the underground stream: a rock arch at the bottom of the lake, and another at the bottom of the sea beside the ship
  S.mouths = L.mouths.map(({ at: [mx, my], yaw, bed, high, end }) => { const at2 = turned(X(mx), Z(my), yaw), put = (dx, lo, dz, ww, hi, d, col, o) => { const [a, b] = at2(dx, dz); return box(a, bed + (lo + hi) / 2, b, ww, hi - lo, d, yaw, col, o); };
    for (const e of [-1, 1]) { put(e * 2.7, -4, 1.2, 2.2, high, 4, ROCK, { rock: true }); put(e * 4.4, -4, 2.2, 2, high - 2.2, 3, DARKSTONE, { rock: true }); } put(0, high - 0.9, 1.4, 6.4, high + 0.1, 3.6, ROCK, { rock: true }); put(0, -4, 2.2, 3.6, high, 0.4, 0x061218); const [a, b] = at2(0, 0.6), [c, d] = at2(0, -7); w.clear([mx, my], 7); return { end, x: a, z: b, y: bed, top: bed + high, yaw, front: [c, d] }; });
  post('PLUG HOLE\nDo not pull', [264, 659], 0.35, 1.8, 0.75); post('THE LAKE\nLEAKS OUT HERE', [304, 734], -0.9, 2.2, 0.8);
  // the way down to the bunker: a mound of steps with a door on the top
  { const [x, y] = L.steps, f = ground(x, y); for (const [r, i] of [[5, 0], [3.9, 1], [2.8, 2]]) block(x - r, x + r, y - r, y + r, f - 1, f + (i + 1) * 0.45, i % 2 ? 0x9a978a : 0xa9a698, { deck: true }); const t = f + 1.35; block(x - 1.6, x - 1.1, y - 2.2, y + 0.8, t, t + 2.4, 0xa9a698); block(x + 1.1, x + 1.6, y - 2.2, y + 0.8, t, t + 2.4, 0xa9a698); block(x - 1.6, x + 1.6, y - 2.4, y - 1.9, t, t + 2.4, 0xa9a698); block(x - 1.9, x + 1.9, y - 2.6, y + 1.1, t + 2.4, t + 2.75, 0x8f8c80); block(x - 1.1, x + 1.1, y - 1.9, y - 0.4, t, t + 2.4, 0x0d0f10); S.steps = [X(x), t + 1.2, Z(y - 0.3)]; S.stepsout = [X(x), t, Z(y + 1.7)]; sign('BUNKER W\nMind the fish', X(x), t + 2.05, Z(y + 1.14), 0, 2, 0.6); }
  // two old brick sheds: one with the way home in it, and one with the fishing rod
  building('shed1', ...L.sheds[0], 10, 10, 4.4, 0.12, BRICK, 2); { const s = w.sites.shed1, [x, z] = s.at(0, 1.6), put = inSite(s), k = kit(put); portal(x, s.floor, z, s.rot + Math.PI); k.crate(4, -3.6, 0.9, 0, 0.3, WOOD); k.drum(-4.2, -3.8, RUST); const [a, b] = s.at(0, -7); S.shed1 = [a, 0, b]; }
  building('shed2', ...L.sheds[1], 9, 7, 3.4, -0.35, BRICK, 1.8); { const s = w.sites.shed2, put = inSite(s), k = kit(put); k.shelf(2.6, 2.9, 3); k.table(-2.6, 2.4, 2.2, 0.9); k.crate(3.4, -1.2, 0.9, 0, 0.5, WOOD); const [a, b] = s.at(-2.6, 2.4); S.rod = [a, s.floor + 0.84, b]; const [c, d] = s.at(-1.4, -4.4); post('ROD INSIDE\nBring it back', [U(c - 1.2), V(d - 0.5)], s.rot + Math.PI, 1.8, 0.7); }
  // the well
  { const [x, y] = L.well, f = ground(x, y); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.2832; box(X(x + Math.cos(a) * 1.15), f + 0.4, Z(y + Math.sin(a) * 1.15), 0.34, 1.1, 0.66, -a, i % 2 ? STONE : DARKSTONE); } box(X(x), f + 0.3, Z(y), 1.9, 0.1, 1.9, 0, 0x16323a, { ...PLAIN, shape: 'y' }); for (const e of [-1.3, 1.3]) box(X(x + e), f + 1.3, Z(y), 0.16, 2.8, 0.16, 0, POST); box(X(x), f + 2.2, Z(y), 2.7, 0.2, 0.2, 0, DARKWOOD, PLAIN); for (const e of [-1, 1]) box(X(x), f + 2.95, Z(y + e * 0.6), 3.2, 0.1, 1.5, 0, 0x8a5a3a, { ...PLAIN, tilt: e * 0.6 }); box(X(x + 0.3), f + 1.5, Z(y), 0.36, 0.36, 0.36, 0, STEEL, { ...PLAIN, shape: 'y' }); solids.push({ cx: X(x), cy: f + 0.5, cz: Z(y), w: 1.8, h: 1.2, d: 1.8, rot: 0 }); S.well = [X(x), f + 0.9, Z(y)]; }
  S.wolves = L.wolves.map(p => at(p)); post('WOLVES\nGiant. Friendly. Hold on.', [520, 178], -2.2, 2.6, 0.8); add('tent', [676, 128], 0.6, 0.8, { n: 1 }); wall(X(676), Z(128), 0.7, 1.4); S.top = at([640, 150]);
  w.trees = w.plant(); w.rocks = w.strew(); return w;
}
export const makeFar = () => ({ west: makeWest(), north: makeNorth() });
// How a far island looks from the Mountain: its real heights on a coarse grid, [x, height, z] with x and z from its middle.
export function outline(id, every = 4) { const g = gridOf(id), l = [], n = Math.floor(g.nx / every), m = Math.floor(g.ny / every); for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) l.push([(i - n / 2) * every * CELL, g.h[j * every * (g.nx + 1) + i * every], (j - m / 2) * every * CELL]); return { points: l, nx: n, ny: m }; }
