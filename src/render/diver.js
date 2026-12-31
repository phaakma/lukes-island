// What it looks like under the water out of doors: green all round, the bright top of the water overhead, and light coming down through it.
import * as THREE from 'three';
import { clock } from './creatures.js';
import { GOLDEN } from './golden.js';
import { SEABED } from './land.js';
import { shaftsIn, specksIn, surfaceOf } from './underwater.js';

const DEEP = { sea: 0x1c6f80, lake: 0x2b7f7c }, SEES = 38; // how far he can see, in metres

// `above` is what belongs to the open air, and is put away while the camera is under water.
export function addDiving(scene, w, above, look = GOLDEN) {
  const dry = { back: new THREE.Color(), fog: new THREE.Color(), near: 0, far: 0 }, tone = new THREE.Color(); let kit = null, on = false;
  const make = () => { const top = surfaceOf(0, 400), specks = specksIn(420, 24), shafts = shaftsIn(20, 50, 14, 0), bed = new THREE.Mesh(new THREE.PlaneGeometry(120, 120).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: look.land.deepbed })); top.u.far.value = SEES; scene.add(top, specks, shafts, bed); return [top, specks, shafts, bed]; };
  return {
    get on() { return on; },
    update(camera, time) {
      const { x, y, z } = camera.position, level = w.waterLevel(x, z), now = y < level - 0.03 && w.ground(x, z) < level; if (now) {
        if (!on) { dry.back.copy(scene.background); dry.fog.copy(scene.fog.color); dry.near = scene.fog.near; dry.far = scene.fog.far; } // the weather as he went under
        kit ||= make(); clock.value = time; const [top, specks, shafts, bed] = kit; bed.position.set(x, SEABED, z); tone.set(level > 0 ? DEEP.lake : DEEP.sea).multiplyScalar(1 - Math.min(0.45, (level - y) * 0.05)); scene.background.copy(tone); scene.fog.color.copy(tone); scene.fog.near = 1; scene.fog.far = SEES;
        top.position.set(x, level, z); top.u.deep.value.copy(tone); specks.look(camera.position, level); shafts.position.y = level; shafts.look(camera.position, 0.5);
      }
      if (now === on) return; on = now; for (const m of above) m.visible = !on; for (const m of kit) m.visible = on; if (!on) { scene.background.copy(dry.back); scene.fog.color.copy(dry.fog); scene.fog.near = dry.near; scene.fog.far = dry.far; }
    }
  };
}
// The stream runs out at both ends of its tunnel: bubbles at the holes, and ripples on the sea above.
export function addLeaks(w, particles) {
  let wait = 0; return (camera, dt) => {
    if (!w.spots.mouths || !dt || (wait -= dt) > 0) return; wait = 0.09; const R = (a = 1) => (Math.random() - 0.5) * a;
    for (const m of w.spots.mouths) {
      if (Math.hypot(m.x - camera.position.x, m.z - camera.position.z) > 90) continue; const out = m.end === 'sea', sn = -Math.sin(m.yaw), c = -Math.cos(m.yaw), far = out ? 0.3 : 5, v = out ? 2.6 : -2.2, level = w.waterLevel(m.x, m.z);
      particles.add(m.x + sn * far + R(2), m.y + 0.5 + Math.random() * 1.6, m.z + c * far + R(2), sn * v + R(0.5), out ? 0.7 : 0, c * v + R(0.5), 0xd8fbff, 0.09, 1.8, 0);
      const q = out ? 4 + Math.random() * 5 : 4 + Math.random() * 2; particles.add(m.x + sn * q + R(3), level + 0.06, m.z + c * q + R(3), sn * (out ? 0.8 : -0.4), 0.05, c * (out ? 0.8 : -0.4), 0xf4fffb, out ? 0.34 : 0.16, 1.3, 0);
    }
  };
}
