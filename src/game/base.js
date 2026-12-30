// Spoilers! The submarine base: its notices, its screens, and the four hand-wheels that open the big doors. No three.js.
import { GATE, RIGHT, WHEELS } from '../world/base.js';
import { chart, inDock } from './subs.js';

const DRILL = [['drill1', 'notice', 'DOOR DRILL, PART 1\n\nYELLOW starts everything.\nThis includes custard.'], ['drill2', 'drill2', 'DOOR DRILL, PART 2\n\nBLUE is never first, and BLUE is never last.\nBLUE does not like a fuss.'], ['drill3', 'drill3', 'DOOR DRILL, PART 3\n\nGREEN goes straight after RED.\nEvery time. No pushing in.']];
export function baseThings(g, t) {
  const S = g.S, P = g.rooms.sea.spots, B = S.base, see = (id, at, r, label, run, extra) => t.push({ id, x: at[0], y: at[1], z: at[2], r, label, run, ...extra });
  const say = (id, at, r, label, text) => see(id, at, r, label, () => { const l = [].concat(text), n = S.seen[id] || 0; S.seen[id] = n + 1; g.say(l[n % l.length], 5); });
  for (const [id, at, text] of DRILL) see(id, P[at], 0.7, 'Read the notice', () => { S.quiet = 0; g.on('note', { title: 'Pinned to the wall', text }); });
  if (!B.open) {
    for (const q of WHEELS) if (!B.turned.includes(q.id)) see('wheel' + q.id, [q.x, q.y, q.z], 0.3, `Turn the ${q.name} wheel`, () => turn(g, q), { hands: true, aim: true });
    say('gate', P.gate, 1.6, 'Knock on the doors', ['BONG. That is a lot of steel for some biscuits.', 'Railway lines go under the doors and down into the sea. Do biscuits need a railway?', 'Four wheels, four colours. They must go in the right order.']);
  }
  say('air', P.radars[0], 0.8, 'Look at the AIR radar', ['Ping. Three old planes, not moving. Ping. A pigeon, moving a lot.', 'It says there is a plane inside my head. That is a fly on the glass.']);
  see('seascreen', P.radars[1], 0.8, 'Look at the SEA radar', () => chart(g, 'Ping!', 'yellow')); say('lunch', P.radars[2], 0.8, 'Look at the LUNCH radar', ['Ping. One sandwich, bearing north, closing fast.', 'Ping. No sandwiches. This is a very sad screen.']);
  say('eye', P.scope, 0.6, 'Look through the periscope', ['I can see the sea. It is looking back.', 'Up periscope! Down periscope! Up peri... I could do this all day.']); say('set', P.radio, 0.6, 'Listen to the radio', ['"...repeat, do NOT mention the biscuit store. Over."', '"Base 4, who keeps ordering custard? Over."']);
  say('fish', P.torpedo, 1.1, 'Knock on the torpedo', 'Clonk. Someone has painted a smile on it.'); see('table', P.model, 2.2, 'Look at the map table', () => chart(g, 'The whole island, and everything on it that floats, flies or drives. The little models move when the real ones do!'));
}
function turn(g, q) {
  const S = g.S, B = S.base; B.turned.push(q.id); g.spin = { id: q.id, t: 1 }; S.quiet = 0; g.on('sound', 'squeak'); if (B.turned.length < 4) return g.say(['Squeeeak. One.', 'Squeak. Clunk. Two.', 'Clunk, clunk. Three. One to go...'][B.turned.length - 1], 3);
  if (B.turned.every((id, i) => id === RIGHT[i])) { B.open = true; g.gate = GATE.seconds; g.on('sound', 'grind'); g.on('sound', 'klaxon'); g.page('barnacle'); return g.say('CLUNK. The big doors are moving! And that is NOT a biscuit...', 6); }
  B.turned = []; g.hiss = 1.6; g.on('sound', 'fizz'); g.say('HISSSS. All four wheels spin back. Wrong order. There must be a drill for this.', 6);
}
export function setBase(g) { // make the rooms agree with the state
  const S = g.S, R = g.rooms, B = S.base, moving = (g.gate || 0) > 1.2; for (const b of R.sea.gate) b.off = B.open && !moving; R.sea.hull.off = !S.subs.grey.dry; const none = !inDock(g); R.below.berth.off = R.below.berthSolid.off = none;
}
export function baseStep(g, dt) {
  const S = g.S; g.gate = Math.max(0, (g.gate || 0) - dt); g.hiss = Math.max(0, (g.hiss || 0) - dt); if (g.spin && (g.spin.t -= dt * 0.9) <= 0) g.spin = null; setBase(g);
  if (S.space === 'sea' && (g.p.x < -7.5 || g.p.x > 13) && g.p.y > 0.8 && !S.pages.includes('base')) g.page('base');
}
