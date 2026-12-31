// Spoilers! Where the little submarine goes: its dock, a flooded tunnel, the river and the sea. No three.js.
// The dock, the tunnel and the river are their own place, deeper than the real river, so that there is room to dive. The surface is at 0 and the way out is -z.
// Past the river mouth it is the real sea, all the way round both islands, turned to lie the same way: see toWorld and toSub.
// Far off to one side (NORTH) is the way in under the mountain: the sea cave's lagoon, and what lies beneath it.
import * as L from './layout.js';
import { clamp, noise, segDist, smooth } from './maths.js';
import { makeHome, makeMainland } from './terrain.js';

export const DOCK = { x: 8, z0: -20, z1: 12, floor: -14, roof: 9.5 }, SEA = { x: 0, z: -610, r: 165, coast: -455 }, FAR = 320, NORTH = 3000, TRENCH = { x: 60, z: -690, r: 48 }, RING = { x: -72, y: -14, z: -690, r: 5.5 };
// x, z, half width
export const WAY = [[0, -20, 6.5], [0, -50, 6.5], [18, -85, 7], [10, -125, 8], [-15, -150, 7], [-20, -178, 7], [-10, -215, 12], [25, -255, 13], [30, -305, 14], [-5, -350, 13], [-25, -400, 14], [-10, -462, 18]];
// The real island and this place are the same size, a quarter turn apart.
export const toWorld = (x, z, yaw = 0) => ({ x: -187 - z, z: 311 + x, yaw: yaw - Math.PI / 2 }), toSub = (x, z, yaw = 0) => ({ x: z - 311, z: -187 - x, yaw: yaw + Math.PI / 2 });
const mapAt = (x, z) => [313 - z, 961 + x], main = makeMainland(), home = makeHome();
const offGrid = (g, x, y) => { const a = clamp(x, g.x0, g.x0 + g.nx * 4 - 0.01), b = clamp(y, g.y0, g.y0 + g.ny * 4 - 0.01); return g.at(a, b, g.coast) - Math.hypot(x - a, y - b); };
export const offshore = (x, z) => { const [a, b] = mapAt(x, z); return -Math.max(offGrid(main, a, b), offGrid(home, a, b)); }; // metres from the nearest beach
const JETTIES = [[L.LONG_JETTY, 2.2], [L.SHORT_JETTY, 1.7], [L.HOME_JETTY, 1.4]], CAVE = L.SEA_CAVE, out1 = Math.hypot(CAVE.outer[0] - CAVE.inner[0], CAVE.outer[1] - CAVE.inner[1]), CAVE_WAY = [-10, 75].map(k => [0, 1].map(i => CAVE.outer[i] + (CAVE.outer[i] - CAVE.inner[i]) / out1 * k));
// Two dredged ways in, so there is room to dive: out from the river mouth, and up to the sea cave.
const dredged = (x, z) => { const [a, b] = mapAt(x, z); return Math.min(z < -400 ? segDist(x, z, [-10, -455], [-10, -540])[0] - 14 : 99, segDist(a, b, ...CAVE_WAY)[0] - 8); };
// Under the mountain: x, z (from NORTH), half width, deepest, highest. The lagoon, the way down, and the great cavern.
export const UNDER = [[0, 44, 5.5, -13, 0], [0, 26, 7, -14, 0], [0, 12, 13, -15, 0], [0, -8, 7, -17, -4], [6, -34, 7, -21, -7], [-8, -64, 8, -27, -11], [0, -92, 12, -34, -12]], CAVERN = { x: 0, z: -150, r: 60, floor: -44, roof: -4 }, VOLCANO = { x: 4, z: -158, r: 25, top: -17 };
function beneath(x, z) {
  let best = -1e9, lo = 6, hi = 0; for (let i = 1; i < UNDER.length; i++) { const a = UNDER[i - 1], b = UNDER[i], [n, t] = segDist(x, z, a, b), h = a[2] + (b[2] - a[2]) * t, d = h - n; if (d > best) { best = d; const u = clamp(d / h * 1.6, 0, 1), k = Math.sqrt(1 - (1 - u) ** 2), l = a[3] + (b[3] - a[3]) * t, r = a[4] + (b[4] - a[4]) * t, m = r === 0 ? 0 : (l + r) / 2; lo = m + (l - m) * k; hi = m + (r - m) * k; } }
  const open = Math.min(13 - Math.hypot(x, z - 12), 99), g = CAVERN, r = Math.hypot(x - g.x, z - g.z), d = g.r - r + noise(x / 14, z / 14) * 5, lagoon = open > 0 || (z > 12 && best > 0);
  if (d > best) { const k = Math.sqrt(smooth(0, 22, d)), v = Math.hypot(x - VOLCANO.x, z - VOLCANO.z); best = d; hi = -20 + (g.roof + 20) * k; lo = -20 + (g.floor + 20) * k + noise(x / 9, z / 9) * 2; lo = Math.max(lo, v < 4.5 ? VOLCANO.top - 3 : VOLCANO.top - (v - 4.5) * 1.25 + noise(x / 3, z / 3) * 0.8); }
  return { part: lagoon ? 'lagoon' : r < g.r - 4 ? 'cavern' : 'passage', d: best, s: 0, half: 10, lo, hi: lagoon ? 1e3 : hi };
}
const run = [0]; for (let i = 1; i < WAY.length; i++) run.push(run[i - 1] + Math.hypot(WAY[i][0] - WAY[i - 1][0], WAY[i][1] - WAY[i - 1][1]));
export const LENGTH = run.at(-1), MOUTH = run[5]; // where the tunnel comes out into the river
export function along(s) { // a point on the way, and which way it goes
  let i = 0; while (i < WAY.length - 2 && run[i + 1] < s) i++; const a = WAY[i], b = WAY[i + 1], t = clamp((s - run[i]) / (run[i + 1] - run[i]), 0, 1);
  return { x: a[0] + (b[0] - a[0]) * t, z: a[1] + (b[1] - a[1]) * t, yaw: Math.atan2(a[0] - b[0], a[1] - b[1]) };
}
// Which part this is, how far in from the edge, and how far along the way.
export function where(x, z) {
  if (x > NORTH / 2) return beneath(x - NORTH, z);
  if (z > DOCK.z0 && z < 40 && Math.abs(x) < 24) return { part: 'dock', d: Math.min(DOCK.x - Math.abs(x), DOCK.z1 - z, z - DOCK.z0 + (Math.abs(x) < WAY[0][2] ? 99 : 0)), s: 0, half: DOCK.x };
  let best = -1e9, s = 0, half = 1;
  for (let i = 0; i < WAY.length - 1; i++) {
    const a = WAY[i], b = WAY[i + 1], dx = b[0] - a[0], dz = b[1] - a[1], t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz), 0, 1), h = a[2] + (b[2] - a[2]) * t, d = h - Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t);
    if (d > best) { best = d; s = run[i] + (run[i + 1] - run[i]) * t; half = h; }
  }
  const off = offshore(x, z); let sea = Math.max(off - 5, Math.min(-dredged(x, z), off + 6)); if (off < 90) { const m = mapAt(x, z); for (const [[a, b], half] of JETTIES) sea = Math.min(sea, segDist(m[0], m[1], a, b)[0] - half); }
  if (sea > best) return { part: 'sea', d: sea, s: LENGTH + off, half: SEA.r, off };
  return { part: s < MOUTH ? 'tunnel' : 'river', d: best, s, half };
}
const arch = u => Math.sqrt(Math.max(0, 1 - (1 - u) ** 2));
export function seabed(x, z, q = where(x, z)) {
  const lumps = noise(x / 9, z / 9) * 0.9;
  if (q.part === 'dock') return q.d > 0 ? DOCK.floor : 6;
  if (q.part === 'tunnel') return -8 - 6 * arch(clamp(q.d / q.half, 0, 1)) + lumps * 0.5;
  if (q.part === 'river') { const u = clamp(q.d / (2.5 + 4.5 * smooth(0, 30, q.s - MOUTH)), 0, 1); return q.d < 0 ? 2.5 + Math.min(5, -q.d * 0.5) + lumps : 2.5 - 16.5 * smooth(0, 1, u) + lumps * u; }
  if (q.lo !== undefined) return q.lo;
  const D = q.off ?? offshore(x, z), t = Math.hypot(x - TRENCH.x, z - TRENCH.z), land = D < 0 ? Math.min(6, -D * 0.4) : -Math.min(D * 0.22, 9), wide = smooth(30, 110, D);
  const open = land - 22 * smooth(22, 125, D) + noise(x / 26, z / 26) * 5 * smooth(35, 80, D) - 18 * smooth(TRENCH.r, 12, t) * wide + lumps * smooth(4, 20, D), cut = dredged(x, z);
  return cut < 6 ? Math.min(open, -14 + 15 * smooth(-5, 6, cut) + lumps) : open;
}
export function roof(x, z, q = where(x, z)) { return q.hi !== undefined ? q.hi : q.part === 'dock' ? DOCK.roof : q.part === 'tunnel' ? -8 + 6.8 * arch(clamp(q.d / q.half, 0, 1)) + noise(x / 7 + 30, z / 7) * 0.4 : 1e3; }

