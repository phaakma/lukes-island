// The ground: a smooth surface whose colours blend in the shader, in square chunks so off-screen parts are skipped.
import * as THREE from 'three';
import { CELL } from '../world/terrain.js';
import { clamp, pathDist, signed, smooth } from '../world/maths.js';
import { ALCOVE, PATHS, RUNWAY, SEA_CAVE } from '../world/layout.js';
import { X, Z } from '../world/world.js';
import { GOLDEN, NOISE } from './golden.js';

const at = ([x, y]) => `vec2(${X(x).toFixed(1)},${Z(y).toFixed(1)})`;
export const SEABED = -9; // out from the islands the bottom is flat, and only drawn for a diver: see diver.js
const CHUNK = 42, TRACKS = Object.values(PATHS);

// The far islands have ground of their own kinds in some places, each 0 to 1 at every point: `zones(w)` tells which.
// west: volcano, dragon country, the twin mountain, the no go zone. north: forest floor, bare rock and moss. glass: forest floor, library, glasshouse, junkyard.
export function zones(w) {
  const L = w.isle; if (!L) return null; const away = (x, y, p) => Math.hypot(x - p[0], y - p[1]);
  if (L.id === 'west') { const wild = [...L.fence, [820, 690], [820, 548]]; return (x, y) => [smooth(66, 48, away(x, y, L.volcano)), smooth(-6, 26, signed(L.land[0], x, y)), smooth(0, 0.34, Math.max(...L.mountain.map(q => 1 - away(x, y, q) / q[2]))), smooth(-3, 7, signed(wild, x, y))]; }
  if (L.id === 'glass') return (x, y) => [smooth(-6, 10, Math.max(...L.forests.map(p => signed(p, x, y)))), smooth(36, 30, away(x, y, L.library)), smooth(20, 15, away(x, y, L.garden)), smooth(26, 14, away(x, y, L.junk))];
  return (x, y) => [smooth(-5, 7, Math.max(...L.forests.map(p => signed(p, x, y)))), smooth(34, 18, away(x, y, L.rocks)), smooth(75, 30, away(x, y, [640, 150])), 0];
}
const PAINT = {
  west: w => `float edge=(f-.5)*.5+(b-.5)*.5,v=distance(vP.xz,${at(w.isle.volcano)});
      {float k=smoothstep(.3,.6,vG.y+edge)*smoothstep(1.7,3.2,h);c=mix(c,mix(c_scorch,c_burnt,smoothstep(.45,.7,vn(vP.xz*.09+4.)*.6+f*.4)),k*.86);} // scorched by dragons
      {float k=smoothstep(.3,.6,vG.w+edge)*smoothstep(1.7,3.,h);c=mix(c,mix(c_dry,c_dust,smoothstep(.4,.7,b*.5+f*.5)),k*.9);} // nothing grows in the no go zone
      {float k=smoothstep(.25,.6,vG.z+edge)*smoothstep(2.,4.,h);c=mix(c,mix(c_bare,c_cliff,smoothstep(.9,1.5,st))*(.88+.24*f),k);c=mix(c,c_top,k*smoothstep(38.,52.,h+f*7.+b*5.));}
      {float k=smoothstep(.3,.62,vG.x+edge*.8)*smoothstep(1.5,3.,h);c=mix(c,mix(c_ash,c_cinder,smoothstep(.5,.75,vn(vP.xz*vec2(.13,.13)+7.)*.5+f*.5)*.7)*(.8+.4*f),k);
      float crack=1.-abs(vn(vP.xz*.55)*2.-1.),q=1.-smoothstep(9.,15.5,v+(f-.5)*5.);hot=vec3(1.,.2,.03)*(q*(.35+.5*crack*crack)+(1.-smoothstep(15.,30.,v))*pow(crack,14.)*.55);}
`,
  north: () => `float edge=(f-.5)*.6+(b-.5)*.5;
      {float k=smoothstep(.3,.65,vG.x+edge)*smoothstep(1.7,3.,h);c=mix(c,mix(c_floor,c_needle,smoothstep(.45,.65,vn(vP.xz*.3)*.5+f*.5)),k*.92);}
      {float k=max(vG.y,vG.z*.55),m=smoothstep(.5,.72,vn(vP.xz*.17+2.)*.6+f*.4);c=mix(c,mix(c_slab,c_moss,m*(1.-smoothstep(.8,1.5,st)))*(.9+.2*f),smoothstep(.35,.7,k+edge)*smoothstep(4.5,6.,h));}
      c=mix(c,c_moss*.95,(1.-clamp(vK.w,0.,1.))*.45*smoothstep(.55,.75,vn(vP.xz*.07+11.))*smoothstep(2.6,4.,h)*(1.-smoothstep(.6,.9,st))*smoothstep(3.4,5.,vK.x));
`,
  glass: w => `float edge=(f-.5)*.6+(b-.5)*.5;
      {float k=smoothstep(.35,.75,vG.x+edge)*smoothstep(1.7,3.,h);c=mix(c,mix(c_leaves,c_litter,smoothstep(.45,.7,vn(vP.xz*.35)*.5+f*.5)),k*.6);}
      {float k=smoothstep(.3,.6,vG.w+edge);c=mix(c,mix(c_oil,c_rust,smoothstep(.45,.7,vn(vP.xz*.4+3.)*.6+f*.4))*(.85+.3*f),k*.9);} // oil and rust
      {vec2 q=vP.xz-${at(w.isle.library)};float r=length(q),n=floor(r/1.6),a=atan(q.y,q.x)/6.2832*floor(6.2832*(n+.5)),t=min(min(fract(r/1.6),1.-fract(r/1.6))*1.6,min(fract(a),1.-fract(a))*1.6);
      vec3 floor_=mix(c_tiles,c_tiles2,step(.5,hash(vec2(n,mod(floor(a),floor(6.2832*(n+.5)))))*.72))*(.94+.1*f)*(.72+.28*smoothstep(.02,.06,t)); // rings of tiles, and a wild garden in the middle of them
      c=mix(c,floor_,step(r,${w.isle.walls[1].toFixed(1)}));c=mix(c,mix(c_lush,c_leaves,smoothstep(.4,.8,f)),step(r,${w.isle.walls[0].toFixed(1)})*smoothstep(1.8,2.6,r+f));}
      {vec2 q=abs(vP.xz-${at(w.isle.garden)}),s=fract(vP.xz/1.3),e=min(s,1.-s);float in_=step(q.x,${(w.isle.house[0] / 2).toFixed(1)})*step(q.y,${(w.isle.house[1] / 2).toFixed(1)});c=mix(c,mix(c_tiles,c_tiles2,.25*hash(floor(vP.xz/1.3)))*(.75+.25*smoothstep(.015,.05,min(e.x,e.y)))*(.9+.14*f),in_);}
`,
};
function landMaterial(w, look) {
  const mat = new THREE.MeshLambertMaterial(), far = w.isle, colours = { ...look.land, ...(far && look.zones) }, names = Object.keys(colours).map(k => 'c_' + k);
  mat.customProgramCacheKey = () => 'land ' + (far ? far.id : 'main'); // or an island would be given the first island's ground
  mat.onBeforeCompile = s => {
    for (const k in colours) s.uniforms['c_' + k] = { value: new THREE.Color(colours[k]) };
    s.vertexShader = 'attribute vec4 kind;varying vec4 vK;varying vec3 vP,vN;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvK=kind;vP=position;vN=normal;');
    if (far) s.vertexShader = 'attribute vec4 zone;varying vec4 vG;\n' + s.vertexShader.replace('vK=kind;', 'vK=kind;vG=zone;');
    // h height, st steepness, b large patches, f fine grain. kind = distance to a track, distance to tar, tree shade, pool bed.
    s.fragmentShader = `uniform vec3 ${names.join(',')};${far ? 'varying vec4 vG;' : ''}varying vec4 vK;varying vec3 vP,vN;${NOISE}\n` + s.fragmentShader.replace('#include <color_fragment>', `
      ${far ? 'vec3 hot=vec3(0.);' : ''}{float h=vP.y,b=vn(vP.xz*.055)*.65+vn(vP.xz*.21)*.35,f=vn(vP.xz*.9)*.6+vn(vP.xz*2.7)*.4,st=length(vN.xz)/max(vN.y,.05)+(f-.5)*.25;
      vec3 c=mix(c_grass,c_meadow,smoothstep(.42,.62,b));c=mix(c,c_high,smoothstep(14.,24.,h+b*6.))*(.9+.2*f);
      c=mix(c_sand,c,smoothstep(1.5,2.6,h+(f-.5)*.7+(b-.5)*1.2))*(.97+.06*vn(vP.xz*7.));
      c=mix(c_wet,c,smoothstep(.28,.62,h+(f-.5)*.12));c=mix(c_bed,c,smoothstep(-.2,.1,h));c=mix(c_deepbed,c,smoothstep(-5.,-1.,h));
      ${far ? PAINT[far.id](w) : ''}c=mix(c,c_track,(1.-smoothstep(2.3,3.4,vK.x+(f-.5)*1.2))*step(st,.95));c=mix(c,c_tar,1.-smoothstep(-.5,.5,vK.y));
      c=mix(c,c_peak,smoothstep(72.,88.,h+f*8.));${far ? `float raw=${far.id === 'glass' ? '1.' : '1.-max(max(vG.x,vG.z),0.)'};` : ''}c=mix(c,c_rock,smoothstep(.72,.95,st)${far ? '*raw' : ''});c=mix(c,c_cliff,smoothstep(1.4,1.9,st)${far ? '*raw' : ''});c=mix(c,c_deepbed,step(.5,vK.w));
      ${far ? '' : `{vec2 a=${at(SEA_CAVE.inner)},d=${at(SEA_CAVE.outer)}-a,q=vP.xz-a;float m=length(q-d*clamp(dot(q,d)/dot(d,d),0.,1.));c=mix(c,c_cliff*.62,(1.-smoothstep(9.,12.,m))*smoothstep(-.6,.2,h));} // bare rock at the sea cave`}
      diffuseColor.rgb=c*(1.-clamp(vK.z,0.,.7)*${far ? '.44' : '.62'});}`);
    if (far) s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=hot;');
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
export function addLand(root, w, trees, look = GOLDEN) {
  const mat = landMaterial(w, look), shade = treeShade(trees);
  addIsland(root, w, w.main, false, mat, shade); if (w.home) addIsland(root, w, w.home, true, mat, shade);
}
function addIsland(root, w, g, home, mat, shade) {
  const n = g.nx + 1, H = (i, j) => g.h[clamp(j, 0, g.ny) * n + clamp(i, 0, g.nx)];
  const far = w.isle, tracks = far ? w.tracks : TRACKS, runway = far ? w.runway : RUNWAY, zoneAt = zones(w);
  const kindAt = (i, j) => {
    const x = g.x0 + i * CELL, y = g.y0 + j * CELL, h = H(i, j);
    let pool = -99; for (const p of w.waters) { const d = Math.hypot(X(x) - p.x, Z(y) - p.z) - p.r, k = 0.5 + p.level - h; if (d < 6) pool = Math.max(pool, d < 0 ? k : Math.min(0, k)); } // 0.5 just at the water's edge, so that the bed's colour stops there
    return [home ? 9 : Math.min(9, ...tracks.map(p => pathDist(x, y, p))),
      home || !runway ? 9 : Math.min(9, pathDist(x, y, runway) - 11, far ? 9 : Math.max(640 - x, x - 740, 715 - y, y - 790)),
      shade(X(x), Z(y)), pool > -99 ? pool : 0];
  };
  for (let cj = 0; cj < g.ny; cj += CHUNK) for (let ci = 0; ci < g.nx; ci += CHUNK) {
    const pos = [], nor = [], kind = [], zone = [], idx = [], ids = new Map(), a = new THREE.Vector3();
    const point = (i, j) => {
      const k = j * n + i;
      if (!ids.has(k)) {
        ids.set(k, pos.length / 3); pos.push(X(g.x0 + i * CELL), H(i, j), Z(g.y0 + j * CELL));
        a.set((H(i - 1, j) - H(i + 1, j)) / (2 * CELL), 1, (H(i, j - 1) - H(i, j + 1)) / (2 * CELL)).normalize(); nor.push(a.x, a.y, a.z);
        kind.push(...kindAt(i, j)); if (zoneAt) zone.push(...zoneAt(g.x0 + i * CELL, g.y0 + j * CELL));
      }
      return ids.get(k);
    };
    const tri = (...v) => { if (Math.max(...v.map(q => H(...q))) > SEABED) idx.push(...v.map(q => point(...q))); };
    for (let j = cj; j < Math.min(cj + CHUNK, g.ny); j++) for (let i = ci; i < Math.min(ci + CHUNK, g.nx); i++) {
      const x = g.x0 + i * CELL, y = g.y0 + j * CELL;
      // Leave an opening in the rock face where the alcove is.
      if (!home && !far && x < ALCOVE.x1 && x + CELL > ALCOVE.x0 && y < 244 && y + CELL > 240) continue;
      tri([i, j], [i, j + 1], [i + 1, j]); tri([i + 1, j], [i, j + 1], [i + 1, j + 1]);
    }
    if (!idx.length) continue;
    const q = new THREE.BufferGeometry(); q.setIndex(idx);
    for (const [k, v] of [['position', pos], ['normal', nor], ['kind', kind], ...(zoneAt ? [['zone', zone]] : [])]) q.setAttribute(k, new THREE.Float32BufferAttribute(v, k === 'kind' || k === 'zone' ? 4 : 3));
    const m = new THREE.Mesh(q, mat); m.receiveShadow = true; root.add(m);
  }
}
