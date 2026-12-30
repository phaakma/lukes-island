// Two rides for Luke himself: down the river in the Life Raft, waterfalls and all, and off the Mountain by parachute. No three.js.
import { clamp } from '../world/maths.js';
import { SUMMIT } from '../world/layout.js';
import { X, Z } from '../world/world.js';
import { R } from './balls.js';
import { wrap } from './vehicles.js';

export const CHUTES = ['chute1', 'chute2', 'chute3'], SINK = 3.1;
const UNDER = R + 0.91, HIGH = 88; // the raft floats like a beach ball; UNDER is from its middle down to the player's feet

export function makeRides(g, { sound }) {
  const { p, w, view } = g; let raft = null, chute = null, ashore = 0, leap = false, stuck = 0;
  // The river at a place: its level, and how deep it is. Null when there is no current there.
  function river(x, y, z) { const q = g.balls.water({ space: 'out', x, y: y + 0.6, z }); if (Math.hypot(q.fx, q.fz) < 0.1 && !(raft && y < 1.5 && w.sample(x, z).coast > -2)) return null; const { level } = q; return { level, deep: level - w.surface(x, z, Math.max(y, level) + 0.3).h }; }
  function board(x, z, level, vy = 0) {
    raft = { space: 'out', x, y: Math.min(level + R, p.y + UNDER + 0.3), z, vx: 0, vy: Math.max(vy, -9), vz: 0, spin: 0, face: 0, still: 0, paddle: [0, 0] }; stuck = 0; Object.assign(p, { mode: 'afloat', on: true, vy: 0, bit: null, back: null, slide: 0 });
  }
  const api = {
    get rafting() { return !!raft && p.mode === 'afloat'; }, get chute() { return p.mode === 'chute' ? chute : null; }, get fall() { return raft ? raft.vy : 0; },
    reset() { raft = chute = null; leap = false; ashore = 0; },
    // Before the usual step. True when the river has done the moving.
    river(dx, dz, jump, dt) {
      ashore -= dt; if (raft && p.mode !== 'afloat') raft = null;
      if (!raft) {
        if (p.mode === 'ladder' || p.mode === 'chute') return false; const q = river(p.x, p.y, p.z); if (!q) return false; const falling = !p.on && p.mode === 'foot';
        if (falling ? p.vy > 0 || p.y + p.vy * dt * 1.5 > q.level || q.deep < 0.3 : p.y > q.level - 0.2 || q.deep < (ashore > 0 ? 0.8 : 0.22)) return false; board(p.x, p.z, q.level, p.vy);
      }
      const b = raft, was = b.y; b.paddle = [dx * 3.6, dz * 3.6]; const len = Math.hypot(dx, dz), here = river(b.x, b.y - R, b.z);
      if (len > 0.3 && here && b.y < here.level + R + 0.3) { // paddling at the bank: step out
        const x = b.x + dx / len * 1.3, z = b.z + dz / len * 1.3, s = w.surface(x, z, here.level + 1.1), r = river(x, here.level, z); if ((!r || r.deep < 0.1) && s.h > here.level - 0.1 && (s.deck || s.steep < 0.8) && !g.wall(x, z, s.h, 0.4)) { Object.assign(p, { x, z, y: s.h, mode: 'foot', on: true, vy: 0, high: s.h }); raft = null; ashore = 1; return true; }
      }
      if (jump && b.floating) { b.vy = 4.6; sound('ball'); } b.hit = false; g.balls.float(b, w, dt); { const q = river(b.x, b.y - R, b.z); if (q && b.y < q.level + R - 0.35 && q.deep > 0.2) { b.y += (q.level + R - 0.35 - b.y) * Math.min(1, dt * 14); b.vy = Math.max(b.vy, -2); } } if (b.hit && b.fell > 1.5) sound('splash'); b.fell = b.vy < -0.5 ? (b.fell || 0) + was - b.y : 0;
      b.drop = (b.drop || 0) * (1 - dt * 0.15) + Math.max(0, was - b.y); if (b.drop > 12) { g.page('river'); g.S.did.river = true; }
      if (Math.hypot(b.vx, b.vz) < 0.35 && here) { if ((stuck += dt) > 2) { stuck = 0; b.vy = 3.5; const q = g.balls.water(b); b.vx = q.fx; b.vz = q.fz; } } else stuck = 0;
      p.x = b.x; p.z = b.z; p.y = b.y - UNDER; p.high = p.y; p.on = true;
      if (!here && !river(b.x, b.y - R, b.z) && b.y - R < 0.4 && w.ground(b.x, b.z) < -1) { raft = null; p.y = -1; } // out at sea: the usual Life Raft again
      else if (!here && b.y - R > 0.4 && w.surface(b.x, b.z, b.y).h > b.y - R - 0.2 && (b.dry = (b.dry || 0) + dt) > 1.2) { raft = null; Object.assign(p, { mode: 'foot', on: true, y: w.surface(b.x, b.z, b.y).h }); p.high = p.y; } else if (here) b.dry = 0;
      return true;
    },
    // A long fall that ends beside the river ends in the river instead.
    catch(old, rescues) {
      if (old.on || p.rescues === rescues) return; for (let r = 0.5; r < 6; r += 0.7) for (let a = 0; a < 6.28; a += 0.4) { const x = old.x + Math.cos(a) * r, z = old.z + Math.sin(a) * r, q = river(x, old.y - 1, z); if (!q || q.deep < 0.35 || q.level > old.y + 1 || q.level < old.y - 6) continue; p.rescues = rescues; p.y = q.level - 1; board(x, z, q.level, -6); p.x = x; p.z = z; p.high = p.y; sound('splash'); return; }
    },
    // Jumping off the top of the Mountain with a parachute in the backpack.
    leap(jump) { if (p.on || p.mode !== 'foot') leap = p.mode === 'foot' && jump && !p.duck && p.y > HIGH && Math.hypot(p.x - X(SUMMIT[0]), p.z - Z(SUMMIT[1])) < 30 && !!CHUTES.find(g.has); },
    open() {
      if (!leap || p.on || p.mode !== 'foot' || p.vy > 0 || p.y - w.surface(p.x, p.z, p.y).h < 2.6) return false; leap = false; p.mode = 'chute'; p.bit = p.back = null; chute = { vx: -Math.sin(view.yaw) * 6, vz: -Math.cos(view.yaw) * 6, vy: p.vy, yaw: view.yaw, t: 0, bank: 0 }; sound('chute'); g.say('FWOOMP! It opened!', 3); g.page('jump'); return true;
    },
    glide(i, dt) {
      const c = chute; c.t += dt; view.yaw -= i.side * 1.15 * dt; const turn = wrap(view.yaw - c.yaw); c.yaw += clamp(turn, -1.3 * dt, 1.3 * dt); c.bank += (clamp(turn * 0.6, -0.4, 0.4) - c.bank) * Math.min(1, dt * 3);
      const speed = 6 + (i.fwd > 0 ? 4 * i.fwd : 3.4 * i.fwd), k = Math.min(1, dt * 1.4); c.vx += (-Math.sin(c.yaw) * speed - c.vx) * k; c.vz += (-Math.cos(c.yaw) * speed - c.vz) * k; c.vy += (-(SINK + i.fwd * 0.7) - c.vy) * Math.min(1, dt * 3);
      p.x += c.vx * dt; p.z += c.vz * dt; p.y += c.vy * dt; p.speed = speed; p.on = false; p.high = p.y;
      for (const r of w.roofs) { // slide off a roof rather than through it
        const a = p.x - r.cx, b = p.z - r.cz, cs = Math.cos(r.rot), n = Math.sin(r.rot), lx = a * cs - b * n, lz = a * n + b * cs, top = r.y + (r.arch ? 3.4 : 0.6); if (Math.abs(lx) > r.w / 2 + 0.6 || Math.abs(lz) > r.d / 2 + 0.6 || p.y > top || p.y < top - 3) continue;
        p.y = top; const along = r.w / 2 - Math.abs(lx) < r.d / 2 - Math.abs(lz), mx = along ? Math.sign(lx || 1) * 6 * dt : 0, mz = along ? 0 : Math.sign(lz || 1) * 6 * dt; p.x += mx * cs + mz * n; p.z += -mx * n + mz * cs;
      }
      const q = river(p.x, p.y, p.z), level = q ? q.level : w.waterLevel(p.x, p.z), s = w.surface(p.x, p.z, p.y + 0.9);
      if (s.h < level - (q ? 0.35 : 1) && p.y < level - 0.2) { if (q) board(p.x, p.z, level, -3); else { p.mode = 'foot'; p.on = false; p.y = level - 0.96; p.vy = -1; p.high = p.y; } land(true); return; }
      if (p.y > s.h) return;
      if (!s.deck && s.steep > 0.8) { const l = s.steep || 1; p.y = s.h + 0.02; c.vx -= s.sx / l * 26 * dt; c.vz -= s.sz / l * 26 * dt; p.x -= s.sx / l * 3.5 * dt; p.z -= s.sz / l * 3.5 * dt; p.y = Math.max(p.y, w.surface(p.x, p.z, p.y + 0.9).h); return; } // too steep: carried on down the slope
      Object.assign(p, { y: s.h, mode: 'foot', on: true, vy: 0, high: s.h }); if (g.wall(p.x, p.z, p.y, 0.3)) p.safe ||= [p.x, p.z, p.y]; land(false);
    },
  };
  function land(wet) {
    const it = g.S.items, id = CHUTES.find(g.has); if (id) it[id].at = 'used'; g.landed = { x: p.x, y: p.y, z: p.z, yaw: chute.yaw, wet }; g.S.did.jump = true; chute = null; if (!wet) sound('bump');
    if (CHUTES.every(k => it[k].at === 'used')) { g.putChutes(); g.say('Down safely! That was the last one. Or did I see more where I found them?', 5); } else g.say(wet ? 'Splash! The Life Raft can have me back. The parachute is soaked.' : 'Down safely! The parachute is in a terrible knot. I need another one.', 5);
  }
  return api;
}
