// Spoilers! The stone ring that goes between the islands, its panel of four buttons, and the rock slab with the ruby socket.
import * as THREE from 'three';
import { rng } from '../world/maths.js';
import { at, ball, box, drum, merge, paint, ring, tube } from './geometry.js';
import { solid } from './materials.js';
import { rubyShape } from './beasts.js';

export const BUTTONS = [1.34, 1.145, 0.95, 0.755]; // heights above the panel's y: home, west, north, glass, as in game/isles.js
const PLACES = ['home', 'west', 'north', 'glass'], NAMES = ['LUKE\'S ISLAND', 'DRAGON ISLAND', 'WOLF ISLAND', 'GLASS ISLAND'];
const mesh = (list, m) => { const q = new THREE.Mesh(merge(list), m); q.castShadow = q.receiveShadow = true; return q; };
// A rough stone: a many-sided lump pushed about, shaded face by face.
function rough(g, col, amount, seed) {
  const q = paint(g.index ? g.toNonIndexed() : g, col), p = q.attributes.position, c = q.attributes.color, R = rng(seed);
  const push = (x, y, z, k) => Math.sin(x * 7.1 + y * 11.3 + z * 5.7 + seed + k * 2.1) * amount;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); p.setXYZ(i, x + push(x, y, z, 0), y + push(x, y, z, 1), z + push(x, y, z, 2)); }
  for (let i = 0; i < c.count; i += 3) { const v = 0.86 + R() * 0.26; for (let k = i; k < i + 3; k++) c.setXYZ(k, c.getX(k) * v, c.getY(k) * v, c.getZ(k) * v); }
  q.computeVertexNormals(); return q;
}

// ---- the swirl ----
const swirlMaterial = () => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: true, uniforms: { ...THREE.UniformsLib.fog, t: { value: 0 }, on: { value: 0 } },
  vertexShader: '#include <fog_pars_vertex>\nvarying vec2 p;void main(){p=position.xy/1.56;vec4 mvPosition=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*mvPosition;\n#include <fog_vertex>\n}',
  fragmentShader: '#include <fog_pars_fragment>\nuniform float t,on;varying vec2 p;void main(){float r=length(p),a=atan(p.y,p.x);float s=.5+.5*sin(a*3.+r*11.-t*2.2),w=.5+.5*sin(a*5.-r*7.+t*1.3+sin(r*9.-t));vec3 c=mix(vec3(.04,.2,.62),vec3(.08,.66,.72),smoothstep(.1,.9,s));c=mix(c,vec3(.78,.97,1.),smoothstep(.55,1.,s*w)*.85);c=mix(c,vec3(.92,1.,1.),smoothstep(.35,0.,r)*.8);float rim=smoothstep(.82,1.,r);c=mix(c,vec3(.55,.95,1.),rim*.7);float spark=pow(max(0.,sin(a*11.+t*.7)*sin(r*23.-t*3.1)),12.);c+=spark*.5;float alpha=(.82+.14*s)*(1.-smoothstep(.97,1.,r)*.5)*on;gl_FragColor=vec4(c,alpha);\n#include <colorspace_fragment>\n#include <fog_fragment>\n}' });

function paintPanel(q, here) {
  const W = 660, H = 580, px = y => (1.62 - y) * 600; q.fillStyle = '#f1e4c4'; q.fillRect(0, 0, W, H); q.strokeStyle = '#6e5138'; q.lineWidth = 16; q.strokeRect(8, 8, W - 16, H - 16);
  q.textBaseline = 'middle'; q.textAlign = 'center'; q.fillStyle = '#3a2718'; q.font = '800 72px "Arial Narrow","Roboto Condensed",Arial,sans-serif'; q.fillText('WHERE TO?', W / 2, px(1.515), W - 60);
  q.fillRect(50, px(1.445), W - 100, 5); q.textAlign = 'left';
  BUTTONS.forEach((y, i) => {
    const at_ = PLACES[i] === here, b = px(y); q.fillStyle = '#3a2718'; q.beginPath(); q.arc(96, b, 46, 0, 6.3); q.fill();
    q.font = '700 54px "Arial Narrow","Roboto Condensed",Arial,sans-serif'; q.fillText(NAMES[i], 170, b - (at_ ? 18 : 0), W - 200);
    if (at_) { q.fillStyle = '#9a4a1c'; q.font = 'italic 600 32px Georgia,serif'; q.fillText('you are here', 172, b + 29); }
  });
}

