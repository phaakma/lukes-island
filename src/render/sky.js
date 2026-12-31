// The sky with its sun and clouds, and the light that comes from them.
import * as THREE from 'three';
import { GOLDEN, NOISE } from './golden.js';

export function makeSky(look = GOLDEN) {
  const [lit, shaded, glow] = look.cool ? ['.98,.98,.96', '.82,.87,.92', '1.,.84,.6'] : ['1.,.93,.82', '1.,.8,.62', '1.,.72,.38'];
  const m = new THREE.Mesh(new THREE.SphereGeometry(3300, 32, 20), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false,
    uniforms: { t: { value: 0 }, top: { value: new THREE.Color(look.skyTop) }, low: { value: new THREE.Color(look.horizon) }, sun: { value: look.sunDir } },
    vertexShader: 'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `precision highp float;uniform float t;uniform vec3 top,low,sun;varying vec3 p;${NOISE}
    void main(){vec3 d=normalize(p);float s=max(dot(d,sun),0.);vec3 col=mix(low,top,pow(clamp(d.y*1.25,0.,1.),.75));
    vec2 q=d.xz/(max(d.y,0.)+.16)*1.1;mat2 R=mat2(.8,.6,-.6,.8)*2.05;q=q*vec2(.8,1.5)+t*.005;float n=0.,a=.5;for(int i=0;i<5;i++){n+=vn(q)*a;q=R*q+3.7;a*=.5;}
    col=mix(col,mix(vec3(${lit}),vec3(${shaded}),smoothstep(.55,.85,n)*.5),smoothstep(.48,.74,n)*smoothstep(.02,.22,d.y)*.75);
    col+=vec3(${glow})*(pow(s,900.)*1.2+pow(s,14.)*.22);gl_FragColor=vec4(col,1.);
    #include <colorspace_fragment>
    }` }));
  m.renderOrder = -1; m.frustumCulled = false;
  return m;
}
export function addLight(scene, look = GOLDEN) {
  scene.background = new THREE.Color(look.horizon); scene.fog = new THREE.Fog(look.horizon, ...look.fog);
  const sun = new THREE.DirectionalLight(...look.sun); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048); sun.shadow.radius = 3.5; sun.shadow.normalBias = 0.12; sun.shadow.bias = -0.0006;
  Object.assign(sun.shadow.camera, { left: -45, right: 45, top: 45, bottom: -45, near: 1, far: 220 });
  const hemi = new THREE.HemisphereLight(...look.hemi); scene.add(hemi, sun, sun.target);
  // Shadows are drawn round the player. The light moves in steps, or shadow edges would shimmer at every pace.
  const near = v => Math.round(v / 6) * 6;
  const move = p => { sun.target.position.set(near(p.x), near(p.y), near(p.z)); sun.position.copy(sun.target.position).addScaledVector(look.sunDir, 110); };
  return Object.assign(move, { sun, hemi });
}
