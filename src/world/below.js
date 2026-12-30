// Spoilers! The place under the Outpost. Rooms are [x0, x1, z0, z1, ceiling].
const DARKWOOD = 0x6e5138, WOOD = 0x9c7b52, STEEL = 0x6c7274, DARK = 0x35383a, KHAKI = 0xb3a274, OLIVE = 0x5f6b45, RED = 0xb3261e, CREAM = 0xf0e6cc, BRASS = 0xd6a02c, GREEN = 0x3f5f4a;
export const BELOW = {
  x0: -8, x1: 158, z0: -18, z1: 18,
  water: [46, 62, -8, 14, -0.6],
  rects: [
    [-5, 40, -1.5, 1.5, 2.8], [-6, 0, -2.5, 2.5, 3.2],                                                       // main corridor, west stair
    [5, 21, -15, -2.5, 4.2], [12, 14, -2.5, -1.5, 2.3],                                                      // operations
    [23, 31, -11, -2.5, 3.2], [26, 28, -2.5, -1.5, 2.3],                                                     // radio
    [3, 18, 2.5, 12, 3], [10, 12, 1.5, 2.5, 2.3],                                                            // barracks
    [20, 29, 2.5, 11, 3], [23, 25, 1.5, 2.5, 2.3],                                                           // stores, with the way up to the Outpost store
    [31, 39.5, 2.5, 11, 3], [34, 36, 1.5, 2.5, 2.3],                                                         // the Colonel's office
    [37.5, 39, 11, 14.5, 2.2],                                                                               // and what is behind it
    [40, 68, -14, 16, 9.5],                                                                                  // the dock
    [68, 146, -11.5, -8.5, 2.8], [146, 155, -14, -6, 3.4],                                                   // the long tunnel and its far platform
  ],
  lamps: [[-3, 2.9, 0], [4, 2.6, 0], [13, 2.6, 0], [21, 2.6, 0], [29, 2.6, 0], [37, 2.6, 0], [9, 3.8, -9], [17, 3.8, -9], [27, 3, -7], [7, 2.8, 7], [14, 2.8, 7], [24.5, 2.8, 7], [35, 2.8, 7], [38.25, 2.1, 13.4]].map(p => [...p, 0xffe2b0, 9, 1.25])
    .concat([[44, 8, -10], [44, 8, 12], [65, 8, -10], [65, 8, 12], [54, 8.6, 2]].map(p => [...p, 0xe8f0ff, 20, 1.7]), Array.from({ length: 8 }, (_, i) => [74 + i * 10, 2.6, -10, 0xffcf8a, 7, 1]), [[150.5, 3.1, -10, 0xffe2b0, 10, 1.3]]),
};
export const TUNNEL = { z: -10.6, from: 70, to: 144 };
export const HATCHES = { bunker: [-5.1, 0, 0], store: [28, 0, 8.5], bridge: [154, 0, -10] };
export const BOOKS = { x: 38.25, z: 10.78, slide: 2.3, seconds: 2.6 };
export const SUB = { x: 54, z: 3, number: 4 }, DARTS = 3, SHELL = 7; // the safe opens on SHELL, DARTS, SUB.number

