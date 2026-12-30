// Spoilers! The panel in the stock room: the picture, circuit boards, levers and fuses. The rules are in game/fuses.js.
import * as THREE from 'three';
import { boardIn, LEVERS, SOCKETS } from '../game/fuses.js';
import { PANEL } from '../world/dressing.js';
import { box, drum, merge } from './geometry.js';
import { solid } from './materials.js';
import { makeItem, makeLever, mover } from './models.js';

const INK = '#eaf3ff', TINT = { periscope: '#ffb347', hatch: '#8fe388', anchor: '#ff9ec4' }, KNOB = { periscope: 0xf08a24, hatch: 0x4fae4a, anchor: 0xe8649a }, S = 1024;
// Small pictures, drawn in a square from -1 to 1.
const line = (q, ...p) => { q.beginPath(); p.forEach(([x, y], i) => q[i ? 'lineTo' : 'moveTo'](x, y)); q.stroke(); }, circle = (q, x, y, r, fill) => { q.beginPath(); q.arc(x, y, r, 0, 7); q[fill ? 'fill' : 'stroke'](); };
const ICON = {
  headlamp(q) { circle(q, -0.25, 0, 0.42); for (const a of [-0.5, 0, 0.5]) line(q, [0.4 * Math.cos(a), 0.6 * Math.sin(a) * 1.2], [0.85 * Math.cos(a), 1.25 * Math.sin(a) * 1.2]); },
  'steering wheel'(q) { circle(q, 0, 0, 0.68); circle(q, 0, 0, 0.16, true); for (let i = 0; i < 3; i++) { const a = i * 2.094 + 0.52; line(q, [0, 0], [0.68 * Math.cos(a), 0.68 * Math.sin(a)]); } },
  propeller(q) { circle(q, 0, 0, 0.17, true); for (let i = 0; i < 3; i++) { q.save(); q.rotate(i * 2.094); q.beginPath(); q.ellipse(0, -0.48, 0.2, 0.34, 0.25, 0, 7); q.stroke(); q.restore(); } },
  periscope(q) { line(q, [0.1, 0.8], [0.1, -0.6], [-0.5, -0.6]); circle(q, -0.55, -0.6, 0.17); },
  hatch(q) { line(q, [-0.7, 0.35], [0.7, 0.35]); q.beginPath(); q.arc(0, 0.3, 0.52, Math.PI, 0); q.stroke(); circle(q, 0, -0.4, 0.16); },
  anchor(q) { circle(q, 0, -0.62, 0.16); line(q, [0, -0.45], [0, 0.7]); line(q, [-0.32, -0.2], [0.32, -0.2]); q.beginPath(); q.arc(0, 0.12, 0.6, 0.25, Math.PI - 0.25); q.stroke(); },
};
const icon = (q, name, x, y, r, ink = INK) => { q.save(); q.translate(x, y); q.scale(r, r); q.strokeStyle = q.fillStyle = ink; q.lineWidth = 0.13; ICON[name](q); q.restore(); };
function blueprint(q, w, h) { // solid lines show how things should be, dotted lines how they could be
  q.fillStyle = '#24548f'; q.fillRect(0, 0, w, h); q.strokeStyle = 'rgba(255,255,255,.13)'; q.lineWidth = 1.5; for (let x = 0; x < w; x += 32) line(q, [x, 0], [x, h]); for (let y = 0; y < h; y += 32) line(q, [0, y], [w, y]);
  q.strokeStyle = q.fillStyle = INK; q.lineWidth = 6; q.strokeRect(12, 12, w - 24, h - 24); q.translate(w / 2, h * 0.56);
  q.beginPath(); q.moveTo(-330, 0); q.bezierCurveTo(-320, -95, -200, -88, -100, -88); q.lineTo(200, -88); q.quadraticCurveTo(310, -70, 345, -8); q.lineTo(345, 8); q.quadraticCurveTo(310, 75, 200, 88); q.lineTo(-100, 88); q.bezierCurveTo(-200, 88, -320, 95, -330, 0); q.stroke(); // nose to the left
  line(q, [-120, -88], [-100, -138], [30, -138], [48, -88]); for (const x of [-170, -70, 30, 130]) { circle(q, x, 0, 27); circle(q, x, 0, 18); } for (const s of [-1, 1]) { q.beginPath(); q.ellipse(366, s * 40, 13, 36, 0, 0, 7); q.stroke(); } line(q, [250, -78], [330, -120], [330, -30]);
  const part = (name, sure, maybe) => { q.strokeStyle = q.fillStyle = TINT[name]; q.lineWidth = 11; sure(); q.lineWidth = 5; q.setLineDash([3, 11]); q.lineCap = 'round'; maybe(); q.setLineDash([]); q.lineCap = 'butt'; };
  part('periscope', () => { line(q, [-20, -138], [-20, -205], [-62, -205]); circle(q, -66, -205, 10); }, () => { line(q, [-20, -132], [-20, -100], [-62, -100]); });
  part('hatch', () => { line(q, [112, -94], [196, -94]); q.beginPath(); q.arc(154, -96, 30, Math.PI, 0); q.stroke(); }, () => { line(q, [196, -98], [226, -178]); q.beginPath(); q.arc(211, -138, 30, -1.21, 1.93); q.stroke(); });
  const hook = (x, y) => { line(q, [x, y - 26], [x, y + 24]); q.beginPath(); q.arc(x, y + 2, 25, 0.2, Math.PI - 0.2); q.stroke(); line(q, [x - 13, y - 14], [x + 13, y - 14]); };
  part('anchor', () => hook(-262, 14), () => { line(q, [-262, 84], [-262, 118]); hook(-262, 146); });
  q.strokeStyle = INK; q.lineWidth = 4; q.beginPath(); q.moveTo(196, 26); q.lineTo(250, 26); q.lineTo(223, -14); q.closePath(); q.stroke(); line(q, [200, 36], [246, 36]); // a sandwich
}