export function makePortal(spot, shut) {
  const group = new THREE.Group(); group.position.set(spot.x, spot.y, spot.z); group.rotation.y = spot.yaw;
  const stone = solid({ emissive: 0x555555 }), mark = new THREE.MeshBasicMaterial({ color: 0x3a5a60 }), R = rng(31), CY = 1.75;
  // the ring of stones, and a small mark carved on each, both sides
  const stones = [], marks = [], N = 17;
  for (let i = 0; i < N; i++) {
    const a = -Math.PI / 2 + i / N * Math.PI * 2, r = 1.88 + (R() - 0.5) * 0.06, x = Math.cos(a) * r, y = CY + Math.sin(a) * r, deep = 0.56 + R() * 0.14;
    stones.push(rough(new THREE.BoxGeometry(0.72, 0.7 + R() * 0.1, deep, 2, 2, 2).rotateZ(a + (R() - 0.5) * 0.08).translate(x, y, 0), [0x9a9184, 0x8a8276, 0xa59a89][i % 3], 0.045, i + 2));
    if (Math.sin(a) < -0.9) continue;
    for (const s of [-1, 1]) {
      const z = s * (deep / 2 + 0.035), shape = i % 4, put = g => marks.push(g.rotateZ(a - Math.PI / 2).translate(Math.cos(a) * 1.9, CY + Math.sin(a) * 1.9, z));
      if (shape === 0) { put(paint(new THREE.TorusGeometry(0.1, 0.022, 4, 10), 0xffffff)); put(box(0.045, 0.045, 0.03, 0, 0, 0, 0xffffff)); }
      else if (shape === 1) for (const q of [-1, 0, 1]) put(box(0.04, 0.2 - Math.abs(q) * 0.07, 0.03, q * 0.08, 0, 0, 0xffffff));
      else if (shape === 2) put(paint(new THREE.TorusGeometry(0.11, 0.022, 4, 3).rotateZ(Math.PI / 2), 0xffffff));
      else { put(box(0.24, 0.04, 0.03, 0, 0, 0, 0xffffff, 0, 0, 0.8)); put(box(0.14, 0.04, 0.03, 0, 0, 0, 0xffffff, 0, 0, -0.8)); }
    }
  }
  for (const s of [-1, 1]) stones.push(rough(new THREE.DodecahedronGeometry(0.42).scale(1.3, 0.75, 1.1).translate(s * 1.55, 0.14, 0), 0x7d766b, 0.05, 40 + s), rough(new THREE.DodecahedronGeometry(0.2).translate(s * 2.05, 0.08, 0.35), 0x8a8276, 0.03, 50 + s));
  stones.push(box(2.2, 0.2, 0.8, 0, 0.06, 0, 0x8a8276));
  const swirl = new THREE.Mesh(new THREE.CircleGeometry(1.56, 48), swirlMaterial()); swirl.position.y = CY; swirl.renderOrder = 2; swirl.visible = false;
  group.add(mesh(stones, stone), mesh(marks, mark), swirl);
  // the panel: a post and a slanted board, at its own spot
  const panel = new THREE.Group(), dx = spot.panel[0] - spot.x, dz = spot.panel[2] - spot.z, c = Math.cos(spot.yaw), s = Math.sin(spot.yaw); panel.position.set(dx * c - dz * s, spot.panel[1] - spot.y, dx * s + dz * c); group.add(panel);
  const wood = solid({ emissive: 0x333333 }), board = new THREE.Group(), MID = 1.1365; // the middle of the board
  board.position.set(0, MID, 0); board.rotation.x = -0.16; panel.add(board);
  panel.add(mesh([drum(0.09, 1.0, 0, 0.45, -0.12, 0x6e5138, 8), drum(0.24, 0.12, 0, 0.05, -0.12, 0x8a8276, 8)], wood));
  board.add(mesh([box(1.22, 1.08, 0.08, 0, 0, -0.05, 0x8a6a48), box(1.3, 0.09, 0.16, 0, 0.56, -0.03, 0x6e5138)], wood));
  const canvas = document.createElement('canvas'); canvas.width = 660; canvas.height = 580; const q = canvas.getContext('2d'), map = new THREE.CanvasTexture(canvas); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  const face = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 580 / 600), new THREE.MeshBasicMaterial({ map, color: 0xe8e8e8 })); face.position.set(0, 1.62 - 580 / 1200 - MID, -0.005); board.add(face);
  const lamps = BUTTONS.map(y => {
    const on = new THREE.MeshBasicMaterial({ color: 0x4a4038 }), b = new THREE.Mesh(new THREE.SphereGeometry(0.057, 16, 10).scale(1, 1, 0.55), on), x = -0.55 + 96 / 600; b.position.set(x, y - MID, 0.008); board.add(b);
    const halo = new THREE.Mesh(new THREE.RingGeometry(0.078, 0.1, 24), new THREE.MeshBasicMaterial({ color: 0xffa818, transparent: true, opacity: 0.6, depthWrite: false })); halo.position.set(x, y - MID, 0.002); board.add(halo); return { on, halo };
  });
  let was = null, last = null;
  return {
    group,
    update(time, here, chosen, awake = false) { // `awake`: alive whatever its buttons say, for the star bracelet
      if (here !== was) { was = here; paintPanel(q, here); map.needsUpdate = true; }
      const dt = last === null ? 1 : Math.min(0.1, Math.max(0, time - last)); last = time;
      const alive = awake || chosen !== here, u = swirl.material.uniforms; u.on.value += ((alive ? 1 : 0) - u.on.value) * Math.min(1, dt * 2.5); u.t.value = time; swirl.visible = u.on.value > 0.01;
      mark.color.set(0x3a4a50).lerp(new THREE.Color(0x8ff4ff), u.on.value * (0.85 + 0.15 * Math.sin(time * 1.6)));
      lamps.forEach((l, i) => { const lit = PLACES[i] === chosen; l.on.color.set(lit ? 0xffc21a : 0x54483c); l.halo.visible = lit; });
    },
  };
}

