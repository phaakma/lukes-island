// Spoilers! The outside of the little submarines, and the grapple arm that can be bolted on.
import * as THREE from 'three';
import { at, ball, box, drum, loft, merge, paint, tube } from './geometry.js';
import { solid } from './materials.js';

const STEEL = 0x767d80, DARK = 0x2c2f30, BRASS = 0xd6a02c, RED = 0xb8352a, YELLOW = 0xe3b23c;
export const COATS = { yellow: [YELLOW, 0x2f6fc0, 4], grey: [0x6f7f88, 0xf0e6cc, 1] };

function hull(coat, ink, number) { // short, round and rather pleased with itself
  const Y = coat, l = [loft([[-7.2, -0.75, 0.12, 0.12], [-6.9, -0.75, 0.5, 0.5], [-6, -0.8, 1.05, 0.95], [-4, -0.9, 1.4, 1.25], [3, -0.9, 1.4, 1.25], [5.5, -0.8, 0.95, 0.9], [7, -0.7, 0.3, 0.32]], 18, Y, { power: 2.3 }), box(1.5, 0.12, 12, 0, 0.3, 0, 0x6e5138)];
  for (const s of [-1, 1]) { for (let i = 0; i < 6; i++) l.push(drum(0.03, 0.75, s * 1.15, 0.7, -5 + i * 2, STEEL, 5)); l.push(tube([s * 1.15, 1.06, -5], [s * 1.15, 1.06, 5], 0.02, STEEL), ball(0.26, s * 0.92, -0.25, -5.9, 0xffffff, 12, 8), ball(0.13, s * 1.06, -0.2, -6.08, DARK, 10, 6), box(0.9, 0.08, 0.8, s * 1.5, -0.7, 5.6, RED)); }
  l.push(loft([[-1.95, 1.3, 0.35, 1.05], [-1.5, 1.35, 0.66, 1.1], [0.2, 1.35, 0.7, 1.1], [0.9, 1.2, 0.3, 0.95]], 16, Y, { power: 3 }), drum(0.42, 0.1, 0, 2.5, -0.5, STEEL, 16), at(drum(0.4, 0.07, 0, 0, 0, RED, 16), 0, 2.85, -0.12, 1.15), drum(0.05, 1.5, 0.2, 3.1, -1.2, STEEL, 8), box(0.16, 0.14, 0.24, 0.2, 3.85, -1.25, DARK), at(paint(new THREE.CylinderGeometry(0.1, 0.24, 0.3, 10), BRASS), -0.35, 2.7, -1.5, -1.3), box(0.08, 1, 0.9, 0, 0, 6.8, RED));
  for (const s of [-1, 1]) for (const q of number === 4 ? [box(0.03, 0.62, 0.11, s * 0.715, 1.55, 0.02 - s * 0.14, ink), box(0.03, 0.11, 0.52, s * 0.715, 1.42, 0, ink), box(0.03, 0.42, 0.11, s * 0.715, 1.66, s * 0.16, ink)] : [box(0.03, 0.62, 0.13, s * 0.715, 1.55, 0, ink), box(0.03, 0.1, 0.4, s * 0.715, 1.28, 0, ink)]) l.push(q);
  return l;
}
// The arm, from where it is bolted on (0, 0, 0), reaching forward and down to the claw.
export function clawParts() {
  const l = [box(0.5, 0.3, 0.5, 0, 0, 0, STEEL), at(drum(0.2, 0.6, 0, 0, 0, DARK, 12), 0, 0, 0, 0, 0, Math.PI / 2), tube([0, 0, 0], [0, 0.32, -1.1], 0.1, 0xc7b23c, 8), ball(0.16, 0, 0.32, -1.1, DARK, 10, 8), tube([0, 0.32, -1.1], [0, 0.02, -2.0], 0.08, 0xc7b23c, 8), tube([0.12, 0.05, -0.2], [0.12, 0.3, -0.95], 0.035, BRASS, 6), ball(0.13, 0, 0.02, -2.0, STEEL, 10, 8)];
  for (let i = 0; i < 3; i++) { const a = i * 2.094 + Math.PI / 2, x = Math.cos(a), y = Math.sin(a); l.push(tube([0, 0.02, -2], [x * 0.26, 0.02 + y * 0.26, -2.22], 0.04, STEEL, 6), tube([x * 0.26, 0.02 + y * 0.26, -2.22], [x * 0.07, 0.02 + y * 0.07, -2.56], 0.032, STEEL, 6)); } return l;
}
export function makeSubmarine(id) {
  const g = new THREE.Group(), body = new THREE.Mesh(merge(hull(...COATS[id])), solid()), arm = new THREE.Mesh(merge(clawParts()), solid()); body.castShadow = body.receiveShadow = arm.castShadow = true; arm.position.set(0, -0.3, -6.3); arm.visible = false; g.add(body, arm); g.rotation.order = 'YXZ'; return Object.assign(g, { arm });
}
