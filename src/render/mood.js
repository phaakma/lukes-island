// The light of the day: golden while playing, a storm in the opening, sunset on the way home.
import * as THREE from 'three';
import { GOLDEN } from './golden.js';

const DAY = GOLDEN.sunDir.clone(), c = h => new THREE.Color(h);
const LOOKS = {
  golden: { top: GOLDEN.skyTop, low: GOLDEN.horizon, sun: GOLDEN.sun[0], power: GOLDEN.sun[1], up: GOLDEN.hemi[0], down: GOLDEN.hemi[1], fill: GOLDEN.hemi[2], fog: GOLDEN.fog, ...GOLDEN.sea, dir: DAY },
  storm: { top: 0x222c38, low: 0x5b6872, sun: 0x9fb4c8, power: 0.55, up: 0x7f8fa0, down: 0x3d4446, fill: 1.3, fog: [60, 900], shallow: 0x55716f, middle: 0x2c4a54, deep: 0x172c38, dir: new THREE.Vector3(0.3, 0.8, 0.5).normalize() },
  sunset: { top: 0x5a5c96, low: 0xffb27a, sun: 0xff9a55, power: 3.2, up: 0xc9a9c8, down: 0x9a6a55, fill: 1.35, fog: [400, 3000], shallow: 0xd9a98a, middle: 0x6d7a96, deep: 0x3a4a72, dir: new THREE.Vector3(-0.9, 0.13, 0.2).normalize() },
};
export function makeMood({ scene, sky, sea, falls, lights }) {
  const colours = {}; for (const n in LOOKS) { colours[n] = {}; for (const k of ['top', 'low', 'sun', 'up', 'down', 'shallow', 'middle', 'deep']) colours[n][k] = c(LOOKS[n][k]); }
  const mixed = Object.fromEntries(Object.keys(colours.golden).map(k => [k, new THREE.Color()])); let was = '';
  return function set(name, k = 1, dir = null, flash = 0) {
    const key = name + k.toFixed(3) + flash.toFixed(2) + (dir ? dir.x.toFixed(2) : ''); if (key === was) return; was = key;
    const a = LOOKS.golden, b = LOOKS[name]; for (const q in mixed) mixed[q].lerpColors(colours.golden[q], colours[name][q], k); const l = (x, y) => x + (y - x) * k;
    if (flash) { mixed.low.lerp(c(0xffffff), flash * 0.7); mixed.top.lerp(c(0xcfdcff), flash * 0.6); }
    GOLDEN.sunDir.copy(DAY).lerp(dir || b.dir, k).normalize(); const near = l(a.fog[0], b.fog[0]), far = l(a.fog[1], b.fog[1]);
    scene.background.copy(mixed.low); scene.fog.color.copy(mixed.low); scene.fog.near = near; scene.fog.far = far;
    sky.material.uniforms.top.value.copy(mixed.top); sky.material.uniforms.low.value.copy(mixed.low); const u = sea.material.uniforms; u.sky.value.copy(mixed.low); u.far.value.set(near, far); for (const q of ['shallow', 'middle', 'deep']) u[q].value.copy(mixed[q]); if (falls) falls.material.uniforms.sky.value.copy(mixed.low);
    lights.sun.color.copy(mixed.sun); lights.sun.intensity = l(a.power, b.power) + flash * 3; lights.hemi.color.copy(mixed.up); lights.hemi.groundColor.copy(mixed.down); lights.hemi.intensity = l(a.fill, b.fill) + flash * 1.5;
  };
}
