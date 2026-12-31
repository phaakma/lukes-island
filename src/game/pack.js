// Spoilers! What the two treasures from the underground stream do: a whistle that calls a wolf, and a collar that makes one the leader of the pack. No three.js.
import { clamp } from '../world/maths.js';
import { hitsWall, wrap } from './vehicles.js';

export const LEADER = 3; // how much faster than Luke the leader runs; the others manage 2.1
const RUN = 14, CATCHUP = 27, NEAR = 3.2, FAR = 45, SLOTS = [[-2.6, 4.6], [2.6, 5.4]]; // SLOTS: where the others run, to the side and behind
const gap = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

// Somewhere dry, flat and clear for a wolf, between two distances from Luke.
function spot(g, from, to, turn = 0) {
  const { p } = g, w = g.sp(); for (let r = from; r <= to; r += 1.5) for (let i = 0; i < 16; i++) { const a = turn + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 0.39, x = p.x + Math.sin(a) * r, z = p.z + Math.cos(a) * r, h = w.surface(x, z, p.y + 3); if (h.steep < 0.6 && w.safeGround(x, z, h.h) && !hitsWall(w, x, z, h.h, 0.9)) return { x, y: h.h, z }; } return null;
}
// One step for a wolf without a rider, round whatever is in the way.
function trot(g, v, x, z, speed, dt) {
  const w = g.sp(), d = Math.hypot(x - v.x, z - v.z), len = Math.min(d, speed * dt), way = Math.atan2(-(x - v.x), -(z - v.z)); v.v = 0; if (d < 0.05) return;
  for (const turn of [0, 0.6, -0.6, 1.2, -1.2, 1.8, -1.8, null]) { // null: straight through, sooner than stuck
    const a = way + (turn || 0), nx = v.x - Math.sin(a) * len, nz = v.z - Math.cos(a) * len, h = w.surface(nx, nz, v.y + 1.2).h; if (turn !== null && (hitsWall(w, nx, nz, Math.max(h, v.y), 0.5) || h > v.y + 0.3 + len * 1.6)) continue;
    const y = Math.max(h, w.waterLevel(nx, nz) - 1); Object.assign(v, { x: nx, z: nz, y: Math.max(y, v.y - 12 * dt), yaw: v.yaw + wrap(a - v.yaw) * Math.min(1, dt * 8), v: speed }); return;
  }
}
export function packThings(g, add, sound, say) {
  const s = g.S, { p } = g; if (!g.has('whistle') || s.hand || g.flying || g.called || p.mode !== 'foot' || s.wolves.some(v => gap(v, p) < 9)) return;
  add('blow', [p.x, p.y + 0.8, p.z], 0, 'Blow the wolf whistle', () => {
    sound('whistle'); const i = s.collar ?? s.wolves.reduce((b, v, j) => (gap(v, p) < gap(s.wolves[b], p) ? j : b), 0), v = s.wolves[i];
    if (gap(v, p) > FAR + 15) { const q = spot(g, FAR, FAR + 20, g.view.yaw + Math.PI) || spot(g, 12, FAR, g.view.yaw + Math.PI); if (q) Object.assign(v, q); } // it was already on its way
    g.called = { i, t: 0 }; s.quiet = 0; g.page('called'); say('Pheeeeep! ... Was that a howl? Something big is coming, very fast.', 4);
  }, { last: true });
}
export function packStep(g, dt) { // every step on Wolf Island
  const s = g.S, { p } = g, c = g.called; if (c) {
    const v = s.wolves[c.i]; c.t += dt; if (s.mode !== 'foot') { g.called = null; v.v = 0; return; } trot(g, v, p.x, p.z, clamp(gap(v, p) * 1.5, 4, RUN), dt);
    if (c.t > 14 && gap(v, p) > NEAR + 1) { const q = spot(g, 2.5, 12); if (q) Object.assign(v, q); c.t = 14; if (!q || gap(v, p) > NEAR) { g.called = null; v.v = 0; return; } }
    if (gap(v, p) < NEAR) { g.called = null; v.v = 0; g.on('sound', 'howl'); g.say(c.i === s.collar ? 'Good girl! The leader of the pack, at your service.' : 'Good wolf! It has come to give me a ride.', 4); }
    return;
  }
  if (s.mode !== 'wolf' || s.wolf !== s.collar) { for (const v of s.wolves) if (v.v && v !== (s.mode === 'wolf' && s.wolves[s.wolf])) v.v = 0; return; }
  const a = s.wolves[s.wolf], sn = Math.sin(a.yaw), k = Math.cos(a.yaw); let n = 0; // the rest of the pack keeps up
  s.wolves.forEach((v, i) => { if (i === s.wolf) return; const [side, back] = SLOTS[n++ % SLOTS.length], x = a.x + k * side + sn * back, z = a.z - sn * side + k * back, d = Math.hypot(x - v.x, z - v.z); if (d > 0.6) trot(g, v, x, z, clamp(d * 2.5, 2, CATCHUP), dt); else v.v = 0; });
}
