// PROTOTYPE - throwaway. World shape + player physics, no DOM or three.js.
// Units "u" are lukes-map.svg units. x = east, y = south. World metres: X=(x-500)*S, Z=(y-650)*S.
import T from './trace.json' with { type: 'json' };

export const SPEED = { walk: 3, run: 6, swim: 1.2, raft: 3.5, boat: 9, jeep: 9 }; // m/s
export const GAPS = { near: 0, mid: 200, far: 400 };   // extra units between Mainland and Home Island
const AWAY = [0.41, -0.912];                           // direction the Home Island is pushed

const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const lerp = (a, b, t) => a + (b - a) * t;
function segDist(x, y, a, b) {
  const dx = b[0] - a[0], dy = b[1] - a[1], t = clamp(((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1), 0, 1);
  return [Math.hypot(x - a[0] - dx * t, y - a[1] - dy * t), t];
}
function signed(poly, x, y) { // + inside
  let d = 1e9, inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i], b = poly[j]; d = Math.min(d, segDist(x, y, a, b)[0]);
    if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) inside = !inside;
  }
  return inside ? d : -d;
}
function rng(seed) { return () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }; }
const hash = (i, j) => { const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return s - Math.floor(s); };
function noise(x, y) { const i = Math.floor(x), j = Math.floor(y), u = smooth(0, 1, x - i), v = smooth(0, 1, y - j);
  return lerp(lerp(hash(i, j), hash(i + 1, j), u), lerp(hash(i, j + 1), hash(i + 1, j + 1), u), v) * 2 - 1; }

// ---- layout (units) ----
const SUMMIT = [385, 212], PEAK = 105;
const TRAIL = [[440, 470, 3.5], [438, 405, 6], [458, 350, 26], [418, 318, 44], [452, 282, 62], [414, 262, 80], [418, 232, 94], [SUMMIT[0], SUMMIT[1], PEAK]];
const HILLTOP = 28;
const JEEPTRACK = [[375, 930, 6], [372, 985, 5], [338, 1040, 8], [352, 1092, 13], [410, 1112, 18], [455, 1080, 23], [440, 1050, 26], [405, 1064, HILLTOP]];
// flat pads: x, y, radius, height
const PADS = [[492, 792, 16, 3.2], [566, 778, 16, 3.2], [352, 874, 62, 7], [690, 760, 62, 3.5], [750, 800, 34, 3.5],
  [660, 645, 26, 3.5], [710, 643, 26, 3.5], [760, 641, 26, 3.5], [800, 640, 22, 3.5], [560, 645, 18, 2.6], [430, 385, 12, 9]];
export const RUNWAY = [[643, 645], [826, 640]];
const SUB = [[453, 205, 72, 46], [318, 222, 60, 44], [345, 262, 58, 40]]; // lesser peaks: x,y,height,radius

