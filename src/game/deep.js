// Spoilers! Driving the little submarine, its dials, and who comes to look at it. No three.js.
import { clamp } from '../world/maths.js';
import { along, DOCK, FAR, GOODS, NORTH, RING, roof, seabed, SIGHTS, toSub, TRENCH, WHALE, where } from '../world/deep.js';
import { catchable, grab, moor, pose, under, unload } from './subs.js';

export const DIALS = [
  { id: 'lights', name: 'Lights', marks: ['Off', 'On', 'Bright', 'DISCO'], keys: '1' },
  { id: 'sonar', name: 'Sonar', marks: ['Off', 'Near', 'Far'], keys: '2' },
  { id: 'lunch', name: 'Sandwich', marks: ['Cheese', 'Jam', 'Sardine'], keys: '3' }];
const LUNCH = ['A cheese sandwich, out of the hatch. The fish love it!', 'Jam. The fish are not sure about jam. Oh, now they are.', 'Sardine. Awkward. They ate it anyway.'];
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), BERTH = { x: 0, z: 2 }, CLIMB = 3.4;
export const whaleAt = t => { const a = -t * 0.035; return { x: WHALE.x + Math.cos(a) * WHALE.r, y: WHALE.y + Math.sin(t * 0.2) * 1.5, z: WHALE.z + Math.sin(a) * WHALE.r, yaw: -a }; };

export function board(g, id = g.S.sub || 'yellow') {
  const at = g.S.subs[id]; g.S.sub = id; delete at.dry;
  g.sub = { id, x: at.x, z: at.z, y: at.y || 0, yaw: at.yaw, v: 0, vy: 0, lever: 0, afloat: true, part: where(at.x, at.z).part, dials: { lights: 1, sonar: 0, lunch: 0 }, crumbs: 0, toots: 0, ping: 0, bonk: 0, t: 0, sea: 0 };
  g.sea = { shark: null, sharkRest: 0, squid: null, squidRest: 0, leap: 0 }; g.S.sights ||= [];
}
export const found = g => (g.S.sights || []).length;
function spot(g, id) { const s = g.S; if (s.sights.includes(id)) return false; s.sights.push(id); s.quiet = 0; const k = SIGHTS.find(q => q.id === id); g.say(k.text, 5); g.on('sound', 'gem'); if (s.sights.length === SIGHTS.length) { g.page('voyage'); g.on('sound', 'fanfare'); } return true; }

// The dive lever: 1 rises, -1 sinks, and 0 stays at this depth. It stays where it is put.
export function setLever(g, n) {
  const u = g.sub; if (g.S.mode !== 'sub' || !u) return false; n = clamp(n, -1, 1); if (n === u.lever) return false; u.lever = n; u.hit = 0; g.S.did.lever = true; g.on('sound', 'click');
  if (n < 0 && u.y > -0.5) { g.on('sound', 'dive'); g.say('Dive! Dive! Dive!', 2); } return true;
}
export function turnDial(g, id, by) {
  if (id === 'lever') return g.sub ? setLever(g, g.sub.lever + by) : false;
  const u = g.sub, d = DIALS.find(k => k.id === id); if (g.S.mode !== 'sub' || !u || !d) return false; const n = d.marks.length, was = u.dials[id];
  u.dials[id] = (was + by + n) % n; g.S.did['dial' + id] = true; g.on('sound', 'click');
  if (id === 'lunch') { u.crumbs = 10; g.say(LUNCH[u.dials.lunch], 3); }
  if (id === 'lights' && u.dials.lights === 3) g.say('DISCO!', 2); return true;
}
export function toot(g) { const u = g.sub; g.on('sound', 'toot'); u.toots++; u.tooted = 1.5; g.sea.leap = 3; if (g.sea.squid?.phase !== 'hug') g.say(['PAAARP!', 'Paaarp. All the fish jump.', 'PAAARP! Somebody far away goes "paarp" back.'][u.toots % 3], 2); }
export const docked = g => !!moor(g);

