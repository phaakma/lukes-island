// Scripted walker: can every place be reached at every size?
import { buildWorld, newPlayer, step, drop, R, travel, SPEED } from './src/world.js';
let bad = 0;
for (const S of [1, 1.5, 2]) {
  const w = buildWorld(S, 'near');
  const go = (name, pts, crossing = 'raft', limit = 900) => {
    const p = newPlayer(w.X(pts[0][0]), w.Z(pts[0][1])); drop(w, p); let t = 0, modes = {}, top = p.y;
    for (const q of pts.slice(1)) { const tx = w.X(q[0]), tz = w.Z(q[1]);
      while (Math.hypot(tx - p.x, tz - p.z) > 1.2 && t < limit) { step(w, p, tx - p.x, tz - p.z, true, false, crossing, 1 / 30); t += 1 / 30; modes[p.mode] = (modes[p.mode] || 0) + 1 / 30; top = Math.max(top, p.y); } }
    const ok = t < limit; if (!ok) bad++;
    console.log(S, ok ? 'ok  ' : 'FAIL', name.padEnd(16), t.toFixed(0) + 's', p.dist.toFixed(0) + 'm', 'endY', p.y.toFixed(1), 'max', top.toFixed(0), Object.entries(modes).map(([k, v]) => k + ':' + v.toFixed(0)).join(' '), ok ? '' : `stuck at ${w.U(p.x).toFixed(0)},${w.V(p.z).toFixed(0)}`);
  };
  for (const k in R) { go(k, R[k]); go(k + ' back', [...R[k]].reverse()); }
  go('river swim', [[592, 830], [470, 830]]);
  go('sea to Jetty', [[640, 540], [596, 578], [588, 597], [566, 646]]);
  go('river to sea', [[690, 905], [728, 972], [760, 1010]]);
  go('raft to Bay', [w.places.Plane, w.homeAt(680, 222), [640, 540], [625, 615]]);
  go('to crate', [w.places.Plane, w.homeAt(740, 225), w.places.Crate]);
  go('into hangar', [[690, 726], [664, 728], [664, 752]]);
  const t = travel(w); console.log('   bridge', w.bridgeLen.toFixed(0) + 'm', JSON.stringify(t, (k, v) => typeof v === 'number' ? +v.toFixed(1) : v));
}
for (const g of ['near', 'mid', 'far']) console.log(g, [1, 1.5, 2].map(S => { const m = travel(buildWorld(S, g)).sea; return `${m.toFixed(0)}m raft ${(m / SPEED.raft).toFixed(0)}s boat ${(m / SPEED.boat).toFixed(0)}s`; }).join(' | '));
console.log(bad ? bad + ' FAILED' : 'ALL REACHABLE');
