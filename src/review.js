// Tools for looking the island over before the game is finished: go to any place, and measure the frame rate.
import { PLACES } from './world/layout.js';
import { X, Z } from './world/world.js';

const $ = id => document.getElementById(id);
const LOOK = { Plane: 'Mountain', Crate: 'Plane', Bay: 'Jetties', Jetties: 'Plane', Runway: 'Hangars', Hangars: 'Runway', Bridge: 'Hangars', Outpost: 'Bunkers', Bunkers: [150, 872], Hill: 'Mountain', 'Mountain Wreck': 'Bay',
  Ladder: 'Mountain', 'Rock gap': [390, 284], 'Narrow ledge': [370, 284], Waterfall: [348, 247], 'Behind the waterfall': [350, 236], Mountain: 'Plane' };
const HEIGHT = { 'Behind the waterfall': 61 };

export function makeReview({ goTo, menu, renderer, view, options }) {
  let test = null; const opened = performance.now();
  const go = name => {
    const p = PLACES[name], q = Array.isArray(LOOK[name]) ? LOOK[name] : PLACES[LOOK[name]];
    goTo(X(p[0]), Z(p[1]), HEIGHT[name]);
    view.yaw = Math.atan2(-(q[0] - p[0]), -(q[1] - p[1])); view.pitch = name === 'Mountain' || name === 'Hill' ? -0.12 : name === 'Ladder' ? 0.25 : 0;
  };
  $('go').innerHTML = Object.keys(LOOK).map(k => `<button type="button">${k}</button>`).join('');
  $('go').onclick = e => { if (e.target.tagName === 'BUTTON') { go(e.target.textContent); menu(false); } };
  $('test').onclick = () => { go('Mountain'); view.pitch = -0.2; menu(false); test = { t: -2, ms: [], calls: 0, triangles: 0, yaw: view.yaw }; };
  $('copy').onclick = () => navigator.clipboard.writeText($('result').textContent).then(() => { $('copy').textContent = 'Copied'; }, () => { $('copy').textContent = 'Select the text to copy it'; });

  function finish() {
    const f = test.ms.sort((a, b) => a - b), mean = f.reduce((a, b) => a + b, 0) / f.length, slow = f[Math.floor(f.length * 0.95)];
    $('result').textContent = `Mountain view, ${options.heavy ? 'heavy' : 'normal'} scenery\nAverage ${(1000 / mean).toFixed(0)} fps, slowest 5% ${(1000 / slow).toFixed(0)} fps, worst frame ${f.at(-1).toFixed(0)} ms\nUp to ${test.calls} draw calls, ${Math.round(test.triangles / 1000)}k triangles\nScreen ${innerWidth} x ${innerHeight}, pixel ratio ${renderer.getPixelRatio()} of ${devicePixelRatio}\nMinutes since opening: ${((performance.now() - opened) / 60000).toFixed(0)}`;
    $('resultbox').hidden = false; test = null; menu(true); $('resultbox').scrollIntoView();
  }
  return {
    go,
    get testing() { return !!test; },
    cancel() { test = null; },
    placeAt(x, z) { let best = '', near = 26; for (const k in PLACES) { const d = Math.hypot(x - X(PLACES[k][0]), z - Z(PLACES[k][1])); if (d < near) { near = d; best = k; } } return best; },
    before(ms) { if (!test) return; test.t += ms / 1000; view.yaw = test.yaw + Math.max(0, test.t) / 24 * Math.PI * 2; if (test.t > 0) test.ms.push(ms); },
    after(info) { if (!test) return; test.calls = Math.max(test.calls, info.calls); test.triangles = Math.max(test.triangles, info.triangles); if (test.t > 24) finish(); },
  };
}
