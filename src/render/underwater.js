// Water seen from inside: the floor, the surface overhead, shafts of light and the specks that drift past.
import * as THREE from 'three';
import { noise } from '../world/maths.js';
import { clock } from './creatures.js';

// A floor made from a grid. at(x, z) gives [x, y, z] or null; tone(x, y, z, steep) gives its colour. `under` turns it into a ceiling.
export function floorOf(x0, x1, z0, z1, cell, at, tone, under = false) {
  const nx = Math.round((x1 - x0) / cell), nz = Math.round((z1 - z0) / cell), v = [], pos = [], col = [], c = new THREE.Color(), n = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3();
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) v.push(at(x0 + i * cell, z0 + j * cell));
  const tri = (p, q, r) => { if (!p || !q || !r) return; if (under) [q, r] = [r, q]; n.crossVectors(a.set(q[0] - p[0], q[1] - p[1], q[2] - p[2]), b.set(r[0] - p[0], r[1] - p[1], r[2] - p[2])).normalize(); const x = (p[0] + q[0] + r[0]) / 3, y = (p[1] + q[1] + r[1]) / 3, z = (p[2] + q[2] + r[2]) / 3; c.set(tone(x, y, z, 1 - Math.abs(n.y))).multiplyScalar(0.9 + noise(x * 0.9, z * 0.9 + y) * 0.13); for (const k of [p, q, r]) { pos.push(...k); col.push(c.r, c.g, c.b); } };
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const k = j * (nx + 1) + i, A = v[k], B = v[k + 1], C = v[k + nx + 1], D = v[k + nx + 2]; if ((i + j) % 2) { tri(A, C, B); tri(B, C, D); } else { tri(A, C, D); tri(A, D, B); } }
  if (!pos.length) return null; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals(); return g;
}
// The top of the water: a bright, wobbling window from below, and blue ripples from above.
export function surfaceOf(y = 0, size = 1200) {
  const uniforms = { t: clock, deep: { value: new THREE.Color() }, far: { value: 60 }, light: { value: 1 }, sky: { value: new THREE.Color(0xbfe3ee) } };
  const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size, 1, 1).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, side: THREE.DoubleSide, uniforms, vertexShader: 'varying vec3 w;void main(){vec4 q=modelMatrix*vec4(position,1.);w=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}', fragmentShader: `uniform float t,far,light;uniform vec3 deep,sky;varying vec3 w;
    float h(vec2 p){float a=0.,k=1.;for(int i=0;i<4;i++){p=mat2(.8,.6,-.6,.8)*p*1.7+vec2(t*.35,-t*.22);a+=sin(p.x+1.3*sin(p.y))*k;k*=.55;}return a;}
    void main(){vec2 p=w.xz*.35;vec3 e=w-cameraPosition;float d=length(e);e/=d;float x=h(p),s=pow(max(0.,1.-abs(x)*.9),3.);vec2 n=vec2(h(p+vec2(.12,0.))-x,h(p+vec2(0.,.12))-x)*.5;vec3 c;float a;
    if(cameraPosition.y<w.y){float up=e.y+n.x*.25+n.y*.25,win=smoothstep(.45,.8,up);c=mix(vec3(.05,.34,.42),vec3(.62,.93,.98),win)*(.55+.45*light)+vec3(.55,.8,.75)*s*(.25+win*.7);c*=light;float f=smoothstep(0.,far,d);c=mix(c,deep,f);a=1.;}
    else{float f=pow(1.-clamp(abs(e.y)+n.x*.35,0.,1.),4.);c=mix(vec3(.02,.2,.27),sky,clamp(f*.85+.08,0.,1.))+vec3(.9)*s*.1*light;c*=mix(.35,1.,light);c=mix(c,sky,smoothstep(far*.35,far,d));a=mix(.72,1.,clamp(f+d/60.,0.,1.));}
    gl_FragColor=vec4(c,a);
    #include <colorspace_fragment>
    }` })); m.position.y = y; m.frustumCulled = false; m.renderOrder = 2; m.u = uniforms; return m;
}
// Specks in the water. They wrap round the eye, so a few hundred fill the whole sea.
export function specksIn(n = 500, box = 26) {
  const p = new Float32Array(n * 3); for (let i = 0; i < n * 3; i++) p[i] = Math.random() * box; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  const m = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: clock, px: { value: 800 }, top: { value: 0 }, k: { value: 1 }, eye: { value: new THREE.Vector3() } }, vertexShader: `uniform float t,px,top,k;uniform vec3 eye;varying float a;void main(){vec3 q=position+vec3(sin(t*.2+position.y),t*.12,cos(t*.17+position.x));q=eye+mod(q-eye,${box}.)-${box / 2}.;vec4 v=viewMatrix*vec4(q,1.);float d=length(v.xyz);a=k*smoothstep(${box / 2}.,4.,d)*smoothstep(.6,1.6,d)*step(q.y,top);gl_PointSize=clamp(.045*px/max(.1,-v.z),1.,7.);gl_Position=projectionMatrix*v;}`, fragmentShader: 'varying float a;void main(){vec2 u=gl_PointCoord*2.-1.;float r=dot(u,u);if(r>1.||a<.02)discard;gl_FragColor=vec4(.8,1.,.95,a*(1.-r)*.55);}' }));
  m.frustumCulled = false; m.renderOrder = 3; m.look = (eye, top = 0, k = 1) => { m.material.uniforms.eye.value.copy(eye); m.material.uniforms.top.value = top; m.material.uniforms.k.value = k; m.material.uniforms.px.value = innerHeight; }; return m;
}
// Slanting shafts of light. They stay where they are, on a grid round the eye, and always turn their flat side to it.
export function shaftsIn(n = 26, area = 70, tall = 26, top = 0) {
  const g = new THREE.InstancedBufferGeometry(), base = new THREE.PlaneGeometry(1, 1), at = new Float32Array(n * 4); g.index = base.index; g.setAttribute('position', base.attributes.position); for (let i = 0; i < n; i++) at.set([Math.random() * area, Math.random() * area, 0.8 + Math.random() * 2.4, Math.random() * 6.28], i * 4); g.setAttribute('at', new THREE.InstancedBufferAttribute(at, 4)); g.instanceCount = n;
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { t: clock, k: { value: 1 }, eye: { value: new THREE.Vector3() } }, vertexShader: `attribute vec4 at;uniform float t;uniform vec3 eye;varying vec2 u;varying float a;void main(){vec2 c=eye.xz+mod(at.xy-eye.xz,${area.toFixed(1)})-${(area / 2).toFixed(2)};vec2 e=c-eye.xz;float d=length(e);vec2 s=vec2(-e.y,e.x)/max(d,.01);float y=.5-position.y;vec3 q=vec3(c.x+y*4.,${top.toFixed(1)}-y*${tall.toFixed(1)},c.y+y*2.);q.xz+=s*position.x*at.z*(1.+y*.8);u=vec2(position.x*2.,y);a=smoothstep(${(area / 2).toFixed(2)},${(area / 4).toFixed(2)},d)*smoothstep(2.,8.,d)*(.55+.45*sin(t*.6+at.w));gl_Position=projectionMatrix*viewMatrix*vec4(q,1.);}`, fragmentShader: 'uniform float k;varying vec2 u;varying float a;void main(){float s=(1.-u.x*u.x)*(1.-u.x*u.x)*pow(1.-u.y,1.4);gl_FragColor=vec4(vec3(.55,.9,.85)*s*a*k*.2,1.);}' }));
  m.frustumCulled = false; m.renderOrder = 3; m.look = (eye, k = 1) => { m.material.uniforms.eye.value.copy(eye); m.material.uniforms.k.value = k; m.visible = k > 0.02; }; return m;
}
