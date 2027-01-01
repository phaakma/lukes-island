// Draws src/map-west.svg, src/map-north.svg and src/map-glass.svg in the army-map style, from the islands' real heights. Run: node tools/draw-maps.mjs
import fs from 'node:fs';
import { FAR } from '../src/world/far.js';
import { makeFar } from '../src/world/isles.js';
import { CELL } from '../src/world/terrain.js';

const worlds = makeFar(), INK = '#26303a', RED = '#a3271c', PAPER = '#ece6d0', LAND = '#d5d3a2', WATER = '#7da6b3';
const n1 = v => +v.toFixed(1), pts = l => l.map(([x, y], i) => `${i ? 'L' : 'M'}${n1(x)} ${n1(y)}`).join('');
const path = (d, a) => `<path d="${d}" ${a}/>`, line = (l, a) => path(pts(l), a), shape = (l, a) => path(pts(l) + 'Z', a);

// ---- contours: marching triangles, cut on the same diagonal as the ground ----
function contour(g, value, level) {
  const { nx, ny, x0, y0 } = g, at = new Map(), next = new Map();
  const v = (i, j) => (i <= 0 || j <= 0 || i >= nx || j >= ny ? -1e9 : value(x0 + i * CELL, y0 + j * CELL, j * (nx + 1) + i) - level);
  const cut = (a, b) => { const key = [a, b].map(p => p[0] + ',' + p[1]).sort().join(' '); if (!at.has(key)) { const t = Math.min(0.98, Math.max(0.02, a[2] / (a[2] - b[2]))); at.set(key, [x0 + (a[0] + (b[0] - a[0]) * t) * CELL, y0 + (a[1] + (b[1] - a[1]) * t) * CELL]); } return key; };
  const link = (a, b) => { for (const [p, q] of [[a, b], [b, a]]) (next.get(p) || next.set(p, []).get(p)).push(q); };
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const c = [[i, j], [i + 1, j], [i, j + 1], [i + 1, j + 1]].map(([a, b]) => [a, b, v(a, b)]);
    for (const tri of [[c[0], c[1], c[2]], [c[3], c[2], c[1]]]) { const e = []; for (let k = 0; k < 3; k++) { const a = tri[k], b = tri[(k + 1) % 3]; if ((a[2] > 0) !== (b[2] > 0)) e.push(cut(a, b)); } if (e.length === 2) link(...e); }
  }
  const rings = [], done = new Set();
  for (const start of next.keys()) { if (done.has(start)) continue; const ring = []; for (let k = start; k !== undefined; k = next.get(k).find(q => !done.has(q))) { done.add(k); ring.push(at.get(k)); } if (ring.length > 3) rings.push(ring); }
  return rings;
}
const simplify = (l, tol) => { if (l.length < 3) return l; const [ax, ay] = l[0], [bx, by] = l.at(-1), n = Math.hypot(bx - ax, by - ay); let far = 0, k = 0; for (let i = 1; i < l.length - 1; i++) { const [x, y] = l[i], d = n ? Math.abs((bx - ax) * (ay - y) - (ax - x) * (by - ay)) / n : Math.hypot(x - ax, y - ay); if (d > far) { far = d; k = i; } } return far > tol ? [...simplify(l.slice(0, k + 1), tol).slice(0, -1), ...simplify(l.slice(k), tol)] : [l[0], l.at(-1)]; };

