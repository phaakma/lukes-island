// The places inside the rock: walls worked out from the same map the player walks on, with the lamps' light baked in.
import * as THREE from 'three';
import { noise, rng } from '../world/maths.js';
import { at, blockGeometry, box, drum, merge, paint, ball } from './geometry.js';
import { glow, signs, solid } from './materials.js';
import { NOISE } from './golden.js';
import { GLASS, HIDDEN } from '../world/rooms.js';
import { addSeaView } from './seaview.js';
import { clock as swell } from './creatures.js';
import { specksIn } from './underwater.js';

const TONES = { rock: { floor: 0x9a8468, wall: 0x8a7663, ceil: 0x6f6054 }, concrete: { floor: 0x8b8a80, wall: 0xb4b19f, ceil: 0xa3a194, stripe: 0x66735a } };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// Light from the lamps at a point: straight lines that do not pass through walls.
export function lampLight(s) {
  const lamps = s.lamps.map(([x, y, z, c, reach, power]) => ({ x, y, z, reach, power, c: new THREE.Color(c) })), seen = new Map();
  const cell = (x, z) => { let i = Math.floor((x - s.x0) / s.cell), j = Math.floor((z - s.z0) / s.cell); if (!s.is(i, j)) { let best = 9; const [a, b] = [i, j]; for (let di = -2; di <= 2; di++) for (let dj = -2; dj <= 2; dj++) if (s.is(a + di, b + dj)) { const cx = s.x0 + (a + di + 0.5) * s.cell - x, cz = s.z0 + (b + dj + 0.5) * s.cell - z, d = Math.hypot(cx, cz); if (d < best) { best = d; i = a + di; j = b + dj; } } } return [i, j]; };
  const clear = (i, j, k) => { const key = (j * s.nx + i) * 64 + k; let v = seen.get(key); if (v !== undefined) return v; const l = lamps[k], x = s.x0 + (i + 0.5) * s.cell, z = s.z0 + (j + 0.5) * s.cell, d = Math.hypot(l.x - x, l.z - z), n = Math.ceil(d / 0.7); let blocked = 0; for (let q = 1; q < n; q++) if (!s.isOpen(x + (l.x - x) * q / n, z + (l.z - z) * q / n)) blocked++; v = blocked ? Math.max(0, 0.35 - blocked * 0.12) : 1; seen.set(key, v); return v; };
  const out = [0, 0, 0];
  return (x, y, z, n) => {
    out[0] = out[1] = out[2] = 0; const [i, j] = cell(x, z);
    lamps.forEach((l, k) => { const dx = l.x - x, dy = l.y - y, dz = l.z - z, d = Math.hypot(dx, dy, dz) || 0.01; if (d > l.reach) return; const f = 1 - d / l.reach, a = n ? 0.4 + 0.6 * Math.max(0, (dx * n[0] + dy * n[1] + dz * n[2]) / d) : 0.8, v = clear(i, j, k) * f * f * a * l.power; if (v > 0.002) { out[0] += l.c.r * v; out[1] += l.c.g * v; out[2] += l.c.b * v; } });
    for (let q = 0; q < 3; q++) out[q] = 1.15 * (1 - Math.exp(-out[q] * 1.1)); return out;
  };
}
export function bake(g, light) { // one value for each corner
  const p = g.attributes.position, n = g.attributes.normal, a = new Float32Array(p.count * 3), q = [0, 0, 0];
  for (let i = 0; i < p.count; i++) { q[0] = n.getX(i); q[1] = n.getY(i); q[2] = n.getZ(i); a.set(light(p.getX(i) + q[0] * 0.05, p.getY(i), p.getZ(i) + q[2] * 0.05, q), i * 3); }
  g.setAttribute('lit', new THREE.BufferAttribute(a, 3)); return g;
}

