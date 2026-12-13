// The motor starter in 3D: an open control cabinet (PSU, PLC CPU, DI and DO cards with live channel
// LEDs, MCB Q1, contactor K1 with its contact indicator, overload relay F2), a push-button station,
// and the pump set (motor M1, coupling, pump, discharge gauge). Units are centimetres.
import * as THREE from 'three';
import type { MotorStarter } from '../../../../plants/motorStarter';
import { box, callout, canvasTex, cyl, flat, mat, plate, setText, text, tube } from './kit';
import type { SceneBuilder } from './Scene3D';

const ANTHRACITE = '#30353d';
const LIGHT = '#e4e7eb';
const LED_ON = '#22e07a';
const LED_OFF = '#4a515c';

type V3 = [number, number, number];

// ------------------------------------------------------------------ cabinet pieces

function duct(len: number, horizontal: boolean, at: V3) {
  const W = 5;
  const D = 6;
  const slots = canvasTex(1, 1, 64, (g, w, h) => {
    g.fillStyle = '#c4c8ce';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#7f868f';
    if (horizontal) g.fillRect(w * 0.42, h * 0.1, w * 0.16, h * 0.8);
    else g.fillRect(w * 0.1, h * 0.42, w * 0.8, h * 0.16);
  });
  slots.wrapS = slots.wrapT = THREE.RepeatWrapping;
  if (horizontal) slots.repeat.set(len / 1.4, 1);
  else slots.repeat.set(1, len / 1.4);
  const side = mat('#ffffff', 0.8);
  side.map = slots;
  const body = mat('#c4c8ce', 0.8);
  const cover = mat('#cdd1d6', 0.75);
  const m = horizontal ? [body, body, side, side, cover, body] : [side, side, body, body, cover, body];
  return box(horizontal ? len : W, horizontal ? W : len, D, m, at);
}

function screwRow(g: CanvasRenderingContext2D, y: number, n: number, W: number, light = false) {
  const step = W / n;
  for (let i = 0; i < n; i++) {
    const x = step * (i + 0.5);
    g.fillStyle = light ? '#9aa2ad' : '#1b1f25';
    g.fillRect(x - step * 0.36, y - step * 0.36, step * 0.72, step * 0.72);
    g.fillStyle = light ? '#d7dbe0' : '#6b737e';
    g.beginPath();
    g.arc(x, y, step * 0.22, 0, Math.PI * 2);
    g.fill();
  }
}

/** A DI or DO card: 8 channel LEDs with their address and tag printed beside them. */
function ioCard(title: string, rows: string[], at: V3) {
  const W = 9;
  const H = 18;
  const rowY = (i: number) => 0.27 + i * 0.075;
  const face = canvasTex(W, H, 40, (g, w, h) => {
    g.fillStyle = ANTHRACITE;
    g.fillRect(0, 0, w, h);
    screwRow(g, h * 0.05, 5, w);
    screwRow(g, h * 0.95, 5, w);
    text(g, title, w * 0.08, h * 0.16, 30, '#ffffff', { weight: 800 });
    for (let i = 0; i < 8; i++) {
      g.fillStyle = '#1b1f25';
      g.fillRect(w * 0.08, h * rowY(i) - 11, 34, 22);
      text(g, rows[i] ?? '', w * 0.3, h * rowY(i), 25, rows[i] ? '#e6e9ee' : '#7b8390', { mono: true, weight: 600 });
    }
  });
  const g = new THREE.Group();
  g.position.set(...at);
  g.add(plate(W, H, 9, mat(ANTHRACITE), face));
  const leds: THREE.Mesh[] = [];
  for (let i = 0; i < 8; i++) {
    const led = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.45, 0.3), flat(LED_OFF));
    led.position.set(-W / 2 + 0.08 * W + 0.42, H / 2 - rowY(i) * H, 4.6);
    g.add(led);
    leds.push(led);
  }
  return { g, leds };
}

function led(at: V3, color: string, size = 0.7) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(size, size * 0.6, 0.3), flat(color));
  m.position.set(...at);
  return m;
}

// ------------------------------------------------------------------ the scene

