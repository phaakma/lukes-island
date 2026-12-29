// Trees, stones, grass, buildings, and the things left on the Home Island beach.
import * as THREE from 'three';
import { BEACH_ROCKS, BEACH_TREES, homeAt, PATHS, RUNWAY } from '../world/layout.js';
import { CELL } from '../world/terrain.js';
import { noise, pathDist, rng } from '../world/maths.js';
import { U, V, X, Z } from '../world/world.js';
import { blockGeometry, box, merge, paint, shade, skin, tube } from './geometry.js';
import { GOLDEN } from './golden.js';
import { makePlane } from './plane.js';

// ---- shapes ----
function firs() { // the kind Luke drew: a near version, and a 12-triangle one for the distance
  const { dark, light, trunk } = GOLDEN.tree;
  const stem = (r, h, sides) => paint(new THREE.CylinderGeometry(r * 0.7, r, h, sides, 1, true).translate(0, h / 2 - 0.3, 0).toNonIndexed(), trunk);
  const profile = [[0.3, 2], [2.1, 1.35], [2.25, 1.7], [1.35, 3.3], [1.8, 3.5], [1.0, 5.1], [1.38, 5.3], [0.6, 7], [0.9, 7.15], [0.02, 9.7]];
  const rings = profile.map(([r, y], i) => Array.from({ length: 9 }, (_, k) => { const a = -k / 9 * Math.PI * 2, q = r * (1 + 0.09 * Math.cos(a * 3 + i)); return [Math.cos(a) * q, y, Math.sin(a) * q]; }));
  const cone = new THREE.ConeGeometry(2, 8.2, 6, 1, true).translate(0, 5.5, 0).toNonIndexed();
  return { near: merge([stem(0.28, 2.6, 7), shade(skin(rings, 0xffffff, [false, false]), dark, light, 1, 9.5)]), far: merge([shade(cone, dark, light, 1.4, 9.6), stem(0.3, 2.2, 3)]) };
}
function stone(colour) { // squashed, dented and smoothed. The source shape repeats its corners, so normals are shared by position
  const g = new THREE.IcosahedronGeometry(1, 1), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + 0.13 * Math.sin(x * 3.1 + y * 2) + 0.1 * Math.cos(z * 3.7 - x);
    p.setXYZ(i, x * k * 1.1, Math.min(y * k, 0.78), z * k);
  }
  g.computeVertexNormals();
  const n = g.attributes.normal, sum = new Map(), key = i => [p.getX(i), p.getY(i), p.getZ(i)].map(v => v.toFixed(3)).join();
  for (let i = 0; i < p.count; i++) sum.set(key(i), (sum.get(key(i)) || new THREE.Vector3()).add(new THREE.Vector3().fromBufferAttribute(n, i)));
  for (let i = 0; i < p.count; i++) { const v = sum.get(key(i)).clone().normalize(); n.setXYZ(i, v.x, v.y, v.z); }
  return paint(g, colour);
}
function tuft() { // nine blades of grass, each with two sides, both lit from above
  const R = rng(5), pos = [], nor = [];
  for (let i = 0; i < 9; i++) {
    const a = i / 9 * 6.28 + R(), r = 0.08 + R() * 0.16, h = 0.4 + R() * 0.35, b = 0.045, lean = 0.12 + R() * 0.2, c = Math.cos(a), s = Math.sin(a);
    const p = [c * r - s * b, 0, s * r + c * b], q = [c * r + s * b, 0, s * r - c * b], tip = [c * (r + lean), h, s * (r + lean)];
    pos.push(...p, ...q, ...tip, ...q, ...p, ...tip); for (let k = 0; k < 6; k++) nor.push(0, 1, 0);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  return shade(g, GOLDEN.land.meadow, GOLDEN.straw, 0, 0.6);
}
const plain = extra => new THREE.MeshLambertMaterial({ vertexColors: true, ...extra });
function swaying(clock, power) { // tops move a little in the wind
  const mat = plain();
  mat.onBeforeCompile = s => {
    s.uniforms.wind = clock;
    s.vertexShader = 'uniform float wind;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
    {float q=max(position.y,0.);transformed.x+=sin(wind*1.3+instanceMatrix[3].x*.15+instanceMatrix[3].z*.1)*q*q*${power};}`);
  };
  mat.customProgramCacheKey = () => 'sway' + power;
  return mat;
}

// ---- where things go: lists of [X, height, Z, size, turn], as from w.scatter ----
const beach = (w, list) => list.map(([x, y, s]) => { const [a, b] = homeAt(x, y), wx = X(a), wz = Z(b); return [wx, w.ground(wx, wz), wz, s, x]; });
export const placeTrees = (w, count = 2300) => [...w.scatter(count, 7, 10, true), ...beach(w, BEACH_TREES)];

function groundCover(w) { // grass on soft ground and pebbles on beaches, wherever nothing else is
  const tufts = [], pebbles = [], R = rng(42), slope = [0, 0], tracks = Object.values(PATHS);
  const built = w.boxes.filter(b => !b.rock);
  const covered = (x, z) => built.some(b => {
    const dx = x - b.cx, dz = z - b.cz, r = Math.max(b.w, b.d) / 2 + 0.6; if (Math.abs(dx) > r * 1.5 || Math.abs(dz) > r * 1.5) return false;
    const c = Math.cos(b.rot), n = Math.sin(b.rot); return Math.abs(dx * c - dz * n) < b.w / 2 + 0.4 && Math.abs(dx * n + dz * c) < b.d / 2 + 0.4;
  });
  for (const [g, home] of [[w.main, false], [w.home, true]]) {
    const wide = g.nx * CELL, deep = g.ny * CELL;
    for (let i = Math.round(wide * deep * (home ? 0.14 : 0.1)); i > 0; i--) {
      const x = g.x0 + R() * wide, y = g.y0 + R() * deep, a = R(), size = R(), turn = R() * 6.28, h = g.at(x, y, g.h, slope), wx = X(x), wz = Z(y);
      if (h === null || h < -0.4 || h > 66) continue;
      if (h < 1.9) { if (a < 0.5 && Math.hypot(...slope) < 0.6) pebbles.push([wx, h, wz, 0.05 + size ** 3 * 0.22, turn]); continue; }
      if (h < 2.1 || a > 0.72 || Math.hypot(...slope) > 0.65 || noise(x / 30, y / 30) < -0.35) continue;
      if (!home && (tracks.some(p => pathDist(x, y, p) < 3.4) || pathDist(x, y, RUNWAY) < 12 || (x > 639 && x < 741 && y > 714 && y < 791))) continue;
      if (w.waters.some(p => Math.hypot(wx - p.x, wz - p.z) < p.r + 1) || w.stream.some(s => Math.hypot(wx - s[0], wz - s[2]) < s[3] + 1.5) || covered(wx, wz)) continue;
      tufts.push([wx, h, wz, 0.7 + size * 0.8, turn]);
    }
  }
  return { tufts, pebbles };
}

export function addScenery(root, w, trees, rockCount = 700) {
  const clock = { value: 0 }, swaps = [], solid = plain();
  const M = new THREE.Matrix4(), E = new THREE.Euler(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3(), tint = new THREE.Color();
  // Copies in square groups. Beyond `swap` metres a group changes to the simple `far` shape, or disappears if there is none.
  const put = (list, near, far, mat, { size, swap, tall = 1, sink = 0, tilt = 0, shadow = true, vary = 0.14 }) => {
    const groups = {}; for (const t of list) (groups[Math.floor(t[0] / size) + ',' + Math.floor(t[2] / size)] ||= []).push(t);
    for (const l of Object.values(groups)) {
      const make = (g, casts) => {
        const m = new THREE.InstancedMesh(g, mat, l.length);
        l.forEach(([x, y, z, s, turn], i) => {
          const r = Math.abs(Math.sin(x * 3.7 + z * 9.1)); // the same for both shapes, so nothing changes size at the swap
          m.setMatrixAt(i, M.compose(P.set(x, y - sink * s, z), Q.setFromEuler(E.set(Math.sin(turn * 5) * tilt, turn, Math.cos(turn * 7) * tilt)), S.set(s, s * tall * (0.9 + r * 0.25), s)));
          m.setColorAt(i, tint.setRGB(1 - vary * r, 1 - vary * 0.4 * r, 1 - vary * (1 - r)));
        });
        m.castShadow = casts; m.receiveShadow = shadow; m.matrixAutoUpdate = false; m.computeBoundingSphere(); root.add(m);
        return m;
      };
      const a = make(near, shadow), b = far && make(far, false);
      swaps.push({ a, b, centre: a.boundingSphere.center, reach: a.boundingSphere.radius + swap });
    }
  };
  const fir = firs(), cover = groundCover(w), rocks = [...w.scatter(rockCount, 99, 3, false), ...beach(w, BEACH_ROCKS)];
  put(trees, fir.near, fir.far, swaying(clock, '.0022'), { size: 85, swap: 36, tilt: 0.03, sink: 0.1 });
  put(rocks, stone(GOLDEN.stone), paint(new THREE.IcosahedronGeometry(1.05, 0), GOLDEN.stone), solid, { size: 340, swap: 45, tall: 0.7, vary: 0.08, sink: 0.2 });
  put(cover.pebbles, stone(GOLDEN.land.peak), null, solid, { size: 40, swap: 20, tall: 0.6, vary: 0.3, shadow: false });
  put(cover.tufts, tuft(), null, swaying(clock, '.25'), { size: 30, swap: 30, shadow: false });

  const blocks = new THREE.Mesh(merge(w.boxes.map(blockGeometry)), plain({ flatShading: true }));
  blocks.castShadow = blocks.receiveShadow = true; root.add(blocks);

  // ---- the beach: Plane, Life Raft and driftwood ----
  const lean = (x, z, e = 0.6) => new THREE.Vector3(w.ground(x - e, z) - w.ground(x + e, z), 2 * e, w.ground(x, z - e) - w.ground(x, z + e)).normalize();
  const rest = (m, x, z, turn, sink = 0) => { // lay something on sloping ground
    m.position.set(x, w.ground(x, z) - sink, z);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), lean(x, z)).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), turn));
  };
  const add = g => { const m = new THREE.Mesh(g, solid); m.castShadow = m.receiveShadow = true; root.add(m); return m; };
  const plane = makePlane(solid); root.add(plane.group); restPlane(w, plane.group);
  const WOOD = 0xb59a78, OAR = 0x9c7b52;
  const log = merge([tube([-1.9, 0.18, 0], [1.7, 0.26, 0.25], 0.2, WOOD, 7), tube([0.5, 0.25, 0.1], [1.1, 0.75, -0.35], 0.07, WOOD, 5), tube([-0.9, 0.2, 0], [-1.3, 0.3, 0.7], 0.08, WOOD, 5)]);
  for (const [x, y, turn] of [[703, 226, 0.5], [699.5, 199, 2.1]]) { const [a, b] = homeAt(x, y); rest(add(log), X(a), Z(b), turn); }
  const raft = add(merge([paint(new THREE.TorusGeometry(1.05, 0.27, 12, 28).rotateX(Math.PI / 2).scale(1, 1, 1.35).translate(0, 0.27, 0), 0xe8662c),
    paint(new THREE.CylinderGeometry(1, 1, 0.08, 28).scale(1, 1, 1.35).translate(0, 0.14, 0), 0x4b4f4c), box(1.7, 0.12, 0.3, 0, 0.38, 0.2, 0xf2c14a),
    tube([-0.6, 0.6, -0.9], [0.8, 0.5, 1.1], 0.03, OAR), box(0.2, 0.03, 0.5, 0.86, 0.5, 1.2, OAR, 0, 0.6)]));
  { const [a, b] = homeAt(706.5, 220.5); rest(raft, X(a), Z(b), 0.7, 0.1); }

  let rowing = false;
  return { plane, update(camera, player, time, dt) {
    clock.value = time;
    for (const { a, b, centre, reach } of swaps) { const close = centre.distanceTo(camera.position) < reach; a.visible = close; if (b) b.visible = !close; }
    if (player.mode === 'afloat') { // under the player, turning to follow the way they travel
      const dx = player.x - raft.position.x, dz = player.z - raft.position.z;
      if (!rowing) raft.rotation.set(0, camera.rotation.y, 0);
      else if (Math.hypot(dx, dz) > 0.005) { const turn = Math.atan2(-dx, -dz) - raft.rotation.y; raft.rotation.y += Math.atan2(Math.sin(turn), Math.cos(turn)) * Math.min(1, dt * 2.5); }
      raft.position.set(player.x, Math.sin(time * 1.4) * 0.03 - 0.12, player.z); rowing = true;
    } else if (rowing) { // left where the player stepped off
      rowing = false; if (w.ground(raft.position.x, raft.position.z) > -0.3) rest(raft, raft.position.x, raft.position.z, raft.rotation.y, 0.1);
    }
  } };
}
// The Plane lies along the beach at the water's edge, tilted with the sand under its floats.
function restPlane(w, group) {
  const { x, z, yaw } = w.plane, c = Math.cos(yaw), s = Math.sin(yaw), under = (dx, dz) => w.ground(x + dx * c + dz * s, z - dx * s + dz * c);
  const left = under(-1.35, 0), right = Math.max(under(1.35, 0), -0.45), end = dz => Math.max(-0.4, (under(-1.35, dz) + under(1.35, dz)) / 2);
  group.position.set(x, (left + right) / 2 - 0.1, z);
  group.quaternion.setFromAxisAngle(new THREE.Vector3(0, 1, 0), yaw).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler((end(-2.4) - end(2.4)) / 4.8 - 0.035, 0, (right - left) / 2.7)));
}
