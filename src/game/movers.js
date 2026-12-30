// Things that move or can be picked up, as shapes for the beach balls to bounce off. No three.js.
import { trackAt } from '../world/rooms.js';
import { TUNNEL } from '../world/below.js';
import { axes, egg, placed, planeParts, planePose } from '../world/bounce.js';
import { ITEMS } from './text.js';

const JEEP = [[0, 0.62, 0, 1.9, 1.1, 3.75], [0, 1.65, -0.48, 1.5, 0.95, 0.08], [0, 1.55, 1.85, 0.7, 1.1, 0.5]], BOAT = [[0, 0.2, 0, 2.2, 1.05, 5.2], [0, 0.45, -2.75, 0.8, 0.7, 0.5], [0, 1.1, -0.5, 1.3, 0.85, 0.5]], DRIVER = [0, 1.45, 0.35, 0.6, 1, 0.5], BIKE = [[0, 0.5, 0, 0.4, 0.9, 1.9]], RIDER = [0, 1.3, 0.2, 0.5, 0.9, 0.5];
const LOOSE = { wing: [0, 0.27, 0, 1.6, 0.25, 4.4], engine: [0, 0.62, 0, 1.15, 1.2, 1.75], propeller: [0, 0.13, 0, 1.6, 0.2, 1.6], door: [-0.3, 0.05, 0, 1.75, 0.1, 1.02], radiator: [0, 0.27, 0, 0.66, 0.46, 1.35], planks: [0, 0.17, 0, 1.4, 0.34, 4.3], mgun: [0, 0.2, 0, 0.35, 0.4, 1.5], battery: [0, 0.2, 0, 0.52, 0.42, 0.32], fuel: [0, 0.28, 0, 0.36, 0.56, 0.2], giant: [0, 0.4, 0, 0.7, 0.72, 0.7], pack: [0, 0.26, 0, 0.44, 0.5, 0.3], small: [0, 0.11, 0, 0.24, 0.22, 0.24] };
export function movers(g) {
  const s = g.S, l = []; let rest = null;
  const add = (space, parts, x, y, z, m, vx = 0, vz = 0) => { for (const q of placed(parts, x, y, z, m)) { q.space = space; q.vx = vx; q.vz = vz; l.push(q); } }, going = v => [-Math.sin(v.yaw) * v.v, -Math.cos(v.yaw) * v.v];
  add('out', s.mode === 'jeep' ? [...JEEP, DRIVER] : JEEP, s.jeep.x, s.jeep.y, s.jeep.z, axes(s.jeep.yaw, s.jeep.pitch, s.jeep.bank), ...going(s.jeep));
  add(s.boat.space, s.mode === 'boat' ? [...BOAT, DRIVER] : BOAT, s.boat.x, 0, s.boat.z, axes(s.boat.yaw), ...going(s.boat));
  add('out', s.mode === 'bike' ? [...BIKE, RIDER] : BIKE, s.bike.x, s.bike.y, s.bike.z, axes(s.bike.yaw, s.bike.pitch, s.bike.bank), ...going(s.bike));
  const has = n => s.plane.out || s.fitted.some(id => ITEMS[id].part === n), q = s.plane.out ? { ...s.plane, y: s.plane.y - 0.35, roll: s.plane.bank } : (rest = g.planeRest ||= planePose(g.w)); add('out', planeParts(has), q.x, q.y, q.z, axes(q.yaw, q.pitch, q.roll), ...(rest ? [] : going(s.plane)));
  const c = trackAt(s.cart.s, s.cart.right); add('mine', [[0, 0.68, 0, 1.35, 1.3, 1.9]], c.x, 0, c.z, axes(c.rot));
  add('below', [[0, 0.24, 0, 2.2, 0.46, 1.4], [-0.38, 0.85, 0, 0.46, 0.9, 1], [0.68, 0.75, 0, 0.16, 0.7, 0.9]], s.trolley, 0, TUNNEL.z, axes(0), s.mode === 'trolley' ? g.tv || 0 : 0);
  l.push(Object.assign(egg(g.shell.x, 0.15, g.shell.z, 0.36, 0.3), { space: 'below', vx: 0, vz: 0 }));
  for (const id in s.items) { const i = s.items[id]; if (i.at === 'world' && i.space === s.space && id !== 'cavemap') add(i.space, [LOOSE[id] || (ITEMS[id].kind === 'pack' && id.startsWith('chute') ? LOOSE.pack : LOOSE.small)], i.x, i.y, i.z, axes(i.yaw || 0)); }
  return l;
}
