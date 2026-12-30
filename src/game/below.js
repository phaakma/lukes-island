// Spoilers! What can be done in the place under the Outpost.
import { tunnelThings } from './tube.js';
import { noLaunch } from './fuses.js';
import { chart, inDock } from './subs.js';
import { DARTS, HATCHES, SHELL, SUB, TUNNEL } from '../world/below.js';

export const CODE = [SHELL, DARTS, SUB.number];
const STATIONS = [
  ['Dance band', '"...and that was the Seagull Serenaders, live from a boat they cannot steer."'],
  ['Weather', '"Tomorrow: sunny. Thursday: sunny. A large storm is expected in about ten years, at teatime."'],
  ['Morse code', 'Dot dot dot... It spells S-A-U-S-A-G-E-S A-G-A-I-N.'],
  ['Numbers', '"Seven... four... three... no, hang on. I have it upside down."'],
  ['Static', 'Hissing. And very faintly, somebody humming.'],
];
const ORDER = 'TOP SECRET. OPERATION BEACH BALL\n\n1. Gunnery practice needs targets. Real targets are expensive.\n2. The Navy sent 400 beach balls by mistake. They will not take them back.\n3. Pull the lever in the south bunker. Shoot what falls in the sea.\n4. The rest are for the party. The party is SOUTH of the river mouth road, on the beach. Bring a towel.\n\nThere is no party. If asked, there was never a party.\n\nSigned, the Colonel';
const LETTER = 'Dear Mother,\n\nThe war is going well. We have not found it yet.\n\nPrivate Finch goes up the Mountain every Sunday and comes back smiling. He says it is the view. The Sergeant bit a corporal, but he is a tortoise, so we have let him off.\n\nThe safe is working. I have hidden the numbers so cleverly that I had to put up a sign.\n\nYour loving son,\nThe Colonel';
const HELLO = ['The Sergeant looks at me. He has seen things. Mostly lettuce.', 'He is wearing a tiny helmet with a 7 on it. I salute. He blinks.', 'I ask for directions. He is considering it.'];

