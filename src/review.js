// Tools for checking the game, shown only with ?test in the address: go to any place, and see the frame rate.
import { place } from './player.js';
import { PLACES } from './world/layout.js';
import { X, Z } from './world/world.js';

const LOOK = { Plane: 'Mountain', Crate: 'Plane', Bay: 'Jetties', Jetties: 'Plane', Runway: 'Hangars', Hangars: 'Runway', Bridge: 'Hangars', Outpost: 'Bunkers', Bunkers: [150, 872], Hill: 'Mountain', 'Mountain Wreck': 'Bay',
  Ladder: 'Mountain', 'Rock gap': [390, 284], 'Narrow ledge': [370, 284], Waterfall: [348, 247], 'Behind the waterfall': [350, 236], Mountain: 'Plane' };
export function makeReview({ g, stage, start }) {
  const box = document.createElement('div'); box.id = 'test'; box.innerHTML = `<div id="fps"></div><select id="goto"><option value="">Go to...</option>${Object.keys(LOOK).map(k => `<option>${k}</option>`).join('')}</select> <button type="button" id="turn">Mountain test</button><pre id="result"></pre>`; document.body.append(box);
  const $ = id => document.getElementById(id); let frames = 0, since = performance.now(), worst = 0, test = null;
  const go = name => { start(); const s = g.S, p = PLACES[name], q = Array.isArray(LOOK[name]) ? LOOK[name] : PLACES[LOOK[name]]; if (s.mode !== 'foot') g.stop(); s.mode = 'foot'; s.space = g.p.space = 'out'; place(g.w, g.p, X(p[0]), Z(p[1]), name === 'Behind the waterfall' ? 61 : undefined); g.view.yaw = Math.atan2(-(q[0] - p[0]), -(q[1] - p[1])); g.view.pitch = 0; };
  $('goto').onchange = e => { if (e.target.value) go(e.target.value); e.target.blur(); };
  $('turn').onclick = () => { go('Mountain'); g.view.pitch = -0.2; test = { t: -2, ms: [], calls: 0, tri: 0, yaw: g.view.yaw }; };
  return { go,
    before(ms) { if (!test) return; test.t += ms / 1000; g.view.yaw = test.yaw + Math.max(0, test.t) / 24 * Math.PI * 2; if (test.t > 0) test.ms.push(ms); },
    after(info, ms) {
      frames++; worst = Math.max(worst, ms); const now = performance.now(); if (now - since > 500) { $('fps').textContent = `${Math.round(frames * 1000 / (now - since))} fps, worst ${Math.round(worst)} ms, ${info.calls} calls, ${Math.round(info.triangles / 1000)}k triangles`; frames = worst = 0; since = now; }
      if (!test) return; test.calls = Math.max(test.calls, info.calls); test.tri = Math.max(test.tri, info.triangles); if (test.t < 24) return; const f = test.ms.sort((a, b) => a - b), mean = f.reduce((a, b) => a + b, 0) / f.length;
      $('result').textContent = `Average ${(1000 / mean).toFixed(0)} fps, slowest 5% ${(1000 / f[Math.floor(f.length * 0.95)]).toFixed(0)} fps, worst frame ${f.at(-1).toFixed(0)} ms\nUp to ${test.calls} calls, ${Math.round(test.tri / 1000)}k triangles\nScreen ${innerWidth} x ${innerHeight}, pixel ratio ${stage.renderer.getPixelRatio()}`; test = null;
    } };
}