function mountain(x, y) {
  const dx = x - SUMMIT[0], dy = y - SUMMIT[1];
  let h = PEAK * Math.max(0, 1 - Math.hypot(dx / (dx < 0 ? 125 : 108), dy / (dy < 0 ? 46 : 165)));
  for (const [a, b, p, r] of SUB) h = Math.max(h, p * Math.max(0, 1 - Math.hypot(x - a, y - b) / r));
  return h;
}
function carve(h, x, y, path, w, fade) {
  let best = 1e9, th = 0;
  for (let i = 1; i < path.length; i++) { const [d, t] = segDist(x, y, path[i - 1], path[i]); if (d < best) { best = d; th = lerp(path[i - 1][2], path[i][2], t); } }
  return lerp(th, h, smooth(w, fade, best));
}
function landBase(x, y, d) {
  let h = d < 0 ? Math.max(d * 0.22, -9) : 3.5 * smooth(0, 32, d) + 0.4 * Math.min(d, 1);
  if (d > 0) {
    h += noise(x / 38, y / 38) * 1.3 * smooth(15, 60, d);
    const m = mountain(x, y);
    if (m > 0) h += (m * (1 + 0.1 * noise(x / 14, y / 14))) * smooth(0, 14, d);
    const hr = Math.hypot((x - 407) / 84, (y - 1068) / 60);
    h += HILLTOP * smooth(1.05, 0.2, hr);
    for (const [px, py, r, ph] of PADS) h = lerp(ph, h, smooth(r * 0.75, r * 1.4, Math.hypot(x - px, y - py)));
    if (y < 490) h = carve(h, x, y, TRAIL, 3.5, 13);
    if (y > 920) h = carve(h, x, y, JEEPTRACK, 4, 14);
  }
  return h;
}
// Upstream river: centreline and falling water level, from the Mountain down to sea level at y=392.
const RIV = (() => {
  const xs = y => { const o = []; for (let i = 0, j = T.river.length - 1; i < T.river.length; j = i++) { const a = T.river[i], b = T.river[j]; if ((a[1] > y) !== (b[1] > y)) o.push((b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]); } return o.sort((p, q) => p - q); };
  const out = []; let level = 1e9;
  for (let y = 239; y <= 392; y += 3) {
    const [l, r] = xs(y), x = (l + r) / 2;
    level = Math.min(level, Math.max(0, landBase(x, y, signed(T.mainland, x, y)) - 3));
    out.push([x, y, level * (1 - smooth(365, 392, y)), (r - l) / 2]);
  }
  return out;
})();
const upLevel = y => { const i = clamp((y - 239) / 3, 0, RIV.length - 1.001), k = Math.floor(i); return lerp(RIV[k][2], RIV[k + 1][2], i - k); };

function mainHeight(x, y) {
  const d = signed(T.mainland, x, y); let h = landBase(x, y, d);
  if (d > -12) {
    const r = signed(T.river, x, y), wl = y < 392 ? upLevel(y) : 0, up = y < 380;
    if (r > 0) h = Math.min(h, wl - (up ? 0.5 : 0.3 + Math.min(r * 0.3, 2.4)));
    else if (r > -12) h = lerp(wl + 0.2, h, smooth(0, 12, -r));
    if (y > 930) h = Math.min(h, lerp(-2.4, h, smooth(7, 14, segDist(x, y, [698, 994], [760, 951])[0]))); // open the river mouth
  }
  return [h, d];
}
function homeHeight(x, y) {
  const d = signed(T.home, x, y);
  let h = d < 0 ? Math.max(d * 0.22, -9) : 5 * smooth(0, 38, d) + 0.4 * Math.min(d, 1);
  if (d > 0) h += 9 * smooth(1, 0, Math.hypot((x - 795) / 45, (y - 150) / 50)) + noise(x / 20, y / 20) * smooth(5, 25, d);
  return [h, d];
}

const CELL = 4;
function makeGrid(fn, x0, y0, nx, ny, S, ox = 0, oy = 0) {
  const h = new Float32Array((nx + 1) * (ny + 1)), c = new Float32Array(h.length);
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const [a, d] = fn(x0 + i * CELL, y0 + j * CELL); h[j * (nx + 1) + i] = a * S; c[j * (nx + 1) + i] = d; }
  const g = { x0: x0 + ox, y0: y0 + oy, nx, ny, h, c, cell: CELL };
  g.at = (x, y, arr = h) => { // same triangle split as the mesh
    const u = (x - g.x0) / CELL, v = (y - g.y0) / CELL; if (u < 0 || v < 0 || u >= nx || v >= ny) return null;
    const i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, k = j * (nx + 1) + i;
    const p = arr[k], q = arr[k + 1], r = arr[k + nx + 1], s = arr[k + nx + 2];
    return a + b <= 1 ? p + (q - p) * a + (r - p) * b : s + (r - s) * (1 - a) + (q - s) * (1 - b);
  };
  return g;
}

