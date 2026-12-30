// Spoilers! Where the little submarine goes: its dock, a flooded tunnel, the river and the sea. No three.js.
// This is its own place, deeper than the real river, so that there is room to dive. The surface is at 0 and the way out is -z.
import { clamp, noise, smooth } from './maths.js';

export const DOCK = { x: 8, z0: -20, z1: 12, floor: -14, roof: 9.5 }, SEA = { x: 0, z: -610, r: 165, coast: -455 }, TRENCH = { x: 60, z: -690, r: 48 }, RING = { x: -72, y: -14, z: -690, r: 5.5 };
// x, z, half width
export const WAY = [[0, -20, 6.5], [0, -50, 6.5], [18, -85, 7], [10, -125, 8], [-15, -150, 7], [-20, -178, 7], [-10, -215, 12], [25, -255, 13], [30, -305, 14], [-5, -350, 13], [-25, -400, 14], [-10, -462, 18]];
const run = [0]; for (let i = 1; i < WAY.length; i++) run.push(run[i - 1] + Math.hypot(WAY[i][0] - WAY[i - 1][0], WAY[i][1] - WAY[i - 1][1]));
export const LENGTH = run.at(-1), MOUTH = run[5]; // where the tunnel comes out into the river
export function along(s) { // a point on the way, and which way it goes
  let i = 0; while (i < WAY.length - 2 && run[i + 1] < s) i++; const a = WAY[i], b = WAY[i + 1], t = clamp((s - run[i]) / (run[i + 1] - run[i]), 0, 1);
  return { x: a[0] + (b[0] - a[0]) * t, z: a[1] + (b[1] - a[1]) * t, yaw: Math.atan2(a[0] - b[0], a[1] - b[1]) };
}
// Which part this is, how far in from the edge, and how far along the way.
export function where(x, z) {
  if (z > DOCK.z0) return { part: 'dock', d: Math.min(DOCK.x - Math.abs(x), DOCK.z1 - z, z - DOCK.z0 + (Math.abs(x) < WAY[0][2] ? 99 : 0)), s: 0, half: DOCK.x };
  let best = -1e9, s = 0, half = 1;
  for (let i = 0; i < WAY.length - 1; i++) {
    const a = WAY[i], b = WAY[i + 1], dx = b[0] - a[0], dz = b[1] - a[1], t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz), 0, 1), h = a[2] + (b[2] - a[2]) * t, d = h - Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t);
    if (d > best) { best = d; s = run[i] + (run[i + 1] - run[i]) * t; half = h; }
  }
  const r = Math.hypot(x - SEA.x, z - SEA.z), sea = Math.min(SEA.r - r, SEA.coast - z); if (sea > best) return { part: 'sea', d: sea, s: LENGTH + r, half: SEA.r };
  return { part: s < MOUTH ? 'tunnel' : 'river', d: best, s, half };
}
const arch = u => Math.sqrt(Math.max(0, 1 - (1 - u) ** 2));
export function seabed(x, z, q = where(x, z)) {
  const lumps = noise(x / 9, z / 9) * 0.9;
  if (q.part === 'dock') return q.d > 0 ? DOCK.floor : 6;
  if (q.part === 'tunnel') return -8 - 6 * arch(clamp(q.d / q.half, 0, 1)) + lumps * 0.5;
  if (q.part === 'river') { const u = clamp(q.d / (2.5 + 4.5 * smooth(0, 30, q.s - MOUTH)), 0, 1); return q.d < 0 ? 2.5 + Math.min(5, -q.d * 0.5) + lumps : 2.5 - 16.5 * smooth(0, 1, u) + lumps * u; }
  const mouth = Math.hypot(x + 10, z + 455), t = Math.hypot(x - TRENCH.x, z - TRENCH.z), bank = Math.max(smooth(0, 26, SEA.coast - z), 1 - smooth(9, 22, Math.abs(x + 10))); // no bank across the mouth
  return 2.5 + (-16.5 - 17 * smooth(20, 150, mouth) + noise(x / 26, z / 26) * 5 * smooth(20, 60, mouth) - 20 * smooth(TRENCH.r, 12, t)) * bank + lumps * bank;
}
export function roof(x, z, q = where(x, z)) { return q.part === 'dock' ? DOCK.roof : q.part === 'tunnel' ? -8 + 6.8 * arch(clamp(q.d / q.half, 0, 1)) + noise(x / 7 + 30, z / 7) * 0.4 : 1e3; }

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
].map(([id, at, r, text]) => ({ id, at, r, text }));
