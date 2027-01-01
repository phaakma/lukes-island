// Spoilers! Where Luke is and which way he faces, wherever he is: for the dot on the maps and for his compass. No three.js.
import { signed } from '../world/maths.js';
import { HOME_OFFSET } from '../world/layout.js';
import { NORTH } from '../world/deep.js';
import { SLAB } from '../world/rooms.js';
import { TRACE } from '../world/terrain.js';
import { U, V, X, Z } from '../world/world.js';
import { onMap } from './subs.js';

// A place on the line from a to b, as the same place on the line from A to B: moved, turned and stretched to fit. All are [x, z].
function along(p, yaw, a, b, A, B) {
  const dx = b[0] - a[0], dz = b[1] - a[1], ex = B[0] - A[0], ez = B[1] - A[1], n = dx * dx + dz * dz, c = (ex * dx + ez * dz) / n, s = (ez * dx - ex * dz) / n, x = p.x - a[0], z = p.z - a[1];
  return { x: A[0] + x * c - z * s, z: A[1] + x * s + z * c, yaw: yaw - Math.atan2(s, c) };
}
// The rooms under the Outpost have three ways out, which are further apart below than above, so each stretch between them is fitted on its own. East is east.
function underOutpost(g, x, z) {
  const O = g.w.spots, ways = [[-5.1, 0, O.hatchBunker], [28, 8.5, O.hatchStore], [154, -10, O.hatchBridge]], i = x < ways[1][0] ? 0 : 1, [a, c, A] = ways[i], [b, d, B] = ways[i + 1], t = (x - a) / (b - a);
  return { x: A[0] + (B[0] - A[0]) * t, z: A[2] - c + (B[2] - d - A[2] + c) * t + z };
}

// The map he is on (luke, west, north or glass), his place there in world axes, and his true yaw. Null in space, where there is no map and no north.
export function standing(g) {
  const { p, w, rooms } = g, { space, mode } = g.S, { yaw } = g.view, moved = (map, x, z, turn = 0) => ({ map, x, z, yaw: yaw + turn });
  if (mode === 'sub' && g.sub) return { map: 'luke', ...onMap(g, g.sub) };
  if (space === 'out') return moved('luke', p.x, p.z); if (space === 'west' || space === 'north' || space === 'glass') return moved(space, p.x, p.z);
  if (space === 'mine') return moved('luke', X(350) + p.x, Z(235) + p.z);
  if (space === 'sea') return { map: 'luke', ...onMap(g, { x: NORTH + p.x, z: p.z, yaw }) };
  if (space === 'vault') return { map: 'luke', ...onMap(g, { x: NORTH + SLAB.x - p.x, z: SLAB.z + rooms.vault.spots.exit[2] - p.z, yaw: yaw + Math.PI }) };
  if (space === 'below') { const q = underOutpost(g, p.x, p.z); return moved('luke', q.x, q.z); }
  if (space === 'tube') { const a = rooms.tube.spots, q = underOutpost(g, 38.25, 13.4), h = w.spots.hatchHome; return { map: 'luke', ...along(p, yaw, [a.near[0], 0], [a.far[0], 0], [q.x, q.z], [h[0], h[2]]) }; }
  const N = rooms.north;
  if (space === 'bunker') { const e = rooms.bunker.spots.exit, s = N.spots.steps; return moved('north', s[0] + p.x - e[0], s[2] + p.z - e[2]); }
  if (space === 'cosmic') return moved('north', N.falls.x + p.x, N.falls.lip + p.z - rooms.cosmic.spots.exit);
  if (space === 'stream') { const { lake, sea } = rooms.stream.spots, end = n => { const m = N.spots.mouths.find(q => q.end === n); return [m.x, m.z]; }; return { map: 'north', ...along(p, yaw, [lake.x, lake.z], [sea.x, sea.z], end('lake'), end('sea')) }; }
  return null;
}

// The same, as map metres on the drawing. The Home Island is drawn further from the Mainland than it is, so the sea between them has to stretch.
export function onPaper(g) {
  const q = standing(g); if (!q) return null; const x = U(q.x), y = V(q.z); if (q.map !== 'luke') return { map: q.map, x, y };
  const main = Math.max(0, -signed(TRACE.mainland, x, y)), home = Math.max(0, -signed(TRACE.home, x - HOME_OFFSET[0], y - HOME_OFFSET[1])), k = main + home ? main / (main + home) : 0;
  return { map: q.map, x: x - HOME_OFFSET[0] * k, y: y - HOME_OFFSET[1] * k };
}
