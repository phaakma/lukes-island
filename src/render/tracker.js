// Spoilers! The map tables: the whole island in small, with little models that go where the real ones go.
import * as THREE from 'three';
import { tracked } from '../game/subs.js';
import { X, Z } from '../world/world.js';
import { at, ball, box, drum } from './geometry.js';
import { mover } from './models.js';

const DARK = 0x2c2f30, RED = 0xb8352a, CREAM = 0xf0e6cc, K = 260, X0 = 130, Y0 = 25;
const spot = (w, [mx, my, mz], x, y) => [mx + (x - X0 - 400) / K, my + 0.06 + Math.max(0, w.ground(X(x), Z(y))) / K * 1.7, mz + (y - Y0 - 610) / K];
const sub = c => [at(drum(0.034, 0.17, 0, 0, 0, c, 8), 0, 0.03, 0, Math.PI / 2), ball(0.034, 0, 0.03, -0.085, c, 8, 6), ball(0.034, 0, 0.03, 0.085, c, 8, 6), box(0.026, 0.05, 0.05, 0, 0.075, 0, c)], plane = (c, d) => [box(0.036, 0.034, 0.17, 0, 0.05, 0, c), box(0.22, 0.012, 0.05, 0, 0.062, -0.02, c), box(0.09, 0.01, 0.03, 0, 0.055, 0.075, d), box(0.01, 0.04, 0.03, 0, 0.08, 0.075, d)];
const SHAPES = { yellow: () => sub(0xf0b429), grey: () => sub(0x8b979c), jeep: () => [box(0.07, 0.035, 0.12, 0, 0.04, 0, 0x5f7a3a), box(0.06, 0.03, 0.05, 0, 0.07, 0.02, 0x4a5f2e), ...[-1, 1].flatMap(x => [-1, 1].map(z => at(drum(0.02, 0.015, 0, 0, 0, DARK, 8), x * 0.038, 0.02, z * 0.038, 0, 0, Math.PI / 2)))], boat: () => [box(0.065, 0.035, 0.14, 0, 0.02, 0.01, 0x2f7fc8), at(box(0.046, 0.035, 0.046, 0, 0, 0, 0x2f7fc8), 0, 0.02, -0.06, 0, Math.PI / 4), box(0.04, 0.04, 0.05, 0, 0.055, 0.03, CREAM)], plane: () => plane(0xd8412f, CREAM), bike: () => [box(0.02, 0.03, 0.08, 0, 0.045, 0, RED), ...[-1, 1].map(z => at(drum(0.024, 0.012, 0, 0, 0, DARK, 10), 0, 0.024, z * 0.045, 0, 0, Math.PI / 2))] };

export function addTracker(scene, w, S, light) {
  const g = new THREE.Group(), l = light(S[0], S[1] + 0.4, S[2]), made = {}, make = t => { const m = mover((SHAPES[t.id] || (() => plane(0x8f9698, 0x777d80)))()); m.material.emissive.setRGB(...l); m.scale.setScalar(t.kind === 'wreck' ? 0.85 : 1.25); g.add(m); return m; }; scene.add(g); let wait = 0;
  return { group: g, made, update(q, time, dt) {
    if (Math.hypot(q.p.x - S[0], q.p.z - S[2]) > 16) return; if ((wait -= dt) > 0) return; wait = 0.2; const now = new Set();
    for (const t of tracked(q)) { now.add(t.id); const m = made[t.id] ||= make(t), x = Math.min(925, Math.max(135, t.x + 500)), y = Math.min(1240, Math.max(30, t.z + 650)); m.position.set(...spot(w, S, x, y)); m.rotation.y = t.yaw; } for (const id in made) made[id].visible = now.has(id);
  } };
}
