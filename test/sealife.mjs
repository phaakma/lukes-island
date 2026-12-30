// Scripted checks on the whales and dolphins: far enough out, easy to see from the Mountain, and up and down the river.
import { buildWorld, U, V, X, Z } from '../src/world/world.js';
import { SUMMIT } from '../src/world/layout.js';
import { boatFits } from '../src/game/vehicles.js';
import { DOLPHIN, fromShore, inSight, makeSealife, RIVER_RUN, SHORE, WEST, WHALE } from '../src/world/sealife.js';

const w = buildWorld(), life = makeSealife(w); let failed = 0;
const check = (name, ok, detail = '') => { if (!ok) failed++; console.log(ok ? 'ok  ' : 'FAIL', name.padEnd(52), detail); };
const ends = (a, n) => [-n / 2, 0, n / 2].map(d => [a.x + Math.sin(a.yaw) * d * a.size, a.z + Math.cos(a.yaw) * d * a.size]);
const sea = life.dolphins.filter(d => !d.river), pair = life.dolphins.filter(d => d.river), ex = X(SUMMIT[0]), ez = Z(SUMMIT[1]);

let near = 1e9, west = 1e9, aim = 9, fewest = 99, worst = 0, seen = [], snap = 0, touch = 1e9, up = 0, out = 0, was = null, shallow = 1e9, high = 0, last = null, who = 0;
for (let step = 0; step < 3600 * 10; step++) {
  life.step(0.1);
  for (const d of pair) { high = Math.max(high, Math.hypot(d.x - X(529), d.z - Z(785)) < 8 ? d.y : -9); shallow = Math.min(shallow, d.y - w.ground(d.x, d.z)); }
  { const y = V(pair[0].z), now = y < 470 ? 'top' : fromShore(pair[0].x, pair[0].z) > SHORE ? 'sea' : was; if (now !== was) { if (now === 'top') up++; if (now === 'sea' && was) out++; was = now; } }
  const yaws = [...life.whales, ...life.dolphins].map(a => a.yaw); if (last) yaws.forEach((y, i) => { const q = Math.abs(Math.atan2(Math.sin(y - last[i]), Math.cos(y - last[i]))); if (q > snap) { snap = q; who = i; } }); last = yaws;
  if (step % 50) continue;
  for (const [list, n] of [[life.whales, WHALE], [sea, DOLPHIN]]) for (const a of list) for (const [x, z] of ends(a, n)) { near = Math.min(near, fromShore(x, z)); }
  for (const [list, n] of [[life.whales, WHALE], [life.dolphins, DOLPHIN]]) for (const a of list) for (const [x, z] of ends(a, n)) { west = Math.min(west, x - WEST); for (const g of w.spots.guns) aim = Math.min(aim, Math.abs(Math.atan2(z - g.z, g.x - x))); }
  for (const a of life.whales) for (const b of life.whales) if (a !== b) touch = Math.min(touch, Math.hypot(a.x - b.x, a.z - b.z));
  if (step % 300) continue;
  const bearing = a => Math.atan2(a.x - ex, ez - a.z), clear = life.whales.filter(a => a.up && inSight(w, a.x, a.z, 1.5)).map(bearing);
  for (let k = 0; k <= 18; k++) { const n = clear.filter(b => Math.abs(Math.atan2(Math.sin(b - k * Math.PI / 18), Math.cos(b - k * Math.PI / 18))) < Math.PI / 4).length; if (n < fewest) { fewest = n; worst = k * 10; } }
  seen.push(life.dolphins.filter(a => a.up && inSight(w, a.x, a.z, 0.5)).length);
}
check(`whales and sea dolphins stay ${SHORE} m from land`, near >= SHORE, `${near.toFixed(0)} m`);
check('nobody is ever west of the island', west > 0, `${west.toFixed(0)} m to spare`);
check('the guns can never point at them', aim > 1.1, `${(aim * 180 / Math.PI).toFixed(0)} degrees from west at least. The guns turn 54`);
check('at least 6 whales looking north, east or south', fewest >= 6, `fewest ${fewest}, looking ${worst} degrees from north`);
const mean = seen.reduce((a, b) => a + b, 0) / seen.length; check('about 50 dolphins in sight all round', mean > 42 && mean < 70, `${mean.toFixed(0)} on average, fewest ${Math.min(...seen)}`);
check('whales do not swim through each other', touch > 20, `${touch.toFixed(0)} m apart`);
check('nobody turns in a snap', snap < 0.25, `${snap.toFixed(2)} in a tenth of a second, number ${who}`);
check('two dolphins go up the river and back out', pair.length === 2 && up >= 5 && out >= 5, `up ${up} times and out ${out} times in an hour, ${RIVER_RUN.length} m round`);
{ const bad = []; for (let i = 0; i < RIVER_RUN.length; i++) { const [a, c] = RIVER_RUN[i], [b, d] = RIVER_RUN[(i + 1) % RIVER_RUN.length]; if (!boatFits(w, a, c, Math.atan2(a - b, c - d))) bad.push(`${U(a).toFixed(0)},${V(c).toFixed(0)}`); } check('their way is clear of banks, jetty and bridge', !bad.length, bad.slice(0, 12).join(' ')); }
check('they stay off the river bed, and low at the bridge', shallow > 0.6 && high < 1, `${shallow.toFixed(1)} m of water below, ${high.toFixed(1)} m high`);
{ // a fast boat straight at a whale, and at the river pair
  for (const [name, a, deep] of [['whale', life.whales[0], -4], ['river dolphin', pair[0], -1.1]]) {
    const b = { x: a.x + 120, z: a.z, speed: 16.5 }; let y = 9; for (let i = 0; i < 1200; i++) { const dx = a.x - b.x, dz = a.z - b.z, n = Math.hypot(dx, dz); if (n < 3) { y = a.y; break; } b.x += dx / n * 16.5 / 60; b.z += dz / n * 16.5 / 60; life.step(1 / 60, [b]); }
    check(`a ${name} is under the Boat before it arrives`, y < deep, `${y.toFixed(1)} m`); } }
process.exitCode = failed ? 1 : 0;
