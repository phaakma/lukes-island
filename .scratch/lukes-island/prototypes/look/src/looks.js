// PROTOTYPE. The three looks. Same land, trees and Plane positions in each; the shapes, shading, sea and sky differ.
import * as THREE from 'three';
import * as L from '../../../../../src/world/layout.js';
import { X, Z } from '../../../../../src/world/world.js';
import { CELL } from '../../../../../src/world/terrain.js';
import { clamp, pathDist, rng } from '../../../../../src/world/maths.js';
import { blockGeometry } from '../../../../../src/render/geometry.js';
import { makeFalls } from '../../../../../src/render/water.js';
import { box, inked, merge, paint, shade, skin, triangles, tube } from './shapes.js';
import { makePlane } from './plane.js';
import { makeSea, makeSky, NOISE } from './seasky.js';

export const LOOKS = {
  a: { name: 'Crisp', kind: 'crisp', skyTop: 0x3a95dc, horizon: 0xcdeaf5, fog: [500, 3400], sunDir: [0.42, 0.78, 0.5], sun: [0xfff4dc, 2.7], hemi: [0xdcefff, 0xa89a72, 1.45], radius: 1,
    sea: { shallow: 0x5fd6c6, middle: 0x1fa3b8, deep: 0x0f6796 },
    land: { bed: 0xd9c78f, deepbed: 0x6d8f86, wet: 0xcfb27a, sand: 0xf1dca6, grass: 0x8dbb4c, meadow: 0x79a945, high: 0x86a357, rock: 0x9d968a, cliff: 0x857e74, peak: 0xc6c1b6, track: 0xc9a873, tar: 0x7c7c78 },
    tree: [0x24664a, 0x4f9a56], trunk: 0x74553c, rockCol: 0x9f998e },
  b: { name: 'Golden', kind: 'golden', skyTop: 0x5f9cc6, horizon: 0xf5dfc0, fog: [260, 2600], sunDir: [0.62, 0.46, 0.6], sun: [0xffd29a, 3.2], hemi: [0xd6dcf2, 0xb8976f, 1.5], radius: 3.5,
    sea: { shallow: 0x8fcdb4, middle: 0x3f97a0, deep: 0x23607c },
    land: { bed: 0xd8bf8c, deepbed: 0x5f7f7a, wet: 0xb8956a, sand: 0xecd0a0, grass: 0x9fa550, meadow: 0x7f9446, high: 0x8f9358, rock: 0xa08d7b, cliff: 0x84705f, peak: 0xcdbfae, track: 0xc6a071, tar: 0x7d766e },
    tree: [0x2c4f3a, 0x7f9a4d], trunk: 0x6b4a35, rockCol: 0xa3917f },
  c: { name: 'Storybook', kind: 'storybook', skyTop: 0x4db4e8, horizon: 0xeef6ea, fog: [180, 2200], sunDir: [0.55, 0.72, 0.42], sun: [0xfff3d6, 2.1], hemi: [0xf2f4ff, 0xe6d9b8, 1.75], radius: 1.5,
    sea: { shallow: 0x8fe0cf, middle: 0x45bccb, deep: 0x2492b8 },
    land: { bed: 0xe6d398, deepbed: 0x86b3a0, wet: 0xe3c27f, sand: 0xffe6a8, grass: 0xa3cf5b, meadow: 0x86bd52, high: 0x93b867, rock: 0xb5aa9a, cliff: 0x978b7e, peak: 0xe0d8c8, track: 0xe2bd80, tar: 0x9a958c },
    tree: [0x1f7a55, 0x5cb35c], trunk: 0x8a5a3b, rockCol: 0xb3a999 },
};
const bands = (() => { const t = new THREE.DataTexture(new Uint8Array([90, 175, 255, 255]), 4, 1, THREE.RedFormat); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; })();
const inkOf = kind => kind === 'storybook';

