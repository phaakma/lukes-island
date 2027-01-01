// What stands in and around the buildings, and the beach by the river mouth. No three.js.
// w.spots holds the places the game needs: [X, height, Z].
import * as L from './layout.js';
import { X, Z } from './world.js';

const WOOD = 0x9c7b52, DARKWOOD = 0x6e5138, OLIVE = 0x5f6b45, KHAKI = 0xb3a274, STEEL = 0x6c7274, DARK = 0x35383a, CANVAS = 0xc9bb93, RED = 0xb3261e, CREAM = 0xf0e6cc, SAND = 0xc2ab7a, BAMBOO = 0xd6b061, THATCH = 0xc79f52, PINK = 0xf27a9b, AQUA = 0x43b8b0;
export const PANEL = { x: 3.6, z: -4.26, sockets: [-1.8, -1.25, -0.7], levers: [0.7, 1.25, 1.8], fuses: [-0.25, 0, 0.25] }; // measured from the middle of the Outpost store; the rest from the middle of the panel
const YELLOW = 0xd6a02c, PLAIN = { solid: false };

// Furniture, made from boxes by any `put(x, up, z, width, height, depth, colour, options)`.
export function kit(put) {
  return {
    table(dx, dz, ww, d, turn = 0, h = 0.8) { put(dx, h - 0.08, dz, ww, 0.08, d, WOOD, { turn }); put(dx, 0, dz, ww * 0.86, h - 0.08, d * 0.7, DARKWOOD, { turn }); },
    crate(dx, dz, s, up = 0, turn = 0, col = OLIVE) { put(dx, up, dz, s, s * 0.8, s, col, { turn }); put(dx, up + s * 0.8, dz, s * 1.05, 0.05, s * 1.05, DARKWOOD, { turn, solid: false }); put(dx, up + s * 0.35, dz, s * 1.03, 0.08, s * 1.03, DARKWOOD, { turn, solid: false }); },
    drum(dx, dz, col = RED) { put(dx, 0, dz, 0.62, 0.95, 0.62, col, { shape: 'y' }); for (const u of [0.3, 0.62]) put(dx, u, dz, 0.66, 0.04, 0.66, col, { shape: 'y', solid: false }); },
    bunk(dx, dz, turn = 0) { for (const u of [0.35, 1.3]) { put(dx, u, dz, 0.9, 0.1, 2, DARKWOOD, { turn, solid: u < 1 }); put(dx, u + 0.1, dz, 0.84, 0.14, 1.9, KHAKI, { turn, solid: false }); } for (const [a, b] of [[-0.42, -0.95], [0.42, -0.95], [-0.42, 0.95], [0.42, 0.95]]) put(dx + (turn ? b : a), 0, dz + (turn ? a : b), 0.07, 1.8, 0.07, DARK, PLAIN); },
    locker(dx, dz, turn = 0, col = 0x7c8a78) { put(dx, 0, dz, 0.6, 1.8, 0.5, col, { turn }); for (const u of [1.35, 1.45, 1.55]) put(dx, u, dz, 0.3, 0.03, 0.53, DARK, { turn, solid: false }); },
    shelf(dx, dz, ww, turn = 0) { for (const u of [0.3, 0.95, 1.6]) put(dx, u, dz, ww, 0.06, 0.45, WOOD, { turn, solid: u < 0.5 }); for (const u of [0.36, 1.01]) for (let i = 0; i < ww / 0.45 - 1; i++) { const a = -ww / 2 + 0.35 + i * 0.45, c = Math.cos(turn), s = Math.sin(turn); if ((i * 7 + u * 10 | 0) % 4) put(dx + a * c, u, dz - a * s, 0.22, 0.2 + (i % 3) * 0.07, 0.22, [KHAKI, OLIVE, STEEL, 0xa8583c][i % 4], { shape: i % 2 ? 'y' : undefined, solid: false }); } },
  };
}

// Bits of engine to leave lying about. They are flat enough to step over, so nothing trips on them.
const scrap = put => ({
  barrel(x, z, up = 0) { put(x, up, z, 0.28, 0.44, 0.28, STEEL, { shape: 'y', solid: false }); for (let i = 0; i < 5; i++) put(x, up + 0.05 + i * 0.075, z, 0.42, 0.025, 0.42, 0x8f979a, { shape: 'y', solid: false }); },
  gear(x, z, up = 0, s = 1) { for (let i = 0; i < 4; i++) put(x, up + 0.01, z, 0.62 * s, 0.05, 0.1 * s, DARK, { turn: i * 0.785, solid: false }); put(x, up, z, 0.5 * s, 0.07, 0.5 * s, DARK, { shape: 'y', solid: false }); put(x, up, z, 0.16 * s, 0.14, 0.16 * s, YELLOW, { shape: 'y', solid: false }); },
  piston(x, z, turn = 0, up = 0) { put(x, up, z, 0.22, 0.2, 0.22, 0xa9b0b2, { shape: 'y', solid: false }); put(x, up + 0.05, z, 0.23, 0.02, 0.23, DARK, { shape: 'y', solid: false }); put(x + Math.sin(turn) * 0.26, up + 0.03, z + Math.cos(turn) * 0.26, 0.07, 0.05, 0.4, STEEL, { turn, solid: false }); },
  shaft(x, z, turn = 0, up = 0) { put(x, up + 0.1, z, 1.3, 0.07, 0.07, 0xa9b0b2, { turn, solid: false }); for (let i = 0; i < 5; i++) { const d = -0.5 + i * 0.25; put(x + Math.cos(turn) * d, up + (i % 2) * 0.08, z - Math.sin(turn) * d, 0.06, 0.2, 0.17, STEEL, { turn, solid: false }); } },
  tyre(x, z, up = 0) { put(x, up, z, 0.82, 0.21, 0.82, 0x232526, { shape: 'y', solid: up < 0.1 }); put(x, up + 0.005, z, 0.36, 0.22, 0.36, STEEL, { shape: 'y', solid: false }); },
  tools(x, z, turn = 0, up = 0) { put(x, up, z, 0.55, 0.2, 0.26, RED, { turn, solid: false }); put(x, up + 0.2, z, 0.4, 0.05, 0.04, DARK, { turn, solid: false }); put(x + 0.5, up, z + 0.2, 0.34, 0.025, 0.05, 0xa9b0b2, { turn: turn + 0.7, solid: false }); put(x + 0.45, up, z - 0.15, 0.26, 0.025, 0.04, 0xa9b0b2, { turn: turn - 0.5, solid: false }); },
  oil(x, z, s = 1) { put(x, 0, z, s, 0.012, s * 0.8, 0x2a2724, { shape: 'y', solid: false }); put(x + s * 0.4, 0, z + s * 0.2, s * 0.4, 0.011, s * 0.4, 0x2a2724, { shape: 'y', solid: false }); },
  blade(x, z, turn = 0, up = 0) { put(x, up, z, 2, 0.05, 0.2, WOOD, { turn, solid: false }); put(x, up, z, 0.24, 0.12, 0.24, STEEL, { shape: 'y', solid: false }); for (const s of [-1, 1]) put(x + Math.cos(turn) * s * 0.92, up + 0.002, z - Math.sin(turn) * s * 0.92, 0.18, 0.052, 0.205, YELLOW, { turn, solid: false }); },
});

