// Splashes, dust, sparks and rain: one set of points, moved here and drawn in one call.
import * as THREE from 'three';

export function makeParticles(most = 1400) {
  const pos = new Float32Array(most * 3), col = new Float32Array(most * 4), size = new Float32Array(most), v = new Float32Array(most * 3), life = new Float32Array(most), full = new Float32Array(most), pull = new Float32Array(most), c = new THREE.Color(); let next = 0;
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('tint', new THREE.BufferAttribute(col, 4)); g.setAttribute('size', new THREE.BufferAttribute(size, 1));
  const points = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { px: { value: 700 } }, vertexShader: 'attribute vec4 tint;attribute float size;uniform float px;varying vec4 c;void main(){c=tint;vec4 q=modelViewMatrix*vec4(position,1.);c.a*=smoothstep(.3,1.5,-q.z);gl_PointSize=tint.a<=0.?0.:clamp(size*px/-q.z,1.,120.);gl_Position=projectionMatrix*q;}', fragmentShader: 'varying vec4 c;void main(){float r=length(gl_PointCoord*2.-1.);if(r>1.)discard;gl_FragColor=vec4(c.rgb,c.a*(1.-r*r*r));\n#include <colorspace_fragment>\n}' }));
  points.frustumCulled = false; points.renderOrder = 4;
  return {
    points,
    add(x, y, z, vx, vy, vz, colour, s = 0.1, seconds = 1, gravity = 9) { const i = next; next = (next + 1) % most; pos.set([x, y, z], i * 3); v.set([vx, vy, vz], i * 3); c.set(colour); col.set([c.r, c.g, c.b, 1], i * 4); size[i] = s; life[i] = full[i] = seconds; pull[i] = gravity; },
    burst(x, y, z, n, speed, colours, s, seconds, gravity, up = 0) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, b = Math.acos(Math.random() * 2 - 1), q = speed * (0.6 + Math.random() * 0.4); this.add(x, y, z, Math.cos(a) * Math.sin(b) * q, Math.cos(b) * q + up, Math.sin(a) * Math.sin(b) * q, colours[i % colours.length], s, seconds * (0.7 + Math.random() * 0.3), gravity); } },
    splash(x, y, z, n = 40, k = 1) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, q = (0.6 + Math.random() * 2) * k; this.add(x + Math.cos(a) * 0.4 * k, y, z + Math.sin(a) * 0.4 * k, Math.cos(a) * q, (2 + Math.random() * 3.4) * k, Math.sin(a) * q, i % 3 ? 0xffffff : 0xcfeef0, 0.09 * k, 0.9, 10); } },
    clear() { life.fill(0); for (let i = 0; i < most; i++) col[i * 4 + 3] = 0; },
    update(dt) { let any = false; for (let i = 0; i < most; i++) { if (life[i] <= 0) continue; any = true; life[i] -= dt; const k = i * 3; v[k + 1] -= pull[i] * dt; pos[k] += v[k] * dt; pos[k + 1] += v[k + 1] * dt; pos[k + 2] += v[k + 2] * dt; col[i * 4 + 3] = life[i] <= 0 ? 0 : Math.min(1, life[i] / full[i] * 1.6); } points.visible = any; points.material.uniforms.px.value = innerHeight * 0.75; for (const k in g.attributes) g.attributes[k].needsUpdate = any; },
  };
}
