// Flying like Superman, for looking the islands over in Developer Mode. Out of doors he goes through trees and buildings, but never into the ground or the sea. No three.js.
import { place } from '../player.js';
import { clamp } from '../world/maths.js';
import { hitsWall } from './vehicles.js';

export const SOAR = { out: [20, 70], in: [5, 10], top: 260 }; // m/s, usual and fast, out of doors and in a room, and how high
const HEAD = 1.9;

export function startSoaring(g) {
  const { p } = g; g.rides.reset(); g.flying = true; g.air = { vx: 0, vy: 0, vz: 0, t: 0 }; Object.assign(p, { mode: 'fly', on: false, vy: 0, bit: null, back: null, slide: 0, duck: false });
}
// Where he would stand if he stopped here. `firm` is false on a cliff or in a volcano, where nobody should be brought back to.
export function under(g, heavy) {
  const { p } = g, w = g.sp(), y = w.surface(p.x, p.z, p.y + 0.75).h, sinks = heavy && y < w.waterLevel(p.x, p.z) - 1;
  return { y, sinks, firm: !sinks && w.safeGround(p.x, p.z, y) };
}
// Straight down to the ground. Falling there would end in a Rescue.
export function stopSoaring(g, heavy) {
  const { p } = g, w = g.sp(), { safe } = p, q = under(g, heavy), far = p.y - q.y > 3 || q.sinks; g.flying = false;
  if (q.sinks) place(w, p, safe[0], safe[1], safe[2] + 0.5); else place(w, p, p.x, p.z, q.y + 0.5);
  if (!q.firm && safe) p.safe = safe; g.soft = 1; if (far) g.on('fade'); return q;
}
export function soarStep(g, i, dt, tooFar) {
  const { p, view, air } = g, w = g.sp(), room = !!w.isOpen, sn = Math.sin(view.yaw), c = Math.cos(view.yaw), flat = Math.cos(view.pitch), v = SOAR[room ? 'in' : 'out'][i.run ? 1 : 0], old = { x: p.x, z: p.z };
  let dx = -sn * flat * i.fwd + c * i.side, dy = Math.sin(view.pitch) * i.fwd + (i.rise ? 1 : 0) - (i.sink ? 1 : 0), dz = -c * flat * i.fwd - sn * i.side; const n = Math.max(1, Math.hypot(dx, dy, dz)), k = Math.min(1, dt * 6);
  air.t += dt; air.vx += (dx / n * v - air.vx) * k; air.vy += (dy / n * v - air.vy) * k; air.vz += (dz / n * v - air.vz) * k; dx = air.vx * dt; dy = air.vy * dt; dz = air.vz * dt;
  Object.assign(p, { mode: 'fly', on: false, vy: 0 });
  if (room) { const free = (x, z) => w.isOpen(x, z) && (!hitsWall(w, x, z, p.y, 0.4) || hitsWall(w, p.x, p.z, p.y, 0.4)); if (free(p.x + dx, p.z)) p.x += dx; if (free(p.x, p.z + dz)) p.z += dz; }
  else { p.x += dx; p.z += dz; const far = tooFar(p.x, p.z); if (far > 0 && far > tooFar(old.x, old.z)) { p.x = old.x; p.z = old.z; } }
  p.y = Math.min(p.y + dy, room ? w.roof(p.x, p.z) - HEAD : SOAR.top);
  const L = w.spots?.lava, hot = L && Math.hypot(p.x - L.x, p.z - L.z) < L.r + 1.5 ? L.y + 1.5 : -99; // the lava would send him back
  p.y = Math.max(p.y, w.surface(p.x, p.z, p.y + 0.75).h, w.waterLevel(p.x, p.z), hot); p.high = p.under = p.y; p.speed = clamp(Math.hypot(air.vx, air.vy, air.vz), 0, 99);
}
