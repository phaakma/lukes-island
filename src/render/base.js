// Spoilers! What moves and shines in the submarine base: the big doors, the hand-wheels, the screens and the map table.
import * as THREE from 'three';
import { F, GATE, WHEELS } from '../world/base.js';
import { tracked } from '../game/subs.js';
import { at, ball, box, drum, merge, ring } from './geometry.js';
import { bake } from './interior.js';
import { solid } from './materials.js';
import { mover } from './models.js';
import { island } from './secret.js';
import { addTracker } from './tracker.js';

const STEEL = 0x767d80, DARK = 0x35383a, BRASS = 0xd6a02c;
export const screen = (blips = 4) => new THREE.ShaderMaterial({ uniforms: { t: { value: 0 }, b: { value: Array.from({ length: blips }, () => new THREE.Vector2(9, 9)) } }, vertexShader: 'varying vec2 u;void main(){u=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `uniform float t;uniform vec2 b[${blips}];varying vec2 u;void main(){float r=length(u),a=atan(u.y,u.x),s=mod(a+t*1.6,6.2832)/6.2832;vec3 c=vec3(.01,.09,.05)+vec3(.15,.9,.45)*(pow(s,7.)*.8+smoothstep(.02,.0,abs(fract(r*3.)-.5)-.46)*.12+smoothstep(.012,.0,min(abs(u.x),abs(u.y)))*.18);for(int i=0;i<${blips};i++){float e=mod(atan(b[i].y,b[i].x)+t*1.6,6.2832)/6.2832;c+=vec3(.5,1.,.6)*smoothstep(.08,.03,length(u-b[i]))*(.25+pow(e,2.));}gl_FragColor=vec4(c*step(r,1.),1.);\n#include <colorspace_fragment>\n}` });

export function makeBase(inside, w, room) {
  const { scene, light } = inside, S = room.spots, lit = (m, x, y, z) => { m.material.emissive.setRGB(...light(x, y, z)); return m; };
  scene.add(new THREE.Mesh(bake(merge(island(w, S)), light), solid({ baked: true }))); const map = addTracker(scene, w, S.model, light);
  const leaves = [-1, 1].map(e => {
    const l = [box(0.42, GATE.h, 4, 0, GATE.h / 2, 0, 0x5d676a)]; for (let y = 0.5; y < GATE.h; y += 1.45) l.push(box(0.56, 0.2, 3.98, 0, y, 0, STEEL)); for (const z of [-1.85, 0, 1.85]) l.push(box(0.54, GATE.h - 0.1, 0.18, 0, GATE.h / 2, z, STEEL)); for (let y = 0.8; y < GATE.h; y += 0.72) for (const z of [-1.85, 0, 1.85]) l.push(at(drum(0.05, 0.62, 0, 0, 0, 0x9aa3a5, 6), 0, y, z, 0, 0, Math.PI / 2));
    for (let i = 0; i < 8; i++) l.push(at(box(0.02, 0.5, 0.22, 0, 0, 0, i % 2 ? DARK : 0xe8c23a), -0.23, 0.98, -1.7 + i * 0.48, 0.5)); const m = mover(l); m.position.set(GATE.x, F - 0.04, 9 + e * 2); scene.add(lit(m, 18.6, 4, 9)); return m; });
  const wheels = WHEELS.map(q => { const m = mover([at(ring(0.3, 0.045, q.colour, 7, 18), 0, 0, 0, 0, Math.PI / 2), at(ring(0.3, 0.02, 0xffffff, 5, 18), -0.04, 0, 0, 0, Math.PI / 2), ...[0, 1, 2].map(i => at(box(0.04, 0.58, 0.05, 0, 0, 0, q.colour), 0, 0, 0, i * Math.PI / 3)), at(drum(0.07, 0.16, 0, 0, 0, BRASS, 10), 0, 0, 0, 0, 0, Math.PI / 2)]); m.position.set(q.x, q.y, q.z); scene.add(lit(m, q.x - 1, q.y, q.z)); const lamp = mover([ball(0.075, 0, 0, 0, 0xffffff, 10, 8)]); lamp.position.set(q.x + 0.1, q.y + 0.62, q.z); scene.add(lamp); return { q, m, lamp, a: 0 }; });
  const screens = S.radars.map(([x, y, z], i) => { const m = new THREE.Mesh(new THREE.CircleGeometry(0.44, 32), screen()); m.position.set(x, y + 0.03, -10.775); scene.add(m); const rim = mover([ring(0.46, 0.035, DARK, 6, 28)]); rim.position.copy(m.position); scene.add(lit(rim, x, y, z + 1)); return m; });
  let clock = 0;
  return { leaves, wheels, screens, map, update(g, time, dt, particles) {
    const B = g.S.base, k = B.open ? 1 - (g.gate || 0) / GATE.seconds : 0, e = k * k * (3 - 2 * k), j = k > 0 && k < 1 ? Math.sin(time * 47) * 0.01 : 0; leaves.forEach((m, i) => { m.position.z = 9 + (i ? 1 : -1) * (2 + e * 3.86); m.position.x = GATE.x + j; });
    for (const o of wheels) { const on = B.open || B.turned.includes(o.q.id), to = on ? Math.PI * 3 : 0; o.a += (to - o.a) * Math.min(1, dt * 2.6); o.m.rotation.x = o.a; o.lamp.material.emissive.setHex(B.open ? 0x35d060 : on ? 0xffa820 : 0x240a06); o.lamp.material.color.setHex(on ? 0xffc060 : 0x5a2018); }
    if (dt && particles && (g.hiss > 0 || (k > 0 && k < 0.9))) for (let i = 0; i < 2; i++) particles.add(20.1, F + (g.hiss > 0 ? 1.3 : Math.random() * 6), g.hiss > 0 ? WHEELS[i * 2 + (Math.random() * 2 | 0)].z : 5 + Math.random() * 8, -1 - Math.random(), 0.6, Math.random() - 0.5, 0xd8dcd8, 0.3, 1.1, 0.5);
    for (const m of screens) m.material.uniforms.t.value = time % 1000; if ((clock -= dt) < 0) { clock = 0.3; const l = tracked(g), show = (m, kinds) => { const b = m.material.uniforms.b.value, p = l.filter(t => kinds.includes(t.kind)); b.forEach((v, i) => p[i] ? v.set(p[i].x / 760, -p[i].z / 760).clampLength(0, 0.94) : v.set(9, 9)); }; show(screens[0], ['plane', 'wreck']); show(screens[1], ['sub', 'boat']); screens[2].material.uniforms.b.value[0].set(Math.sin(time * 0.3) * 0.1, 0.9 - (time * 0.05) % 0.9); }
    map.update(g, time, dt);
  } };
}
