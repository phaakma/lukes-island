// Spoilers! The motorbike under the sheet: finding it, putting it back together, and riding it nearly anywhere. No three.js.
import { clamp } from '../world/maths.js';
import { inside, lift } from '../world/stuff.js';
import { from, tooWet, wrap } from './vehicles.js';
import { ITEMS } from './text.js';

export const BIKE = { cruise: 11, top: 18, climb: 9.4, steep: 1.7 }; // metres a second. Luke walks at 3.6 and runs at 7.2
const HOME = [-10.5, 10.9], BITS = ['wheels', 'bikemotor', 'bikekey'], LONG = [-0.75, 0, 0.75], R = 0.42;
export function atHome(w) { const h = w.sites.hangar2, [x, z] = h.at(...HOME); return { x, z, y: h.floor, yaw: h.rot, v: 0, pitch: 0, bank: 0 }; }
export const freshBike = w => ({ covered: true, fitted: [], ready: false, ...atHome(w) });

// How far the bike reaches into a wall, a tree or a large rock: 0 when it is clear.
export function bikeInside(w, x, z, y, yaw) {
  let deep = 0;
  for (const a of LONG) {
    const [px, pz] = from({ x, z, yaw }, 0, a), h = w.surface(px, pz, y + 1.1).h; deep = Math.max(deep, inside(w, px, pz, h, R));
    for (const b of w.solids) {
      if (b.off || b.cy - b.h / 2 > h + 1.7 || b.cy + b.h / 2 < h + 0.55) continue; const ax = px - b.cx, az = pz - b.cz, far = b.w + b.d + 1; if (Math.abs(ax) > far || Math.abs(az) > far) continue;
      const c = Math.cos(b.rot), n = Math.sin(b.rot); deep = Math.max(deep, Math.min(b.w / 2 + R - Math.abs(ax * c - az * n), b.d / 2 + R - Math.abs(ax * n + az * c)));
    }
  }
  return deep;
}
// Why the bike cannot be here: 'wall', 'wet', 'steep' or nothing at all. `deep` is how far into something it already is, so that it can always get out again.
function why(w, x, z, y, yaw, deep) {
  const d = bikeInside(w, x, z, y, yaw); if (d > 0 && d > deep - 1e-6) return 'wall'; const s = w.surface(x, z, y + 1.1), { h, deck, steep } = s; if (y - h > 0.8) return; // off an edge: it finds out what is below when it gets there
  if (!deck && tooWet(w, x, z, h)) return 'wet'; if (h - y > 0.9 || (!deck && h > y + 0.02 && steep > BIKE.steep)) return 'steep';
}
// One step of riding. Returns 'bump', 'steep', 'wet', 'land', 'splash' or nothing.
export function rideOn(v, w, i, dt) {
  const power = i.fwd, grip = v.fly ? 0.25 : 1, top = i.run ? BIKE.top : BIKE.cruise, was = v.y; let said;
  if (power > 0.1) { if (v.v < top * power) v.v = Math.min(top * power, v.v + (v.v < 0 ? 16 : 9) * grip * dt); else v.v -= 3 * dt; } else if (power < -0.1) v.v = Math.max(-3, v.v - (v.v > 0 ? 15 : 5) * grip * dt); else if (!v.fly) v.v -= v.v * 1.5 * dt;
  const turn = -i.side * clamp((v.v + Math.sign(v.v || 1) * Math.abs(power) * 0.8) / 3, -1, 1) * (1.9 - Math.min(0.9, Math.abs(v.v) * 0.05)) * dt, now = bikeInside(w, v.x, v.z, v.y, v.yaw); { const d = bikeInside(w, v.x, v.z, v.y, v.yaw + turn); if (!(d > 0 && d > now + 1e-6)) v.yaw += turn; }
  const n = Math.max(1, Math.ceil(Math.abs(v.v) * dt / 0.15)), step = v.v * dt / n;
  for (let k = 0; k < n; k++) {
    const deep = bikeInside(w, v.x, v.z, v.y, v.yaw); let stop;
    for (const off of [0, 0.35, -0.35, 0.75, -0.75]) { // straight on, or else sliding along whatever is there
      const a = v.yaw + off, d = step * Math.cos(off), x = v.x - Math.sin(a) * d, z = v.z - Math.cos(a) * d, no = why(w, x, z, v.y, v.yaw, deep); stop ||= no; if (no) continue;
      v.x = x; v.z = z; if (off) { const y = v.yaw + off * 0.12; if (!(bikeInside(w, x, z, v.y, y) > deep)) v.yaw = y; v.v *= 0.995; } stop = null; break;
    }
    if (stop) { const hard = Math.abs(v.v) > 3; v.v = 0; if (hard) said = stop === 'wall' ? 'bump' : stop; break; }
    const s = w.surface(v.x, v.z, v.y + 1.1), h = s.h + (s.deck ? 0 : lift(w, v.x, v.z)); if (!v.fly && h > v.y) v.y = Math.min(h, v.y + Math.max(0.05, (h - v.y) * 0.6)); // up with the ground at once, so nothing is driven into
  }
  const s = w.surface(v.x, v.z, v.y + 1.1), deck = s.deck, steep = s.steep, h = s.h + (deck ? 0 : lift(w, v.x, v.z));
  if (v.fly) { v.vy -= 16 * dt; v.y += v.vy * dt; if (!deck && v.y < w.waterLevel(v.x, v.z) - 0.1 && tooWet(w, v.x, v.z, s.h)) return 'splash'; if (v.y <= h) { const hard = v.vy < -5; v.fly = false; v.y = h; v.vy = 0; if (!deck && tooWet(w, v.x, v.z, s.h)) return 'splash'; if (hard) said ||= 'land'; } }
  else { const gap = v.y - h, up = clamp((v.y - was) / dt, -20, 9); if (gap > Math.max(0.35, Math.abs(v.v) * dt * 1.9)) { v.fly = true; v.vy = Math.min(up, 5); } else v.y += (h - v.y) * Math.min(1, dt * 25); }
  { // the lie of the land under the wheels, and leaning into a corner
    const at = a => { const [x, z] = from(v, 0, a); return w.surface(x, z, v.y + 1.6).h; }, slope = v.fly ? clamp(v.vy * 0.04, -0.5, 0.3) : clamp(Math.atan2(at(-0.7) - at(0.7), 1.4), -1, 1), q = Math.min(1, dt * 9); v.pitch += (slope - v.pitch) * q; v.bank += (i.side * -Math.min(0.42, Math.abs(v.v) * 0.035) - v.bank) * Math.min(1, dt * 6);
  }
  if (!v.fly && !deck && steep < 0.8 && !tooWet(w, v.x, v.z, s.h) && now <= 0) v.dry = [v.x, v.z, v.y, v.yaw]; return said;
}
export function dryAgain(v) { if (v.dry) [v.x, v.z, v.y, v.yaw] = v.dry; Object.assign(v, { v: 0, vy: 0, fly: false, pitch: 0, bank: 0 }); }

