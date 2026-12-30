// What hangs on the walls of the Hangars: drawings of planes, maps, a chalkboard and a roster. Each one draws itself into its patch of the picture that all the posters share.
import { TRACE } from '../world/terrain.js';

const HAND = '"Comic Sans MS","Chalkboard SE","Marker Felt",cursive', PRINT = '"Arial Narrow","Roboto Condensed",Arial,sans-serif';
const font = (q, size, face = PRINT, weight = 600) => { q.font = `${weight} ${size.toFixed(1)}px ${face}`; };
const fit = (q, text, size, wide, face, weight) => { font(q, size, face, weight); const n = q.measureText(text).width; if (n > wide) font(q, size * wide / n, face, weight); };
const line = (q, ...p) => { q.beginPath(); p.forEach(([x, y], i) => (i ? q.lineTo(x, y) : q.moveTo(x, y))); q.stroke(); }, loop = (q, x, y, a, b = a, turn = 0) => { q.beginPath(); q.ellipse(x, y, a, b, turn, 0, 6.3); q.stroke(); };
const pins = (q, w, h) => { q.fillStyle = '#b3261e'; for (const [x, y] of [[0.02, 0.03], [0.98, 0.03], [0.02, 0.97], [0.98, 0.97]]) { q.beginPath(); q.arc(x * w, y * h, h * 0.012, 0, 6.3); q.fill(); } };

// Blueprints are drawn on a sheet 300 wide and 200 high.
function blue(q, w, h, title, draw) {
  q.fillStyle = '#2a5688'; q.fillRect(0, 0, w, h); q.strokeStyle = 'rgba(255,255,255,.13)'; q.lineWidth = 1; for (let i = 1; i < 30; i++) line(q, [w * i / 30, 0], [w * i / 30, h]); for (let i = 1; i < 20; i++) line(q, [0, h * i / 20], [w, h * i / 20]);
  q.save(); q.scale(w / 300, h / 200); q.strokeStyle = '#eaf3ff'; q.fillStyle = '#eaf3ff'; q.lineWidth = 1.5; q.lineJoin = q.lineCap = 'round'; q.strokeRect(6, 6, 288, 188); q.textAlign = 'left'; q.textBaseline = 'middle'; draw(); q.strokeRect(6, 172, 288, 22); font(q, 13); q.fillText(title, 12, 184); q.restore(); pins(q, w, h);
}
const note = (q, text, x, y, tx, ty) => { q.lineWidth = 0.8; line(q, [x, y], [tx, ty]); q.lineWidth = 1.5; font(q, 9.5, HAND, 500); q.textAlign = tx < x ? 'right' : 'left'; q.fillText(text, tx + (tx < x ? -3 : 3), ty); q.textAlign = 'left'; };
const side = q => { // a seaplane from the side, nose to the left
  q.beginPath(); q.moveTo(62, 88); q.quadraticCurveTo(70, 70, 100, 70); q.lineTo(122, 70); q.lineTo(134, 54); q.lineTo(162, 54); q.lineTo(174, 70); q.lineTo(244, 78); q.lineTo(246, 90); q.quadraticCurveTo(150, 112, 80, 106); q.quadraticCurveTo(62, 104, 62, 88); q.stroke(); q.beginPath(); q.moveTo(222, 76); q.lineTo(240, 44); q.lineTo(254, 46); q.lineTo(246, 78); q.stroke();
  loop(q, 58, 88, 3, 30); line(q, [122, 70], [174, 70]); line(q, [148, 54], [148, 70]); q.beginPath(); q.moveTo(64, 142); q.quadraticCurveTo(70, 134, 100, 134); q.lineTo(206, 134); q.quadraticCurveTo(140, 152, 84, 150); q.closePath(); q.stroke(); line(q, [100, 107], [92, 134]); line(q, [160, 104], [170, 134]); line(q, [100, 107], [170, 134]); q.beginPath(); q.ellipse(136, 92, 30, 4, 0.03, 0, 6.3); q.stroke();
};
const above = q => { // the trainer from above, nose at the top
  q.beginPath(); q.moveTo(150, 22); q.quadraticCurveTo(162, 24, 162, 44); q.lineTo(156, 150); q.lineTo(144, 150); q.lineTo(138, 44); q.quadraticCurveTo(138, 24, 150, 22); q.stroke(); for (const s of [-1, 1]) { q.beginPath(); q.moveTo(150 + s * 12, 52); q.lineTo(150 + s * 100, 60); q.quadraticCurveTo(150 + s * 110, 72, 150 + s * 98, 82); q.lineTo(150 + s * 11, 84); q.stroke(); q.beginPath(); q.moveTo(150 + s * 6, 132); q.lineTo(150 + s * 36, 138); q.lineTo(150 + s * 36, 150); q.lineTo(150 + s * 6, 150); q.stroke(); for (let i = 1; i < 6; i++) { q.lineWidth = 0.8; line(q, [150 + s * (12 + i * 15), 53 + i * 1.2], [150 + s * (12 + i * 15), 84]); q.lineWidth = 1.5; } } line(q, [122, 20], [178, 20]); loop(q, 150, 74, 7, 10);
};
const radial = q => { loop(q, 112, 90, 22); loop(q, 112, 90, 7); for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283 - 1.571, c = Math.cos(a), s = Math.sin(a), at = (d, e) => [112 + c * d - s * e, 90 + s * d + c * e]; line(q, at(21, -9), at(58, -9), at(62, -6), at(62, 6), at(58, 9), at(21, 9)); for (let k = 0; k < 6; k++) line(q, at(29 + k * 5, -12), at(29 + k * 5, 12)); } };