export function belowThings(g, room) {
  const S = g.S, P = room.spots, t = [], see = (id, at, r, label, run, extra) => t.push({ id, x: at[0], y: at[1], z: at[2], r, label, run, ...extra });
  const say = (id, at, r, label, text) => see(id, at, r, label, () => { const l = [].concat(text), n = S.seen[id] || 0; S.seen[id] = n + 1; g.say(l[n % l.length], 5); });
  see('up1', HATCHES.bunker, 0.6, 'Climb the ladder', () => g.leaveBelow('bunker'), { hands: true }); see('up2', HATCHES.store, 0.6, 'Climb the ladder', () => g.leaveBelow('store'), { hands: true }); see('up3', HATCHES.bridge, 0.6, 'Climb the ladder', () => g.leaveBelow('bridge'), { hands: true });
  see('radio', P.radio, 0.7, 'Tune the radio', () => { S.radio = (S.radio + 1) % 6; g.on('radio', S.radio); const s = STATIONS[S.radio - 1]; g.say(s ? `${s[0]}: ${s[1]}` : 'Click. Off.', 6); });
  see('gramophone', P.gramophone, 0.6, S.gramophone ? 'Stop the record' : 'Play the record', () => { S.gramophone = !S.gramophone; g.on('gramophone', S.gramophone); });
  say('cards', P.cards, 1.1, 'Look at the cards', ['Four players, and every one of them has five aces.', 'I put the cards back. In a different order. Ha.']);
  say('darts', P.darts, 0.5, 'Look at the dartboard', ['Some hit the board. Some hit the wall. One hit the light.', 'The scoreboard says: Finch 3, Wall 48.']);
  see('peaches', P.peaches, 1.1, 'Take some peaches', () => { S.peach = true; g.on('sound', 'pick'); g.say(S.fed ? 'More peaches. For later. For the Sergeant.' : 'Tinned peaches. Someone round here must like these.', 4); });
  see('tortoise', [g.shell.x, 0.3, g.shell.z], 0.4, S.peach ? 'Offer some peaches' : 'Salute the Sergeant', () => {
    if (S.peach) { S.peach = false; S.fed = true; g.shell.happy = 40; g.on('sound', 'munch'); return g.say('Munch, munch, munch. I think I have been promoted.', 5); }
    const n = S.seen.shell || 0; S.seen.shell = n + 1; g.on('sound', 'squeak'); g.say(HELLO[n % 3], 5);
  });
  say('rack', P.rack, 1.2, 'Look at the brooms', 'Six brooms, in a gun rack, all polished. Sweep, two, three, four.');
  say('hopper', P.hopper, 1.4, 'Look in the cage', 'Beach balls, up to the ceiling. A big pipe goes up towards the bunkers.');
  see('order', P.order, 0.8, 'Read the order', () => g.on('note', { title: 'Pinned to the cage', text: ORDER })); see('desk', P.desk, 1.2, 'Read the letter', () => g.on('note', { title: "On the Colonel's desk", text: LETTER }));
  if (!S.safe) see('safe', P.safe, 0.7, 'Try the safe', () => { g.enter('safe'); g.on('safe', true); }); else if (S.items.cavemap.at === 'world') see('cavemap', P.safe, 0.7, 'Take the map', () => { g.take('cavemap'); g.page('cavemap'); g.on('note', { id: 'cavemap', taken: true }); });
  say('torpedo', P.torpedo, 1.2, 'Knock on a torpedo', ['Clonk. Hollow. It is full of biscuits.', 'I have one biscuit. For science.']);
  see('sub', P.sub, 1.1, inDock(g) ? 'Climb into the submarine' : 'Look at the empty dock', () => { const id = inDock(g); if (!id) return chart(g, 'No submarine. Just a puddle the size of a submarine.', 'yellow'); if (noLaunch(g)) return; const n = S.seen.sub || 0; S.seen.sub = n + 1; g.dive(id); if (id === 'grey') return g.say('Hello again, Barnacle.', 3); g.say(['Two seats, three dials, one big lever, eleven sandwich boxes. How hard can it be?', 'Hello again, Wobblegong.', 'Captain Luke, reporting for duty.'][n % 3], 5); }, { hands: true });
  see('button', P.button, 0.6, 'Press the button', () => { if (g.count > 0 || g.show > 0) return g.say('It is already doing it!'); g.count = 10.99; g.on('sound', 'klaxon'); });
  see('scope', P.scope, 0.6, 'Look through the periscope', () => g.enter('scope'));
  see('model', P.model, 2.6, 'Look at the model', () => chart(g, 'The whole island, with little models that move about. The pin on the south beach says "definitely not a party".'));
  say('radar', P.radar, 1, 'Look at the radar', ['Ping. One blip. It is wearing a tiny helmet.', 'Ping. A seagull. Ping. The same seagull.']);
  const T = S.trolley; see('trolley', [T, 0.8, TUNNEL.z], 1.1, 'Ride the trolley', () => g.enter('trolley'));
  for (const [id, x] of [['call1', TUNNEL.from - 1.4], ['call2', TUNNEL.to + 2.8]]) if (Math.abs(T - x) > 8) see(id, [x, 1, TUNNEL.z + 1.6], 0.9, 'Call the trolley', () => { g.calling = x < 100 ? TUNNEL.from + 0.8 : TUNNEL.to; g.on('sound', 'bell'); });
  tunnelThings(g, room, t); return t;
}
// Things that go on by themselves down there.
export function belowStep(g, dt) {
  const S = g.S, s = g.shell;
  if (g.count > 0) { const n = Math.floor(g.count); g.count -= dt; if (Math.floor(g.count) !== n) { if (g.count > 1) { g.say(`${n}...`, 1.2); g.on('sound', 'tick'); } else { g.count = 0; g.show = 28; g.on('sound', 'fanfare'); g.say('A light comes on: "HAPPY BIRTHDAY, SERGEANT". Quick, look through the periscope!', 7); } } }
  if (g.show > 0) g.show -= dt;
  if (S.toot > 0) S.toot -= dt;
  s.happy = Math.max(0, s.happy - dt); s.t += dt;
  const near = Math.hypot(g.p.x - s.x, g.p.z - s.z), beat = [[5.4, 4.6], [8, 4.5], [13, 4.8], [16.5, 7], [13, 9], [8, 9], [6.2, 7]], follow = s.happy > 0 && S.space === 'below' && g.p.x > 3.4 && g.p.x < 17.4 && g.p.z > 2.9 && g.p.z < 11.4;
  const to = follow ? [g.p.x, g.p.z] : beat[s.i]; const dx = to[0] - s.x, dz = to[1] - s.z, d = Math.hypot(dx, dz);
  if (d < (follow ? 1 : 0.2)) { if (!follow) { s.i = (s.i + 1) % beat.length; s.rest = 2 + (s.i * 7 % 5); } } else if (s.rest > 0) s.rest -= dt; else if (near > 0.7 || follow) { const v = (follow ? 0.5 : 0.22) * dt; s.x += dx / d * v; s.z += dz / d * v; s.yaw = Math.atan2(-dx, -dz); s.walk += v; }
  if (g.calling !== null) { const d2 = g.calling - S.trolley, m = Math.min(Math.abs(d2), 9 * dt); S.trolley += Math.sign(d2) * m; if (Math.abs(d2) < 0.05) { g.calling = null; } }
}
