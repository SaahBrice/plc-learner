import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

/** Soft overhead reflections on metal, with one shadow-casting light across the equipment. */
export function lightPlant(scene: THREE.Scene, renderer: THREE.WebGLRenderer) {
  const room = new RoomEnvironment();
  const generator = new THREE.PMREMGenerator(renderer);
  const reflections = generator.fromScene(room, 0.04);
  generator.dispose();
  room.dispose();
  renderer.toneMapping = THREE.NeutralToneMapping;
  scene.environment = reflections.texture;
  scene.environmentIntensity = 0.38;
  scene.background = new THREE.Color('#e3e8ec');
  scene.fog = new THREE.Fog(scene.background, 850, 1700);
  scene.add(new THREE.HemisphereLight(0xf4f8ff, 0xc3b9ab, 0.56));

  const key = new THREE.DirectionalLight(0xfff6e8, 1.65);
  const bounds = new THREE.Box3();
  scene.updateMatrixWorld();
  scene.traverse(o => {
    if (!(o instanceof THREE.Mesh) || o.userData.floor) return;
    const material = Array.isArray(o.material) ? o.material[0] : o.material;
    if (material.transparent || material.isMeshBasicMaterial) return;
    o.receiveShadow = true;
    if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
    if (o.geometry.boundingSphere.radius < 0.8) return;
    o.castShadow = true;
    bounds.expandByObject(o);
  });
  const center = bounds.getCenter(new THREE.Vector3());
  const radius = bounds.getSize(new THREE.Vector3()).length() * 0.55;
  key.target.position.copy(center);
  key.position.set(-0.65, 1.35, 1).setLength(radius * 2).add(center);
  key.castShadow = true;
  Object.assign(key.shadow.camera, { left: -radius, right: radius, top: radius, bottom: -radius, near: 1, far: radius * 4 });
  key.shadow.camera.updateProjectionMatrix();
  key.shadow.mapSize.setScalar(renderer.domElement.clientWidth < 750 ? 1024 : 2048);
  key.shadow.normalBias = radius / 1400;
  key.shadow.bias = -0.00006;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  scene.add(key, key.target);
  return () => {
    reflections.dispose();
    key.shadow.dispose();
  };
}