// ---- one-stroke lettering, like the labels on the first map. Cap height 14, baseline 14 ----
const G = {
  A: [11, 'M0 14L5.5 0L11 14M2 9H9'], B: [9, 'M0 14V0H5C9 0 9 6.5 5 6.5H0M5 6.5C10 6.5 10 14 5 14H0'], C: [10, 'M10 3C8-1 0-1 0 7S8 15 10 11'], D: [10, 'M0 14V0H3C13 0 13 14 3 14Z'], E: [8, 'M8 0H0V14H8M0 7H6'], F: [8, 'M8 0H0V14M0 7H6'],
  G: [10, 'M10 3C8-1 0-1 0 7S8 16 10 12V8H6'], H: [10, 'M0 0V14M10 0V14M0 7H10'], I: [2, 'M1 0V14'], J: [7, 'M7 0V10C7 15 0 15 0 10'], L: [8, 'M0 0V14H8'], M: [12, 'M0 14V0L6 9L12 0V14'], N: [10, 'M0 14V0L10 14V0'], O: [11, 'M5.5 0C-1.8 0-1.8 14 5.5 14S12.8 0 5.5 0Z'],
  R: [9, 'M0 14V0H5C10 0 10 7 5 7H0M5 7L9 14'], S: [9, 'M9 2C6-1 0 0 0 3.5S9 7 9 10.5S3 15 0 12'], T: [10, 'M0 0H10M5 0V14'], W: [14, 'M0 0L3.5 14L7 3L10.5 14L14 0'],
  a: [8, 'M1 6C4 4 8 4.5 8 8V14M8 9C0 8 0 11 0 11.5C0 15 6 15 8 12'], b: [8, 'M0 0V14M0 8C2 4 8 4 8 9.5S2 15 0 11'], c: [8, 'M8 6.5C5 3.5 0 5 0 9.5S5 15.5 8 12.5'], d: [8, 'M8 0V14M8 8C6 4 0 4 0 9.5S6 15 8 11'], e: [8, 'M0 9H8C8 3.5 0 3.5 0 9.5S5 15.5 8 12.5'],
  f: [6, 'M6 1C3-1 2 1 2 4V14M0 6H5'], g: [8, 'M8 5V15C8 20 2 20 0 18M8 8C6 4 0 4 0 9.5S6 15 8 11'], h: [8, 'M0 0V14M0 8C2 4 8 4 8 9V14'], i: [2, 'M1 5V14M1 1V2'], j: [4, 'M3 5V16C3 19 1 19 0 18M3 1V2'], k: [7, 'M0 0V14M7 5L0 10.5M3 9L7 14'], l: [2, 'M1 0V14'],
  m: [12, 'M0 5V14M0 8C1 4 6 4 6 8V14M6 8C7 4 12 4 12 8V14'], n: [8, 'M0 5V14M0 8C2 4 8 4 8 9V14'], o: [8, 'M4 5C-1.3 5-1.3 14 4 14S9.3 5 4 5Z'], p: [8, 'M0 5V19M0 8C2 4 8 4 8 9.5S2 15 0 11'], r: [6, 'M0 5V14M0 9C1 6 3 4.5 6 5'],
  s: [7, 'M7 6C5 4 0 4.5 0 7S7 9.5 7 12S2 15 0 12.5'], t: [6, 'M2 1V11C2 14 4 15 6 13.5M0 5H5'], u: [8, 'M0 5V10C0 15 6 15 8 11M8 5V14'], v: [8, 'M0 5L4 14L8 5'], w: [12, 'M0 5L3 14L6 6L9 14L12 5'], y: [8, 'M0 5L4 14M8 5L3 17C2 19 1 19 0 18.5'], z: [7, 'M0 5H7L0 14H7'],
  P: [9, 'M0 14V0H5C10 0 10 7 5 7H0'], U: [10, 'M0 0V9C0 16 10 16 10 9V0'], K: [9, 'M0 0V14M9 0L0 9M3 6.5L9 14'], Y: [10, 'M0 0L5 7L10 0M5 7V14'], x: [7, 'M0 5L7 14M7 5L0 14'], q: [8, 'M8 5V19M8 8C6 4 0 4 0 9.5S6 15 8 11'],
  '+': [8, 'M0 9H8M4 5V13'], '-': [5, 'M0 9H5'], '.': [2, 'M1 13V14'], ',': [2, 'M1 13L0 16'], ' ': [6, ''],
};
const GAP = 3, wide = (s, cap) => ([...s].reduce((a, c) => a + (G[c] ?? (() => { throw new Error('no letter ' + c); })())[0] + GAP, 0) - GAP) * cap / 14;
// Letters as one path, centred on x, with y the middle of the capitals.
function words(s, x, y, cap, colour, weight) {
  const k = cap / 14; let u = 0, out = '';
  for (const c of s) { out += G[c][1].replace(/([MLHVCSZ])([^MLHVCSZ]*)/g, (_, op, a) => { const v = (a.match(/-?\d*\.?\d+/g) || []).map(Number), X = q => n1(x - wide(s, cap) / 2 + (u + q) * k), Y = q => n1(y - cap / 2 + q * k); if (op === 'H') return 'H' + v.map(X).join(' '); if (op === 'V') return 'V' + v.map(Y).join(' '); return op + v.map((q, i) => (i % 2 ? Y(q) : X(q))).join(' '); }); u += G[c][0] + GAP; }
  return path(out, `fill="none" stroke="${colour}" stroke-width="${weight}" stroke-linecap="round" stroke-linejoin="round"`);
}

