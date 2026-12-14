import { fasteners } from './hardware';
// Field and panel devices shared by the 3D plant scenes. Every panel part is a group whose origin
// sits on the panel face (z = 0) and protrudes toward +z, so it can be placed on any enclosure.
import * as THREE from 'three';
import { box, canvasTex, cyl, flat, grain, mat, plate, text } from './kit';
import type { Op } from './Scene3D';

export type V3 = [number, number, number];
export type Clickable = (obj: THREE.Object3D, op: Op) => void;

export const ANTHRACITE = '#30353d';
export const LED_ON = '#22e07a';
export const LED_OFF = '#4a515c';


export function ground(scene: THREE.Scene, size = 900) {
  const tile = canvasTex(1, 1, 512, (g, w, h) => {
    g.fillStyle = '#b7bab9';
    g.fillRect(0, 0, w, h);
    g.strokeStyle = '#929697';
    g.lineWidth = 2;
    g.strokeRect(0, 0, w, h);
    grain(g, w, h, 22);
  });
  tile.wrapS = tile.wrapT = THREE.RepeatWrapping;
  const span = Math.max(4000, size * 2);
  tile.repeat.set(span / 125, span / 125);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(span, span), new THREE.MeshStandardMaterial({ map: tile, roughness: 0.88 }));
  floor.userData.floor = true;
  floor.receiveShadow = true;
  floor.rotation.x = -Math.PI / 2;
  scene.add(floor);
}

function bezel(g: THREE.Object3D, r: number) {
  g.add(cyl(r + 0.12, 0.3, mat('#12161a'), 'z', [0, 0, 0.15]));
  g.add(cyl(r, 0.86, ringMat(), 'z', [0, 0, 0.71]));
  g.add(cyl(r - 0.06, 0.22, mat('#c4c9cc', 0.22, 0.85), 'z', [0, 0, 1.14]));
  g.add(cyl(r - 0.32, 0.18, ringMat(), 'z', [0, 0, 1.26]));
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
    g.strokeStyle = '#64696e';
    g.lineWidth = 5;
    g.strokeRect(0, 0, W, H);
    text(g, s, W / 2, H / 2 + 2, Math.min(51, W / (0.72 * s.length)), '#111827', { align: 'center', weight: 800 });
  });
  parent.add(plate(w, 2, 0.3, mat('#d4d8de'), t, [p[0], p[1], p[2] + 0.15]));
}

/** A 22 mm push button: flush cap, or a mushroom head for Stop. */
export function pushButton(parent: THREE.Object3D, p: V3, color: string, op: Op, clickable: Clickable, mushroom = false) {
  const g = at(new THREE.Group(), p);
  parent.add(g);
  bezel(g, 3.3);
  const cap = new THREE.Group();
  g.add(cap);
  if (mushroom) {
    cap.add(cyl(1.6, 1.6, mat('#7f1d1d', 0.5), 'z', [0, 0, 1.8], 32));
    cap.add(cyl(4.3, 1.8, mat(color, 0.45), 'z', [0, 0, 3.0], 48, 3.9));
  } else cap.add(cyl(2.5, 1.6, mat(color, 0.45), 'z', [0, 0, 1.6]));
  const lip = new THREE.Mesh(new THREE.TorusGeometry(mushroom ? 3.72 : 2.32, 0.13, 8, 40), mat(color, 0.28));
  lip.position.z = mushroom ? 3.88 : 2.37;
  cap.add(lip);
  clickable(cap, op);
  const travel = mushroom ? 1.1 : 0.9;
  return {
    set(pressed: boolean, dt: number) {
      cap.position.z += ((pressed ? -travel : 0) - cap.position.z) * (1 - Math.exp(-55 * dt));
    },
  };
}

/** Local glow fades to transparent at the edge, so nearby lettering stays readable. */
function glow(parent: THREE.Object3D, p: V3, diameter: number, color: string) {
  const falloff = canvasTex(1, 1, 64, (ctx, w) => {
    const grad = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    grad.addColorStop(0, '#ffffffcc');
    grad.addColorStop(0.42, '#ffffff49');
    grad.addColorStop(1, '#ffffff00');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, w);
  });
  const halo = new THREE.Mesh(new THREE.PlaneGeometry(diameter, diameter), flat(color, {
    map: falloff, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
  }));
  halo.position.set(...p);
  parent.add(halo);
  return halo;
}

export function indicator(parent: THREE.Object3D, p: V3, size: number) {
  const lens = mat('#303b39', 0.23);
  lens.emissive.set(LED_ON);
  const led = box(size, size * 0.58, 0.25, lens, p);
  parent.add(led);
  const halo = glow(parent, [p[0], p[1], p[2] + 0.14], size * 3.2, LED_ON);
  const set = (on: boolean) => {
    lens.emissiveIntensity = on ? 1.65 : 0;
    halo.visible = on;
  };
  set(false);
  return { set, lens: led };
}

/** A pilot lamp: black bezel and a dome lens that lights up. */
export function pilotLamp(parent: THREE.Object3D, p: V3, on: string, off: string, r = 2.1) {
  const g = at(new THREE.Group(), p);
  parent.add(g);
  bezel(g, r + 0.6);
  const onM = new THREE.MeshStandardMaterial({ color: on, emissive: on, emissiveIntensity: 0.85, roughness: 0.19 });
  const offM = mat(off, 0.19);
  const lens = new THREE.Mesh(new THREE.SphereGeometry(r, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), offM);
  lens.rotation.x = Math.PI / 2;
  lens.position.z = 1.3;
  lens.scale.y = 0.62;
  g.add(lens);
  const halo = glow(g, [0, 0, 1.32 + r * 0.62], r * 4.1, on);
  return {
    set(v: boolean) {
      halo.visible = v;
      lens.material = v ? onM : offM;
    },
  };
}

