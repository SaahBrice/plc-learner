import { vehicle } from './vehicle';
// The crossroads in 3D: two roads, signal heads for directions A and B, a zebra crossing across A
// with pedestrian signals and a request button, a controller cabinet with the NIGHT switch, and
// cars that obey the lights the PLC drives. Units are decimetres (10 cm).
import * as THREE from 'three';
import type { TrafficLight } from '../../../../plants/trafficLight';
import type { PlantInstance } from '../../../../engine/plant';
import { box, callout, canvasTex, cyl, flat, grain, mat, plate, setText, text } from './kit';
import { ground, legend, selector } from './parts3d';
import type { SceneBuilder } from './Scene3D';

const W = 35; // half road width
const ZX = -52; // zebra crossing centre on road A
const CAR_L = 40;

type Out = Record<string, unknown>;

/** A three-aspect signal head on a pole; `face` is the yaw that turns its lenses toward the traffic. */
function signalHead(scene: THREE.Scene, x: number, z: number, face: number) {
  scene.add(cyl(1.2, 40, mat('#8a929c', 0.5, 0.3), 'y', [x, 20, z], 16));
  const g = new THREE.Group();
  g.position.set(x, 36, z);
  g.rotation.y = face;
  scene.add(g);
  g.add(box(13, 29, 0.6, mat('#1f2329', 0.6), [0, 0, -3.3]));
  g.add(box(9, 25, 6, mat('#2a2f36', 0.55)));
  const lenses: { on: THREE.Material; off: THREE.Material; m: THREE.Mesh }[] = [];
  (
    [
      ['#ef4444', '#4a1f1f'],
      ['#facc15', '#4a3f12'],
      ['#22c55e', '#123d24'],
    ] as const
  ).forEach(([on, off], i) => {
    const y = 8 - i * 8;
    g.add(cyl(3.5, 0.36, mat('#101317'), 'z', [0, y, 3]));
    const m = new THREE.Mesh(new THREE.SphereGeometry(3, 32, 16), mat(off, 0.22));
    m.scale.z = 0.21;
    m.position.set(0, y, 3.05);
    g.add(m);
    const visor = new THREE.Mesh(new THREE.CylinderGeometry(3.6, 3.6, 3, 24, 1, true, -Math.PI / 2, Math.PI), new THREE.MeshStandardMaterial({ color: '#1f2329', side: THREE.DoubleSide }));
    visor.rotation.x = -Math.PI / 2;
    visor.position.set(0, y, 4.5);
    g.add(visor);
    lenses.push({ on: flat(on), off: m.material as THREE.Material, m });
  });
  return (r: unknown, y: unknown, gr: unknown) => [r, y, gr].forEach((v, i) => (lenses[i].m.material = v ? lenses[i].on : lenses[i].off));
}

function walkHead(scene: THREE.Scene, x: number, z: number, face: number) {
  scene.add(cyl(1, 30, mat('#8a929c', 0.5, 0.3), 'y', [x, 15, z], 16));
  const g = new THREE.Group();
  g.position.set(x, 27, z);
  g.rotation.y = face;
  scene.add(g);
  g.add(box(8, 16, 5, mat('#2a2f36', 0.55)));
  const glyph = (color: string, walking: boolean) =>
    canvasTex(6, 6, 24, (c, w, h) => {
      c.fillStyle = '#111418';
      c.fillRect(0, 0, w, h);
      c.fillStyle = color;
      c.beginPath();
      c.arc(w / 2, h * 0.2, h * 0.09, 0, Math.PI * 2);
      c.fill();
      c.fillRect(w * 0.43, h * 0.3, w * 0.14, h * 0.36);
      c.lineWidth = w * 0.1;
      c.strokeStyle = color;
      c.beginPath();
      c.moveTo(w / 2, h * 0.64);
      c.lineTo(walking ? w * 0.3 : w * 0.44, h * 0.92);
      c.moveTo(w / 2, h * 0.64);
      c.lineTo(walking ? w * 0.7 : w * 0.56, h * 0.92);
      c.moveTo(w / 2, h * 0.36);
      c.lineTo(walking ? w * 0.28 : w * 0.38, h * 0.6);
      c.moveTo(w / 2, h * 0.36);
      c.lineTo(walking ? w * 0.72 : w * 0.62, h * 0.6);
      c.stroke();
    });
  const red = { on: new THREE.MeshBasicMaterial({ map: glyph('#ef4444', false) }), off: new THREE.MeshBasicMaterial({ map: glyph('#3b1d1d', false) }) };
  const grn = { on: new THREE.MeshBasicMaterial({ map: glyph('#22c55e', true) }), off: new THREE.MeshBasicMaterial({ map: glyph('#163323', true) }) };
  const top = new THREE.Mesh(new THREE.PlaneGeometry(6, 6), red.off);
  top.position.set(0, 3.6, 2.55);
  const bot = new THREE.Mesh(new THREE.PlaneGeometry(6, 6), grn.off);
  bot.position.set(0, -3.6, 2.55);
  g.add(top, bot);
  return (walk: boolean) => {
    top.material = walk ? red.off : red.on;
    bot.material = walk ? grn.on : grn.off;
  };
}