export function buildWorld(S, gap) {
  const off = AWAY.map(v => v * GAPS[gap]);
  const X = x => (x - 500) * S, Z = y => (y - 650) * S, U = X_ => X_ / S + 500, V = Z_ => Z_ / S + 650;
  const main = makeGrid(mainHeight, 196, 140, 168, 262, S), home = makeGrid(homeHeight, 662, 58, 52, 60, S, off[0], off[1]);
  const homeAt = (x, y) => [x + off[0], y + off[1]];
  const sample = (wx, wz) => { const x = U(wx), y = V(wz);
    const a = main.at(x, y), b = home.at(x, y); if (a === null && b === null) return { h: -9 * S, d: -99 };
    if (b === null || (a !== null && a > b)) return { h: a, d: main.at(x, y, main.c) }; return { h: b, d: home.at(x, y, home.c), home: true }; };
  const ground = (wx, wz) => sample(wx, wz).h;

  // ---- things: sizes in real metres so doors stay door sized at every island scale ----
  const boxes = [], decks = [], solids = [];
  const box = (cx, cy, cz, w, h, d, rot, col, solid = true) => { const b = { cx, cy, cz, w, h, d, rot, col }; boxes.push(b); if (solid) solids.push(b); return b; };
  const local = (cx, cz, rot) => (dx, dz) => [cx + dx * Math.cos(rot) + dz * Math.sin(rot), cz - dx * Math.sin(rot) + dz * Math.cos(rot)];
  function building(ux, uy, w, d, h, rot, col, door) { // front (door) faces local -z
    const cx = X(ux), cz = Z(uy), y = ground(cx, cz), p = local(cx, cz, rot), t = 0.3;
    const wall = (dx, dz, ww, dd, hh = h, yy = 0) => { const [a, b] = p(dx, dz); box(a, y + yy + hh / 2, b, ww, hh, dd, rot, col); };
    wall(-w / 2, 0, t, d); wall(w / 2, 0, t, d); wall(0, d / 2, w, t);
    const side = (w - door) / 2; wall(-(door + side) / 2, -d / 2, side, t); wall((door + side) / 2, -d / 2, side, t);
    const lint = h - (door > 6 ? h * 0.8 : 2.2); wall(0, -d / 2, door, t, lint, h - lint);
    const [a, b] = p(0, 0); box(a, y + h + 0.15, b, w + 0.8, 0.3, d + 0.8, rot, 0x7d6a58, false);
    return p;
  }
  function wreck(ux, uy, rot, col = 0x8c8f86, whole = false, sc = 1) {
    const cx = X(ux), cz = Z(uy), y = Math.max(ground(cx, cz), -0.3), p = local(cx, cz, rot);
    const part = (dx, dy, dz, w, h, d, solid = true, c = col) => { const [a, b] = p(dx * sc, dz * sc); box(a, y + dy * sc, b, w * sc, h * sc, d * sc, rot, c, solid); };
    part(0, 1.6, 0, 1.5, 1.6, 9); part(3.4, 1.7, -1, 5.4, 0.25, 2, false); if (!whole) part(-2.2, 0.6, -1, 3, 0.25, 2, false);
    part(0, 2.8, 4, 0.2, 1.6, 1.2, false); part(0, 2, 4, 4, 0.2, 1.1, false);
    if (col === 0xd9a441) { part(-1.3, 0.3, 0, 0.7, 0.6, 7, false); part(1.3, 0.3, 0, 0.7, 0.6, 7, false); }
  }
  // Airfield
  building(664, 752, 34, 28, 11, 0.04, 0x9aa19c, 24); building(716, 748, 34, 28, 11, 0.04, 0x9aa19c, 24);
  building(748, 800, 9, 7, 3.4, -0.1, 0xa8a295, 1.6);
  wreck(785, 672, 0.7); wreck(747, 712, 2.2);
  // Outpost, drawn as four tilted squares
  building(318, 857, 13, 10, 3.6, 0.2, 0xa39a86, 1.6); building(366, 842, 10, 10, 3.6, 0.35, 0xa39a86, 1.6);
  building(336, 905, 11, 10, 3.6, 0.45, 0xa39a86, 1.6); building(380, 887, 13, 9, 3.6, 0.5, 0xa39a86, 1.6);
  { const cx = X(398), cz = Z(858), y = ground(cx, cz); box(cx, y + 0.8, cz, 1.8, 1, 3.6, 0.5, 0x5f6b45); box(cx, y + 1.6, cz + 0.4, 1.7, 0.7, 1.6, 0.5, 0x5f6b45); }
  // Bay
  building(545, 648, 8, 6, 3.4, 0, 0x8f7a60, 3);
  // Wrecks on the Hill and Mountain, the Plane and the crate
  wreck(396, 1066, 1.1); wreck(424, 388, 2.6);
  const planeU = homeAt(698, 214); wreck(planeU[0], planeU[1], 1.2, 0xd9a441);
  { const c = homeAt(806, 246), cx = X(c[0]), cz = Z(c[1]), y = ground(cx, cz); box(cx, y + 0.5, cz, 1.4, 1, 1, 0.3, 0x5f6b45); box(cx - 3.4, y + 0.9, cz - 2.2, 3, 2.4, 2.4, 0.5, 0x77736b); box(cx + 1, y + 0.8, cz - 3.4, 2.6, 2, 2, 0.9, 0x77736b); }
  // Decks: walkable tops. Bridge is damaged: a narrow plank spans the middle.
  const deck = (a, b, width, top, t0 = 0, t1 = 1, col = 0x9c7b52) => {
    const ax = X(a[0]), az = Z(a[1]), bx = X(b[0]), bz = Z(b[1]), len = Math.hypot(bx - ax, bz - az), rot = Math.atan2(bx - ax, bz - az), m = (t0 + t1) / 2;
    const k = { cx: lerp(ax, bx, m), cz: lerp(az, bz, m), w: width, d: len * (t1 - t0), rot, top }; decks.push(k); box(k.cx, top - 0.2, k.cz, width, 0.4, k.d, rot, col, false); return len; };
  const bA = [497, 791], bB = [561, 779], bt = 3.2 * S + 0.12;
  const bridgeLen = deck(bA, bB, 4.5, bt, 0, 0.42); deck(bA, bB, 4.5, bt, 0.58, 1); deck(bA, bB, 1.1, bt, 0.4, 0.6, 0xc39a63);
  for (const t of [0.3, 0.42, 0.58, 0.7]) box(X(lerp(bA[0], bB[0], t)), bt / 2 - 2, Z(lerp(bA[1], bB[1], t)), 3, bt + 3, 0.7, Math.atan2((bB[0] - bA[0]), (bB[1] - bA[1])), 0x7a6040, false);
  deck([516, 622], [541, 571], 3, 1.25 * S); deck([572, 634], [603, 562], 4, 1.25 * S);

  const places = {
    'Plane': homeAt(708, 208), 'Crate': homeAt(802, 240), 'Bay': [566, 646], 'Jetties': [588, 597], 'Runway': [735, 643], 'Hangars': [690, 726], 'Bridge': [485, 793],
    'Outpost': [350, 872], 'Hill': [410, 1060], 'Mountain Wreck': [434, 390], 'Mountain': SUMMIT,
  };
  const radius = { Plane: 16, Crate: 14, Bay: 22, Jetties: 18, Runway: 24, Hangars: 46, Bridge: 14, Outpost: 50, Hill: 24, 'Mountain Wreck': 14, Mountain: 13 };
  const placeAt = (wx, wz) => { const x = U(wx), y = V(wz); let best = null, bd = 1; for (const k in places) { const q = Math.hypot(x - places[k][0], y - places[k][1]) / radius[k]; if (q < bd) { bd = q; best = k; } } return best; };

  // ---- scenery stand-ins ----
  function scatter(n, seed, minD) {
    const R = rng(seed), out = []; let guard = 0;
    while (out.length < n && guard++ < n * 40) {
      const onHome = R() < 0.09, g = onHome ? home : main, x = g.x0 + R() * g.nx * CELL, y = g.y0 + R() * g.ny * CELL;
      const d = g.at(x, y, g.c), h = g.at(x, y); if (d < minD || h < 0.8 * S) continue;
      if (!onHome) {
        if (signed(T.river, x, y) > -7) continue;
        if (h > 62 * S || (noise(x / 45, y / 45) < -0.15 && R() < 0.85)) continue;
        if (x > 625 && x < 835 && y > 615 && y < 825) continue;
        if (Math.hypot(x - 352, y - 874) < 58 || Math.hypot(x - 555, y - 640) < 34) continue;
        if ([TRAIL, JEEPTRACK, ...ROADS].some(p => p.some((q, i) => i && segDist(x, y, p[i - 1], q)[0] < 7))) continue;
      } else if (Math.hypot(x - planeU[0], y - planeU[1]) < 22) continue;
      if (Object.values(places).some(p => Math.hypot(x - p[0], y - p[1]) < 8)) continue;
      out.push([X(x), h, Z(y), 0.75 + R() * 0.7, R() * 6.28]);
    }
    return out;
  }
  const stream = RIV.map(([x, y, l, w]) => [X(x), l * S + 0.12, Z(y), w * S]);
  return { S, gap, X, Z, U, V, main, home, sample, ground, boxes, solids, decks, places, placeAt, scatter, stream, off, homeAt, planeU, bridgeLen };
}

