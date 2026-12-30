// Places to jump straight to, from the hidden part of Settings. Name, where to stand, what to look at, how far to look up.
import { homeAt, SUMMIT } from '../world/layout.js';
import { X, Z } from '../world/world.js';

const LIST = [
  ['The Plane', homeAt(716, 219), homeAt(707, 207), 0], ['Jetties', [574.5, 630], [590, 592], -0.04], ['Airfield', [728, 712], [690, 750], 0.03], ['Broken Bridge', [572, 775], [530, 786], -0.04],
  ['River Jetty', [507, 803], [530, 795], -0.03], ['Outpost', [352, 874], [320, 858], 0.03], ['Cliff top', [262, 876], [236, 868], 0], ['The Hill', [404, 1068], [396, 1066], 0], ['South beach', [632, 990], [620, 999], 0.02],
  ['Mountain Wreck', [434, 398], [424, 388], 0], ['Top of the ladder', [430, 297.5], [446, 291], 0.05], ['Mountain top', SUMMIT, [530, 500], -0.12],
];
export const BOOKMARKS = LIST.map(([name, [x, y], [a, b], pitch]) => ({ name, x: X(x), z: Z(y), yaw: Math.atan2(-(a - x), -(b - y)), pitch }));
