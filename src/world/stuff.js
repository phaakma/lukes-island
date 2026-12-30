// The trees and rocks that stand in the way of Luke and the Jeep, in a grid so that looking them up is quick. No imports, so anything can use it.
export const grown = (x, z) => 0.9 + Math.abs(Math.sin(x * 3.7 + z * 9.1)) * 0.25; // how tall each tree and rock is drawn
export const BIG = 1.1; // rocks from this size up stop you. The Jeep bounces over smaller ones
const CELL = 4, REACH = 2.3, FACE = 1.65, grids = new WeakMap(), NONE = [];

function build(w) {
  const m = new Map(), add = o => { const r = o.r + REACH; for (let i = Math.floor((o.x - r) / CELL); i <= (o.x + r) / CELL; i++) for (let j = Math.floor((o.z - r) / CELL); j <= (o.z + r) / CELL; j++) { const k = i * 10007 + j; if (m.has(k)) m.get(k).push(o); else m.set(k, [o]); } };
  for (const [x, y, z, s] of w.trees) { // under a tall tree you can walk up to the trunk. A low one has leaves at face height, so they stop you
    let land = y; for (let a = 0; a < 6; a++) land = Math.max(land, w.ground(x + Math.cos(a) * 2 * s, z + Math.sin(a) * 2 * s)); const low = y - 0.1 * s + 1.35 * s * grown(x, z) < land + FACE;
    add({ kind: 'tree', x, z, r: (low ? 1.9 : 0.28) * s, low: y - 2, top: y + 9 * s });
  }
  for (const [x, y, z, s] of w.rocks) add({ kind: s < BIG ? 'pebble' : 'rock', x, z, r: s, low: y - 2, top: y + 2.5, up: s * (0.546 * grown(x, z) - 0.2) });
  return { trees: w.trees, rocks: w.rocks, m };
}
export function near(w, x, z) {
  if (!w.trees) return NONE; let g = grids.get(w); if (!g || g.trees !== w.trees || g.rocks !== w.rocks) grids.set(w, g = build(w));
  return g.m.get(Math.floor(x / CELL) * 10007 + Math.floor(z / CELL)) || NONE;
}
const blocks = (o, y, tall) => o.kind !== 'pebble' && y < o.top && y + tall > o.low;
// How far a circle at (x, z) reaches into a tree or a large rock: 0 when it is clear.
export function inside(w, x, z, y, r, tall = 1.7) {
  let deep = 0; for (const o of near(w, x, z)) if (blocks(o, y, tall)) deep = Math.max(deep, o.r + r - Math.hypot(x - o.x, z - o.z)); return deep;
}
// Slide round them. `most` keeps somebody who starts inside one from being thrown out of it.
export function slideRound(w, x, z, y, r, most) {
  for (const o of near(w, x, z)) {
    if (!blocks(o, y, 1.7)) continue; const a = x - o.x, b = z - o.z, d = Math.hypot(a, b) || 1e-6, out = Math.min(most, o.r + r - d); if (out > 0) { x += a / d * out; z += b / d * out; }
  }
  return [x, z];
}
// The same for something long, like the Jeep: half as wide as `wide`, reaching `front` and `back` from its middle.
export function insideLong(w, x, z, y, yaw, wide, front, back) {
  let deep = 0; const c = Math.cos(yaw), n = Math.sin(yaw);
  for (const o of near(w, x, z)) {
    if (!blocks(o, y, 1.9)) continue; const a = o.x - x, b = o.z - z, u = a * c - b * n, v = a * n + b * c, e = u - Math.max(-wide, Math.min(wide, u)), f = v - Math.max(-front, Math.min(back, v)), d = Math.hypot(e, f);
    deep = Math.max(deep, d > 0 ? o.r - d : o.r + Math.min(wide - Math.abs(u), v + front, back - v));
  }
  return deep;
}
// How much a small rock lifts a wheel here.
export function lift(w, x, z) { let up = 0; for (const o of near(w, x, z)) if (o.kind === 'pebble') up = Math.max(up, o.up * (1 - ((x - o.x) ** 2 + (z - o.z) ** 2) / (o.r + 0.15) ** 2)); return up; }
