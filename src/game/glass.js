// Spoilers! Glass Island: flower tea, what each flower does for two minutes, and everything there is to press E on. No three.js.
import { EDGE } from '../world/isles.js';
import { place } from '../player.js';
import { clamp } from '../world/maths.js';
import { under } from './soar.js';
import { hitsWall } from './vehicles.js';
import { DRUNK, HEAPS, SHELF, TEAS } from './text.js';

export const LASTS = 120, BREW = 6; // seconds
export const FLOWERS = Object.keys(TEAS); // in the order of their beds. What each one does is its `does`: poison, fly or zoom
const GLIDE = [11, 16], DESCENT = 3, TOP = 60, ZOOM = 1.9, QUICKEST = 4, WEAK = 0.55; // m/s usual and fast, m/s when the tea has worn off, metres, and times the usual pace
const pick = (g, key, list) => { const n = g.S.seen[key] || 0; g.S.seen[key] = n + 1; return list[n % list.length]; };

export function freshGlass(g, put) {
  const S = g.rooms.glass.spots; put('teabook', S.teabook, 'glass'); put('matches', S.matches, 'glass'); put('teapot', S.teapot, 'glass'); FLOWERS.forEach((id, i) => put(id, S.beds[i], 'glass'));
  return { tea: { water: false, pot: false, fire: false, flower: null, brew: 0, cup: null }, effect: null }; // flower: in the pot. cup: the flower its tea was made from. effect: { kind: a flower, left: seconds }
}
export function setGlass(g) { // make the fireplace agree with the state
  const { tea } = g.S; for (const f of g.rooms.glass.folk) { if (f.kind === 'campfire') f.lit = tea.fire; else if (f.kind === 'teapot') { f.hidden = !tea.pot; f.steam = tea.pot && tea.fire ? (tea.brew > 0 ? 2 : 1) : 0; } else if (f.kind === 'cup') f.hidden = !tea.cup; }
}
const regrow = (g, id) => { const [x, y, z, yaw] = g.rooms.glass.spots.beds[FLOWERS.indexOf(id)]; g.S.items[id] = { at: 'world', space: 'glass', x, y, z, yaw }; };
const picked = g => FLOWERS.find(id => g.has(id));
export function pickFlower(g, id) { // one at a time: the one he had goes back
  const was = FLOWERS.find(f => f !== id && g.has(f)); if (was) regrow(g, was);
  g.say(was ? `One ${TEAS[id].name}. I put the ${TEAS[was].name} back. It looked relieved.` : `Snip. One ${TEAS[id].name}. I am NOT going to lick it.`, 4);
}

