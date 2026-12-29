import * as THREE from 'three';
import { blockGeometry, merge, paint } from './geometry.js';

const cone = (r, h, y, c) => paint(new THREE.ConeGeometry(r, h, 7, 1, true).translate(0, y, 0), c);
const treeGeometry = merge([paint(new THREE.CylinderGeometry(0.2, 0.32, 2, 5, 1, true).translate(0, 1, 0), 0x6f5a45),
  cone(2.3, 3.2, 3.2, 0x4f7a4c), cone(1.8, 2.8, 4.9, 0x5a8753), cone(1.2, 2.4, 6.5, 0x68955b)]);
const rockGeometry = paint(new THREE.IcosahedronGeometry(1, 0), 0x958f83);

export function addScenery(root, w, trees = 2300, rocks = 700) {
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), CHUNK = 170;
  const put = (list, geo, tall) => {
    const chunks = {};
    for (const t of list) (chunks[Math.floor(t[0] / CHUNK) + ',' + Math.floor(t[2] / CHUNK)] ||= []).push(t);
    for (const l of Object.values(chunks)) {
      const m = new THREE.InstancedMesh(geo, mat, l.length);
      l.forEach((t, i) => m.setMatrixAt(i, M.compose(new THREE.Vector3(t[0], t[1] - 0.2, t[2]), Q.setFromAxisAngle(up, t[4]), new THREE.Vector3(t[3], t[3] * tall, t[3]))));
      m.castShadow = m.receiveShadow = true; m.computeBoundingSphere(); root.add(m);
    }
  };
  put(w.scatter(trees, 7, 10, true), treeGeometry, 1.05); put(w.scatter(rocks, 99, 3, false), rockGeometry, 0.7);
  const blocks = new THREE.Mesh(merge(w.boxes.map(blockGeometry)), mat);
  blocks.castShadow = blocks.receiveShadow = true; root.add(blocks);
}
