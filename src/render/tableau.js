// Spoilers! The last picture for those who found the most.
import * as THREE from 'three';
import { ENDING, POEM } from '../game/text.js';
import { at, ball, box, drum, merge, paint, ring, tube } from './geometry.js';
import { solid } from './materials.js';
import { makePlane } from './plane.js';
import { calmWater } from './interior.js';

const RED = 0xb3261e, WOOD = 0xb48a58, DARK = 0x2c2f30, BRASS = 0xe0b03a, SKIN = 0xe8b48c, NAVY = 0x1f3558, WHITE = 0xfbf6ea, GEM = 0xcdf4ff;
function luke() { // captain's hat, big grin
  const l = [box(0.17, 0.72, 0.2, -0.12, 0.38, 0, NAVY), box(0.17, 0.72, 0.2, 0.12, 0.38, 0, NAVY), box(0.2, 0.1, 0.32, -0.12, 0.05, 0.05, DARK), box(0.2, 0.1, 0.32, 0.12, 0.05, 0.05, DARK), at(drum(0.26, 0.62, 0, 0, 0, NAVY, 14, 0.22).scale(1, 1, 0.72), 0, 1.04, 0), box(0.1, 0.34, 0.02, 0, 1.16, 0.18, WHITE), box(0.05, 0.28, 0.03, 0, 1.12, 0.185, RED),
    tube([-0.24, 1.28, 0], [-0.4, 0.86, 0.06], 0.065, NAVY, 8), ball(0.07, -0.41, 0.8, 0.07, SKIN), tube([0.24, 1.28, 0], [0.5, 1.5, 0.1], 0.065, NAVY, 8), tube([0.5, 1.5, 0.1], [0.34, 1.72, 0.16], 0.06, NAVY, 8), ball(0.07, 0.31, 1.74, 0.16, SKIN), ...[-0.4, -0.36].map(y => at(ring(0.066, 0.01, BRASS, 5, 12), y, 0.9 - (y + 0.4), 0.055, 1.2)),
    drum(0.07, 0.12, 0, 1.4, 0, SKIN, 8), ball(0.2, 0, 1.6, 0, SKIN, 16, 12), ball(0.215, 0, 1.63, -0.035, 0x7a4a28, 14, 10), ...[-0.07, 0.07].map(x => ball(0.024, x, 1.63, 0.185, DARK, 8, 6)), ball(0.028, 0, 1.585, 0.2, 0xdc9f78, 8, 6), at(paint(new THREE.TorusGeometry(0.075, 0.014, 6, 12, Math.PI), 0x8a2f2a), 0, 1.55, 0.18, 0.1, 0, Math.PI),
    drum(0.23, 0.05, 0, 1.75, 0, NAVY, 18), drum(0.26, 0.1, 0, 1.82, 0, WHITE, 18, 0.29), drum(0.29, 0.03, 0, 1.88, 0, WHITE, 18), at(drum(0.16, 0.02, 0, 0, 0, DARK, 14).scale(1.2, 1, 0.8), 0, 1.735, 0.18, 0.25), ball(0.04, 0, 1.8, 0.25, BRASS, 8, 6)];
  return l;
}
export function makeTableau() {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(48, 1, 0.1, 600); scene.background = new THREE.Color(0xf7d9b0); scene.fog = new THREE.Fog(0xf7d9b0, 60, 260);
  const sun = new THREE.DirectionalLight(0xffdfae, 3.1); sun.position.set(14, 12, 18); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.normalBias = 0.05; Object.assign(sun.shadow.camera, { left: -16, right: 16, top: 16, bottom: -16, near: 1, far: 60 }); scene.add(sun, new THREE.HemisphereLight(0xe6e8ff, 0xd9a970, 1.7));
  const add = (l, m = solid()) => { const q = new THREE.Mesh(merge(l), m); q.castShadow = q.receiveShadow = true; scene.add(q); return q; };
  const sea = calmWater(-250, 250, -250, 60, 0, 0x2f8f9c, 0xffe6bd, 0.3); scene.add(sea);
  // jetty and carpet
  const list = []; for (let i = 0; i < 30; i++) list.push(box(3.2, 0.12, 0.42, 0, 0.94, 6 - i * 0.46, i % 3 ? WOOD : 0xa47c4e)); for (let z = 5; z > -8; z -= 3) for (const x of [-1.5, 1.5]) list.push(drum(0.12, 3, x, 0, z, 0x6e5138, 8)); list.push(box(1.3, 0.03, 13.6, 0, 1.015, -0.7, RED), box(1.16, 0.034, 13.6, 0, 1.015, -0.7, 0xc93328));
  for (const s of [-1, 1]) for (let z = 4.4; z > -6; z -= 3.4) { list.push(drum(0.13, 0.05, s * 0.95, 1.03, z, BRASS), drum(0.028, 0.95, s * 0.95, 1.48, z, BRASS, 8), ball(0.06, s * 0.95, 1.98, z, BRASS, 10, 8)); if (z - 3.4 > -6) { const p = Array.from({ length: 7 }, (_, i) => [s * 0.95, 1.86 - Math.sin(i / 6 * Math.PI) * 0.28, z - i / 6 * 3.4]); for (let i = 1; i < 7; i++) list.push(tube(p[i - 1], p[i], 0.032, RED, 6)); } }
  add(list); { const l = add(luke(), solid({ flatShading: false })); l.position.set(-0.42, 1.03, 1.5); l.rotation.y = 0.18; }
  { const p = makePlane(solid({ flatShading: false }), { yellow: 0xffd23c }); for (const k in p.parts) p.parts[k].visible = true; p.group.position.set(4.4, -0.35, -3.6); p.group.rotation.y = 0.62; scene.add(p.group); scene.plane = p.group; }
  // chests of what was brought home
  const gems = []; for (const [x, z, r] of [[-1.15, 2.7, 0.3], [1.1, 3, -0.4]]) { const c = [box(0.8, 0.42, 0.5, 0, 0.21, 0, 0x7a4a28), box(0.84, 0.06, 0.54, 0, 0.3, 0, BRASS), box(0.8, 0.12, 0.5, 0, 0.55, -0.32, 0x7a4a28, -1.1)]; for (let i = 0; i < 26; i++) { const a = i * 2.4, q = Math.sqrt(i / 26); gems.push([x + Math.cos(a) * q * 0.32, 1.45 + (1 - q) * 0.16, z + Math.sin(a) * q * 0.18]); } const m = add(c); m.position.set(x, 1.02, z); m.rotation.y = r; }
  const jewel = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.06, 0), new THREE.MeshPhongMaterial({ color: GEM, emissive: 0x4a98ab, shininess: 160, flatShading: true }), gems.length), M = new THREE.Matrix4(); gems.forEach((p, i) => jewel.setMatrixAt(i, M.makeRotationFromEuler(new THREE.Euler(i, i * 2, 0)).setPosition(...p))); scene.add(jewel);
  // the sign and the framed poem
  const board = (W, H, px, draw, x, y, z, turn) => { const c = document.createElement('canvas'); c.width = px; c.height = Math.round(px * H / W); draw(c.getContext('2d'), c.width, c.height); const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; const m = new THREE.Mesh(new THREE.PlaneGeometry(W, H), new THREE.MeshLambertMaterial({ map })); m.position.set(x, y, z); m.rotation.y = turn; scene.add(m); return m; };
  board(5.6, 1.15, 1400, (q, W, H) => { q.fillStyle = '#1f3558'; q.fillRect(0, 0, W, H); q.strokeStyle = '#e0b03a'; q.lineWidth = 14; q.strokeRect(14, 14, W - 28, H - 28); q.fillStyle = '#ffd97a'; q.font = `800 ${H * 0.62}px "Arial Narrow",Impact,sans-serif`; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText(ENDING.airline, W / 2, H / 2 + 8, W * 0.92); }, -0.1, 4.25, -7.2, 0); add([box(5.8, 1.3, 0.1, -0.1, 4.25, -7.28, BRASS), drum(0.09, 4, -2.8, 2.6, -7.35, WOOD, 8), drum(0.09, 4, 2.6, 2.6, -7.35, WOOD, 8)]);
  board(0.92, 0.72, 700, (q, W, H) => { q.fillStyle = '#f0e2bd'; q.fillRect(0, 0, W, H); q.fillStyle = '#3a2c1c'; q.textAlign = 'center'; q.font = `italic ${H * 0.075}px Georgia,serif`; [...POEM, '', 'T. Finch'].forEach((t, i) => q.fillText(t, W / 2, H * (0.24 + i * 0.115), W * 0.88)); }, -1.42, 1.98, 0.9, 0.42); { const m = add([box(1.04, 0.84, 0.05, 0, 0, -0.035, BRASS), tube([-0.3, -0.4, -0.05], [-0.38, -0.96, 0.04], 0.025, WOOD), tube([0.3, -0.4, -0.05], [0.38, -0.96, 0.04], 0.025, WOOD), tube([0, -0.3, -0.06], [0, -0.96, -0.42], 0.025, WOOD)]); m.position.set(-1.42, 1.98, 0.9); m.rotation.y = 0.42; }
  const isle = []; for (const [x, z, r, h] of [[-60, -170, 46, 24], [-95, -180, 40, 13], [70, -190, 60, 16]]) isle.push(paint(new THREE.ConeGeometry(r, h, 9).translate(x, h / 2 - 1, z), 0x8fa06a)); add(isle).castShadow = false;
  return { scene, camera, update(t) { sea.material.uniforms.t.value = t; camera.aspect = innerWidth / innerHeight; const wide = Math.min(1, camera.aspect / 1.5), k = Math.min(1, t / 14), e = 1 - (1 - k) ** 3; camera.position.set(-1.9 + e * 0.9, 2.5 + e * 0.12, 9.6 / Math.max(0.6, wide) - e * 2.1); camera.lookAt(0.45, 2.2, -0.8); camera.updateProjectionMatrix(); scene.plane.position.y = -0.35 + Math.sin(t * 1.1) * 0.04; scene.plane.rotation.z = Math.sin(t * 0.9) * 0.012; jewel.material.emissiveIntensity = 1 + 0.4 * Math.sin(t * 3); } };
}
