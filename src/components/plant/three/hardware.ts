import * as THREE from 'three';
import { box, cyl, mat } from './kit';
import type { V3 } from './parts3d';

export function fasteners(parent: THREE.Object3D, at: V3[], r = 0.6, axis: 'x' | 'y' | 'z' = 'z') {
  const heads = new THREE.InstancedMesh(new THREE.CylinderGeometry(r, r, r * 0.68, 6), mat('#adb4bc', 0.29, 0.78), at.length);
  const washers = new THREE.InstancedMesh(new THREE.CylinderGeometry(r * 1.3, r * 1.3, r * 0.2, 20), mat('#59626c', 0.4, 0.6), at.length);
  const pose = new THREE.Object3D();
  if (axis === 'z') pose.rotation.x = Math.PI / 2;
  if (axis === 'x') pose.rotation.z = -Math.PI / 2;
  at.forEach((point, i) => {
    pose.position.set(...point);
    pose.updateMatrix();
    washers.setMatrixAt(i, pose.matrix);
    pose.position[axis] += r * 0.4;
    pose.updateMatrix();
    heads.setMatrixAt(i, pose.matrix);
  });
  parent.add(heads, washers);
}

export function flange(parent: THREE.Object3D, [x, y, z]: V3, radius: number, axis: 'x' | 'y') {
  const ring = mat('#929da5', 0.34, 0.72);
  for (const sign of [-1, 1]) {
    const at: V3 = [x, y, z];
    at[axis === 'x' ? 0 : 1] += sign * 0.78;
    parent.add(cyl(radius, 1.4, ring, axis, at));
  }
  parent.add(cyl(radius * 0.91, 0.2, mat('#242c32'), axis, [x, y, z]));
  fasteners(parent, Array.from({ length: 8 }, (_, i) => {
    const a = i * Math.PI / 4;
    const u = radius * 0.8 * Math.cos(a);
    return [x + (axis === 'x' ? 1.48 : u), y + (axis === 'x' ? u : 1.48), z + radius * 0.8 * Math.sin(a)];
  }), radius * 0.09, axis);
}

export function coolingFins(parent: THREE.Object3D, [x, y, z]: V3, length: number, radius: number, paint: THREE.Material) {
  const fins = new THREE.InstancedMesh(new THREE.BoxGeometry(length, radius * 0.055, radius * 0.15), paint, 24);
  const pose = new THREE.Object3D();
  for (let i = 0; i < fins.count; i++) {
    const a = i * Math.PI / 12;
    pose.position.set(x, y + Math.sin(a) * radius * 1.05, z + Math.cos(a) * radius * 1.05);
    pose.rotation.x = -a;
    pose.updateMatrix();
    fins.setMatrixAt(i, pose.matrix);
  }
  parent.add(fins);
}

export function cabinetTrim(parent: THREE.Object3D, width: number) {
  const seal = mat('#44494b', 0.86);
  const zinc = mat('#bdc4c6', 0.34, 0.72);
  for (const sign of [-1, 1]) {
    parent.add(box(width, 0.42, 0.32, seal, [0, sign * 37.4, 12]));
    parent.add(box(0.42, 75, 0.32, seal, [sign * (width / 2 - 0.6), 0, 12]));
    parent.add(cyl(0.84, 6, zinc, 'y', [-width / 2, sign * 25, 12]));
    for (const y of [16.5, -12]) parent.add(box(width - 14, 0.25, 0.6, zinc, [0, y + sign * 1.6, -9]));
  }
  fasteners(parent, [-1, 1].flatMap(s => [[s * (width / 2 - 3), 35, -10], [s * (width / 2 - 3), -35, -10]] as V3[]));
}
