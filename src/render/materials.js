// One material for everything made in code. Indoors, light from the lamps is worked out once and kept with the shape
// (`baked`), or worked out for the whole object as it moves (`emissive`). Both are multiplied by the object's own colour.
import * as THREE from 'three';
import { ART } from './posters.js';

export function solid({ baked = false, ...rest } = {}) {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, ...rest });
  m.onBeforeCompile = s => {
    if (baked) { s.vertexShader = 'attribute vec3 lit;varying vec3 vLit;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvLit=lit;'); s.fragmentShader = 'varying vec3 vLit;\n' + s.fragmentShader; }
    s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', `totalEmissiveRadiance*=diffuseColor.rgb;${baked ? 'totalEmissiveRadiance+=diffuseColor.rgb*vLit;' : ''}`);
  };
  m.customProgramCacheKey = () => 'solid' + baked; return m;
}
export const glow = (extra = {}) => new THREE.MeshBasicMaterial({ vertexColors: true, ...extra });

// All the writing in one place, drawn into a single picture so it costs one draw call.
const FONT = { stencil: '700 %px "Arial Narrow","Roboto Condensed",Impact,sans-serif', danger: '800 %px "Arial Narrow",Impact,sans-serif', carved: '600 %px Georgia,serif', party: '900 %px "Comic Sans MS","Chalkboard SE","Marker Felt",cursive', neon: '700 %px "Trebuchet MS","Century Gothic",sans-serif', name: 'italic 900 %px "Brush Script MT","Segoe Script","Snell Roundhand",Georgia,cursive' };
const LOOK = { stencil: ['#efe7cf', '#2b2f2a'], danger: ['#b3261e', '#fff6df'], carved: [null, '#2a221c'], party: ['#f27a9b', '#fff6df'], name: [null, '#fff6df'], neon: ['#101d30', '#8ff4ff'] };
// A road warning: yellow, with striped edges, a triangle, one big line and one small one.
function warning(q, text, x, y, w, h) {
  const [big, small] = text.split('\n'), band = h * 0.13, dark = '#1d1d1b', font = size => { q.font = FONT.danger.replace('%', size.toFixed(1)); }; q.fillStyle = '#f2c02b'; q.fillRect(x, y, w, h); q.fillStyle = dark;
  for (const top of [y, y + h - band]) for (let a = x - band; a < x + w; a += band * 2) { q.beginPath(); q.moveTo(a, top + band); q.lineTo(a + band, top); q.lineTo(a + band * 2, top); q.lineTo(a + band, top + band); q.fill(); }
  const cx = x + w / 2, t = y + h * 0.17, s = h * 0.3; q.lineJoin = 'round'; q.beginPath(); q.moveTo(cx, t); q.lineTo(cx + s * 0.58, t + s); q.lineTo(cx - s * 0.58, t + s); q.closePath(); q.fill();
  q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillStyle = '#f2c02b'; font(s * 0.72); q.fillText('!', cx, t + s * 0.63); q.fillStyle = dark;
  let size = h * 0.25; font(size); size *= Math.min(1, w * 0.92 / q.measureText(big).width); font(size); q.fillText(big, cx, y + h * 0.6); font(h * 0.14); q.fillText(small, cx, y + h * 0.775);
}
export function signs(list, light, S = 2048, most = 150) { // list: { text, x, y, z, yaw, w, h, style }
  if (!list.length) return null;
  const c = document.createElement('canvas'); c.width = S; c.height = S; const q = c.getContext('2d'), pos = [], nor = [], uv = [], col = [], lit = [];
  const area = list.reduce((s, k) => s + (k.w + 0.1) * (k.h + 0.1), 0), px = Math.min(most, Math.sqrt(S * S * 0.62 / area)); let x = 4, y = 4, row = 0;
  for (const s of [...list].sort((a, b) => b.h - a.h)) {
    const w = Math.min(S - 10, Math.round(s.w * px)), h = Math.round(s.h * px), [back, ink] = LOOK[s.style] || LOOK.stencil; if (x + w + 6 > S) { x = 4; y += row + 6; row = 0; } row = Math.max(row, h);
    q.save(); q.beginPath(); q.rect(x, y, w, h); q.clip(); if (ART[s.style]) { q.translate(x, y); ART[s.style](q, w, h, s.text); q.restore(); } else { if (back) { q.fillStyle = back; q.fillRect(x, y, w, h); q.strokeStyle = ink; q.lineWidth = Math.max(1, h * 0.025); if (s.style !== 'party') q.strokeRect(x + h * 0.04, y + h * 0.04, w - h * 0.08, h - h * 0.08); }
    if (s.style === 'warning') { warning(q, s.text, x, y, w, h); q.restore(); } else {
    const lines = s.text.split('\n'); let size = h / lines.length * (lines.length > 1 ? 0.78 : 0.74); const font = () => { q.font = FONT[s.style in FONT ? s.style : 'stencil'].replace('%', size.toFixed(1)); }; font();
    const wide = Math.max(...lines.map(t => q.measureText(t).width)); if (wide > w * 0.9) { size *= w * 0.9 / wide; font(); }
    q.textAlign = 'center'; q.textBaseline = 'middle'; q.lineJoin = 'round';
    lines.forEach((t, i) => { const a = x + w / 2, b = y + h / 2 + (i - (lines.length - 1) / 2) * size * 1.15 + size * 0.04; if (s.style === 'name') { q.strokeStyle = '#2b1a14'; q.lineWidth = size * 0.16; q.strokeText(t, a, b); } q.fillStyle = ink; q.fillText(t, a, b); }); q.restore(); } }
    const X = Math.cos(s.yaw) * s.w / 2, Z = -Math.sin(s.yaw) * s.w / 2, n = [Math.sin(s.yaw), 0, Math.cos(s.yaw)], H = s.h / 2, P = [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]], l = light ? light(s.x + n[0] * 0.3, s.y, s.z + n[2] * 0.3, n) : [0, 0, 0], up = s.lean || 0;
    for (const [a, b] of P) { pos.push(s.x + X * a + n[0] * (0.015 + up * b), s.y + H * b, s.z + Z * a + n[2] * (0.015 + up * b)); nor.push(...n); uv.push((x + (a + 1) / 2 * w) / S, 1 - (y + (1 - b) / 2 * h) / S); col.push(1, 1, 1); lit.push(...l); }
    if (s.by) for (let i = pos.length - 18; i < pos.length; i += 3) { const v = new THREE.Vector3(...pos.slice(i, i + 3)).applyMatrix4(s.by), m = new THREE.Vector3(...nor.slice(i, i + 3)).transformDirection(s.by); [pos[i], pos[i + 1], pos[i + 2]] = v.toArray(); [nor[i], nor[i + 1], nor[i + 2]] = m.toArray(); }
    x += w + 6;
  }
  const g = new THREE.BufferGeometry(); for (const [k, v, n] of [['position', pos, 3], ['normal', nor, 3], ['uv', uv, 2], ['color', col, 3], ['lit', lit, 3]]) g.setAttribute(k, new THREE.Float32BufferAttribute(v, n));
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  const m = new THREE.Mesh(g, solid({ baked: !!light, map, transparent: true, depthWrite: false, flatShading: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); m.renderOrder = 0.5; return m;
}
