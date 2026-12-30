// Spoilers! The long way under the sea. x runs from one end (0) to the other (128). No three.js.
export const TUBE = { x0: 34, x1: 94, low: -6, dome: 64, r: 5, pipe: 1.9, mid: 1.15, ends: [0.9, 127.1] };
const floor = x => { const X = Math.floor(x + 1e-6); return TUBE.low * Math.max(0, Math.min(1, X < 64 ? (X - 7) / 24 : (120 - X) / 24)); }; // steps, a quarter of a metre each
const inDome = (x, z) => Math.hypot(x - TUBE.dome, z) < TUBE.r;

export function makeTube(makeSpace) {
  const open = (x, z) => x > 0 && x < 128 && (Math.abs(z) < 1.3 || ((x < 6 || x > 122) && Math.abs(z) < 2.5) || inDome(x, z));
  const s = makeSpace({ id: 'tube', x0: -1, x1: 129, z0: -7, z1: 7, cell: 0.5, rough: false, slopes: false, ambient: 0.2, colour: 'concrete', open, floor,
    ceil: (x, z) => { const h = floor(x); if (inDome(x, z)) return h + Math.max(2.6, Math.sqrt(Math.max(0, 33 - (x - TUBE.dome) ** 2 - z * z)) - 0.3); return h + (x < 6 || x > 122 ? 3 : 2.75); }, glass: x => x > TUBE.x0 && x < TUBE.x1,
    lamps: [[3, 2.8, 0], [10, 2, 0], [17, 0.3, 0], [24, -1.4, 0], [31, -3.4, 0], [97, -3.4, 0], [104, -1.4, 0], [111, 0.3, 0], [118, 2, 0], [125, 2.8, 0]].map(p => [...p, 0xffe2b0, 9, 1.2]).concat([38, 45, 52, 59, 64, 69, 76, 83, 90].map(x => [x, -3.2, 0, 0x8fdcff, 8, 1])) });
  const { put } = s, P = { solid: false }, STEEL = 0x6c7274, WOOD = 0x9c7b52, DARK = 0x35383a;
  for (const [x, turn] of [[0.25, Math.PI / 2], [127.75, Math.PI / 2]]) if (x > 9) { for (const e of [-0.3, 0.3]) put(x, 0, e, 0.07, 3.2, 0.07, STEEL, P); for (let u = 0.3; u < 3.2; u += 0.38) put(x, u, 0, 0.6, 0.06, 0.06, STEEL, { turn, ...P }); } else { put(0.1, 0, 0, 0.12, 2.1, 1.1, 0x5d6a66, P); put(0.22, 1, 0.35, 0.1, 0.24, 0.24, 0xd6a02c, { shape: 'x', ...P }); }
  for (const [x, z] of [[62, 3.6], [66, 3.6], [62, -3.6], [66, -3.6]]) { put(x, 0.4, z, 1.6, 0.08, 0.5, WOOD); for (const e of [-0.6, 0.6]) put(x + e, 0, z, 0.1, 0.4, 0.4, DARK, P); }
  put(3, 0, 2.2, 1.2, 0.8, 0.5, WOOD); put(3, 0.8, 2.2, 0.3, 0.3, 0.3, 0xb8352a, P); put(125, 0, -2.1, 0.8, 0.7, 0.8, 0x5f6b45);
  s.sign("THE COLONEL'S WAY HOME\nTeatime use only", 3, 2.1, -2.46, 0, 2.8, 0.7); s.sign('Dug by Pte Finch.\nWith a spoon.', 12, 0.65, 1.21, Math.PI, 1.6, 0.5); s.sign('We ran out of rock.\nSo I used windows.', 30.4, -4, -1.21, 0, 1.6, 0.5);
  s.sign('Please do not tap the glass.\nThe fish tap back.', 97.5, -4, 1.21, Math.PI, 1.8, 0.5); s.sign('Nearly home.\nWipe your feet.', 116, 0.6, -1.21, 0, 1.6, 0.5); s.sign('UP: palm trees\nDOWN: everything else', 125, 2.1, 2.46, Math.PI, 2.4, 0.7);
  Object.assign(s.spots, { near: [0.3, 1, 0], far: [127.7, 1, 0], knock: [64, -4.6, -4.6], bench: [62, -5.5, 3.6] }); return s;
}