function builder(tones, rough) {
  const pos = [], col = [], c = new THREE.Color();
  const tri = (a, b, d, tone) => { pos.push(...a, ...b, ...d); c.set(tone); const v = rough ? 0.86 + 0.28 * Math.abs(Math.sin(a[0] * 3.1 + b[2] * 2.3 + d[1] * 1.7)) : 0.96 + 0.06 * Math.abs(Math.sin(Math.round(a[0]) * 3.1 + Math.round(a[2]) * 2.3)); for (let k = 0; k < 3; k++) col.push(c.r * v, c.g * v, c.b * v); };
  return { quad(a, b, d, e, tone) { tri(a, b, d, tone); tri(a, d, e, tone); }, done() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals(); return g; } };
}
// Rock: the edge of the map is smoothed, and walls bulge and lean.
// `split` makes some walls a mesh of their own; `line` holds corners shared with another shell, so that the two meet.
function rockShell(s, gaps, { split, line } = {}) {
  const W = s.nx + 1, H = s.nz + 1, N = W * H, X = new Float32Array(N), Z = new Float32Array(N), edge = new Uint8Array(N), used = new Uint8Array(N), ox = new Float32Array(N), oz = new Float32Array(N), T = TONES.rock, B = builder(T, true), B2 = split && builder(T, true), pin = new Uint8Array(N), links = Array.from({ length: N }, () => []);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const k = j * W + i; X[k] = s.x0 + i * s.cell; Z[k] = s.z0 + j * s.cell; let n = 0, ax = 0, az = 0;
    for (const [a, b] of [[-1, -1], [0, -1], [-1, 0], [0, 0]]) if (s.is(i + a, j + b)) { n++; ax += a + 0.5; az += b + 0.5; }
    used[k] = n > 0; edge[k] = n > 0 && n < 4; const l = Math.hypot(ax, az) || 1; ox[k] = -ax / l; oz[k] = -az / l;
    if (s.is(i, j) !== s.is(i, j - 1)) { links[k].push(k + 1); if (i + 1 < W) links[k + 1].push(k); } if (s.is(i, j) !== s.is(i - 1, j)) { links[k].push(k + W); if (j + 1 < H) links[k + W].push(k); }
  }
  line?.forEach(([k, q]) => { pin[k] = 1; [X[k], Z[k], ox[k], oz[k]] = q; });
  for (let n = 0; n < 3; n++) { const x = X.slice(), z = Z.slice(); for (let k = 0; k < N; k++) if (edge[k] && !pin[k] && links[k].length === 2) { const [a, b] = links[k]; X[k] = x[k] * 0.5 + (x[a] + x[b]) * 0.25; Z[k] = z[k] * 0.5 + (z[a] + z[b]) * 0.25; } }
  const lo = new Float32Array(N), hi = new Float32Array(N), top = s.over;
  for (let k = 0; k < N; k++) if (used[k]) { if (edge[k] && !pin[k]) { X[k] += ox[k] * 0.3; Z[k] += oz[k] * 0.3; } lo[k] = s.floor(X[k], Z[k]); hi[k] = Math.max(lo[k] + 2.4, top(X[k], Z[k]) + s.lump(X[k], Z[k]) * (edge[k] ? 0.25 : 0.75)); }
  line?.forEach(([k, q]) => { lo[k] = q[4]; hi[k] = q[5]; });
  const P = (k, y) => [X[k], y, Z[k]];
  for (let j = 0; j < s.nz; j++) for (let i = 0; i < s.nx; i++) {
    if (!s.is(i, j)) continue; const a = j * W + i, b = a + 1, c = a + W + 1, d = a + W;
    B.quad(P(a, lo[a]), P(d, lo[d]), P(c, lo[c]), P(b, lo[b]), T.floor); B.quad(P(a, hi[a]), P(b, hi[b]), P(c, hi[c]), P(d, hi[d]), T.ceil);
    const wall = (p, q, di, dj) => { // seen from inside, p is on the left
      const B0 = split?.(i, j, di) ? B2 : B; if (line && s.beside(i + di, j + dj)) return;
      if (gaps.some(g => g(X[p], Z[p]) && g(X[q], Z[q]))) return; const n = 6; // the same everywhere, so neighbouring pieces meet without cracks
      const at = (k, t) => { const y = lo[k] + (hi[k] - lo[k]) * t, bulge = Math.sin(t * Math.PI) * (0.3 + 0.55 * noise(X[k] / 1.9 + y * 0.7, Z[k] / 1.9 - y * 0.6)); return [X[k] + ox[k] * bulge, y, Z[k] + oz[k] * bulge]; };
      for (let r = 0; r < n; r++) B0.quad(at(p, r / n), at(q, r / n), at(q, (r + 1) / n), at(p, (r + 1) / n), T.wall); if (B0 === B2) { const [e, f] = [P(p, hi[p]), P(q, hi[q])]; B2.quad(e, f, [f[0] + 0.9, f[1], f[2]], [e[0] + 0.9, e[1], e[2]], T.wall); } };
    if (!s.is(i, j - 1)) wall(a, b, 0, -1); if (!s.is(i, j + 1)) wall(c, d, 0, 1); if (!s.is(i - 1, j)) wall(d, a, -1, 0); if (!s.is(i + 1, j)) wall(b, c, 1, 0);
  }
  const g = B.done(); if (split) { g.part = B2.done(); g.corner = (i, j) => { const k = j * W + i; return [k, [X[k], Z[k], ox[k], oz[k], lo[k], hi[k]]]; }; } return g;
}
// Concrete: straight walls with a painted band, and a step wherever the ceiling changes height.
function builtShell(s) {
  const T = TONES.concrete, G = s.id === 'bunker' && GLASS, B = builder(T, false), C = s.cell, at = (i, j) => [s.x0 + i * C, s.z0 + j * C], mid = (i, j, f) => f(s.x0 + (i + 0.5) * C, s.z0 + (j + 0.5) * C);
  for (let j = 0; j < s.nz; j++) for (let i = 0; i < s.nx; i++) {
    if (!s.is(i, j)) continue; const clear = s.glass?.(s.x0 + (i + 0.5) * C), lo = mid(i, j, s.floor), hi = mid(i, j, s.ceil), [x0, z0] = at(i, j), x1 = x0 + C, z1 = z0 + C;
    B.quad([x0, lo, z0], [x0, lo, z1], [x1, lo, z1], [x1, lo, z0], clear && Math.abs(z0 + C / 2) > 1 && Math.hypot(x0 + C / 2 - 64, z0 + C / 2) > 4.4 ? 0xd6a02c : T.floor); if (clear) continue; B.quad([x0, hi, z0], [x1, hi, z0], [x1, hi, z1], [x0, hi, z1], T.ceil); // under the sea there is only a path: the rest is glass
    for (const [di, dj, p, q] of [[0, -1, [x0, z0], [x1, z0]], [0, 1, [x1, z1], [x0, z1]], [-1, 0, [x0, z1], [x0, z0]], [1, 0, [x1, z0], [x1, z1]]]) {
      const open = s.is(i + di, j + dj), a = open ? mid(i + di, j + dj, s.ceil) : lo, f = open ? mid(i + di, j + dj, s.floor) : lo, parts = [];
      if (!open) for (const [y0, y1, tone] of [[lo, 1.05, T.stripe], [1.05, 1.13, 0x3f4a3a], [1.13, hi, T.wall]]) { if (y0 >= y1) continue; const n = Math.max(1, Math.round((y1 - y0) / 1.2)); for (let k = 0; k < n; k++) parts.push([y0 + (y1 - y0) * k / n, y0 + (y1 - y0) * (k + 1) / n, tone]); }
      if (G && dj < 0 && z0 === -14 && x0 >= G.x0 && x1 <= G.x1) parts.splice(0, 9, [lo, G.y0, T.stripe], [G.y1, hi, T.wall]); // the window
      else if (open) { if (a < hi) parts.push([a, hi, T.wall]); if (f > lo) parts.push([lo, f, T.floor]); }
      for (const [y0, y1, tone] of parts) B.quad([p[0], y0, p[1]], [q[0], y0, q[1]], [q[0], y1, q[1]], [p[0], y1, p[1]], tone);
    }
  }
  return B.done();
}
// Still water with slow ripples, clear at the edge.
export function calmWater(x0, x1, z0, z1, y, deep, shine, strength = 0.35) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, z1 - z0).rotateX(-Math.PI / 2).translate((x0 + x1) / 2, y, (z0 + z1) / 2), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { t: { value: 0 }, deep: { value: new THREE.Color(deep) }, shine: { value: new THREE.Color(shine) } },
    vertexShader: 'varying vec3 w;void main(){w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}',
    fragmentShader: `precision highp float;uniform float t;uniform vec3 deep,shine;varying vec3 w;${NOISE}
    void main(){vec3 v=normalize(cameraPosition-w);vec2 p=w.xz;float a=vn(p*.7+t*.22)+vn(p*1.7-t*.3)*.5,b=vn(p*.7+vec2(.2,0.)+t*.22)+vn(p*1.7+vec2(.2,0.)-t*.3)*.5;float g=smoothstep(.12,.0,abs(a-.78+(b-a)*.6));
    float f=pow(1.-max(v.y,0.),3.);gl_FragColor=vec4(mix(deep,shine,clamp(f*.45+g*${strength.toFixed(2)},0.,1.)),.55+f*.4+g*.2);
    #include <colorspace_fragment>
    }` })); m.renderOrder = 2; return m;
}
// Points that twinkle as you move: diamonds in the rock, or glow-worms.
export function twinkles(points, colour, size, moving) {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(points.flatMap(p => p.slice(0, 3)), 3)); g.setAttribute('k', new THREE.Float32BufferAttribute(points.map((p, i) => i * 0.618 % 1), 1));
  const m = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { t: { value: 0 }, c: { value: new THREE.Color(colour) }, px: { value: 700 }, on: { value: 1 } },
    vertexShader: `attribute float k;uniform float t,px,on;varying float a;void main(){vec4 v=modelViewMatrix*vec4(position,1.);float s=${moving ? 'pow(abs(sin(k*40.+t*(.4+k)+dot(cameraPosition,vec3(1.3,2.1,1.7))*(.6+k))),9.)' : '.75+.25*sin(t*(.3+k*.5)+k*40.)'};a=s*on;gl_PointSize=clamp(${size.toFixed(2)}*(.5+k)*px/-v.z,1.5,34.);gl_Position=projectionMatrix*v;}`,
    fragmentShader: `uniform vec3 c;varying float a;void main(){vec2 p=gl_PointCoord*2.-1.;float r=length(p);${moving ? 'float f=max(0.,1.-r)*.5+max(0.,1.-abs(p.x*p.y)*26.-r*r);' : 'float f=pow(max(0.,1.-r),2.);'}gl_FragColor=vec4(c*f*a,1.);
    #include <colorspace_fragment>
    }` })); m.frustumCulled = false; m.renderOrder = 3; return m;
}

