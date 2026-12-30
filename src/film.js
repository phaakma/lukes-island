// The short films: the view behind the title, the opening, and the ways home.
import * as THREE from 'three';
import { ENDING } from './game/text.js';
import { rng } from './world/maths.js';
import { X, Z } from './world/world.js';
import { makeItem } from './render/models.js';
import { makeTableau } from './render/tableau.js';

const ease = t => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); }, part = (t, a, b) => Math.max(0, Math.min(1, (t - a) / (b - a)));
function makeRain() { // streaks in a box round the camera, wrapped by the shader
  const R = rng(8), pos = [], end = []; for (let i = 0; i < 900; i++) { const p = [R() * 24, R() * 24, R() * 24]; pos.push(...p, ...p); end.push(0, 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('end', new THREE.Float32BufferAttribute(end, 1));
  const m = new THREE.LineSegments(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: { value: 0 }, v: { value: new THREE.Vector3() }, eye: { value: new THREE.Vector3() } }, vertexShader: 'attribute float end;uniform float t;uniform vec3 v,eye;varying float a;void main(){vec3 q=mod(position+v*t-eye,24.)-12.;a=smoothstep(2.2,4.,length(q))*(1.-end*.8);vec4 p=viewMatrix*vec4(q+eye-v*end*.028,1.);gl_Position=projectionMatrix*p;}', fragmentShader: 'varying float a;void main(){gl_FragColor=vec4(.8,.87,.95,a*.42);}' })); m.frustumCulled = false; m.renderOrder = 5; m.visible = false; return m;
}
export function makeFilms(stage, g, sound, getUI) {
  const w = g.w, rain = makeRain(), hoard = new THREE.Group(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(0, 0, 0, 'YXZ'), P = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1), look = new THREE.Vector3(); stage.out.add(rain); let film = null, tableau = null, flash = 0; const seen = new Set();
  const films = { on: false, time: 0, outside: true, engine: null, power: 0, music: 0 };
  const plane = { x: 0, y: 0, z: 0, pitch: 0, yaw: 0, bank: 0, spin: 34 };
  const matrix = () => M.compose(P.set(plane.x, plane.y, plane.z), Q.setFromEuler(E.set(plane.pitch, plane.yaw, plane.bank)), one);
  const cockpit = (cam, { yaw = 0, pitch = 0, shake = 0, t = 0 } = {}) => { cam.position.set(-0.33 + Math.sin(t * 31) * 0.012 * shake, 2.74 + Math.sin(t * 43) * 0.016 * shake, 0.12).applyMatrix4(matrix()); cam.rotation.set(plane.pitch * 0.8 + pitch + Math.sin(t * 27) * 0.006 * shake, plane.yaw + yaw + Math.sin(t * 19) * 0.005 * shake, plane.bank * 0.8, 'YXZ'); cam.fov = 70; };
  const once = (k, f) => { if (!seen.has(k)) { seen.add(k); f(); } };
  function run(f) { film = f; seen.clear(); films.on = f.name || true; films.time = 0; films.outside = true; films.engine = null; films.power = 0; films.music = 0; flash = 0; stage.tableau = null; stage.film = { space: 'out', plane: f.flies ? plane : null, camera: cam => f.camera(cam, films.time) }; getUI().skip(!!f.skip); getUI().caption(''); }
  const say = (t, big) => getUI().caption(t, big), dark = v => getUI().dark(v);

  Object.assign(films, {
    stop() { if (!film) return; film = null; films.on = false; stage.film = null; stage.tableau = null; rain.visible = false; hoard.removeFromParent(); stage.mood('golden'); dark(0); say(''); getUI().skip(false); films.music = 0; },
    skip() { film?.skip?.(); },
    update(dt) { if (!film) return; films.time += dt; film.step(films.time, dt); },

    title() { // slowly round the beach, with the mainland behind
      stage.mood('golden'); run({ camera(cam, t) { const a = -0.62 + Math.sin(t * 0.035) * 0.16; cam.position.set(w.plane.x + Math.cos(a) * 25, 5.4 + Math.sin(t * 0.05) * 0.8, w.plane.z + Math.sin(a) * 25); const wide = cam.aspect > 1; cam.lookAt(look.set(w.plane.x + (wide ? 5 + Math.sin(t * 0.035) * 2 : 0), wide ? 6.5 : 0.5, w.plane.z + (wide ? 9 : 0))); cam.fov = wide ? 58 : 66; }, step() { films.music = 0.55; } });
    },
    opening(done) {
      const from = [X(592), Z(-330)], to = [X(630), Z(290)], yaw = Math.atan2(-(to[0] - from[0]), -(to[1] - from[1])), end = () => { films.stop(); done(); }; let bolt = 2.2;
      const wake = () => { if (film.waking) return; film.waking = true; seen.clear(); films.time = 26; };
      run({ name: 'storm', flies: true, skip: () => (film.waking ? end() : wake()),
        camera(cam, t) {
          if (t < 26) return cockpit(cam, { t, shake: t < 9 ? 1 : 2 + part(t, 16, 24) * 3, pitch: t > 11 ? -0.1 * ease(part(t, 11, 15)) : 0, yaw: Math.sin(t * 0.8) * 0.05 });
          const k = ease(part(t, 30.5, 34)), a = 0.9, x = w.plane.x + Math.cos(a) * 9, z = w.plane.z - 6; cam.position.set(x, w.ground(x, z) + 0.3 + k * 1.35, z); cam.rotation.set(0.12 - k * 0.1 + Math.sin(t * 1.3) * 0.01, Math.atan2(x - w.plane.x, z - w.plane.z) - 0.1 * (1 - k), 0.85 * (1 - k), 'YXZ'); cam.fov = 66;
        },
        step(t, dt) {
          if (t < 26) {
            const k = part(t, 0, 24.6), low = part(t, 12, 24.4); plane.x = from[0] + (to[0] - from[0]) * k; plane.z = from[1] + (to[1] - from[1]) * k; plane.y = 78 - 16 * part(t, 0, 12) - 61 * low ** 1.25 + Math.sin(t * 1.7) * 1.3 * (1 - low); plane.yaw = yaw + Math.sin(t * 0.7) * 0.05; plane.pitch = Math.sin(t * 1.3) * 0.05 - 0.16 * ease(part(t, 11, 14)) + 0.17 * ease(part(t, 21, 24)); plane.bank = Math.sin(t * 0.9) * 0.13 + Math.sin(t * 2.3) * 0.05; const sick = t > 9 && t < 24; plane.spin = sick ? 12 + 16 * Math.abs(Math.sin(t * 3)) : 34;
            films.engine = t < 24.4 ? 'plane' : null; films.power = sick ? 14 + 10 * Math.sin(t * 9) : 34; stage.particles.points.visible = true; if (sick && Math.random() < dt * 14) { P.set(0.35, 2.35, -2.6).applyMatrix4(matrix()); const f = [-Math.sin(plane.yaw) * 14, 1.5, -Math.cos(plane.yaw) * 14]; stage.particles.add(P.x, P.y, P.z, f[0], f[1], f[2], 0x3a4046, 0.4, 0.7, -1); }
            if ((bolt -= dt) < 0) { bolt = 2.4 + Math.random() * 3; flash = 1; setTimeout(() => film && sound.play('thunder'), 350); } flash = Math.max(0, flash - dt * 3.2); stage.mood('storm', 1 - 0.25 * part(t, 17, 24), null, flash * (Math.sin(t * 60) > -0.2 ? 1 : 0.3)); rain.visible = true; rain.material.uniforms.t.value = t; rain.material.uniforms.eye.value.copy(stage.camera.position); rain.material.uniforms.v.value.set(-3, -13, -5);
            once('fade', () => { dark(1); getUI().fade(1.6); }); if (t > 1.2) once('a', () => say("A short flight, they said. Lovely weather, they said.")); if (t > 6) once('b', () => say('')); if (t > 9) once('c', () => { sound.play('cough'); say('Cough. Cough.'); }); if (t > 11.5) once('d', () => { sound.play('cough'); say('...That was not me.'); }); if (t > 15.5) once('e', () => { sound.play('cough'); say('Is that an island?'); }); if (t > 19.5) once('f', () => say('Hold on!')); if (t > 24.4) once('g', () => { sound.play('crash'); sound.play('splash'); say(''); dark(1); });
          } else {
            if (!film.waking) wake(); films.on = 'beach'; films.engine = null; films.power = 0; rain.visible = false; flash = 0; once('calm', () => { stage.film.plane = null; stage.mood('golden'); say(''); dark(1); }); films.music = 0.5 * part(t, 28, 31);
            const lid = t < 28 ? 1 : t < 29.3 ? 1 - 0.75 * Math.sin(part(t, 28, 29.3) * Math.PI) : 1 - ease(part(t, 29.4, 31)); dark(lid); if (t > 31.4) once('h', () => say('Ow. Sand. I am alive!')); if (t > 34.4) once('i', () => say("I can't say the same for the plane.")); if (t > 38) end();
          }
        } });
    },
    ending({ diamonds, giant }, done) {
      const D = new THREE.Vector3(-0.9, 0, 0.2).normalize(), yaw = Math.atan2(-D.x, -D.z), mine = diamonds === 'mine', best = mine || giant, gems = []; let over = false; hoard.clear();
      if (diamonds !== 'none') { const R = rng(4), n = mine ? 64 : 2; for (let i = 0; i < n; i++) { const m = { position: new THREE.Vector3(), rotation: new THREE.Euler(), scale: new THREE.Vector3() }; m.position.set(mine ? -0.55 + R() * 1.15 : 0.02 + i * 0.28, 2.42 + (mine ? R() * 0.1 : 0), mine ? -1.08 + R() * 0.3 : -0.95); m.rotation.set(R() * 6, R() * 6, R() * 6); m.scale.setScalar(mine ? 0.16 + R() * 0.26 : 0.4); gems.push(m); } const one1 = makeItem('gem1'), all = new THREE.InstancedMesh(one1.geometry, one1.material, n); gems.forEach((m, i) => all.setMatrixAt(i, new THREE.Matrix4().compose(m.position, new THREE.Quaternion().setFromEuler(m.rotation), m.scale))); all.castShadow = false; hoard.add(all); hoard.glow = one1.material; stage.plane.group.add(hoard); }
      const finish = () => { if (over) return; over = true; getUI().skip(false); say(''); done(); }, tab = () => { if (stage.tableau) return; tableau ||= makeTableau(); tableau.show(mine, giant); stage.tableau = tableau; sound.restart('theme'); dark(1); getUI().fade(1.4); };
      run({ name: 'sunset', flies: true, skip: () => { if (best && films.time < 24) films.time = 24; else finish(); },
        camera(cam, t) {
          if (t < 11) return cockpit(cam, { t, shake: 0.5, pitch: 0.02 - 0.22 * ease(part(t, 3.5, 5)) * (1 - ease(part(t, 8, 9.5))) * (diamonds === 'none' && !giant ? 0 : 1), yaw: Math.sin(t * 0.3) * 0.05 - (giant ? 0.5 * ease(part(t, 4, 5.5)) * (1 - ease(part(t, 8.5, 10))) : 0) });
          if (t < 24) { const k = part(t, 11, 24); cam.position.set(plane.x + D.x * (15 - k * 8) - D.z * (7 - k * 4), plane.y + 1 + k * 2.4, plane.z + D.z * (15 - k * 8) + D.x * (7 - k * 4)); cam.lookAt(look.set(plane.x, plane.y + 1.9, plane.z)); cam.fov = 58; return; }
          cam.position.set(-1040, 9, 40); cam.lookAt(look.set(plane.x, Math.max(16, plane.y * 0.8), plane.z)); cam.fov = 46;
        },
        step(t, dt) {
          films.engine = stage.tableau ? null : 'plane'; films.power = 34 * (t > 26 ? Math.max(0, 1 - (t - 26) / 16) : 1); films.music = 0.7; const go = t < 24 ? t * 30 : 24 * 24 + (t - 24) * 26; plane.x = -620 + D.x * go; plane.z = -30 + D.z * go; plane.y = 46 + Math.sin(t * 0.5) * 1.6 + Math.max(0, t - 24) * 1.5; if (t > 24) { plane.x = -1062 + D.x * (t - 24) * 26; plane.z = 44 + D.z * (t - 24) * 26; } plane.yaw = yaw; plane.pitch = Math.sin(t * 0.6) * 0.02 + 0.02; plane.bank = Math.sin(t * 0.45) * 0.07; plane.spin = 34;
          stage.mood('sunset', 1); once('in', () => { dark(1); getUI().fade(1.5); }); if (t > 1.5) once('a', () => say(ENDING.page)); if (t > 11) once('cut', () => { dark(0.6); getUI().fade(0.6); say(diamonds === 'clue' && !giant ? ENDING.clue : ''); }); if (hoard.glow) hoard.glow.emissiveIntensity = 0.9 + 0.35 * Math.sin(t * 4);
          if (t > 24) { if (best) { once('tab', tab); tableau.update(t - 24, dt); if (t > 26 && !over) once('air', () => say(ENDING.caption, ENDING.airline)); if (t > 34) once('end', finish); } else { once('last', () => { dark(0.6); getUI().fade(0.8); say(''); }); if (t > 26 && !over) once('name', () => say('', "Luke's Island")); if (t > 31) once('end', finish); } }
        } });
    },
  });
  addEventListener('keydown', e => { if (film?.skip && !getUI().open && ['Escape', 'Space', 'Enter', 'KeyE'].includes(e.code)) { e.preventDefault(); films.skip(); } });
  return films;
}
