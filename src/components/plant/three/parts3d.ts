// Field and panel devices shared by the 3D plant scenes. Every panel part is a group whose origin
// sits on the panel face (z = 0) and protrudes toward +z, so it can be placed on any enclosure.
import * as THREE from 'three';
import { box, canvasTex, cyl, flat, mat, plate, text } from './kit';
import type { Op } from './Scene3D';

export type V3 = [number, number, number];
export type Clickable = (obj: THREE.Object3D, op: Op) => void;

export const ANTHRACITE = '#30353d';
export const LED_ON = '#22e07a';
export const LED_OFF = '#4a515c';
export const ledOnMat = flat(LED_ON);
export const ledOffMat = flat(LED_OFF);

export function ground(scene: THREE.Scene, size = 900) {
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(size, size * 0.7), mat('#f4f6f9', 0.95));
  floor.rotation.x = -Math.PI / 2;
  scene.add(floor);
  const grid = new THREE.GridHelper(size * 0.7, 60, 0xe1e5eb, 0xe8ebf0);
  grid.position.y = 0.05;
  scene.add(grid);
}

const ringMat = () => mat('#1f2329', 0.5, 0.2);

function at(g: THREE.Object3D, p: V3) {
  g.position.set(...p);
  return g;
}

/** A legend plate under a device. */
export function legend(parent: THREE.Object3D, s: string, p: V3, w = 7) {
  const t = canvasTex(w, 2, 40, (g, W, H) => {
    g.fillStyle = '#f8f8f6';
    g.fillRect(0, 0, W, H);
    text(g, s, W / 2, H / 2 + 2, 40, '#111827', { align: 'center', weight: 800 });
  });
  parent.add(plate(w, 2, 0.3, mat('#d4d8de'), t, [p[0], p[1], p[2] + 0.15]));
}

/** A 22 mm push button: flush cap, or a mushroom head for Stop. */
export function pushButton(parent: THREE.Object3D, p: V3, color: string, op: Op, clickable: Clickable, mushroom = false) {
  const g = at(new THREE.Group(), p);
  parent.add(g);
  g.add(cyl(3.3, 1.2, ringMat(), 'z', [0, 0, 0.6]));
  const cap = new THREE.Group();
  g.add(cap);
  if (mushroom) {
    cap.add(cyl(1.6, 1.6, mat('#7f1d1d', 0.5), 'z', [0, 0, 1.8], 32, false));
    cap.add(cyl(4.3, 1.8, mat(color, 0.45), 'z', [0, 0, 3.0], 48, true, 3.9));
  } else cap.add(cyl(2.5, 1.6, mat(color, 0.45), 'z', [0, 0, 1.6]));
  clickable(cap, op);
  const travel = mushroom ? 1.1 : 0.9;
  return { set: (pressed: boolean) => (cap.position.z = pressed ? -travel : 0) };
}

/** A pilot lamp: black bezel and a dome lens that lights up. */
export function pilotLamp(parent: THREE.Object3D, p: V3, on: string, off: string, r = 2.1) {
  const g = at(new THREE.Group(), p);
  parent.add(g);
  g.add(cyl(r + 0.6, 1.2, ringMat(), 'z', [0, 0, 0.6]));
  const onM = new THREE.MeshStandardMaterial({ color: on, emissive: on, emissiveIntensity: 0.85, roughness: 0.35 });
  const offM = mat(off, 0.35);
  const lens = new THREE.Mesh(new THREE.SphereGeometry(r, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), offM);
  lens.rotation.x = Math.PI / 2;
  lens.position.z = 1.1;
  g.add(lens);
  return { set: (v: boolean) => (lens.material = v ? onM : offM) };
}

/** A two-position selector switch: the knob turns 45° each way. */
export function selector(parent: THREE.Object3D, p: V3, op: Op, clickable: Clickable, left = '0', right = '1') {
  const g = at(new THREE.Group(), p);
  parent.add(g);
  g.add(cyl(3.3, 1.2, ringMat(), 'z', [0, 0, 0.6]));
  const knob = new THREE.Group();
  knob.position.z = 1.2;
  g.add(knob);
  knob.add(cyl(2.6, 1.0, mat('#1f2329', 0.5), 'z', [0, 0, 0.5]));
  knob.add(box(1.3, 4.6, 1.8, mat('#1f2329', 0.5), [0, 0, 1.6]));
  knob.add(box(0.35, 2.0, 0.1, flat('#ffffff'), [0, 1.2, 2.55], false));
  clickable(knob, op);
  const tex = canvasTex(10, 2, 30, (c, W, H) => {
    c.clearRect(0, 0, W, H);
    text(c, left, W * 0.18, H / 2, 34, '#111827', { align: 'center', weight: 800 });
    text(c, right, W * 0.82, H / 2, 34, '#111827', { align: 'center', weight: 800 });
  });
  const marks = new THREE.Mesh(new THREE.PlaneGeometry(10, 2), new THREE.MeshBasicMaterial({ map: tex, transparent: true }));
  marks.position.set(0, 4.6, 0.05);
  g.add(marks);
  let a = 0.75;
  return {
    set: (on: boolean, dt: number) => {
      a += ((on ? -0.75 : 0.75) - a) * Math.min(1, dt * 18);
      knob.rotation.z = a;
    },
  };
}