// Player: circle against walls, ground from grid or decks. Returns nothing; mutates p.
export const newPlayer = (x, z) => ({ x, y: 50, z, vy: 0, on: true, mode: 'foot', dist: 0 });
export function support(w, x, z, y) {
  let s = w.ground(x, z), deck = false;
  for (const k of w.decks) { const dx = x - k.cx, dz = z - k.cz, c = Math.cos(k.rot), n = Math.sin(k.rot), lx = dx * c - dz * n, lz = dx * n + dz * c;
    if (Math.abs(lx) <= k.w / 2 && Math.abs(lz) <= k.d / 2 && k.top <= y && k.top > s) { s = k.top; deck = true; } }
  return [s, deck];
}
export function drop(w, p, fromY = 1e4) { p.y = Math.max(support(w, p.x, p.z, fromY)[0], -1); p.vy = 0; p.on = true; }
export function step(w, p, dx, dz, run, jump, crossing, dt) {
  const len = Math.hypot(dx, dz), wet = p.mode !== 'foot';
  const v = p.mode === 'swim' ? SPEED.swim : p.mode === 'afloat' ? SPEED[crossing] : run ? SPEED.run : SPEED.walk;
  const reach = wet ? p.y + 1.3 + 1.25 * w.S : /* climb onto a Jetty, not the Bridge */ p.y + 0.75;
  if (len > 0.01) {
    const mv = Math.min(1, len) * v * dt, ux = dx / len, uz = dz / len;
    const tryMove = (mx, mz) => {
      const m = Math.hypot(mx, mz); if (m < 1e-6) return false;
      let nx = p.x + mx, nz = p.z + mz; const r = p.mode === 'afloat' ? 1 : 0.4;
      for (const b of w.solids) { if (b.cy - b.h / 2 > p.y + 1.7 || b.cy + b.h / 2 < p.y + 0.3) continue;
        const ax = nx - b.cx, az = nz - b.cz; if (Math.abs(ax) > 25 || Math.abs(az) > 25) continue;
        const c = Math.cos(b.rot), n = Math.sin(b.rot), lx = ax * c - az * n, lz = ax * n + az * c, ox = b.w / 2 + r - Math.abs(lx), oz = b.d / 2 + r - Math.abs(lz);
        if (ox > 0 && oz > 0) { let px = 0, pz = 0; if (ox < oz) px = Math.sign(lx || 1) * ox; else pz = Math.sign(lz || 1) * oz; nx += px * c + pz * n; nz += -px * n + pz * c; } }
      const [g, dk] = support(w, nx, nz, reach); 
      if (!dk && !wet && g > 0) { const e = 0.8, slope = (w.ground(nx + mx / m * e, nz + mz / m * e) - w.ground(nx, nz)) / e; if (slope > 1.15 && g > p.y - 0.05) return false; }
      if (!wet && g > p.y + 0.9) return false;
      p.dist += Math.hypot(nx - p.x, nz - p.z); p.x = nx; p.z = nz; return true;
    };
    if (!tryMove(ux * mv, uz * mv)) tryMove(ux * mv, 0) || tryMove(0, uz * mv);
  }
  const [g] = support(w, p.x, p.z, reach), s = w.sample(p.x, p.z);
  if (g < -1 && p.y <= -0.95) { p.mode = s.d > -2 ? 'swim' : 'afloat'; p.y = -1; p.vy = 0; p.on = true; return; }
  p.mode = 'foot';
  if (p.on && jump) { p.vy = 5; p.on = false; }
  if (p.on && p.y - g < 0.6) { p.y = g; p.vy = 0; } else { p.on = false; p.vy -= 14 * dt; p.y += p.vy * dt; if (p.y <= Math.max(g, -1)) { p.y = Math.max(g, -1); p.vy = 0; p.on = true; } }
}