export function dress(w, { box, block, turned }) {
  const S = w.spots = {}, { office, workshop, quarters, store, hangar, hangar2, airhut, boatshed } = w.sites;
  // Put a box at a place measured from the middle of a building, standing on its floor.
  const inside = site => {
    const put = (dx, up, dz, ww, h, d, col, o = {}) => { const [a, b] = site.at(dx, dz); return box(a, site.floor + up + h / 2, b, ww, h, d, site.rot + (o.turn || 0), col, o); };
    const spot = (dx, up, dz) => { const [a, b] = site.at(dx, dz); return [a, site.floor + up, b]; };
    const sign = (text, dx, up, dz, turn, ww, h, style = 'stencil') => { const [x, y, z] = spot(dx, up, dz); w.signs.push({ text, x, y, z, yaw: site.rot + turn, w: ww, h, style }); };
    const poster = (style, text, dx, up, dz, turn, ww, h) => { const [x, y, z] = spot(dx, up, dz), a = site.rot + turn; put(dx, up - h / 2 - 0.04, dz, ww + 0.08, h + 0.08, 0.03, DARKWOOD, { turn, solid: false }); w.posters.push({ text, x: x + Math.sin(a) * 0.02, y, z: z + Math.cos(a) * 0.02, yaw: a, w: ww, h, style }); };
    return { put, spot, sign, poster, ...scrap(put),
      ...kit(put),
    };
  };

  // ---- Outpost buildings ----
  { const o = inside(office); // guard office
    o.table(-3.5, 2.6, 2.4, 1.1); o.put(-3.5, 0, 3.7, 0.5, 0.5, 0.5, DARKWOOD); o.put(-4.2, 0.8, 2.6, 0.35, 0.22, 0.3, DARK, PLAIN); o.put(-2.8, 0.8, 2.6, 0.5, 0.04, 0.36, CREAM, PLAIN);
    o.shelf(4, 4.4, 3); o.locker(-5.9, -2.5, Math.PI / 2); o.locker(-5.9, -1.8, Math.PI / 2);
    o.put(6.18, 1.35, 0, 0.06, 0.7, 1.4, DARKWOOD, PLAIN); // key board
    for (const k of [-0.5, -0.25, 0.25, 0.5]) o.put(6.12, 1.75, k, 0.04, 0.04, 0.04, STEEL, PLAIN);
    S.key = o.spot(6.05, 1.55, 0); o.sign('GUARD OFFICE', 2.6, 2.3, -5.17, Math.PI, 2, 0.4); o.sign('KEYS. PUT THEM BACK.', 6.16, 2.3, 0, -Math.PI / 2, 1.6, 0.22);
    o.crate(4.6, -3.6, 0.9); }
  { const o = inside(workshop);
    o.table(0, 4, 5, 1); o.put(-1.6, 0.8, 4, 0.35, 0.3, 0.35, STEEL, PLAIN); o.put(1.9, 0.8, 4.1, 0.6, 0.08, 0.2, RED, PLAIN);
    S.radiator = o.spot(0.4, 0.8, 4); o.drum(-4, 3.6); o.drum(-4, 2.8, 0x3f6f8a); o.shelf(4.4, 0.5, 4, Math.PI / 2); o.crate(-4, -3, 1);
    o.put(-4.5, 1.2, 0, 0.05, 1.1, 2, DARKWOOD, PLAIN); for (let i = 0; i < 5; i++) o.put(-4.45, 1.4, -0.7 + i * 0.35, 0.05, 0.3 + (i % 3) * 0.12, 0.07, STEEL, PLAIN);
    o.sign('WORKSHOP', 2.4, 2.3, -5.17, Math.PI, 1.6, 0.4); }
  { const o = inside(quarters); // where the soldiers slept
    for (const dz of [-3, -0.2, 2.8]) { o.bunk(-4.5, dz); if (dz > -1) o.bunk(4.5, dz); }
    o.locker(-1.4, 4.5); o.locker(-0.7, 4.5); o.locker(0, 4.5); o.table(0.4, 1, 1.4, 0.9); o.crate(1.5, 1.6, 0.5); o.crate(-0.7, 0.4, 0.5);
    S.circuit2 = [...o.spot(0.7, 0.8, 0.9), quarters.rot + 2.9]; { const [a, b] = quarters.at(0.05, 1.15); box(a, quarters.floor + 0.86, b, 0.1, 0.12, 0.1, 0, CREAM, { shape: 'y', solid: false }); } // somebody has been using it as a tea tray
    S.poem = o.spot(4.0, 0.02, 2.4); o.put(4.0, 0, 2.4, 0.3, 0.16, 0.22, RED, PLAIN); o.sign('SLEEPING QUARTERS', 2.9, 2.3, -5.17, Math.PI, 2, 0.4); }
  { const o = inside(store);
    o.crate(-4.6, 2.8, 1.3); o.crate(-3.1, 3.1, 1.1); o.crate(-4.4, 2.9, 0.9, 1.1, 0.3); o.shelf(1, 4.0, 5); o.crate(5.2, 3.2, 1); o.crate(5.3, -0.4, 1.2); o.crate(5.2, -0.3, 0.8, 1, 0.4); o.drum(-5.8, -1, OLIVE); o.drum(-5.8, -0.2, OLIVE);
    S.hatchStore = o.spot(3.6, 0, 1.9); o.put(3.6, -0.04, 1.9, 1.1, 0.08, 1.1, STEEL, PLAIN); o.put(3.6, 0.04, 2.3, 0.4, 0.05, 0.08, DARK, PLAIN);
    { const { x, z, sockets, levers } = PANEL, back = z - 0.03, yellow = 0xe3b23c; o.put(x, 0.72, back, 4.4, 2.0, 0.06, STEEL, PLAIN); for (const u of [0.7, 2.7]) o.put(x, u, back + 0.02, 4.46, 0.05, 0.08, DARK, PLAIN); for (const s of [-2.2, 2.2]) o.put(x + s, 0.7, back + 0.02, 0.05, 2.05, 0.08, DARK, PLAIN); // the panel
      for (const s of sockets) o.put(x + s, 0.86, z, 0.46, 0.44, 0.04, DARK, PLAIN); for (const s of levers) o.put(x + s, 0.78, z, 0.2, 0.58, 0.05, DARK, PLAIN); o.put(x, 0, back + 0.02, 0.11, 0.75, 0.11, yellow, { shape: 'y', solid: false });
      S.circuit1 = [...o.spot(2.0, 0, -2.2), store.rot + 0.5]; }
    o.sign('STORE', 2.6, 2.3, -4.67, Math.PI, 1.1, 0.4); }
  { // timber stack, by the road beside the workshop
    const [x, z, r] = [X(385), Z(850), 0.5], f = w.ground(x, z);
    S.planks = [x, f + 0.3, z]; for (const s of [-1.3, 1.3]) box(x + Math.sin(r) * s, f + 0.1, z + Math.cos(r) * s, 1.8, 0.2, 0.2, r, DARKWOOD, PLAIN); S.planksTurn = r; }
  { // flagpole and sandbags in the middle of the Outpost
    const x = X(349), z = Z(884), f = w.ground(x, z); box(x, f + 4, z, 0.12, 8, 0.12, 0, CREAM, { shape: 'y' }); box(x + 0.8, f + 7.3, z, 1.5, 0.9, 0.04, 0, OLIVE, PLAIN);
    for (let i = 0; i < 9; i++) { const a = i / 9 * 5 + 0.6; for (const u of [0.14, 0.4]) box(x + Math.cos(a + u) * 1.8, f + u, z + Math.sin(a + u) * 1.8, 0.75, 0.26, 0.4, -a - u + Math.PI / 2, SAND, { solid: u < 0.2 }); } }

  // ---- the two bunkers: a gun at each slit ----
  S.guns = L.BUNKERS.map(([x, y]) => { const f = w.ground(X(x), Z(y)); for (const s of [-1.1, 1.1]) for (const u of [0.13, 0.38]) block(x - 2.45, x - 2.05, y + s - 0.45, y + s + 0.45, f + u - 0.12, f + u + 0.12, SAND, PLAIN); block(x - 0.4, x + 0.4, y + 1.6, y + 2.05, f, f + 0.45, OLIVE); return { x: X(x - 2.1), y: f + 1.35, z: Z(y), floor: f }; });
  { const [x, y] = L.BUNKERS[1], f = w.ground(X(x), Z(y)); // pipes and, tucked behind the way in, a lever
    S.lever = [X(x + 2.42), f + 1.3, Z(y + 1.5)]; block(x + 2.3, x + 2.5, y + 1.85, y + 1.97, f, f + 2.4, STEEL, PLAIN); block(x + 2.36, x + 2.5, y + 1.0, y + 1.1, f, f + 2.4, STEEL, PLAIN); block(x + 1.4, x + 2.48, y + 2.0, y + 2.1, f + 2.1, f + 2.2, STEEL, PLAIN); }
  { const [x, y] = L.BUNKERS[0], f = w.ground(X(x), Z(y)); S.hatchBunker = [X(x + 1.3), f + 0.02, Z(y - 1.35)]; block(x + 0.8, x + 1.8, y - 1.85, y - 0.85, f - 0.1, f + 0.05, STEEL, PLAIN); block(x + 1.1, x + 1.5, y - 1.1, y - 1.02, f + 0.05, f + 0.1, DARK, PLAIN); }

  // ---- Bridge: a sign at each end, and a low steel door under the west end ----
  { const [a, b] = L.BRIDGE, n = Math.hypot(b[0] - a[0], b[1] - a[1]), rot = Math.atan2(b[0] - a[0], b[1] - a[1]);
    const at = (along, side) => [X(a[0] + (b[0] - a[0]) / n * along - (b[1] - a[1]) / n * side), Z(a[1] + (b[1] - a[1]) / n * along + (b[0] - a[0]) / n * side)];
    S.bridgeSigns = [[-1.5, 3.2, rot + Math.PI], [n + 1.5, -3.2, rot]].map(([al, s, yaw]) => { const [x, z] = at(al, s), f = w.ground(x, z); box(x, f + 0.9, z, 0.12, 1.8, 0.12, rot, DARKWOOD); box(x, f + 1.65, z, 2.1, 1.1, 0.08, rot, 0xe9b824, PLAIN); w.signs.push({ text: 'NO VEHICLE ACCESS\nAwaiting repairs', x: x + Math.sin(yaw) * 0.05, y: f + 1.65, z: z + Math.cos(yaw) * 0.05, yaw, w: 2.1, h: 1.1, style: 'warning' }); return [x, f + 1.2, z]; });
    const rail = (t0, t1, side) => { const m = at((t0 + t1) / 2 * n, side); box(m[0], 4.2, m[1], 0.1, 0.12, (t1 - t0) * n, rot, WOOD, PLAIN); for (let t = t0 * n; t <= t1 * n + 0.1; t += 3) { const q = at(t, side); box(q[0], 3.8, q[1], 0.14, 1, 0.14, rot, DARKWOOD, PLAIN); } };
    for (const s of [-2.2, 2.2]) { rail(0, 0.41, s); rail(0.59, 1, s); }
    S.bridgeEnds = [at(n * 0.4, 0), at(n * 0.6, 0)].map(([x, z]) => [x, 3.4, z]);
    const [px, pz] = at(8.6, 0); box(px, 1.35, pz, 4.2, 3.1, 1.4, rot, 0x9a978a); const [dx, dz] = at(9.32, 0); box(dx, 1.45, dz, 1.2, 1.7, 0.08, rot, 0x5d6a52, PLAIN); const [hx, hz] = at(9.4, 0.4); box(hx, 1.45, hz, 0.08, 0.3, 0.1, rot, DARK, PLAIN);
    S.hatchBridge = [dx, 1.3, dz]; S.bridgeBank = at(11.6, 0);
    for (const [al, s, k] of [[10.6, -3.1, 1.1], [9.2, -3.4, 1.3], [7.4, -3.6, 1.2], [11.6, -3.6, 0.8], [10.8, 3.1, 1.1], [9.3, 3.3, 1.35], [7.5, 3.6, 1.1], [11.8, 3.5, 0.75], [10.9, -1.5, 0.55], [10.8, 1.6, 0.6], [5.6, 3.9, 0.9], [5.4, -3.9, 1]]) { const [x, z] = at(al, s); w.bushes.push([x, w.ground(x, z), z, k, al * 3 + s]); } }

  { // beside the ladder on the Mountain: the way round for anything with wheels and no sense
    const x = X(424.5), z = Z(309.5), f = w.ground(x, z), r = 0.45; for (const s of [-0.7, 0.7]) box(x + Math.cos(r) * s, f + 0.8, z - Math.sin(r) * s, 0.09, 1.7, 0.09, r, DARKWOOD, PLAIN); box(x, f + 1.4, z, 1.8, 0.7, 0.05, r, DARKWOOD, PLAIN); w.signs.push({ text: '\u2190 BIKES\nHold on tight', x: x + Math.sin(r) * 0.03, y: f + 1.4, z: z + Math.cos(r) * 0.03, yaw: r, w: 1.7, h: 0.6, style: 'stencil' }); }

  // ---- Airfield ----
  { const o = inside(hangar); // the engine's hangar
    o.put(-4, 0, 3, 1.6, 0.12, 1.8, STEEL); for (const s of [-0.7, 0.7]) o.put(-4 + s, 0, 3, 0.1, 1.1, 0.1, STEEL, PLAIN); o.put(-4, 0.75, 3, 1.5, 0.1, 0.4, STEEL, PLAIN);
    S.engine = o.spot(-4, 0.85, 3); for (const s of [-1.6, 1.6]) o.put(-4 + s, 0, 4.4, 0.16, 3.4, 0.16, 0xd6a02c); o.put(-4, 3.4, 4.4, 3.5, 0.18, 0.2, 0xd6a02c, PLAIN);
    o.table(4, 12.6, 5, 1.1); S.log = o.spot(5, 0.82, 12.5); o.put(5, 0.8, 12.5, 0.5, 0.06, 0.36, 0x7a2f26, PLAIN);
    o.table(13, 12.6, 5, 1.1); S.plug = o.spot(12.2, 0.8, 12.5); o.put(14, 0.8, 12.6, 0.5, 0.25, 0.3, STEEL, PLAIN); S.diamond1 = o.spot(12.7, 0.06, 11.85);
    for (let i = 0; i < 4; i++) o.drum(-14.5 + i * 0.8, 12.6, i % 2 ? RED : 0x3f6f8a); o.crate(-15, 4, 1.5); o.crate(-15, 6, 1.3); o.crate(-14.9, 5, 1, 1.2, 0.3); o.sign('HANGAR 1', 0, 9.5, -14.17, Math.PI, 7, 1.4); o.sign('ENGINE SHOP', -4, 3.85, 4.28, Math.PI, 2.2, 0.4);
    // the walls
    const B = 13.79, E = 16.8, P = Math.PI, H = P / 2;
    o.poster('chalk', 'PARTS TO ORDER\n~Propeller, 1. Pointy sort\n~Spark plugs, 1 box\nWing, left\n~Wing, right. WRONG SIZE. Send back\nSpanner, left-handed (Finch says)\n~Tea\nMore tea\nMotorbike wheels, engine, key.\n   WHO KEEPS TAKING THEM?', 4, 2.75, B, P, 3.9, 2.8);
    o.poster('motor', 'ENGINE, LARGE, NOISY.  Sheet 1 of 1', -4, 3.1, B, P, 3.6, 2.4); o.poster('seaplane', 'SEAPLANE, SIDE.  The other side is the same', -9.4, 3.1, B, P, 3.6, 2.4); o.poster('island', 'THE ISLAND', 13, 2.9, B, P, 2.2, 2.9);
    o.poster('trainer', 'TRAINER, FROM ABOVE.  As seen by gulls', E, 2.7, 1, -H, 3.6, 2.4); o.poster('flights', 'LANDINGS THIS YEAR', E, 2.6, 6.6, -H, 2.2, 2.9);
    o.poster('roster', 'WHO MANS THE OUTPOST\nDay|Who|Doing what\nMON|Finch|Guns\nTUE|Finch|Guns, again\nWED|Finch|Washing up\nTHU|Finch|Says it is not fair\nFRI|The Colonel|Moustache drill\nSAT|Finch|Looking for the Colonel\nSUN|Sgt. Shelldon|Asleep', -E, 2.35, -1.6, H, 2.9, 2.1); o.put(-16.76, 1.17, -0.2, 0.05, 0.05, 0.07, STEEL, PLAIN); S.bikekey = [...o.spot(-16.66, 1.0, -0.2), hangar.rot + H]; o.sign('RETURN THE KEY TO THIS NAIL', -E + 0.02, 0.8, -0.2, H, 1.1, 0.13);
    // stores, and something behind them
    o.crate(13.4, -10.5, 1.45, 0, 0.12); o.crate(15.1, -10.1, 1.35, 0, -0.1); o.crate(13.7, -10.4, 0.95, 1.21, 0.4, KHAKI); o.crate(15.3, -10.2, 0.8, 1.13, -0.2); S.wheels = [...o.spot(15.3, 0, -12.4), 0.6];
    o.shelf(16.35, -4.6, 5, H); o.crate(15.7, -0.6, 1.1, 0, 0.2, KHAKI); o.crate(15.5, 3.4, 1.2); o.crate(15.6, 4.7, 0.9, 0, 0.3, KHAKI); o.drum(-15.9, -4.4); o.drum(-15.9, -5.3, 0x3f6f8a); o.drum(-15.1, -4.9, OLIVE); o.crate(-15.4, -8.4, 1.4, 0, 0.1); o.crate(-15.6, -10, 1.2, 0, -0.2, KHAKI); o.crate(-15.4, -8.5, 0.9, 1.17, 0.5); for (let i = 0; i < 4; i++) o.tyre(-14.9 + (i % 2) * 0.06, -12.2, i * 0.21); o.tyre(-13.8, -12.6);
    o.crate(9.6, -2.2, 1.3, 0, 0.3, KHAKI); o.crate(11, -2.6, 1.1, 0, -0.2); o.crate(10.2, -2.4, 0.9, 1.1, 0.7); o.drum(9.9, -3.7); o.drum(10.7, -3.9, 0x3f6f8a); // in the middle of the floor, where nobody has finished unpacking
    // bits of engine
    o.barrel(-6.6, 2.4); o.barrel(-7.1, 3.1); o.barrel(-6.3, 3.6); o.gear(-2.2, 1.2); o.gear(-1.7, 1.7, 0, 0.7); o.piston(-5.5, 1.1, 0.5); o.piston(-6.0, 0.8, 2); o.shaft(-1.5, 3.4, 0.4); o.tools(-2.4, 4.9, 0.3); o.oil(-4.2, 1.5, 1.5); o.oil(1.2, 6.5, 0.9); o.blade(-8.4, 12.9, 0.05); o.put(-8.6, 0, 11.6, 3.4, 0.75, 0.9, DARKWOOD); o.barrel(-9.8, 11.6, 0.75); o.gear(-9.0, 11.5, 0.75); o.piston(-8.3, 11.7, 1.2, 0.75); o.tools(-7.5, 11.6, 0, 0.75); o.gear(2.2, 12.5, 0.8, 0.7); o.piston(6, 12.4, 2.2, 0.8); o.tools(10.9, 12.6, 0, 0.8); o.barrel(7.8, 12.9); o.barrel(8.3, 12.5); o.gear(9.1, 12.7, 0, 1.2); o.shaft(8.4, 11.5, -0.2); }
  { const o = inside(hangar2);
    for (let i = 0; i < 6; i++) o.locker(-16.4, 5 + i * 0.7, Math.PI / 2); S.diamond2 = o.spot(-15.9, 1.1, 7.8); o.put(-16.0, 0, 7.45, 0.04, 1.7, 0.5, 0x7c8a78, { turn: 0.5, solid: false });
    o.table(0, 12.6, 6, 1.1); o.shelf(9, 13.2, 6); o.drum(15, 12.5); o.drum(15.2, 11.6, 0x3f6f8a); o.crate(14.8, 2, 1.6); o.crate(14.6, 4, 1.2); o.crate(14.9, 3, 1.1, 1.3, 0.5);
    // half-built trainer on trestles, so the hangar is not empty
    for (const dz of [-3, 1.5]) { o.put(2, 0, dz, 2.4, 0.9, 0.16, DARKWOOD); } o.put(2, 0.9, -0.8, 0.14, 0.14, 7, WOOD, PLAIN); o.put(3, 0.9, -0.8, 0.14, 0.14, 7, WOOD, PLAIN); for (let i = 0; i < 7; i++) { const r = 1.2 - Math.abs(i - 2) * 0.13; o.put(2.5, 0.95, -3.8 + i, r, 0.08, 0.08, WOOD, PLAIN); o.put(2.5, 0.95 + r, -3.8 + i, r, 0.08, 0.08, WOOD, PLAIN); for (const s of [-r / 2, r / 2]) o.put(2.5 + s, 0.95, -3.8 + i, 0.08, r, 0.08, WOOD, PLAIN); }
    o.sign('HANGAR 2', 0, 9.5, -14.17, Math.PI, 7, 1.4);
    const B = 13.79, E = 16.8, P = Math.PI, H = P / 2;
    o.poster('trainer', 'TRAINER, FROM ABOVE.  As seen by gulls', 0, 3.1, B, P, 4.2, 2.8); o.poster('island', 'MAP, IN CASE OF GETTING LOST', -5.2, 2.7, B, P, 2.3, 3.1); o.poster('motor', 'ENGINE, LARGE, NOISY.  Sheet 1 of 1', 9, 3.6, B, P, 3.6, 2.4);
    o.poster('chalk', 'TRAINER: STILL TO DO\n~Find some wood\n~Ribs\nSkin\nEngine\n~Ask Finch where the engine is\nAsk Finch AGAIN\nWings (two, matching)\n~Lunch', -E, 2.6, -0.4, H, 3.4, 2.5); o.poster('seaplane', 'SEAPLANE, SIDE.  The other side is the same', E, 2.8, -3, -H, 3.9, 2.6); o.poster('roster', 'WHOSE TURN TO SWEEP\nDay|Who|Swept?\nMON|Finch|Yes\nTUE|Cook|Said he did\nWED|Finch|Yes\nTHU|The Colonel|HA HA\nFRI|Finch|Lost the broom', E, 2.5, 8.6, -H, 2.6, 1.8);
    // the back corner, where nobody has swept
    o.crate(-7.9, 12.6, 1.3, 0, 0.1); o.crate(-8.1, 12.7, 0.8, 1.09, 0.5, KHAKI); o.drum(-13.2, 12.8, 0x3f6f8a); o.drum(-14, 12.6, OLIVE); o.crate(-15.6, 11.6, 1.5, 0, 0.1); o.crate(-15.5, 11.7, 1, 1.25, 0.4, KHAKI);
    o.crate(-15.6, -4.6, 1.5); o.crate(-15.4, -6.3, 1.2, 0, 0.3, KHAKI); o.crate(-15.6, -4.7, 0.9, 1.25, 0.4); for (let i = 0; i < 3; i++) o.tyre(-15.2, -9 + (i % 2) * 0.05, i * 0.21); o.tyre(-14.2, -9.5); o.drum(-15.9, -11.4); o.drum(-15.1, -11.8, 0x3f6f8a); o.shelf(16.35, -4, 5, H); o.table(5.5, 5.2, 2.6, 1.1, 0.2);
    // a heap of engine bits, and one that is not like the others
    o.crate(15.5, -8.6, 1.2, 0, 0.2); o.oil(13.6, -10.6, 1.7); o.barrel(12.9, -9.9); o.barrel(13.4, -9.3); o.barrel(14.9, -10); o.gear(13.1, -10.9, 0, 1.2); o.gear(15.6, -10.8); o.shaft(14.2, -9.7, 0.9); o.piston(12.7, -11.6, 0.4); o.piston(13.9, -12.3, 2.4); o.barrel(15.8, -12.1); o.barrel(15.2, -12.7); S.bikemotor = [...o.spot(14.6, 0, -11.4), 0.9];
    o.gear(-1.9, 12.5, 0.8); o.piston(-1.2, 12.7, 1, 0.8); o.barrel(1.3, 12.7, 0.8); o.tools(5.2, 5.2, 0.2, 0.8); o.gear(6.2, 5.0, 0.8, 0.7); o.barrel(4.6, 1.2); o.barrel(5.0, 0.6); o.piston(0.2, 1.6, 0.9); o.piston(0.5, -3.2, 2.7); o.tools(4.4, -2.6, 0.8); o.shaft(4.8, -0.8, 1.3); o.blade(0.6, -5.6, 0.5); o.oil(4.2, 2.2, 1.1); o.gear(-6.6, 11.2); o.gear(-6.1, 10.7, 0, 0.7); }
  { const o = inside(airhut);
    o.table(-2.2, 2.4, 2.6, 1); o.put(-2.9, 0.8, 2.6, 0.7, 0.45, 0.4, DARK, PLAIN); for (const d of [-3.1, -2.7]) o.put(d, 0.95, 2.38, 0.12, 0.12, 0.04, CREAM, PLAIN);
    o.shelf(2.6, 2.9, 2.6); o.crate(3.4, -1.4, 0.7); S.battery = o.spot(3.4, 0.62, -1.4); o.sign('RADIO AND STORES', 2.6, 2.3, -3.67, Math.PI, 1.9, 0.4); }
  { const o = inside(boatshed);
    S.fuel = o.spot(2.8, 0, 1.6); o.shelf(-1.5, 2.5, 3); o.drum(-3.3, 1.4, OLIVE); o.put(-3.6, 1.8, -0.5, 0.06, 0.12, 2.6, WOOD, PLAIN); o.put(-3.6, 1.5, -0.5, 0.06, 0.12, 2.6, WOOD, PLAIN); o.sign('BOATS', -2.7, 2.6, -3.17, Math.PI, 1.3, 0.4); }
  { // windsock, fuel drums and a control tower of sorts by the runway
    const at = (x, y) => [X(x), w.ground(X(x), Z(y)), Z(y)]; let [x, f, z] = at(700, 622); box(x, f + 3, z, 0.12, 6, 0.12, 0, CREAM, { shape: 'y' }); box(x + 1.1, f + 5.7, z, 2, 0.5, 0.5, 0, 0xe8662c, PLAIN); box(x + 0.6, f + 5.7, z, 0.4, 0.52, 0.52, 0, CREAM, PLAIN);
    [x, f, z] = at(662, 625); for (let i = 0; i < 5; i++) box(x + i % 3 * 0.75, f + 0.48, z + (i / 3 | 0) * 0.8, 0.62, 0.95, 0.62, 0, i % 2 ? RED : OLIVE, { shape: 'y' }); }

  // ---- Jetty: hand crane, on a concrete block that stands on the sea bed ----
  { const [x, z] = [X(L.CRANE[0]), Z(L.CRANE[1])], f = 1.25, [a, b] = L.LONG_JETTY, rot = Math.atan2(b[0] - a[0], b[1] - a[1]), [hx, hz] = turned(x, z, rot)(0, 0.3); S.crane = [x, f + 1, z];
    box(x, f - 3.01, z, 2.2, 6, 2.4, rot, 0xa3a49c); w.decks.push({ cx: x, cz: z, w: 2.2, d: 2.4, rot, top: f, bit: null });
    box(x, f + 1.85, z, 0.3, 3.7, 0.3, rot, STEEL); box(x, f + 0.1, z, 1, 0.2, 1, rot, DARK, PLAIN); box(hx, f + 0.9, hz, 0.4, 0.4, 0.3, rot, YELLOW, PLAIN);
    // the arm reaches out over the water, away from the deck. Each part: how far out and how high its two ends are, and how thick it is
    const arm = turned(x, z, rot - Math.PI / 2), bar = (o0, h0, o1, h1, thick, col, extra) => { const [px, pz] = arm(0, (o0 + o1) / 2); box(px, f + (h0 + h1) / 2, pz, thick, thick, Math.hypot(o1 - o0, h1 - h0), rot - Math.PI / 2, col, { solid: false, tilt: -Math.atan2(h1 - h0, o1 - o0), ...extra }); };
    const hang = (o, low, high, thick, deep, col, extra) => { const [px, pz] = arm(0, o); box(px, f + (low + high) / 2, pz, thick, high - low, deep, rot - Math.PI / 2, col, { solid: false, ...extra }); };
    bar(-1.1, 3.25, 3.3, 4.15, 0.22, YELLOW); bar(0.1, 2.1, 1.6, 3.75, 0.14, YELLOW); hang(-0.95, 2.75, 3.4, 0.6, 0.5, DARK); hang(3.1, 3.85, 4.2, 0.12, 0.34, DARK);
    hang(3.1, 2.3, 3.9, 0.05, 0.05, DARK, { shape: 'y' }); hang(3.1, 2.02, 2.34, 0.2, 0.26, YELLOW); // cable and pulley block
    hang(3.1, 1.72, 2.04, 0.08, 0.08, STEEL); hang(3.0, 1.66, 1.74, 0.08, 0.28, STEEL); hang(2.88, 1.66, 1.9, 0.08, 0.08, STEEL); } // hook
  // sandbags of the Wreck guns: one old gun on the Hill too, facing the sea
  // ---- Home Island: food in the crate ----
  { const [x, y, out] = L.HATCH_HOME, a = X(x) + Math.cos(out) * 1.3, b = Z(y) + Math.sin(out) * 1.3; S.hatchHome = [X(x), w.ground(X(x), Z(y)) + 0.05, Z(y)]; S.homeBank = { x: a, y: w.ground(a, b), z: b, yaw: -out - Math.PI / 2 }; } // he climbs out on the open side, looking out to sea
  { const [cx, cy] = L.homeAt(806, 246); S.crate = [X(cx), w.ground(X(cx), Z(cy)) + 0.9, Z(cy)]; const x = X(cx) - 1.7, z = Z(cy) + 0.5; S.compass = [x, w.ground(x, z), z, 0.5]; }

  party(w, S, { box, turned });
}

