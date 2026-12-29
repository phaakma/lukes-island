// One-off: flattens the filled shapes in lukes-map.svg into src/world/trace.json (SVG units).
import fs from 'node:fs';
const s = fs.readFileSync(new URL('../docs/pictures/lukes-map.svg', import.meta.url), 'utf8');
const fills = [...s.matchAll(/<path[^>]*>/g)].map(m => m[0]).filter(t => /fill="#/.test(t));
const flat = d => {
  const out = []; let p = [0, 0];
  for (const [, c, a] of d.matchAll(/([MCLZ])([^MCLZ]*)/g)) {
    const n = (a.match(/-?\d*\.?\d+/g) || []).map(Number);
    if (c === 'M' || c === 'L') for (let i = 0; i < n.length; i += 2) out.push(p = [n[i], n[i + 1]]);
    if (c === 'C') for (let i = 0; i < n.length; i += 6) {
      const [x1, y1, x2, y2, x, y] = n.slice(i, i + 6);
      for (let k = 1; k <= 3; k++) { const t = k / 3, u = 1 - t;
        out.push([0, 1].map(j => +(u*u*u*p[j] + 3*u*u*t*[x1, y1][j] + 3*u*t*t*[x2, y2][j] + t*t*t*[x, y][j]).toFixed(1))); }
      p = [x, y];
    }
  }
  return out;
};
const by = c => flat(fills.filter(f => f.includes(c))[0].match(/ d="([^"]*)"/)[1]);
const lands = fills.filter(f => f.includes('#b9bf7c')).map(f => flat(f.match(/ d="([^"]*)"/)[1]));
const t = { mainland: lands[0], home: lands[1], river: by('#7fb0bd'), hill: by('#8f9a55') };
fs.writeFileSync(new URL('../src/world/trace.json', import.meta.url), JSON.stringify(t));
for (const k in t) { const x = t[k].map(p => p[0]), y = t[k].map(p => p[1]); console.log(k, t[k].length, Math.min(...x), Math.max(...x), Math.min(...y), Math.max(...y)); }
