// Moving on foot, swimming, climbing the ladder, falling and Rescue. No three.js, so scripts can test it.
import { inside, slideRound } from './world/stuff.js';
import { X, Z } from './world/world.js';

export const SPEED = { walk: 3.6, run: 7.2, swim: 1.2, raft: 7, edge: 1.3, ladder: 1.8 }; // m/s
export const STEEP = 0.85;    // about 40 degrees: steeper ground cannot be climbed, and slides you down
export const CLIFF = 1.7;            // steeper than this counts as falling, not sliding
export const BAD_FALL = 4.5;  // metres
const RADIUS = 0.4, GRAVITY = 14, JUMP = 5;

export const newPlayer = (x, z) => ({ x, y: 0, z, vy: 0, on: true, mode: 'foot', speed: 0, dist: 0, high: 0, slide: 0, still: 0, duck: false, bit: null, back: null, safe: null, rescues: 0 });

export function place(w, p, x, z, y = 1e4) {
  p.x = x; p.z = z; p.y = w.surface(x, z, y).h;
  if (p.y < w.waterLevel(x, z) - 1) p.y = w.waterLevel(x, z) - 1;
  p.vy = 0; p.on = true; p.mode = 'foot'; p.high = p.under = p.y; p.hill = false; p.slide = p.still = 0; p.bit = p.back = null; p.safe = [x, z, p.y];
}
export function rescue(w, p) {
  const [x, z, y] = p.back || p.safe, n = p.rescues + 1;
  place(w, p, x, z, y + 1); p.rescues = n;
}
function enterBit(w, p, name) {
  if (p.bit === name) return;
  p.bit = name;
  const ends = w.bits[name].ends.map(([x, y]) => [X(x), Z(y)]);
  ends.sort((a, b) => Math.hypot(a[0] - p.x, a[1] - p.z) - Math.hypot(b[0] - p.x, b[1] - p.z));
  p.back = [...ends[0], p.y];
}
function pushOut(w, p, x, z, r, caught) { // out of trees and large rocks, then out of walls
  if (!caught) [x, z] = slideRound(w, x, z, p.y, r, Math.hypot(x - p.x, z - p.z) + 0.01);
  for (const b of w.solids) {
    if (b.off || (b.duck && p.duck) || b.cy - b.h / 2 > p.y + 1.7 || b.cy + b.h / 2 < p.y + 0.5) continue;
    const ax = x - b.cx, az = z - b.cz;
    if (Math.abs(ax) > 25 || Math.abs(az) > 25) continue;
    const c = Math.cos(b.rot), n = Math.sin(b.rot), lx = ax * c - az * n, lz = ax * n + az * c;
    const ox = b.w / 2 + r - Math.abs(lx), oz = b.d / 2 + r - Math.abs(lz);
    if (ox <= 0 || oz <= 0) continue;
    const px = ox < oz ? Math.sign(lx || 1) * ox : 0, pz = ox < oz ? 0 : Math.sign(lz || 1) * oz;
    x += px * c + pz * n; z += -px * n + pz * c;
  }
  return [x, z];
}
function tryMove(w, p, mx, mz) {
  if (Math.hypot(mx, mz) < 1e-6) return false;
  const wet = p.mode === 'swim' || p.mode === 'afloat';
  const r = p.mode === 'afloat' ? 1 : RADIUS, was = inside(w, p.x, p.z, p.y, r), caught = !wet && was > 0.1, // landed in a tree: nobody gets that far in by walking, so let him walk out, even where trees overlap
    [x, z] = pushOut(w, p, p.x + mx, p.z + mz, r, caught), deep = inside(w, x, z, p.y, r);
  if (!caught && deep > 0.02 && deep > was + 1e-6) return false; // no squeezing between two trees
  const s = w.surface(x, z, p.y + (wet ? 2.55 : 0.75));
  if (!wet && s.h > p.y + 0.9) return false;
  if (!s.deck && s.steep > STEEP && s.h > p.y + 1e-4 && (!wet || s.h > w.waterLevel(x, z))) return false;
  p.dist += Math.hypot(x - p.x, z - p.z); p.x = x; p.z = z;
  return true;
}
function onLadder(w, p, ux, uz, len, jump, dt) {
  const l = w.ladder, up = -(ux * l.nx + uz * l.nz) * Math.min(1, len);
  if (jump) { p.mode = 'foot'; p.on = p.hill = false; p.x += l.nx * 0.5; p.z += l.nz * 0.5; p.high = p.y; return; }
  p.x = l.x + l.nx * 0.55; p.z = l.z + l.nz * 0.55; p.y += up * SPEED.ladder * dt; p.high = p.y;
  if (p.y >= l.top) { p.x = l.x - l.nx * 0.7; p.z = l.z - l.nz * 0.7; p.y = l.top; p.mode = 'foot'; p.on = true; }
  else if (p.y <= l.bottom + 0.05 && up < 0) { p.x = l.x + l.nx * 1.1; p.z = l.z + l.nz * 1.1; p.mode = 'foot'; p.y = w.surface(p.x, p.z, p.y + 0.8).h; p.on = true; }
}
function grabLadder(w, p, ux, uz) {
  if (!w.ladder) return false;
  const l = w.ladder, dx = p.x - l.x, dz = p.z - l.z, out = dx * l.nx + dz * l.nz, across = Math.abs(dx * l.nz - dz * l.nx), into = -(ux * l.nx + uz * l.nz);
  if (across > 0.7) return false;
  const below = out > 0 && out < 0.9 && into > 0.4 && p.y > l.bottom - 1 && p.y < l.top - 0.3;
  const above = out <= 0.1 && out > -0.6 && into < -0.4 && Math.abs(p.y - l.top) < 0.3;
  if (!below && !above) return false;
  if (above) p.y = l.top - 0.1;
  p.mode = 'ladder'; p.vy = 0; p.high = p.y; enterBit(w, p, l.bit || 'ladder');
  return true;
}

