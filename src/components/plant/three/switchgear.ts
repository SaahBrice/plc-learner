import * as THREE from 'three';
import { box, canvasTex, cyl, mat, plate, text, tube } from './kit';
import { indicator, terminalStrip, type V3 } from './parts3d';

/** Wires terminate inside the covered duct. Only the visible tails and their sleeves are modelled. */
function tail(parent: THREE.Object3D, [x, y, z]: V3, ductY: number, label: string, jacket: THREE.Material) {
  const sign = Math.sign(ductY - y);
  const reach = Math.min(1.65, Math.abs(ductY - y) * 0.48);
  const end = y + sign * reach;
  // Keep the insulated straight section inside the sleeve, then bend into the slot.
  const turn = Math.min(0.55, Math.abs(ductY - end) / 3);
  const path: V3[] = [
    [x, end - sign * 0.1, z],
    [x, end + sign * turn, z - 0.22],
    [x, ductY - sign * 0.8, -4.8],
    [x, ductY, -5.2],
  ];
  parent.add(tube(path, 0.22, jacket, 0.3).mesh);
  const sleeve = canvasTex(0.7, reach, 100, (g, w, h) => {
    g.fillStyle = '#fcf5dd';
    g.fillRect(0, 0, w, h);
    g.translate(w / 2, h / 2);
    if (label.length > 1) g.rotate(-Math.PI / 2);
    text(g, label, 0, 0, Math.min(58, h / (label.length * 0.68)), '#131815', { align: 'center', mono: true });
  });
  parent.add(plate(0.7, reach, 0.68, mat('#e0dbc9'), sleeve, [x, (y + end) / 2, z]));
}

export function ioTails(parent: THREE.Object3D, center: number, addresses: string[]) {
  const blue = mat('#205aad', 0.46);
  addresses.forEach((address, i) => {
    // Split a dense card across the upper and lower terminal banks.
    const upper = i >= 5;
    tail(parent, [center - 3.6 + (i % 5) * 1.8, upper ? 25.5 : 7.5, -1.6], upper ? 29.5 : 3.9, address, blue);
  });
}

export function powerTails(parent: THREE.Object3D, x: number, overload: boolean, breaker = false) {
  const black = mat('#222429', 0.48);
  const blue = mat('#205aad', 0.46);
  const pitch = breaker ? 1.8 : 2.25;
  const top = breaker ? -5.5 : 0;
  const bottom = breaker ? -14.5 : overload ? -20.5 : -12;
  for (let i = 0; i < 3; i++) {
    const px = x + (i - (breaker ? 1 : 1.5)) * pitch;
    tail(parent, [px, top, breaker ? -3.4 : -0.5], 2.3, String(1 + i * 2), black);
    tail(parent, [overload ? x + (i - 1) * 2.8 : px, bottom, breaker ? -3.4 : overload ? -2.35 : -0.5], -29.5, String(2 + i * 2), black);
  }
  if (!breaker) {
    tail(parent, [x + 3.375, top, -0.5], 2.3, 'A1', blue);
    // A2 leaves behind the overload when it is fitted.
    if (!overload) tail(parent, [x + 3.375, bottom, -0.5], -29.5, 'A2', blue);
    else {
      parent.add(tube([[x + 3.375, -12, -1], [x + 4.95, -12.9, -1], [x + 5, -15, -1], [x + 5, -26, -3], [x + 5, -29, -5]], 0.22, blue).mesh);
    }
  }
}

