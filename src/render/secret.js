// Spoilers! The special things under the Outpost.
import * as THREE from 'three';
import { SUB, TUNNEL } from '../world/below.js';
import { X, Z } from '../world/world.js';
import { rng } from '../world/maths.js';
import { at, ball, box, drum, loft, merge, paint, ring, tube } from './geometry.js';
import { BALL_COLOURS, ballMaterial, ballShape, mover } from './models.js';
import { bake } from './interior.js';
import { signs, solid } from './materials.js';

const OLIVE = 0x66734a, STEEL = 0x767d80, DARK = 0x2c2f30, BRASS = 0xd6a02c, RED = 0xb8352a, CREAM = 0xf0e6cc, WOOD = 0x9c7b52, BLUE = 0x2f6fc0;

function island(w, S) { // the whole map, on a table
  const K = 260, NX = 80, NZ = 122, x0 = 130, y0 = 25, pos = [], col = [], c = new THREE.Color(), [mx, my, mz] = S.model, hs = [];
  const h = (i, j) => Math.max(-1.2, w.ground(X(x0 + i * 10), Z(y0 + j * 10))); for (let j = 0; j <= NZ; j++) for (let i = 0; i <= NX; i++) hs.push(h(i, j)); const at2 = (i, j) => hs[j * (NX + 1) + i], P = (i, j) => [mx + (i * 10 - 400) / K, my + 0.05 + at2(i, j) / K * 1.7, mz + (j * 10 - 610) / K];
  const tri = (...v) => { const y = Math.max(...v.map(q => at2(...q))); if (y < -1) return; c.set(y < 0.3 ? 0x7fb3b5 : y < 2 ? 0xe2c993 : y < 24 ? 0x8f9f52 : y < 60 ? 0x8f8a5c : 0xb7a795); for (const q of v) { pos.push(...P(...q)); col.push(c.r, c.g, c.b); } };
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { tri([i, j], [i, j + 1], [i + 1, j]); tri([i + 1, j], [i, j + 1], [i + 1, j + 1]); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals();
  const l = [g, box(3.25, 0.05, 4.85, mx, my + 0.02, mz, 0x4f8f9c)], put = (x, y) => [mx + (x - x0 - 400) / K, my + 0.06 + Math.max(0, w.ground(X(x), Z(y))) / K * 1.7, mz + (y - y0 - 610) / K];
  for (const [x, y, k] of [[350, 872, RED], [690, 726, RED], [566, 646, RED], [410, 1060, RED], [385, 212, BRASS], [620, 999, 0xf27a9b], [708 - 51, 208 + 113, 0x3f7fd0]]) { const [a, b, d] = put(x, y); l.push(tube([a, b, d], [a, b + 0.2, d], 0.006, DARK, 4), ball(0.026, a, b + 0.21, d, k, 8, 6)); }
  for (const [x, y, r] of [[210, 560, 0.6], [850, 860, 2.2], [180, 1120, 1.2]]) { const [a, b, d] = put(x, y); l.push(at(paint(new THREE.CapsuleGeometry(0.035, 0.16, 3, 8), 0xe8b13a), a, b + 0.03, d, Math.PI / 2, r), at(box(0.02, 0.06, 0.05, 0, 0.06, 0, 0xe8b13a), a, b + 0.01, d, 0, r)); }
  return l;
}
function submarine() { // short, round and rather pleased with itself
  const Y = 0xe3b23c, { x, z } = SUB, l = [loft([[-7.2, -0.75, 0.12, 0.12], [-6.9, -0.75, 0.5, 0.5], [-6, -0.8, 1.05, 0.95], [-4, -0.9, 1.4, 1.25], [3, -0.9, 1.4, 1.25], [5.5, -0.8, 0.95, 0.9], [7, -0.7, 0.3, 0.32]], 18, Y, { power: 2.3 }), box(1.5, 0.12, 12, 0, 0.3, 0, 0x6e5138)];
  for (const s of [-1, 1]) { for (let i = 0; i < 6; i++) l.push(drum(0.03, 0.75, s * 1.15, 0.7, -5 + i * 2, STEEL, 5)); l.push(tube([s * 1.15, 1.06, -5], [s * 1.15, 1.06, 5], 0.02, STEEL), ball(0.26, s * 0.92, -0.25, -5.9, 0xffffff, 12, 8), ball(0.13, s * 1.06, -0.2, -6.08, DARK, 10, 6), box(0.9, 0.08, 0.8, s * 1.5, -0.7, 5.6, RED)); }
  l.push(loft([[-1.95, 1.3, 0.35, 1.05], [-1.5, 1.35, 0.66, 1.1], [0.2, 1.35, 0.7, 1.1], [0.9, 1.2, 0.3, 0.95]], 16, Y, { power: 3 }), drum(0.42, 0.1, 0, 2.5, -0.5, STEEL, 16), at(drum(0.4, 0.07, 0, 0, 0, RED, 16), 0, 2.85, -0.12, 1.15), drum(0.05, 1.5, 0.2, 3.1, -1.2, STEEL, 8), box(0.16, 0.14, 0.24, 0.2, 3.85, -1.25, DARK), at(paint(new THREE.CylinderGeometry(0.1, 0.24, 0.3, 10), BRASS), -0.35, 2.7, -1.5, -1.3), box(0.08, 1, 0.9, 0, 0, 6.8, RED));
  for (const s of [-1, 1]) for (const q of [box(0.03, 0.62, 0.11, s * 0.715, 1.55, 0.02 - s * 0.14, BLUE), box(0.03, 0.11, 0.52, s * 0.715, 1.42, 0, BLUE), box(0.03, 0.42, 0.11, s * 0.715, 1.66, s * 0.16, BLUE)]) l.push(q);
  return l.map(g => g.translate(x, 0, z));
}
function sergeant() {
  const g = new THREE.Group(), G = 0x7d9152, G2 = 0x55663a, body = mover([paint(new THREE.SphereGeometry(0.24, 14, 7, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.85, 1.2).translate(0, 0.09, 0), G2), drum(0.25, 0.05, 0, 0.09, 0, 0xc2a86a, 14).scale(1, 1, 1.2), ...[[0, 0.27, 0], [0.13, 0.22, 0.08], [-0.13, 0.22, 0.08], [0.1, 0.22, -0.13], [-0.1, 0.22, -0.13], [0, 0.2, 0.2]].map(([a, b, c]) => at(drum(0.055, 0.03, 0, 0, 0, 0x8a7a42, 6), a, b, c, c * 2.4, 0, -a * 2.6))], { smooth: true });
  const head = mover([ball(0.085, 0, 0.03, -0.06, G, 10, 8), tube([0, -0.03, 0.12], [0, 0.01, -0.04], 0.045, G, 8), ...[-1, 1].flatMap(s => [ball(0.02, s * 0.055, 0.05, -0.115, 0xffffff, 6, 5), ball(0.011, s * 0.06, 0.05, -0.132, DARK, 5, 4)]), paint(new THREE.SphereGeometry(0.105, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2).translate(0, 0.055, -0.045), OLIVE), drum(0.118, 0.015, 0, 0.06, -0.045, OLIVE, 12), ...[-1, 1].flatMap(s => [box(0.012, 0.018, 0.075, s * 0.096, 0.125, -0.045, RED), at(box(0.012, 0.075, 0.018, 0, 0, 0, RED), s * 0.102, 0.093, -0.045 - s * 0.012, s * 0.45)]), box(0.06, 0.018, 0.012, 0, 0.13, -0.135, RED), at(box(0.018, 0.06, 0.012, 0, 0, 0, RED), 0.014, 0.1, -0.148, 0, 0, -0.35)], { smooth: true });
  const legs = [[-0.19, -0.17], [0.19, -0.17], [-0.19, 0.18], [0.19, 0.18]].map(([x, z]) => { const m = mover([drum(0.05, 0.12, 0, 0, 0, G, 8), ball(0.055, 0, -0.05, -0.02, G, 8, 5)]); m.position.set(x, 0.07, z); return m; }); head.position.set(0, 0.16, -0.32); g.add(body, head, ...legs); g.scale.setScalar(1.25); return Object.assign(g, { head, legs });
}
export function makeSecret(inside, w, room) {
  const { scene, light } = inside, S = room.spots, R = rng(12), add = l => { const m = new THREE.Mesh(bake(merge(l), light), solid({ baked: true })); scene.add(m); return m; };
  add([...island(w, S), ...submarine(), ...[0, 1, 2, 3].map(i => at(drum(0.055, 0.3, 0, 0, 0, [CREAM, BRASS, CREAM, RED][i], 8), S.torpedo[0] - 0.6, 0.6 + (i % 2) * 0.62, 6.2 + (i >> 1) * 0.02, Math.PI / 2))]);
  const lamp = (m, x, y, z) => { m.material.emissive.setRGB(...light(x, y, z)); return m; };
  // the cage of beach balls
  const n = 74, cage = new THREE.InstancedMesh(ballShape(12, 6), ballMaterial(true), n), tone = new Float32Array(n * 3), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), c = new THREE.Color(); cage.material.emissive.setRGB(...light(27.5, 1.6, 4.4)); cage.material.emissive.multiplyScalar(0.9);
  for (let i = 0; i < n; i++) { const row = Math.floor(i / 12); cage.setMatrixAt(i, M.compose(new THREE.Vector3(26.75 + (i % 4) * 0.56 + R() * 0.1 + (row % 2) * 0.12, 0.72 + row * 0.37, 2.95 + (Math.floor(i / 4) % 3) * 0.5 + R() * 0.08), Q.setFromEuler(E.set(R() * 6, R() * 6, R() * 6)), new THREE.Vector3(0.68, 0.68, 0.68))); c.set(BALL_COLOURS[i % 6]).toArray(tone, i * 3); }
  cage.geometry.setAttribute('tone', new THREE.InstancedBufferAttribute(tone, 3)); scene.add(cage);
  // things that move
  const shell = sergeant(); scene.add(shell);
  const car = mover([box(1.1, 0.1, 2.2, 0, 0.42, 0, 0xc7b23c), box(1, 0.06, 0.4, 0, 0.82, 0.35, WOOD), box(0.9, 0.36, 0.34, 0, 0.62, 0.35, DARK), box(1, 0.4, 0.06, 0, 1.08, 0.58, WOOD), ...[-0.4, 0.4].flatMap(x => [-0.7, 0.7].map(z => at(drum(0.17, 0.09, 0, 0, 0, DARK), x, 0.2, z, 0, 0, Math.PI / 2))), tube([0.35, 0.45, -0.7], [0.35, 1.05, -0.62], 0.025, STEEL), ball(0.05, 0.35, 1.07, -0.62, RED, 8, 6), at(ring(0.07, 0.02, BRASS, 6, 12), -0.35, 1.0, -0.75), tube([-0.35, 0.45, -0.75], [-0.35, 0.95, -0.75], 0.02, STEEL), box(0.26, 0.2, 0.1, 0, 0.56, -1.12, CREAM)]); car.rotation.y = -Math.PI / 2; scene.add(car);
  const horn = new THREE.Group(), [gx, gy, gz] = S.gramophone, trumpet = mover([paint(new THREE.LatheGeometry([[0.02, 0], [0.03, 0.25], [0.08, 0.42], [0.2, 0.56], [0.34, 0.62], [0.335, 0.63], [0.18, 0.57], [0.06, 0.42]].map(p => new THREE.Vector2(...p)), 14), BRASS)], { smooth: true }); trumpet.material.side = THREE.DoubleSide; trumpet.position.set(-0.26, 0.12, -0.24); trumpet.rotation.set(0.75, 0.75, 0, 'YXZ'); const disc = mover([drum(0.23, 0.02, 0, 0, 0, DARK, 20), drum(0.08, 0.025, 0, 0, 0, RED, 12), box(0.36, 0.004, 0.012, 0, 0.014, 0, 0x55595a)]); disc.position.y = 0.05; horn.add(trumpet, disc); horn.position.set(gx, gy, gz); scene.add(horn); lamp(trumpet, gx, gy + 0.4, gz); lamp(disc, gx, gy + 0.2, gz);
  const D = room.safeDoor, door = mover([box(0.1, D.h, D.d, 0, 0, D.d / 2, D.col), at(drum(0.13, 0.05, 0, 0, 0, STEEL, 16), -0.08, 0.1, D.d * 0.45, 0, 0, Math.PI / 2), at(ring(0.17, 0.02, BRASS, 6, 5), -0.12, -0.25, D.d * 0.45, 0, Math.PI / 2), ...[-0.4, 0.4].map(y => box(0.13, 0.16, 0.08, 0, y, 0.02, DARK))]); door.position.set(D.cx - 0.02, D.cy, D.cz - D.d / 2); scene.add(door); lamp(door, D.cx - 0.5, D.cy, D.cz); add([box(0.02, D.h - 0.14, D.d - 0.14, D.cx + 0.025, D.cy, D.cz, 0x16181a), box(0.12, 0.03, D.d - 0.2, D.cx - 0.03, D.cy - 0.18, D.cz, 0x5d6a66)]);
  const radar = new THREE.Mesh(new THREE.CircleGeometry(0.4, 32), new THREE.ShaderMaterial({ uniforms: { t: { value: 0 } }, vertexShader: 'varying vec2 u;void main(){u=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `uniform float t;varying vec2 u;void main(){float r=length(u),a=atan(u.y,u.x),s=mod(a+t*1.6,6.2832)/6.2832;vec3 c=vec3(.01,.09,.05)+vec3(.15,.9,.45)*(pow(s,7.)*.8+smoothstep(.02,.0,abs(fract(r*3.)-.5)-.46)*.12+smoothstep(.012,.0,min(abs(u.x),abs(u.y)))*.18);vec2 b=vec2(.35*cos(t*.13),.28*sin(t*.17)+.2);float e=mod(atan(b.y,b.x)+t*1.6,6.2832)/6.2832;c+=vec3(.5,1.,.6)*smoothstep(.07,.03,length(u-b))*pow(e,3.);gl_FragColor=vec4(c*step(r,1.),1.);\n#include <colorspace_fragment>\n}` })); radar.position.set(S.radar[0], S.radar[1] + 0.04, -14.48); scene.add(radar);
  const button = mover([at(drum(0.13, 0.1, 0, 0, 0, RED, 16), 0, 0, 0, 0, 0, Math.PI / 2)]); button.position.set(S.button[0] + 0.02, S.button[1], S.button[2]); scene.add(button); button.material.emissive.set(0xffffff);
  const banner = signs([{ text: 'HAPPY BIRTHDAY, SERGEANT', x: 20.9, y: 3.2, z: -10, yaw: -Math.PI / 2, w: 6, h: 0.6, style: 'party' }], null, 1024); banner.material.emissive.set(0xffffff); banner.visible = false; scene.add(banner);
  const hemi = scene.children.find(o => o.isHemisphereLight), calm = hemi.color.clone(), low = hemi.intensity; let open = 0;
  return { car, update(g, time, dt) {
    const s = g.shell, up = g.show > 0; shell.position.set(s.x, 0, s.z); shell.rotation.y = s.yaw + (s.happy > 38 ? Math.sin(time * 14) * 0.2 : 0); const k = s.walk * 26; shell.legs.forEach((l, i) => { l.rotation.x = Math.sin(k + (i % 3 ? Math.PI : 0)) * 0.5; }); shell.head.position.y = 0.16 + Math.sin(time * 1.3) * 0.008 + (s.happy > 37 ? Math.abs(Math.sin(time * 9)) * 0.03 : 0); shell.head.rotation.y = Math.sin(time * 0.6) * 0.25; const l = light(s.x, 0.4, s.z); for (const m of [shell.children[0], shell.head, ...shell.legs]) m.material.emissive.setRGB(...l);
    car.position.set(g.S.trolley, 0, TUNNEL.z); car.material.emissive.setRGB(...light(g.S.trolley, 1, TUNNEL.z)); if (g.S.gramophone) disc.rotation.y -= dt * 7; radar.material.uniforms.t.value = time % 1000; open += ((g.S.safe ? 1 : 0) - open) * Math.min(1, dt * 1.6); door.rotation.y = -open * 1.95; button.position.x = S.button[0] + (g.count > 0 ? 0.07 : 0.02); banner.visible = up;
    if (g.count > 0) { hemi.color.set(0xff2a1a); hemi.intensity = 1.2 + Math.sin(time * 7) * 0.9; } else { hemi.color.copy(calm); hemi.intensity = low; }
  } };
}
