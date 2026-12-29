// PROTOTYPE. A practice yard on the real runway: one of everything the player has to do, a few steps apart.
import * as THREE from 'three';
import { X, Z } from '../../../../../src/world/world.js';
import { merge, paint } from '../../../../../src/render/geometry.js';

const F = 3.5; // the runway is level at this height
const ROCK = 0x8d877c, WOOD = 0x9c7b52, POST = 0x7a6040, OLIVE = 0x5f6b45, STEEL = 0x55595a;
export const BEAM = { x: 684, y: 646 };
export const START = [650, 646], GUN = [752, 640];

// Adds the fixed things to the world before it is drawn.
export function addYard(w) {
  const block = (x0, x1, y0, y1, a, b, col, { deck = false, solid = true, bit = null, rock = false } = {}) => {
    const cx = X((x0 + x1) / 2), cz = Z((y0 + y1) / 2), k = { cx, cy: (a + b) / 2, cz, w: x1 - x0, h: b - a, d: y1 - y0, rot: 0, col, rock };
    w.boxes.push(k); if (solid) w.solids.push(k);
    if (deck) w.decks.push({ cx, cz, w: x1 - x0, d: y1 - y0, rot: 0, top: b, bit });
  };
  block(659.3, 660.7, 651.5, 652.5, F - 0.2, F + 0.9, WOOD);                        // bench for the spark plug
  block(671, 673, 645, 647, F - 0.2, F + 1.1, WOOD, { deck: true });                // crate to jump on
  for (const y of [644.3, 647.4]) block(682.6, 685.4, y, y + 0.3, F - 0.2, F + 2.4, POST); // low tunnel
  block(682.6, 685.4, 644.3, 647.7, F + 1.25, F + 2.4, POST, { solid: false });
  const beam = { cx: X(BEAM.x), cy: F + 1.85, cz: Z(BEAM.y), w: 2.8, h: 1.2, d: 3.4, rot: 0 }; w.solids.push(beam);
  // Tower with a ladder, a ledge along a rock face, then steps down.
  const T = F + 3.2;
  block(694, 700, 640, 644, F - 1, T, ROCK, { deck: true });
  for (const s of [-0.32, 0.32]) block(697 + s - 0.05, 697 + s + 0.05, 644.1, 644.22, F, T + 0.9, POST, { solid: false });
  for (let r = F + 0.3; r < T; r += 0.4) block(696.68, 697.32, 644.12, 644.2, r, r + 0.07, POST, { solid: false });
  w.ladder = { x: X(697), z: Z(644), nx: 0, nz: 1, bottom: F, top: T };
  block(700, 710, 638, 641.6, F - 1, T + 2.2, ROCK);
  block(699.8, 710.2, 641.6, 642.5, T - 0.5, T + 0.02, 0x9b9486, { deck: true, bit: 'ledge', solid: false });
  block(710, 714, 640, 644, F - 1, T, ROCK, { deck: true });
  for (let i = 0; i < 5; i++) block(714 + i, 715 + i, 640, 644, F - 0.2, T - 0.55 * (i + 1), ROCK, { deck: true, solid: false });
  w.bits = { ...w.bits, ladder: { ends: [[697, 646], [697, 642]] }, ledge: { ends: [[698, 642], [712, 642]] } };
  // Rails: straight on, or right through the boarded wall.
  const rail = (a, b) => { const n = Math.hypot(b[0] - a[0], b[1] - a[1]), rot = Math.atan2(b[0] - a[0], b[1] - a[1]);
    for (const s of [-0.5, 0.5]) w.boxes.push({ cx: X((a[0] + b[0]) / 2) + Math.cos(rot) * s, cy: F + 0.12, cz: Z((a[1] + b[1]) / 2) - Math.sin(rot) * s, w: 0.1, h: 0.12, d: n, rot, col: STEEL });
    for (let d = 0.5; d < n; d += 1) w.boxes.push({ cx: X(a[0] + (b[0] - a[0]) * d / n), cy: F + 0.04, cz: Z(a[1] + (b[1] - a[1]) * d / n), w: 1.6, h: 0.08, d: 0.3, rot, col: POST }); };
  rail([718, 652], [730, 652]); rail([730, 652], [745, 652]); rail([730, 652], [745, 658]);
  block(745, 745.5, 650.8, 653.2, F - 0.2, F + 1, WOOD);
  block(752 - 0.6, 752 + 0.6, 638.7, 639.2, F - 0.2, F + 0.8, 0xc2ab7a); // sandbags by the gun
  return { beam, floor: F };
}

const box = (w, h, d, x, y, z, c, rx = 0) => paint(new THREE.BoxGeometry(w, h, d).rotateX(rx).translate(x, y, z), c);
const mat = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
const mesh = (...parts) => { const m = new THREE.Mesh(merge(parts), mat); m.castShadow = true; return m; };
const wheel = (x, z) => paint(new THREE.CylinderGeometry(0.42, 0.42, 0.3, 10).rotateZ(Math.PI / 2).translate(x, 0.42, z), 0x2f302e);

