// The ground, coloured one triangle at a time, in square chunks so off-screen parts are skipped.
import * as THREE from 'three';
import { CELL } from '../world/terrain.js';
import { pathDist } from '../world/maths.js';
import { ALCOVE, PATHS, RUNWAY } from '../world/layout.js';
import { X, Z } from '../world/world.js';

const CHUNK = 28;
const COL = Object.fromEntries(Object.entries({
  bed: 0x7f8a70, sand: 0xe0cd98, grass: 0x8fa860, meadow: 0x7d9a56, high: 0x82906a, rock: 0x918a7e, cliff: 0x7f786d, peak: 0xbab5aa, track: 0xb89d70, tar: 0x77766f,
}).map(([k, v]) => [k, new THREE.Color(v)]));
const TRACKS = Object.values(PATHS);

function colour(x, y, h, steep, home, wet) {
  if (h < 0 || wet) return COL.bed;
  if (!home && steep < 0.9) {
    if (pathDist(x, y, RUNWAY) < 11 || (x > 640 && x < 740 && y > 715 && y < 790)) return COL.tar;
    if (TRACKS.some(p => pathDist(x, y, p) < 3)) return COL.track;
  }
  if (steep > 1.5) return COL.cliff;
  if (steep > 0.8) return COL.rock;
  if (h < 1.6) return COL.sand;
  if (h > 80) return COL.peak;
  return h > 18 ? COL.high : (Math.sin(x * 0.045) + Math.sin(y * 0.06 + x * 0.02) > 0.3 ? COL.meadow : COL.grass);
}
export function addLand(root, g, home, pools = []) {
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
  const at = (i, j) => [g.x0 + i * CELL, g.h[j * (g.nx + 1) + i], g.y0 + j * CELL];
  for (let cj = 0; cj < g.ny; cj += CHUNK) for (let ci = 0; ci < g.nx; ci += CHUNK) {
    const pos = [], col = [];
    const tri = (a, b, c) => {
      const x = (a[0] + b[0] + c[0]) / 3, h = (a[1] + b[1] + c[1]) / 3, y = (a[2] + b[2] + c[2]) / 3;
      if (Math.max(a[1], b[1], c[1]) < -5) return;
      const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
      const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      const wet = pools.some(p => h < p.level + 0.1 && Math.hypot(X(x) - p.x, Z(y) - p.z) < p.r);
      const c0 = colour(x, y, h, Math.hypot(nx, nz) / Math.abs(ny), home, wet), v = 0.94 + 0.1 * Math.abs(Math.sin(x * 12.9 + y * 78.2));
      for (const p of [a, b, c]) { pos.push(X(p[0]), p[1], Z(p[2])); col.push(c0.r * v, c0.g * v, c0.b * v); }
    };
    for (let j = cj; j < Math.min(cj + CHUNK, g.ny); j++) for (let i = ci; i < Math.min(ci + CHUNK, g.nx); i++) {
      const a = at(i, j), b = at(i + 1, j), c = at(i, j + 1), d = at(i + 1, j + 1);
      // Leave an opening in the rock face where the alcove is.
      if (!home && a[0] < ALCOVE.x1 && b[0] > ALCOVE.x0 && a[2] < 244 && c[2] > 240) continue;
      tri(a, c, b); tri(b, c, d);
    }
    if (!pos.length) continue;
    const q = new THREE.BufferGeometry();
    q.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); q.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    q.computeVertexNormals();
    const m = new THREE.Mesh(q, mat); m.receiveShadow = true; root.add(m);
  }
}
