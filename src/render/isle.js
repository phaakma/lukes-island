// A far island: a whole outdoor place with its own sky, sea and light, drawn with the same tools as the main one.
import * as THREE from 'three';
import { wearing } from '../game/starship.js';
import { makeFolk } from './beasts.js';
import { addDiving, addLeaks } from './diver.js';
import { addDressing } from './dress.js';
import { LOOKS } from './golden.js';
import { addLand } from './land.js';
import { makePortal } from './portal.js';
import { addScenery } from './scenery.js';
import { addLight, makeSky } from './sky.js';
import { makeFalls, makeSea } from './water.js';

const DARK = [0, 0, 0], REACH = { gnome: 150, baby: 320, egg: 220, tent: 420, campfire: 260, lamp: 200, castaway: 300, windsock: 420, patch: 300, bookcase: 260, fern: 110, apple: 450, vine: 160, bed: 170, heap: 450, van: 450, teapot: 80, cup: 50 }; // how far away the small things are still worth drawing

export function makeIsleScene(w, particles, { heavy = false } = {}) {
  const look = LOOKS[w.id], scene = new THREE.Scene(), trees = heavy ? (w.trees = w.plant(6500)) : w.trees, sky = makeSky(look), sea = makeSea(w, look), falls = w.falls ? makeFalls(w, look) : null, lights = addLight(scene, look), wet = falls ? [sky, sea, falls] : [sky, sea];
  addLand(scene, w, trees, look); scene.add(...wet); const scenery = addScenery(scene, w, trees, w.rocks, look); addDressing(scene, w);
  const folk = makeFolk(w.folk, particles), kinds = w.folk.filter(f => f.kind !== 'smoke'), portal = makePortal(w.spots.portal); scene.add(folk.group, portal.group); folk.group.traverse(o => { if (o.isInstancedMesh && o.material.transparent) o.renderOrder = 2; }); // the smoke after the sea, or the sea covers it
  folk.group.children.filter(o => !o.isInstancedMesh).forEach((o, i) => { o.kind = kinds[i]?.kind; }); let mist = 0;
  const far = at => { for (const o of folk.group.children) { const k = REACH[o.kind]; if (!k || !o.visible) continue; if (o.position.distanceTo(at) > k) o.visible = false; } }; // what would be a dot is not drawn
  const diver = addDiving(scene, w, wet, look), leaks = addLeaks(w, particles);
  const place = (at, time) => { for (const m of wet) m.material.uniforms.t.value = time; sky.position.copy(at); sea.position.set(at.x, 0, at.z); lights(at); };
  return { scene, scenery, light: () => DARK,
    update(camera, time, dt, g) {
      place(camera.position, time); scenery.update(camera, time); folk.update(camera, time, dt, g); far(camera.position); diver.update(camera, time); leaks(camera, dt); portal.update(time, w.id, g.S.portal || 'home', wearing(g, 'bracelet'));
      if (falls && dt && (mist -= dt) < 0) { mist = 0.06; const f = w.falls, x = f.x + (Math.random() * 2 - 1) * f.half * 1.1; if (Math.hypot(x - camera.position.x, f.z1 - camera.position.z) < 160) particles.add(x, f.bottom + 0.2, f.lip + 1.2 + Math.random() * 1.6, (Math.random() - 0.5) * 1.2, 1 + Math.random() * 1.6, Math.random() * 1.4, 0xf4fffb, 0.3, 1.1, 1.6); }
    },
    still(camera, g) { place(camera.position, 0); scenery.update(camera, 0); folk.update(camera, 0, 0, g); portal.update(0, w.id, g.S.portal || 'home'); } }; // for the picture of a bookmark
}
