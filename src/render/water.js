// The sea, and one moving-water mesh for the stream, waterfall and pool.
import * as THREE from 'three';
import { FALLS } from '../world/layout.js';
import { CELL } from '../world/terrain.js';
import { X, Z } from '../world/world.js';
import { GOLDEN, NOISE } from './golden.js';

// How deep the sea is everywhere round both islands, as a picture the shader can read. It gives the shallows and foam.
const SIZE = 512, STEP = 2.1;
function depthPicture(w, X0, Z0) {
  const d = new Uint16Array(SIZE * SIZE);
  for (let j = 0; j < SIZE; j++) for (let i = 0; i < SIZE; i++) d[j * SIZE + i] = THREE.DataUtils.toHalfFloat(Math.max(-9, Math.min(4, w.ground(X0 + (i + 0.5) * STEP, Z0 + (j + 0.5) * STEP))));
  const t = new THREE.DataTexture(d, SIZE, SIZE, THREE.RedFormat, THREE.HalfFloatType); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true;
  return t;
}
export function makeSea(w, look = GOLDEN) {
  // The corner of the picture, in whole metres: the shader has it as a number. A far island is in the middle of its own.
  const g = w.main, middle = (a, n) => Math.round(a + n * CELL / 2 - SIZE * STEP / 2), X0 = w.outdoor ? middle(X(g.x0), g.nx) : -400, Z0 = w.outdoor ? middle(Z(g.y0), g.ny) : -525;
  const uniforms = { t: { value: 0 }, floor_: { value: depthPicture(w, X0, Z0) }, sun: { value: look.sunDir }, far: { value: new THREE.Vector2(...look.fog) }, sky: { value: new THREE.Color(look.horizon) } };
  for (const k in look.sea) uniforms[k] = { value: new THREE.Color(look.sea[k]) };
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(9000, 9000).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
    transparent: true, uniforms,
    vertexShader: 'varying vec3 w;void main(){w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}',
    fragmentShader: `precision highp float;uniform float t;uniform vec2 far;uniform sampler2D floor_;uniform vec3 sun,shallow,middle,deep,sky;varying vec3 w;${NOISE}
    float depth(vec2 p){vec2 q=(p-vec2(${X0}.,${Z0}.))/${(SIZE * STEP).toFixed(1)};vec2 o=step(abs(q-.5),vec2(.499));return -mix(-9.,texture2D(floor_,q).r,o.x*o.y);}
    float ripple(vec2 q){return vn(q+vec2(t*.35,t*.2))+vn(q*2.1-vec2(t*.4,t*.55)+9.)*.5+vn(q*4.7+vec2(-t*.7,t*.5))*.22;}
    void main(){vec3 v=cameraPosition-w;float dist=length(v),here=depth(w.xz),k=1./(1.+dist*.018),e=.12;v/=dist;vec2 p=w.xz*.55;
    float r=ripple(p);vec2 g=vec2(ripple(p+vec2(e,0.))-r,ripple(p+vec2(0.,e))-r)/e;vec3 N=normalize(vec3(-g.x*.2*k,1.,-g.y*.2*k));
    float d=max(here,0.),fr=pow(1.-max(dot(N,v),0.),3.6);
    vec3 col=mix(shallow,middle,smoothstep(0.,1.9,d));col=mix(col,deep,smoothstep(1.4,8.,d));
    col=mix(col,mix(sky,vec3(.62,.74,.8),.45),clamp(fr*.9,0.,.72));
    col+=vec3(1.,.82,.55)*pow(max(dot(reflect(-v,N),sun),0.),140.)*1.3;
    // Foam slides up and down the sand, with a thinner line behind it.
    float lap=.16+.12*sin(t*.55+vn(w.xz*.12)*5.),n=vn(w.xz*1.6+t*.1)*.6+vn(w.xz*4.2-t*.15)*.4;
    float foam=smoothstep(lap+.1,lap-.08,here+(n-.5)*.2)*.9;foam+=smoothstep(.16,0.,abs(here-lap*2.2-.35))*smoothstep(.5,.75,n)*.55;
    // Clear by how much water the line of sight passes through, so low angles never show the edge of the sea floor.
    float alpha=mix(.22,1.,1.-exp(-d/max(v.y,.03)*.5)),haze=smoothstep(far.x,far.y,dist);
    col=mix(col,vec3(1.,.97,.91),clamp(foam,0.,1.));alpha=max(alpha,foam);
    gl_FragColor=vec4(mix(col,sky,haze),max(alpha,haze));
    #include <colorspace_fragment>
    }` }));
  sea.renderOrder = 1; sea.frustumCulled = false;
  return sea;
}