function material(kind, extra = {}) {
  if (kind === 'crisp') return new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, ...extra });
  if (kind === 'golden') return new THREE.MeshLambertMaterial({ vertexColors: true, ...extra });
  return new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: bands, ...extra });
}
function sway(mat, clock, power) { // the tops of trees and grass move a little in the wind
  mat.onBeforeCompile = s => { s.uniforms.wind = clock; s.vertexShader = 'uniform float wind;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
    #ifdef USE_INSTANCING
    {float q=max(position.y,0.);transformed.x+=sin(wind*1.3+instanceMatrix[3].x*.15+instanceMatrix[3].z*.1)*q*q*${power};}
    #endif`); };
  mat.customProgramCacheKey = () => 'sway' + power; return mat;
}

// ---- land ----
const TRACKS = Object.values(L.PATHS);
function land(root, w, g, home, look, shadeOf) {
  const { kind, land: pal } = look, C = Object.fromEntries(Object.entries(pal).map(([k, v]) => [k, new THREE.Color(v)])), n = g.nx + 1, CH = 28;
  const H = (i, j) => g.h[clamp(j, 0, g.ny) * n + clamp(i, 0, g.nx)], P = (i, j) => [X(g.x0 + i * CELL), H(i, j), Z(g.y0 + j * CELL)];
  const kinds = new Float32Array(n * (g.ny + 1) * 3);
  for (let j = 0; j <= g.ny; j++) for (let i = 0; i <= g.nx; i++) {
    const x = g.x0 + i * CELL, y = g.y0 + j * CELL, k = (j * n + i) * 3;
    kinds[k] = home ? 9 : Math.min(9, ...TRACKS.map(p => pathDist(x, y, p)));
    kinds[k + 1] = home ? 9 : Math.min(pathDist(x, y, L.RUNWAY) - 11, Math.max(640 - x, x - 740, 715 - y, y - 790), 9);
    kinds[k + 2] = (w.waters.some(p => H(i, j) < p.level + 0.1 && Math.hypot(X(x) - p.x, Z(y) - p.z) < p.r) ? 10 : 0) + shadeOf(X(x), Z(y));
  }
  const mat = material(kind, kind === 'crisp' ? {} : { vertexColors: false });
  if (kind !== 'crisp') {
    const soft = kind === 'golden' ? 1 : 0;
    mat.onBeforeCompile = s => {
      for (const k in C) s.uniforms['c_' + k] = { value: C[k] };
      s.vertexShader = 'attribute vec3 kind;varying vec3 vK,vP,vN;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvK=kind;vP=position;vN=normal;');
      s.fragmentShader = `uniform vec3 ${Object.keys(C).map(k => 'c_' + k).join(',')};varying vec3 vK,vP,vN;${NOISE}
        float cut(float a,float b,float x){${soft ? 'return smoothstep(a,b,x);' : 'float m=(a+b)*.5,f=max(fwidth(x),.001);return smoothstep(m-f,m+f,x);'}}\n` + s.fragmentShader.replace('#include <color_fragment>', `
        {float h=vP.y,b=vn(vP.xz*.055)*.65+vn(vP.xz*.21)*.35,f=vn(vP.xz*.9)*.6+vn(vP.xz*2.7)*.4,st=length(vN.xz)/max(vN.y,.05)+(f-.5)*.25;
        vec3 c=mix(c_grass,c_meadow,cut(.42,.62,b));c=mix(c,c_high,cut(14.,24.,h+b*6.));
        ${soft ? 'c*=.9+.2*f;' : 'c=mix(c,c_meadow*.93,step(.80,f)*step(h,30.)*.6);'}
        c=mix(c_sand,c,cut(1.5,2.6,h+(f-.5)*.7+(b-.5)*1.2));${soft ? 'c*=.97+.06*vn(vP.xz*7.);' : ''}
        c=mix(c_wet,c,cut(.28,.62,h+(f-.5)*.12));c=mix(c_bed,c,cut(-.2,.1,h));c=mix(c_deepbed,c,cut(-5.,-1.,h));
        c=mix(c,c_track,(1.-cut(2.3,3.4,vK.x+(f-.5)*1.2))*step(st,.95));c=mix(c,c_tar,1.-cut(-.5,.5,vK.y));
        c=mix(c,c_peak,cut(72.,88.,h+f*8.));c=mix(c,c_rock,cut(.72,.95,st));c=mix(c,c_cliff,cut(1.4,1.9,st));c=mix(c,c_deepbed,step(5.,vK.z));
        diffuseColor.rgb=c*(1.-min(mod(vK.z,10.),.7)*${soft ? '.62' : '.4'});}`);
    };
    mat.customProgramCacheKey = () => 'land' + kind;
  }
  for (let cj = 0; cj < g.ny; cj += CH) for (let ci = 0; ci < g.nx; ci += CH) {
    const pos = [], nor = [], extra = [], idx = [], ids = new Map();
    const add = (i, j) => { const k = j * n + i; if (!ids.has(k)) { ids.set(k, pos.length / 3); pos.push(...P(i, j)); const a = new THREE.Vector3((H(i - 1, j) - H(i + 1, j)) / (2 * CELL), 1, (H(i, j - 1) - H(i, j + 1)) / (2 * CELL)).normalize(); nor.push(a.x, a.y, a.z); extra.push(kinds[k * 3], kinds[k * 3 + 1], kinds[k * 3 + 2]); } return ids.get(k); };
    const tri = v => {
      const p = v.map(q => P(...q)); if (Math.max(p[0][1], p[1][1], p[2][1]) < -5) return;
      if (kind !== 'crisp') { idx.push(...v.map(q => add(...q))); return; }
      const [a, b, c] = p.map(q => new THREE.Vector3(...q)), N = b.clone().sub(a).cross(c.clone().sub(a)), st = Math.hypot(N.x, N.z) / Math.abs(N.y), h = (a.y + b.y + c.y) / 3, x = (a.x + b.x + c.x) / 3, z = (a.z + b.z + c.z) / 3;
      const K = [0, 1, 2].map(e => v.reduce((s, [i, j]) => s + kinds[(j * n + i) * 3 + e], 0) / 3), rnd = Math.abs(Math.sin(x * 12.9 + z * 78.2) * 43.7) % 1;
      let col = K[2] > 3 || h < -1.6 ? C.deepbed : h < 0 ? C.bed : st > 1.5 ? C.cliff : st > 0.8 ? C.rock : K[1] < 0 ? C.tar : K[0] < 2.8 ? C.track : h < 0.55 ? C.wet : h < 1.9 + rnd * 0.5 ? C.sand : h > 80 ? C.peak : h > 18 ? C.high : Math.sin(x * 0.05) + Math.sin(z * 0.06 + x * 0.02) + rnd > 0.7 ? C.meadow : C.grass;
      col = col.clone().multiplyScalar((0.93 + 0.12 * rnd) * (1 - Math.min(K[2] % 10, 0.7) * 0.45)); for (const q of p) { pos.push(...q); extra.push(col.r, col.g, col.b); }
    };
    for (let j = cj; j < Math.min(cj + CH, g.ny); j++) for (let i = ci; i < Math.min(ci + CH, g.nx); i++) {
      const x = g.x0 + i * CELL, y = g.y0 + j * CELL; if (!home && x < L.ALCOVE.x1 && x + CELL > L.ALCOVE.x0 && y < 244 && y + CELL > 240) continue;
      tri([[i, j], [i, j + 1], [i + 1, j]]); tri([[i + 1, j], [i, j + 1], [i + 1, j + 1]]);
    }
    if (!pos.length) continue;
    const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    if (kind === 'crisp') { q.setAttribute('color', new THREE.Float32BufferAttribute(extra, 3)); q.computeVertexNormals(); }
    else { q.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); q.setAttribute('kind', new THREE.Float32BufferAttribute(extra, 3)); q.setIndex(idx); }
    const m = new THREE.Mesh(q, mat); m.receiveShadow = true; root.add(m);
  }
}