export function dressBelow(s, k) {
  const { put, spots: S } = s, P = { solid: false };
  const ladderTo = (x, z, turn, h = 3.2) => { const c = Math.cos(turn), n = Math.sin(turn); for (const e of [-0.3, 0.3]) put(x + c * e, 0, z - n * e, 0.07, h, 0.07, STEEL, { turn, ...P }); for (let u = 0.3; u < h; u += 0.38) put(x, u, z, 0.6, 0.06, 0.06, STEEL, { turn, ...P }); };
  ladderTo(-5.7, 0, Math.PI / 2); ladderTo(28.7, 8.5, Math.PI / 2, 3); ladderTo(154.6, -10, Math.PI / 2, 3.4);
  // pipes along the corridor, tight to the ceiling so they clear the door signs
  for (let x = 0; x < 40; x += 8) { put(x + 4, 2.67, -1.42, 8, 0.12, 0.12, STEEL, P); put(x + 4, 2.72, -1.29, 8, 0.07, 0.07, RED, P); put(x + 4, 2.69, 1.42, 8, 0.1, 0.1, BRASS, P); }
  s.sign('STATION K', -1, 2.35, -2.46, 0, 0, 0); s.signs.pop();
  s.sign('STATION K\nIf you can read this, you are\nsupposed to be here. Probably.', -3.2, 1.75, -2.46, 0, 2.3, 0.9);
  for (const [t, x, z, yaw] of [['OPERATIONS', 13, -1.46, 0], ['RADIO', 27, -1.46, 0], ['BUNKS AND MESS', 11, 1.46, Math.PI], ['STORES', 24, 1.46, Math.PI], ["COLONEL'S OFFICE", 35, 1.46, Math.PI]]) s.sign(t, x, 2.48, z, yaw, 1.9, 0.3);
  s.sign('DOCK  →', 38.2, 1.7, -1.46, 0, 1.5, 0.4); s.sign('SMILE. IT CONFUSES THE SERGEANT.', 18.5, 1.6, 1.46, Math.PI, 2.6, 0.3); s.sign('LOOSE LIPS SINK SHIPS.\nLoose shoelaces sink corporals.', 5.6, 1.6, -1.46, 0, 2.6, 0.6);

  // ---- operations ----
  S.model = [12, 0.86, -9.4]; put(12, 0, -9.4, 3.4, 0.86, 4.8, DARKWOOD); put(12, 0.8, -9.4, 3.7, 0.08, 5.1, WOOD, P);
  s.sign('THE ISLAND  1 : 250', 12, 0.55, -6.96, 0, 2, 0.24);
  for (let i = 0; i < 5; i++) { put(6.2 + i * 1.5, 0, -14.6, 1.4, 1, 0.7, GREEN); put(6.2 + i * 1.5, 1, -14.8, 1.4, 0.8, 0.3, GREEN, P); for (let j = 0; j < 8; j++) put(5.75 + i * 1.5 + (j % 4) * 0.3, 1.15 + (j >> 2) * 0.32, -14.62, 0.14, 0.14, 0.05, [CREAM, RED, BRASS, 0x7fb089][(i * 3 + j * 5) % 4], { shape: 'z', ...P }); }
  S.radar = [18.2, 1.45, -14.3]; put(18.2, 0, -14.6, 1.8, 1.0, 0.8, GREEN); put(18.2, 1, -14.75, 1.8, 0.95, 0.5, GREEN, P);
  put(20.6, 0.9, -6, 0.3, 0.7, 0.9, 0xc7b23c); S.button = [20.4, 1.3, -6]; s.sign('DO NOT PRESS', 20.94, 2.05, -6, -Math.PI / 2, 1.8, 0.34, 'danger'); s.sign('(This means you, Finch.)', 20.94, 1.78, -6, -Math.PI / 2, 1.3, 0.18);
  S.scope = [7.2, 1.55, -5.4]; put(7.2, 0, -5.4, 0.3, 4.2, 0.3, STEEL, { shape: 'y' }); put(7.2, 1.4, -5.4, 0.42, 0.42, 0.42, DARK, P); for (const e of [-0.4, 0.4]) put(7.2 + e, 1.45, -5.4, 0.45, 0.06, 0.06, BRASS, P);
  k.table(16, -4, 2, 0.9); put(15.6, 0.8, -4, 0.3, 0.2, 0.3, RED, P); put(16.4, 0.8, -4.1, 0.24, 0.05, 0.3, CREAM, P); s.sign('DAYS SINCE LAST INCIDENT:  0', 12, 3.3, -14.94, 0, 4.2, 0.5);

  // ---- radio ----
  put(27, 0, -10.5, 4, 0.8, 0.9, WOOD); put(27, 0.8, -10.6, 1.8, 1, 0.6, DARK); for (const e of [-0.6, 0, 0.6]) put(27 + e, 1.35, -10.28, 0.3, 0.3, 0.05, CREAM, { shape: 'z', ...P }); put(27, 0.95, -10.26, 0.24, 0.24, 0.1, BRASS, { shape: 'z', ...P }); S.radio = [27, 1.2, -10.2]; put(25.6, 0.8, -10.4, 0.5, 0.6, 0.5, STEEL, P); put(28.6, 0.8, -10.4, 0.35, 0.12, 0.25, DARK, P);
  s.sign('DUTY LOG\n4 o\'clock: Colonel goes into his office.\n5 past: office empty.\n6 o\'clock: Colonel comes out. Sand on boots.\nHe says it is "the moustache".', 30.94, 2.35, -4, -Math.PI / 2, 2.3, 1); S.duty = [30.9, 2, -4];
  k.shelf(30.6, -6, 4, Math.PI / 2); put(24, 0, -4, 0.9, 0.9, 0.9, DARKWOOD); S.gramophone = [24, 1.1, -4]; put(24, 0.9, -4, 0.7, 0.2, 0.7, WOOD, P); put(24, 1.1, -4, 0.5, 0.03, 0.5, DARK, { shape: 'y', ...P });
  s.sign('MORSE FOR BEGINNERS\n. . .   stop snoring\n- - -   sausages again\n. - .   the tortoise got out', 23.04, 1.7, -7.4, Math.PI / 2, 2, 1.1);

  // ---- barracks ----
  for (const z of [4, 6.4, 8.8]) { k.bunk(3.7, z); } for (const x of [6, 8.2, 14, 16.2]) k.bunk(x, 10.8, 0);
  k.table(10.4, 6.6, 2.2, 1.3); for (const [x, z] of [[9.6, 6.4], [10, 7], [11, 6.8], [11.2, 6.2]]) for (let i = 0; i < 3; i++) put(x + i * 0.07, 0.8, z + i * 0.02, 0.07, 0.012, 0.1, i % 2 ? CREAM : 0xf7f3e6, P); for (const [x, z] of [[9, 6.6], [11.9, 6.6], [10.4, 7.7]]) k.crate(x, z, 0.5); S.cards = [10.4, 0.95, 6.6];
  put(17.9, 1.35, 5.4, 0.08, 0.7, 0.7, DARK, { shape: 'x', ...P }); put(17.86, 1.45, 5.4, 0.06, 0.5, 0.5, CREAM, { shape: 'x', ...P }); put(17.84, 1.55, 5.4, 0.06, 0.3, 0.3, RED, { shape: 'x', ...P }); put(17.82, 1.65, 5.4, 0.06, 0.1, 0.1, GREEN, { shape: 'x', ...P });
  for (const [y, z] of [[1.75, 5.32], [1.55, 5.6], [1.9, 5.52]]) put(17.72, y, z, 0.24, 0.035, 0.035, BRASS, P); S.darts = [17.7, 1.65, 5.4]; for (const [y, z] of [[0.4, 4.6], [0.7, 6.4], [2.4, 5.9]]) put(17.9, y, z, 0.16, 0.03, 0.03, BRASS, P); s.sign('Darts IN THE BOARD count.\nDarts in the wall do not. Nor in Dave.', 17.94, 2.45, 7.6, -Math.PI / 2, 2.4, 0.6);
  for (let i = 0; i < 24; i++) put(14.4 + (i % 8) * 0.34, Math.floor(i / 8) * 0.36, 3.0, 0.3, 0.34, 0.3, [0xf0963c, 0xf2b05a, 0xe8843a][i % 3], { shape: 'y', solid: i < 8 }); S.peaches = [15.6, 1, 3.1]; s.sign('PEACHES. 4 PER MAN PER DAY.\n1 PER TORTOISE.', 15.6, 1.75, 2.54, 0, 2.2, 0.5);
  S.basket = [5.2, 0, 3.4]; put(5.2, 0, 3.4, 0.9, 0.12, 0.7, KHAKI, P); s.sign('SGT. SHELLDON\nDO NOT WAKE', 5.2, 1.1, 2.54, 0, 1.2, 0.45);

  // ---- stores ----
  k.shelf(21, 10.6, 1.6); k.shelf(24, 10.6, 3.4); for (const [x, z, u] of [[21, 4, 0], [22.2, 3.6, 0], [21.3, 3.8, 0.85]]) k.crate(x, z, 1, u, x);
  for (let i = 0; i < 6; i++) { put(20.25, 0.2, 5.6 + i * 0.5, 0.3, 1.5, 0.08, DARKWOOD, P); put(20.35, 1.1, 5.6 + i * 0.5, 0.1, 0.7, 0.06, STEEL, P); } S.rack = [20.6, 1.1, 6.8]; s.sign('BROOMS. The real ones are\nlocked up. Sorry, Finch.', 20.04, 2.2, 6.9, Math.PI / 2, 1.9, 0.45);
  S.hopper = [27.3, 1.3, 4]; put(27.6, 0, 3.4, 2.4, 0.3, 1.7, STEEL); for (let i = 0; i < 6; i++) put(26.5 + i * 0.44, 0.3, 4.22, 0.04, 2.6, 0.04, STEEL, P); for (const u of [1.1, 2]) put(27.6, u, 4.22, 2.3, 0.04, 0.04, STEEL, P); s.solids.push({ cx: 27.6, cy: 1.5, cz: 3.5, w: 2.6, h: 3, d: 1.5, rot: 0 }); s.sign('BALLS, BEACH, INFLATABLE', 27.6, 2.7, 4.3, 0, 2.2, 0.24);
  S.order = [27.3, 1, 4.6];

  // ---- the Colonel's office ----
  k.table(35, 9, 2.6, 1.2); put(35, 0.8, 9.1, 0.6, 0.02, 0.4, CREAM, P); put(34.1, 0.8, 9, 0.16, 0.34, 0.16, GREEN, P); put(35, 0, 10.3, 0.7, 1.3, 0.12, RED); put(35, 0, 9.95, 0.7, 0.5, 0.6, RED); S.desk = [35, 1, 8.6];
  put(38.6, 0, 6.6, 1.3, 1.7, 1.4, 0x4a5450); S.safe = [37.9, 1.05, 6.6]; s.safeDoor = put(37.92, 0.2, 6.6, 0.1, 1.35, 1.15, 0x5d6a66, { solid: false }); put(35, 0, 5.4, 3.4, 0.03, 2.4, 0x8a2f2a, P);
  s.shelf = put(BOOKS.x, 0, 10.78, 2.2, 2.5, 0.44, WOOD, { hidden: true }); s.shelfOpen = put(BOOKS.x - BOOKS.slide, 0, 10.78, 2.2, 2.5, 0.44, WOOD, { hidden: true }); s.shelfOpen.off = true;
  put(38.25, 0, 14.42, 1.1, 2.05, 0.12, 0x5d6a66, P); put(38.6, 1, 14.32, 0.2, 0.2, 0.1, BRASS, { shape: 'z', ...P }); S.way = [38.25, 1.1, 14.3];
  S.portrait = [31.1, 1.8, 7]; { const F = (y, z, h, d, c, x = 31.06, o = {}) => put(x, y, z, 0.05, h, d, c, { ...P, ...o }); F(1.28, 7, 1.3, 1.1, BRASS); F(1.35, 7, 1.16, 0.96, 0x3d5548, 31.075); F(1.35, 7, 0.38, 0.8, 0x5f6b45, 31.09); F(1.62, 7, 0.5, 0.42, 0xe0ac86, 31.1); F(2.08, 7, 0.16, 0.5, 0x5f6b45, 31.11); F(2.06, 7, 0.05, 0.62, DARK, 31.13); for (const e of [-0.1, 0.1]) F(1.95, 7 + e, 0.05, 0.05, DARK, 31.125); F(1.84, 7, 0.12, 0.08, 0xd2946f, 31.13); }
  s.sign('RED: the Sergeant wears it.\nWHITE: how many hit the board.\nBLUE: painted on the boat.', 39.44, 2.35, 6.6, -Math.PI / 2, 2.2, 0.62); s.sign('THE COLONEL\n(moustache: regulation)', 31.06, 0.98, 7, Math.PI / 2, 1.5, 0.45); put(31.1, 0, 4, 0.5, 2, 1.6, WOOD); k.crate(32, 10, 0.7);

  // ---- the dock ----
  for (const [x, z, w, d] of [[54, -8.15, 16.3, 0.3], [54, 14.15, 16.3, 0.3], [45.85, 3, 0.3, 22], [62.15, 3, 0.3, 22]]) put(x, 0, z, w, 0.12, d, 0xc7b23c, P);
  s.decks.push({ cx: 48.9, cz: 3, w: 6.2, d: 1.4, rot: 0, top: 0.16, bit: null }); s.box(48.9, 0.08, 3, 6.2, 0.16, 1.4, 0, STEEL, P); // gangway
  s.berth = { cx: SUB.x, cz: SUB.z, w: 2.6, d: 13, rot: 0, top: 0.35, bit: null }; s.decks.push(s.berth);
  s.box(SUB.x - 3.6, 5.2, SUB.z - 3.2, 0.12, 8.7, 0.12, 0, 0xe3b23c, { shape: 'y', solid: false }); s.box(SUB.x - 2.3, 0.92, SUB.z - 3.2, 2.7, 0.12, 0.12, 0, 0xe3b23c, { solid: false }); // a fat yellow cable
  S.sub = [SUB.x, 1.6, SUB.z + 0.4]; s.berthSolid = s.box(SUB.x, 1.35, SUB.z - 0.6, 1.4, 2.2, 2.4, 0, 0, { hidden: true });
  for (const [x, z] of [[41.6, -12], [42.8, -12.4], [42, -10.8]]) k.crate(x, z, 1.1, 0, x); for (let i = 0; i < 4; i++) { put(41, 0.3 + (i % 2) * 0.62, 8 + (i >> 1) * 0.7, 0.55, 0.55, 3.4, GREEN, { shape: 'z' }); } S.torpedo = [41.6, 1, 8.4];
  put(41, 0, 11.4, 1.2, 0.2, 0.2, DARK, P); for (const z of [-11, 0, 11]) { put(66.9, 0, z, 0.5, 9.4, 0.5, STEEL); } put(54, 8.4, 3, 0.5, 0.5, 27, BRASS, P); put(54, 6.4, 5, 0.12, 2, 0.12, DARK, P); put(54, 6.1, 5, 0.6, 0.4, 0.4, BRASS, P);
  s.sign('H.M. SUBMARINE  WOBBLEGONG', 54, 5.6, -13.94, 0, 9, 1); s.sign('MAX. CREW 2. MAX. SANDWICHES 6.', 54, 4.6, -13.94, 0, 5, 0.45); s.sign('TUNNEL →\nto the river', 66.5, 2.4, -13.94, 0, 2, 0.6);

  // ---- the long tunnel: a little electric railway ----
  for (const e of [-0.4, 0.4]) for (let x = 69; x < 145; x += 12) put(Math.min(x + 6, 139), 0.08, TUNNEL.z + e, 12, 0.08, 0.07, STEEL, P); for (let x = 69; x < 145; x += 1.2) put(x, 0, TUNNEL.z, 0.24, 0.08, 1.2, DARKWOOD, P);
  s.sign('RIVER BRIDGE  80 m', 68.04 + 1.5, 1.9, -8.54, Math.PI, 1.8, 0.3); for (const [x, t] of [[84, 'Keep your arms inside.'], [98, 'Yes, Finch, both of them.'], [112, 'Nearly there.'], [126, 'Not really.'], [138, 'NOW nearly there.']]) s.sign(t, x, 1.6, -8.54, Math.PI, 2.6, 0.34);
  s.sign('WAY OUT\nCheck for ducks first.', 150.5, 2.1, -13.94, 0, 2.4, 0.6); k.crate(147.4, -13, 1); k.crate(148.6, -13.2, 0.8); k.shelf(151.5, -6.4, 3);
}