// Everything that moves. Fronts face -z.
export function addMovers(scene, w) {
  const add = m => (scene.add(m), m);
  const jeep = add(mesh(box(1.8, 0.5, 3.6, 0, 0.75, 0, OLIVE), box(1.6, 0.35, 1.2, 0, 1.1, -1.2, OLIVE), ...[1.3, 2.2].map(y => box(1.7, 0.05, 0.05, 0, y, -0.55, STEEL)), ...[-0.83, 0.83].map(x => box(0.05, 0.95, 0.05, x, 1.75, -0.55, STEEL)) /* open frame: the driver's eyes are at 1.75, so nothing crosses there */,
    box(0.1, 0.5, 1.4, -0.85, 1.2, 1, OLIVE), box(0.1, 0.5, 1.4, 0.85, 1.2, 1, OLIVE), paint(new THREE.TorusGeometry(0.19, 0.022, 6, 16).rotateX(-0.6).translate(-0.4, 1.34, -0.35), 0x2f302e), wheel(-0.85, -1.15), wheel(0.85, -1.15), wheel(-0.85, 1.15), wheel(0.85, 1.15)));
  const boat = add(mesh(box(2.2, 0.25, 5.4, 0, 0.1, 0, 0x8a5a3c), box(0.15, 0.6, 5.4, -1.1, 0.4, 0, 0xe8e0cc), box(0.15, 0.6, 5.4, 1.1, 0.4, 0, 0xe8e0cc), box(2.2, 0.6, 0.15, 0, 0.4, 2.7, 0xe8e0cc), box(2.2, 0.6, 0.5, 0, 0.4, -2.8, 0xe8e0cc), box(1.2, 0.6, 0.4, 0, 0.6, -0.8, WOOD)));
  const YEL = 0xd9a441, plane = add(mesh(box(1.4, 0.9, 6.5, 0, 0.9, 0.6, YEL), box(1.1, 0.35, 1.6, 0, 1.5, -1.6, YEL), box(11, 0.18, 1.7, 0, 2.55, -0.6, YEL), box(0.1, 1.1, 0.1, -0.65, 2, -0.9, STEEL), box(0.1, 1.1, 0.1, 0.65, 2, -0.9, STEEL),
    box(0.15, 1.5, 1, 0, 2, 3.6, YEL), box(3.6, 0.12, 0.9, 0, 1.4, 3.6, YEL), box(0.6, 0.5, 6, -1.4, 0.05, 0, 0xe8e0cc), box(0.6, 0.5, 6, 1.4, 0.05, 0, 0xe8e0cc)));
  const prop = mesh(box(2.4, 0.16, 0.08, 0, 0, 0, STEEL)); prop.position.set(0, 1.2, -2.8); plane.add(prop);
  const raft = add(new THREE.Mesh(paint(new THREE.TorusGeometry(1.15, 0.32, 8, 18).rotateX(Math.PI / 2), 0xe07b2c), mat)); raft.visible = false;
  const cart = add(mesh(box(1.3, 0.8, 1.7, 0, 0.85, 0, 0x6e5138), box(1.4, 0.12, 1.8, 0, 1.28, 0, STEEL), box(1.1, 0.3, 1.2, 0, 0.35, 0, STEEL)));
  const lever = add(mesh(box(0.12, 1.1, 0.12, 0, 0.55, 0, 0xb3261e), box(0.22, 0.22, 0.22, 0, 1.15, 0, 0xf6f1df)));
  const boards = add(mesh(...[-0.9, -0.3, 0.3, 0.9].map(z => box(0.12, 2, 0.5, 0, 1, z, WOOD)), box(0.16, 0.2, 2.6, 0, 1.4, 0, POST)));
  const gun = add(mesh(box(0.16, 0.18, 1.5, 0, 0, -0.5, 0x3b3d3c), box(0.3, 0.3, 0.5, 0, 0, 0.3, STEEL)));
  const stand = add(mesh(box(0.1, 1.2, 0.1, 0, 0.6, 0, STEEL))); stand.position.set(X(GUN[0]), F, Z(GUN[1]));
  const flash = mesh(box(0.35, 0.35, 0.5, 0, 0, -1.5, 0xffe08a)); flash.visible = false; gun.add(flash);
  const plug = add(mesh(box(0.12, 0.3, 0.12, 0, 0.2, 0, 0xf6f1df), box(0.18, 0.1, 0.18, 0, 0.12, 0, STEEL)));
  const battery = add(mesh(box(0.55, 0.4, 0.35, 0, 0.2, 0, 0x2d3336), box(0.08, 0.08, 0.08, -0.18, 0.44, 0, 0xb3261e), box(0.08, 0.08, 0.08, 0.18, 0.44, 0, STEEL)));
  const barrels = [[742, 622], [747, 618], [752, 623], [757, 617], [762, 621]].map(([x, y], i) => {
    const m = add(new THREE.Mesh(paint(new THREE.CylinderGeometry(0.5, 0.5, 1.2, 10), i % 2 ? 0xb3261e : 0x3f6f8a), mat)), h = w.ground(X(x), Z(y)) + 0.6;
    m.castShadow = true; m.position.set(X(x), h, Z(y)); return { m, rest: h, vy: 0, up: false };
  });
  return { jeep, boat, plane, prop, raft, cart, lever, boards, gun, flash, plug, battery, barrels };
}
export const trackAt = (s, right) => {
  if (s <= 12) return { x: X(718 + s), z: Z(652), rot: -Math.PI / 2 };
  const n = Math.hypot(15, 6), k = s - 12;
  return right ? { x: X(730 + 15 / n * k), z: Z(652 + 6 / n * k), rot: Math.atan2(-15, -6) } : { x: X(730 + k), z: Z(652), rot: -Math.PI / 2 };
};
