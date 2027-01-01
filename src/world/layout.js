// Where everything is. Map coordinates come from docs/pictures/lukes-map.svg: x = east, y = south,
// and one map unit is one metre. A third number on a path point is its height above the sea.

// The Home Island is moved towards the Mainland, so the crossing is two thirds of the drawn distance.
export const HOME_OFFSET = [0.41 * -124, -0.912 * -124];
export const homeAt = (x, y) => [x + HOME_OFFSET[0], y + HOME_OFFSET[1]];

// ---- Outpost: a plateau ending in a cliff that faces west, out to sea ----
export const CLIFF = 12;
export const BUNKERS = [[244, 846], [243, 896]];
export const OUTPOST_ROAD = [[492, 792, 3.2], [460, 812, 5.2], [432, 832, 7.7], [404, 856, 10.6], [380, 867, 12.7], [350, 872, 13]];
export const CLIFF_PATH = [[350, 872, 13], [300, 874, 12.5], [254, 872, CLIFF]];

// ---- Hill ----
export const HILLTOP = 28;
export const HILL_ROAD = [[350, 872, 13], [362, 912, 12.6], [378, 946, 9.4], [374, 985, 6], [338, 1040, 8], [352, 1092, 13],
  [410, 1112, 18], [455, 1080, 23], [440, 1050, 26], [405, 1064, HILLTOP]];

// ---- Mountain ----
export const SUMMIT = [385, 212];
export const PEAK = 105;
export const LADDER = { x: 430, y: 308.4, bottom: 45, top: 50.5 };
export const TRAIL_LOW = [[440, 470, 3.5], [438, 405, 6], [458, 350, 26], [425, 325, 42.5], [424, 316, 44.6], [430, 312, LADDER.bottom]];
export const TRAIL_HIGH = [[430, 299, LADDER.top], [446, 291, 57.5], [456, 283, 61], [451, 273, 63.5], [436, 272, 68], [414, 262, 80], [418, 232, 94], [...SUMMIT, PEAK]];

// The side path from the trail to the waterfall runs along one grid row, so its rock faces line up.
export const GAP = { y: 284, west: 398.75, east: 401.25, top: 64 };           // 2.5 m to jump
export const LEDGE = { y: 282, west: 374, east: 391, top: 63.6, width: 0.9 };  // edge along, facing the rock
export const SIDE_PATH_EAST = [[436, 272, 68], [422, 283, 65], [408, 284, GAP.top]];
export const SIDE_PATH_WEST = [[368, 284, LEDGE.top], [368, 262, 60], [367, 247, 60]];
export const FALLS = { x: 350, face: 243, lip: 247, top: 74, ledge: 60 };
export const POOL = { x: 346, y: 256, r: 13, level: 56, floor: 53 };
export const ALCOVE = { x0: 348.4, x1: 351.6, y0: 234, y1: 243.2, floor: FALLS.ledge, height: 2.9 };

// ---- everything else ----
export const RUNWAY = [[643, 645], [826, 640]];
export const BRIDGE = [[497, 791], [561, 779]];
export const PLANE = homeAt(692.5, 214); // at the water's edge, nose to the south
export const BEACH_TREES = [[716, 192, 1.25], [721, 199, 0.95], [713, 185, 1], [724, 190, 1.35], [719, 232, 1.2], [725, 226, 1], [727, 236, 1.4], [715, 243, 0.9], [730, 212, 1.1]]; // x, y before homeAt, size
export const BEACH_ROCKS = [[696, 249, 1.5], [693, 252, 0.9], [698, 253, 0.7], [690, 196, 1.2], [687, 193, 0.7], [709, 203, 0.45], [702, 229, 0.4]];
// Spoilers! The hatch on the Home Island, behind the knoll, and two thickets just like its own with nothing in them. x, y, and which way is out (radians, 0 is east, minus is north)
export const THICKETS = [[823, 124, -0.8], [807, 110, -1.2], [825, 147, -0.1]].map(([x, y, out]) => [...homeAt(x, y), out]);
export const HATCH_HOME = THICKETS[0];
export const THICKET = { clear: 4.8, // metres from the middle without other trees and rocks. Below: how far out, how far to the right, size
  rocks: [[-2.9, 0.3, 1.9], [-1.0, -2.9, 1.8], [-0.3, 2.9, 1.7], [1.5, 1.5, 0.5], [2.6, -1.9, 0.7], [-1.2, 1.3, 0.45]],
  bushes: [[-1.7, -1.1, 0.8], [-1.6, 1.0, 0.7], [0.2, -1.6, 0.65], [0.6, 1.9, 0.6], [2.9, 0.9, 0.75], [3.0, -0.7, 0.6]] }; // bushes do not stop anybody
export const PATHS = {
  bayBridge: [[566, 646], [590, 690], [592, 745], [566, 778]],
  bridge: [[566, 778], [492, 792]],
  bridgeOutpost: OUTPOST_ROAD,
  outpostCliff: CLIFF_PATH,
  outpostHill: HILL_ROAD,
  bayHangars: [[566, 646], [610, 690], [690, 726]],
  hangarsBridge: [[690, 726], [630, 735], [592, 770], [566, 778]],
  bayWreck: [[566, 646], [500, 625], [470, 540], [440, 470], [436, 420], [434, 390]],
  trailLow: TRAIL_LOW, trailHigh: TRAIL_HIGH, sideEast: SIDE_PATH_EAST, sideWest: SIDE_PATH_WEST,
  jettyBay: [[588, 597], [574, 630], [566, 646]],
};
export const JETTY_BOAT = { x: 596.8, y: 567.9, yaw: -0.41 };                 // the Boat's mooring
export const RIVER_JETTY = [[506.5, 803], [521.5, 803]];                      // west bank, 15 m south of the Bridge
export const LONG_JETTY = [[572, 634], [603, 562]];                           // from the beach out to sea
export const SHORT_JETTY = [[516, 622], [541, 571]];                          // the one beside it
export const HOME_JETTY = [[PLANE[0] + 4, PLANE[1] + 25], [PLANE[0] - 17, PLANE[1] + 25]]; // the Home Island, 25 m south of the Plane
export const CRANE = [587.1, 606.7];                                          // on a concrete block beside the longer Jetty
export const JEEP_START = { x: 345, y: 850, yaw: 0.5 };
export const PARTY = { x: 620, y: 999, net: [647, 996] };                      // the beach west of the river mouth
export const SEA_CAVE = { inner: [344, 187], outer: [333, 167], wide: 6 };     // a notch in the north-west cliff, roofed with rock
export const PLACES = {
  Plane: homeAt(708, 208), Crate: homeAt(802, 240), Bay: [566, 646], Jetties: [588, 597], Runway: [735, 643], Hangars: [690, 726],
  Bridge: [485, 793], Outpost: [350, 872], Bunkers: [254, 872], Hill: [410, 1060], 'Mountain Wreck': [434, 390],
  Ladder: [429, 314], 'Rock gap': [411, 284], 'Narrow ledge': [394, 283.5], Waterfall: [367, 254], 'Behind the waterfall': [353, 244.2], Mountain: SUMMIT,
};
