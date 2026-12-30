// Luke's Plane, made in code. Nose towards -z, so the left wing is on the -x side. The floats rest on y = 0.
// The five missing Plane Parts are separate meshes, hidden until they are fitted.
import * as THREE from 'three';
import { box, loft, merge, skin, tube } from './geometry.js';

const LUKES = { YELLOW: 0xf0b02e, RED: 0xb8352a, GREY: 0xb9bdb8, DARK: 0x2e2c2b, METAL: 0x7d8284, WOOD: 0x8a5f3a, PATCH: 0xcf9a35 };

const SIDES = 20; // round enough to look smooth

// Every shape of the plane in a set of colours: the main body, and the five parts that can be missing.
export function planePieces(colours = {}) {
  const { YELLOW, RED, GREY, DARK, METAL, WOOD, PATCH } = { ...LUKES, ...colours };
  const wing = (s, x0, x1, tip) => { // s = -1 left, 1 right
    const row = (x, scale, y) => [[-1.1, 0], [-0.95, 0.15], [-0.45, 0.2], [0.2, 0.12], [0.8, 0], [0.2, -0.07], [-0.6, -0.1], [-1, -0.08]].map(([z, h]) => [s * x, y + h * (0.4 + scale * 0.6), -0.15 + (z + 0.15) * scale]);
    const rows = tip ? [row(x0, 1, 3.3), row(4.9, 0.94, 3.42), row(5.9, 0.72, 3.47), row(x1, 0.4, 3.49)] : [row(x0, 1, 3.3), row(x1, 1, 3.3)];
    return skin(s > 0 ? rows : rows.map(r => [...r].reverse()), YELLOW, [true, true], tip ? YELLOW : DARK);
  };
  const band = (s) => [box(0.75, 0.32, 1.72, s * 4.4, 3.44, -0.27, RED, 0, 0, s * 0.028)];
  const main = [
    // nose section, cabin and tail
    loft([[-2, 1.9, 0.6, 0.62], [-1.6, 1.9, 0.67, 0.65], [-0.9, 1.9, 0.72, 0.65]], SIDES, YELLOW, { capCol: DARK }),
    loft([[1.5, 2.22, 0.72, 0.98], [2.4, 2.25, 0.6, 0.78], [3.8, 2.38, 0.36, 0.48], [5.3, 2.52, 0.14, 0.24]], SIDES, YELLOW),
    loft([[3.2, 2.33, 0.465, 0.2], [3.9, 2.39, 0.37, 0.17]], SIDES, RED),
    box(1.44, 0.08, 2.4, 0, 1.29, 0.3, YELLOW), box(1.44, 0.1, 2.3, 0, 3.17, 0.35, YELLOW),
    box(0.06, 1.2, 2.4, 0.7, 1.9, 0.3, YELLOW), box(0.06, 0.12, 2.4, 0.7, 3.1, 0.3, YELLOW), ...[-0.85, 0.3, 1.45].map(z => box(0.07, 0.7, 0.1, 0.7, 2.8, z, YELLOW)),
    box(0.06, 1.9, 0.18, -0.7, 2.2, -0.81, YELLOW), box(0.06, 1.2, 1.15, -0.7, 1.9, 0.93, YELLOW), box(0.06, 0.12, 2.4, -0.7, 3.1, 0.3, YELLOW), box(0.07, 0.7, 0.1, -0.7, 2.8, 0.4, YELLOW), box(0.07, 0.7, 0.1, -0.7, 2.8, 1.45, YELLOW),
    // windscreen posts, dashboard, seats
    ...[-0.66, 0, 0.66].map(x => tube([x, 2.52, -1.35], [x, 3.16, -0.82], 0.035, YELLOW)), box(1.3, 0.4, 0.12, 0, 2.3, -0.85, DARK),
    ...[-0.33, 0.33].flatMap(x => [box(0.5, 0.14, 0.5, x, 1.75, 0.1, WOOD), box(0.5, 0.75, 0.12, x, 2.12, 0.38, WOOD, 0.15), tube([x, 2.2, -0.75], [x, 2.25, -0.5], 0.03, METAL), box(0.34, 0.05, 0.05, x, 2.27, -0.48, METAL)]),
    // right wing, centre section, torn left stub with bare spars
    wing(1, 0.5, 6.4, true), ...band(1), wing(1, -0.95, 0.5, false),
    tube([-0.9, 3.33, -0.75], [-1.55, 3.36, -0.72], 0.05, METAL), tube([-0.9, 3.31, 0.05], [-1.3, 3.22, 0.12], 0.05, METAL), box(0.3, 0.03, 0.55, -1.05, 3.45, -0.5, YELLOW, 0.1, 0.3, 0.5), box(0.22, 0.03, 0.4, -1.02, 3.22, 0.25, PATCH, 0, -0.3, -0.5),
    tube([3.5, 3.34, -0.45], [0.72, 1.4, -0.35], 0.055, GREY), tube([-0.72, 1.4, -0.35], [-1.35, 1.75, -0.38], 0.055, GREY),
    // tail
    skin([[-1.75, 0.02], [-0.1, 0.05], [0.1, 0.05], [1.75, 0.02]].map(([x, h]) => { const k = Math.abs(x) > 1 ? 0.7 : 1; return [[x, 2.62 + h, 5.3 - 1.05 * k], [x, 2.62 + h, 5.45], [x, 2.62 - h, 5.45], [x, 2.62 - h, 5.3 - 1.05 * k]]; }), YELLOW),
    skin([[2.5, 4.05, 5.35], [3.3, 4.65, 5.55], [3.95, 5, 5.6]].map(([y, a, b]) => [[-0.05, y, a], [-0.05, y, b], [0.05, y, b], [0.05, y, a]].reverse()), YELLOW),
    skin([[2.45, 5.37, 5.85], [3.35, 5.57, 6.15], [3.97, 5.62, 5.98]].map(([y, a, b]) => [[-0.045, y, a], [-0.045, y, b], [0.045, y, b], [0.045, y, a]].reverse()), RED),
    // floats and their struts
    ...[-1.35, 1.35].flatMap(x => [loft([[-3.55, 0.62, 0.05, 0.05], [-3.1, 0.52, 0.24, 0.2], [-2.2, 0.42, 0.36, 0.36], [0.4, 0.4, 0.38, 0.4], [0.45, 0.45, 0.37, 0.34], [2.4, 0.52, 0.27, 0.25], [3.4, 0.62, 0.08, 0.1]], SIDES, GREY, { x, power: 2.8 }),
      loft([[-2.95, 0.5, 0.29, 0.245], [-2.55, 0.46, 0.343, 0.32]], SIDES, RED, { x, power: 2.8 }),
      tube([x, 0.7, -1.6], [Math.sign(x) * 0.6, 1.4, -1.3], 0.05, GREY), tube([x, 0.7, 1], [Math.sign(x) * 0.65, 1.35, 0.9], 0.05, GREY), tube([x, 0.7, -1.6], [Math.sign(x) * 0.65, 1.35, 0.9], 0.035, GREY)]),
    tube([-1.35, 0.6, -1.6], [1.35, 0.6, -1.6], 0.045, GREY), tube([-1.35, 0.62, 1], [1.35, 0.62, 1], 0.045, GREY),
    // empty engine bay: mounts and loose pipes
    ...[[-0.42, 2.3], [0.42, 2.3], [-0.42, 1.5], [0.42, 1.5]].map(([x, y]) => tube([x, y, -2], [x * 0.75, 1.9 + (y - 1.9) * 0.6, -2.75], 0.035, METAL)),
    tube([-0.32, 2.14, -2.72], [0.32, 2.14, -2.72], 0.03, METAL), tube([-0.32, 1.66, -2.72], [0.32, 1.66, -2.72], 0.03, METAL),
    tube([0.1, 1.75, -2], [0.16, 1.3, -2.35], 0.035, DARK), tube([-0.15, 1.7, -2], [-0.22, 1.15, -2.2], 0.03, RED), box(0.3, 0.22, 0.16, 0.05, 2.1, -2.08, METAL),
    // repairs from earlier adventures
    box(0.02, 0.34, 0.42, -0.715, 1.75, 1.05, PATCH, 0.1), box(0.02, 0.26, 0.3, 0.74, 1.7, 0.9, PATCH, -0.12),
  ];
  const pieces = {
    'left wing': [wing(-1, 0.98, 6.4, true), ...band(-1), tube([-3.5, 3.34, -0.45], [-0.72, 1.4, -0.35], 0.06, GREY)],
    engine: [loft([[-3.75, 1.9, 0.36, 0.4], [-3.4, 1.9, 0.5, 0.54], [-2.7, 1.9, 0.59, 0.61], [-1.98, 1.9, 0.605, 0.625]], SIDES, YELLOW, { capCol: DARK }), ...[-1, 1].flatMap(s => [-3.1, -2.8, -2.5].map(z => tube([s * 0.52, 2.15, z], [s * 0.72, 2.05, z + 0.12], 0.05, METAL)))],
    propeller: [loft([[-4.2, 1.9, 0.03, 0.03], [-4.05, 1.9, 0.14, 0.14], [-3.76, 1.9, 0.2, 0.2]], SIDES, RED, { power: 2 }), ...[0, 1, 2].map(i => box(0.2, 1.3, 0.05, 0, 0.72, 0, DARK, 0, 0.35).rotateZ(i * Math.PI * 2 / 3).translate(0, 1.9, -3.92))],
    'cockpit door/window': [box(0.05, 1.12, 1.02, -0.73, 1.86, -0.18, RED), box(0.05, 0.08, 1.02, -0.73, 3.02, -0.18, RED), box(0.05, 0.62, 0.08, -0.73, 2.72, -0.65, RED), box(0.05, 0.62, 0.08, -0.73, 2.72, 0.29, RED), box(0.05, 0.05, 0.16, -0.78, 2.1, 0.2, METAL)],
    radiator: [loft([[-3.2, 1.18, 0.3, 0.18], [-2.5, 1.14, 0.34, 0.24], [-1.85, 1.24, 0.2, 0.1]], SIDES, METAL, { capCol: DARK })],
  };
  return { main, pieces };
}
export function makePlane(body, colours) {
  const glass = new THREE.MeshLambertMaterial({ color: 0x9fd0dc, transparent: true, opacity: 0.42, side: THREE.DoubleSide, depthWrite: false }), { main, pieces } = planePieces(colours);
  const group = new THREE.Group(), mesh = list => { const m = new THREE.Mesh(merge(list), body); m.castShadow = m.receiveShadow = true; group.add(m); return m; };
  mesh(main);
  const parts = Object.fromEntries(Object.entries(pieces).map(([name, list]) => { const m = mesh(list); m.name = name; m.visible = false; return [name, m]; }));
  const pane = q => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, 1, 2, 0, 2, 3].flatMap(i => q[i]), 3)); g.computeVertexNormals(); return g; };
  const flat = l => { const g = new THREE.BufferGeometry(); for (const k of ['position', 'normal']) g.setAttribute(k, new THREE.Float32BufferAttribute(l.flatMap(p => [...p.attributes[k].array]), 3)); return g; };
  const side = (x, a, b) => pane([[x, 2.48, a], [x, 2.48, b], [x, 3.06, b], [x, 3.06, a]]);
  const panes = (list, to) => { const m = new THREE.Mesh(flat(list), glass); m.renderOrder = 3; to.add(m); };
  panes([pane([[-0.66, 2.52, -1.35], [0.66, 2.52, -1.35], [0.66, 3.16, -0.82], [-0.66, 3.16, -0.82]]), side(0.7, -0.8, 0.26), side(0.7, 0.34, 1.4), side(-0.7, 0.44, 1.4)], group);
  panes([side(-0.73, -0.62, 0.26)], parts['cockpit door/window']);
  return { group, parts };
}