export function makeFalls(w, look = GOLDEN) { // the main island's, or a far island's lake with its waterfall
  const pos = [], uv = [], foam = [], idx = [];
  // A ribbon through rows of [x, y, z, half width, foam]; `flow` is how many seconds the water has run, faster where it is white.
  // The picture then slides along by the clock alone. With a speed that changes along the ribbon in the shader, the water would soon seem to run uphill.
  const ribbon = rows => {
    let flow = 0;
    rows.forEach(([x, y, z, half, white], i) => {
      const b = pos.length / 3, q = rows[i - 1]; if (q) flow += Math.hypot(x - q[0], y - q[1], z - q[2]) / (2.5 + 5.5 * (white + q[4]) / 2);
      pos.push(x - half, y, z, x + half, y, z); uv.push(-half, flow, half, flow); foam.push(white, white);
      if (i) idx.push(b - 2, b, b - 1, b - 1, b, b + 1);
    });
  };
  const far = w.falls, fx = far ? far.x : X(FALLS.x), top = far ? far.top : FALLS.top - 0.25, lip = far ? far.lip : Z(FALLS.lip), level = w.waters[0].level, wide = far ? far.half : 4.3;
  ribbon(far ? [[fx, top - 0.02, far.z0 - 1, wide * 0.5, 0.1], [fx, top, far.z0 + 1.5, wide * 0.85, 0.2], [fx, top, lip - 0.2, wide, 0.45]] : [[fx, top, Z(222), 2, 0.1], [fx, top, Z(232), 3, 0.15], [fx, top, lip - 3, 4, 0.2], [fx, top, lip - 0.2, 4.3, 0.45]]);
  const sheet = []; for (let i = 0; i <= 10; i++) { const t = i / 10; sheet.push([fx, top - (top - level + 0.3) * t * t * 0.55 - (top - level + 0.3) * t * 0.45, lip - 0.2 + 1.9 * Math.sqrt(t), wide + t * 0.5, 0.6 + t * 0.3]); }
  ribbon(sheet);
  if (w.stream.length) ribbon(w.stream.map(([x, y, z, half], i, s) => { const a = s[Math.max(0, i - 1)], b = s[Math.min(s.length - 1, i + 1)]; return [x, y, z, half, Math.min(0.85, Math.max(0, (a[1] - b[1]) / (b[2] - a[2]) - 0.25) * 0.9)]; }));
  { // pool, foaming where the falls land
    const p = w.waters[0], c = pos.length / 3, N = far ? 48 : 28, rings = far ? [0.15, 0.3, 0.45, 0.6, 0.72, 0.82, 0.9, 1] : [0.55, 1];
    pos.push(p.x, p.level, p.z); uv.push(p.x, p.z * 0.4); foam.push(0.12);
    for (const r of rings.map(q => p.r * q)) for (let i = 0; i < N; i++) {
      const a = i / N * Math.PI * 2, x = p.x + Math.cos(a) * r, z = p.z + Math.sin(a) * r;
      pos.push(x, p.level, z); uv.push(x, z * 0.4); foam.push(Math.max(0.05, 0.9 - Math.hypot(x - fx, (z - lip - 2) * 1.6) / 9));
    }
    for (let i = 0; i < N; i++) { const j = (i + 1) % N, a = c + 1 + i, b = c + 1 + j; idx.push(c, b, a); for (let k = 0; k < rings.length - 1; k++) idx.push(a + k * N, b + k * N, b + k * N + N, a + k * N, b + k * N + N, a + k * N + N); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('foam', new THREE.Float32BufferAttribute(foam, 1)); g.setIndex(idx);
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({
    side: THREE.DoubleSide, transparent: true, uniforms: { t: { value: 0 }, sky: { value: new THREE.Color(look.horizon) } },
    vertexShader: 'attribute float foam;varying vec2 u;varying float k,d;void main(){u=uv;k=foam;vec4 v=modelViewMatrix*vec4(position,1.);d=-v.z;gl_Position=projectionMatrix*v;}',
    fragmentShader: `uniform float t;uniform vec3 sky;varying vec2 u;varying float k,d;
    float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}
    float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
    void main(){float a=n(vec2(u.x*1.6,(u.y-t)*2.2)),b=n(vec2(u.x*4.,(u.y-t)*5.));
    float w=smoothstep(.95-k*.85,1.15-k*.6,a*.65+b*.45);vec3 c=mix(vec3(.12,.40,.45),vec3(1.,.97,.91),w);
    gl_FragColor=vec4(mix(c,sky,smoothstep(${look.fog.map(v => v.toFixed(1))},d)),mix(.8,.97,w));
    #include <colorspace_fragment>
    }` }));
  m.renderOrder = 2;
  return m;
}
