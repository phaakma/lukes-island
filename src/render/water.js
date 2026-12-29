// The sea, and one moving-water mesh for the stream, waterfall and pool.
import * as THREE from 'three';
import { FALLS } from '../world/layout.js';
import { X, Z } from '../world/world.js';

export function makeSea(sky) {
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(9000, 9000).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
    transparent: true, uniforms: { t: { value: 0 }, sky: { value: new THREE.Color(sky) }, far: { value: 3200 } },
    vertexShader: 'varying vec3 w;void main(){w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}',
    fragmentShader: `uniform float t,far;uniform vec3 sky;varying vec3 w;
    float n(vec2 p){return sin(p.x+t)*sin(p.y*1.3-t*.7)+.5*sin(p.x*2.1-p.y*1.7+t*1.3)+.25*sin(p.x*4.3+p.y*3.9-t*2.);}
    void main(){vec3 v=cameraPosition-w;float d=length(v);v/=d;float k=1./(1.+d*.012);vec2 p=w.xz*.35;
    vec3 N=normalize(vec3((n(p+vec2(.1,0.))-n(p))*k*1.4,1.,(n(p+vec2(0.,.1))-n(p))*k*1.4));
    float f=pow(1.-max(dot(N,v),0.),4.);vec3 c=mix(vec3(.05,.27,.34),sky,clamp(f,0.,.85));
    c+=pow(max(dot(reflect(-v,N),normalize(vec3(-.5,.75,.35))),0.),90.)*.6;
    gl_FragColor=vec4(mix(c,sky,smoothstep(400.,far,d)),mix(.82,1.,f));
    #include <colorspace_fragment>
    }` }));
  sea.renderOrder = 1;
  return sea;
}

export function makeFalls(w) {
  const pos = [], uv = [], foam = [], idx = [];
  // A ribbon through rows of [x, y, z, half width, foam]; `flow` is the distance the water has run.
  const ribbon = rows => {
    let flow = 0;
    rows.forEach(([x, y, z, half, white], i) => {
      const b = pos.length / 3, q = rows[i - 1]; if (q) flow += Math.hypot(x - q[0], y - q[1], z - q[2]);
      pos.push(x - half, y, z, x + half, y, z); uv.push(-half, flow, half, flow); foam.push(white, white);
      if (i) idx.push(b - 2, b, b - 1, b - 1, b, b + 1);
    });
  };
  const fx = X(FALLS.x), top = FALLS.top - 0.25, lip = Z(FALLS.lip), level = w.waters[0].level;
  ribbon([[fx, top, Z(222), 2, 0.1], [fx, top, Z(232), 3, 0.15], [fx, top, lip - 3, 4, 0.2], [fx, top, lip - 0.2, 4.3, 0.45]]);
  const sheet = []; for (let i = 0; i <= 10; i++) { const t = i / 10; sheet.push([fx, top - (top - level + 0.3) * t * t * 0.55 - (top - level + 0.3) * t * 0.45, lip - 0.2 + 1.9 * Math.sqrt(t), 4.3 + t * 0.5, 0.6 + t * 0.3]); }
  ribbon(sheet);
  ribbon(w.stream.map(([x, y, z, half], i, s) => { const a = s[Math.max(0, i - 1)], b = s[Math.min(s.length - 1, i + 1)]; return [x, y, z, half, Math.min(0.85, Math.max(0, (a[1] - b[1]) / (b[2] - a[2]) - 0.25) * 0.9)]; }));
  { // pool, foaming where the falls land
    const p = w.waters[0], c = pos.length / 3, N = 28;
    pos.push(p.x, p.level, p.z); uv.push(0, 0); foam.push(0.12);
    for (const r of [p.r * 0.55, p.r]) for (let i = 0; i < N; i++) {
      const a = i / N * Math.PI * 2, x = p.x + Math.cos(a) * r, z = p.z + Math.sin(a) * r;
      pos.push(x, p.level, z); uv.push(x, z * 0.3); foam.push(Math.max(0.05, 0.9 - Math.hypot(x - fx, (z - lip - 2) * 1.6) / 9));
    }
    for (let i = 0; i < N; i++) { const j = (i + 1) % N, a = c + 1 + i, b = c + 1 + j; idx.push(c, b, a, a, b, b + N, a, b + N, a + N); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('foam', new THREE.Float32BufferAttribute(foam, 1)); g.setIndex(idx);
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({
    side: THREE.DoubleSide, transparent: true, uniforms: { t: { value: 0 }, sky: { value: new THREE.Color(0xc4dde4) } },
    vertexShader: 'attribute float foam;varying vec2 u;varying float k,d;void main(){u=uv;k=foam;vec4 v=modelViewMatrix*vec4(position,1.);d=-v.z;gl_Position=projectionMatrix*v;}',
    fragmentShader: `uniform float t;uniform vec3 sky;varying vec2 u;varying float k,d;
    float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}
    float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
    void main(){float s=mix(1.2,9.,k);float a=n(vec2(u.x*1.6,u.y*.35-t*s*.35)),b=n(vec2(u.x*4.,u.y*.8-t*s*.8));
    float w=smoothstep(.95-k*.85,1.15-k*.6,a*.65+b*.45);vec3 c=mix(vec3(.12,.40,.45),vec3(.95,.98,1.),w);
    gl_FragColor=vec4(mix(c,sky,smoothstep(400.,3200.,d)),mix(.8,.97,w));
    #include <colorspace_fragment>
    }` }));
  m.renderOrder = 2;
  return m;
}
