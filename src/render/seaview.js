// What can be seen through the long window of the bunker: the sea floor going down into the blue, and whoever swims past.
import * as THREE from 'three';
import { noise, rng } from '../world/maths.js';
import { GLASS } from '../world/rooms.js';
import { clock, coralShape, flapping, kelpShape, makeFish, many, stoneShape, strew, sunlit, swaying, tuftShape, turtleShape } from './creatures.js';
import { box, merge } from './geometry.js';
import { glow, solid } from './materials.js';
import { floorOf, specksIn } from './underwater.js';

const DEEP = 0x0f5a78, G = 0x2f6f80, FAR = 62;
export function addSeaView(scene) {
  const R = rng(31), { x0, x1, y0, y1, z: Z } = GLASS, E = { emissive: 0x2c6f86 }, lit = (o = {}) => sunlit(solid({ ...E, ...o }), { low: -30, strength: 0.7 });
  const bed = (x, z) => -1.7 + noise(x / 6, z / 6) * 0.8 + Math.max(0, Math.abs(x) - 12) * 0.12 - Math.max(0, Z - 16 - z) * 0.08;
  scene.add(new THREE.Mesh(floorOf(-46, 46, Z - 58, Z - 0.4, 2, (x, z) => [x, bed(x, z), z], (x, y, z, steep) => (steep > 0.3 ? 0x7f8a72 : noise(x / 5, z / 5) > 0.25 ? 0x7d9470 : 0xd8c795)), lit()));
  // the water behind it all: light above, dark below
  const back = new THREE.PlaneGeometry(180, 110, 1, 22).translate(0, 30, Z - FAR), c = new THREE.Color(), up = new THREE.Color(0x4fb0c4), low = new THREE.Color(DEEP), col = []; for (let i = 0; i < back.attributes.position.count; i++) { const k = Math.min(1, Math.max(0, (back.attributes.position.getY(i) + 2) / 22)); c.lerpColors(low, up, k * k * (3 - 2 * k)); col.push(c.r, c.g, c.b); }
  back.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); scene.add(new THREE.Mesh(back, glow({ fog: false, depthWrite: false })));
  // shafts of light that lean and fade
  const pos = [], tone = [], shaft = (x, z, w, k) => { const P = (u, y) => [x + u * w * (1 + (26 - y) * 0.05) + (26 - y) * 0.34, y, z], put = (p, v) => { pos.push(...p); tone.push(v * 0.5, v * 0.9, v); }; for (const s of [-1, 1]) { const a = P(0, 26), b = P(s, 26), d = P(0, -1), e = P(s, -1); put(a, k); put(b, 0); put(e, 0); put(a, k); put(e, 0); put(d, 0); } };
  for (let i = 0; i < 11; i++) shaft(-30 + i * 4.4 + R() * 2, Z - 7 - R() * 24, 0.6 + R() * 1.3, 0.045 + R() * 0.05);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(tone, 3)); const rays = new THREE.Mesh(g, glow({ transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false, blending: THREE.AdditiveBlending })); rays.renderOrder = 3; scene.add(rays);
  // the garden: tall weed at the sides, low things in the middle
  const spot = (n, near, far, wide, clear = 0) => { const l = []; while (l.length < n) { const z = Z - near - R() ** 1.3 * (far - near), x = (R() * 2 - 1) * (wide + (Z - z) * 0.5); if (Math.abs(x) < clear) continue; l.push([x, bed(x, z) - 0.1, z]); } return l; };
  strew(scene, stoneShape(), lit(), spot(26, 2.5, 30, 10), [0x7f8a78, 0x8f8a74, 0x6d7d78], 0.5, 2.4, 3); strew(scene, coralShape(), lit(), spot(34, 1.6, 16, 8), [0xf0609a, 0xf27a4a, 0xf2c02b, 0xb46be0, 0xf0ede2], 0.7, 1.7, 4);
  strew(scene, tuftShape(), sunlit(swaying(E), { low: -30 }), spot(90, 1, 22, 9), [0x5f9a4c, 0x7fae4a, 0x3f8f7a, 0xb06aa0], 0.7, 1.7, 7); strew(scene, kelpShape(), sunlit(swaying(E), { low: -30 }), spot(34, 3, 22, 8, 4.5), [0xffffff, 0xd8e8b0], 5, 10, 8);
  const fish = makeFish(scene, [
    { kind: 'slim', n: 40, size: 0.5, tones: [0x6fd0f0, 0x3f9fe0, 0xc8f0ff], at: [0, 2.6, Z - 9], across: 14, along: 4, speed: 1.7, spread: 2.2, tight: 0.8 }, { kind: 'slim', n: 18, size: 0.7, tones: [0xf2c02b, 0xffd84a], at: [-1, 0.9, Z - 5.5], across: 9, along: 2.4, speed: -1.1, spread: 1.5 },
    { kind: 'round', n: 9, size: 0.7, tones: [0xf27a2a, 0x4a5fd0, 0xf0609a], at: [2, 0.6, Z - 4.5], across: 7, along: 1.9, speed: 0.6, spread: 1.4, tight: 5 }, { kind: 'puffer', n: 2, size: 0.9, tones: [0xe8c86a], at: [1, 1.7, Z - 3.4], across: 5, along: 1, speed: 0.35, spread: 0.6, tight: 4 },
  ], { emissive: G });
  const turtle = many(scene, turtleShape(), flapping({ emissive: G }), 1), specks = specksIn(260, 26), middle = new THREE.Vector3(0, 2, Z - 13.6); scene.add(specks);
  // the glass, and its steel frame
  const pane = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, y1 - y0).translate(0, (y0 + y1) / 2, Z + 0.06), new THREE.MeshBasicMaterial({ color: 0xbff0ff, transparent: true, opacity: 0.07, depthWrite: false, fog: false })); pane.renderOrder = 4; scene.add(pane);
  const F = 0x6c7a78, bars = [box(x1 - x0 + 0.3, 0.14, 0.34, 0, y0 - 0.02, Z + 0.1, F), box(x1 - x0 + 0.3, 0.14, 0.34, 0, y1 + 0.02, Z + 0.1, F)]; for (let i = 0; i <= 4; i++) bars.push(box(i % 4 ? 0.12 : 0.18, y1 - y0, 0.3, x0 + (x1 - x0) * i / 4, (y0 + y1) / 2, Z + 0.1, F)); for (let i = 0; i < 26; i++) for (const y of [y0 - 0.02, y1 + 0.02]) bars.push(box(0.05, 0.05, 0.03, x0 + 0.2 + i * 0.544, y, Z + 0.28, 0xb98a35)); scene.add(new THREE.Mesh(merge(bars), solid({ emissive: 0x2a3a3e })));
  return { update(camera, dt) {
    const t = clock.value; fish.update(t, camera.position, dt, null); const a = t * 0.1 + 1.2, rx = 15, rz = 5; turtle.put(0, Math.cos(a) * rx, 2 + Math.sin(t * 0.3) * 0.7, Z - 9 + Math.sin(a) * rz, Math.atan2(Math.sin(a) * rx, -Math.cos(a) * rz), 1.2, 0.05, 0.2); turtle.instanceMatrix.needsUpdate = true;
    rays.material.color.setScalar(0.85 + 0.15 * Math.sin(t * 0.5)); rays.position.x = Math.sin(t * 0.12) * 1.2; specks.look(middle, 12, 1);
  } };
}
