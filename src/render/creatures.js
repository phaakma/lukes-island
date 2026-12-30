// Fish and other things under the sea, shared by the places that look out into the water. Fronts face -z.
import * as THREE from 'three';
import { rng } from '../world/maths.js';
import { at, ball, box, drum, loft, merge, paint, ring, tube } from './geometry.js';
import { solid } from './materials.js';
import { both, fin, twoTone } from './sealife.js';

const DARK = 0x14181b, M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(0, 0, 0, 'YXZ'), P = new THREE.Vector3(), S = new THREE.Vector3();
export const clock = { value: 0 }; // one clock for everything that sways

// A material whose shape moves in the shader. `beat` is a different number for each one drawn.
export function moving(key, code, { attrs = '', uniforms = {}, more = '', ...rest } = {}) {
  const m = solid(rest), old = m.onBeforeCompile;
  m.onBeforeCompile = s => { old(s); Object.assign(s.uniforms, { t: clock }, uniforms); s.vertexShader = `uniform float t;attribute float beat;${attrs}${more}\n` + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\n${code}`); };
  m.customProgramCacheKey = () => 'moving' + key; return m;
}
export function many(scene, shape, material, n, extra = {}) { // many of one thing, in one call
  const m = new THREE.InstancedMesh(shape, material, n); m.frustumCulled = false; const R = rng(n * 7 + 3), b = new Float32Array(n); for (let i = 0; i < n; i++) b[i] = R() * 6.28; shape.setAttribute('beat', new THREE.InstancedBufferAttribute(b, 1));
  for (const [k, size] of Object.entries(extra)) shape.setAttribute(k, new THREE.InstancedBufferAttribute(new Float32Array(n * size), size).setUsage(THREE.DynamicDrawUsage));
  m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(m); m.put = (i, x, y, z, yaw = 0, k = 1, pitch = 0, roll = 0) => { m.setMatrixAt(i, M.compose(P.set(x, y, z), Q.setFromEuler(E.set(pitch, yaw, roll)), S.setScalar(k))); }; return m;
}
export function one(scene, shape, material, beat = 0) { const n = shape.attributes.position.count; shape.setAttribute('beat', new THREE.BufferAttribute(new Float32Array(n).fill(beat), 1)); const m = new THREE.Mesh(shape, material); m.rotation.order = 'YXZ'; scene.add(m); return m; }

// ---- fish ----
const eyes = (x, y, z, r) => both(s => [ball(r, s * x, y, z, 0xffffff, 7, 5), ball(r * 0.6, s * (x + r * 0.62), y, z - r * 0.25, DARK, 5, 4)]).flat();
const FISH = {
  slim: () => merge([twoTone(loft([[-0.5, 0, 0.02, 0.03], [-0.36, 0, 0.07, 0.1], [-0.1, 0, 0.09, 0.14], [0.18, 0, 0.055, 0.09], [0.36, 0, 0.02, 0.035]], 8, 0xffffff, { power: 2 }), 0xffffff, 0xe8eee8, () => -0.02), fin([0, 0.02, 0.33, 0.4, 0.01], [0, 0.17, 0.46, 0.54, 0.004], 0xffffff, true), fin([0, -0.02, 0.33, 0.4, 0.01], [0, -0.17, 0.46, 0.54, 0.004], 0xffffff, true), fin([0, 0.12, -0.12, 0.12, 0.01], [0, 0.22, 0.04, 0.14, 0.004], 0xffffff, true), ...eyes(0.062, 0.03, -0.36, 0.025)]),
  round: () => merge([loft([[-0.5, 0, 0.03, 0.05], [-0.36, 0.01, 0.11, 0.2], [-0.12, 0.02, 0.13, 0.33], [0.14, 0.01, 0.09, 0.26], [0.3, 0, 0.03, 0.08]], 8, 0xffffff, { power: 2 }), at(loft([[-0.05, 0.02, 0.135, 0.335], [0.05, 0.02, 0.128, 0.318]], 8, 0xfff8e8, { power: 2 }), 0, 0, 0), fin([0, 0, 0.26, 0.36, 0.012], [0, 0.22, 0.46, 0.56, 0.004], 0xffd84a, true), fin([0, 0, 0.26, 0.36, 0.012], [0, -0.22, 0.46, 0.56, 0.004], 0xffd84a, true), fin([0, 0.28, -0.12, 0.18, 0.012], [0, 0.48, 0.12, 0.26, 0.004], 0xffd84a, true), ...eyes(0.09, 0.07, -0.35, 0.045)]),
  puffer: () => merge([twoTone(ball(0.34, 0, 0, 0, 0xffffff, 12, 9), 0xffffff, 0xfff6df, () => -0.08), ...Array.from({ length: 26 }, (_, i) => { const a = i * 2.4, y = 1 - (i + 0.5) / 13, r = Math.sqrt(1 - y * y), d = new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r); return paint(new THREE.ConeGeometry(0.025, 0.12, 4).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d)).translate(d.x * 0.37, d.y * 0.37, d.z * 0.37), 0xfff0c8); }), fin([0, 0, 0.3, 0.38, 0.02], [0, 0.16, 0.46, 0.52, 0.005], 0xffd84a, true), fin([0, 0, 0.3, 0.38, 0.02], [0, -0.16, 0.46, 0.52, 0.005], 0xffd84a, true), ...both(s => fin([s * 0.3, 0, -0.05, 0.08, 0.02], [s * 0.5, 0.02, 0.02, 0.12, 0.005], 0xffd84a)), ...eyes(0.17, 0.12, -0.25, 0.08), at(ring(0.05, 0.02, 0xe88a7a, 5, 10), 0, -0.05, -0.34)]),
};
const WIGGLE = 'float tail=smoothstep(-.35,.55,position.z);transformed.x+=sin(t*(7.+sin(beat)*2.)+beat-position.z*4.)*.13*tail;';
// schools: [{ kind, n, size, tones, at: [x, y, z], across, along, turn, speed, spread, tall }]. They swim round ovals and come to food.
export function makeFish(scene, schools, { emissive = 0x000000, sight = 75 } = {}) {
  const R = rng(41), sets = {}, tone = new THREE.Color(), kinds = [...new Set(schools.map(s => s.kind))];
  for (const k of kinds) { const all = schools.filter(s => s.kind === k), n = all.reduce((a, s) => a + s.n, 0), m = sets[k] = many(scene, FISH[k](), moving('fish', WIGGLE, { flatShading: false, emissive }), n); m.setColorAt(0, tone.set(0xffffff)); m.all = all.flatMap(s => Array.from({ length: s.n }, (_, i) => ({ s, tone: new THREE.Color(s.tones[i % s.tones.length]), k: s.size * (0.75 + R() * 0.5), lag: R() * (s.tight ?? 1.3), x: (R() - 0.5) * s.spread, y: (R() - 0.5) * (s.tall ?? s.spread * 0.6), z: (R() - 0.5) * s.spread, bob: R() * 6.28, near: 0, a: R() * 6.28 }))); }
  return { update(t, eye, dt, lure = null) {
    for (const k of kinds) {
      const m = sets[k]; let n = 0;
      for (const f of m.all) {
        const s = f.s, dx = s.at[0] - eye.x, dz = s.at[2] - eye.z; if (Math.hypot(dx, dz) > sight + Math.max(s.across, s.along)) continue;
        const a = t * s.speed / Math.max(s.across, s.along) + (s.start || 0) - f.lag, c = Math.cos(a), q = Math.sin(a), sn = Math.sin(s.turn || 0), cs = Math.cos(s.turn || 0), u = c * s.across + f.x, v = q * s.along + f.z, du = -q * s.across * Math.sign(s.speed), dv = c * s.along * Math.sign(s.speed);
        let x = s.at[0] + u * cs + v * sn, y = s.at[1] + f.y + Math.sin(t * 0.7 + f.bob) * 0.35, z = s.at[2] - u * sn + v * cs, yaw = Math.atan2(-(du * cs + dv * sn), -(-du * sn + dv * cs));
        const want = lure && Math.hypot(x - lure.x, z - lure.z) < 45 ? 1 : 0; f.near += (want - f.near) * Math.min(1, dt * (want ? 0.8 : 0.4)); const g = f.near;
        if (g > 0.01 && lure) f.l = lure; if (g > 0.01 && f.l) { const e = f.a + t * (0.5 + (f.bob % 1) * 0.5), r = 2.2 + (f.lag + 1) * 1.6, lx = f.l.x + Math.cos(e) * r, lz = f.l.z + Math.sin(e) * r, ly = f.l.y + Math.sin(e * 1.7 + f.bob) * 1.4, w = g * g * (3 - 2 * g); x += (lx - x) * w; y += (ly - y) * w; z += (lz - z) * w; if (g > 0.5) yaw = -e + Math.PI; }
        m.put(n, x, y, z, yaw, f.k, Math.sin(t * 0.7 + f.bob) * 0.12); m.setColorAt(n++, f.tone);
      }
      m.count = n; m.visible = n > 0; m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = true;
    }
  } };
}

// ---- turtles ----
export function turtleShape() {
  const G = 0x7d9a5c, l = [paint(new THREE.SphereGeometry(0.6, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2).scale(0.92, 0.52, 1.2), 0x6b5a2e), paint(new THREE.SphereGeometry(0.58, 12, 4, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2).scale(0.92, 0.25, 1.2), 0xe6d59a), ball(0.17, 0, 0.04, -0.92, G, 10, 8), tube([0, 0, -0.6], [0, 0.03, -0.85], 0.1, G, 8), ...both(s => ball(0.035, s * 0.13, 0.09, -1.02, 0xffffff, 6, 4)), ...both(s => ball(0.022, s * 0.15, 0.09, -1.045, DARK, 5, 4))];
  for (const [x, z, k] of [[0, 0, 1], [0, -0.42, 0.8], [0, 0.42, 0.8], [0.3, -0.2, 0.75], [-0.3, -0.2, 0.75], [0.3, 0.22, 0.75], [-0.3, 0.22, 0.75]]) l.push(at(drum(0.17 * k, 0.03, 0, 0, 0, 0x8f7a3c, 6), x, 0.31 - (x * x + z * z * 0.65) * 0.55, z, z * 0.75, 0, -x * 1.1));
  l.push(...both(s => fin([s * 0.42, 0, -0.62, -0.22, 0.05], [s * 1.35, -0.02, -0.12, 0.1, 0.015], G)), ...both(s => fin([s * 0.35, 0, 0.45, 0.68, 0.04], [s * 0.72, -0.02, 0.8, 0.98, 0.012], G))); return merge(l);
}
export const flapping = (extra = {}) => moving('turtle', 'float out1=max(0.,abs(position.x)-.45);transformed.y+=sin(t*2.1+beat-out1*1.4)*out1*.75*(position.z<.35?1.:.4);transformed.z+=cos(t*2.1+beat)*out1*.25;', { flatShading: false, ...extra });

// ---- a ray, like a flying carpet ----
export function rayShape() {
  const pos = [], idx = [], n = 14, row = 9; for (let i = 0; i <= n; i++) for (let j = 0; j < row; j++) { const u = i / n * 2 - 1, w = 1 - Math.abs(u) ** 1.4, z0 = -0.85 * w + 0.25 * Math.abs(u), z1 = 0.75 * w + 0.42 * Math.abs(u), v = j / (row - 1); pos.push(u * 1.7, Math.sin(v * Math.PI) * 0.2 * w ** 2, z0 + (z1 - z0) * v); }
  for (let i = 0; i < n; i++) for (let j = 0; j < row - 1; j++) { const a = i * row + j; idx.push(a, a + 1, a + row, a + 1, a + row + 1, a + row); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  const low = g.clone(), p = low.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, -p.getY(i) * 0.6 - 0.01); low.setIndex([...idx].reverse()); low.computeVertexNormals();
  return merge([paint(g, 0x44607a), paint(low, 0xf0ede2), tube([0, 0, 0.6], [0, 0.02, 2.3], 0.02, 0x44607a, 5), ...both(s => ball(0.05, s * 0.26, 0.1, -0.68, DARK, 6, 4)), at(tube([-0.13, 0, 0], [0.13, 0, 0], 0.015, 0x6a7f8c, 5), 0, -0.1, -0.5)]);
}
export const gliding = (extra = {}) => moving('ray', 'float o1=abs(position.x)/1.7;transformed.y+=sin(t*1.7+beat-o1*1.5)*o1*o1*.75;', { flatShading: false, ...extra });

// ---- eels ----
export function eelShape() { // comes out of a hole at the origin
  const l = [twoTone(loft([[-2.9, 0.02, 0.1, 0.1], [-2.7, 0.02, 0.24, 0.24], [-2.3, 0, 0.28, 0.3], [-1.6, 0, 0.25, 0.29], [-0.6, 0, 0.27, 0.31], [1, 0, 0.28, 0.3]], 10, 0x6f9a3c, { power: 2 }), 0x6f9a3c, 0xe2d67a, () => -0.1), fin([0, 0.24, -2, 1, 0.03], [0, 0.48, -1.5, 1, 0.01], 0x9cc25a, true), ...eyes(0.17, 0.17, -2.62, 0.08), tube([-0.13, -0.09, -2.84], [0.13, -0.09, -2.84], 0.022, 0x4c2a2a, 5)];
  for (const s of [-1, 1]) l.push(tube([s * 0.13, -0.09, -2.84], [s * 0.2, -0.02, -2.72], 0.022, 0x4c2a2a, 5)); return merge(l);
}
export const eeling = (extra = {}) => moving('eel', 'float far=max(0.,-position.z);transformed.x+=sin(t*1.6+beat+position.z*1.3)*.13*far;transformed.y+=sin(t*1.1+beat*2.+position.z)*.07*far;', { flatShading: false, ...extra });

// ---- the shark: 7 m of good manners ----
export function sharkShape(grin = false) {
  const D = 0x6d8597, body = twoTone(loft([[-3.4, 0.12, 0.12, 0.1], [-3.1, 0.08, 0.42, 0.3], [-2.4, 0, 0.72, 0.62], [-1.2, 0, 0.88, 0.9], [0.4, 0, 0.72, 0.78], [1.8, 0.05, 0.36, 0.42], [2.9, 0.1, 0.12, 0.17]], 14, D, { power: 2.2 }), D, 0xf2efe6, () => -0.15);
  const l = [body, fin([0, 0.7, -0.7, 0.55, 0.09], [0, 1.75, 0.35, 0.7, 0.02], D, true), fin([0, 0.1, 2.6, 3.1, 0.07], [0, 1.35, 3.5, 3.8, 0.015], D, true), fin([0, 0.1, 2.6, 3.0, 0.06], [0, -0.75, 3.2, 3.4, 0.015], D, true), ...both(s => fin([s * 0.72, -0.3, -1.2, -0.3, 0.08], [s * 2, -0.75, 0.05, 0.35, 0.02], D)), ...both(s => [ball(0.13, s * 0.62, 0.2, -2.55, 0xffffff, 10, 7), ball(0.085, s * 0.7, 0.2, -2.62, DARK, 8, 6), at(box(0.04, 0.04, 0.34, 0, 0, 0, 0x4a5f70), s * 0.66, 0.37, -2.6, 0.12)]).flat()];
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) l.push(at(box(0.03, 0.5, 0.05, 0, 0, 0, 0x4a5f70), s * 0.84, -0.02, -1.75 + i * 0.17, 0.12));
  if (grin) { // a wide mouth, a lot of teeth and a sandwich wrapper
    const arc = (y, r, tall) => Array.from({ length: 13 }, (_, i) => { const a = (i / 12 - 0.5) * 2.1; return [Math.sin(a) * r, y + (1 - Math.cos(a)) * tall, -2.42 - Math.cos(a) * 0.66]; }), up = arc(-0.3, 0.72, 0.5), dn = arc(-0.62, 0.62, 0.66);
    const pos = []; for (let i = 0; i < 12; i++) pos.push(...up[i], ...dn[i], ...up[i + 1], ...up[i + 1], ...dn[i], ...dn[i + 1]); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); l.push(paint(g, 0x7c2f36));
    up.forEach((p, i) => { if (i % 12) l.push(at(paint(new THREE.ConeGeometry(0.06, 0.17, 4), 0xffffff), p[0] * 1.02, p[1] - 0.07, p[2] - 0.03, Math.PI)); }); dn.forEach((p, i) => { if (i > 1 && i < 11) l.push(at(paint(new THREE.ConeGeometry(0.05, 0.13, 4), 0xffffff), p[0] * 1.02, p[1] + 0.05, p[2] - 0.03)); });
    l.push(at(box(0.3, 0.2, 0.015, 0, 0, 0, 0xe8402c), 0.3, -0.48, -3.1, 0.2, -0.5, 0.4), at(box(0.3, 0.05, 0.02, 0, 0, 0, 0xfff6df), 0.3, -0.48, -3.105, 0.2, -0.5, 0.4));
  }
  return merge(l);
}
export const cruising = (extra = {}) => moving('shark', 'float tail=smoothstep(-1.5,3.8,position.z);transformed.x+=sin(t*2.6+beat-position.z*.7)*.75*tail*tail;', { flatShading: false, side: THREE.DoubleSide, ...extra });

// ---- arms that curl, for the squid and the octopus ----
// Each is one unit long, up +y, and bends towards +x. curl: how far it bends, how much it waves.
export function armShape(col, pale, thick = 0.06, club = false) {
  const rows = 18, l = [], r = v => thick * (1 - v * 0.85) + (club ? thick * 1.1 * Math.max(0, 1 - Math.abs(v - 0.9) / 0.1) : 0), pos = [], idx = [];
  for (let i = 0; i <= rows; i++) for (let k = 0; k < 7; k++) { const a = k / 7 * 6.283; pos.push(Math.cos(a) * r(i / rows), i / rows, Math.sin(a) * r(i / rows)); }
  for (let i = 0; i < rows; i++) for (let k = 0; k < 7; k++) { const a = i * 7 + k, b = i * 7 + (k + 1) % 7; idx.push(a, a + 7, b, b, a + 7, b + 7); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); l.push(paint(g, col));
  for (let i = 1; i < 15; i++) { const v = i / 15.5, q = r(v); for (const s of [-1, 1]) l.push(at(drum(q * 0.36, q * 0.24, 0, 0, 0, pale, 6), q * 0.9, v, s * q * 0.42, 0, 0, Math.PI / 2)); }
  return merge(l);
}
export const curling = (extra = {}) => moving('arm', `float c=curl.x+sin(t*1.7+beat-position.y*2.5)*curl.y;c=abs(c)<.01?.01:c;float a=c*position.y;vec3 n=vec3(cos(a),-sin(a),0.);transformed=vec3((1.-cos(a))/c,sin(a)/c,position.z)+n*position.x;transformed.z+=sin(t*1.3+beat*2.+position.y*3.)*position.y*curl.y*.35;`, { attrs: 'attribute vec2 curl;', flatShading: false, ...extra });
export function setCurl(m, i, bend, wave) { m.geometry.attributes.curl.array[i * 2] = bend; m.geometry.attributes.curl.array[i * 2 + 1] = wave; m.geometry.attributes.curl.needsUpdate = true; }

export function octopus(scene, extra) {
  const g = new THREE.Group(), O = 0xe0704a, head = new THREE.Mesh(merge([paint(new THREE.SphereGeometry(0.75, 16, 12).scale(1, 1.25, 1).translate(0, 1.5, 0.15), O), ball(0.55, 0, 0.8, 0, O, 12, 8), ...both(s => [ball(0.2, s * 0.34, 1.12, -0.48, 0xfff6df, 10, 7), box(0.2, 0.06, 0.05, s * 0.36, 1.12, -0.67, DARK)]).flat(), ...[[0.3, 2.1, -0.2], [-0.4, 1.8, -0.25], [0.55, 1.6, 0.1], [-0.2, 2.35, 0.1]].map(p => ball(0.1, ...p, 0xf0a07a, 7, 5)), drum(0.5, 0.06, 0, 2.38, 0.12, 0x35383a, 14), drum(0.34, 0.5, 0, 2.62, 0.12, 0x35383a, 14)]), solid({ flatShading: false, ...extra })), arms = many(g, armShape(O, 0xffd9c0, 0.075), curling(extra), 8, { curl: 2 });
  for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283 + 0.4; arms.put(i, Math.cos(a) * 0.35, 0.75, Math.sin(a) * 0.35, -a, 2.2 + (i % 3) * 0.3, 0, -1.15); setCurl(arms, i, i % 3 ? -2.4 : 2.2, 0.45); }
  g.add(head); g.head = head; scene.add(g); return g;
}

export const SQUID = { body: 0xc4456a, pale: 0xffc9d2 };
export function squidShape() { // the body: 9 m, eyes towards -z, pointed end up and behind
  const B = SQUID.body, l = [loft([[-1.6, 0, 1.2, 1.2], [-1.1, 0, 1.75, 1.7], [0, 0.1, 1.9, 1.8], [0.9, 0.2, 1.5, 1.45], [1.3, 0.2, 1.75, 1.7], [3.4, 0.4, 1.95, 1.9], [6, 0.7, 1.35, 1.3], [8.4, 1, 0.2, 0.2]], 16, B, { power: 2 }), ...both(s => fin([s * 0.8, 0.8, 5, 8.2, 0.12], [s * 3.6, 1.1, 6.6, 7.4, 0.03], 0xe0708c)), ...[[0.9, 1.7, 2.5], [-0.6, 2.1, 3.4], [1.3, 1.6, 4.4], [-1.2, 1.7, 1.9], [0.2, 2.2, 4.9], [-1.5, 1.2, 4.1]].map(([x, y, z], i) => ball(0.16 + (i % 3) * 0.08, x, y, z, 0xf2a0b4, 7, 5))];
  for (const s of [-1, 1]) l.push(ball(0.85, s * 1.25, 0.45, -1.05, 0xfff1c0, 18, 12)); return merge(l);
}
export function pupils() { return merge(both(s => [at(paint(new THREE.SphereGeometry(0.46, 14, 10).scale(1, 1, 0.4), DARK), s * 1.42, 0.42, -1.78, 0, -s * 0.22), ball(0.12, s * 1.3, 0.62, -1.98, 0xffffff, 7, 5)]).flat()); }

export function jellyShape() {
  const bell = paint(new THREE.SphereGeometry(0.6, 14, 7, 0, Math.PI * 2, 0, Math.PI * 0.55), 0xffffff), l = [bell]; for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; l.push(tube([Math.cos(a) * 0.42, -0.02, Math.sin(a) * 0.42], [Math.cos(a) * 0.3, -1.7 - (i % 3) * 0.4, Math.sin(a) * 0.3], 0.02, 0xffffff, 4)); } l.push(tube([0, 0.2, 0], [0, -0.9, 0], 0.12, 0xffffff, 6)); return merge(l);
}
export const pulsing = () => { const m = moving('jelly', 'float q=sin(t*1.8+beat),low=smoothstep(.6,-.1,position.y);transformed.xz*=1.+q*.2*low;transformed.x+=sin(t*1.2+beat+position.y*2.)*.16*max(0.,-position.y);transformed.y+=q*.1;', { flatShading: false, transparent: true, opacity: 0.72, side: THREE.DoubleSide, depthWrite: false, emissive: 0x9a9a9a }); return m; };

// ---- plants and stones ----
export function kelpShape(col = 0x6f8f3a) { // 1 m tall, made longer by its scale
  const l = []; for (let k = 0; k < 7; k++) { const y = 0.08 + k * 0.13, a = k * 2.4, x = Math.cos(a), z = Math.sin(a); l.push(fin([x * 0.005, y, -0.015, 0.03, 0.002], [x * 0.09, y + 0.09, z * 0.05 - 0.004, z * 0.05 + 0.012, 0.001], k % 2 ? col : 0x8aa544)); } l.push(tube([0, 0, 0], [0, 1, 0], 0.006, 0x55702c, 4)); return merge(l);
}
export const swaying = (extra = {}) => moving('sway', 'float h=position.y;transformed.x+=sin(t*.9+beat+h*3.)*h*h*.16;transformed.z+=cos(t*.7+beat*2.+h*2.)*h*h*.11;', { side: THREE.DoubleSide, ...extra });
export const tuftShape = () => merge(Array.from({ length: 7 }, (_, i) => at(paint(new THREE.ConeGeometry(0.05, 0.6 + (i % 3) * 0.22, 3).translate(0, 0.3, 0), 0xffffff), Math.cos(i * 2.4) * 0.12, 0, Math.sin(i * 2.4) * 0.12, Math.sin(i * 2.4) * 0.35, 0, -Math.cos(i * 2.4) * 0.35)));
export const coralShape = () => { const l = [], grow = (p, d, n, r) => { const q = p.clone().addScaledVector(d, 0.34 * (0.6 + n * 0.22)); l.push(tube(p.toArray(), q.toArray(), r, 0xffffff, 5)); if (n < 1) { l.push(ball(r * 1.5, ...q.toArray(), 0xffffff, 5, 4)); return; } for (const s of [-1, 1]) grow(q, d.clone().applyEuler(new THREE.Euler(n % 2 ? 0.55 * s : 0.2, 0.8, n % 2 ? 0.2 : 0.55 * s)).normalize(), n - 1, r * 0.75); }; grow(new THREE.Vector3(0, -0.1, 0), new THREE.Vector3(0, 1, 0), 3, 0.075); return merge(l); };
export const fanShape = () => merge([paint(new THREE.CylinderGeometry(0.34, 0.12, 0.55, 9, 1).translate(0, 0.27, 0), 0xffffff), paint(new THREE.CylinderGeometry(0.2, 0.08, 0.4, 8, 1).translate(0.36, 0.2, 0.1), 0xffffff), drum(0.27, 0.02, 0, 0.56, 0, 0x5a3a44, 9)]);
export const stoneShape = () => paint(new THREE.IcosahedronGeometry(0.6, 1).scale(1, 0.7, 0.85), 0xffffff);
// Spread things over a floor. spots: [x, y, z]; each gets its own size, turn and one of the colours.
const sharing = g => { const c = new THREE.BufferGeometry(); c.index = g.index; for (const k in g.attributes) c.setAttribute(k, g.attributes[k]); return c; };
export function strew(scene, shape, material, spots, tones, small, big, seed = 5, cell = 0) {
  if (cell) { // in patches, so that far-off ones need not be drawn
    const patches = new Map(); for (const p of spots) { const k = Math.floor(p[0] / cell) + ',' + Math.floor(p[2] / cell); if (!patches.has(k)) patches.set(k, []); patches.get(k).push(p); }
    return [...patches.values()].map((l, i) => { const m = strew(scene, sharing(shape), material, l, tones, small, big, seed + i); m.computeBoundingSphere(); m.boundingSphere.radius += 2; m.frustumCulled = true; return m; });
  }
  const R = rng(seed), m = many(scene, shape, material, Math.max(1, spots.length)), c = new THREE.Color(); spots.forEach(([x, y, z, k = 1], i) => { m.put(i, x, y, z, R() * 6.28, (small + R() * (big - small)) * k); m.setColorAt(i, c.set(tones[Math.floor(R() * tones.length)])); }); m.instanceMatrix.setUsage(THREE.StaticDrawUsage); m.count = spots.length; return m;
}

// Dancing nets of light on whatever lies below: added to a material that is already moving or solid.
export function sunlit(m, { strength = 0.35, low = -40, tag = '' } = {}) {
  const old = m.onBeforeCompile, key = m.customProgramCacheKey(), k = m.userData.sun = { value: strength };
  m.onBeforeCompile = s => { old(s); s.uniforms.sunT = clock; s.uniforms.sunK = k; s.vertexShader = 'varying vec3 vSun;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n{vec4 q=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nq=instanceMatrix*q;\n#endif\nvSun=(modelMatrix*q).xyz;}');
    s.fragmentShader = 'varying vec3 vSun;uniform float sunT,sunK;\nfloat net(vec2 p){float a=0.;for(int i=0;i<3;i++){p=mat2(.8,.6,-.6,.8)*p*1.25+vec2(sunT*.13,-sunT*.09);a+=abs(sin(p.x+sin(p.y+sunT*.5))*sin(p.y+cos(p.x-sunT*.4)));}return pow(1.-min(1.,a*.62),3.);}\n' + s.fragmentShader.replace('#include <lights_lambert_fragment>', `#include <lights_lambert_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*vec3(.8,1.,.9)*net(vSun.xz*.55+vSun.y*.2)*sunK*smoothstep(${low.toFixed(1)},-2.,vSun.y)*step(vSun.y,0.);`); };
  m.customProgramCacheKey = () => key + 'sun' + low + tag; return m;
}