// ---- fir trees: three ways to make the kind Luke drew ----
function skirt(r, y0, y1, sides, { jag = 0, turn = 0, droop = 0 }) { // one tier: a cone with a zigzag hem, closed underneath
  const pos = [], ring = Array.from({ length: sides * 2 }, (_, k) => { const a = k / (sides * 2) * Math.PI * 2 + turn, out = k % 2 ? 1 - jag : 1; return [Math.cos(a) * r * out, y0 + (k % 2 ? droop : 0), Math.sin(a) * r * out]; });
  ring.forEach((p, k) => { const q = ring[(k + 1) % ring.length]; pos.push(0, y1, 0, ...q, ...p, 0, y0 + (y1 - y0) * 0.28, 0, ...p, ...q); });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); return g;
}
function lathe(profile, sides, wave = 0) {
  const rings = profile.map(([r, y], i) => Array.from({ length: sides }, (_, k) => { const a = -k / sides * Math.PI * 2, q = r * (1 + wave * Math.cos(a * 3 + i)); return [Math.cos(a) * q, y, Math.sin(a) * q]; }));
  return skin(rings, 0xffffff, [false, false]);
}
function firs(look) {
  const { kind, tree: [dark, light], trunk } = look, stem = (r, h, s) => paint(new THREE.CylinderGeometry(r * 0.7, r, h, s, 1, true).translate(0, h / 2 - 0.3, 0).toNonIndexed(), trunk);
  const far = (r, y, h) => merge([shade(new THREE.ConeGeometry(r, h, 6, 1, true).translate(0, y + h / 2, 0).toNonIndexed(), dark, light, y, y + h), stem(0.3, y + 0.8, 3)]);
  if (kind === 'crisp') {
    const tier = (r, y0, y1, t) => shade(skirt(r, y0, y1, 5, { jag: 0.24, turn: t, droop: 0.22 }), dark, light, y0 - 0.4, y1 + 0.6);
    return { near: merge([stem(0.32, 2.4, 5), tier(2.5, 1.5, 4.6, 0), tier(2, 3.2, 6.2, 0.4), tier(1.45, 4.9, 7.6, 0.9), tier(0.85, 6.5, 8.9, 0.2)]), far: far(2.3, 1.6, 7.2) };
  }
  if (kind === 'golden') {
    const g = lathe([[0.3, 2], [2.1, 1.35], [2.25, 1.7], [1.35, 3.3], [1.8, 3.5], [1.0, 5.1], [1.38, 5.3], [0.6, 7], [0.9, 7.15], [0.02, 9.7]], 9, 0.09);
    return { near: merge([stem(0.28, 2.6, 7), shade(g, dark, light, 1, 9.5)]), far: far(2, 1.4, 8.2) };
  }
  const tier = (r, y0, y1, t) => paint(skirt(r, y0, y1, 6, { jag: 0.2, turn: t, droop: 0.42 }), 0xffffff);
  const crown = [[2.9, 1.7, 4.8, 0, 0], [2.25, 3.5, 6.3, 0.5, 0.5], [1.55, 5.1, 8, 1, 1]].map(([r, a, b, t, k]) => paint(tier(r, a, b, t), new THREE.Color(dark).lerp(new THREE.Color(light), 0.25 + k * 0.75)));
  return { near: inked(merge([stem(0.5, 2.7, 6), ...crown]), 0.055), far: far(2.7, 1.8, 6.2) };
}
function stone(look) {
  if (look.kind === 'crisp') return paint(new THREE.IcosahedronGeometry(1, 0), look.rockCol);
  const g = new THREE.IcosahedronGeometry(1, 1), p = g.attributes.position; // rounded pebble: squash, dent, then share normals
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + 0.13 * Math.sin(x * 3.1 + y * 2) + 0.1 * Math.cos(z * 3.7 - x); p.setXYZ(i, x * k * 1.1, Math.min(y * k, 0.78), z * k); }
  g.computeVertexNormals(); const n = g.attributes.normal, s = new Map(), key = i => [p.getX(i), p.getY(i), p.getZ(i)].map(v => v.toFixed(3)).join();
  for (let i = 0; i < p.count; i++) { const v = s.get(key(i)) || new THREE.Vector3(); v.add(new THREE.Vector3().fromBufferAttribute(n, i)); s.set(key(i), v); }
  for (let i = 0; i < p.count; i++) { const v = s.get(key(i)).clone().normalize(); n.setXYZ(i, v.x, v.y, v.z); }
  paint(g, look.rockCol); return inkOf(look.kind) ? inked(g, 0.045) : g;
}
function tuft(look) {
  const R = rng(5), pos = [], crisp = look.kind === 'crisp', ink = inkOf(look.kind), N = crisp ? 5 : ink ? 5 : 9;
  for (let i = 0; i < N; i++) { const a = i / N * 6.28 + R(), r = 0.08 + R() * 0.16, h = (ink ? 0.42 : 0.4) + R() * 0.35, b = ink ? 0.13 : crisp ? 0.08 : 0.045, lean = 0.12 + R() * 0.2, c = Math.cos(a), s = Math.sin(a);
    const p = [c * r - s * b, 0, s * r + c * b], q = [c * r + s * b, 0, s * r - c * b], tip = [c * (r + lean), h, s * (r + lean)]; pos.push(...p, ...q, ...tip, ...q, ...p, ...tip); } // both sides, both lit from above
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
  return shade(g, look.land.meadow, look.kind === 'golden' ? 0xd8cf7c : new THREE.Color(look.land.grass).lerp(new THREE.Color(0xffffff), 0.18), 0, 0.6);
}

