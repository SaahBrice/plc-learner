import * as THREE from 'three';
import { box, cyl, mat } from './kit';

/** Four-metre hatchback in decimetres, facing local +X. */
export function vehicle(color: string) {
  const g = new THREE.Group();
  const paint = mat(color, 0.26, 0.38);
  const glass = mat('#243542', 0.12, 0.4);
  const rubber = mat('#191d21', 0.86);
  const rim = mat('#bec6ca', 0.35, 0.72);
  const brake = new THREE.MeshStandardMaterial({ color: '#990e12', emissive: '#ff1911' });
  const profile = (points: number[][], width: number, material: THREE.Material) => {
    const shape = new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y)));
    const geo = new THREE.ExtrudeGeometry(shape, { depth: width, bevelSegments: 3, bevelThickness: 0.65, bevelSize: 0.55 });
    geo.translate(0, 0, -width / 2);
    g.add(new THREE.Mesh(geo, material));
  };
  profile([[-19, 3.2], [-19, 9.2], [-15, 10.1], [10, 9.5], [18, 8.4], [19, 7], [19, 3.2]], 16.3, paint);
  profile([[-17, 9.8], [-11.5, 14.8], [2, 14.8], [10, 9.3]], 14.6, glass);
  g.add(box(14.8, 1, 15.4, paint, [-4.7, 15.3, 0]));
  g.add(box(0.5, 2.2, 8, rubber, [19.55, 5, 0]));
  const wheels: THREE.Group[] = [];
  for (const side of [-1, 1]) {
    g.add(box(1.1, 5, 0.4, rubber, [-4, 12.2, side * 8]));
    g.add(box(1.5, 1, 2, paint, [7, 10, side * 9]));
    g.add(box(0.65, 1.4, 3.8, mat('#fff8d8', 0.2), [19.38, 6.9, side * 5.9]));
    g.add(box(0.6, 2, 3.6, brake, [-19.45, 7.6, side * 6]));
    for (const x of [-12, 12]) {
      const wheel = new THREE.Group();
      wheel.position.set(x, 3.25, side * 8.05);
      wheel.add(cyl(3.25, 2.35, rubber, 'z'));
      wheel.add(cyl(2.12, 2.4, rim, 'z'));
      for (let i = 0; i < 3; i++) {
        const spoke = box(3.6, 0.43, 0.1, glass, [0, 0, side * 1.23], false);
        spoke.rotation.z = i * Math.PI / 3;
        wheel.add(spoke);
      }
      wheels.push(wheel);
      g.add(wheel);
    }
  }
  return {
    g,
    roll(distance: number, braking: boolean) {
      for (const wheel of wheels) wheel.rotation.z -= distance / 3.25;
      brake.emissiveIntensity = braking ? 1 : 0.04;
    },
  };
}