// A beach party with nobody at it.
function party(w, S, { box, turned }) {
  const cx = X(L.PARTY.x), cz = Z(L.PARTY.y), f = w.ground(cx, cz), rot = -0.45, at = turned(cx, cz, rot), P = S.party = { x: cx, y: f, z: cz, rot, w: 13, d: 9, h: 3.1, at };
  const put = (dx, up, dz, ww, h, d, col, o = {}) => { const [a, b] = at(dx, dz); return box(a, f + up + h / 2, b, ww, h, d, rot + (o.turn || 0), col, o); };
  for (const dx of [-6.4, -2.1, 2.1, 6.4]) for (const dz of [-4.4, 4.4]) put(dx, 0, dz, 0.14, 3.1, 0.14, CREAM, { shape: 'y' });
  // tiki bar along the back, serving towards the sea
  put(0, 0, -2, 6, 1.05, 0.7, BAMBOO); for (let i = 0; i < 20; i++) put(-2.85 + i * 0.3, 0, -1.63, 0.16, 1.02, 0.1, i % 2 ? 0xc79a45 : 0xe2c27a, { shape: 'y', solid: false }); put(0, 1.05, -1.95, 6.4, 0.08, 1, DARKWOOD, PLAIN);
  for (const s of [-3, 3]) put(s, 0, -1.7, 0.16, 2.5, 0.16, 0xc79a45, { shape: 'y' });
  for (let i = 0; i < 4; i++) put(0, 2.3 + i * 0.12, -1.9, 7 - i * 0.5, 0.14, 1.7 - i * 0.35, i % 2 ? THATCH : 0xb08a40, PLAIN);
  put(0, 0, -4, 5.4, 0.9, 0.5, DARKWOOD); put(0, 1.5, -4.1, 5.4, 0.06, 0.4, WOOD, PLAIN); for (let i = 0; i < 16; i++) put(-2.5 + i * 0.33, i % 2 ? 0.9 : 1.56, -4.05, 0.11, 0.3 + (i % 3) * 0.05, 0.11, [0x3f8a4f, 0xc8742c, AQUA, RED, PINK][i % 5], { shape: 'y', solid: false });
  for (const s of [-2, -0.7, 0.7, 2]) { put(s, 0, -0.7, 0.1, 0.65, 0.1, BAMBOO, { shape: 'y', solid: false }); put(s, 0.65, -0.7, 0.46, 0.1, 0.46, PINK, { shape: 'y', solid: false }); }
  for (const [s, c] of [[-1.7, 0xf59a2c], [-0.3, PINK], [1.3, AQUA]]) { put(s, 1.13, -1.75, 0.1, 0.2, 0.1, c, { shape: 'y', solid: false }); put(s + 0.05, 1.33, -1.75, 0.22, 0.03, 0.22, CREAM, { shape: 'y', solid: false }); }
  for (const s of [-1, 0.5]) put(s, 1.13, -2.1, 0.24, 0.22, 0.24, 0x6e4a2c, { shape: 'y', solid: false }); // coconuts
  // carved heads either side
  for (const s of [-4.4, 4.4]) { put(s, 0, 3.4, 0.7, 1.7, 0.6, DARKWOOD); put(s, 1.05, 3.72, 0.5, 0.1, 0.1, 0xe8662c, PLAIN); for (const e of [-0.17, 0.17]) put(s + e, 1.25, 3.72, 0.16, 0.16, 0.08, CREAM, PLAIN); put(s, 0.45, 3.72, 0.5, 0.28, 0.08, CREAM, PLAIN); put(s, 0.8, 3.74, 0.16, 0.3, 0.14, 0x8a6040, PLAIN); }
  put(4.6, 0, -1.2, 1.2, 0.7, 0.6, DARKWOOD); put(4.6, 0.7, -1.2, 0.9, 0.45, 0.35, 0x2f8f8a, PLAIN); for (const s of [-0.25, 0.25]) put(4.6 + s, 0.78, -1.0, 0.28, 0.28, 0.06, DARK, PLAIN); // music player
  put(-4.4, 0, 0.6, 2.8, 0.1, 2.8, 0xe2c27a, PLAIN); for (let i = 0; i < 16; i++) put(-5.45 + (i % 4) * 0.7, 0.1, -0.45 + (i / 4 | 0) * 0.7, 0.68, 0.03, 0.68, [PINK, AQUA, 0xf2c14a, 0x8a6fc0][(i + (i / 4 | 0)) % 4], PLAIN); // dance floor
  const spot = (dx, up, dz) => { const [a, b] = at(dx, dz); return [a, f + up, b]; };
  S.bar = spot(0, 1.1, -1.6); S.music = spot(4.6, 0.9, -1.1); S.disco = spot(-4.4, 2.5, 0.6);
  { const [x, y, z] = spot(0, 2.05, -1.0); w.signs.push({ text: 'THE THIRSTY SEAGULL', x, y: y + 0.3, z, yaw: rot, w: 4.4, h: 0.55, style: 'party' }); }
  { const [x, y, z] = spot(0, 3.45, 4.55); w.signs.push({ text: 'EVERYONE WELCOME', x, y, z, yaw: rot, w: 5.4, h: 0.6, style: 'party' }); }
  // loungers face the sea, with umbrellas and small tables
  S.loungers = [[624, 1019], [628.5, 1018], [633, 1016.6], [637.5, 1014.6], [642, 1012.4]].map(([x, y], i) => {
    const wx = X(x), wz = Z(y), g = w.ground(wx, wz), yaw = Math.atan2(-(660 - 634), -(1045 - 1016)), q = turned(wx, wz, yaw), c = [PINK, AQUA, 0xf2c14a, 0xe8662c, 0x8a6fc0][i];
    const b = (dx, up, dz, ww, h, d, col, o = {}) => { const [a, e] = q(dx, dz); box(a, g + up + h / 2, e, ww, h, d, yaw, col, { solid: false, ...o }); };
    b(0, 0.3, -0.35, 0.75, 0.1, 1.5, c, { solid: true }); b(0, 0.42, 0.68, 0.75, 0.1, 0.9, c, { tilt: -0.65 }); for (const [a, e] of [[-0.32, -1], [0.32, -1], [-0.32, 0.5], [0.32, 0.5]]) b(a, 0, e, 0.07, 0.3, 0.07, CREAM);
    b(0, 0.62, 0.78, 0.5, 0.1, 0.25, CREAM, { tilt: -0.65 });
    if (i % 2 === 0) { b(0.95, 0, 0.5, 0.07, 2.3, 0.07, CREAM, { shape: 'y' }); (S.umbrellas ||= []).push([...((a) => [a[0], g + 2.35, a[1]])(q(0.95, 0.5)), i]); }
    return { x: wx, y: g + 0.42, z: wz, yaw };
  });
  // volleyball court: the net is a wall for balls only
  { const [nx, ny] = L.PARTY.net, x = X(nx), z = Z(ny), g = w.ground(x, z), r = 1.0, q = turned(x, z, r);
    S.net = { x, z, y: g, rot: r, w: 7.4, low: g + 1.1, top: g + 2.35 };
    for (const s of [-3.8, 3.8]) { const [a, b] = q(s, 0); box(a, g + 1.2, b, 0.12, 2.5, 0.12, r, 0xe8662c, { shape: 'y' }); }
    for (const [dx, dz, ww, d] of [[-3.7, 0, 0.09, 14], [3.7, 0, 0.09, 14], [0, -7, 7.4, 0.09], [0, 7, 7.4, 0.09]]) for (let i = 0; i < Math.max(ww, d) / 2; i++) { const n = Math.max(ww, d) / 2, k = -n + 1 + i * 2, [a, b] = q(dx + (ww > 1 ? k : 0), dz + (d > 1 ? k : 0)), h = w.ground(a, b); box(a, h + 0.02, b, ww > 1 ? 1.9 : 0.09, 0.05, d > 1 ? 1.9 : 0.09, r, 0x3f6f8a, PLAIN); }
    S.court = [[0, 3], [1.6, 4], [-2, -3.5]].map(([a, b]) => q(a, b)); }
  S.palms = [[610, 1011, 1], [607, 994, 1.15], [634, 989, 0.95], [655, 1009, 0.9], [662, 991, 1.1], [616, 1021, 0.85]].map(([x, y, s]) => [X(x), w.ground(X(x), Z(y)), Z(y), s, x]);
  for (const [x, y, z, s] of S.palms) box(x, y + 1.5, z, 0.4 * s, 3, 0.4 * s, 0, 0, { hidden: true });
}