export function plant(w) { // positions shared by every look
  const trees = w.scatter(2300, 7, 10, true), rocks = w.scatter(700, 99, 3, false), R = rng(42), tufts = [], pebbles = [], O = L.HOME_OFFSET;
  for (const [x, y, s] of [[716, 192, 1.25], [721, 199, 0.95], [713, 185, 1], [724, 190, 1.35], [719, 232, 1.2], [725, 226, 1], [727, 236, 1.4], [715, 243, 0.9], [730, 212, 1.1]]) { const a = X(x + O[0]), b = Z(y + O[1]); trees.push([a, w.ground(a, b), b, s, x]); }
  for (const [x, y, s] of [[695, 236, 1.5], [692, 239, 0.9], [697, 240, 0.7], [690, 196, 1.2], [687, 193, 0.7], [709, 203, 0.45], [702, 229, 0.4]]) { const a = X(x + O[0]), b = Z(y + O[1]); rocks.push([a, w.ground(a, b), b, s, x]); }
  for (let i = 0; i < 9000; i++) { const a = X(650 + R() * 210 + O[0]), b = Z(85 + R() * 200 + O[1]), h = w.ground(a, b), s = 0.7 + R() * 0.8, t = R() * 6.28; if (h > 2.1 && R() < 0.55) tufts.push([a, h, b, s, t]); }
  for (let i = 0; i < 260; i++) { const a = X(676 + R() * 40 + O[0]), b = Z(170 + R() * 95 + O[1]), h = w.ground(a, b); if (h > -0.4 && h < 1.9) pebbles.push([a, h, b, 0.05 + R() ** 3 * 0.22, R() * 6.28]); }
  return { trees, rocks, tufts, pebbles };
}