function sheet(id, o) {
  const w = worlds[id], L = FAR[id], g = w.main, [cx0, cx1, cy0, cy1] = o.crop, s = Math.min(660 / (cx1 - cx0), 1090 / (cy1 - cy0));
  const mx = (cx0 + cx1) / 2, my = (cy0 + cy1) / 2, P = ([x, y]) => [525 + (x - mx) * s, 630 + o.shift + (y - my) * s];
  const box = [mx - 395 / s, my - (610 + o.shift) / s, 790 / s, 1220 / s].map(n1);
  const smooth = r => r.map((p, i) => p.map((v, k) => (r.at(i - 1)[k] + 2 * v + r[(i + 1) % r.length][k]) / 4));
  const rings = (value, level, least = 6, tol = 0.6) => contour(g, value, level).map(r => r.map(P)).filter(r => r.length >= least).map(smooth).map(smooth).map(r => simplify([...r, r[0]], tol).slice(0, -1)).filter(r => r.length > 2).map(r => pts(r) + 'Z').join('');
  const H = (x, y, k) => g.h[k], coast = rings(H, 0);
  const lake = w.waters.map(p => rings((x, y, k) => Math.min(p.level - g.h[k], p.r - Math.hypot(x - 500 - p.x, y - 650 - p.z)), 0)).join('');
  const labels = [], label = (text, x, y, { cap = 17, colour = RED, under = false, weight = 2.3 } = {}) => {
    const wd = wide(text, cap); labels.push([text, x - wd / 2 - 2, y - cap / 2 - 2, x + wd / 2 + 2, y + cap * 0.85]);
    return words(text, x, y, cap, o.halo || PAPER, weight + 4).replace('/>', ' opacity=".55"/>') + words(text, x, y, cap, colour, weight) + (under ? line([[x - wd / 2 - 2, y + cap * 0.9], [x + wd / 2 + 2, y + cap * 0.82]], `stroke="${colour}" stroke-width="2"`) : '');
  };
  const at = (p, dx = 0, dy = 0) => { const [x, y] = P(p); return [x + dx, y + dy]; };
  const sym = (p, body, k = 1, page = false) => { const [x, y] = page ? p : P(p); return `<g transform="translate(${n1(x)} ${n1(y)})${k === 1 ? '' : ` scale(${k})`}" fill="none" stroke="${INK}" stroke-width="${n1(2 / k)}" stroke-linecap="round" stroke-linejoin="round">${body}</g>`; };
  const TREE = p => sym(p, `<path d="M0 -13L-6 -4H-3L-9 5H9L3 -4H6ZM-2 5V11H2V5" fill="#c3c78f"/>`, 1, true);
  const forests = L.forests.map((f, i) => {
    let out = shape(f.map((p, j) => at(p, Math.sin(j * 5 + i) * 4, Math.cos(j * 7) * 4)), `fill="#8f9a55" opacity=".4"`) + shape(f.map(P), `fill="none" stroke="#5f6b3a" stroke-width="1.3" stroke-dasharray="2 4"`);
    const xs = f.map(p => P(p)[0]), ys = f.map(p => P(p)[1]), cx = (Math.min(...xs) + Math.max(...xs)) / 2, cy = (Math.min(...ys) + Math.max(...ys)) / 2, rx = (Math.max(...xs) - cx), ry = Math.max(...ys) - cy;
    for (let r = 0, y = cy - ry * 0.7; y <= cy + ry * 0.75; y += 34, r++) for (let x = cx - rx + (r % 2) * 17; x < cx + rx; x += 34) if (Math.hypot((x - cx) / rx, (y - cy) / ry) < 0.8 && !o.keep.some(([p, rad]) => Math.hypot(x - P(p)[0], y - P(p)[1]) < rad)) out += TREE([x, y]);
    return out;
  });
  const tracks = w.tracks.map(t => line(t.map(P), `fill="none" stroke="#5a4326" stroke-width="2" stroke-dasharray="7 5" stroke-linejoin="round"`)).join('');
  const X = [...Array(7)].map((_, i) => 195 + i * 110), Y = [...Array(11)].map((_, i) => 85 + i * 109);
  const t = (x, y, str, z = 17, extra = '') => `<text x="${x}" y="${y}" font-family="'Courier New',monospace" font-weight="700" font-size="${z}" text-anchor="middle" fill="${INK}" ${extra}>${str}</text>`;
  const folds = [[525, 40, 525, 1190], [130, 430, 920, 430], [130, 805, 920, 805]].map(([a, b, c, e]) => `<path d="M${a} ${b}L${c} ${e}" stroke="#4d5148" stroke-width="2" opacity=".35"/><path d="M${a + 2} ${b + 2}L${c + 2} ${e + 2}" stroke="#fffdf0" stroke-width="2.5" opacity=".5"/>`).join('');
  const blots = o.blots.map(([x, y, rx, ry]) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="#7d6236" opacity=".6"/><ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="none" stroke="#7d6236" stroke-width="4"/>`).join('');
  const compass = ([x, y], r) => `<g transform="translate(${x} ${y})" stroke="${INK}" stroke-width="2" fill="none" stroke-linejoin="round" stroke-linecap="round"><circle r="${r * .62}"/><circle r="${r * .55}" stroke-width="1"/>${[0, 90, 180, 270].map(a => `<g transform="rotate(${a})"><path d="M0 ${-r}L${n1(r * .16)} ${n1(-r * .16)}L0 0Z" fill="${INK}"/><path d="M0 ${-r}L${n1(-r * .16)} ${n1(-r * .16)}L0 0Z" fill="${PAPER}"/></g>`).join('')}<path d="M-8 ${-r - 10}V${-r - 30}L8 ${-r - 10}V${-r - 30}" stroke-width="3"/></g>`;
  const scale = ([x, y]) => { const u = 50 * s; let out = ''; for (let i = 0; i < 4; i++) out += `<rect x="${n1(x + i * u)}" y="${y}" width="${n1(u)}" height="8" fill="${i % 2 ? PAPER : INK}" stroke="${INK}" stroke-width="1.5"/>`; return out + t(x, y - 6, '0', 16) + t(n1(x + 2 * u), y - 6, '100', 16) + t(n1(x + 4 * u), y - 6, '200', 16) + t(n1(x + 2 * u), y + 27, 'METRES', 16); };
  const title = ([x, y]) => { const wd = Math.max(wide(o.title, 25), 190) + 34; return `<rect x="${n1(x - wd / 2)}" y="${y - 42}" width="${n1(wd)}" height="84" fill="${PAPER}" stroke="${INK}" stroke-width="3"/><rect x="${n1(x - wd / 2 + 5)}" y="${y - 37}" width="${n1(wd - 10)}" height="74" fill="none" stroke="${INK}" stroke-width="1"/>` + label(o.title, x, y - 10, { cap: 25, colour: INK, weight: 3 }) + t(x, y + 27, o.sheet, 15); };
  const stamp = ([x, y]) => `<g transform="rotate(-9 ${x} ${y})" opacity=".7"><rect x="${x - 83}" y="${y - 26}" width="166" height="46" rx="5" fill="none" stroke="${RED}" stroke-width="4"/>${t(x, y + 6, 'TOP SECRET', 25, `style="fill:${RED}"`)}</g>`;
  const env = { w, L, g, s, P, at, sym, label, rings, H, TREE };
  const under = o.under(env), over = o.over(env);
  const contours = o.levels.map((l, i) => path(rings(H, l, 15, 0.7), `fill="none" stroke="#9a6a3a" stroke-width="${i % 4 === 3 ? 2 : 1.1}" opacity=".75"`)).join('');
  const tints = o.tints.map(([l, c, a]) => path(rings(H, l, 15, 0.7), `fill="${c}" opacity="${a}" fill-rule="evenodd"`)).join('');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="130 20 790 1220">
<defs>
<filter id="tear" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency=".035" numOctaves="4" seed="${o.seed}"/><feDisplacementMap in="SourceGraphic" scale="12" xChannelSelector="R" yChannelSelector="G"/></filter>
<filter id="blot" x="-40%" y="-40%" width="180%" height="180%"><feTurbulence type="fractalNoise" baseFrequency=".012" numOctaves="4" seed="${o.seed + 4}"/><feDisplacementMap in="SourceGraphic" scale="70" xChannelSelector="R" yChannelSelector="G"/><feGaussianBlur stdDeviation="2"/></filter>
<filter id="grain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".5 .7" numOctaves="3" seed="2"/><feColorMatrix values="0 0 0 0 .25  0 0 0 0 .17  0 0 0 0 .08  0 0 0 1.1 -.42"/></filter>
<filter id="soft"><feGaussianBlur stdDeviation="16"/></filter>
<filter id="shadow"><feDropShadow dx="3" dy="5" stdDeviation="5" flood-opacity=".45"/></filter>
<mask id="sheet" maskUnits="userSpaceOnUse" x="130" y="20" width="790" height="1220"><rect x="165" y="55" width="720" height="1150" fill="#fff" filter="url(#tear)"/></mask>
<clipPath id="frame"><rect x="195" y="85" width="660" height="1090"/></clipPath>
</defs>
<g filter="url(#shadow)"><g mask="url(#sheet)">
<rect x="130" y="20" width="790" height="1230" fill="${PAPER}"/><rect x="195" y="85" width="660" height="1090" fill="#a9c4c6"/>
<g clip-path="url(#frame)">
${path(coast, 'fill="none" stroke="#d3e0da" stroke-width="30" stroke-linejoin="round"')}
${[-2.6, -5.2].map((l, i) => path(rings(H, l, 15, 0.8), `fill="none" stroke="#5d8793" stroke-width="1" opacity="${i ? .4 : .65}"`)).join('')}
${path(coast, `fill="${LAND}" fill-rule="evenodd"`)}
${tints}${contours}
${path(lake, `fill="${WATER}" stroke="${INK}" stroke-width="2.2" fill-rule="evenodd"`)}
</g>
<g stroke="${INK}" stroke-width="1" opacity=".3">${X.map(x => `<path d="M${x} 85V1175"/>`).join('')}${Y.map(y => `<path d="M195 ${y}H855"/>`).join('')}</g>
<rect x="195" y="85" width="660" height="1090" fill="none" stroke="${INK}" stroke-width="3"/>
${X.slice(0, 6).map((x, i) => t(x + 55, 78, 'ABCDEF'[i]) + t(x + 55, 1193, 'ABCDEF'[i])).join('')}${Y.slice(0, 10).map((y, i) => t(182, y + 60, i + 1) + t(869, y + 60, i + 1)).join('')}
${folds}<rect x="130" y="20" width="790" height="1230" filter="url(#grain)" opacity=".35"/><g filter="url(#blot)" opacity=".35">${blots}</g><rect x="150" y="40" width="750" height="1150" fill="none" stroke="#6b5a38" stroke-width="40" opacity=".4" filter="url(#soft)"/>
${path(coast, `fill="none" stroke="${INK}" stroke-width="3" stroke-linejoin="round"`)}
${under}${forests.join('')}${tracks}${compass(o.compass, 56)}${scale(o.scale)}
${over}${title(o.titleAt)}${stamp(o.stamp)}
</g></g></svg>
`;
  fs.writeFileSync(new URL(`../src/map-${id}.svg`, import.meta.url), svg);
  // Labels that run into each other, or off the sheet.
  for (let i = 0; i < labels.length; i++) { const a = labels[i]; if (a[1] < 195 || a[3] > 855 || a[2] < 85 || a[4] > 1175) console.log(' off the frame:', a[0]); for (const b of labels.slice(i + 1)) if (a[1] < b[3] && b[1] < a[3] && a[2] < b[4] && b[2] < a[4]) console.log(' overlap:', a[0], '/', b[0]); }
  console.log(`map-${id}.svg ${(svg.length / 1024).toFixed(0)} KB; the whole picture in map metres [x, y, wide, high] = [${box.join(', ')}]`);
}

// ---- the little drawings ----
const DRAGON = '<path d="M46 -16C52 -22 62 -21 66 -17L76 -13L66 -8C56 -9 52 -4 46 4C40 12 30 14 16 13L18 24H10L6 13C-4 14 -10 13 -16 11L-18 22H-26L-24 8C-36 8 -48 16 -62 12C-70 9 -72 0 -66 -6C-66 2 -58 8 -46 4C-36 0 -28 -8 -12 -10C-2 -30 20 -42 36 -40C26 -34 28 -30 32 -24C22 -26 18 -22 18 -16C24 -14 34 -12 40 -12C42 -14 44 -15 46 -16Z" fill="#b9bf7c"/><path d="M-12 -10C0 -14 8 -12 18 -16M46 -16L44 -26L52 -20M55 -15V-14.5M76 -13L84 -16M76 -13L83 -9M-72 -2L-78 -8L-68 -8"/>';
const BABY = '<path d="M-12 8C-18 8 -18 0 -12 1C-12 6 -8 6 -5 3C-5 -3 0 -4 3 -4L4 -10C7 -13 13 -11 13 -8L8 -6L8 2C9 6 6 8 4 8L4 12H1L0 8H-3L-4 12H-7V7Z" fill="#b9bf7c"/><path d="M-2 -3C-6 -12 4 -13 1 -7M9 -9V-8.5"/>';
const NEST = '<path d="M-20 3C-18 14 18 14 20 3C14 9 -14 9 -20 3Z" fill="#a79a5c"/><path d="M-22 1L-12 8M-16 9L-4 5M-2 11L10 7M8 10L20 2M14 4L24 6"/><path d="M-9 5C-12 -10 0 -10 -1 5M1 6C0 -12 13 -10 11 5" fill="#f4efdc"/>';
const WOLF = '<path d="M-22 -2C-30 -4 -32 -14 -28 -18C-27 -10 -22 -8 -16 -8H8L12 -18L16 -13L20 -18L21 -10L30 -6L28 -2L20 -1L17 6L18 18H13L11 8H9L8 18H3L4 6H-10L-12 18H-17L-15 6L-18 18H-23L-21 2Z" fill="#c9c4b4"/><path d="M19 -8V-7.5"/>';
const WOODEN = '#c9a96e';

sheet('west', {
  title: 'DRAGON ISLAND', sheet: 'SHEET 2 - SECRET', seed: 9, crop: [98, 815, 32, 1038], shift: -16, levels: [7, 13, 19, 26, 33, 40, 48, 56, 64], tints: [[13, '#a79a5c', .35], [33, '#7d6a50', .4]],
  blots: [[220, 1110, 85, 75], [835, 170, 60, 80]], compass: [782, 207], scale: [225, 1138], titleAt: [358, 136], stamp: [300, 1062],
  keep: [[[250, 684], 36], [[664, 360], 42], [[418, 814], 42], [[537, 962], 40], [[598, 934], 40], [[640, 918], 40], [[487, 695], 46], [[234, 805], 50]],
  under: ({ L, at, P, sym, label }) => {
    let out = line(L.fence.map(P), `fill="none" stroke="${RED}" stroke-width="3" stroke-dasharray="11 8" stroke-linejoin="round"`);
    // the runway, the jetty and the bridge, where they really are
    const strip = (a, b, half, fill) => { const [ax, ay] = P(a), [bx, by] = P(b), n = Math.hypot(bx - ax, by - ay), px = -(by - ay) / n * half, py = (bx - ax) / n * half; return shape([[ax + px, ay + py], [bx + px, by + py], [bx - px, by - py], [ax - px, ay - py]], `fill="${fill}" stroke="${INK}" stroke-width="2"`); };
    out += strip(...L.runway, 9, PAPER) + line(L.runway.map(P), `stroke="${INK}" stroke-width="1.5" stroke-dasharray="8 7"`) + strip(...L.jetty, 3.5, WOODEN) + strip(...L.bridge, 4.5, WOODEN);
    for (const [p, q] of [L.bridge]) for (let i = 1; i < 6; i++) { const [x, y] = P([p[0] + (q[0] - p[0]) * i / 6, p[1] + (q[1] - p[1]) * i / 6]); const a = Math.atan2(q[1] - p[1], q[0] - p[0]); out += line([[x + Math.sin(a) * 6, y - Math.cos(a) * 6], [x - Math.sin(a) * 6, y + Math.cos(a) * 6]], `stroke="${INK}" stroke-width="1.5"`); }
    return out;
  },
  over: ({ L, at, P, sym, label, TREE }) => {
    let out = sym(L.dragon, DRAGON, 0.95);
    out += L.pits.map(p => sym(p, NEST, 0.9)).join('') + L.babies.map(p => sym(p, BABY, 1.05)).join('');
    out += sym([L.camp[0] - 14, L.camp[1]], '<path d="M-14 8L0 -12L14 8Z" fill="#f4efdc"/><path d="M0 -12V8M-2 -12L2 -16"/>') + sym([L.camp[0] + 18, L.camp[1] + 3], '<path d="M-13 8L-2 -9L4 -3L13 8Z" fill="#f4efdc"/><path d="M-2 -9L-4 8"/>') + sym([L.camp[0] + 2, L.camp[1] + 14], '<path d="M-7 4L7 -4M-7 -4L7 4"/><circle r="9" stroke-dasharray="2 4"/>');
    out += sym(L.volcano, `<path d="M-42 26L-13 -14L-6 -9L0 -14L6 -9L13 -14L42 26" fill="#b59a72"/><path d="M-13 -14C-5 -20 5 -20 13 -14C5 -9 -5 -9 -13 -14Z" fill="${RED}"/><path d="M-20 6L-16 16M14 0L20 14"/><g fill="#f4efdc"><circle cx="2" cy="-26" r="7"/><circle cx="12" cy="-38" r="9"/><circle cx="28" cy="-47" r="11"/></g>`);
    out += sym(L.castle, '<path d="M-28 24V-24H-21V-18H-15V-24H-8V-6H-4V-11H4V-6H8V-24H15V-18H21V-24H28V24Z" fill="#c9c4b4"/><path d="M-7 24V12C-7 3 7 3 7 12V24M-18 -8V0M18 -8V0"/><path d="M-18 -24V-38L-6 -34L-18 -30" fill="#a3271c"/>');
    out += sym(L.fort, `<path d="${[...Array(7)].map((_, i) => `M${-24.5 + i * 7} 14V${i % 2 ? -8 : -12}L${-21 + i * 7} -18L${-17.5 + i * 7} ${i % 2 ? -8 : -12}V14Z`).join('')}" fill="${WOODEN}"/><path d="M-26 -1H26M-26 9H26M-5 14V2H5V14"/>`);
    out += sym(L.cave, '<path d="M-30 14C-24 -8 -14 -20 0 -20S24 -8 30 14Z" fill="#a89878"/><path d="M-11 14C-11 -6 11 -6 11 14Z" fill="#26303a"/><path d="M-22 0L-16 -4M16 -8L22 -2"/>');
    out += sym(L.gnomes, `<circle r="22" fill="#f4efdc" stroke="${RED}" stroke-width="3"/><path d="M-11 -2C-11 -18 11 -18 11 -2C11 4 7 4 7 9H-7C-7 4 -11 4 -11 -2Z"/><path d="M-6 -3A2 2 0 1 0 -5 -3M6 -3A2 2 0 1 0 5 -3M-2 9V5M2 9V5M-14 8L14 17M14 8L-14 17"/>`);
    for (const [x, y, wd, high] of L.mountain) out += sym([x, y], `<path d="M${-wd * 0.55} 16L-4 ${-high * 0.6}L4 ${-high * 0.45}L${wd * 0.55} 16" fill="#b59a72"/><path d="M-13 ${-high * 0.6 + 15}L-6 ${-high * 0.6 + 11}L-1 ${-high * 0.6 + 16}L5 ${-high * 0.6 + 9}L12 ${-high * 0.45 + 9}L4 ${-high * 0.45}L-4 ${-high * 0.6}Z" fill="#f4efdc"/>`);
    out += L.planes.map(([x, y, r]) => sym([x, y], `<g transform="rotate(${n1(-r * 57.3)})"><path d="M0 -15C4 -15 4 -8 4 -5L18 -2V3L4 2L2 11L8 13V16H-8V13L-2 11L-4 2L-18 3V-2L-4 -5C-4 -8 -4 -15 0 -15Z" fill="#c9c4b4"/><path d="M-7 -17H7"/></g>`)).join('');
    out += sym(L.hut, '<path d="M-10 9V-3H10V9Z" fill="#c9a96e"/><path d="M-13 -2L0 -13L13 -2M-3 9V2H3V9"/>');
    out += sym(L.islet, '<path d="M-2 4C0 -4 -1 -9 1 -14M1 -14C-6 -20 -11 -14 -12 -10M1 -14C4 -22 12 -19 13 -14M1 -14C-2 -22 -9 -21 -11 -19M1 -14C8 -15 10 -10 10 -7"/>');
    out += sym(at(L.serpent, -6, -6), '<path d="M-44 14C-46 -6 -40 -20 -28 -20C-18 -20 -16 -10 -24 -8L-32 -10C-36 -4 -34 6 -32 14Z" fill="#8fae7f"/><path d="M-30 -15V-14.5M-24 -8L-20 -3M-38 -19L-42 -26L-34 -21M-22 14C-18 -8 -2 -8 2 14H-6C-9 4 -13 4 -14 14ZM12 14C16 -2 30 -2 34 14H27C25 7 21 7 19 14Z" fill="#8fae7f"/><path d="M-52 17Q-46 12 -40 17T-28 17T-16 17T-4 17T8 17T20 17T32 17T44 17"/>');
    const put = (str, p, dx = 0, dy = 0, opt) => label(str, ...at(p, dx, dy), opt);
    out += put('Dragon', L.dragon, 0, 36) + put('Nests', L.pits[1], 4, 26) + put('Small dragons', L.babies[0], -6, 45) + put('Abandoned', L.camp, 84, -18) + put('camp', L.camp, 84, 6);
    out += put('Smoking', L.volcano, -66, -38) + put('volcano', L.volcano, -66, -10) + put('Castle', L.castle, 0, 46) + put('Bridge', L.bridge[1], 38, 18) + put('Old wooden', L.fort, 96, -12) + put('fort', L.fort, 96, 14);
    out += put('Cave', L.cave, 0, 32) + put('No go zone', L.gnomes, -8, 60) + put('Mountain', L.mountain[0], -4, 36) + put('Airfield', L.planes[1], 74, 44) + put('Hut', L.hut, -40, -26) + put('Jetty', L.jetty[1], -46, -6) + put('Islet', L.islet, 8, -38);
    out += put('Here be serpent', L.serpent, 4, 66, { colour: INK, under: true }) + put('Forest', [250, 640], -6, 40, { colour: INK }) + put('Forest', [668, 415], -4, -50, { colour: INK }) + put('Forest', [462, 850], -44, -36, { colour: INK }) + put('Track', [592, 440], 34, 40, { colour: '#5a4326' });
    return out;
  },
});

sheet('north', {
  title: 'WOLF ISLAND', sheet: 'SHEET 3 - SECRET', seed: 13, crop: [75, 805, 52, 947], shift: -20, levels: [6, 10, 14, 18, 23, 28, 34, 40], tints: [[10, '#a79a5c', .35], [23, '#7d6a50', .4]],
  blots: [[800, 1080, 80, 90], [230, 150, 65, 55]], compass: [268, 205], scale: [225, 1138], titleAt: [690, 1070], stamp: [305, 1020],
  keep: [[[497, 474], 80]],
  under: ({ w, L, P, at, sym }) => {
    const f = w.falls, a = P([f.x + 500, f.z0 + 650]), b = P([f.x + 500, f.lip + 650]), c = P([f.x + 500, f.z1 + 650]);
    let out = line([a, b, c], `fill="none" stroke="${INK}" stroke-width="9"`) + line([a, b, c], `fill="none" stroke="${WATER}" stroke-width="5"`);
    // the bunker: only guessed at, under the ground and under the sea
    out += shape([[400, 592], [462, 582], [467, 630], [520, 612], [524, 570], [548, 574], [553, 628], [481, 652], [497, 725], [430, 733]].map(P), `fill="#26303a" fill-opacity=".07" stroke="${INK}" stroke-width="2.2" stroke-dasharray="9 6"`);
    const [p, q] = L.fishing; out += line([P(p), P(q)], `stroke="${INK}" stroke-width="9"`) + line([P(p), P(q)], `stroke="${WOODEN}" stroke-width="5"`);
    return out;
  },
  over: ({ w, L, P, at, sym, label, TREE }) => {
    let out = sym(L.fishing[1], '<path d="M-20 6L2 -20C8 -14 10 -4 10 8M-12 -3L-12 -3"/><path d="M4 12C8 6 16 6 20 12C16 18 8 18 4 12ZM20 12L27 7V17Z" fill="#c9c4b4"/>');
    out += sym(L.rocks, '<path d="M-24 8L-18 -12L-9 -5L-6 -16H7L10 -6L18 -14L25 8" fill="#a89878"/><path d="M-4 -12V12M1 -14V14M6 -12V12" stroke="#2f6b8f"/>');
    out += sym(L.ship, '<g transform="rotate(8)"><path d="M-34 -2H32L40 -8L32 14H-24Z" fill="#a8654a"/><path d="M-26 -2V-18H-10V-2M-22 -12H-14M-19 -18V-27H-14V-18M-4 -2V-10H8V-2M10 -2V-10H22V-2" fill="#c9c4b4"/><path d="M4 14L8 4L2 1L6 -2"/></g><path d="M-42 17Q-35 12 -28 17T-14 17T0 17T14 17T28 17T42 17"/>');
    out += sym(L.steps, '<path d="M-18 12H18V5H12V-2H6V-9H-6V-2H-12V5H-18Z" fill="#f4efdc"/><path d="M-12 5H12M-6 -2H6"/>');
    out += L.sheds.map((p, i) => sym([p[0] + (i ? 6 : -6), p[1]], '<path d="M-17 13V-7H17V13Z" fill="#c4866a"/><path d="M-20 -7L-17 -13H17L20 -7Z" fill="#8a5a3a"/><path d="M-17 -1H17M-17 6H17M-9 -7V-1M6 -1V6M-9 6V13M3 13V2H10V13"/>')).join('');
    out += sym(L.well, '<path d="M-10 12V0H10V12Z" fill="#c9c4b4"/><path d="M-8 0V-12M8 0V-12M-13 -10L0 -19L13 -10M0 -12V-5M-3 -5H3V-1H-3ZM-10 6H10M0 6V12"/>');
    out += sym(L.wolves[0], WOLF, 1.15) + sym([L.wolves[1][0] + 6, L.wolves[1][1] + 26], `<g transform="scale(-1 1)">${WOLF}</g>`, 1.15);
    const [wx, wy] = P(L.wood); out += sym([L.wood[0], L.wood[1]], '<g stroke="#77746c" stroke-width="1.5"><path d="M-14 8L-8 -8H-3L-9 8ZM-6 8L0 -8H5L-1 8ZM2 8L8 -8H13L7 8Z"/></g>');
    const put = (str, p, dx = 0, dy = 0, opt) => label(str, ...at(p, dx, dy), opt), pencil = { colour: '#5f5c55', weight: 1.5 };
    out += [[-32, 4], [30, 10], [-10, 17], [10, 19]].map(([dx, dy]) => TREE(at(L.wood, dx, dy))).join('');
    const seaNote = (str, y) => label(str, 668, y, { colour: INK });
    out += seaNote('underwater and', 954) + seaNote('underground', 980) + line([[640, 936], [P([497, 700])[0] + 4, P([497, 700])[1]]], `stroke="${INK}" stroke-width="1.3"`);
    out += put('Fishing spot', L.fishing[0], 4, -44) + put('hidden wood', L.wood, 102, -44, pencil) + line([[wx + 84, wy - 30], [wx + 18, wy - 8]], 'stroke="#77746c" stroke-width="1.3"') + put('Forest', L.wood, -16, -26, { colour: INK });
    out += put('Waterfall', L.rocks, 14, -32) + put('Lake', L.lake, 0, 0, { colour: INK }) + put('Cargo ship', L.ship, -16, 38) + put('wreck', L.ship, -16, 62) + put('Entrance steps', L.steps, -8, -30) + put('Bunker', [450, 655], 0, -4);
    out += put('Old brick sheds', [423, 805], 0, -44) + put('Well', L.well, 46, 6) + put('Island of giant', [640, 150], -24, 164, { colour: INK }) + put('friendly wolves', [640, 150], -24, 190, { colour: INK, under: true }) + put('Track', [385, 335], 40, 4, { colour: '#5a4326' });
    return out;
  },
});

sheet('glass', {
  title: 'GLASS ISLAND', sheet: 'SHEET 4 - SECRET', seed: 21, crop: [150, 850, 345, 955], shift: -20, levels: [6, 8, 10, 12, 14, 16], tints: [[8, '#a79a5c', .35], [13, '#7d6a50', .3]],
  blots: [[800, 1090, 80, 80], [235, 150, 60, 60]], compass: [770, 215], scale: [225, 1138], titleAt: [358, 150], stamp: [690, 1060],
  keep: [[[530, 530], 30]],
  under: () => '',
  over: ({ L, at, sym, label }) => {
    let out = sym(L.library, [...Array(16)].map((_, i) => { const a = i * Math.PI / 8 + 0.2; return `M${n1(Math.cos(a) * 11)} ${n1(Math.sin(a) * 11)}L${n1(Math.cos(a) * 27)} ${n1(Math.sin(a) * 27)}`; }).reduce((s, d) => s + `<path d="${d}" stroke-width="1"/>`, '<circle r="27" fill="#c4dcd8"/><circle r="11" fill="#8f9a55"/><path d="M-4 3C-6 -4 0 -8 1 -2C4 -6 7 0 3 4M0 5V-2"/>'));
    out += sym([L.garden[0], L.garden[1]], '<path d="M-26 13V-5L-20 -14H20L26 -5V13Z" fill="#c4dcd8"/><path d="M-26 -5H26M-13 13V-5L-10 -14M0 13V-14M13 13V-5L10 -14"/>') + [[-24, 24], [0, 27], [24, 24]].map(([dx, dy]) => sym(at(L.garden, dx, dy), `<path d="M0 8V0M0 0C-8 2 -8 -8 -1 -5C-3 -12 6 -12 3 -5C10 -7 8 3 0 0Z" fill="#d8a0a8"/>`, 1, true)).join('');
    out += sym(L.junk, '<path d="M-28 14C-22 -2 -14 -12 -6 -14C2 -18 8 -4 14 -6C20 -6 24 4 28 14Z" fill="#a89878"/><circle cx="-10" cy="4" r="6"/><circle cx="-10" cy="4" r="2"/><path d="M4 10L10 -2L18 6ZM-2 -8H6V-2H-2Z"/>');
    out += sym(L.stop, '<circle r="12" stroke-width="5" stroke="#77746c"/><circle r="12"/><path d="M-5 0C-3 -5 5 -5 5 0S-1 4 0 1"/>');
    out += sym(L.hill, '<path d="M-26 10C-14 -14 14 -14 26 10M-4 -3L0 -8M6 -2L12 2"/>');
    const put = (str, p, dx = 0, dy = 0, opt) => label(str, ...at(p, dx, dy), opt);
    out += put('Round glass library', L.library, -28, 46) + put('wild garden inside', L.library, -28, 70, { colour: INK }) + put('Poisonous', L.garden, 10, -52) + put('flower garden', L.garden, 10, -28) + put('glasshouse', L.garden, 12, 52, { colour: INK }) + put('Junkyard', L.junk, -14, 34);
    out += put('Ring', L.stop, -34, 0) + put('Hill', L.hill, 0, 26) + put('Woods', [390, 535], 0, -14, { colour: INK }) + put('Woods', [448, 790], 0, -30, { colour: INK }) + put('Rocks', [678, 560], 10, 0, { colour: INK }) + put('Track', [610, 500], -8, 40, { colour: '#5a4326' });
    return out;
  },
});