/** Shared moulded contactor. The moving contact flag and the coil lamp read independent signals. */
export function contactorModule(tag: string, desc: string, showNumbers = true) {
  const g = new THREE.Group();
  g.name = tag;
  const housing = mat('#c8ccca', 0.48);
  const dark = mat('#252a2c', 0.52);
  const screw = mat('#bcc0bf', 0.32, 0.76);
  g.add(box(9, 12, 7.6, dark, [0, 0, -1.2]));
  g.add(box(8.9, 11.9, 2.25, housing, [0, 0, 3.68]));
  const topPins = showNumbers ? ['1/L1', '3/L2', '5/L3', 'A1'] : ['', '', '', 'A1'];
  const bottomPins = showNumbers ? ['2/T1', '4/T2', '6/T3', 'A2'] : ['', '', '', 'A2'];
  const face = canvasTex(8.9, 7.9, 90, (ctx, w, h) => {
    ctx.fillStyle = '#e4e6e2';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#15605b';
    ctx.fillRect(0, h * 0.148, w, h * 0.045);
    for (let i = 0; i < 4; i++) {
      const px = w * (i + 0.5) / 4;
      for (const [label, y] of [[topPins[i], 0.08], [bottomPins[i], 0.93]] as const) {
        text(ctx, label, px, h * y, 52, '#192329', { mono: true, align: 'center' });
      }
    }
    text(ctx, 'COIL', w * 0.86, h * 0.41, 37, '#28343b', { align: 'center', mono: true });
    text(ctx, desc, w / 2, h * 0.81, Math.min(50, w * 1.38 / desc.length), '#152127', { align: 'center', mono: true });
  });
  g.add(plate(8.9, 7.9, 0.7, housing, face, [0, 0, 5.1]));
  for (const sign of [-1, 1]) {
    const y = sign * 4.95;
    for (let i = 0; i < 4; i++) {
      const x = (i - 1.5) * 2.25;
      g.add(cyl(0.83, 0.18, dark, 'z', [x, y, 4.85], 24));
      g.add(cyl(0.59, 0.15, screw, 'z', [x, y, 4.98], 20));
      const slot = box(1.05, 0.14, 0.04, dark, [x, y, 5.07], false);
      slot.rotation.z = sign * (i * 1.73 + 0.6);
      g.add(slot);
      if (i < 3) g.add(box(0.17, 1.95, 0.65, housing, [x + 1.125, y, 5]));
    }
  }
  const id = canvasTex(2.6, 1.55, 90, (ctx, w, h) => {
    ctx.fillStyle = '#fffcef';
    ctx.fillRect(0, 0, w, h);
    text(ctx, tag.trim() ? '-' + tag : '24 V', w / 2, h / 2, 91, '#14191d', { mono: true, align: 'center' });
  });
  g.add(box(2.8, 1.85, 0.28, dark, [-2.84, 1.22, 5.55]));
  g.add(plate(2.6, 1.55, 0.14, housing, id, [-2.84, 1.22, 5.74]));
  const coil = indicator(g, [3.2, 1.42, 5.6], 1.05);
  coil.lens.name = 'coil';
  const flagTex = canvasTex(1.8, 2.8, 80, (c, w, h) => {
    c.fillStyle = '#ffffff';
    c.fillRect(0, 0, w, h / 2);
    c.fillStyle = '#168849';
    c.fillRect(0, h / 2, w, h / 2);
    text(c, 'O', w / 2, h / 4, 76, '#111827', { align: 'center' });
    text(c, 'I', w / 2, h * 0.75, 76, '#ffffff', { align: 'center' });
  });
  g.add(box(2.68, 3.95, 0.7, dark, [0, 0.36, 5.78]));
  const flag = plate(1.8, 2.8, 0.12, dark, flagTex);
  flag.name = 'contacts';
  g.add(flag);
  for (const sign of [-1, 1]) g.add(box(2.56, 1.48, 0.35, housing, [0, 0.36 + sign * 1.44, 6.46]));
  let travel = 0;
  return {
    g,
    set(closed: boolean, coilOn: boolean, dt: number) {
      travel += (Number(closed) - travel) * (1 - Math.exp(-dt * 38));
      flag.position.set(0, 0.36 - 0.7 + travel * 1.4, 6.21);
      coil.set(coilOn);
    },
  };
}

export function overloadTrim(parent: THREE.Object3D) {
  const rim = mat('#454d54', 0.48);
  for (const x of [-2.8, 0, 2.8]) parent.add(box(1.7, 0.65, 2, rim, [x, -4, 2.25]));
  parent.add(box(7.5, 0.65, 5, rim, [0, 4.25, 1]));
  parent.add(cyl(1.28, 0.25, rim, 'z', [-2.6, 0.1, 5.09]));
  for (let i = 0; i < 9; i++) {
    const angle = -Math.PI * 0.75 + i * Math.PI * 1.5 / 8;
    const mark = box(0.08, i % 2 ? 0.18 : 0.32, 0.05, rim,
      [-2.6 + Math.sin(angle) * 1.52, 0.1 + Math.cos(angle) * 1.52, 5.02], false);
    mark.rotation.z = -angle;
    parent.add(mark);
  }
  parent.add(box(0.24, 1.05, 0.1, mat('#fafafa'), [-2.6, 0.5, 5.65], false));
  parent.add(box(1.65, 1, 0.2, rim, [3.1, 2.9, 5.05]));
}

export function cableGland(parent: THREE.Object3D, x: number, z: number) {
  const collar = mat('#555e64', 0.38, 0.48);
  parent.add(cyl(1.8, 1.4, collar, 'y', [x, -38.65, z], 6));
  parent.add(cyl(1.47, 1.8, mat('#24292c'), 'y', [x, -40, z], 16));
  parent.add(cyl(1.64, 1.3, collar, 'y', [x, -40.65, z], 8));
}

export function wiredStrip(parent: THREE.Object3D, x: number, count: number, used: number, blueIndex = -1) {
  terminalStrip(parent, x, count, blueIndex);
  const wire = mat('#28589b', 0.5);
  for (let i = 0; i < Math.min(used, count); i++) {
    const px = x + i * 1.2;
    tail(parent, [px, -7, -2.6], 3.9, String(i + 1), wire);
    tail(parent, [px, -17, -2.6], -29.5, String(i + 1), wire);
  }
  const tag = canvasTex(3.2, 1.6, 72, (g, w, h) => {
    g.fillStyle = '#fff9e0';
    g.fillRect(0, 0, w, h);
    text(g, '-X1', w / 2, h / 2, 81, '#171b1e', { align: 'center', mono: true });
  });
  parent.add(plate(3.2, 1.6, 0.24, mat('#888b8e'), tag, [x + 1, 3.2, -3.85]));
}