// ---- routes (units), used for the travel table and the scripted walk test ----
export const R = {
  bayBridge: [[566, 646], [590, 690], [592, 745], [566, 778]],
  bridge: [[566, 778], [492, 792]],
  bridgeOutpost: [[492, 792], [440, 830], [404, 872], [350, 872]],
  bayHangars: [[566, 646], [610, 690], [690, 726]],
  hangarsBridge: [[690, 726], [630, 735], [592, 770], [566, 778]],
  outpostHill: [[350, 872], [360, 915], ...JEEPTRACK.map(p => p.slice(0, 2))],
  bayWreck: [[566, 646], [500, 625], [470, 540], [440, 470], [436, 420], [434, 390]],
  wreckSummit: [[434, 390], ...TRAIL.slice(2).map(p => p.slice(0, 2))],
  jettyBay: [[588, 597], [574, 630], [566, 646]],
};
const ROADS = [R.bayBridge, R.bridgeOutpost, R.bayHangars, R.hangarsBridge, R.outpostHill.slice(0, 3), R.bayWreck];
const L = (p, S) => p.reduce((s, q, i) => i ? s + Math.hypot(q[0] - p[i - 1][0], q[1] - p[i - 1][1]) : 0, 0) * S;
export function travel(w) {
  const S = w.S, k = n => L(R[n], S), foot = 4.5, min = (m, v) => m / v / 60;
  const pl = w.planeU, sea = Math.hypot(pl[0] - 592, pl[1] - 566) * S, crate = Math.hypot(100, 32) * S * 1.2;
  const single = { 'Bay to Hangars': k('bayHangars'), 'Bay to Outpost': k('bayBridge') + k('bridge') + k('bridgeOutpost'), 'Outpost to Hill top': k('outpostHill'), 'Bay to Mountain top': k('bayWreck') + k('wreckSummit') };
  const footDirect = 2 * crate + k('bayHangars') + k('hangarsBridge') + k('bridge') + k('bridgeOutpost') + 2 * k('bayWreck');
  const jeep = 2 * (k('bridge') + k('bridgeOutpost')) + 2 * k('outpostHill') + k('bridge') + k('bridgeOutpost') + k('bayBridge') + 4 * k('bayHangars');
  const parts = { foot: min(footDirect, foot), jeep: min(jeep, SPEED.jeep * 0.75), raft: min(sea, SPEED.raft), boat: min(sea * 5, SPEED.boat * 0.9) };
  // exploring on foot, before you know where things are: assume 2.5x the direct walking
  return { single, sea, parts, direct: Object.values(parts).reduce((a, b) => a + b), explored: parts.foot * 2.5 + parts.jeep * 1.3 + parts.raft + parts.boat };
}
export { T, TRAIL, JEEPTRACK };