export function glassThings(g, add, sound, say) {
  const s = g.S, { tea } = s, S = g.rooms.glass.spots, note = id => { g.page(id); g.on('note', { page: id }); }, mine = picked(g), pot = s.hand === 'teapot';
  add('barrel', S.barrel, 0.9, pot && !tea.water ? 'Fill the pot' : 'Look in the rain barrel', () => {
    if (pot && !tea.water) { tea.water = true; s.quiet = 0; sound('splash'); return say('Glug, glug, glug. Fresh rain, and only one leaf.'); } say(pot ? 'The pot is full already.' : pick(g, 'barrel', ['Rain, straight off the glass roof. Lovely and clean.', 'There is a boy in there, looking up at me. Handsome.']));
  }, { reach: 1.8 });
  const doing = tea.cup ? [`Drink the ${TEAS[tea.cup].name} tea`, () => drink(g)]
    : tea.brew > 0 ? ['Watch the pot', () => say('A watched pot never... oh, it is nearly done.')]
    : pot ? [tea.water ? 'Hang the pot on the hook' : 'Look at the hook', () => { if (!tea.water) return say('Tea with no water in it is only a hot pot. There was a rain barrel by the front door.', 5); s.hand = null; s.items.teapot.at = 'used'; tea.pot = true; s.quiet = 0; sound('fit'); say(tea.fire ? 'Clink. It is warming up already.' : 'Clink. A perfect fit. Now, a fire.'); }]
    : !tea.fire ? g.has('matches') ? ['Light the fire', () => { tea.fire = true; s.quiet = 0; sound('fizz'); say(tea.pot ? 'Scritch. Whoomph! The water is starting to sing.' : 'Scritch. Whoomph! Now it only wants a pot.'); }] : ['Look at the fireplace', () => { g.page('fireplace'); say('A fireplace in a garden, with a hook for a pot, and dry wood. And no matches. There are never any matches.', 5); }]
    : !tea.pot ? ['Look at the hook', () => say('A nice fire, and an empty hook. I need a pot of water.')]
    : !g.has('teabook') ? ['Look at the pot', () => say('Hot water. I do not know how to make tea out of a flower. There must be a BOOK about it.', 5)]
    : mine ? [`Make ${TEAS[mine].name} tea`, () => { regrow(g, mine); tea.flower = mine; tea.brew = BREW; s.quiet = 0; sound('splash'); say('Plop. Now I wait until it whistles.'); }]
    : ['Look at the pot', () => say('The water is hot. It wants a flower. One of them is not poisonous. Probably.', 5)];
  add('brew', S.brew, 1.1, doing[0], doing[1], { reach: 1.8 });
  if (tea.cup) add('cup', S.cup, 0.5, `Drink the ${TEAS[tea.cup].name} tea`, () => drink(g), { item: true, reach: 2.4 });
  S.shelves.forEach((q, i) => add('shelf' + i, q, 1.5, 'Read a book', () => { sound('pick'); say(SHELF[i], 5); }, { last: true }));
  add('snapper', S.beds[5], 1, 'Feed the snapper', () => { sound('munch'); say(pick(g, 'snapper', ['I give it a crust. SNAP! It would like another. It would like my arm.', 'SNAP! It burps. It smells of crust.', 'I only said hello, and it ate my button.'])); });
  add('warning', S.warning, 1, 'Read the sign', () => note('poison'));
  add('fridge', S.fridge, 0.8, 'Open the fridge', () => { sound('click'); say(pick(g, 'fridge', ['One sandwich. It is older than me. It has FUR.', 'I think the sandwich moved.', 'I close the door, very slowly. Goodnight, sandwich.'])); });
  add('bath', S.bath, 0.9, 'Look in the bath', () => { sound('squeak'); say(pick(g, 'bath', ['Green water, and a rubber duck. The duck has seen things.', 'Squeak. Hello again, duck.'])); });
  add('van', S.van, 1, 'Beep the horn', () => { sound('horn'); say(pick(g, 'van', ['Beeeep! No wheels, no engine, no doors. Excellent horn.', 'Beeeep! A seagull beeps back.'])); });
  S.heaps.forEach((q, i) => add('heap' + i, q, 2.2, 'Rummage', () => { sound('bump'); say(HEAPS[((s.seen.rummage = (s.seen.rummage || 0) + 1) - 1) % HEAPS.length], 4); }, { reach: 2, last: true }));
}
function drink(g) {
  const s = g.S, id = s.tea.cup, { does, drunk } = TEAS[id], good = does !== 'poison', first = good && !s.seen.goodtea; if (g.aloft) land(g); s.tea.cup = null; s.effect = { kind: id, left: LASTS }; s.quiet = 0; g.warned = false;
  g.on('sound', 'slurp'); g.on('sound', good ? 'fanfare' : 'squeak'); g.page(good ? 'tea' + does : 'teabad'); if (good) s.seen.goodtea = 1; g.say((first ? 'Slurp. ' : '') + drunk, 6);
}