// A rough rock slab filling the opening, with the socket on its north (-z) face. It slides down into the floor.
export function makeSlab(slab) {
  const group = new THREE.Group(); group.position.set(slab.x, slab.y, slab.z); const door = new THREE.Group(); group.add(door);
  const w = slab.wide + 0.5, h = slab.high + 0.55, mat = solid({ emissive: 0x555555 }), Z = -0.27, Y = 1.25;
  const rock = rough(new THREE.BoxGeometry(w, h, 0.4, 7, 7, 1).translate(0, h / 2 - 0.15, 0), 0x7d6f62, 0.055, 9);
  const stones = [rock]; for (const [x, y, r] of [[-1.15, 2.45, 0.3], [1.1, 0.5, 0.34], [1.2, 2.1, 0.2], [-0.95, 0.75, 0.22], [0.3, 2.65, 0.18]]) stones.push(rough(new THREE.DodecahedronGeometry(r).scale(1.2, 0.85, 0.4).translate(x, y, -0.2), 0x75685c, 0.03, 3 + r * 100));
  // the socket: a dark faceted oval in a raised stone rim
  const oval = (g, col) => paint(g.rotateX(-Math.PI / 2), col).scale(0.85, 1.15, 1).translate(0, Y, Z + 0.02);
  stones.push(paint(new THREE.TorusGeometry(0.29, 0.07, 4, 8), 0xa8977f).scale(0.85, 1.15, 1).translate(0, Y, Z), oval(new THREE.CylinderGeometry(0.27, 0.27, 0.06, 8), 0x1d1513));
  door.add(mesh(stones, mat));
  const gleam = new THREE.Mesh(new THREE.CircleGeometry(0.11, 8).rotateY(Math.PI).scale(0.85, 1.15, 1), new THREE.MeshBasicMaterial({ color: 0x8a1420, transparent: true, opacity: 0.5, depthWrite: false })); gleam.position.set(0, Y, Z - 0.02); door.add(gleam);
  const rm = solid({ emissive: 0xc0c0c0 }), ruby = new THREE.Mesh(rubyShape().translate(0, -0.18, 0).rotateX(-Math.PI / 2), rm); ruby.position.set(0, Y, Z - 0.02); ruby.scale.set(1, 1.3, 0.8); ruby.visible = false; door.add(ruby);
  const halo = new THREE.Mesh(new THREE.CircleGeometry(0.42, 20).rotateY(Math.PI).scale(0.85, 1.15, 1), new THREE.MeshBasicMaterial({ color: 0xff2838, transparent: true, opacity: 0.25, depthWrite: false, blending: THREE.AdditiveBlending })); halo.position.set(0, Y, Z - 0.015); halo.visible = false; door.add(halo);
  return {
    group,
    update(open, hasRuby, time) {
      const k = Math.min(1, Math.max(0, open || 0)), e = k * k * (3 - 2 * k); door.position.y = -e * (h + 0.1); door.position.x = k > 0 && k < 1 ? Math.sin(time * 47) * 0.012 : 0; group.visible = k < 1;
      ruby.visible = halo.visible = !!hasRuby; gleam.visible = !hasRuby; gleam.material.opacity = 0.35 + 0.2 * Math.sin(time * 1.7); halo.material.opacity = 0.22 + 0.08 * Math.sin(time * 2.2);
    },
  };
}
