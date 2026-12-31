// Spoilers! Scuba diving: the gear, the air in the tank, and the underground stream between the lake and the sea on Wolf Island. No three.js.
import { place, STEEP } from '../player.js';
import { flowAt } from '../world/rooms.js';
import { clamp } from '../world/maths.js';
import { hitsWall } from './vehicles.js';

export const AIR = 180, SWIM = [2.6, 4.4], FLOW = 0.45, WARN = [[60, 'One minute of air left. Time to think about going up.'], [30, 'Thirty seconds of air! Up, up, up!']]; // seconds, m/s
const HEAD = 1.7, HOLE = 1.9; // how much room he needs, and how close he must come to a hole to go in

const wet = p => p.mode === 'afloat' || p.mode === 'swim';
const sky = g => g.S.space === 'out' || !!g.sp().outdoor; // the main island or a far one, not a room
const atTop = g => { const { p } = g, w = g.sp(); return sky(g) && p.y > w.waterLevel(p.x, p.z) - 1.05; };
export const diving = g => g.S.mode === 'foot' && g.p.mode === 'dive';
export const underwater = g => diving(g) && !atTop(g);
export const airText = g => { const t = Math.ceil(g.tank); return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`; };

export function wear(g, tank = AIR) {
  const { p } = g; g.tank = tank; g.current = { vx: 0, vy: 0, vz: 0 }; Object.assign(p, { mode: 'dive', on: false, vy: 0, bit: null, back: null, slide: 0, duck: false, high: p.y, under: p.y, shore: [p.x, p.z] });
}
// Off with the gear, afloat where he last had open air above him.
function surface(g) { const { p } = g, w = g.sp(), [x, z] = p.shore, { safe } = p; place(w, p, x, z, w.waterLevel(x, z) + 0.5); p.safe = safe; g.tank = 0; g.soft = 1; }
// Where a game saved now should start: never under water, and never in the stream.
export function dry(g) {
  if (g.S.space !== 'stream') return { p: [...g.p.shore, g.sp().waterLevel(...g.p.shore) - 1] };
  const w = g.rooms.north, [x, z] = w.spots.mouths[0].front; return { space: 'north', p: [x, z, w.waterLevel(x, z) - 1] };
}
// Out of the stream by the sea end, and up to the top.
export function washOut(g) { const m = g.rooms.north.spots.mouths[1]; g.go('north', ...m.front, 1, m.yaw); g.tank = 0; g.on('sound', 'splash'); }

export function diveThings(g, add) {
  const s = g.S, { p } = g, w = g.sp(), self = [p.x, p.y + 0.8, p.z]; if (!g.has('scuba') || s.hand || g.flying) return;
  if (diving(g)) { if (atTop(g)) add('unscuba', self, 0, 'Take off the scuba gear', () => { surface(g); g.on('sound', 'stow'); g.say('Flippers off. Phew, warm in there.'); }, { last: true }); }
  else if (sky(g) && wet(p) && !g.rides.rafting) add('wear', self, 0, 'Put on the scuba gear', () => { s.quiet = 0; wear(g); g.on('sound', 'splash'); g.on('sound', 'bubbles'); g.page('diving'); g.say('Mask, flippers, tank. Three minutes of air. Down I go!', 4); }, { last: true });
}
function through(g, m) { // in at one end of the stream, or out again
  const { tank } = g, r = g.rooms.stream, first = !g.S.pages.includes('stream'), q = r.spots[m.end]; g.go('stream', q.x, q.inZ, r.floor(q.x, q.inZ) + 1, q.yaw); wear(g, tank); g.p.y += 0.9; g.on('sound', 'bubbles');
  if (first) { g.page('stream'); g.say(m.end === 'lake' ? 'The lake has a plug hole! And it goes a long, long way.' : 'So this is where the lake leaks out. I can swim up it!', 5); }
}
function out(g, end) { const { tank } = g, m = g.rooms.north.spots.mouths.find(q => q.end === end), [x, z] = m.front; g.go('north', x, z, 1, m.yaw); wear(g, tank); g.p.y = m.y + 0.6; g.on('sound', 'bubbles'); if (end === 'sea' && !g.S.seen.leak) { g.S.seen.leak = 1; g.say('I came out in the SEA! There is the ship.', 4); } }

export function diveStep(g, i, dt, tooFar) {
  const { p, view, current: v } = g, w = g.sp(), room = !sky(g), sn = Math.sin(view.yaw), c = Math.cos(view.yaw), flat = Math.cos(view.pitch), speed = SWIM[i.run ? 1 : 0], old = { x: p.x, y: p.y, z: p.z };
  let dx = -sn * flat * i.fwd + c * i.side, dy = Math.sin(view.pitch) * i.fwd + (i.rise ? 1 : 0) - (i.sink ? 1 : 0), dz = -c * flat * i.fwd - sn * i.side; const n = Math.max(1, Math.hypot(dx, dy, dz)), k = Math.min(1, dt * 3), [fx, fz] = room ? flowAt(p.x, p.z) : [0, 0];
  v.vx += (dx / n * speed + fx * FLOW - v.vx) * k; v.vy += (dy / n * speed - v.vy) * k; v.vz += (dz / n * speed + fz * FLOW - v.vz) * k; dx = v.vx * dt; dy = v.vy * dt; dz = v.vz * dt;
  // how high he can float at a place: up to the water's top, or the roof
  const cap = (x, z) => (room ? w.roof(x, z) - HEAD : w.waterLevel(x, z) - 1), stuck = hitsWall(w, p.x, p.z, p.y, 0.4);
  const free = (x, z) => { if (room && !w.isOpen(x, z)) return false; const h = w.surface(x, z, p.y + 0.75); if (h.h > cap(x, z) && (room || (!h.deck && h.steep > STEEP) || h.h > p.y + 0.9)) return false; return stuck || !hitsWall(w, x, z, Math.max(p.y, h.h), 0.4); };
  if (free(p.x + dx, p.z)) p.x += dx; if (free(p.x, p.z + dz)) p.z += dz; if (tooFar(p.x, p.z) > 0 && tooFar(p.x, p.z) > tooFar(old.x, old.z)) { p.x = old.x; p.z = old.z; if (!(g.far > 0)) { g.say('Just sea out there, and a lot of fish. Back to the island.'); g.far = 6; } }
  const h = w.surface(p.x, p.z, p.y + 0.75), top = cap(p.x, p.z);
  if (!room && h.h > top) { // shallow enough to stand in
    const { safe } = p; place(w, p, p.x, p.z, h.h + 0.5); if (!w.safeGround(p.x, p.z, p.y)) p.safe = safe; g.tank = 0; g.soft = 1; return;
  }
  const y = clamp(p.y + dy, h.h, Math.max(h.h, top)); if (y === h.h || stuck || !hitsWall(w, p.x, p.z, y, 0.4)) p.y = y; else v.vy = 0;
  p.on = false; p.vy = 0; p.high = p.under = p.y; p.speed = Math.hypot(p.x - old.x, p.y - old.y, p.z - old.z) / dt;
  if (atTop(g)) { if (!hitsWall(w, p.x, p.z, p.y, 0.4)) p.shore = [p.x, p.z]; g.tank = Math.min(AIR, g.tank + dt * 90); return; } // a good deep breath
  if ((g.breath = (g.breath || 0) - dt) < 0) { g.breath = 3.6; g.on('sound', 'breathe'); }
  if (!g.S.did.dive && p.y < top - 1.5) g.S.did.dive = true; const was = g.tank; g.tank = Math.max(0, g.tank - dt); for (const [t, text] of WARN) if (was > t && g.tank <= t) { g.on('sound', 'bubbles'); g.say(text, 5); }
  if (!g.tank) { if (room) { washOut(g); return g.say('Gurgle. Empty! But the stream whooshes me along, and out I pop beside the ship.', 6); } surface(g); g.on('fade'); g.on('sound', 'splash'); return g.say('Gurgle. Empty! Up I pop, like a cork. The tank fills itself again.', 5); }
  if (room) { const { lake, sea } = w.spots; if (p.z < lake.z) out(g, 'lake'); else if (p.z > sea.z) out(g, 'sea'); }
  else for (const m of w.spots.mouths || []) if (p.y < m.top - 1 && Math.hypot(p.x - m.x, p.z - m.z) < HOLE) return through(g, m);
}