// ---- what the tea does ----
export const teaDoes = g => (g.S?.effect ? TEAS[g.S.effect.kind].does : null);
export const teaText = g => { const e = g.S?.effect; if (!e) return ''; const t = Math.ceil(e.left); return `${TEAS[e.kind].feels} ${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`; };
// How he walks: his own pace, and the keys, a bit changed.
export function teaPace(g) { const does = teaDoes(g), pace = g.pace ?? 1; return does === 'zoom' ? Math.max(pace, Math.min(QUICKEST, pace * ZOOM)) : does === 'poison' ? pace * WEAK : pace; }
export function teaKeys(g, i) {
  if (teaDoes(g) !== 'poison' || g.p.mode === 'ladder') return i; const { kind, left } = g.S.effect, a = Math.sin(left * 1.5) * (kind === 'wobbleweed' ? 0.85 : 0.45), c = Math.cos(a), n = Math.sin(a), { fwd = 0, side = 0 } = i; return { ...i, fwd: fwd * c + side * n, side: side * c - fwd * n };
}
// Returns whether he is in the air, or has just lifted off.
export function teaFlight(g, i) {
  const { p } = g; if (g.aloft) return true; if (teaDoes(g) !== 'fly' || !i.jump || p.mode === 'ladder') return false;
  g.aloft = true; g.air = { vx: 0, vy: 3, vz: 0, t: 0 }; Object.assign(p, { mode: 'fly', on: false, vy: 0, bit: null, back: null, slide: 0, duck: false }); g.S.did.tea = true; return true;
}
function land(g, heavy) { // on his feet again, or in the Life Raft
  const { p } = g, w = g.sp(), { safe } = p, q = under(g, heavy); g.aloft = false; if (q.sinks && safe) { place(w, p, safe[0], safe[1], safe[2] + 0.5); g.soft = 1; g.on('fade'); return; }
  place(w, p, p.x, p.z, p.y + 0.5); if (!q.firm && safe) p.safe = safe; g.soft = 1;
}
export function glideStep(g, i, dt, heavy) { // like Superman, but slower, and walls and roofs are solid
  const { p, view, air } = g, w = g.sp(), on = teaDoes(g) === 'fly', sn = Math.sin(view.yaw), c = Math.cos(view.yaw), flat = on ? Math.cos(view.pitch) : 1, v = on ? GLIDE[i.run ? 1 : 0] : 5, up = on && (i.rise || i.jump);
  const gx = -sn * flat * i.fwd + c * i.side, gz = -c * flat * i.fwd - sn * i.side, gy = on ? Math.sin(view.pitch) * i.fwd + (up ? 1 : 0) - (i.sink ? 1 : 0) : 0, n = Math.max(1, Math.hypot(gx, gy, gz)), k = Math.min(1, dt * 5);
  air.t += dt; air.vx += (gx / n * v - air.vx) * k; air.vz += (gz / n * v - air.vz) * k; air.vy += ((on ? gy / n * v : -DESCENT) - air.vy) * k; Object.assign(p, { mode: 'fly', on: false, vy: 0 });
  const steps = Math.max(1, Math.ceil(dt * 60)), h = dt / steps, hits = (x, y, z) => hitsWall(w, x, z, y, 0.4), far = (x, z) => w.offshore(x, z) - EDGE; let floor = 0;
  for (let j = 0; j < steps; j++) {
    const stuck = hits(p.x, p.y, p.z), free = (x, y, z) => stuck || !hits(x, y, z), x = p.x + air.vx * h, z = p.z + air.vz * h, out = far(p.x, p.z);
    if (free(x, p.y, p.z) && !(far(x, p.z) > Math.max(0, out))) p.x = x; else air.vx = 0; if (free(p.x, p.y, z) && !(far(p.x, z) > Math.max(0, out))) p.z = z; else air.vz = 0;
    floor = Math.max(w.surface(p.x, p.z, p.y + 0.75).h, w.waterLevel(p.x, p.z)); const y = Math.min(p.y + air.vy * h, Math.max(TOP, p.y)); if (air.vy < 0 || free(p.x, y, p.z)) p.y = y; else air.vy = 0; p.y = Math.max(p.y, floor);
  }
  p.high = p.under = p.y; p.speed = clamp(Math.hypot(air.vx, air.vy, air.vz), 0, 39); if (air.t > 0.5 && !up && p.y <= floor + 0.03) land(g, heavy);
}
export function glassStep(g, dt) {
  const s = g.S, e = s.effect; if (s.space !== 'glass') { s.effect = null; g.aloft = false; return; } if (g.aloft && (g.flying || g.p.mode !== 'fly')) g.aloft = false;
  const { tea } = s; if (tea.brew > 0) { tea.brew -= dt; if (tea.brew <= 0) { Object.assign(tea, { brew: 0, cup: tea.flower, flower: null }); g.on('sound', 'kettle'); g.say('Wheeeee! It is whistling. I have poured a cup, and put it on the shelf over the fire.', 5); } } setGlass(g);
  if (!e) return; e.left -= dt; if (e.left <= 10 && !g.warned) { g.warned = true; g.on('sound', 'tick'); if (TEAS[e.kind].does === 'fly' && g.aloft) g.say('My feet are getting heavy. Time to come down!', 4); }
  if (e.left <= 0) { s.effect = null; g.warned = false; g.say(g.aloft ? 'The tea has worn off. Down... I... float...' : DRUNK[TEAS[e.kind].does], 5); }
}
