// Building blocks for an island: boxes, walls, houses and jetties, given in map metres. No three.js.
import { lerp } from './maths.js';

export const X = x => x - 500, Z = y => y - 650, U = wx => wx + 500, V = wz => wz + 650;
const TIMBER = 0x9c7b52, POST = 0x7a6040;

export function makeTools({ ground, boxes, solids, decks, roofs, sites }) {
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
  return { box, block, turned, building, deck, piles };
}