// Move one time step. (dx, dz) is the wanted direction in world axes, up to length 1.
export function step(w, p, { dx, dz, run, jump, pace = 1, leap = 1 }, dt) {
  const parts = Math.ceil((run ? SPEED.run : SPEED.walk) * pace * dt / 0.25); // short moves, so that nobody runs through a wall
  if (parts > 1) { const n = p.rescues; for (let i = 0; i < parts && p.rescues === n; i++) step(w, p, { dx, dz, run, jump: jump && !i, pace, leap }, dt / parts); return; }
  const pull = w.pull?.(p.x, p.z) ?? 1, len = Math.hypot(dx, dz), ux = len > 0.01 ? dx / len : 0, uz = len > 0.01 ? dz / len : 0;
  if (p.mode === 'ladder') return onLadder(w, p, ux, uz, len, jump, dt);
  if (p.mode === 'foot' && len > 0.01 && grabLadder(w, p, ux, uz)) return;

  const wet = p.mode === 'swim' || p.mode === 'afloat';
  if (len > 0.01) {
    const edging = p.on && p.bit === 'ledge' && w.surface(p.x, p.z, p.y + 0.1).deck?.bit === 'ledge';
    const v = p.mode === 'swim' ? SPEED.swim : p.mode === 'afloat' ? SPEED.raft : edging ? SPEED.edge : (run ? SPEED.run : SPEED.walk) * pace;
    const mx = ux * Math.min(1, len) * v * dt, mz = uz * Math.min(1, len) * v * dt;
    // Edging: hug the rock. Pushing outwards does nothing, so only a jump can take you off.
    const outwards = edging && (() => { const s = w.surface(p.x + mx, p.z + mz, p.y + 0.75); return !s.deck && s.h < p.y - 1; })();
    if (outwards) tryMove(w, p, mx, 0);
    else if (!tryMove(w, p, mx, mz)) tryMove(w, p, mx, 0) || tryMove(w, p, 0, mz);
  }

  let s = w.surface(p.x, p.z, p.y + (wet ? 2.55 : 0.75));
  const level = w.waterLevel(p.x, p.z);
  if (s.h < level - 1 && p.y <= level - 0.95) {
    p.mode = level === 0 && w.sample(p.x, p.z).coast < -2 ? 'afloat' : 'swim';
    p.y = level - 1; p.vy = 0; p.on = true; p.high = p.y; p.slide = 0; p.hill = false; p.bit = p.back = null;
    return;
  }
  p.mode = 'foot';
  // hill: since he last stood still or ran, all the ground below was a slope he could have run down. No cliff, roof edge or ledge.
  if (p.under - s.h > 0.6 || (!s.deck && s.steep > STEEP)) p.hill = false; p.under = s.h;
  if (p.on && jump) { p.vy = JUMP * leap; p.on = false; p.high = Math.max(p.high, p.y); }
  if (p.on && p.y - s.h < 0.6 || wet && s.h > p.y) { p.y = s.h; p.vy = 0; p.on = true; }
  else {
    p.on = false; p.vy -= GRAVITY * pull * dt; p.y += p.vy * dt; p.high = Math.max(p.high, p.y);
    if (p.y > Math.max(s.h, level - 1) || p.vy > 0) return;
    p.y = Math.max(s.h, level - 1); p.vy = 0; p.on = true;
    if (s.h < level - 0.3) p.high = p.y; // water breaks the fall
    if (s.h < level - 1) return;          // the next step swims
  }

  if (!s.deck && s.steep > STEEP) { // too steep to stand on
    const v = Math.min(3 + 2 * s.steep, 8) * dt / s.steep, x = p.x - s.sx * v, z = p.z - s.sz * v, before = p.y;
    [p.x, p.z] = pushOut(w, p, x, z, RADIUS);
    s = w.surface(p.x, p.z, p.y + 0.75);
    if (p.y - s.h < 1.5) p.y = s.h; else p.on = false;
    p.slide += dt; p.still = 0;
    if (s.steep < CLIFF && p.on) p.high = Math.min(p.high, Math.max(p.y, before));
    if (p.slide > 5) rescue(w, p);
    return;
  }
  if (p.high - p.y > BAD_FALL / pull && !p.hill) return rescue(w, p); // jumping down a hill is not a fall
  p.high = p.y; p.hill = true; p.slide = 0;
  if (s.deck?.bit) enterBit(w, p, s.deck.bit); else p.bit = p.back = null;
  p.still += dt;
  if (p.still > 0.4 && !p.bit) { p.still = 0; if (w.safeGround(p.x, p.z, p.y)) p.safe = [p.x, p.z, p.y]; }
}
