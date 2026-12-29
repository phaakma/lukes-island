// Throwaway: three looks for the soldier's map, made from Luke's traced drawing.
// Run: node build.mjs  -> a-*.svg, b-*.svg, c-*.svg and compare.html
import fs from 'node:fs';
const src = fs.readFileSync(new URL('../../../../docs/pictures/lukes-map.svg', import.meta.url), 'utf8');
const d = id => src.match(new RegExp(`id="${id}" d="([^"]*)"`))[1];
const drop = (id, gone) => d(id).split(/(?=M)/).filter((_, i) => !gone(i)).join('');
// Strokes 28-32 are the Plane and 80-167 the parts list; labels 0-7 spell "Plane".
const ink = drop('ink', i => (i >= 28 && i <= 32) || (i >= 80 && i <= 167));
const labels = drop('labels', i => i <= 7);
const coast = d('coast'), ruled = d('ruled-lines');
const fills = [...src.matchAll(/<path d="([^"]*)" fill="(#\w+)"/g)].map(m => ({ d: m[1], c: m[2] }));
const pick = c => fills.filter(f => f.c === c).map(f => f.d).join('');
const land = pick('#b9bf7c'), river = pick('#7fb0bd'), rock = pick('#8d8878'), hill = pick('#8f9a55');

const doc = (body, tear, seed, extra = 0) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="130 20 790 ${1190 + extra}">
<defs>
<filter id="tear" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency=".035" numOctaves="4" seed="${seed}"/><feDisplacementMap in="SourceGraphic" scale="${tear}" xChannelSelector="R" yChannelSelector="G"/></filter>
<filter id="blot" x="-40%" y="-40%" width="180%" height="180%"><feTurbulence type="fractalNoise" baseFrequency=".012" numOctaves="4" seed="${seed + 4}"/><feDisplacementMap in="SourceGraphic" scale="70" xChannelSelector="R" yChannelSelector="G"/><feGaussianBlur stdDeviation="2"/></filter>
<filter id="grain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".5 .7" numOctaves="3" seed="2"/><feColorMatrix values="0 0 0 0 .25  0 0 0 0 .17  0 0 0 0 .08  0 0 0 1.1 -.42"/></filter>
<filter id="wobble"><feTurbulence type="fractalNoise" baseFrequency=".03" numOctaves="2" seed="8"/><feDisplacementMap in="SourceGraphic" scale="4"/></filter>
<filter id="soft"><feGaussianBlur stdDeviation="16"/></filter>
<filter id="shadow"><feDropShadow dx="3" dy="5" stdDeviation="5" flood-opacity=".45"/></filter>
<mask id="sheet" maskUnits="userSpaceOnUse" x="130" y="20" width="790" height="${1190 + extra}"><rect x="165" y="55" width="720" height="${1120 + extra}" fill="#fff" filter="url(#tear)"/></mask>
</defs>
<g filter="url(#shadow)"><g mask="url(#sheet)">
${body}
</g></g></svg>`;

const line = 'fill="none" stroke-linecap="round" stroke-linejoin="round"';
const paper = c => `<rect x="130" y="20" width="790" height="1230" fill="${c}"/>`;
const grain = o => `<rect x="130" y="20" width="790" height="1230" filter="url(#grain)" opacity="${o}"/>`;
const edge = (c, o, w) => `<rect x="150" y="40" width="750" height="1150" fill="none" stroke="${c}" stroke-width="${w}" opacity="${o}" filter="url(#soft)"/>`;
const blots = (c, o, list) => `<g filter="url(#blot)" opacity="${o}">${list.map(([x, y, rx, ry]) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${c}" opacity=".6"/><ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="none" stroke="${c}" stroke-width="4"/>`).join('')}</g>`;
const folds = (dark, light) => [[525, 40, 525, 1190], [130, 430, 920, 430], [130, 805, 920, 805]].map(([a, b, c, e]) =>
  `<path d="M${a} ${b}L${c} ${e}" stroke="${dark}" stroke-width="2" opacity=".35"/><path d="M${a + 2} ${b + 2}L${c + 2} ${e + 2}" stroke="${light}" stroke-width="2.5" opacity=".5"/>`).join('');
const compass = (x, y, r, c, fill) => `<g transform="translate(${x} ${y})" stroke="${c}" stroke-width="2" fill="none" stroke-linejoin="round" stroke-linecap="round"><circle r="${r * .62}"/><circle r="${r * .55}" stroke-width="1"/>
${[0, 90, 180, 270].map(a => `<g transform="rotate(${a})"><path d="M0 ${-r}L${r * .16} ${-r * .16}L0 0Z" fill="${c}"/><path d="M0 ${-r}L${-r * .16} ${-r * .16}L0 0Z" fill="${fill}"/></g>`).join('')}
<path d="M-8 ${-r - 10}V${-r - 30}L8 ${-r - 10}V${-r - 30}" stroke-width="3"/></g>`;

// A: Luke's own drawing, with only a torn, sea-stained edge.
const a = doc(`${paper('#eadbb5')}<path d="${ruled}" stroke="#8fa3a8" stroke-width=".8" opacity=".45"/>
<path d="${land}" fill="#b9bf7c" opacity=".35"/><path d="${river}" fill="#7fb0bd" opacity=".65"/><path d="${rock}" fill="#8d8878" opacity=".35"/><path d="${hill}" fill="#8f9a55" opacity=".35"/>
${blots('#9a7b45', .4, [[190, 1130, 130, 90], [860, 1080, 90, 150], [880, 70, 90, 45]])}${edge('#8a6a38', .5, 45)}
<g ${line}><path d="${coast}" stroke="#2b2723" stroke-width="2.6"/><path d="${ink}" stroke="#2b2723" stroke-width="2"/><path d="${labels}" stroke="#b3261e" stroke-width="2"/></g>`, 26, 3);

// B: an old brown-ink map, folded in a pocket for years.
const b = doc(`${paper('#d9b981')}${grain(.7)}
<g fill="none" stroke="#5a3a1c" filter="url(#wobble)">${[34, 22, 11].map((w, i) => `<path d="${coast}" stroke="#5a3a1c" stroke-width="${w}" opacity="${[.10, .13, .18][i]}" stroke-linejoin="round"/>`).join('')}</g>
<path d="${land}" fill="#e6cc98"/><path d="${river}" fill="#8d6b3f" opacity=".45"/><path d="${rock}" fill="#5a3a1c" opacity=".4"/><path d="${hill}" fill="#8d6b3f" opacity=".35"/>
${folds('#4a2c12', '#f6e2b4')}${blots('#6b431c', .5, [[250, 1090, 110, 100], [800, 1010, 80, 80], [600, 80, 130, 40]])}${edge('#3d210b', .85, 60)}
${compass(640, 365, 80, '#4a2a12', '#e6cc98')}
<g ${line} filter="url(#wobble)"><path d="${coast}" stroke="#3f2411" stroke-width="3.6"/><path d="${ink}" stroke="#3f2411" stroke-width="2.4"/><path d="${labels}" stroke="#7c2413" stroke-width="2.4"/></g>`, 44, 11);

// C: an army map sheet: grid squares, contour rings, sea tint and a stamp.
const X = [...Array(7)].map((_, i) => 195 + i * 110), Y = [...Array(11)].map((_, i) => 85 + i * 109);
const t = (x, y, s, z = 17, extra = '') => `<text x="${x}" y="${y}" font-family="'Courier New',monospace" font-weight="700" font-size="${z}" text-anchor="middle" fill="#26303a" ${extra}>${s}</text>`;
const c = doc(`${paper('#ece6d0')}<rect x="195" y="85" width="660" height="1090" fill="#a9c4c6"/>
<path d="${coast}" fill="none" stroke="#d3e0da" stroke-width="30" stroke-linejoin="round"/>
<path d="${land}" fill="#d5d3a2"/><path d="${river}" fill="#7da6b3"/><path d="${rock}" fill="#7d6a50" opacity=".55"/><path d="${hill}" fill="#a79a5c" opacity=".6"/>
<g fill="none" stroke="#9a6a3a" stroke-width="1.3" opacity=".8">${[.82, .64, .46].map(k => `<ellipse cx="408" cy="1072" rx="${78 * k}" ry="${54 * k}"/>`).join('')}</g>
<g stroke="#26303a" stroke-width="1" opacity=".38">${X.map(x => `<path d="M${x} 85V1175"/>`).join('')}${Y.map(y => `<path d="M195 ${y}H855"/>`).join('')}</g>
<rect x="195" y="85" width="660" height="1090" fill="none" stroke="#26303a" stroke-width="3"/>
${X.slice(0, 6).map((x, i) => t(x + 55, 78, 'ABCDEF'[i]) + t(x + 55, 1193, 'ABCDEF'[i])).join('')}${Y.slice(0, 10).map((y, i) => t(182, y + 60, i + 1) + t(869, y + 60, i + 1)).join('')}
${folds('#4d5148', '#fffdf0')}${grain(.35)}${blots('#7d6236', .35, [[830, 1100, 90, 80], [220, 120, 60, 60]])}${edge('#6b5a38', .4, 40)}
${compass(640, 365, 66, '#26303a', '#ece6d0')}
<g ${line}><path d="${coast}" stroke="#26303a" stroke-width="3"/><path d="${ink}" stroke="#26303a" stroke-width="2"/><path d="${labels}" stroke="#a3271c" stroke-width="2.2"/></g>
<g transform="rotate(-9 755 1090)" opacity=".7"><rect x="672" y="1064" width="166" height="46" rx="5" fill="none" stroke="#a3271c" stroke-width="4"/><text x="755" y="1096" font-family="'Courier New',monospace" font-weight="700" font-size="25" text-anchor="middle" fill="#a3271c">TOP SECRET</text></g>`, 12, 5, 30);

const out = { 'a-lukes-paper': a, 'b-old-brown-ink': b, 'c-army-map': c };
for (const k in out) fs.writeFileSync(new URL(k + '.svg', import.meta.url), out[k]);
fs.writeFileSync(new URL('compare.html', import.meta.url), `<!doctype html><meta charset="utf-8"><title>Map styles</title><style>body{margin:0;background:#4b4036;color:#fff;font:600 26px sans-serif;display:flex;gap:16px;padding:16px;box-sizing:border-box}figure{margin:0;flex:1;min-width:0;text-align:center}img{width:100%;margin-top:8px}</style>
${[['a-lukes-paper', "A: Luke's paper"], ['b-old-brown-ink', 'B: Old brown ink'], ['c-army-map', 'C: Army map']].map(([f, n]) => `<figure>${n}<img src="${f}.svg" alt="${n}"></figure>`).join('')}`);
