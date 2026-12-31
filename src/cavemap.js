// The old map from the safe, drawn from the same cells the mine is built from.
const K = 11, px = x => (x + 8) * K, py = z => (z + 57) * K;
export const caveDot = p => `<circle class="here" cx="${px(p.x).toFixed(1)}" cy="${py(p.z).toFixed(1)}" r="11"><title>I am here</title></circle>`;
export function caveMap(s) {
  const H = s.hiddenAt, next = new Map(), key = (i, j) => i + ',' + j;
  for (let j = 0; j < s.nz; j++) for (let i = 0; i < s.nx; i++) if (s.plain(i, j)) for (const [di, dj, a, b, c, d] of [[0, -1, 0, 0, 1, 0], [1, 0, 1, 0, 1, 1], [0, 1, 1, 1, 0, 1], [-1, 0, 0, 1, 0, 0]]) if (!s.plain(i + di, j + dj)) { const k = key(i + a, j + b); next.has(k) ? next.get(k).push([i + c, j + d]) : next.set(k, [[i + c, j + d]]); }
  let path = ''; const at = p => [px(s.x0 + p[0] * s.cell), py(s.z0 + p[1] * s.cell)];
  for (const k0 of [...next.keys()]) { // follow each edge round, then take the corners off
    const loop = []; let k = k0; while (next.get(k)?.length) { const q = next.get(k).pop(); loop.push(q); k = key(...q); } if (loop.length < 4) continue;
    let p = loop.map(at); for (let n = 0; n < 3; n++) p = p.map((q, i) => { const a = p[(i + p.length - 1) % p.length], b = p[(i + 1) % p.length]; return [q[0] / 2 + (a[0] + b[0]) / 4, q[1] / 2 + (a[1] + b[1]) / 4]; });
    path += 'M' + p.filter((_, i) => i % 2 === 0).map(q => q.map(v => v.toFixed(1)).join(' ')).join('L') + 'Z';
  }
  const S = s.spots, [rx, rz, r] = H.room, N = s.knobs[0], nx = px(N.x), ny = py(N.z), X = px(rx), Y = py(rz), t = (x, z, text, size = 22, more = '') => `<text x="${px(x)}" y="${py(z)}" font-size="${size}" ${more}>${text}</text>`;
  const nose = `<path d="M${nx + 118} ${ny - 158}q-4 34 -20 52q-10 14 4 20q8 4 16 -2q10 12 22 0q10 8 18 0q10 -10 -4 -20q-16 -20 -18 -50" fill="#d8bd86" stroke-width="3"/><path d="M${nx + 112} ${ny - 92}q3 -5 7 0M${nx + 130} ${ny - 92}q3 -5 7 0" stroke-width="3" fill="none"/><path d="M${nx + 92} ${ny - 84}Q${nx + 60} ${ny - 50} ${nx + 9} ${ny - 9}m2 -15l-3 16l16 -2" stroke="#a5261c" stroke-width="3" fill="none"/>`;
  return `<svg class="cavemap" viewBox="50 20 590 660" role="img" aria-label="An old map of the mine. The way in is at the bottom. In the big cavern on the right-hand side a rock like a nose is marked, and beside it a room with an X."><g stroke="#4a3320" fill="none" stroke-linejoin="round" stroke-linecap="round"><path d="${path}" fill="#c9ab72" fill-rule="evenodd" stroke-width="3.5"/>
<path d="M${px(H.x + 0.4)} ${py(H.z0 + 0.3)}L${px(rx - r + 0.6)} ${py(H.z0 + 0.3)}M${px(H.x + 0.4)} ${py(H.z1 - 0.3)}L${px(rx - r + 0.6)} ${py(H.z1 - 0.3)}" stroke="#a5261c" stroke-width="3" stroke-dasharray="7 7"/><circle cx="${X}" cy="${Y}" r="${r * K}" stroke="#a5261c" stroke-width="3" stroke-dasharray="7 7"/><path d="M${X - 15} ${Y - 15}l30 30m0 -30l-30 30" stroke="#a5261c" stroke-width="7"/>${nose}<circle cx="${nx}" cy="${ny}" r="5" fill="#a5261c" stroke="none"/>
<path d="M${px(0)} ${py(4.6)}l0 -26m-8 10l8 -10l8 10" stroke-width="3"/><path d="M${px(S.pool[0]) - 22} ${py(S.pool[2])}q7 -8 14 0t14 0t14 0m-42 11q7 -8 14 0t14 0t14 0" stroke-width="2.5"/></g>
<g fill="#4a3320" font-family="'Segoe Print','Bradley Hand','Comic Sans MS',cursive">${t(1.6, 4, 'Way in', 24)}${t(S.pool[0], S.pool[2] + 2.9, 'pool', 18, 'text-anchor="middle"')}<text x="${nx + 124}" y="${ny - 170}" font-size="20" text-anchor="middle">Push me!</text><text x="${X}" y="${Y + r * K + 27}" font-size="22" text-anchor="middle" fill="#a5261c">The BIG one</text>${t(21, -4, 'J.H. 1867', 26)}${t(21, -1.6, 'Tell nobody.', 20)}</g></svg>`;
}