export const buildMotorStarter: SceneBuilder = (scene, clickable) => {
  // floor
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(900, 600), mat('#f4f6f9', 0.95));
  floor.rotation.x = -Math.PI / 2;
  scene.add(floor);
  const grid = new THREE.GridHelper(600, 60, 0xe1e5eb, 0xe8ebf0);
  grid.position.y = 0.05;
  scene.add(grid);

  // ---------------- cabinet: 64 × 76 × 24, on a stand, door open
  const CX = -58;
  const CY = 68; // centre height
  const cab = new THREE.Group();
  cab.position.set(CX, CY, 0);
  scene.add(cab);
  const shell = mat('#dde1e6', 0.7);
  cab.add(box(64, 76, 1.2, shell, [0, 0, -11.4]));
  cab.add(box(1.2, 76, 24, shell, [-31.4, 0, 0]));
  cab.add(box(1.2, 76, 24, shell, [31.4, 0, 0]));
  cab.add(box(64, 1.2, 24, shell, [0, 37.4, 0]));
  cab.add(box(64, 1.2, 24, shell, [0, -37.4, 0]));
  cab.add(box(61.6, 73.6, 0.8, mat('#eef0f2', 0.6, 0.15), [0, 0, -10.4])); // mounting plate
  // stand
  const steel = mat('#5a616b', 0.6, 0.2);
  for (const sx of [-24, 24]) {
    scene.add(box(3, CY - 38, 3, steel, [CX + sx, (CY - 38) / 2, -6]));
    scene.add(box(8, 0.8, 14, steel, [CX + sx, 0.4, -4]));
  }
  // door, hinged on the left edge and swung open
  const hinge = new THREE.Group();
  hinge.position.set(CX - 32, CY, 12);
  hinge.rotation.y = -2.35;
  scene.add(hinge);
  hinge.add(box(64, 76, 1.6, shell, [32, 0, 0.8]));
  const drawing = canvasTex(26, 34, 12, (g, w, h) => {
    g.fillStyle = '#fbfbf8';
    g.fillRect(0, 0, w, h);
    g.strokeStyle = '#4b5563';
    g.lineWidth = 2;
    g.strokeRect(8, 8, w - 16, h - 16);
    text(g, '=A1 control circuit', 18, 26, 13, '#1f2937');
    for (let i = 0; i < 5; i++) {
      const x = 40 + i * 52;
      g.beginPath();
      g.moveTo(x, 50);
      g.lineTo(x, h - 50);
      g.stroke();
      g.strokeRect(x - 10, 110 + (i % 3) * 40, 20, 28);
    }
    g.beginPath();
    g.moveTo(20, 50);
    g.lineTo(w - 20, 50);
    g.moveTo(20, h - 50);
    g.lineTo(w - 20, h - 50);
    g.stroke();
  });
  hinge.add(plate(26, 34, 0.5, mat('#9aa3ae'), drawing, [32, 6, -0.3]));
  hinge.children[hinge.children.length - 1].rotation.y = Math.PI; // faces the inside of the door

  // cable ducts
  cab.add(duct(61.6, true, [0, 31, -7]));
  cab.add(duct(54, true, [0, 2.5, -7]));
  cab.add(duct(61.6, true, [0, -30.5, -7]));
  cab.add(duct(53, false, [-27.5, 0.25, -7]));
  cab.add(duct(53, false, [27.5, 0.25, -7]));

  // DIN rails
  const rail = mat('#c9ced5', 0.38, 0.45);
  cab.add(box(50, 3.5, 0.8, rail, [0, 16.5, -9.6]));
  cab.add(box(50, 3.5, 0.8, rail, [0, -12, -9.6]));

  // upper row: PSU, CPU, DI, DO (front faces at z ≈ -0.6)
  const rowZ = -5.1;
  const psuFace = canvasTex(9, 18, 40, (g, w, h) => {
    g.fillStyle = LIGHT;
    g.fillRect(0, 0, w, h);
    screwRow(g, h * 0.05, 3, w, true);
    screwRow(g, h * 0.95, 3, w, true);
    text(g, 'PSU', w * 0.1, h * 0.17, 32, '#1f2937', { weight: 800 });
    text(g, '24 V DC', w * 0.1, h * 0.26, 26, '#374151', { mono: true });
    text(g, '10 A', w * 0.1, h * 0.33, 26, '#374151', { mono: true });
    text(g, 'DC OK', w * 0.3, h * 0.5, 22, '#374151', { mono: true });
    g.fillStyle = '#b9bfc7';
    for (let i = 0; i < 9; i++) g.fillRect(w * 0.12, h * (0.6 + i * 0.03), w * 0.76, 5);
  });
  cab.add(plate(9, 18, 9, mat(LIGHT), psuFace, [-22.5, 16.5, rowZ]));
  cab.add(led([-22.5 - 4.5 + 1.4, 16.5 + 9 - 0.5 * 18, -0.45], LED_ON));

  const cpuFace = canvasTex(12, 18, 40, (g, w, h) => {
    g.fillStyle = ANTHRACITE;
    g.fillRect(0, 0, w, h);
    screwRow(g, h * 0.95, 6, w);
    text(g, 'CPU', w * 0.08, h * 0.12, 34, '#ffffff', { weight: 800 });
    text(g, 'IEC 61131-3', w * 0.08, h * 0.2, 20, '#aab2bf', { mono: true });
    text(g, 'PWR', w * 0.28, h * 0.32, 22, '#e6e9ee', { mono: true });
    text(g, 'ERR', w * 0.28, h * 0.4, 22, '#e6e9ee', { mono: true });
    g.fillStyle = '#14171c';
    g.fillRect(w * 0.12, h * 0.55, w * 0.42, h * 0.13);
    g.fillStyle = '#c9a227';
    g.fillRect(w * 0.18, h * 0.56, w * 0.3, h * 0.025);
    text(g, 'ETH', w * 0.6, h * 0.615, 20, '#aab2bf', { mono: true });
  });
  cab.add(plate(12, 18, 9, mat(ANTHRACITE), cpuFace, [-11.5, 16.5, rowZ]));
  cab.add(led([-11.5 - 6 + 1.6, 16.5 + 9 - 0.32 * 18, -0.45], LED_ON));
  cab.add(led([-11.5 - 6 + 1.6, 16.5 + 9 - 0.4 * 18, -0.45], LED_OFF));

  const di = ioCard('DI 8', ['I0.0 START', 'I0.1 STOP', 'I0.2 OL', 'I0.3 AUX'], [-0.5, 16.5, rowZ]);
  const dq = ioCard('DO 8', ['Q0.0 MOTOR', 'Q0.1 RUN', 'Q0.2 FAULT'], [9.5, 16.5, rowZ]);
  cab.add(di.g, dq.g);
  const ledOn = flat(LED_ON);
  const ledOff = flat(LED_OFF);

  // control wiring from the cards down into the middle duct
  const blue = mat('#1f4fbf', 0.55);
  for (const [x0, n] of [
    [-0.5, 4],
    [9.5, 3],
  ] as const) {
    for (let i = 0; i < n; i++) {
      const x = x0 - 3.6 + i * 1.8;
      cab.add(tube([[x, 7.6, -1.5], [x, 6.4, -2.6], [x + 0.3, 4.8, -5]], 0.32, blue).mesh);
    }
  }

  // lower row: MCB Q1, contactor K1 with overload F2 underneath, terminals X1
  const mcbFace = canvasTex(5.4, 9, 40, (g, w, h) => {
    g.fillStyle = '#f5f5f2';
    g.fillRect(0, 0, w, h);
    screwRow(g, h * 0.08, 3, w, true);
    screwRow(g, h * 0.92, 3, w, true);
    text(g, 'Q1', w * 0.5, h * 0.25, 26, '#111827', { align: 'center', weight: 800 });
    text(g, 'C16', w * 0.5, h * 0.75, 22, '#374151', { align: 'center', mono: true });
  });
  cab.add(plate(5.4, 9, 7, mat('#f5f5f2'), mcbFace, [-21, -10, -6.1]));
  cab.add(box(1.2, 1.8, 1.6, mat('#1f2937'), [-21, -9.2, -1.9]));

  const KX = -9;
  const KY = -6;
  const kFace = canvasTex(9, 12, 40, (g, w, h) => {
    g.fillStyle = '#e2e5e9';
    g.fillRect(0, 0, w, h);
    screwRow(g, h * 0.07, 4, w, true);
    screwRow(g, h * 0.93, 4, w, true);
    text(g, '1/L1  3/L2  5/L3   A1', w * 0.5, h * 0.16, 15, '#374151', { align: 'center', mono: true });
    text(g, '2/T1  4/T2  6/T3   A2', w * 0.5, h * 0.84, 15, '#374151', { align: 'center', mono: true });
    text(g, 'K1', w * 0.1, h * 0.27, 30, '#111827', { weight: 800 });
    text(g, '4 kW · 24 V DC coil', w * 0.5, h * 0.72, 15, '#4b5563', { align: 'center', mono: true });
  });
  const k1 = new THREE.Group();
  k1.position.set(KX, KY, -4.6);
  cab.add(k1);
  k1.add(plate(9, 12, 10, mat('#8d949d'), kFace));
  const raisedMat = mat('#cfd4da', 0.7);
  k1.add(box(5, 4.6, 1.2, raisedMat, [0, 0.2, 5.6]));
  // the contact indicator: white "O" while open, green "I" when the main contacts have closed
  const flagTex = canvasTex(2, 3, 80, (g, w, h) => {
    g.fillStyle = '#ffffff';
    g.fillRect(0, 0, w, h / 2);
    g.fillStyle = '#16a34a';
    g.fillRect(0, h / 2, w, h / 2);
    text(g, 'O', w / 2, h / 4, 64, '#111827', { align: 'center', weight: 800 });
    text(g, 'I', w / 2, (3 * h) / 4, 64, '#ffffff', { align: 'center', weight: 800 });
  });
  const flag = new THREE.Mesh(new THREE.BoxGeometry(2, 3, 0.4), [raisedMat, raisedMat, raisedMat, raisedMat, flat('#ffffff', { map: flagTex }), raisedMat]);
  k1.add(flag);
  flag.position.set(0, 0.2 - 0.75, 6.35);
  k1.add(box(2.8, 1.5, 0.4, raisedMat, [0, 0.95 + 0.75 + 0.05, 6.7], false)); // mask above the window
  k1.add(box(2.8, 1.5, 0.4, raisedMat, [0, 0.95 - 1.5 - 0.75 - 0.05, 6.7], false)); // mask below
  const coilLed = led([3.2, 3.9, 5.15], LED_OFF, 0.8);
  k1.add(coilLed);

  // F2 overload relay, plugged under K1
  const fFace = canvasTex(9, 8, 40, (g, w, h) => {
    g.fillStyle = '#e8eaed';
    g.fillRect(0, 0, w, h);
    screwRow(g, h * 0.9, 4, w, true);
    text(g, 'F2', w * 0.08, h * 0.14, 28, '#111827', { weight: 800 });
    text(g, '8–12 A', w * 0.34, h * 0.5, 16, '#374151', { mono: true });
    text(g, 'TRIP', w * 0.6, h * 0.14, 16, '#374151', { mono: true });
    text(g, 'RESET', w * 0.6, h * 0.5, 16, '#374151', { mono: true });
    text(g, 'heat', w * 0.08, h * 0.71, 15, '#4b5563', { mono: true });
  });
  const f2 = new THREE.Group();
  f2.position.set(KX, KY - 10.5, -4.6);
  cab.add(f2);
  f2.add(plate(9, 8, 10, mat('#8d949d'), fFace));
  f2.add(cyl(1.1, 0.6, mat('#2563eb', 0.5), 'z', [-2.6, 0.1, 5.3]));
  f2.add(box(0.25, 1.0, 0.1, flat('#ffffff'), [-2.6, 0.5, 5.65], false));
  const tripOk = flat('#22c55e');
  const tripBad = flat('#ef4444');
  const tripFlag = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.8, 0.3), tripOk);
  tripFlag.position.set(3.1, 2.9, 5.15);
  f2.add(tripFlag);
  const reset = cyl(0.8, 0.8, mat('#2563eb', 0.45), 'z', [3.3, 0.1, 5.4]);
  f2.add(reset);
  clickable(reset, { name: 'OL_RESET', kind: 'tap' });
  f2.add(box(5.6, 0.5, 0.2, flat('#cfd4da'), [1.2, -1.75, 5.1], false));
  const heatGeo = new THREE.BoxGeometry(5.6, 0.5, 0.25);
  heatGeo.translate(2.8, 0, 0);
  const heatWarn = flat('#f59e0b');
  const heatBad = flat('#ef4444');
  const heat = new THREE.Mesh(heatGeo, heatWarn);
  heat.position.set(1.2 - 2.8, -1.75, 5.15);
  f2.add(heat);

  // power wiring: K1 top into the duct, F2 bottom to the terminals
  const black = mat('#22262d', 0.6);
  for (let i = 0; i < 3; i++) {
    const x = KX - 3.4 + i * 2.25;
    cab.add(tube([[x, 0.2, -0.2], [x, 1.2, -1.5], [x - 0.2, -0.1 + 1.6 + 1.5, -5]], 0.38, black).mesh);
  }
  // terminals X1
  const tFace = canvasTex(1.1, 10, 40, (g, w, h) => {
    g.fillStyle = '#b8bec6';
    g.fillRect(0, 0, w, h);
    for (const y of [0.15, 0.85]) {
      g.fillStyle = '#2b3038';
      g.fillRect(w * 0.15, h * y - 9, w * 0.7, 18);
    }
  });
  for (let i = 0; i < 12; i++) {
    const body = mat(i === 9 ? '#4f7fd8' : '#b8bec6');
    cab.add(plate(1.1, 10, 8, body, i === 9 ? canvasTex(1, 1, 4, (g) => ((g.fillStyle = '#4f7fd8'), g.fillRect(0, 0, 4, 4))) : tFace, [6 + i * 1.2, -12, -5.6]));
  }

  // ---------------- cables to the field
  const powerFlow = canvasTex(4, 1, 32, (g, w, h) => {
    g.fillStyle = '#22262d';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#22c55e';
    g.fillRect(0, h * 0.15, w * 0.45, h * 0.7);
  });
  powerFlow.wrapS = powerFlow.wrapT = THREE.RepeatWrapping;
  const cableOff = mat('#22262d', 0.6);
  const cableOn = new THREE.MeshStandardMaterial({ map: powerFlow, roughness: 0.6 });
  const pc = tube(
    [
      [CX + 14, CY - 38, 2],
      [CX + 14, 14, 3],
      [CX + 20, 1.2, 6],
      [-10, 1.2, 14],
      [18, 1.2, -14],
      [26, 8, -14],
      [30, 28, -6],
    ],
    1.0,
    cableOff,
  );
  powerFlow.repeat.set(pc.length / 4, 1);
  scene.add(pc.mesh);
  scene.add(
    tube(
      [
        [CX + 2, CY - 38, 2],
        [CX + 2, 12, 4],
        [CX + 8, 1, 9],
        [-22, 1, 6],
        [-14, 1.5, 1],
        [-12, 3, 0],
      ],
      0.7,
      mat('#8a929c', 0.6),
    ).mesh,
  );

  // ---------------- push-button station on a pedestal
  const SX = -12;
  const st = new THREE.Group();
  st.position.set(SX, 64, 0);
  scene.add(st);
  scene.add(box(3.2, 44, 3.2, steel, [SX, 22, 0]));
  scene.add(box(12, 0.8, 12, steel, [SX, 0.4, 0]));
  st.add(box(18, 40, 10, mat('#e2e5e9', 0.65)));
  const legend = (s: string, at: V3) => {
    const t = canvasTex(7, 2, 40, (g, w, h) => {
      g.fillStyle = '#f8f8f6';
      g.fillRect(0, 0, w, h);
      text(g, s, w / 2, h / 2 + 2, 40, '#111827', { align: 'center', weight: 800 });
    });
    st.add(plate(7, 2, 0.3, mat('#d4d8de'), t, at));
  };
  const ring = mat('#1f2329', 0.5, 0.2);
  // lamps H1 (green) and H2 (red)
  const lens = (on: string, off: string) => ({ on: new THREE.MeshStandardMaterial({ color: on, emissive: on, emissiveIntensity: 0.85, roughness: 0.35 }), off: mat(off, 0.35) });
  const h1m = lens('#4ade80', '#245c3b');
  const h2m = lens('#f87171', '#6b2a2a');
  const lamp = (x: number, m: THREE.Material) => {
    st.add(cyl(2.7, 1.2, ring, 'z', [x, 13, 5.6]));
    const l = new THREE.Mesh(new THREE.SphereGeometry(2.1, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), m);
    l.rotation.x = Math.PI / 2;
    l.position.set(x, 13, 6.1);
    st.add(l);
    return l;
  };
  const h1 = lamp(-4.4, h1m.off);
  const h2 = lamp(4.4, h2m.off);
  legend('RUN', [-4.4, 8.6, 5.15]);
  legend('FAULT', [4.4, 8.6, 5.15]);
  // START S1 (green, flush) and STOP S0 (red mushroom)
  st.add(cyl(3.3, 1.2, ring, 'z', [0, 1, 5.6]));
  const start = cyl(2.5, 1.6, mat('#16a34a', 0.45), 'z', [0, 1, 6.6]);
  st.add(start);
  clickable(start, { name: 'START', kind: 'hold' });
  legend('START', [0, -3.6, 5.15]);
  st.add(cyl(3.3, 1.2, ring, 'z', [0, -11, 5.6]));
  const stop = new THREE.Group();
  stop.position.set(0, -11, 6.4);
  stop.add(cyl(1.6, 1.6, mat('#991b1b', 0.5), 'z', [0, 0, 0.4], 32, false));
  stop.add(cyl(4.3, 1.8, mat('#dc2626', 0.45), 'z', [0, 0, 1.6], 48, true, 3.9));
  st.add(stop);
  clickable(stop, { name: 'STOP', kind: 'hold' });
  legend('STOP', [0, -16.6, 5.15]);
  const START_Z = 6.6;

  // ---------------- pump set: base frame, motor M1, coupling, pump, pipes
  const AY = 17; // shaft height
  scene.add(box(80, 3, 26, mat('#4b525c', 0.6, 0.2), [44, 1.5, 0]));
  const motor = new THREE.Group();
  scene.add(motor);
  const motorMat = mat('#2f5f9f', 0.55);
  const fanMat = mat('#9aa1a9', 0.55, 0.15);
  motor.add(cyl(10.5, 30, motorMat, 'x', [28, AY, 0], 48));
  for (let i = 0; i < 22; i++) {
    const a = (i / 22) * Math.PI * 2;
    if (Math.abs(Math.sin(a) + 1) < 0.25) continue; // leave room for the feet
    const fin = new THREE.Mesh(new THREE.BoxGeometry(28, 0.7, 2.2), motorMat);
    fin.position.set(28, AY + Math.sin(a) * 11.2, Math.cos(a) * 11.2);
    fin.rotation.x = -a + Math.PI / 2;
    motor.add(fin);
  }
  motor.add(cyl(11.6, 8, fanMat, 'x', [9, AY, 0], 48));
  const grille = canvasTex(4, 4, 64, (g, w) => {
    g.fillStyle = '#9aa1a9';
    g.fillRect(0, 0, w, w);
    g.strokeStyle = '#3a4048';
    g.lineWidth = 7;
    for (let r = 30; r < w / 2; r += 22) {
      g.beginPath();
      g.arc(w / 2, w / 2, r, 0, Math.PI * 2);
      g.stroke();
    }
  });
  const capM = new THREE.MeshStandardMaterial({ map: grille, roughness: 0.6 });
  const back = new THREE.Mesh(new THREE.CircleGeometry(11.6, 48), capM);
  back.rotation.y = -Math.PI / 2;
  back.position.set(4.95, AY, 0);
  motor.add(back);
  motor.add(cyl(10.8, 2.4, motorMat, 'x', [44.2, AY, 0], 48)); // end shield
  motor.add(box(10, 7, 10, motorMat, [30, AY + 13.5, 0])); // terminal box
  motor.add(box(11, 1.2, 11, motorMat, [30, AY + 17.4, 0]));
  for (const fx of [18, 38]) motor.add(box(5, AY - 3 - 4, 22, motorMat, [fx, 3 + (AY - 7) / 2, 0]));
  const rating = canvasTex(10, 4.6, 36, (g, w, h) => {
    g.fillStyle = '#eceef1';
    g.fillRect(0, 0, w, h);
    g.strokeStyle = '#6b7280';
    g.lineWidth = 3;
    g.strokeRect(4, 4, w - 8, h - 8);
    text(g, 'M1  3~ motor', 14, h * 0.25, 26, '#111827', { weight: 800 });
    text(g, '400 V  8.2 A', 14, h * 0.55, 22, '#374151', { mono: true });
    text(g, '4 kW 1450/min', 14, h * 0.8, 22, '#374151', { mono: true });
  });
  motor.add(plate(10, 4.6, 0.3, mat('#d1d5db'), rating, [28, AY + 2, 11.6]));
  const smokeMat = new THREE.MeshBasicMaterial({ color: '#4b5563', transparent: true, opacity: 0.5, depthWrite: false });
  const smoke: THREE.Mesh[] = [];
  for (let i = 0; i < 7; i++) {
    const p = new THREE.Mesh(new THREE.SphereGeometry(2.4, 16, 12), smokeMat.clone());
    p.visible = false;
    scene.add(p);
    smoke.push(p);
  }

  // shaft and coupling (they spin)
  const spin = new THREE.Group();
  spin.position.set(0, AY, 0);
  scene.add(spin);
  spin.add(cyl(1.6, 7, mat('#c7ccd3', 0.35, 0.5), 'x', [48.6, 0, 0], 24, false));
  spin.add(cyl(4.2, 3, mat('#5b6470', 0.5, 0.3), 'x', [51, 0, 0], 32));
  spin.add(cyl(4.0, 1.4, mat('#1f2329', 0.8), 'x', [53.2, 0, 0], 32));
  spin.add(cyl(4.2, 3, mat('#5b6470', 0.5, 0.3), 'x', [55.4, 0, 0], 32));
  spin.add(box(5.8, 1.2, 0.5, flat('#facc15'), [53.2, 0, 4.25], false)); // a paint mark shows the rotation

  // pump: bearing bracket, volute, suction and discharge
  const pumpMat = mat('#5e7286', 0.6, 0.1);
  scene.add(cyl(3.6, 6, pumpMat, 'x', [60, AY, 0], 32));
  scene.add(box(4, AY - 3, 10, pumpMat, [60, 3 + (AY - 3) / 2, 0]));
  scene.add(cyl(11, 9, pumpMat, 'x', [67.5, AY, 0], 56));
  scene.add(box(10, 5, 14, pumpMat, [67.5, 5.5, 0]));
  scene.add(cyl(4, 8, pumpMat, 'x', [76, AY, 0], 32));
  scene.add(cyl(6.2, 1.4, pumpMat, 'x', [80.5, AY, 0], 32));
  const pipe = mat('#c9cfd7', 0.45, 0.25);
  scene.add(tube([[81, AY, 0], [96, AY, 0], [104, AY - 4, 0], [107, 0, 0]], 3.6, pipe, 0.2).mesh);
  scene.add(cyl(3.2, 10, pumpMat, 'y', [67.5, AY + 14, 5], 32));
  scene.add(cyl(5.4, 1.4, pumpMat, 'y', [67.5, AY + 19.6, 5], 32));
  scene.add(tube([[67.5, AY + 20, 5], [67.5, AY + 44, 5], [67.5, AY + 52, -4], [67.5, AY + 52, -50]], 2.8, pipe, 0.15).mesh);
  // discharge pressure gauge: pressure rises with the square of the speed
  scene.add(cyl(0.7, 5, pipe, 'z', [67.5, AY + 32, 9.2], 16, false));
  scene.add(cyl(4.2, 1.6, mat('#2a2f36', 0.5, 0.3), 'z', [67.5, AY + 32, 12.2], 40));
  const dial = canvasTex(8, 8, 40, (g, w) => {
    g.fillStyle = '#ffffff';
    g.beginPath();
    g.arc(w / 2, w / 2, w / 2, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = '#111827';
    g.lineWidth = 4;
    for (let i = 0; i <= 6; i++) {
      const a = Math.PI * 0.75 + (i / 6) * Math.PI * 1.5;
      g.beginPath();
      g.moveTo(w / 2 + Math.cos(a) * w * 0.33, w / 2 + Math.sin(a) * w * 0.33);
      g.lineTo(w / 2 + Math.cos(a) * w * 0.43, w / 2 + Math.sin(a) * w * 0.43);
      g.stroke();
      text(g, String(i), w / 2 + Math.cos(a) * w * 0.25, w / 2 + Math.sin(a) * w * 0.25, 26, '#111827', { align: 'center' });
    }
    text(g, 'bar', w / 2, w * 0.72, 24, '#4b5563', { align: 'center', mono: true });
  });
  const face = new THREE.Mesh(new THREE.CircleGeometry(3.8, 40), new THREE.MeshBasicMaterial({ map: dial }));
  face.position.set(67.5, AY + 32, 13.05);
  scene.add(face);
  const needle = new THREE.Group();
  needle.position.set(67.5, AY + 32, 13.2);
  const nm = new THREE.Mesh(new THREE.BoxGeometry(0.25, 3.0, 0.1), flat('#dc2626'));
  nm.position.y = 1.4;
  needle.add(nm);
  scene.add(needle);

  // ---------------- labels
  // anchors sit on the parts; the text stays in the top or bottom band, clear of the equipment
  const lPlc = callout('<b>PLC</b> I/O cards', [CX - 0.5, CY + 22, -0.5]);
  const lK1 = callout('<b>K1</b> contactor', [CX + KX + 3, CY + KY - 2, 1.5], 'bottom');
  const lF2 = callout('<b>F2</b> overload', [CX + KX - 3, CY + KY - 13, 1], 'bottom');
  const lSt = callout('<b>S1 S0</b> push buttons', [SX + 9, 80, 3]);
  const lM1 = callout('<b>M1</b> motor', [30, AY + 17.5, 3]);
  const lPI = callout('<b>PI</b> pressure', [67.5 + 3.8, AY + 32, 13], 'bottom');
  const f2State = document.createElement('span');
  lF2.el.append(' ', f2State);
  const m1State = document.createElement('span');
  m1State.className = 'p3-num';
  lM1.el.append(' ', m1State);

  // ---------------- per-frame update from the live plant
  let angle = 0;
  let flagY = 0;
  return {
    callouts: [lPlc, lSt, lM1, lK1, lF2, lPI],
    views: [
      { label: 'Overview', pos: [16, 108, 250], target: [8, 48, 0] },
      { label: 'Cabinet', pos: [CX + 6, CY + 2, 86], target: [CX + 2, CY + 1, -4] },
      { label: 'Station', pos: [SX + 14, 70, 100], target: [SX, 62, 0] },
      { label: 'Pump set', pos: [58, 62, 128], target: [54, 26, 0] },
    ],
    update(plant, dt, t) {
      const p = plant as MotorStarter;
      const s = p.state;
      const io = p.inputs();
      (['START', 'STOP', 'OL', 'AUX'] as const).forEach((n, i) => (di.leds[i].material = io[n] ? ledOn : ledOff));
      (['MOTOR', 'LAMP_RUN', 'LAMP_FAULT'] as const).forEach((n, i) => (dq.leds[i].material = p.out[n] ? ledOn : ledOff));

      coilLed.material = p.out.MOTOR ? ledOn : ledOff;
      flagY += ((s.contactor ? 1.5 : 0) - flagY) * Math.min(1, dt * 30);
      flag.position.y = 0.2 - 0.75 + flagY;

      tripFlag.material = s.tripped ? tripBad : tripOk;
      reset.position.z = s.tripped ? 6.0 : 5.4;
      heat.scale.x = Math.max(0.001, Math.min(1, s.heat / 2500));
      heat.material = s.heat > 1800 ? heatBad : heatWarn;
      setText(f2State, s.tripped ? 'TRIPPED' : 'healthy');
      f2State.className = s.tripped ? 'p3-bad' : 'p3-ok';

      h1.material = p.out.LAMP_RUN ? h1m.on : h1m.off;
      h2.material = p.out.LAMP_FAULT ? h2m.on : h2m.off;
      start.position.z = p.operator.START ? START_Z - 0.9 : START_Z;
      stop.position.z = p.operator.STOP ? 5.3 : 6.4;

      // the shaft turns at a visible fraction of real speed (24 rev/s would only strobe)
      angle += (s.speed / 1450) * Math.PI * 2 * 2.2 * dt;
      spin.rotation.x = angle;
      const pres = 4.2 * (s.speed / 1450) ** 2;
      needle.rotation.z = Math.PI * 0.75 - (pres / 6) * Math.PI * 1.5;

      const powered = s.contactor && !s.burnt;
      pc.mesh.material = powered ? cableOn : cableOff;
      if (powered) powerFlow.offset.x -= dt * 2.5;

      const shake = p.fault.jam && powered ? 0.18 : 0;
      motor.position.set((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake, 0);
      motorMat.color.set(s.burnt ? '#2b2d31' : '#2f5f9f');
      setText(m1State, s.burnt ? 'winding burnt' : `${Math.round(s.speed)} rpm · ${s.current.toFixed(1)} A`);
      m1State.className = s.burnt ? 'p3-bad' : 'p3-num';

      smoke.forEach((m, i) => {
        m.visible = s.burnt;
        if (!s.burnt) return;
        const k = (t * 0.35 + i / smoke.length) % 1;
        m.position.set(30 + Math.sin(i * 2.1 + t) * 2, AY + 19 + k * 26, Math.cos(i * 1.7) * 2);
        m.scale.setScalar(0.6 + k * 1.8);
        (m.material as THREE.MeshBasicMaterial).opacity = 0.45 * (1 - k);
      });
    },
  };
};

