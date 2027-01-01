// The Golden look: low, warm afternoon sun, always the same time of day. Every colour of the scenery is here.
import * as THREE from 'three';

export const GOLDEN = {
  skyTop: 0x5f9cc6, horizon: 0xf5dfc0, fog: [260, 2600],
  sunDir: new THREE.Vector3(0.62, 0.46, 0.6).normalize(), sun: [0xffd29a, 3.2], hemi: [0xd6dcf2, 0xb8976f, 1.5],
  sea: { shallow: 0x8fcdb4, middle: 0x3f97a0, deep: 0x23607c },
  land: { bed: 0xd8bf8c, deepbed: 0x5f7f7a, wet: 0xb8956a, sand: 0xecd0a0, grass: 0x9fa550, meadow: 0x7f9446, high: 0x8f9358, rock: 0xa08d7b, cliff: 0x84705f, peak: 0xcdbfae, track: 0xc6a071, tar: 0x7d766e },
  tree: { dark: 0x2c4f3a, light: 0x7f9a4d, trunk: 0x6b4a35 }, stone: 0xa3917f, straw: 0xd8cf7c,
};
// The far islands are of the same family, each with its own light. `zones` colours are painted by land.js where the layout asks for them.
export const LOOKS = {
  west: { ...GOLDEN, // late sun over ash and dry grass
    skyTop: 0x6b93bd, horizon: 0xf8d2a6, sunDir: new THREE.Vector3(-0.72, 0.36, 0.5).normalize(), sun: [0xffc182, 3.3], hemi: [0xd8d0ea, 0xb58a62, 1.45],
    land: { ...GOLDEN.land, grass: 0xaca24f, meadow: 0x8c9446, high: 0x9a8f58 }, tree: { dark: 0x35503a, light: 0x8d9a4b, trunk: 0x6b4a35 },
    zones: { ash: 0x4d4542, cinder: 0x6e4a3e, scorch: 0xb07f50, burnt: 0x86593a, bare: 0xa38f7c, top: 0xe6dccb, dry: 0xdcc795, dust: 0xc4a673 } },
  north: { ...GOLDEN, // a clear, cool morning
    skyTop: 0x4c93c8, horizon: 0xe4e6da, sunDir: new THREE.Vector3(0.6, 0.56, 0.5).normalize(), sun: [0xffe6c4, 3.0], hemi: [0xd2e4f6, 0x8f9a78, 1.6], cool: true,
    sea: { shallow: 0x84c4b4, middle: 0x378c9c, deep: 0x1e5674 }, land: { ...GOLDEN.land, sand: 0xe2d0aa, wet: 0xa8906e, grass: 0x84a04c, meadow: 0x638a44, high: 0x7c9358, rock: 0x969084, cliff: 0x787268, track: 0xb59a72 },
    tree: { dark: 0x3c7259, light: 0x74a358, trunk: 0x7a5a45 }, stone: 0x99968a, straw: 0xbccb74,
    zones: { floor: 0x4f5a32, needle: 0x6b5637, moss: 0x5f8f3e, slab: 0x8d8c82 } },
  glass: { ...GOLDEN, // high, bright sun and a green-blue sea, so that the glass shines
    skyTop: 0x58a5cf, horizon: 0xf2ead2, sunDir: new THREE.Vector3(0.5, 0.6, 0.62).normalize(), sun: [0xffe2b6, 3.1], hemi: [0xd8ecf4, 0xa9a078, 1.6],
    sea: { shallow: 0x94dcc6, middle: 0x3ba3a6, deep: 0x1f6a82 }, land: { ...GOLDEN.land, sand: 0xf0dcb0, grass: 0x93ae54, meadow: 0x6f9a4c, high: 0x8aa05c, track: 0xcdb083 },
    tree: { dark: 0x35694a, light: 0x8cb05a, trunk: 0x7a5840 }, straw: 0xcfd880,
    zones: { leaves: 0x6f7a3c, litter: 0x8a7444, tiles: 0xd9cfb4, tiles2: 0x8fb0a4, oil: 0x6a5d4c, rust: 0x8d5f3e, lush: 0x4f8a3a } },
};
// Smooth random patches, for shaders. JavaScript's own version is in world/maths.js.
export const NOISE = `
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}`;
