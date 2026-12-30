// Places to jump straight to, from the hidden part of Settings. Name, where to stand, what to look at, how far to look up.
import { homeAt, SUMMIT } from '../world/layout.js';
import { X, Z } from '../world/world.js';

const LIST = [
  ['The Plane', homeAt(716, 219), homeAt(707, 207), 0], ['Jetties', [574.5, 630], [590, 592], -0.04], ['Airfield', [728, 712], [690, 750], 0.03], ['Broken Bridge', [572, 775], [530, 786], -0.04],
  ['River Jetty', [507, 803], [530, 795], -0.03], ['Outpost', [352, 874], [320, 858], 0.03], ['Cliff top', [262, 876], [236, 868], 0], ['The Hill', [404, 1068], [396, 1066], 0], ['South beach', [632, 990], [620, 999], 0.02],
  ['Mountain Wreck', [434, 398], [424, 388], 0], ['Mountain top', SUMMIT, [530, 500], -0.12],
];
const INSIDE = [['Submarine Base', 'sea', [-19, -1.5], [-29, -3.5], 0.06]]; // these are in a room, in its own metres
const facing = ([x, y], [a, b]) => Math.atan2(-(a - x), -(b - y));
export const BOOKMARKS = [...LIST.map(([name, at, to, pitch]) => ({ name, space: 'out', x: X(at[0]), z: Z(at[1]), yaw: facing(at, to), pitch })), ...INSIDE.map(([name, space, at, to, pitch]) => ({ name, space, x: at[0], z: at[1], yaw: facing(at, to), pitch }))];
