// Spoilers! The two submarines: where they are, where they can be left, and what the grapple arm can lift. No three.js.
import { GOODS, LOOT, NORTH, toSub, toWorld, where } from '../world/deep.js';
import { clamp } from '../world/maths.js';
import { ITEMS } from './text.js';

export const BERTH = { x: 0, z: 2, yaw: 0 }, CRADLE = { x: 34, z: 9, y: 3.7, yaw: Math.PI / 2 }, PEN = { x: NORTH - 5.4, z: 11, yaw: 0 };
export const NAMES = { yellow: 'Wobblegong', grey: 'Barnacle' }, DOCKSIDE = [48.6, 3];
export const freshSubs = () => ({ yellow: { ...BERTH, arm: false, load: null }, grey: { x: NORTH + CRADLE.x, z: CRADLE.z, yaw: CRADLE.yaw, dry: true, arm: false, load: null } });
export const freshBase = () => ({ turned: [], open: false });
export const under = y => y < -0.93; // the window is below the water

// Where a submarine is on the island: which space, and where in it. Under water, and in the river, that is the submarine's own place.
export function pose(u) {
  if (u.dry) return { space: 'sea', ...CRADLE }; const y = u.y || 0, { part } = where(u.x, u.z);
  if (part === 'dock' && !u.afloat) return { space: 'below', x: 54, y: 0, z: 3, yaw: 0 };
  if (!under(y) && part === 'sea') return { space: 'out', y, ...toWorld(u.x, u.z, u.yaw) }; if (!under(y) && part === 'lagoon') return { space: 'sea', x: u.x - NORTH, y, z: u.z, yaw: u.yaw };
  return { space: 'deep', x: u.x, y, z: u.z, yaw: u.yaw };
}
// The same, as a place on the map of the island, for the map rooms. Under the mountain it is straight on from the way in.
export function onMap(g, u) {
  if (u.x < NORTH / 2) return toWorld(u.x, u.z, u.yaw); const m = g.w.sites.seaMouth, l = Math.hypot(m.outX - m.x, m.outZ - m.z), ox = (m.outX - m.x) / l, oz = (m.outZ - m.z) / l, a = u.x - NORTH, b = u.z - 40;
  return { x: m.x + ox * b + oz * a, z: m.z + oz * b - ox * a, yaw: u.yaw + m.yaw + Math.PI };
}
// For a compass: a yaw in degrees round from north, and in letters.
export function bearing(yaw) { const deg = (Math.round(-yaw * 180 / Math.PI) % 360 + 360) % 360, i = Math.round(deg / 45) % 8; return { deg, mark: ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'][i], name: ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'][i] }; }
export const facing = (g, u) => bearing(onMap(g, u).yaw); // which way a submarine points
export const known = g => (g.S.base.open ? ['yellow', 'grey'] : ['yellow']);
// Everything that the map rooms follow: what it is, where it is now, and which way it points.
export function tracked(g) {
  const s = g.S, m = g.w.sites.seaMouth, l = [...known(g).map(id => ({ id, kind: 'sub', name: NAMES[id], ...onMap(g, g.sub?.id === id ? g.sub : s.subs[id]) })), { id: 'jeep', kind: 'jeep', name: 'Jeep', x: s.jeep.x, z: s.jeep.z, yaw: s.jeep.yaw }];
  l.push({ id: 'boat', kind: 'boat', name: 'Boat', ...(s.boat.space === 'sea' ? { x: m.x, z: m.z, yaw: m.yaw } : { x: s.boat.x, z: s.boat.z, yaw: s.boat.yaw }) });
  const q = s.plane.out ? s.plane : g.w.plane; l.push({ id: 'plane', kind: 'plane', name: 'Plane', x: q.x, z: q.z, yaw: q.yaw }); for (const k of g.w.wrecks) l.push({ id: k.name, kind: 'wreck', name: k.name, x: k.x, z: k.z, yaw: k.rot });
  if (s.bike?.ready) l.push({ id: 'bike', kind: 'bike', name: 'Motorbike', x: s.bike.x, z: s.bike.z, yaw: s.bike.yaw }); return l;
}
const SIDES = [['north', 0, -1], ['east', 1, 0], ['south', 0, 1], ['west', -1, 0]];
export function whereabouts(g, t) { // in words: "Boat: east side, by the water"
  const x = t.x + 500, y = t.z + 650, home = g.w.sample(t.x, t.z).home; if (home) return 'at the Home Island'; const a = (x - 530) / 330, b = (y - 660) / 500; const [n] = SIDES.map(([k, c, d]) => [k, a * c + b * d]).sort((p, q) => q[1] - p[1])[0];
  return Math.hypot(a, b) < 0.25 ? 'in the middle of the island' : `on the ${n} side`;
}

// Reading a map room's table: the first time a joke, and after that where one thing is, turn about.
export function chart(g, first, only) {
  const S = g.S, l = tracked(g).filter(t => t.kind !== 'wreck' && (!only || t.id === only)), n = S.seen.chart || 0; S.seen.chart = n + 1; const said = l.map(t => `${t.name}: ${whereabouts(g, t)}.`);
  if (only) return g.say(`${first} ${said[0]}`, 6); if (!n) return g.say(first, 6); const k = Math.ceil(said.length / 2); g.say((n % 2 ? said.slice(0, k) : said.slice(k)).join(' '), 7);
}
export const inDock = g => known(g).find(id => !g.S.subs[id].dry && where(g.S.subs[id].x, g.S.subs[id].z).part === 'dock');

