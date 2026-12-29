// The Golden look: low, warm afternoon sun, always the same time of day. Every colour of the scenery is here.
import * as THREE from 'three';

export const GOLDEN = {
  skyTop: 0x5f9cc6, horizon: 0xf5dfc0, fog: [260, 2600],
  sunDir: new THREE.Vector3(0.62, 0.46, 0.6).normalize(), sun: [0xffd29a, 3.2], hemi: [0xd6dcf2, 0xb8976f, 1.5],
  sea: { shallow: 0x8fcdb4, middle: 0x3f97a0, deep: 0x23607c },
  land: { bed: 0xd8bf8c, deepbed: 0x5f7f7a, wet: 0xb8956a, sand: 0xecd0a0, grass: 0x9fa550, meadow: 0x7f9446, high: 0x8f9358, rock: 0xa08d7b, cliff: 0x84705f, peak: 0xcdbfae, track: 0xc6a071, tar: 0x7d766e },
  tree: { dark: 0x2c4f3a, light: 0x7f9a4d, trunk: 0x6b4a35 }, stone: 0xa3917f, straw: 0xd8cf7c,
};
// Smooth random patches, for shaders. JavaScript's own version is in world/maths.js.
export const NOISE = `
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}`;