export function makeLook(id, w, at, plants, tex) {
  const look = LOOKS[id], { kind } = look, scene = new THREE.Scene(), clock = { value: 0 }, lod = [], ink = inkOf(kind);
  scene.background = new THREE.Color(look.horizon); scene.fog = new THREE.Fog(look.horizon, ...look.fog);
  scene.add(new THREE.HemisphereLight(...look.hemi));
  const sun = new THREE.DirectionalLight(...look.sun); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.radius = look.radius; sun.shadow.normalBias = kind === 'crisp' ? 0.05 : 0.12; sun.shadow.bias = -0.0006;
  Object.assign(sun.shadow.camera, { left: -45, right: 45, top: 45, bottom: -45, near: 1, far: 220 }); scene.add(sun, sun.target);
  const dir = new THREE.Vector3(...look.sunDir).normalize();

  const near = new Map(); for (const [x, , z, s] of plants.trees) for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) { const a = Math.round(x / 4) + i, b = Math.round(z / 4) + j, d = Math.hypot(a * 4 - x, b * 4 - z); if (d < 6) near.set(a + ',' + b, (near.get(a + ',' + b) || 0) + 0.55 * s * (1 - d / 6)); }
  const shadeOf = (x, z) => Math.min(0.7, near.get(Math.round(x / 4) + ',' + Math.round(z / 4)) || 0);
  land(scene, w, w.main, false, look, shadeOf); land(scene, w, w.home, true, look, shadeOf);

  const mat = material(kind), leaf = sway(material(kind), clock, ink ? '.0035' : '.0022'), blade = sway(material(kind, kind === 'crisp' ? { flatShading: false } : {}), clock, '.25');
  const M = new THREE.Matrix4(), E = new THREE.Euler(), Q = new THREE.Quaternion(), tint = new THREE.Color();
  // Instances in square groups. Each group swaps to a simple shape in the distance, or disappears.
  const put = (list, geo, far, m, { size, swap, tall = 1, sink = 0.2, tilt = 0, shadow = true, vary = 0.14 }) => {
    const groups = {}; for (const t of list) (groups[Math.floor(t[0] / size) + ',' + Math.floor(t[2] / size)] ||= []).push(t);
    for (const l of Object.values(groups)) {
      const make = g => { const o = new THREE.InstancedMesh(g, m, l.length);
        l.forEach((t, i) => { const r = Math.abs(Math.sin(t[0] * 3.7 + t[2] * 9.1)); o.setMatrixAt(i, M.compose(new THREE.Vector3(t[0], t[1] - sink * t[3], t[2]), Q.setFromEuler(E.set(Math.sin(t[4] * 5) * tilt, t[4], Math.cos(t[4] * 7) * tilt)), new THREE.Vector3(t[3], t[3] * tall * (0.9 + r * 0.25), t[3]))); o.setColorAt(i, tint.setRGB(1 - vary * r, 1 - vary * 0.4 * r, 1 - vary * (1 - r))); });
        o.castShadow = o.receiveShadow = shadow; o.computeBoundingSphere(); scene.add(o); return o; };
      const a = make(geo), b = far && make(far); if (b) b.castShadow = false; if (swap) lod.push({ a, b, c: a.boundingSphere.center, r: a.boundingSphere.radius, swap });
    }
  };
  const fir = firs(look), rock = stone(look), grass = tuft(look);
  put(plants.trees, fir.near, fir.far, leaf, { size: 85, swap: 45, tilt: ink ? 0.09 : kind === 'golden' ? 0.03 : 0.02, sink: 0.1 });
  put(plants.rocks, rock, kind === 'crisp' ? null : paint(new THREE.IcosahedronGeometry(1.05, 0), look.rockCol), mat, { size: 170, swap: kind === 'crisp' ? 0 : 45, tall: 0.7, vary: 0.08 });
  put(plants.pebbles, stone({ ...look, kind: ink ? 'golden' : kind, rockCol: look.land.peak }), null, mat, { size: 60, swap: 40, tall: 0.6, vary: 0.3, sink: 0, shadow: false });
  put(plants.tufts, grass, null, blade, { size: 30, swap: 30, sink: 0, shadow: false });

  const blocks = new THREE.Mesh(merge(w.boxes.map(blockGeometry)), kind === 'golden' ? material(kind, { flatShading: true }) : mat); blocks.castShadow = blocks.receiveShadow = true; scene.add(blocks);

  // ---- the beach: Plane, Life Raft and driftwood ----
  const plane = makePlane({ sides: { crisp: 8, golden: 20, storybook: 16 }[kind], thick: ink ? 1.5 : 1, ink: ink ? 0.022 : 0, body: material(kind), glass: new THREE.MeshLambertMaterial({ color: ink ? 0xa9e2ee : 0x9fd0dc, transparent: true, opacity: 0.42, side: THREE.DoubleSide, depthWrite: false }) });
  plane.group.position.copy(at.pos); plane.group.quaternion.copy(at.turn); if (ink) plane.group.scale.set(1.1, 1.08, 0.94); scene.add(plane.group);
  const seg = { crisp: [5, 9], golden: [12, 28], storybook: [8, 18] }[kind], ring = g => (g.index ? g.toNonIndexed() : g);
  let raft = merge([paint(ring(new THREE.TorusGeometry(1.05, 0.27, ...seg).rotateX(Math.PI / 2).scale(1, 1, 1.35).translate(0, 0.27, 0)), 0xe8662c), paint(new THREE.CylinderGeometry(1, 1, 0.08, seg[1]).scale(1, 1, 1.35).translate(0, 0.14, 0), 0x4b4f4c), box(1.7, 0.12, 0.3, 0, 0.38, 0.2, 0xf2c14a), tube([-0.6, 0.6, -0.9], [0.8, 0.5, 1.1], 0.03, 0x9c7b52), box(0.2, 0.03, 0.5, 0.86, 0.5, 1.2, 0x9c7b52, 0, 0.6)]);
  let log = merge([tube([-1.9, 0.18, 0], [1.7, 0.26, 0.25], 0.2, 0xb59a78, 7), tube([0.5, 0.25, 0.1], [1.1, 0.75, -0.35], 0.07, 0xb59a78, 5), tube([-0.9, 0.2, 0], [-1.3, 0.3, 0.7], 0.08, 0xb59a78, 5)]);
  if (ink) { raft = inked(raft, 0.025); log = inked(log, 0.025); }
  for (const [g, x, y, turn] of [[raft, 706.5, 220.5, 0.7], [log, 703, 226, 0.5], [log, 699.5, 199, 2.1]]) { const m = new THREE.Mesh(g, material(kind)), a = X(x + L.HOME_OFFSET[0]), b = Z(y + L.HOME_OFFSET[1]), e = 0.6; m.position.set(a, w.ground(a, b) - (g === raft ? 0.1 : 0), b);
    const up = new THREE.Vector3(w.ground(a - e, b) - w.ground(a + e, b), 2 * e, w.ground(a, b - e) - w.ground(a, b + e)).normalize(); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), up).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), turn)); m.castShadow = m.receiveShadow = true; scene.add(m); }

  if (kind !== 'golden') { // clouds as shapes; Golden paints them on the sky
    const R = rng(11), puffs = [];
    for (let i = 0; i < 13; i++) { const a = i / 13 * 6.28 + R() * 0.3, d = 1500 + R() * 900, y = 330 + R() * 330, s = 60 + R() * 60, n = 4 + Math.floor(R() * 3);
      for (let k = 0; k < n; k++) { const f = (k - (n - 1) / 2), q = s * (1.05 - Math.abs(f) * 0.26); puffs.push(paint(ring(new THREE.IcosahedronGeometry(1, kind === 'crisp' ? 0 : 2)).rotateY(R() * 6).scale(q * 1.25, q * 0.72, q), 0xffffff).translate(f * s * 1.05, q * 0.3, R() * 20).rotateY(-a + Math.PI / 2).translate(Math.cos(a) * d, y, Math.sin(a) * d)); } }
    const m = material(kind, { fog: false, emissive: 0xbfd4e2, emissiveIntensity: 0.35 }), c = new THREE.Mesh(merge(puffs), m); c.frustumCulled = false; scene.add(c); scene.userData.clouds = c;
  }
  const sky = makeSky(kind, look), sea = makeSea(kind, look, tex), falls = makeFalls(w); falls.material.uniforms.sky.value.set(look.horizon); scene.add(sky, sea, falls);

  return { scene, look, plane, treeTriangles: [triangles(fir.near), triangles(fir.far)],
    update(camera, player, time) {
      clock.value = sky.material.uniforms.t.value = sea.material.uniforms.t.value = falls.material.uniforms.t.value = time;
      sky.position.copy(camera.position); sea.position.set(player.x, 0, player.z); if (scene.userData.clouds) scene.userData.clouds.position.set(camera.position.x, 0, camera.position.z);
      sun.target.position.set(player.x, player.y, player.z); sun.position.copy(sun.target.position).addScaledVector(dir, 110);
      for (const { a, b, c, r, swap } of lod) { const close = Math.hypot(c.x - camera.position.x, c.y - camera.position.y, c.z - camera.position.z) - r < swap; a.visible = close; if (b) b.visible = !close; }
    } };
}
