// The whole island: land, water, buildings, rocks and walkable platforms. No three.js, so scripts can test it.
// World axes are metres: X = east, Z = south, Y = up, with the origin at map point (500, 650).
import { lerp, noise, pathDist, rng, signed } from './maths.js';
import * as L from './layout.js';
import { dress } from './dressing.js';
import { CELL, makeHome, makeMainland, STREAM, TRACE } from './terrain.js';

export const X = x => x - 500, Z = y => y - 650, U = wx => wx + 500, V = wz => wz + 650;
const ROCK = 0x917d6c, WALL = 0xa39a86, CONCRETE = 0xa9a698, OLIVE = 0x5f6b45, TIMBER = 0x9c7b52, POST = 0x7a6040;

export function buildWorld() {
  const main = makeMainland(), home = makeHome();
  const boxes = [], solids = [], decks = [], waters = [], wrecks = [], sites = {}, roofs = [], signs = [], posters = [], bushes = [];
  const A = L.ALCOVE;
  const inAlcove = (x, y) => x > A.x0 && x < A.x1 && y > A.y0 && y < A.y1;

  // Land only: height, distance inside the coast, and slope written into `slope` when given.
  function sample(wx, wz, slope = null) {
    const x = U(wx), y = V(wz), a = main.at(x, y, main.h, slope);
    const s2 = slope ? [0, 0] : null, b = home.at(x, y, home.h, s2);
    if (a === null && b === null) { if (slope) slope[0] = slope[1] = 0; return { h: -9, coast: -99, home: false }; }
    if (b === null || (a !== null && a > b)) return { h: a, coast: main.at(x, y, main.coast), home: false };
    if (slope) { slope[0] = s2[0]; slope[1] = s2[1]; }
    return { h: b, coast: home.at(x, y, home.coast), home: true };
  }
  const ground = (wx, wz) => sample(wx, wz).h;

  // What holds up someone whose feet can reach height `reach`: land, or the highest platform below it.
  const slope = [0, 0], surf = { h: 0, deck: null, sx: 0, sz: 0, steep: 0 };
  function surface(wx, wz, reach) {
    const roofed = inAlcove(U(wx), V(wz)) && reach < A.floor + A.height + 1;
    surf.h = roofed ? A.floor - 3 : sample(wx, wz, slope).h;
    surf.deck = null; surf.sx = roofed ? 0 : slope[0]; surf.sz = roofed ? 0 : slope[1];
    for (const k of decks) {
      const dx = wx - k.cx, dz = wz - k.cz, c = Math.cos(k.rot), n = Math.sin(k.rot);
      if (Math.abs(dx * c - dz * n) <= k.w / 2 && Math.abs(dx * n + dz * c) <= k.d / 2 && k.top <= reach && k.top > surf.h) {
        surf.h = k.top; surf.deck = k; surf.sx = surf.sz = 0;
      }
    }
    surf.steep = Math.hypot(surf.sx, surf.sz);
    return surf;
  }
  // Somewhere worth being returned to: low ground, or beside a path. Never a mountain shelf with no way off.
  const paths = Object.values(L.PATHS);
  function safeGround(wx, wz, y) { return y < 20 || paths.some(p => pathDist(U(wx), V(wz), p) < 7); }
  function waterLevel(wx, wz) {
    for (const p of waters) if (Math.hypot(wx - p.x, wz - p.z) < p.r) return p.level;
    return 0;
  }

  // ---- building blocks ----
  function box(cx, cy, cz, w, h, d, rot, col, { solid = true, rock = false, shape, tilt, hidden = false } = {}) {
    const b = { cx, cy, cz, w, h, d, rot, col, rock, shape, tilt };
    if (!hidden) boxes.push(b); if (solid) solids.push(b);
    return b;
  }
  // Axis-aligned block given by map corners and heights. `bit` marks a tricky part of the path.
  function block(x0, x1, y0, y1, bottom, top, col, { deck = false, bit = null, ...rest } = {}) {
    const cx = X((x0 + x1) / 2), cz = Z((y0 + y1) / 2);
    box(cx, (bottom + top) / 2, cz, x1 - x0, top - bottom, y1 - y0, 0, col, rest);
    if (deck) decks.push({ cx, cz, w: x1 - x0, d: y1 - y0, rot: 0, top, bit });
  }
  const turned = (cx, cz, rot) => (dx, dz) => [cx + dx * Math.cos(rot) + dz * Math.sin(rot), cz - dx * Math.sin(rot) + dz * Math.cos(rot)];
  function building(name, x, y, w, d, h, rot, col, door) { // the door faces local -z
    const cx = X(x), cz = Z(y), base = ground(cx, cz), at = turned(cx, cz, rot), t = 0.3;
    const wall = (dx, dz, ww, dd, hh = h, up = 0) => { const [a, b] = at(dx, dz); box(a, base + up + hh / 2, b, ww, hh, dd, rot, col); };
    wall(-w / 2, 0, t, d); wall(w / 2, 0, t, d); wall(0, d / 2, w, t);
    const side = (w - door) / 2, lintel = h - (door > 6 ? h * 0.8 : 2.2);
    wall(-(door + side) / 2, -d / 2, side, t); wall((door + side) / 2, -d / 2, side, t); wall(0, -d / 2, door, t, lintel, h - lintel);
    // painted inside: pale above, olive below
    const paint = (dx, dz, ww, dd) => { for (const [lo, hi, c, thick] of [[0, 1.1, 0x74805a, 0.03], [1.1, h - 0.02, 0xf0e8d2, 0.02]]) { const [a, b] = at(dx, dz); box(a, base + (lo + hi) / 2, b, ww || thick, hi - lo, dd || thick, rot, c, { solid: false }); } }, in1 = t / 2 + 0.01;
    paint(-w / 2 + in1, 0, 0, d - t); paint(w / 2 - in1, 0, 0, d - t); paint(0, d / 2 - in1, w - t, 0); for (const k of [-1, 1]) paint(k * (door + side - t / 2) / 2, -d / 2 + in1, side - t / 2, 0);
    roofs.push({ cx, cz, y: base + h, w, d, rot, arch: door > 6 });
    box(cx, base - 0.2, cz, w - 0.2, 0.56, d - 0.2, rot, 0x8d877a, { solid: false }); // floor, 8 cm above the ground
    decks.push({ cx, cz, w: w + 0.3, d: d + 0.3, rot, top: base + 0.08, bit: null });
    sites[name] = { cx, cz, w, d, h, rot, at, floor: base + 0.08, door };
  }
  function aircraft(name, x, y, rot, has) { // a Wreck: the picture is made in render/plane.js, so only its solid parts are here
    const cx = X(x), cz = Z(y), base = Math.max(ground(cx, cz), -0.3), at = turned(cx, cz, rot);
    const [a, b] = at(0, -0.4); box(a, base + 1, b, 1.5, 2.2, 3.8, rot, 0, { hidden: true });
    const [c, e] = at(0, 3); box(c, base + 1.2, e, 0.9, 1, 3.4, rot, 0, { hidden: true });
    wrecks.push({ name, x: cx, y: base, z: cz, rot, has, at });
  }
  function bunker(x, y) { // looks west through a slit; the way in is on the east side
    const f = ground(X(x), Z(y)), W = 3, D = 2.6, t = 0.5, H = 2.4;
    block(x - W, x - W + t, y - D, y + D, f - 1, f + 1.15, CONCRETE);
    block(x - W, x - W + t, y - D, y + D, f + 1.95, f + H, CONCRETE);
    block(x - W, x + W, y - D, y - D + t, f - 1, f + H, CONCRETE); block(x - W, x + W, y + D - t, y + D, f - 1, f + H, CONCRETE);
    block(x + W - t, x + W, y - D, y - 0.8, f - 1, f + H, CONCRETE); block(x + W - t, x + W, y + 0.8, y + D, f - 1, f + H, CONCRETE);
    block(x - W - 0.4, x + W + 0.4, y - D - 0.4, y + D + 0.4, f + H, f + H + 0.45, CONCRETE); block(x - W + 0.2, x + W, y - D + 0.2, y + D - 0.2, f - 0.4, f + 0.06, 0xb9b3a0, { deck: true, solid: false });
  }
  function deck(a, b, width, top, t0 = 0, t1 = 1, col = TIMBER) {
    const [ax, az, bx, bz] = [X(a[0]), Z(a[1]), X(b[0]), Z(b[1])], m = (t0 + t1) / 2;
    const k = { cx: lerp(ax, bx, m), cz: lerp(az, bz, m), w: width, d: Math.hypot(bx - ax, bz - az) * (t1 - t0), rot: Math.atan2(bx - ax, bz - az), top, bit: null };
    decks.push(k); box(k.cx, top - 0.2, k.cz, width, 0.4, k.d, k.rot, col, { solid: false });
    for (let i = 0, n = Math.floor(k.d / 0.9); i < n; i++) { const q = -k.d / 2 + (i + 0.5) * k.d / n; box(k.cx + Math.sin(k.rot) * q, top - 0.05, k.cz + Math.cos(k.rot) * q, width + 0.06 + (i * 7 % 5) * 0.03, 0.12, 0.44, k.rot, i % 3 ? 0x8a6b45 : 0xab8a5e, { solid: false }); }
  }

  // Wooden piles under a jetty, in pairs with a beam across, each standing on the sea bed.
  function piles(a, b, width, top) {
    const [ax, az, bx, bz] = [X(a[0]), Z(a[1]), X(b[0]), Z(b[1])], n = Math.hypot(bx - ax, bz - az), rot = Math.atan2(bx - ax, bz - az), c = Math.cos(rot), q = Math.sin(rot), pairs = Math.round((n - 0.6) / 4.2);
    for (let i = 0; i <= pairs; i++) {
      const d = 0.3 + (n - 0.6) * i / pairs, x = ax + q * d, z = az + c * d, e = width / 2 - 0.2; if (ground(x, z) > top - 0.6) continue; box(x, top - 0.52, z, width - 0.1, 0.24, 0.24, rot, POST, { solid: false });
      for (const s of [-e, e]) { const px = x + c * s, pz = z - q * s, bed = ground(px, pz) - 0.8; box(px, (top - 0.4 + bed) / 2, pz, 0.34, top - 0.4 - bed, 0.34, rot, POST, { shape: 'y' }); }
    }
  }

  // ---- Airfield and Bay ----
  building('hangar', 664, 752, 34, 28, 8, 0.04, 0x9aa19c, 24); building('hangar2', 716, 748, 34, 28, 8, 0.04, 0x9aa19c, 24);
  building('airhut', 748, 800, 9, 7, 3.4, -0.1, 0xa8a295, 1.6);
  aircraft('Nic Cage', 785, 672, 0.7, ['cockpit door/window']); aircraft('The Talianator', 747, 712, 2.2, ['engine', 'radiator']);
  building('boatshed', 545, 648, 8, 6, 3.4, 0, 0x8f7a60, 3);
  deck(...L.SHORT_JETTY, 3, 1.25); deck(...L.LONG_JETTY, 4, 1.25); piles(...L.SHORT_JETTY, 3, 1.25); deck(...L.HOME_JETTY, 2.4, 1.25); piles(...L.HOME_JETTY, 2.4, 1.25); piles(...L.LONG_JETTY, 4, 1.25);

  // ---- Outpost ----
  building('office', 318, 857, 13, 10, 3.6, 0.2, WALL, 1.6); building('workshop', 366, 842, 10, 10, 3.6, 0.35, WALL, 1.6);
  building('quarters', 336, 905, 11, 10, 3.6, 0.45, WALL, 1.6); building('store', 380, 890, 13, 9, 3.6, 0.5, WALL, 1.6);
  for (const [x, y] of L.BUNKERS) bunker(x, y);

  // ---- Bridge: damaged, with a narrow plank across the middle ----
  const bridge = { fixed: false, posts: [] };
  { const [a, b] = L.BRIDGE, top = 3.32;
    const k = { cx: X(lerp(a[0], b[0], 0.5)), cz: Z(lerp(a[1], b[1], 0.5)), w: 4.5, d: Math.hypot(b[0] - a[0], b[1] - a[1]) * 0.17, rot: Math.atan2(b[0] - a[0], b[1] - a[1]), top, bit: null };
    Object.assign(bridge, { deck: k, fix(on = true) { if (on === bridge.fixed) return; bridge.fixed = on; if (on) decks.push(k); else decks.splice(decks.indexOf(k), 1); } });
    deck(a, b, 4.5, top, 0, 0.42); deck(a, b, 4.5, top, 0.58, 1); deck(a, b, 1.1, top, 0.4, 0.6, 0xc39a63);
    for (const t of [0.3, 0.42, 0.58, 0.7]) { const q = { x: X(lerp(a[0], b[0], t)), z: Z(lerp(a[1], b[1], t)), w: 3, d: 0.7, rot: Math.atan2(b[0] - a[0], b[1] - a[1]) }; bridge.posts.push(q); box(q.x, top / 2 - 2, q.z, q.w, top + 3, q.d, q.rot, POST, { solid: false }); } }

  { const [a, b] = L.RIVER_JETTY; deck(a, b, 2.4, 1.25); piles(a, b, 2.4, 1.25); }

  // ---- Hill, lower Mountain and Home Island ----
  aircraft('Holly Dolly', 396, 1066, 1.1, ['left wing']); aircraft("Sophia's Revenge", 424, 388, 2.6, ['propeller']);
  // The Plane has its own model, so only its body and floats are needed here, to walk into.
  const plane = { x: X(L.PLANE[0]), z: Z(L.PLANE[1]), yaw: Math.atan2(0.2, -0.98) };
  plane.solid = { cx: plane.x, cy: 1.6, cz: plane.z, w: 3.4, h: 3, d: 6.4, rot: plane.yaw }; solids.push(plane.solid);
  { const [x, y] = L.homeAt(806, 246), cx = X(x), cz = Z(y), f = ground(cx, cz);
    box(cx, f + 0.5, cz, 1.4, 1, 1, 0.3, OLIVE); box(cx - 3.4, f + 0.9, cz - 2.2, 3, 2.4, 2.4, 0.5, ROCK, { rock: true }); box(cx + 1, f + 0.8, cz - 3.4, 2.6, 2, 2, 0.9, ROCK, { rock: true }); }

  // ---- Mountain path ----
  const rock = { rock: true };
  const bits = {
    ladder: { ends: [[430, 313], [430, 298.5]] },
    gap: { ends: [[409, 284], [394, 284.5]] },
    ledge: { ends: [[394, 284.5], [367.5, 284]] },
  };
  const { LADDER: D, GAP: G, LEDGE: E, FALLS: F, POOL: P } = L;
  block(424, 436, 299.5, D.y, D.bottom - 5, D.top + 0.06, ROCK, { ...rock, deck: true, bit: 'ladder' });
  for (const side of [-0.32, 0.32]) block(D.x + side - 0.05, D.x + side + 0.05, D.y + 0.12, D.y + 0.24, D.bottom - 0.3, D.top + 0.9, POST, { solid: false });
  for (let r = D.bottom + 0.3; r < D.top + 0.1; r += 0.4) block(D.x - 0.32, D.x + 0.32, D.y + 0.14, D.y + 0.22, r, r + 0.07, POST, { solid: false });
  const ladder = { x: X(D.x), z: Z(D.y), nx: 0, nz: 1, bottom: D.bottom, top: D.top + 0.06 };

  block(G.east, 410, 280, 288, G.top - 20, G.top + 0.06, ROCK, { ...rock, deck: true, bit: 'gap' });
  block(391, G.west, 280, 288, G.top - 20, G.top + 0.06, ROCK, { ...rock, deck: true, bit: 'gap' });
  block(E.west - 0.6, 391.6, 275, E.y, 44, 76, ROCK, rock);
  block(E.west - 3.5, E.east + 0.2, E.y, E.y + E.width, E.top - 0.7, E.top + 0.04, 0xa28f7c, { deck: true, bit: 'ledge', solid: false });

  // ---- Waterfall: a rock lip carries the stream out past the face, with a ledge and a shallow alcove behind it ----
  block(F.x - 9, A.x0, F.face - 2.4, F.face, 50, F.top + 1, ROCK, rock); block(A.x1, F.x + 14, F.face - 2.4, F.face, 50, F.top + 1, ROCK, rock);
  block(A.x0 - 0.3, A.x1 + 0.3, F.face - 2.4, F.face, A.floor + A.height, F.top - 0.9, ROCK, rock);
  block(F.x - 7, F.x + 7, F.face - 3, F.lip, F.top - 3, F.top - 0.45, ROCK, rock);
  for (const s of [-1, 1]) block(F.x + s * 5.6 - 1.4, F.x + s * 5.6 + 1.4, F.face - 3, F.lip + 0.3, F.top - 3, F.top + 1, ROCK, rock);
  block(F.x - 7, 366, F.face - 0.1, F.face + 2.1, F.ledge - 2.6, F.ledge + 0.03, 0xa28f7c, { deck: true, solid: false });
  { const dim = 0x5d584f, side = { solid: true };
    block(A.x0 - 1, A.x0, A.y0, F.face - 0.2, A.floor - 1, A.floor + A.height, dim, side); block(A.x1, A.x1 + 1, A.y0, F.face - 0.2, A.floor - 1, A.floor + A.height, dim, side);
    block(A.x0 - 1, A.x1 + 1, A.y0 - 1, A.y0, A.floor - 1, A.floor + A.height, dim, side);
    block(A.x0 - 1, A.x1 + 1, A.y0 - 1, F.face - 0.2, A.floor + A.height, A.floor + A.height + 0.6, dim, { solid: false });
    block(A.x0 - 0.1, A.x1 + 0.1, A.y0, F.face, A.floor - 0.6, A.floor + 0.02, dim, { deck: true, solid: false }); }
  block(F.x + 2.6, F.x + 5.6, F.face + 2.2, F.lip - 0.1, 50, F.top - 2.5, ROCK, rock); // pillar: hides the opening from the path
  { // ---- the sea cave's mouth: rock over the notch, and darkness behind ----
    const { inner: I, outer: O } = L.SEA_CAVE, rot = Math.atan2(O[0] - I[0], O[1] - I[1]), at = turned(X(I[0]), Z(I[1]), rot), dark = 0x0b0d10;
    const rocky = (dx, dz, ww, d, lo, hi) => { const [a, b] = at(dx, dz); box(a, (lo + hi) / 2, b, ww, hi - lo, d, rot, 0x84705f, { rock: true }); };
    rocky(0, 5, 22, 13, 8.5, 21); rocky(1, 1.5, 19, 12, 20, 33); rocky(-8.6, 5, 6.5, 14, -6, 13); rocky(8.6, 4.4, 6.5, 13, -6, 13); rocky(-5.6, 9.5, 3, 4, 5.6, 9.5); rocky(5.4, 9.3, 3.4, 4, 6.2, 9.5); rocky(-9.5, 13.5, 3.4, 3, -6, 2.6);
    const [a, b] = at(0, 3); box(a, 2, b, 17, 16, 1, rot, dark, { solid: false }); rocky(6.9, 0.8, 4.2, 6, -6, 13); rocky(6.6, 6, 3.6, 9, -6, 9.5); rocky(-7, 0.8, 4.2, 6, -6, 13);
    const [mx, mz] = at(0, 6), [ox, oz] = at(0, 24); Object.assign(sites, { seaMouth: { x: mx, z: mz, outX: ox, outZ: oz, yaw: rot + Math.PI } }); }
  waters.push({ x: X(P.x), z: Z(P.y), r: P.r + 1.5, level: P.level });

  // ---- trees and loose rocks: [X, height, Z, size, turn] ----
  function scatter(count, seed, minCoast, tree) {
    const R = rng(seed), out = [], sl = [0, 0];
    const away = (x, y, [a, b], r) => Math.hypot(x - a, y - b) > r;
    for (let guard = 0; out.length < count && guard < count * 60; guard++) {
      const onHome = R() < 0.09, g = onHome ? home : main, x = g.x0 + R() * g.nx * CELL, y = g.y0 + R() * g.ny * CELL;
      const coast = g.at(x, y, g.coast), h = g.at(x, y, g.h, sl), size = 0.75 + R() * 0.7, turn = R() * 6.28, patch = R();
      if (coast < minCoast || h < 0.8 || Object.values(L.PLACES).some(p => !away(x, y, p, 8))) continue;
      if (onHome) { if (!away(x, y, L.PLANE, 22)) continue; } else {
        if (signed(TRACE.river, x, y) > -7 || (tree && (h > 66 || Math.hypot(...sl) > 0.75))) continue;
        if (noise(x / 45, y / 45) < -0.15 && patch < 0.85) continue;
        if ((x > 625 && x < 835 && y > 615 && y < 825) || !away(x, y, [555, 640], 34)) continue;
        if (x < 392 && y > 795 && y < 945) continue;                                  // Outpost: clear view out to sea
        if (x > 325 && x < 446 && y > 205 && y < 312 && (tree || x > 362 || y > 236)) continue; // waterfall and path
        if (paths.some(p => pathDist(x, y, p) < 7)) continue;
        if (!away(x, y, [628, 1004], 36) || !away(x, y, [502, 790], 14) || !away(x, y, L.RIVER_JETTY[0], 9)) continue;
      }
      out.push([X(x), h, Z(y), size, turn]);
    }
    return out;
  }
  const w = { main, home, sample, ground, surface, safeGround, waterLevel, boxes, solids, decks, waters, plane, ladder, bits, scatter, wrecks, sites, roofs, signs, posters, bushes, bridge };
  w.stream = STREAM.map(([x, y, level, half]) => [X(x), level + 0.12, Z(y), half]);
  for (let i = 1; i < w.stream.length; i++) { // the land is in 4 m squares, so at a steep step it can stand above the water: lift the water over it
    const a = w.stream[i - 1], b = w.stream[i]; let lift = 0;
    for (let t = 0; t <= 1; t += 0.1) for (let k = -0.7; k < 0.71; k += 0.1) lift = Math.max(lift, ground(a[0] + (b[0] - a[0]) * t + a[3] * k, a[2] + (b[2] - a[2]) * t) + 0.25 - a[1] - (b[1] - a[1]) * t);
    a[1] += lift; b[1] += lift;
  }
  dress(w, { box, block, turned });
  const beach = list => list.map(([x, y, s]) => { const [a, b] = L.homeAt(x, y), wx = X(a), wz = Z(b); return [wx, ground(wx, wz), wz, s, x]; });
  w.plant = (count = 2300) => [...scatter(count, 7, 10, true).filter(open), ...beach(L.BEACH_TREES)]; w.strew = (count = 700) => [...scatter(count, 99, 3, false).filter(open).map(([x, h, z, s, turn]) => [x, h, z, s < 1.17 ? 0.4 + (s - 0.75) * 0.85 : 1.5 + (s - 1.17) * 2.5, turn]), ...beach(L.BEACH_ROCKS)];
  const walk = [[708, 208], [740, 225], [802, 240]].map(([x, y]) => L.homeAt(x, y)), open = ([x, , z]) => pathDist(U(x), V(z), walk) > 4; // from the Plane to the crate
  // Rocks are either small, for the Jeep to bounce over, or clearly large. Nothing in between.
  w.trees = w.plant(); w.rocks = w.strew();
  return w;
}
