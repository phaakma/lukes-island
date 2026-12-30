// The ground: a smooth surface whose colours blend in the shader, in square chunks so off-screen parts are skipped.
import * as THREE from 'three';
import { CELL } from '../world/terrain.js';
import { clamp, pathDist } from '../world/maths.js';
import { ALCOVE, PATHS, RUNWAY, SEA_CAVE } from '../world/layout.js';
import { X, Z } from '../world/world.js';
import { GOLDEN, NOISE } from './golden.js';

const at = ([x, y]) => `vec2(${X(x).toFixed(1)},${Z(y).toFixed(1)})`;
const CHUNK = 42, TRACKS = Object.values(PATHS);

function landMaterial() {
  const mat = new THREE.MeshLambertMaterial(), names = Object.keys(GOLDEN.land).map(k => 'c_' + k);
  mat.onBeforeCompile = s => {
    for (const k in GOLDEN.land) s.uniforms['c_' + k] = { value: new THREE.Color(GOLDEN.land[k]) };
    s.vertexShader = 'attribute vec4 kind;varying vec4 vK;varying vec3 vP,vN;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvK=kind;vP=position;vN=normal;');
    // h height, st steepness, b large patches, f fine grain. kind = distance to a track, distance to tar, tree shade, pool bed.
    s.fragmentShader = `uniform vec3 ${names.join(',')};varying vec4 vK;varying vec3 vP,vN;${NOISE}\n` + s.fragmentShader.replace('#include <color_fragment>', `
      {float h=vP.y,b=vn(vP.xz*.055)*.65+vn(vP.xz*.21)*.35,f=vn(vP.xz*.9)*.6+vn(vP.xz*2.7)*.4,st=length(vN.xz)/max(vN.y,.05)+(f-.5)*.25;
      vec3 c=mix(c_grass,c_meadow,smoothstep(.42,.62,b));c=mix(c,c_high,smoothstep(14.,24.,h+b*6.))*(.9+.2*f);
      c=mix(c_sand,c,smoothstep(1.5,2.6,h+(f-.5)*.7+(b-.5)*1.2))*(.97+.06*vn(vP.xz*7.));
      c=mix(c_wet,c,smoothstep(.28,.62,h+(f-.5)*.12));c=mix(c_bed,c,smoothstep(-.2,.1,h));c=mix(c_deepbed,c,smoothstep(-5.,-1.,h));
      c=mix(c,c_track,(1.-smoothstep(2.3,3.4,vK.x+(f-.5)*1.2))*step(st,.95));c=mix(c,c_tar,1.-smoothstep(-.5,.5,vK.y));
      c=mix(c,c_peak,smoothstep(72.,88.,h+f*8.));c=mix(c,c_rock,smoothstep(.72,.95,st));c=mix(c,c_cliff,smoothstep(1.4,1.9,st));c=mix(c,c_deepbed,step(.5,vK.w));
      {vec2 a=${at(SEA_CAVE.inner)},d=${at(SEA_CAVE.outer)}-a,q=vP.xz-a;float m=length(q-d*clamp(dot(q,d)/dot(d,d),0.,1.));c=mix(c,c_cliff*.62,(1.-smoothstep(9.,12.,m))*smoothstep(-.6,.2,h));} // bare rock at the sea cave
      diffuseColor.rgb=c*(1.-clamp(vK.z,0.,.7)*.62);}`);
  };
  return mat;
}
// `trees` darken the ground under them, which looks like shade even where no shadow is drawn.
function treeShade(trees) {
  const near = new Map(), key = (a, b) => a + ',' + b;
  for (const [x, , z, s] of trees) for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) {
    const a = Math.round(x / 4) + i, b = Math.round(z / 4) + j, d = Math.hypot(a * 4 - x, b * 4 - z);
    if (d < 6) near.set(key(a, b), (near.get(key(a, b)) || 0) + 0.55 * s * (1 - d / 6));
  }
  return (x, z) => Math.min(0.7, near.get(key(Math.round(x / 4), Math.round(z / 4))) || 0);
}
export function addLand(root, w, trees) {
  const mat = landMaterial(), shade = treeShade(trees);
  addIsland(root, w, w.main, false, mat, shade); addIsland(root, w, w.home, true, mat, shade);
}
function addIsland(root, w, g, home, mat, shade) {
  const n = g.nx + 1, H = (i, j) => g.h[clamp(j, 0, g.ny) * n + clamp(i, 0, g.nx)];
  const kindAt = (i, j) => {
    const x = g.x0 + i * CELL, y = g.y0 + j * CELL, h = H(i, j);
    const pool = w.waters.some(p => h < p.level + 0.1 && Math.hypot(X(x) - p.x, Z(y) - p.z) < p.r);
    return [home ? 9 : Math.min(9, ...TRACKS.map(p => pathDist(x, y, p))),
      home ? 9 : Math.min(9, pathDist(x, y, RUNWAY) - 11, Math.max(640 - x, x - 740, 715 - y, y - 790)),
      shade(X(x), Z(y)), pool ? 1 : 0];
  };
  for (let cj = 0; cj < g.ny; cj += CHUNK) for (let ci = 0; ci < g.nx; ci += CHUNK) {
    const pos = [], nor = [], kind = [], idx = [], ids = new Map(), a = new THREE.Vector3();
    const point = (i, j) => {
      const k = j * n + i;
      if (!ids.has(k)) {
        ids.set(k, pos.length / 3); pos.push(X(g.x0 + i * CELL), H(i, j), Z(g.y0 + j * CELL));
        a.set((H(i - 1, j) - H(i + 1, j)) / (2 * CELL), 1, (H(i, j - 1) - H(i, j + 1)) / (2 * CELL)).normalize(); nor.push(a.x, a.y, a.z);
        kind.push(...kindAt(i, j));
      }
      return ids.get(k);
    };
    const tri = (...v) => { if (Math.max(...v.map(q => H(...q))) >= -5) idx.push(...v.map(q => point(...q))); };
    for (let j = cj; j < Math.min(cj + CHUNK, g.ny); j++) for (let i = ci; i < Math.min(ci + CHUNK, g.nx); i++) {
      const x = g.x0 + i * CELL, y = g.y0 + j * CELL;
      // Leave an opening in the rock face where the alcove is.
      if (!home && x < ALCOVE.x1 && x + CELL > ALCOVE.x0 && y < 244 && y + CELL > 240) continue;
      tri([i, j], [i, j + 1], [i + 1, j]); tri([i + 1, j], [i, j + 1], [i + 1, j + 1]);
    }
    if (!idx.length) continue;
    const q = new THREE.BufferGeometry(); q.setIndex(idx);
    for (const [k, v] of [['position', pos], ['normal', nor], ['kind', kind]]) q.setAttribute(k, new THREE.Float32BufferAttribute(v, k === 'kind' ? 4 : 3));
    const m = new THREE.Mesh(q, mat); m.receiveShadow = true; root.add(m);
  }
}
