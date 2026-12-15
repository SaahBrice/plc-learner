import * as T from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { box, cyl, mat, canvasTex, plate, grain, disposeScene, tube } from '../plant/three/kit';
import type { Wiring } from '../../../content/bench';

type Point = [number, number, number];
export function buttonModel(canvas: HTMLCanvasElement, cut: boolean, numbered: boolean, door?: 'front' | 'back') {
  const renderer = new T.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio));
  const scene = new T.Scene();
  const camera = new T.OrthographicCamera(-40, 40, 25, -25, 1, 400);
  const controls = new OrbitControls(camera, canvas);
  controls.enablePan = false;
  controls.enableZoom = false;
  const dark = mat(0x20262b, 0.46),
    black = mat(0x101419, 0.58),
    resin = mat(0x41494d, 0.52),
    cap = mat(0x009858, 0.34),
    steel = mat(0xd7dce0, 0.28, 0.36),
    copper = mat(0xe69449, 0.32, 0.28),
    white = mat(0xefede2, 0.6);
  const travel = new T.Group();
  scene.add(travel);
  // Distances in mm. Positive X is travel into the panel.
  function ring(x: number, inner: number, outer: number, length: number, material: T.Material) {
    const shape = new T.Shape();
    shape.absarc(0, 0, outer, 0, Math.PI * 2, false);
    const hole = new T.Path();
    hole.absarc(0, 0, inner, 0, Math.PI * 2, true);
    shape.holes.push(hole);
    const geo = new T.ExtrudeGeometry(shape, {
      depth: length,
      bevelSize: 0.14,
      bevelThickness: 0.14,
      bevelSegments: 3,
      curveSegments: 56,
    });
    const mesh = new T.Mesh(geo, material);
    mesh.rotation.y = Math.PI / 2;
    mesh.position.x = x;
    scene.add(mesh);
  }
  ring(-26, 10.45, 14.4, 5.3, dark);
  ring(-26.3, 10.5, 11.3, 0.32, black);
  ring(-21, 10.4, 14.7, 0.8, black);
  ring(-20, 9.7, 10.8, 8.5, resin);
  ring(-18.5, 10.8, 13.2, 5.4, dark);
  for (let i = 0; i < 60; i++) {
    const a = (i * Math.PI) / 30;
    const rib = box(4.7, 1, 0.67, resin, [-15.8, 13.23 * Math.cos(a), 13.23 * Math.sin(a)]);
    rib.rotation.x = a;
    scene.add(rib);
  }
  travel.add(
    cyl(10.1, 4, cap, 'x', [-24.6, 0, 0], 96),

    cyl(8.9, 10, dark, 'x', [-18, 0, 0]),
    cyl(3.2, 10, white, 'x', [-9, 0, 0]),
    box(2, 18, 4, white, [-3, 0, 0]),
  );
  scene.add(box(5, 31, 16, dark, [-8.5, 0, 0]), box(2, 32, 17, resin, [-10, 0, 0]));
  for (const s of [-1, 1]) {
    scene.add(box(5, 2.1, 10, black, [-7.6, 15.4 * s, 0]), box(3, 1, 6, steel, [-7.6, 16.3 * s, 0]));
  }
  const lens = new T.Mesh(new T.SphereGeometry(10, 64, 32), cap);
  lens.scale.x = 0.85 / 10;
  lens.position.x = -26.4;
  travel.add(lens);
  const springs: T.Mesh[] = [];
  for (const side of [1, -1]) {
    const y = side * 8;
    const tint = side === 1 ? '#00865c' : '#bf3733';
    const plastic = mat(tint, 0.48);
    scene.add(box(31, 15.7, 5, dark, [10, y, -5.5]), box(11, 15.7, 16, resin, [20, y, 0]));
    for (const s of [-1, 1]) {
      scene.add(box(21, 1.35, 11, resin, [4.6, y + s * 7.15, 2.5]), box(10, 0.9, 12, dark, [20, y + s * 7.55, 0]));
      const sy = y + s * 3.85;
      scene.add(
        cyl(3.38, 0.35, black, 'z', [20, sy, 8]),
        cyl(2.6, 0.6, steel, 'z', [20, sy, 8.12], 48),
        cyl(2.19, 0.25, steel, 'z', [20, sy, 8.46], 48),
      );
      for (const angle of [0, Math.PI / 2]) {
        const slot = box(angle ? 3 : 4.4, 0.62, 0.12, black, [20, sy, 8.61]);
        slot.rotation.z = angle + s * 0.29 + side * 0.4;
        scene.add(slot);
      }
      scene.add(
        box(0.2, 4.7, 5.7, black, [25.55, sy, 0]),
        box(0.22, 3.8, 4, copper, [25.62, sy, 0]),
        box(0.24, 2.9, 3, black, [25.68, sy, 0]),
      );
    }
    const label = side === 1 ? ['13', '14'] : ['21', '22'];
    if (!cut) {
      scene.add(box(19.8, 13.8, 10, dark, [4.6, y, 2]), box(2, 13, 1, plastic, [-4, y, 7.3]));
      const face = canvasTex(16, 12, 24, (g, w, h) => {
        g.fillStyle = '#e2e4df';
        g.fillRect(0, 0, w, h);
        g.fillStyle = tint;
        g.fillRect(0, 0, w * 0.19, h);
        g.fillStyle = '#172023';
        g.textAlign = 'right';
        g.font = 'bold 92px Arial';
        if (numbered) {
          g.fillText(label[0], w - 10, 100);
          g.fillText(label[1], w - 10, h - 20);
        }
        g.textAlign = 'left';
        g.font = 'bold 37px Arial';
        g.fillText('Ø 22', 86, 84);
        for (let i = 0; i < 21; i++) g.fillRect(88 + i * 6, 174, (i % 3) + 2, 46);
        grain(g, w, h, 13);
      });
      scene.add(plate(16, 12, 0.55, dark, face, [5.8, y, 7.4]));
      for (let i = 0; i < 4; i++) scene.add(box(0.6, 9, 0.7, resin, [-5 + i * 0.86, y, -7.95]));
    } else {
      // Two stationary silver tips face opposite sides of the moving bridges.
      const fixed = side === 1 ? 10 : 4;
      for (const s of [-1, 1]) {
        scene.add(
          box(15 - fixed, 0.94, 3.5, copper, [(15 + fixed) / 2, y + 5.68 * s, 1.9]),
          box(1, 2.65, 3.5, copper, [fixed, y + 4.9 * s, 1.9]),
          cyl(0.88, 0.52, steel, 'x', [fixed - side * 0.72, y + s * 4.25, 1.9]),
        );
        travel.add(cyl(0.88, 0.52, steel, 'x', [5.96 + side * 0.72, y + s * 4.25, 1.9]));
      }
      travel.add(
        box(8.5, 2.25, 4, white, [1.95, y, 1.9]),
        box(1, 10.1, 3.6, copper, [5.96, y, 1.9]),
        box(1.3, 3.7, 4.6, plastic, [7, y, 1.9]),
      );
      const coil = tube(
        Array.from({ length: 101 }, (_, i): Point => [
          (-6.9 * i) / 100,
          1.55 * Math.cos((i * Math.PI) / 10),
          1.55 * Math.sin((i * Math.PI) / 10),
        ]),
        0.23,
        steel,
      ).mesh;
      coil.position.set(14.55, y, 1.9);
      springs.push(coil);
      scene.add(coil);
      scene.add(box(19.7, 0.9, 1, plastic, [4.8, y + 7.25, 8]));
    }
  }
  // The key light is fixed in the workshop as the observer moves.
  scene.background = new T.Color('#e9eef1');
  renderer.toneMapping = T.NeutralToneMapping;
  scene.add(new T.HemisphereLight(0xe9f3ff, 0xded1b8, 1.28));
  const key = new T.DirectionalLight(0xfff9ef, 2.4);
  key.position.set(-42, 65, 57);
  key.castShadow = true;
  Object.assign(key.shadow.camera, { left: -36, right: 36, top: 36, bottom: -36, near: 1, far: 170 });
  key.shadow.camera.updateProjectionMatrix();
  key.shadow.mapSize.setScalar(1024);
  key.shadow.normalBias = 0.036;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  const edge = new T.DirectionalLight(0xe2f3ff, 1.7);
  edge.position.set(44, 23, -22);
  scene.add(key, edge);
  scene.traverse((m) => {
    if (m instanceof T.Mesh) m.castShadow = m.receiveShadow = true;
  });
  const leads = [mat(0xbb2535, 0.46), black].map((jacket, i) => {
    const lead = new T.Group();
    lead.add(
      cyl(1.1, 3, steel, 'x', [26.4, 0, 0]),
      cyl(1.46, 3.8, jacket, 'x', [29, 0, 0]),
      tube(
        [
          [30, 0, 0],
          [34, 0, 0],
          [38, i ? -2 : 2, 2],
          [49, i ? -7 : 7, 5],
        ],
        1,
        jacket,
      ).mesh,
    );
    scene.add(lead);
    lead.visible = false;
    return lead;
  });
  function wire(w?: Wiring) {
    leads.forEach((g, i) => {
      g.visible = !!w;
      if (w) g.position.y = { 13: 11.85, 14: 4.15, 21: -4.15, 22: -11.85 }[i ? w.b : w.a];
    });
    render();
  }
  if (door) {
    const paint = mat(0xc9d1d1, 0.47, 0.12);
    const rim = mat(0x929e9f, 0.46, 0.18);
    // Plane of the door is between the bezel gasket and the locking ring.
    const sheet = new T.Shape();
    sheet.moveTo(-54, -61);
    sheet.lineTo(54, -61);
    sheet.lineTo(54, 61);
    sheet.lineTo(-54, 61);
    sheet.closePath();
    const hole = new T.Path();
    hole.absarc(0, 0, 11, 0, Math.PI * 2, true);
    sheet.holes.push(hole);
    const doorMesh = new T.Mesh(new T.ExtrudeGeometry(sheet, { depth: 1.35, bevelEnabled: false }), paint);
    doorMesh.rotation.y = Math.PI / 2;
    doorMesh.position.x = -20;
    scene.add(doorMesh);
    for (const i of [-1, 1]) {
      scene.add(
        box(5, 122, 1.8, rim, [-17, 0, i * 53]),
        box(5, 1.8, 106, rim, [-17, i * 60, 0]),
        box(2, 109, 3, dark, [-17, 0, i * 47]),
        box(2, 3, 95, dark, [-17, i * 53, 0]),
      );
      scene.add(
        cyl(3, 24, resin, 'y', [-18, i * 36, -55]),
        cyl(2, 26, steel, 'y', [-18, i * 36, -55]),
        box(4, 17, 8, rim, [-20, i * 36, -50]),
      );
    }
    scene.add(
      cyl(5, 5, resin, 'x', [-21, 0, 41]),
      cyl(4, 1, steel, 'x', [-24, 0, 41]),
      box(0.5, 4, 1, black, [-24.6, 0, 41]),
      box(6, 7, 17, steel, [-13, 0, 45]),
    );
    const legend = canvasTex(37, 10, 12, (ctx, w, h) => {
      ctx.fillStyle = '#252c33';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = 'white';
      ctx.font = 'bold 70px Arial';
      ctx.textAlign = 'center';
      ctx.fillText('CALL', w / 2, 85);
    });
    const plaque = plate(37, 10, 1, black, legend, [-21, 23, 0]);
    plaque.rotation.y = -Math.PI / 2;
    scene.add(plaque);
    scene.traverse((m) => {
      if (m instanceof T.Mesh) m.castShadow = m.receiveShadow = true;
    });
    for (const k of ['left', 'bottom'] as const) key.shadow.camera[k] = -95;
    for (const k of ['right', 'top'] as const) key.shadow.camera[k] = 95;
    key.shadow.camera.updateProjectionMatrix();
    controls.target.set(-18, 0, 0);
  }
  const render = () => renderer.render(scene, camera);
  controls.addEventListener('change', render);
  function reset() {
    camera.position.set(cut ? 0 : -71, cut ? 0 : 36, cut ? 120 : 103);
    if (door) camera.position.set(door === 'front' ? -145 : 107, door === 'front' ? 6 : 28, door === 'front' ? 12 : 95);
    controls.update();
    render();
  }
  function resize() {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (!w || !h) return;
    const span = door ? (door === 'front' ? 137 : 105) : Math.max(cut ? 41 : 48, (69 * h) / w);
    camera.top = span / 2;
    camera.bottom = -span / 2;
    camera.right = (span * w) / h / 2;
    camera.left = -camera.right;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
    render();
  }
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  resize();
  reset();
  let frame = 0,
    position = 0;
  function press(down: boolean) {
    cancelAnimationFrame(frame);
    const from = position,
      start = performance.now();
    const duration = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : cut ? 520 : 145;
    function move(now: number) {
      const t = duration ? Math.min(1, (now - start) / duration) : 1;
      position = from + (Number(down) - from) * t * t * (3 - 2 * t);
      travel.position.x = 2.08 * position;
      springs.forEach((s) => (s.scale.x = 1 - travel.position.x / 6.9));
      render();
      if (t < 1) frame = requestAnimationFrame(move);
    }
    move(start);
  }
  return {
    wire,
    press,
    reset,
    dispose() {
      cancelAnimationFrame(frame);
      observer.disconnect();
      controls.dispose();
      key.shadow.dispose();
      disposeScene(scene);
      renderer.dispose();
    },
  };
}