const put = (s, side, up) => { const a = along(s); return [a.x + Math.cos(a.yaw) * side, up, a.z - Math.sin(a.yaw) * side]; };
export const EELS = [[52, -5.4], [70, 5.6], [88, -5.4], [104, 6]].map(([s, side]) => put(s, side, -8)), BATH = put(135, 2.6, -12.6), DUCKS = put(MOUTH + 40, 1, 0), TURTLES = put(MOUTH + 120, 0, -6);
export const SHIP = [-62, -34, -590, 0.7], JELLIES = [18, -20, -560], OCTOPUS = [-8, -30, -640], WHALE = { x: 20, y: -15, z: -620, r: 75 };
SHIP[1] = seabed(SHIP[0], SHIP[2]); OCTOPUS[1] = seabed(OCTOPUS[0], OCTOPUS[2]);
// Everything worth finding: name, where, how near, and what Luke says.
export const SIGHTS = [
  ['eels', EELS[1], 17, 'Eels! They live in the holes. They all pop out to have a look at me.'],
  ['bath', BATH, 13, 'A bathtub. With a rubber duck in it. Underwater. Who was having THAT bath?'],
  ['ducks', DUCKS, 15, 'Look up! Little orange feet, paddling like mad. So that is how ducks do it.'],
  ['turtles', TURTLES, 20, 'Turtles! They fly. They actually fly. Hello, cousins of the Sergeant!'],
  ['dolphins', [-8, -9, -500], 30, 'Dolphins! They want a race. Try the hooter!'],
  ['jellies', JELLIES, 26, 'Jellyfish, all lit up like lampshades. No touching.'],
  ['octopus', OCTOPUS, 20, 'An octopus, with a teapot. It has poured eight cups.'],
  ['ship', SHIP, 28, 'A pirate ship! And that chest is full of... beach balls. Of course it is.'],
  ['whale', null, 0, 'A WHALE. It goes on, and on, and on. It has only just noticed me.'],
  ['shark', null, 0, 'SHARK! Oh. It is smiling. Is that... is that a good smile?'],
  ['squid', null, 0, 'There is an eye out there. It is as big as the Jeep.'],
  ['ring', [RING.x, RING.y, RING.z], 26, 'A big stone ring, with a sign: DOCK EXPRESS. ONE WAY. HOLD ON TO YOUR HAT.'],
  ['volcano', [NORTH + VOLCANO.x, VOLCANO.top, VOLCANO.z], 46, 'A VOLCANO! Under the water! Under the MOUNTAIN! And it is not even a little bit asleep.'],
].map(([id, at, r, text]) => ({ id, at, r, text }));
// Things on the sea bed that somebody dropped, all round the island. The grapple arm can lift them.
const lost = (x, y) => [y - 961, 0, 313 - x], GOOD = { gold1: [SHIP[0] + 9, 0, SHIP[2] + 7], gold2: [NORTH - 30, 0, -140], gold3: lost(720, 440), pickaxe: [NORTH + 30, 0, -128], divesuit: lost(470, 1210), bell: lost(180, 800) };
export const GOODS = Object.keys(GOOD), GOOD_AT = Object.fromEntries(GOODS.map(id => { const [x, , z] = GOOD[id]; return [id, [x, seabed(x, z) + 0.1, z]]; }));
export const RUBY = [NORTH - 22, seabed(NORTH - 22, -180) + 0.1, -180], LOOT = [...GOODS, 'ruby']; // the ruby lies behind the volcano, on flat ground so that the claw can reach it from any side. It is not salvage: it is the key to something