const MAP = (q, w, h, title, marks) => {
  q.fillStyle = '#e9dcb8'; q.fillRect(0, 0, w, h); const k = Math.min(w / 760, h / 1200), ox = w / 2 - 535 * k, oy = h * 0.535 - 658 * k; q.save(); q.translate(ox, oy); q.scale(k, k); q.lineJoin = 'round';
  q.beginPath(); TRACE.mainland.forEach(([x, y], i) => (i ? q.lineTo(x, y) : q.moveTo(x, y))); q.closePath(); q.strokeStyle = '#9cc3cc'; q.lineWidth = 26; q.stroke(); q.fillStyle = '#b9bf83'; q.fill(); q.strokeStyle = '#5b4a30'; q.lineWidth = 5; q.stroke(); q.textAlign = 'center'; q.textBaseline = 'middle';
  for (const [x, y, text, col = '#3a2c1c'] of marks) { q.fillStyle = q.strokeStyle = col; q.lineWidth = 7; if (text.startsWith('X')) { line(q, [x - 18, y - 18], [x + 18, y + 18]); line(q, [x + 18, y - 18], [x - 18, y + 18]); } else { q.beginPath(); q.arc(x, y, 11, 0, 6.3); q.fill(); } font(q, 40, HAND, 700); q.fillText(text.replace(/^X /, ''), x, y + 40); } q.restore();
  q.fillStyle = '#3a2c1c'; q.textAlign = 'center'; q.textBaseline = 'middle'; fit(q, title, h * 0.055, w * 0.9, PRINT, 700); q.fillText(title, w / 2, h * 0.05); q.strokeStyle = '#3a2c1c'; q.lineWidth = Math.max(1, h * 0.004); q.strokeRect(w * 0.02, h * 0.012, w * 0.96, h * 0.976); pins(q, w, h);
};