/** A two-position selector switch: the knob turns 45° each way. */
export function selector(parent: THREE.Object3D, p: V3, op: Op, clickable: Clickable, left = '0', right = '1') {
  const g = at(new THREE.Group(), p);
  parent.add(g);
  bezel(g, 3.3);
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
  g.add(cyl(2.8, 0.8, mat(color, 0.4), 'y', [0, 8.4, 0], 32, 1.6));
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
    g.save();
    g.translate(x, y);
    g.rotate(0.5 + i * 1.7);
    g.fillStyle = '#333b42';
    g.fillRect(-step * 0.2, -step * 0.034, step * 0.4, step * 0.068);
    g.restore();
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
      text(g, rows[i] ?? '', w * 0.25, h * rowY(i), Math.min(28, w * 1.12 / (rows[i]?.length || 1)), rows[i] ? '#e6e9ee' : '#7b8390', { mono: true, weight: 600 });
    }
  });
  const g = at(new THREE.Group(), p);
  g.add(plate(W, H, 9, mat(ANTHRACITE), face));
  const leds = Array.from({ length: 8 }, (_, i) =>
    indicator(g, [-W / 2 + 0.08 * W + 0.42, H / 2 - rowY(i) * H, 4.6], 0.75));
  return { g, set: (i: number, on: unknown) => leds[i].set(!!on) };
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
  g.add(box(w, h, 8, mat('#969da5', 0.54), [0, 0, -1]));
  g.add(box(w - 0.18, h - 0.18, 0.38, ringMat(), [0, 0, 3.14]));
  g.add(box(w, h, 1.7, mat('#dedfda', 0.45), [0, 0, 4.15]));
  fasteners(g, [-1, 1].flatMap(s => [[s * (w / 2 - 1.4), h / 2 - 1.4, 5], [s * (w / 2 - 1.4), 1.4 - h / 2, 5]] as V3[]));
  fasteners(parent, [[x-4, 0.8, z-4], [x+4, 0.8, z-4], [x-4, 0.8, z+4], [x+4, 0.8, z+4]], 0.76, 'y');
  const face = new THREE.Group();
  face.position.z = 5;
  g.add(face);
  return face;
}

/** A flowing-liquid stream: a column whose texture scrolls downward. */
export function stream(parent: THREE.Object3D, r: number, color = '#5b9bea') {
  const tex = canvasTex(2, 8, 48, (c, w, h) => {
    c.fillStyle = color;
    c.fillRect(0, 0, w, h);
    for (let i = 0; i < 32; i++) {
      const x = (i * 43) % w;
      const y = (i * 67) % h;
      const glint = c.createLinearGradient(x, y, x, y + 90);
      glint.addColorStop(0, '#ffffff00');
      glint.addColorStop(0.5, '#ffffff88');
      glint.addColorStop(1, '#ffffff00');
      c.fillStyle = glint;
      c.fillRect(x, y, 2, 90);
    }
  });
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 0.72, 1, 24, 1, true), new THREE.MeshStandardMaterial({
    map: tex, roughness: 0.12, transparent: true, opacity: 0.74, depthWrite: false,
  }));
  const ripples = [0, 0.5].map(phase => {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1, 0.04, 6, 32), flat('#e0f6ff', { transparent: true, depthWrite: false }));
    ring.rotation.x = Math.PI / 2;
    ring.renderOrder = 3;
    parent.add(ring);
    return { ring, phase };
  });
  parent.add(m);
  return {
    mesh: m,
    /** places the column from y0 down to y1 at (x, z) */
    set(on: boolean, x: number, z: number, y0: number, y1: number, dt: number) {
      m.visible = on && y0 > y1;
      for (const ripple of ripples) {
        const { ring } = ripple;
        ring.visible = m.visible;
        ripple.phase = (ripple.phase + dt * 1.65) % 1;
        ring.position.set(x, y1 + 0.35, z);
        ring.scale.setScalar(r * (0.8 + ripple.phase * 2.4));
        ring.material.opacity = 0.65 * (1 - ripple.phase);
      }
      if (!m.visible) return;
      const len = y0 - y1;
      m.scale.y = len;
      m.position.set(x, (y0 + y1) / 2, z);
      tex.repeat.set(1, len / 8);
      tex.offset.y = (tex.offset.y + dt * 8) % 1;
    },
  };
}

/** Individual numbered feed-through terminals clipped onto the lower rail. */
export function terminalStrip(parent: THREE.Object3D, x: number, count: number, blueIndex = -1) {
  for (let i = 0; i < count; i++) {
    const color = i === blueIndex ? '#4f7fd8' : '#b8bec6';
    const face = canvasTex(1.1, 10, 48, (g, w, h) => {
      g.fillStyle = color;
      g.fillRect(0, 0, w, h);
      for (const y of [0.12, 0.88]) screwRow(g, h * y, 1, w);
      for (const y of [0.23, 0.77]) {
        g.fillStyle = '#303438';
        g.fillRect(9, h * y - 10, w - 18, 20);
      }
      g.fillStyle = '#fff9e0';
      g.fillRect(1, h * 0.44, w - 2, h * 0.12);
      text(g, String(i + 1), w / 2, h / 2, 31, '#111827', { align: 'center', mono: true });
    });
    parent.add(plate(1.1, 10, 8, mat(color), face, [x + i * 1.2, -12, -5.6]));
  }
}
