import { fasteners } from './hardware';
// The training panel in 3D: a sloped operator desk with selector switches S1–S3, push buttons
// PB1–PB3 and lamps H1–H4, wired to a small PLC whose DI and DO LEDs follow the I/O. The PB3
// wire can be cut by a fault. Units are centimetres.
import * as THREE from 'three';
import type { Panel } from '../../../../plants/panel';
import { box, callout, flat, mat, setText, tube } from './kit';
import { ground, legend, miniPlc, pilotLamp, pushButton, selector } from './parts3d';
import type { SceneBuilder } from './Scene3D';

const SLOPE = 0.62;

export const buildPanel: SceneBuilder = (scene, clickable) => {
  ground(scene, 700);
  const body = mat('#d5dae1', 0.65);
  const steel = mat('#5a616b', 0.6, 0.2);

  // desk console: legs, cabinet body and a sloped face carrying the devices
  for (const x of [-34, 34]) for (const z of [-14, 14]) scene.add(box(3, 60, 3, steel, [x, 30, z]));
  scene.add(box(76, 14, 36, body, [0, 67, 0]));
  const face = new THREE.Group();
  face.position.set(0, 92, 4);
  face.rotation.x = -SLOPE;
  scene.add(face);
  face.add(box(76, 40, 18, body, [0, 0, -9]));
  face.add(box(70, 36, 0.4, mat('#b9c1c5', 0.65), [0, 0, 0.2], false));
  fasteners(face, [[-33, 15, 0.4], [33, 15, 0.4], [-33, -15, 0.4], [33, -15, 0.4]]);
  for (const x of [-34, 34]) {
    scene.add(box(3, 3, 30, steel, [x, 14, 0]));
    for (const z of [-14, 14]) scene.add(box(5, 2, 5, mat('#24282c'), [x, 1, z]));
  }
  scene.add(box(68, 3, 3, steel, [0, 14, -14]));
  const dev = new THREE.Group();
  dev.position.z = 0.4;
  face.add(dev);

  const lampsDef = [
    ['H1', '#4ade80', '#245c3b'],
    ['H2', '#fbbf24', '#5c4612'],
    ['H3', '#f87171', '#6b2a2a'],
    ['H4', '#f8fafc', '#6b7280'],
  ] as const;
  const lamps = lampsDef.map(([n, on, off], i) => {
    const x = -24 + i * 16;
    legend(dev, n, [x, 6.5, 0], 5);
    return pilotLamp(dev, [x, 11, 0], on, off, 2.6);
  });
  const sels = (['S1', 'S2', 'S3'] as const).map((n, i) => {
    const x = -18 + i * 18;
    legend(dev, n, [x, -6.2, 0], 5);
    return selector(dev, [x, -1.5, 0], { name: n, kind: 'toggle', get: (p) => !!(p as Panel).operator[n] }, clickable);
  });
  const pbs = (
    [
      ['PB1', '#16a34a', false],
      ['PB2', '#16a34a', false],
      ['PB3', '#dc2626', true],
    ] as const
  ).map(([n, c, m], i) => {
    const x = -18 + i * 18;
    legend(dev, n === 'PB3' ? 'PB3 NC' : n, [x, -16.5, 0], n === 'PB3' ? 7 : 5);
    return pushButton(dev, [x, -11.6, 0], c, { name: n, kind: 'hold' }, clickable, m);
  });

  // the PLC on a back plate to the right, wired to the desk
  const plcStand = new THREE.Group();
  scene.add(plcStand);
  scene.add(box(3, 88, 3, steel, [86, 44, -14]));
  scene.add(box(14, 0.8, 14, steel, [86, 0.4, -14]));
  const plc = miniPlc(plcStand, [86, 96, -4], ['I0.0 S1', 'I0.1 S2', 'I0.2 S3', 'I0.3 PB1', 'I0.4 PB2', 'I0.5 PB3'], ['Q0.0 H1', 'Q0.1 H2', 'Q0.2 H3', 'Q0.3 H4']);

  // control cable from the desk to the PLC; the PB3 core runs separately so a break shows
  const grey = mat('#8a929c', 0.6);
  scene.add(tube([[30, 62, -16], [56, 58, -18], [80, 70, -10], [89, 84, -9]], 1.2, grey).mesh);
  const core = mat("#1f4fbf", 0.55);
  const pb3a = tube([[24, 62, -17], [50, 52, -20], [62, 56, -16]], 0.45, core).mesh;
  const pb3b = tube([[66, 58, -15], [78, 66, -10], [86, 84, -9]], 0.45, core).mesh;
  const pb3gap = tube([[62, 56, -16], [64, 57, -15.5], [66, 58, -15]], 0.45, core).mesh;
  const spark = box(1.6, 1.6, 1.6, flat('#ef4444'), [64, 57, -15.5], false);
  scene.add(pb3a, pb3b, pb3gap, spark);

  const cH = callout('<b>H1–H4</b> lamps', [0, 92 + 11 * Math.cos(SLOPE), 4 - 11 * Math.sin(SLOPE) + 3]);
  const cS = callout('<b>S1–S3</b> selectors', [-30, 92 - 1.5 * Math.cos(SLOPE), 8], 'bottom');
  const cPB = callout('<b>PB1–PB3</b> push buttons', [18, 92 - 11.6 * Math.cos(SLOPE), 4 + 11.6 * Math.sin(SLOPE) + 3], 'bottom');
  const cPLC = callout('<b>PLC</b> I/O cards', [88, 106, 1]);
  const cCut = callout('<b>PB3</b> wire cut', [64, 57, -15.5], 'bottom');
  cCut.el.classList.add('p3-alert');
  const sPLC = document.createElement('span');
  sPLC.className = 'p3-num';
  cPLC.el.append(' ', sPLC);

  return {
    callouts: [cH, cPLC, cS, cPB, cCut],
    views: [
      { label: 'Overview', pos: [40, 165, 208], target: [20, 62, 0] },
      { label: 'Desk', pos: [0, 142, 80], target: [0, 90, 0] },
      { label: 'PLC', pos: [86, 104, 60], target: [86, 96, -4] },
    ],
    update(plant, dt) {
      const p = plant as Panel;
      const io = p.inputs();
      (['S1', 'S2', 'S3', 'PB1', 'PB2', 'PB3'] as const).forEach((n, i) => plc.di.set(i, io[n]));
      (['H1', 'H2', 'H3', 'H4'] as const).forEach((n, i) => {
        plc.dq.set(i, p.out[n]);
        lamps[i].set(!!p.out[n]);
      });
      sels.forEach((s, i) => s.set(!!p.operator[`S${i + 1}`], dt));
      pbs.forEach((b, i) => b.set(!!p.operator[`PB${i + 1}`], dt));
      const cut = !!p.fault.pb3WireBreak;
      pb3gap.visible = !cut;
      spark.visible = cut;
      cCut.hidden = !cut;
      const on = (['S1', 'S2', 'S3', 'PB1', 'PB2', 'PB3'] as const).filter((n) => io[n]).length;
      setText(sPLC, `${on} input${on === 1 ? '' : 's'} on`);
    },
  };
};