export const ART = {
  seaplane: (q, w, h, title) => blue(q, w, h, title, () => { side(q); note(q, 'propeller', 58, 60, 66, 28); note(q, 'pilot goes here', 150, 54, 150, 36); note(q, 'float. NOT a canoe, Finch', 134, 146, 150, 162); note(q, 'tail (keep)', 247, 46, 228, 34); }),
  trainer: (q, w, h, title) => blue(q, w, h, title, () => { above(q); note(q, 'wing', 60, 70, 50, 104); note(q, 'other wing', 226, 72, 222, 104); note(q, 'seat', 154, 78, 176, 118); note(q, 'front', 154, 26, 186, 32); }),
  motor: (q, w, h, title) => blue(q, w, h, title, () => { radial(q); note(q, '9 cylinders', 160, 54, 188, 36); note(q, 'oil in here', 116, 96, 188, 80); note(q, 'NOT tea', 112, 90, 188, 104); note(q, 'loud end', 150, 130, 188, 148); }),
  island: (q, w, h, title) => MAP(q, w, h, title, [[330, 875, 'Outpost'], [690, 700, 'YOU ARE HERE', '#b3261e'], [400, 230, 'Mountain'], [560, 600, 'Boats'], [390, 1050, 'Hill'], [530, 785, 'Bridge']]),
  flights: (q, w, h, title) => { MAP(q, w, h, title, [[434, 392, 'X bump', '#b3261e'], [785, 672, 'X crunch', '#b3261e'], [402, 1066, 'X oops', '#b3261e'], [690, 760, 'start']]); },
  // chalk: a line that starts with ~ has been crossed off
  chalk(q, w, h, text) {
    q.fillStyle = '#26332e'; q.fillRect(0, 0, w, h); q.fillStyle = 'rgba(255,255,255,.05)'; for (let i = 0; i < 14; i++) q.fillRect(w * ((i * 0.37) % 0.8), h * ((i * 0.23) % 0.9), w * 0.24, h * 0.05); q.strokeStyle = '#8a6a45'; q.lineWidth = h * 0.035; q.strokeRect(0, 0, w, h);
    const [title, ...rows] = text.split('\n'), high = h * 0.8 / rows.length; q.fillStyle = q.strokeStyle = '#f3f1e6'; q.textBaseline = 'middle'; q.textAlign = 'center'; fit(q, title, h * 0.085, w * 0.86, HAND, 700); q.fillText(title, w / 2, h * 0.085); q.lineWidth = h * 0.006; line(q, [w * 0.12, h * 0.145], [w * 0.88, h * 0.135]); q.textAlign = 'left';
    rows.forEach((r, i) => { const off = r.startsWith('~'), t = off ? r.slice(1) : r, y = h * 0.16 + high * (i + 0.5), s = h * 0.018; q.globalAlpha = off ? 0.62 : 1; q.lineWidth = h * 0.005; q.strokeRect(w * 0.06 - s, y - s, s * 2, s * 2); fit(q, t, high * 0.72, w * 0.82, HAND, 500); q.fillText(t, w * 0.115, y); if (off) { q.globalAlpha = 1; q.lineWidth = h * 0.007; line(q, [w * 0.105, y + high * 0.04], [w * 0.125 + q.measureText(t).width, y - high * 0.05]); line(q, [w * 0.06 - s, y], [w * 0.06, y + s], [w * 0.06 + s * 1.6, y - s * 1.6]); } }); q.globalAlpha = 1;
  },
  // roster: a title, then rows with | between the columns. The first row is the heading
  roster(q, w, h, text) {
    q.fillStyle = '#f4ecd2'; q.fillRect(0, 0, w, h); const [title, ...rows] = text.split('\n'), high = h * 0.84 / rows.length, cols = [0.03, 0.2, 0.47, 0.97]; q.fillStyle = '#2b2f2a'; q.strokeStyle = '#6d6a5c'; q.lineWidth = Math.max(1, h * 0.004); q.textBaseline = 'middle'; q.textAlign = 'center'; fit(q, title, h * 0.08, w * 0.9, PRINT, 700); q.fillText(title, w / 2, h * 0.075); q.textAlign = 'left';
    rows.forEach((r, i) => { const y = h * 0.14 + high * i; if (!i) { q.fillStyle = '#d8cba2'; q.fillRect(w * 0.03, y, w * 0.94, high); } q.strokeRect(w * 0.03, y, w * 0.94, high); r.split('|').forEach((t, c) => { q.fillStyle = i && c ? '#27407a' : '#2b2f2a'; fit(q, t, high * 0.62, w * (cols[c + 1] - cols[c]) - w * 0.03, i && c ? HAND : PRINT, 600); q.fillText(t, w * cols[c] + w * 0.015, y + high * 0.54); }); }); for (const c of cols.slice(1, 3)) line(q, [w * c, h * 0.14], [w * c, h * 0.98]); pins(q, w, h);
  },
};