interface Lane {
  axis: 'x' | 'z';
  dir: 1 | -1;
  off: number;
  stop: number; // stop-line position in travel coordinates
  dirn: 'A' | 'B';
  cars: (ReturnType<typeof vehicle> & { s: number; v: number })[];
}

export const buildTraffic: SceneBuilder = (scene, clickable) => {
  ground(scene, 1600);
  const road = canvasTex(1, 1, 512, (g, w, h) => {
    g.fillStyle = '#515457';
    g.fillRect(0, 0, w, h);
    grain(g, w, h, 54);
  });
  road.wrapS = road.wrapT = THREE.RepeatWrapping;
  road.repeat.set(8, 1);
  const asphalt = new THREE.MeshStandardMaterial({ map: road, roughness: 0.92 });
  const cross = asphalt.clone();
  cross.map = road.clone();
  cross.map.repeat.set(1, 8);
  scene.add(box(640, 0.4, 2 * W, asphalt, [0, 0.2, 0], false));
  scene.add(box(2 * W, 0.4, 640, cross, [0, 0.21, 0], false));
  const sidewalk = canvasTex(1, 1, 256, (g, w, h) => {
    g.fillStyle = '#b3b0a7';
    g.fillRect(0, 0, w, h);
    g.strokeStyle = '#807f79';
    g.lineWidth = 6;
    g.strokeRect(0, 0, w, h);
    grain(g, w, h, 20);
  });
  sidewalk.wrapS = sidewalk.wrapT = THREE.RepeatWrapping;
  sidewalk.repeat.setScalar(28);
  const pave = new THREE.MeshStandardMaterial({ map: sidewalk, roughness: 0.85 });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) scene.add(box(280, 1.4, 280, pave, [sx * (W + 140), 0.7, sz * (W + 140)]));

  // markings
  const paint = flat('#f8fafc');
  for (let u = -310; u < 310; u += 26) {
    if (Math.abs(u) < W + 20) continue;
    scene.add(box(13, 0.1, 1.2, paint, [u, 0.45, 0], false));
    scene.add(box(1.2, 0.1, 13, paint, [0, 0.46, u], false));
  }
  for (let z = -W + 5; z < W; z += 8) scene.add(box(15, 0.1, 4, paint, [ZX, 0.47, z], false));
  scene.add(box(2, 0.1, W, paint, [ZX - 15, 0.47, W / 2], false)); // A eastbound stop line, before the zebra
  scene.add(box(2, 0.1, W, paint, [W + 10, 0.47, -W / 2], false)); // A westbound
  scene.add(box(W, 0.1, 2, paint, [-W / 2, 0.47, -W - 10], false)); // B southbound
  scene.add(box(W, 0.1, 2, paint, [W / 2, 0.47, W + 10], false)); // B northbound

  // signal heads, each facing its oncoming traffic
  const sigA = [signalHead(scene, ZX - 20, W + 6, -Math.PI / 2), signalHead(scene, W + 14, -W - 6, Math.PI / 2)];
  const sigB = [signalHead(scene, -W - 6, -W - 14, Math.PI), signalHead(scene, W + 6, W + 14, 0)];
  const walk = [walkHead(scene, ZX + 2, W + 7, Math.PI), walkHead(scene, ZX + 2, -W - 7, 0)];

  // pedestrian request box on the near walk pole
  const pb = new THREE.Group();
  pb.position.set(ZX + 2, 13, W + 8.3);
  scene.add(pb);
  const pbTex = canvasTex(5, 8, 30, (c, w, h) => {
    c.fillStyle = '#facc15';
    c.fillRect(0, 0, w, h);
    text(c, 'PUSH', w / 2, h * 0.2, 30, '#111827', { align: 'center', weight: 800 });
    text(c, 'wait for', w / 2, h * 0.82, 20, '#111827', { align: 'center' });
    text(c, 'green', w / 2, h * 0.93, 20, '#111827', { align: 'center' });
  });
  pb.add(plate(5, 8, 3, mat('#facc15', 0.55), pbTex, [0, 0, 1.5]));
  const btn = new THREE.Group();
  btn.position.set(0, 0.2, 3);
  pb.add(btn);
  btn.add(cyl(1.4, 1, mat('#111827', 0.5), 'z', [0, 0, 0.5], 24));
  clickable(btn, { name: 'PED_BTN', kind: 'hold' });

  // controller cabinet with the NIGHT switch
  const CX = W + 60;
  const CZ = W + 50;
  scene.add(box(26, 4, 16, mat('#9aa1a9', 0.7), [CX, 3.4, CZ]));
  scene.add(box(24, 34, 14, mat('#cfd5dc', 0.6), [CX, 22.4, CZ]));
  const face = new THREE.Group();
  face.position.set(CX, 26, CZ + 7);
  scene.add(face);
  scene.add(box(25, 1, 15, mat('#8d979d', 0.38, 0.4), [CX, 39.9, CZ]));
  face.add(box(21.5, 31.5, 0.35, mat('#515961'), [0, -3.6, -0.36]));
  face.add(box(21, 31, 0.42, mat('#cfd5dc'), [0, -3.6, -0.21]));
  for (let i = 0; i < 4; i++) face.add(box(12, 0.48, 0.3, mat('#626c72'), [0, -16 + i, 0.11]));
  face.position.z += 0.36;
  const night = selector(face, [0, 0, 0], { name: 'NIGHT', kind: 'toggle', get: (p) => !!(p as TrafficLight).operator.NIGHT }, clickable, 'DAY', 'NIGHT');
  legend(face, 'MODE', [0, -6.5, 0], 9);

  // a pedestrian who crosses on WALK
  const ped = new THREE.Group();
  scene.add(ped);
  const coat = mat('#285a93');
  const skin = mat('#b57e58');
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(1.8, 3.8, 6, 16), coat);
  torso.position.y = 11;
  torso.scale.x = 0.72;
  ped.add(torso);
  const head = new THREE.Mesh(new THREE.SphereGeometry(1.36, 20, 14), skin);
  head.position.y = 15.7;
  head.scale.y = 1.2;
  ped.add(head);
  const limbs = [-1, 1].map(side => {
    const leg = new THREE.Group();
    leg.position.set(0, 8.2, side * 0.86);
    leg.add(cyl(0.72, 7.6, mat('#243345'), 'y', [0, -3.8, 0], 12, 0.85));
    leg.add(box(2.3, 1, 1.4, mat('#242525'), [0.42, -7.7, 0]));
    const arm = new THREE.Group();
    arm.position.set(0, 13.2, side * 1.95);
    arm.add(cyl(0.48, 5.2, coat, 'y', [0, -2.6, 0], 12, 0.64));
    arm.add(cyl(0.46, 1.3, skin, 'y', [0, -5.7, 0], 12));
    ped.add(leg, arm);
    return { leg, arm, side };
  });
  let pedSide = 1;
  let pedZ = W + 9;
  let pedWalking = false;
  let pedPhase = 0;

  // cars
  const palette = ['#dc2626', '#f8fafc', '#2563eb', '#16a34a', '#f59e0b', '#64748b', '#7c3aed', '#0f766e'];
  const lanes: Lane[] = [
    { axis: 'x', dir: 1, off: W / 2, stop: ZX - 16, dirn: 'A', cars: [] },
    { axis: 'x', dir: -1, off: -W / 2, stop: -(W + 11), dirn: 'A', cars: [] },
    { axis: 'z', dir: 1, off: -W / 2, stop: -(W + 11), dirn: 'B', cars: [] },
    { axis: 'z', dir: -1, off: W / 2, stop: -(W + 11), dirn: 'B', cars: [] },
  ];
  let ci = 0;
  for (const ln of lanes) {
    for (const s0 of [-120, -260]) {
      const car = vehicle(palette[ci++ % palette.length]);
      const { g } = car;
      g.rotation.y = ln.axis === 'x' ? (ln.dir > 0 ? 0 : Math.PI) : ln.dir > 0 ? -Math.PI / 2 : Math.PI / 2;
      scene.add(g);
      ln.cars.push({ ...car, s: s0 + ci * 7, v: 0 });
    }
  }
  const place = (ln: Lane, c: Lane['cars'][number]) => {
    const u = ln.dir * c.s;
    if (ln.axis === 'x') c.g.position.set(u, 0.4, ln.off);
    else c.g.position.set(ln.off, 0.4, u);
  };

  // callouts
  const cA = callout('<b>A</b> signals', [W + 14, 50, -W - 6]);
  const cB = callout('<b>B</b> signals', [W + 6, 50, W + 14]);
  const cW = callout('<b>WALK</b>', [ZX + 2, 35, W + 7]);
  const cP = callout('<b>PED_BTN</b>', [ZX + 2, 13, W + 12], 'bottom');
  const cN = callout('<b>NIGHT</b> switch', [CX, 26, CZ + 8], 'bottom');
  const cX = callout('<b>CONFLICT</b> A and B both had right of way', [0, 2, 0], 'bottom');
  cX.el.classList.add('p3-alert');
  const span = (c: { el: HTMLElement }) => {
    const s = document.createElement('span');
    c.el.append(' ', s);
    return s;
  };
  const sA = span(cA);
  const sB = span(cB);
  const sW = span(cW);
  const sN = span(cN);

  let lastPlant: PlantInstance | null = null;
  const aspect = (o: Out, d: 'A' | 'B') => {
    const r = !!o[`RED_${d}`];
    const y = !!o[`YEL_${d}`];
    const g = !!o[`GRN_${d}`];
    return { r, y, g, text: [r && 'red', y && 'yellow', g && 'green'].filter(Boolean).join(' + ') || 'dark' };
  };

  return {
    callouts: [cA, cB, cW, cP, cN, cX],
    views: [
      { label: 'Overview', pos: [250, 300, 420], target: [-10, 0, 10] },
      { label: 'Junction', pos: [150, 120, 190], target: [-5, 15, 0] },
      { label: 'Crossing', pos: [-150, 95, 150], target: [ZX, 14, 10] },
      { label: 'Controller', pos: [CX + 40, 70, CZ + 120], target: [CX, 24, CZ] },
    ],
    update(plant, dt, t) {
      const p = plant as TrafficLight;
      const o = p.out as Out;
      const nightOn = !!p.inputs().NIGHT;
      if (plant !== lastPlant) {
        lastPlant = plant;
        pedSide = 1;
        pedZ = W + 9;
        pedWalking = false;
      }
      const A = aspect(o, 'A');
      const B = aspect(o, 'B');
      sigA.forEach((f) => f(A.r, A.y, A.g));
      sigB.forEach((f) => f(B.r, B.y, B.g));
      const walking = !!o.WALK;
      walk.forEach((f) => f(walking));
      setText(sA, A.text);
      setText(sB, B.text);
      setText(sW, walking ? 'walk' : "don't walk");
      sW.className = walking ? 'p3-ok' : '';
      setText(sN, nightOn ? 'NIGHT' : 'DAY');
      btn.position.z = p.operator.PED_BTN ? 2.3 : 3;
      night.set(!!p.operator.NIGHT, dt);
      cX.hidden = !p.state.conflict;

      // cars: stop for red, and for yellow when they still can (unless the lights flash at night)
      for (const ln of lanes) {
        const asp = ln.dirn === 'A' ? A : B;
        // dark signals (no program running) hold everyone at the line; flashing yellow at night means go with care
        const halt = asp.r || (asp.y && !nightOn) || (!asp.r && !asp.y && !asp.g && !nightOn);
        const sorted = [...ln.cars].sort((a, b) => b.s - a.s);
        sorted.forEach((c, i) => {
          const front = c.s + CAR_L / 2;
          let limit = Infinity;
          if (halt && front <= ln.stop + 1 && (asp.r || !asp.y || ln.stop - front > 14)) limit = ln.stop;
          const ahead = sorted[i - 1];
          if (ahead) limit = Math.min(limit, ahead.s - CAR_L / 2 - 8);
          const vmax = 38;
          const want = limit === Infinity ? vmax : Math.min(vmax, Math.max(0, (limit - front) * 1.6));
          c.v += (want - c.v) * Math.min(1, dt * 3);
          c.roll(c.v * dt, want < c.v - 0.5 || c.v < 0.4);
          c.s += c.v * dt;
          if (c.s > 330) {
            const last = sorted[sorted.length - 1];
            if (last === c || last.s > -330 + CAR_L + 10) c.s = -330;
            else c.s = 330;
          }
          place(ln, c);
        });
      }

      // pedestrian
      if (!pedWalking && walking) pedWalking = true;
      if (pedWalking) {
        pedZ -= pedSide * 14 * dt;
        pedPhase += dt * 9;
        if (pedSide * pedZ <= -(W + 9)) {
          pedZ = -pedSide * (W + 9);
          pedSide = -pedSide;
          pedWalking = false;
        }
      }
      const stride = pedWalking ? Math.sin(pedPhase) : 0;
      const curb = THREE.MathUtils.smoothstep(Math.abs(pedZ), W - 1, W + 1);
      ped.position.set(ZX + 5.3, 0.4 + curb - 0.34 * stride ** 2, pedZ);
      ped.rotation.y = pedSide > 0 ? Math.PI / 2 : -Math.PI / 2;
      for (const { arm, leg, side } of limbs) {
        leg.rotation.z = side * stride * 0.32;
        arm.rotation.z = -side * stride * 0.28;
      }
      void t;
    },
  };
};