/** A rotating-mirror beacon. */
export function beacon(parent: THREE.Object3D, p: V3, color: string) {
  const g = at(new THREE.Group(), p);
  parent.add(g);
  g.add(cyl(3.6, 2, mat('#1f2329', 0.5), 'y', [0, 1, 0]));
  const lensOff = new THREE.MeshStandardMaterial({ color, roughness: 0.3, transparent: true, opacity: 0.55 });
  const lensOn = new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.7, roughness: 0.3, transparent: true, opacity: 0.8 });
  const lens = new THREE.Mesh(new THREE.CylinderGeometry(2.8, 3.2, 6, 32), lensOff);
  lens.position.y = 5;
  g.add(lens);
  g.add(cyl(2.8, 0.8, mat(color, 0.4), 'y', [0, 8.4, 0], 32, true, 1.6));
  const mirror = new THREE.Mesh(new THREE.BoxGeometry(3.4, 3.6, 0.5), flat('#fff7c2'));
  mirror.position.y = 5;
  g.add(mirror);
  return {
    set: (on: boolean, t: number) => {
      lens.material = on ? lensOn : lensOff;
      mirror.visible = on;
      mirror.rotation.y = t * 9;
    },
  };
}

export function screwRow(g: CanvasRenderingContext2D, y: number, n: number, W: number, light = false) {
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

export function led(p: V3, color: string, size = 0.7) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(size, size * 0.6, 0.3), flat(color));
  m.position.set(...p);
  return m;
}

/** A DI or DO card: 8 channel LEDs with their address and tag printed beside them. */
export function ioCard(title: string, rows: string[], p: V3) {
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
  const g = at(new THREE.Group(), p);
  g.add(plate(W, H, 9, mat(ANTHRACITE), face));
  const leds: THREE.Mesh[] = [];
  for (let i = 0; i < 8; i++) {
    const l = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.45, 0.3), ledOffMat);
    l.position.set(-W / 2 + 0.08 * W + 0.42, H / 2 - rowY(i) * H, 4.6);
    g.add(l);
    leds.push(l);
  }
  return { g, leds, set: (i: number, on: unknown) => (leds[i].material = on ? ledOnMat : ledOffMat) };
}

/** A compact PLC on a short DIN rail: CPU, DI card and DO card, on a back plate. */
export function miniPlc(parent: THREE.Object3D, p: V3, diRows: string[], doRows: string[]) {
  const g = at(new THREE.Group(), p);
  parent.add(g);
  g.add(box(40, 28, 1, mat('#eef0f2', 0.6, 0.15), [0, 0, -5.2]));
  g.add(box(36, 3.5, 0.8, mat('#c9ced5', 0.38, 0.45), [0, 0, -4.4]));
  const cpuFace = canvasTex(12, 18, 40, (c, w, h) => {
    c.fillStyle = ANTHRACITE;
    c.fillRect(0, 0, w, h);
    screwRow(c, h * 0.95, 6, w);
    text(c, 'CPU', w * 0.08, h * 0.12, 34, '#ffffff', { weight: 800 });
    text(c, 'PWR', w * 0.28, h * 0.32, 22, '#e6e9ee', { mono: true });
    c.fillStyle = '#14171c';
    c.fillRect(w * 0.12, h * 0.55, w * 0.42, h * 0.13);
  });
  g.add(plate(12, 18, 9, mat(ANTHRACITE), cpuFace, [-11, 0, 0]));
  g.add(led([-11 - 6 + 1.6, 9 - 0.32 * 18, 4.6], LED_ON));
  const di = ioCard('DI 8', diRows, [1.5, 0, 0]);
  const dq = ioCard('DO 8', doRows, [11.5, 0, 0]);
  g.add(di.g, dq.g);
  return { g, di, dq };
}

/** A pedestal-mounted control station: a grey box on a steel post. */
export function pedestalStation(parent: THREE.Object3D, x: number, z: number, w: number, h: number, top: number) {
  const steel = mat('#5a616b', 0.6, 0.2);
  parent.add(box(3.2, top - h, 3.2, steel, [x, (top - h) / 2, z]));
  parent.add(box(12, 0.8, 12, steel, [x, 0.4, z]));
  const g = at(new THREE.Group(), [x, top - h / 2, z]);
  parent.add(g);
  g.add(box(w, h, 10, mat('#e2e5e9', 0.65)));
  const face = new THREE.Group();
  face.position.z = 5;
  g.add(face);
  return face;
}

/** A flowing-liquid stream: a column whose texture scrolls downward. */
export function stream(parent: THREE.Object3D, r: number, color = '#5b9bea') {
  const tex = canvasTex(2, 8, 16, (c, w, h) => {
    c.fillStyle = color;
    c.fillRect(0, 0, w, h);
    c.fillStyle = 'rgba(255,255,255,0.45)';
    c.fillRect(w * 0.2, h * 0.1, w * 0.15, h * 0.35);
    c.fillRect(w * 0.6, h * 0.55, w * 0.12, h * 0.3);
  });
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 1, 16, 1, true), new THREE.MeshBasicMaterial({ map: tex }));
  parent.add(m);
  return {
    mesh: m,
    /** places the column from y0 down to y1 at (x, z) */
    set(on: boolean, x: number, z: number, y0: number, y1: number, dt: number) {
      m.visible = on && y0 > y1;
      if (!m.visible) return;
      const len = y0 - y1;
      m.scale.y = len;
      m.position.set(x, (y0 + y1) / 2, z);
      tex.repeat.set(1, len / 8);
      tex.offset.y += dt * 3;
    },
  };
}