// The free space at a place: how high and how low the submarine can be there.
function band(u) {
  let lo = -1e3, hi = 1e3, d = 1e3; const sn = Math.sin(u.yaw), cs = Math.cos(u.yaw);
  for (const k of [-6, 0, 6]) { const x = u.x + sn * k, z = u.z + cs * k, q = where(x, z); lo = Math.max(lo, seabed(x, z, q) + 2.5); hi = Math.min(hi, roof(x, z, q) - 3); d = Math.min(d, q.d); }
  return { lo, hi: Math.min(hi, 0), d };
}
export function subStep(g, i, dt) {
  const u = g.sub, S = g.S, E = g.sea, held = E.squid?.phase === 'hug', { view, p } = g; u.t += dt; u.bonk = Math.max(0, u.bonk - dt); u.crumbs = Math.max(0, u.crumbs - dt); u.tooted = Math.max(0, (u.tooted || 0) - dt); E.leap = Math.max(0, E.leap - dt);
  const top = i.run ? 11 : 7.5, want = held ? 0 : i.fwd > 0 ? i.fwd * top : i.fwd * 3.5; u.v += (want - u.v) * Math.min(1, dt * (held ? 3 : 0.8));
  const turn = held ? 0 : -i.side * 0.6 * dt * (0.45 + Math.min(1, Math.abs(u.v) / 3) * 0.55), old = { x: u.x, z: u.z, y: u.y, yaw: u.yaw }; u.yaw += turn; view.yaw += turn;
  if (i.idle > 1.5 && Math.abs(u.v) > 1) { view.yaw -= wrap(view.yaw - u.yaw) * Math.min(1, dt * 1.5); view.pitch -= view.pitch * Math.min(1, dt * 1.5); }
  u.x -= Math.sin(u.yaw) * u.v * dt; u.z -= Math.cos(u.yaw) * u.v * dt;
  // Walls push it back and turn it along them, so it slides and never sticks.
  for (const k of [-6.4, 0, 6.4]) for (let n = 0; n < 2; n++) {
    const x = u.x + Math.sin(u.yaw) * k, z = u.z + Math.cos(u.yaw) * k, d = where(x, z).d, room = 2.6; if (d >= room) break;
    const e = 0.4; let gx = where(x + e, z).d - where(x - e, z).d, gz = where(x, z + e).d - where(x, z - e).d; const l = Math.hypot(gx, gz); if (l < 1e-4) break; gx /= l; gz /= l; const out = Math.min(0.5, room - d);
    u.x += gx * out; u.z += gz * out; if (k) { const side = gx * Math.cos(u.yaw) - gz * Math.sin(u.yaw), a = -side * Math.sign(k) * -1 * out * 0.12; u.yaw += a; view.yaw += a; }
    if (Math.abs(u.v) > 3 && u.bonk <= 0 && out > 0.02) { u.bonk = 1.2; g.on('sound', 'bump'); } u.v -= u.v * Math.min(1, dt * 1.2);
  }
  { const end = k => where(u.x + Math.sin(u.yaw) * k, u.z + Math.cos(u.yaw) * k), a = end(-6.4), b = end(6.4); if (a.d < 2.9 && b.d < 2.9) { const w = a.part === 'dock' ? 0 : along(a.s).yaw, e = wrap(w - u.yaw), t = (Math.abs(e) > Math.PI / 2 ? wrap(e + Math.PI) : e), s = Math.sign(t) * Math.min(Math.abs(t), dt * 0.7); u.yaw += s; view.yaw += s; } } // jammed across the way: swing round to lie along it
  const room = () => { const b = band(u); low = Math.min(0, b.lo > b.hi ? (b.lo + b.hi) / 2 : b.lo); high = Math.max(low, b.hi); }; let low, high; room();
  if (u.y - high > 1.6 || low - u.y > 3.2) { // the way on is lower, or a wall
    const deeper = u.y - high > 1.6; Object.assign(u, old); u.v *= -0.35; if (u.bonk <= 0) { u.bonk = 2.5; g.on('sound', 'bump'); g.say(deeper ? 'Bonk! The way on is lower down. Push the lever DOWN.' : 'Bump. Too low here. Up a bit.', 3); }
    room();
  }
  { const b = band(u); if (b.lo > b.hi) { const e = 0.5, gx = where(u.x + e, u.z).d - where(u.x - e, u.z).d, gz = where(u.x, u.z + e).d - where(u.x, u.z - e).d, l = Math.hypot(gx, gz) || 1; u.x += gx / l * 1.5 * dt; u.z += gz / l * 1.5 * dt; } } // pinched between a bank and a low roof: ease out to the middle
  const goal = u.lever > 0 ? high : u.lever < 0 ? low : clamp(u.y, low, high), aim = clamp(goal, low, high);
  u.vy += (clamp((aim - u.y) * 0.9, -CLIMB, CLIMB) - u.vy) * Math.min(1, dt * 3); if (held) u.vy *= 0.9; u.y = clamp(u.y + u.vy * dt, Math.min(low, u.y + 3 * dt), Math.max(high, u.y - 3 * dt)); if (Math.abs(aim - u.y) < 0.02) u.y = aim;
  { const end = u.lever < 0 && u.y < low + 0.3 ? 'floor' : u.lever > 0 && u.y > high - 0.3 && high < -0.5 ? 'roof' : ''; if (end && end !== u.end && !(u.told > 0)) { g.say(end === 'floor' ? 'Bump. That is the bottom.' : 'Bump. That is the roof.', 2); u.told = 12; } u.end = end; u.told = Math.max(0, (u.told || 0) - dt); } // so it is plain why the lever does nothing
  const other = Object.entries(S.subs).find(([id, v]) => id !== u.id && !v.dry && Math.hypot(v.x - u.x, v.z - u.z) < 7 && u.y > -4)?.[1]; if (other) { const dx = u.x - other.x, dz = u.z - other.z, l = Math.hypot(dx, dz) || 1; u.x += dx / l * 2 * dt; u.z += dz / l * 2 * dt; }
  const q = where(u.x, u.z), was = u.part; u.part = q.part; if (was !== q.part && !under(u.y) && (was === 'sea' || q.part === 'sea')) g.on('fade'); if (u.under !== u.y < -1.5) { if (u.under !== undefined) g.on('sound', 'splash'); u.under = u.y < -1.5; }
  gates(g, u, q);
  if (q.part === 'sea' && q.off > FAR) { const e = 2, home = Math.atan2(where(u.x + e, u.z).off - where(u.x - e, u.z).off, where(u.x, u.z + e).off - where(u.x, u.z - e).off), a = wrap(home - u.yaw) * Math.min(1, dt * 1.2); u.yaw += a; view.yaw += a; if (!(u.far > 0)) { g.say('Nothing but blue out there. Back to the island.', 3); u.far = 8; } } u.far = Math.max(0, (u.far || 0) - dt);
  if (Math.hypot(u.x - RING.x, u.y + 1 - RING.y, u.z - RING.z) < RING.r - 0.5) { Object.assign(u, BERTH, { y: 0, yaw: 0, v: 0, vy: 0 }); u.lever = 0; view.yaw = 0; view.pitch = 0; E.shark = null; g.on('fade'); g.on('sound', 'splash'); if (!S.sights.includes('ring')) S.sights.push('ring'); g.say('WHOOOOSH! Round the bend, up the pipe and... pop! Back in the dock.', 5); }
  Object.assign(S.subs[u.id], { x: u.x, z: u.z, yaw: u.yaw, y: 0 }); { const v = pose(u); Object.assign(p, { x: v.x, z: v.z, y: v.y, mode: 'foot', on: true, speed: 0 }); } visitors(g, u, q, dt); u.sonarText = sonar(g, u, dt);
}
// The sea cave on the real north coast, and the lagoon beyond it, are two places joined by a short fade.
function gates(g, u, q) {
  const m = g.w.sites.seaMouth, turn = to => { g.view.yaw += to - u.yaw; u.yaw = to; };
  if (q.part === 'sea') { const at = toSub(m.x, m.z), inward = toSub(0, 0, m.yaw).yaw + Math.PI; if (Math.hypot(u.x - at.x, u.z - at.z) > 11.5 || Math.cos(u.yaw - inward) < 0.3) return; Object.assign(u, { x: NORTH, z: 35 }); turn(0); u.v = Math.min(u.v, 4); g.page('cave'); if (under(u.y)) g.page('beneath'); g.on('fade'); u.part = 'lagoon'; }
  else if (q.part === 'lagoon' && u.z > 40.5) { const l = Math.hypot(m.outX - m.x, m.outZ - m.z), k = 23 / l, at = toSub(m.x + (m.outX - m.x) * k, m.z + (m.outZ - m.z) * k, m.yaw); Object.assign(u, { x: at.x, z: at.z }); turn(at.yaw); u.v = 4; g.on('fade'); u.part = 'sea'; }
}
function sonar(g, u, dt) { // a ping, and which way the nearest new thing is
  const reach = [0, 90, 700][u.dials.sonar]; if (!reach) return ''; u.ping -= dt; if (u.ping < 0) { u.ping = 3; g.on('sound', 'ping'); }
  let best = null, n = reach; for (const k of SIGHTS) { if (g.S.sights.includes(k.id)) continue; const at = k.at || (k.id === 'squid' ? [TRENCH.x, -45, TRENCH.z] : k.id === 'whale' ? Object.values(whaleAt(g.S.t)) : null); if (!at) continue; const d = Math.hypot(at[0] - u.x, at[2] - u.z); if (d < n) { n = d; best = at; } }
  if (g.S.subs[u.id].arm && !g.S.subs[u.id].load) for (const id of GOODS) { const k = g.S.items[id]; if (k.at !== 'deep') continue; const d = Math.hypot(k.x - u.x, k.z - u.z); if (d < n) { n = d; best = [k.x, k.y, k.z]; } }
  if (!best) return 'Ping. Nothing new'; const a = wrap(Math.atan2(u.x - best[0], u.z - best[2]) - u.yaw), way = Math.abs(a) < 0.35 ? 'ahead' : Math.abs(a) > 2.5 ? 'behind' : a > 0 ? 'left' : 'right';
  return `Ping! Something ${way}, ${Math.round(n / 5) * 5} m`;
}
function visitors(g, u, q, dt) {
  const S = g.S, E = g.sea, sea = q.part === 'sea'; if (sea) u.sea += dt;
  for (const k of SIGHTS) if (k.at && !S.sights.includes(k.id) && Math.hypot(u.x - k.at[0], u.z - k.at[2]) < k.r && u.y < -1.5 && !E.shark && !E.squid) { spot(g, k.id); break; }
  { const w = whaleAt(S.t); if (sea && u.y < -1.5 && Math.hypot(w.x - u.x, w.y - u.y, w.z - u.z) < 38 && !E.shark && !E.squid && spot(g, 'whale')) g.on('sound', 'whale'); }
  // The shark: comes out of the blue, goes round and round, and looks in at the window.
  E.sharkRest -= dt; const deep = Math.hypot(u.x - TRENCH.x, u.z - TRENCH.z) < TRENCH.r + 12;
  if (!E.shark && !E.squid && sea && !deep && u.sea > 25 && E.sharkRest < 0 && u.y < -5 && q.d > 30) { E.shark = { t: 0, said: 0 }; g.on('sound', 'shark'); }
  if (E.shark) {
    const k = E.shark; k.t += dt; const t = k.t, T = 30, r = t < 6 ? 60 - t * 7.5 : t < 16 ? 15 : t < 18 ? 15 - (t - 16) * 2.4 : t < 23 ? 10.2 : 10.2 + (t - 23) * 9, a = t < 6 ? 0.5 * (1 - t / 6) : t < 16 ? (t - 6) / 10 * Math.PI * 2 : 0, f = u.yaw + a;
    const x = u.x - Math.sin(f) * r, z = u.z - Math.cos(f) * r, y = u.y + 0.1 + Math.sin(t) * 0.4; let yaw = k.x === undefined ? u.yaw + Math.PI : Math.atan2(k.x - x, k.z - z); if (t > 16.5 && t < 23) yaw = u.yaw + Math.PI; if (t >= 23) yaw = u.yaw + 0.3; k.yaw = k.yaw === undefined ? yaw : k.yaw + wrap(yaw - k.yaw) * Math.min(1, dt * 3); k.x = x; k.y = Math.max(y, seabed(x, z) + 1.5); k.z = z; k.grin = clamp((t - 17) * 1.5, 0, 1) * clamp((23 - t) * 2, 0, 1);
    for (const [n, when, text] of [[1, 2, null], [2, 11, 'Round and round. Please do not be hungry.'], [3, 18.5, 'It is looking RIGHT at me. It has something stuck in its teeth. It is... a sandwich wrapper.'], [4, 23.5, 'Off it goes. I think it only wanted lunch.']]) if (k.said < n && t > when) { k.said = n; if (n === 1) { if (!spot(g, 'shark')) g.say('The shark is back! Hello, Smiler.', 4); } else g.say(text, 4); }
    if (t > T) { E.shark = null; E.sharkRest = 100; }
  }
  // The squid: an eye in the dark, then eight arms round the window. It always lets go.
  E.squidRest -= dt;
  if (!E.squid && !E.shark && E.squidRest < 0 && u.y < -21 && Math.hypot(u.x - TRENCH.x, u.z - TRENCH.z) < 36) { E.squid = { phase: 'eye', t: 0, toots: u.toots, wake: 0, hold: 0 }; spot(g, 'squid') || g.say('The eye is open again. I think it missed me.', 4); g.on('sound', 'squid'); }
  if (E.squid) {
    const k = E.squid; k.t += dt; const next = (phase, text, noise) => { k.phase = phase; k.t = 0; if (text) g.say(text, 5); if (noise) g.on('sound', noise); };
    k.wake = Math.min(1, k.wake + dt * 0.5); k.hold = clamp(k.hold + (k.phase === 'hug' || k.phase === 'dance' ? dt * 0.8 : -dt * 0.9), 0, 1);
    if (k.phase === 'eye' && k.t > 4.5) next('hug', 'A GIANT SQUID! It has got us! Try the dials! The LIGHTS!', 'squid'); 
    else if (k.phase === 'hug') { if (u.dials.lights === 3 && k.t > 1) { next('dance', 'It LOVES the disco. It is dancing. All ten arms are dancing!', 'fanfare'); S.seen.disco = 1; } else if (u.toots - k.toots >= 3) next('bye', 'Three toots, and it lets go. It has gone all shy.', 'squid'); else if (k.t > 16) next('bye', 'It only wanted a cuddle. Bye, squid!', 'squid'); }
    else if (k.phase === 'dance' && k.t > 8) next('bye', 'One last wave, a puff of ink, and it is gone. Best party ever.', 'splash');
    else if (k.phase === 'bye' && k.t > 7) { E.squid = null; E.squidRest = 70; }
  }
}
// What the action button does in here: get out, put something down, grab something, or toot.
export function subAct(g) {
  const u = g.sub, v = g.S.subs[u.id], m = Math.abs(u.v) < 2.5 ? moor(g) : null, id = catchable(g); if (m) return v.load ? { label: 'Put it on the jetty', run: () => unload(g, m) } : { label: 'Get out', run: () => g.stop() };
  return id ? { label: v.arm ? 'Grab it' : 'What is that?', run: () => grab(g, id) } : { label: 'Toot the hooter', run: () => toot(g) };
}
export { along, DOCK };
