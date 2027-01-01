// Places to jump straight to, from Developer Options in Settings. Name, where to stand, what to look at, how far to look up.
import { homeAt, SUMMIT } from '../world/layout.js';
import { X, Z } from '../world/world.js';

const LIST = [
  ['The Plane', homeAt(716, 219), homeAt(707, 207), 0], ['Jetties', [574.5, 630], [590, 592], -0.04], ['Airfield', [728, 712], [690, 750], 0.03], ['Broken Bridge', [572, 775], [530, 786], -0.04],
  ['River Jetty', [507, 803], [530, 795], -0.03], ['Outpost', [352, 874], [320, 858], 0.03], ['Cliff top', [262, 876], [236, 868], 0], ['The Hill', [404, 1068], [396, 1066], 0], ['South beach', [632, 990], [620, 999], 0.02],
  ['Mountain Wreck', [434, 398], [424, 388], 0], ['Mountain top', SUMMIT, [530, 500], -0.12],
];
const ISLES = [ // on the far islands, in the metres of their own maps
  ['Dragon Island: the dragon', 'west', [386, 242], [368, 222], 0.05], ['Dragon Island: castle', 'west', [250, 805], [215, 805], 0.12], ['Dragon Island: volcano', 'west', [440, 530], [380, 590], 0.2], ['Dragon Island: airfield', 'west', [604, 910], [640, 918], 0.02], ['Dragon Island: gnomes', 'west', [662, 624], [712, 636], 0], ['Dragon Island: jetty', 'west', [455, 966], [443, 1006], 0],
  ['Wolf Island: wolves', 'north', [612, 222], [606, 212], 0], ['Wolf Island: waterfall', 'north', [272, 640], [251, 600], 0.06], ['Wolf Island: ship', 'north', [292, 700], [252, 717], 0.08], ['Wolf Island: sheds', 'north', [392, 822], [383, 800], 0], ['Wolf Island: bunker steps', 'north', [512, 562], [512, 555], 0], ['Wolf Island: fishing', 'north', [350, 446], [352, 482], 0],
  ['Glass Island: ring stop', 'glass', [452, 616], [455, 602], 0.05], ['Glass Island: library', 'glass', [574, 722], [611, 755], 0.06], ['Glass Island: flower garden', 'glass', [263, 833], [240, 836], 0.03], ['Glass Island: junkyard', 'glass', [757, 462], [776, 459], 0],
];
const INSIDE = [['Submarine Base', 'sea', [-19, -1.5], [-29, -3.5], 0.06], ['Portal room', 'vault', [0, 3], [0, -3], 0]]; // these are in a room, in its own metres
const facing = ([x, y], [a, b]) => Math.atan2(-(a - x), -(b - y));
export const isleOf = m => (['west', 'north', 'glass'].includes(m.space) ? m.space : 'home'); // the ones in a room are all on Luke's Island
export const BOOKMARKS = [...LIST.map(([name, at, to, pitch]) => ({ name, space: 'out', x: X(at[0]), z: Z(at[1]), yaw: facing(at, to), pitch })), ...ISLES.map(([name, space, at, to, pitch]) => ({ name, space, x: X(at[0]), z: Z(at[1]), yaw: facing(at, to), pitch })), ...INSIDE.map(([name, space, at, to, pitch]) => ({ name, space, x: at[0], z: at[1], yaw: facing(at, to), pitch }))];
