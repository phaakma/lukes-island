// Spoilers! The panel in the stock room: put two circuit boards back, set three levers like the picture, and the fuses light up.
import { PANEL } from '../world/dressing.js';

export const SOCKETS = [{ pic: 'headlamp' }, { pic: 'steering wheel', item: 'circuit1' }, { pic: 'propeller', item: 'circuit2' }]; // the headlamp one never fell out
export const LEVERS = ['periscope', 'hatch', 'anchor'], ANSWER = [1, 0, 1], START = [0, 1, 0]; // 1 is up
const CLUES = ['Bzzt. The fuses flicker, and go out again.', 'Bzzt! Not like that, then.', 'Bzzt. Somebody drew that picture very carefully. I should look at it.', 'Bzzt. In the picture, some lines are solid and some are only dots.'];

const inPlace = (S, k) => !k.item || S.items[k.item].at === 'used', ready = S => SOCKETS.every(k => inPlace(S, k));
export const boardIn = (S, i) => inPlace(S, SOCKETS[i]);
export function mend(S) { S.lit = true; S.levers = [...ANSWER]; for (const k of SOCKETS) if (k.item) S.items[k.item] = { at: 'used' }; } // for saves from before there was a panel

function tryIt(g) { // after every change, so the levers may be set before or after the boards
  const S = g.S; if (!ready(S) || S.levers.some((v, i) => v !== ANSWER[i])) return false;
  S.lit = true; S.quiet = 0; g.on('sound', 'power'); g.page('fuses'); g.say('Tick, tick, TICK. All three fuses light up! And somewhere far below, something goes "ping".', 7); return true;
}
export function panelThings(g, add) {
  const S = g.S, s = g.w.sites.store, a = g.p.x - s.cx, b = g.p.z - s.cz, c = Math.cos(s.rot), n = Math.sin(s.rot), x = a * c - b * n, z = a * n + b * c; if (Math.abs(x) > s.w / 2 || Math.abs(z) > s.d / 2) return; // not through the wall
  const at = dx => { const [q, r] = s.at(PANEL.x + dx, PANEL.z); return [q, s.floor + 1.2, r]; }, put = (id, dx, label, run) => add(id, at(dx), 0.15, label, run, { aim: true });
  if (S.lit) return put('panel', 0, 'Look at the fuses', () => g.say('Three fuses, all glowing. It hums a little tune. Best not to touch.', 4));
  put('panel', 0, 'Look at the picture', () => { const k = S.seen.panel || 0; S.seen.panel = k + 1; g.say(['A drawing of... something. It has a periscope, a hatch and an anchor. Somebody has added a sandwich.', 'Solid lines, and dotted lines. Somebody wanted things to be just so.'][k % 2], 6); });
  SOCKETS.forEach((k, i) => { if (inPlace(S, k)) return; const mine = g.has(k.item), other = SOCKETS.find(q => q.item && g.has(q.item));
    put('socket' + i, PANEL.sockets[i], mine || other ? 'Fit the circuit board' : 'Look at the empty socket', () => {
      if (!mine) { g.on('sound', 'click'); return g.say(other ? `It does not fit. This socket has a ${k.pic} on it, and my board has a ${other.pic}.` : `A circuit board is missing. There is a picture of a ${k.pic} over the gap.`, 5); }
      S.items[k.item].at = 'used'; S.quiet = 0; g.on('sound', 'fit'); if (!tryIt(g)) g.say(ready(S) ? 'Click. It fits! That is all the boards. Something starts to hum.' : 'Click. It fits! One gap left to fill.', 4); }); });
  LEVERS.forEach((name, i) => put('fuse' + i, PANEL.levers[i], `Push the ${name} lever ${S.levers[i] ? 'down' : 'up'}`, () => {
    S.levers[i] = 1 - S.levers[i]; if (tryIt(g)) return; if (!ready(S)) { g.on('sound', 'clunk'); return g.say('Clunk. Nothing. It cannot work with a circuit board missing.', 3); }
    const k = S.seen.fuses || 0; S.seen.fuses = k + 1; g.on('sound', 'fizz'); g.say(CLUES[k < 3 ? 0 : k < 5 ? 1 : k < 8 ? 2 : 3], 3); }));
}
// The submarine will not start until then.
export function noLaunch(g) {
  const S = g.S, k = S.seen.nolaunch || 0; if (S.lit) return false; S.seen.nolaunch = k + 1; g.on('sound', 'fizz'); g.page('launch');
  g.say('The launch sequence circuits are damaged. They need to be repaired first.' + (k % 2 ? ' A fat yellow cable goes up through the ceiling...' : ''), 6); return true;
}