// The stones that stick out of the mine's walls. The first of them is shaped like a big nose.
function knob(first, n) {
  const g = first ? [at(ball(0.16, 0, 0, 0, 0x8a7663, 9, 7).scale(1, 2.5, 1), 0, 0.16, 0.05, -0.34), ball(0.2, 0, -0.1, 0.2, 0x917c68, 10, 8), ball(0.13, -0.18, -0.13, 0.1, 0x8a7663, 9, 7), ball(0.13, 0.18, -0.13, 0.1, 0x8a7663, 9, 7), ball(0.055, -0.1, -0.245, 0.19, 0x2a221d, 7, 5), ball(0.055, 0.1, -0.245, 0.19, 0x2a221d, 7, 5)]
    : [paint(new THREE.IcosahedronGeometry(0.27 + (n * 7 % 4) * 0.025, 1).scale(1 + (n * 5 % 3) * 0.16, 0.8 + (n * 3 % 4) * 0.14, 0.8).rotateZ(n * 1.3), n % 2 ? 0x8a7663 : 0x837060)];
  return merge(g);
}

export function makeInterior(s, own = {}) { // `own`: a shell and fog made elsewhere, for the star ship and the cave behind the waterfall
  const M1 = s.id === 'mine' && s, shut = M1 ? Object.assign(Object.create(s), { is: s.plain, isOpen: s.plainOpen }) : s, H = HIDDEN; // as it is with the hidden door shut
  const dim = lampLight(shut), wide = M1 && lampLight(Object.assign(Object.create(s), { lamps: [...s.lamps, ...s.hiddenLamps] })), light = M1 ? (x, y, z, n) => (x > H.x + 0.4 ? wide : dim)(x, y, z, n) : dim;
  const scene = new THREE.Scene(), anim = [], R = rng(9), fog = { mine: [0x0d0a08, 8, 75], sea: [0x0a1518, 25, 150], below: [0x1c1d1a, 25, 140], tube: [0x0b4c68, 5, 50], vault: [0x0b0f14, 10, 60], bunker: [0x0f5a78, 15, 62], stream: [0x0c4a55, 2, 34], cosmic: [0x0a0b1c, 9, 60] }[s.id] || [0x0d0a08, 8, 75];
  scene.background = new THREE.Color(fog[0]); scene.fog = new THREE.Fog(...fog);
  const hemi = new THREE.HemisphereLight(s.id === 'sea' ? 0x9fd6dc : 0xfff0dc, 0x6b5d50, s.ambient * 3); scene.add(hemi);
  const shell = own.shell ? own.shell : s.rough ? rockShell(shut, M1 ? [(x, z) => z > 1.5 && Math.abs(x) < 2.5] : s.id === 'vault' ? [(x, z) => z > 11.4 && Math.abs(x) < 2] : s.id === 'stream' ? [(x, z) => z > 101.4 || z < -5.4] : s.id === 'cosmic' ? [(x, z) => z > 13.2 && Math.abs(x) < 2.6] : [(x, z) => z > 42.5], M1 ? { split: (i, j, di) => di === 1 && s.x0 + i + 1 === H.x && s.z0 + j >= H.z0 && s.z0 + j < H.z1 } : {}) : builtShell(s);
  const add = g => { const m = new THREE.Mesh(bake(g, dim), solid({ baked: true })); scene.add(m); return m; }; add(shell); if (s.boxes.length) add(merge(s.boxes.filter(b => b !== s.safeDoor && !(M1 && b.cx > H.x)).map(blockGeometry)));
  const secret = new THREE.Group(); let hidden = null;
  const writing = signs(s.signs, light); if (writing) scene.add(writing);
  const lamps = s.lamps.filter(l => l[4] <= 14 && (l[3] >> 16) > 0xf0 && s.id !== 'stream' || s.id === 'below'); // the lamps themselves
  if (lamps.length && !own.plain) scene.add(new THREE.Mesh(merge(lamps.flatMap(([x, y, z, c]) => (!s.rough ? [box(0.9, 0.06, 0.24, x, y + 0.12, z, 0xfff3d6)] : [ball(0.09, x, y, z, 0xffdf9e, 8, 6), drum(0.12, 0.03, x, y + 0.13, z, 0x2c2f30, 8), drum(0.1, 0.03, x, y - 0.13, z, 0x2c2f30, 8), box(0.02, 0.5, 0.02, x, y + 0.38, z, 0x2c2f30)]))), glow()));
  const shine = (w, h, x, y, z, turn, inner, outer) => { // daylight at a way out
    const c = document.createElement('canvas'); c.width = c.height = 128; const q = c.getContext('2d'), g = q.createRadialGradient(64, 70, 8, 64, 64, 74); g.addColorStop(0, inner); g.addColorStop(1, outer); q.fillStyle = g; q.fillRect(0, 0, 128, 128); const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h).rotateY(turn).translate(x, y, z), new THREE.MeshBasicMaterial({ map, fog: false })); scene.add(m); return m; };
  if (s.id === 'mine') {
    shine(5, 4, 0, 1.4, 2.25, Math.PI, '#fffaf0', '#8fc3cc'); const P = s.spots.pool; anim.push(calmWater(P[0] - 5, P[0] + 5, P[2] - 5, P[2] + 5, P[1], 0x0d3a44, 0xbfeaf0)); scene.add(anim.at(-1));
    const back = p => p[0] > H.x + 1, pts = s.glints.filter(p => !back(p));
    for (const [x, , z, r] of s.spots.heaps) for (let i = 0; i < 26; i++) { const a = R() * 6.28, q = R() * r; pts.push([x + Math.cos(a) * q, 0.12 + (r - q) * 0.62, z + Math.sin(a) * q]); }
    const T = twinkles(pts, 0xdff8ff, 0.34, true); anim.push(T); scene.add(T);
    // diamonds: heaped on the floor and set in the walls
    const g = merge([paint(new THREE.CylinderGeometry(0.62, 1, 0.45, 6).translate(0, 0.22, 0), 0xe6fbff), paint(new THREE.ConeGeometry(1, 0.8, 6).rotateX(Math.PI).translate(0, -0.4, 0), 0xa9e2f3)]), at = [];
    for (const [x, , z, r] of s.spots.heaps) for (let i = 0; i < r * 110; i++) { const a = R() * 6.28, q = r * Math.sqrt(R()); at.push([x + Math.cos(a) * q, Math.max(0.05, (r - q) * 0.6 * (0.75 + R() * 0.3)), z + Math.sin(a) * q, 0.05 + R() * 0.075]); }
    at.push(...s.stones.filter(p => !back(p)));
    const jewels = (at, into) => { const I = new THREE.InstancedMesh(g, solid({ emissive: 0x3f6f7c }), at.length), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(); at.forEach(([x, y, z, k], i) => I.setMatrixAt(i, M.compose(new THREE.Vector3(x, y, z), Q.setFromEuler(E.set(R() * 6, R() * 6, R() * 6)), new THREE.Vector3(k, k, k)))); into.add(I); }; jewels(at, scene);
    // the hidden room, and the piece of wall that sinks into the floor to show it
    const i0 = H.x - s.x0, j0 = H.z0 - s.z0, line = []; for (let j = j0; j <= H.z1 - s.z0; j++) line.push(shell.corner(i0, j));
    const inner = Object.assign(Object.create(s), { is: (i, j) => s.is(i, j) && !s.plain(i, j), beside: s.plain }), put = (geo, l, into) => { const m = new THREE.Mesh(bake(geo, l), solid({ baked: true })); into.add(m); return m; };
    put(rockShell(inner, [], { line }), wide, secret); put(merge(s.boxes.filter(b => b.cx > H.x).map(blockGeometry)), wide, secret); jewels(s.stones.filter(back), secret); { const t = twinkles(s.glints.filter(back), 0xdff8ff, 0.4, true); anim.push(t); secret.add(t); } secret.visible = false; scene.add(secret);
    const slab = put(shell.part, dim, scene), glow = new THREE.PointLight(0x9fe4ff, 0, 15, 1.3), ray = new THREE.Raycaster(), rock = [scene.children.find(m => m.geometry === shell), slab]; glow.position.set(H.x + 5, 2.6, (H.z0 + H.z1) / 2); scene.add(glow);
    scene.updateMatrixWorld(true); const stones = s.knobs.map((k, n) => { ray.set(new THREE.Vector3(k.x - k.dx * 2, k.y, k.z - k.dz * 2), new THREE.Vector3(k.dx, 0, k.dz)); const hit = ray.intersectObjects(rock)[0], d = hit ? hit.distance - 2 : 0.4, geo = knob(!n, n).rotateY(Math.atan2(-k.dx, -k.dz)).translate(k.x + k.dx * d, k.y, k.z + k.dz * d); return put(geo, dim, scene); });
    hidden = (t, time) => { const k = s.knobs[0], e = Math.max(0, Math.min(1, (t * H.seconds - 0.5) / (H.seconds - 0.6))), push = Math.min(1, t * H.seconds / 0.3) * 0.16; stones[0].position.set(k.dx * push, 0, k.dz * push); secret.visible = t > 0; slab.visible = e < 1; slab.position.y = -4.3 * e * e * (3 - 2 * e); slab.position.z = e > 0 && e < 1 ? Math.sin(time * 70) * 0.012 : 0; glow.intensity = e * 14; };
  }
  if (s.id === 'sea') {
    const sky = shine(24, 14, 0, 3.5, 44.6, Math.PI, '#fff3d6', '#8fc6cf'); sky.renderOrder = -1; anim.push(calmWater(-20, 20, -18, 47, 0, 0x0b4a55, 0x9fe6dc, 0.3)); scene.add(anim.at(-1));
    const pts = []; for (let n = 0; n < 9000 && pts.length < 900; n++) { const x = -34 + R() * 68, z = -26 + R() * 54; if (!s.isOpen(x, z)) continue; const h = s.ceil(x, z); if (h > 6 && noise(x / 6, z / 6) > -0.1) pts.push([x, h - 0.2 - R() * 0.7, z]); } for (let i = 0; i < 160; i++) { const a = R() * 6.28, r = R() * 6, x = -8 + Math.cos(a) * r, z = -53 + Math.sin(a) * r; pts.push([x, s.ceil(x, z) - 0.2 - R() * 0.5, z]); }
    const T = twinkles(pts, 0x58ffe0, 0.16, false); anim.push(T); scene.add(T);
    // hanging and standing rock points
    const spikes = s.spikes.map(([x, y, z, k]) => paint(new THREE.ConeGeometry(k * 0.28, k, 6).rotateX(Math.PI).rotateY(R() * 6).translate(x, y + k / 2, z), 0x6f6054));
    if (spikes.length) add(merge(spikes));
  }
  if (s.id === 'below') { const [x0, x1, z0, z1, y] = [46, 62, -8, 14, -0.6]; anim.push(calmWater(x0, x1, z0, z1, y, 0x0b2c33, 0xa8d8d0, 0.25)); scene.add(anim.at(-1)); }
  if (s.id === 'vault') shine(6, 4.4, 0, 1.4, 12.5, Math.PI, '#4d7f80', '#152327'); // the cave beyond the slab
  if (s.id === 'stream') { shine(9, 6, 0, 1.8, -5.9, 0, '#c9fbf6', '#1f7f86'); shine(9, 6, 0, 1.8, 101.9, Math.PI, '#bdf0ff', '#1a6c86'); }
  const specks = s.id === 'stream' ? specksIn(420, 20) : null; if (specks) scene.add(specks);
  const view = s.id === 'bunker' ? addSeaView(scene) : null;
  // light carried by the player
  const torch = new THREE.PointLight(0xffc987, 0, 20, 1.6); scene.add(torch);
  return { scene, light, torch, anim, hidden, hemi, walls: scene.children.find(m => m.geometry === shell), update(camera, time, lantern, dt = 0) { for (const a of anim) { a.material.uniforms.t.value = time; if (a.material.uniforms.px) a.material.uniforms.px.value = innerHeight * 0.9; } torch.position.copy(camera.position); torch.position.y -= 0.25; torch.intensity = lantern ? 11 + Math.sin(time * 9) * 0.4 + Math.sin(time * 23) * 0.3 : s.id === 'below' || s.id === 'bunker' ? 0.4 : 1.6; view?.update(camera, dt); if (specks) { swell.value = time; specks.look(camera.position, 99); } } };
}
