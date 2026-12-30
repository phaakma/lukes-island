// Spoilers! The Colonel's way home: how it opens, and what can be done along it.
import { BOOKS } from '../world/below.js';
import { TUBE } from '../world/tube.js';

const DUTY = 'DUTY LOG, STATION K\n\n4 o\'clock. The Colonel goes into his office. Shuts the door.\n5 past 4. Took him his tea. Office empty.\n6 o\'clock. The Colonel comes out. There is sand on his boots.\n\nAsked him about it. He went red and said "Private, never touch the moustache."\n\nHe was not wearing his at the time.\n\nPte T. Finch';
const KNOCKS = ['Tap tap. A fish taps back.', 'Tap tap tap. Now they are all looking at me.', 'Shave and a haircut... and a crab does the last two knocks.', 'I wave. An octopus waves back. And back. And back. And back.'];
export function tunnelThings(g, room, t) { // in the bunker
  const S = g.S, P = room.spots, see = (id, at, r, label, run, extra) => t.push({ id, x: at[0], y: at[1], z: at[2], r, label, run, ...extra });
  see('duty', P.duty, 0.8, 'Read the log', () => { S.seen.duty = 1; g.on('note', { title: 'Pinned to the wall', text: DUTY }); });
  see('portrait', P.portrait, 0.7, S.shelf || !S.seen.portrait ? 'Look at the portrait' : 'Tweak the moustache', () => {
    if (S.shelf) return g.say('He looks pleased with himself.'); if (!S.seen.portrait) { S.seen.portrait = 1; return g.say('A very serious man. His moustache is not painted. It is a real one, screwed on...', 5); }
    S.shelf = true; g.shelf = BOOKS.seconds; S.quiet = 0; g.on('sound', 'grind'); g.page('tube'); g.say('Click. Whirr. The BOOKCASE is moving!', 5);
  });
  if (S.shelf) see('way', P.way, 0.7, 'Open the little door', () => { g.go('tube', 2.2, 0, 0.5, -Math.PI / 2); g.on('sound', 'hatch'); });
}
export function tubeThings(g, room) {
  const S = g.S, P = room.spots, t = [], see = (id, at, r, label, run, extra) => t.push({ id, x: at[0], y: at[1], z: at[2], r, label, run, ...extra });
  see('near', P.near, 0.8, 'Back to the bunker', () => { g.go('below', 38.25, 12.8, 0.5, 0); g.on('sound', 'hatch'); });
  see('far', P.far, 0.8, 'Climb the ladder', () => { const [x, y, z] = g.w.spots.hatchHome; g.go('out', x, z + 1.5, y + 0.6, Math.PI * 0.75); g.on('sound', 'hatch'); if (!S.seen.home) { S.seen.home = 1; g.say('Home Island! I walked here UNDER THE SEA!', 5); } }, { hands: true });
  see('knock', P.knock, 1.6, 'Knock on the glass', () => { const n = S.seen.knock || 0; S.seen.knock = n + 1; g.knock = 6; g.on('sound', 'glass'); g.say(KNOCKS[n % KNOCKS.length], 4); });
  return t;
}
// The bookcase takes a moment to slide, and Luke sees the sea for the first time.
export function tubeStep(g, dt) {
  const S = g.S, b = g.rooms.below; g.knock = Math.max(0, (g.knock || 0) - dt); if (g.shelf > 0) { g.shelf = Math.max(0, g.shelf - dt); if (!g.shelf) { b.shelf.off = true; b.shelfOpen.off = false; } }
  if (S.space === 'tube' && !S.seen.glass && g.p.x > TUBE.x0 + 2 && g.p.x < TUBE.x1 - 2) { S.seen.glass = 1; g.say('WOW. I am under the sea. Those are fish. ABOVE me.', 6); }
}