// What Luke can do to it when he is standing beside it.
export function bikeThings(g, t) {
  const s = g.S, v = s.bike, hand = s.hand, sound = n => g.on('sound', n), add = (label, run) => t.push({ id: 'bike', x: v.x, y: v.y + 0.8, z: v.z, r: 0.8, label, run, reach: 2.3 });
  if (v.covered) return add('Pull off the sheet', () => { v.covered = false; s.quiet = 0; sound('throw'); g.page('bike'); g.say('A MOTORBIKE! Well, most of one. No wheels, no engine and no key.', 5); });
  if (!v.ready) {
    const fit = BITS.find(id => (hand === id || g.has(id)) && !v.fitted.includes(id)); if (!fit) return add('Look at the motorbike', () => { const l = BITS.filter(id => !v.fitted.includes(id)).map(id => ({ wheels: 'its wheels', bikemotor: 'an engine', bikekey: 'the key' })[id]); g.say(`It still needs ${l.join(', ').replace(/, ([^,]*)$/, ' and $1')}. They must be somewhere in the Hangars.`, 4); });
    return add({ wheels: 'Fit the wheels', bikemotor: 'Fit the engine', bikekey: 'Put the key in' }[fit], () => {
      v.fitted.push(fit); s.items[fit].at = 'used'; if (hand === fit) s.hand = null; s.quiet = 0; sound(fit === 'bikekey' ? 'click' : 'hammer'); if (v.fitted.length < 3) return g.say(['One on, two to go.', 'Nearly a motorbike. One more thing.'][v.fitted.length - 1], 4);
      v.ready = true; sound('engine'); g.page('bikeready'); g.say('Cough... BRRRRM! It works!', 4);
    });
  }
  add('Ride the motorbike', () => { if (hand && hand !== 'ball') return g.say(`Put the ${ITEMS[hand].name} down first. This needs both hands.`); if (hand) s.hand = null; g.enter('bike'); });
}
export function bikeStep(g, i, dt) {
  const s = g.S, v = s.bike, { view, p } = g, was = v.yaw, r = rideOn(v, g.w, i, dt), sound = n => g.on('sound', n); view.yaw += v.yaw - was;
  if (i.idle > 1.5 && Math.abs(v.v) > 1) { view.yaw -= wrap(view.yaw - v.yaw) * Math.min(1, dt * 2); view.pitch -= (view.pitch - v.pitch * 0.6) * Math.min(1, dt * 2); }
  p.x = v.x; p.z = v.z; p.y = v.y; p.mode = 'foot'; p.speed = 0; v.gone = (v.gone || 0) + Math.abs(v.v) * dt; if (v.gone > 50) s.did.bike = true;
  if (r === 'bump' || r === 'land') sound('bump'); if (r === 'steep') { sound('bump'); g.say('Straight up a cliff? Not even this bike. Try another way round.', 4); } if (r === 'wet') g.say('Too deep. It is a motorbike, not a submarine.', 4);
  if (r === 'splash') { sound('splash'); dryAgain(v); view.yaw = v.yaw; view.pitch = 0; p.x = v.x; p.z = v.z; p.y = v.y; g.on('fade'); g.say('SPLASH! Out we come. Shake, shake... and she still runs.', 4); }
}
// Bring it back to the Hangar.
export function bikeHome(g) { const v = g.S.bike, { p, view } = g; Object.assign(v, atHome(g.w), { fly: false, vy: 0 }); if (g.S.mode === 'bike') { view.yaw = v.yaw; view.pitch = 0; p.x = v.x; p.z = v.z; p.y = v.y; } }