// A place to step out: beside a jetty, or the dock. Null when there is none.
export function moor(g) {
  const u = g.sub; if (!u || u.y < -0.9) return null; const q = where(u.x, u.z); if (q.part === 'dock') return u.z > -12 && !known(g).some(id => id !== u.id && where(g.S.subs[id].x, g.S.subs[id].z).part === 'dock') ? { space: 'below', x: DOCKSIDE[0], z: DOCKSIDE[1], y: 0.5, dock: true } : null;
  const v = pose(u); if (v.space !== 'out' && v.space !== 'sea') return null; const s = g.ashore(v, v.space === 'out' ? g.w : g.rooms.sea, 9.5); return s && { space: v.space, x: s[0], z: s[1], y: s[2].top + 0.3 };
}
export function sendHome(g, id) { const v = g.S.subs[id]; delete v.dry; Object.assign(v, id === 'yellow' ? BERTH : PEN, { y: 0 }); return v; }

// ---- the grapple arm ----
const claw = u => [u.x - Math.sin(u.yaw) * 7.5, u.y - 1, u.z - Math.cos(u.yaw) * 7.5];
export function catchable(g) { const u = g.sub, c = claw(u); let best = null, n = 8.5; for (const id of LOOT) { const i = g.S.items[id]; if (i.at !== 'deep') continue; const d = Math.hypot(i.x - c[0], (i.y - c[1]) * 0.8, i.z - c[2]); if (d < n) { n = d; best = id; } } return best; }
export function grab(g, id) {
  const u = g.sub, S = g.S, v = S.subs[u.id]; if (!v.arm) return g.say(`${ITEMS[id].name[0].toUpperCase() + ITEMS[id].name.slice(1)}! But I have nothing to grab with. There must be an arm for this somewhere.`, 5);
  if (v.load) return g.say(`The claw is full. The ${ITEMS[v.load].name} should go to a jetty first.`, 4); v.load = id; S.items[id].at = 'sub'; S.items[id].moved = true; S.quiet = 0; g.on('sound', 'winch'); g.say(`Got it! The ${ITEMS[id].name}. Now to find a jetty.`, 4);
}
export function unload(g, m) { // on to the jetty, a little along from where Luke steps out
  const S = g.S, v = S.subs[g.sub.id], id = v.load, sp = m.space === 'out' ? g.w : g.rooms.sea; let spot = [m.x, m.z]; if (m.dock) spot = [47.4, id === 'ruby' ? 8.6 : 5 + S.landed.length % 3 * 1.1]; else for (const [a, b] of [[1.1, 0], [-1.1, 0], [0, 1.1], [0, -1.1]]) { const h = sp.surface(m.x + a, m.z + b, 3); if (h.deck && !Object.values(S.items).some(i => i.at === 'world' && i.space === m.space && Math.hypot(i.x - m.x - a, i.z - m.z - b) < 0.8)) { spot = [m.x + a, m.z + b]; break; } }
  const y = m.dock ? 0 : sp.surface(...spot, 3).h; Object.assign(S.items[id], { at: 'world', space: m.space, x: spot[0], y, z: spot[1], yaw: 0.6 }); v.load = null; S.quiet = 0; g.on('sound', 'winch'); if (id === 'ruby') { g.page('ruby'); return g.say('Down it goes. It glows, even out of the water. What is it FOR?', 5); }
  if (!S.landed.includes(id)) S.landed.push(id);
  const n = S.landed.length; if (n === GOODS.length) { g.page('salvage'); g.on('sound', 'fanfare'); g.say('That is the lot! The bottom of the sea is very tidy now.', 6); } else g.say(`Down it goes: the ${ITEMS[id].name}. That is ${n} of ${GOODS.length}.`, 4);
}

// What can be done with a submarine from outside it.
export function subThings(g, t) {
  const S = g.S; for (const id of known(g)) {
    const v = S.subs[id], q = pose(v); if (q.space !== S.space || q.space === 'below') continue; const hand = S.hand; { const s = Math.sin(q.yaw), c = Math.cos(q.yaw), k = clamp((g.p.x - q.x) * s + (g.p.z - q.z) * c, -5.5, 5.5); q.x += s * k; q.z += c * k; } // the nearest bit of it
    if (hand === 'grapple' && !v.arm && !v.dry) { t.push({ id: 'arm' + id, x: q.x, y: 1.2, z: q.z, r: 2, reach: 8, label: 'Bolt the grapple arm on', run: () => { S.hand = null; S.items.grapple.at = 'used'; v.arm = true; S.quiet = 0; g.on('sound', 'hammer'); g.page('arm'); g.say(`Clang, clang, twist. The ${NAMES[id]} has an arm!`, 5); } }); continue; }
    t.push({ id: 'sub' + id, x: q.x, y: 1.2, z: q.z, r: 2, reach: v.dry ? 4 : 8, label: v.dry ? 'Climb in and launch' : 'Climb into the submarine', hands: true, run: () => { if (v.dry) { sendHome(g, id); Object.assign(v, { x: NORTH + 1, z: 11, yaw: Math.PI }); g.dive(id); g.on('sound', 'splash'); S.quiet = 0; g.page('barnacle'); return g.say('Clunk. Rumble, rumble, rumble... SPLASH! The Barnacle is back in the sea.', 6); } g.dive(id); g.say([`Hello again, ${NAMES[id]}.`, 'Captain Luke, reporting for duty.'][(S.seen.board = (S.seen.board || 0) + 1) % 2], 3); } });
  }
}
export { toSub };