export function addPanel(scene, w) {
  const s = w.sites.store, root = new THREE.Group(), [x, z] = s.at(PANEL.x, PANEL.z), c = document.createElement('canvas'), q = c.getContext('2d'), pos = [], uv = [], nor = [], col = []; c.width = c.height = S; root.position.set(x, s.floor, z); root.rotation.y = s.rot;
  const plate = (cx, cy, ww, hh, [u, v, a, b]) => { for (const [i, j] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) { pos.push(cx + (i - 0.5) * ww, cy + (j - 0.5) * hh, 0.02); uv.push((u + i * a) / S, 1 - (v + (1 - j) * b) / S); nor.push(0, 0, 1); col.push(1, 1, 1); } };
  q.save(); q.beginPath(); q.rect(0, 0, 1000, 500); q.clip(); blueprint(q, 1000, 500); q.restore(); plate(0, 2.17, 2, 1, [0, 0, 1000, 500]);
  [...SOCKETS.map((k, i) => [k.pic, PANEL.sockets[i]]), ...LEVERS.map((k, i) => [k, PANEL.levers[i]])].forEach(([name, dx], i) => { const u = i * 168 + 4; q.fillStyle = '#26302b'; q.fillRect(u, 510, 160, 160); q.strokeStyle = TINT[name] || INK; q.lineWidth = 5; q.strokeRect(u + 7, 517, 146, 146); icon(q, name, u + 80, 590, 54, TINT[name]); plate(dx, i < 3 ? 1.46 : 1.51, 0.26, 0.26, [u, 510, 160, 160]); });
  const g = new THREE.BufferGeometry(); for (const [k, v, n] of [['position', pos, 3], ['normal', nor, 3], ['uv', uv, 2], ['color', col, 3]]) g.setAttribute(k, new THREE.Float32BufferAttribute(v, n));
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; const pictures = new THREE.Mesh(g, solid({ map, flatShading: false })); pictures.material.emissive.set(0x3a3a3a); root.add(pictures);
  const boards = SOCKETS.map((k, i) => { const m = makeItem(k.item || 'circuit0'); m.position.set(PANEL.sockets[i], 1.08, 0.03); m.rotation.x = Math.PI / 2; root.add(m); return m; });
  const levers = LEVERS.map((k, i) => { const m = makeLever(KNOB[k], 0.26); m.position.set(PANEL.levers[i], 1.06, 0.05); root.add(m); return m; });
  // The fuses are glass, with a glow round each that is only there when it is lit.
  const glass = merge([drum(0.05, 0.2, 0, 0, 0, 0xffffff, 12)]), caps = mover(PANEL.fuses.flatMap(dx => [-1, 1].map(k => drum(0.058, 0.05, dx, 1.1 + k * 0.12, 0.09, 0xb8923c, 12))).concat(PANEL.fuses.map(dx => box(0.03, 0.34, 0.05, dx, 1.1, 0.03, 0x2c2f30)))); root.add(caps);
  const h = document.createElement('canvas'); h.width = h.height = 64; { const k = h.getContext('2d'), r = k.createRadialGradient(32, 32, 2, 32, 32, 32); r.addColorStop(0, 'rgba(255,205,110,.9)'); r.addColorStop(0.35, 'rgba(255,170,60,.35)'); r.addColorStop(1, 'rgba(255,150,40,0)'); k.fillStyle = r; k.fillRect(0, 0, 64, 64); }
  const halo = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(h), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }), square = new THREE.PlaneGeometry(0.62, 0.62);
  const fuses = PANEL.fuses.map(dx => { const m = new THREE.Mesh(glass, new THREE.MeshBasicMaterial()), a = new THREE.Mesh(square, halo); m.position.set(dx, 1.1, 0.09); a.position.set(0, 0, 0.07); m.add(a); m.halo = a; root.add(m); return m; });
  scene.add(root); const on = new THREE.Color(0xffe2a0), off = new THREE.Color(0x4d5550); let state = null, since = 0;
  return { root, update(g, dt) {
    const p = g.p, G = g.S; root.visible = Math.hypot(p.x - x, p.z - z) < 30; if (!root.visible) return; const jump = state !== G; state = G; since = G.lit ? since + dt : 0; if (jump && G.lit) since = 9; // a save where they are already lit
    boards.forEach((m, i) => { m.visible = boardIn(G, i); }); levers.forEach((m, i) => { const to = G.levers[i] ? 0.45 : 2.7; m.rotation.x = jump ? to : m.rotation.x + (to - m.rotation.x) * Math.min(1, dt * 14); });
    fuses.forEach((m, i) => { const lit = since > 0.15 + i * 0.35; m.material.color.copy(lit ? on : off); m.halo.visible = lit; });
  } };
}
