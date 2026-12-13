// The 3D view of a wired plant, built from its drawing: the control cabinet with the PLC (DI and DO
// cards labelled from the I/O list, live channel LEDs), breakers, contactors with their contact flag
// and coil LED, overload relays under their contactor, a terminal strip; a control station with the
// buttons, selectors and lamps; and the motors and heaters in the room. Every device carries the
// tag of the drawing (-K1, -F2…), so the drawing and the hardware can be matched one to one.
// Units are centimetres.
import * as THREE from 'three';
import type { DeviceDef } from '../../../../engine/schematic';
import type { WiredPlant } from '../../../../plants/wired';
import { box, callout, canvasTex, cyl, flat, mat, plate, setText, text, tube, type Callout } from './kit';
import { duct } from './motorStarterScene';
import { ANTHRACITE, LED_OFF, LED_ON, ground, ioCard, led, ledOffMat as ledOff, ledOnMat as ledOn, legend, pedestalStation, pilotLamp, pushButton, screwRow, selector, type Clickable, type V3 } from './parts3d';
import type { SceneBuilder } from './Scene3D';
import { ADDONS } from './cabinetAddons';

const LIGHT = '#e4e7eb';

function lampColor(desc: string): [string, string] {
  if (/red/i.test(desc)) return ['#f87171', '#6b2a2a'];
  if (/yellow|amber/i.test(desc)) return ['#fbbf24', '#5c4612'];
  if (/white/i.test(desc)) return ['#f8fafc', '#6b7280'];
  if (/blue/i.test(desc)) return ['#60a5fa', '#1e3a6b'];
  return ['#4ade80', '#245c3b'];
}

/** Short legend text for a device on the station: the first word of its description. */
function legendOf(d: DeviceDef) {
  const w = d.desc.replace(/\(.*?\)/g, '').trim().split(/[ ,]/)[0];
  return `${d.tag} ${w}`.toUpperCase().slice(0, 12);
}

// ------------------------------------------------------------------ cabinet modules

function mcbModule(tag: string, clickable: Clickable) {
  const face = canvasTex(5.4, 9, 40, (g, w, h) => {
    g.fillStyle = '#f5f5f2';
    g.fillRect(0, 0, w, h);
    screwRow(g, h * 0.08, 3, w, true);
    screwRow(g, h * 0.92, 3, w, true);
    text(g, `-${tag}`, w * 0.5, h * 0.25, 24, '#111827', { align: 'center', weight: 800 });
    text(g, 'C16', w * 0.5, h * 0.75, 22, '#374151', { align: 'center', mono: true });
  });
  const g = new THREE.Group();
  g.add(plate(5.4, 9, 7, mat('#f5f5f2'), face));
  const lever = box(1.2, 1.8, 1.6, mat('#1f2937'), [0, 0.8, 4.2]);
  g.add(lever);
  clickable(lever, { name: 'RESET_BREAKER', kind: 'tap' });
  // a tripped breaker drops its lever and shows a red flag
  const flag = box(1.6, 0.8, 0.3, flat('#ef4444'), [1.8, 3.2, 3.6], false);
  g.add(flag);
  return {
    g,
    set(tripped: boolean) {
      lever.position.y = tripped ? -0.8 : 0.8;
      flag.visible = tripped;
    },
  };
}

function contactorModule(tag: string, desc: string) {
  const face = canvasTex(9, 12, 40, (g, w, h) => {
    g.fillStyle = '#e2e5e9';
    g.fillRect(0, 0, w, h);
    screwRow(g, h * 0.07, 4, w, true);
    screwRow(g, h * 0.93, 4, w, true);
    text(g, '1/L1  3/L2  5/L3   A1', w * 0.5, h * 0.16, 15, '#374151', { align: 'center', mono: true });
    text(g, '2/T1  4/T2  6/T3   A2', w * 0.5, h * 0.84, 15, '#374151', { align: 'center', mono: true });
    text(g, `-${tag}`, w * 0.08, h * 0.27, 28, '#111827', { weight: 800 });
    text(g, desc.slice(0, 22), w * 0.5, h * 0.72, 14, '#4b5563', { align: 'center', mono: true });
  });
  const g = new THREE.Group();
  g.add(plate(9, 12, 10, mat('#8d949d'), face));
  const raised = mat('#cfd4da', 0.7);
  g.add(box(5, 4.6, 1.2, raised, [0, 0.2, 5.6]));
  // contact indicator: white "O" while open, green "I" once the contacts have closed
  const flagTex = canvasTex(2, 3, 80, (c, w, h) => {
    c.fillStyle = '#ffffff';
    c.fillRect(0, 0, w, h / 2);
    c.fillStyle = '#16a34a';
    c.fillRect(0, h / 2, w, h / 2);
    text(c, 'O', w / 2, h / 4, 64, '#111827', { align: 'center', weight: 800 });
    text(c, 'I', w / 2, (3 * h) / 4, 64, '#ffffff', { align: 'center', weight: 800 });
  });
  const flag = new THREE.Mesh(new THREE.BoxGeometry(2, 3, 0.4), [raised, raised, raised, raised, flat('#ffffff', { map: flagTex }), raised]);
  flag.position.set(0, -0.55, 6.35);
  g.add(flag);
  g.add(box(2.8, 1.5, 0.4, raised, [0, 1.75, 6.7], false));
  g.add(box(2.8, 1.5, 0.4, raised, [0, -1.35, 6.7], false));
  const coil = led([3.2, 3.9, 5.15], LED_OFF, 0.8);
  g.add(coil);
  let y = 0;
  return {
    g,
    set(closed: boolean, coilOn: boolean, dt: number) {
      y += ((closed ? 1.5 : 0) - y) * Math.min(1, dt * 30);
      flag.position.y = -0.55 + y;
      coil.material = coilOn ? ledOn : ledOff;
    },
  };
}

function overloadModule(tag: string, clickable: Clickable) {
  const face = canvasTex(9, 8, 40, (g, w, h) => {
    g.fillStyle = '#e8eaed';
    g.fillRect(0, 0, w, h);
    screwRow(g, h * 0.9, 4, w, true);
    text(g, `-${tag}`, w * 0.08, h * 0.14, 26, '#111827', { weight: 800 });
    text(g, '95 96 97 98', w * 0.08, h * 0.72, 15, '#4b5563', { mono: true });
    text(g, 'TRIP', w * 0.6, h * 0.14, 16, '#374151', { mono: true });
    text(g, 'TEST/RESET', w * 0.44, h * 0.5, 14, '#374151', { mono: true });
  });
  const g = new THREE.Group();
  g.add(plate(9, 8, 10, mat('#8d949d'), face));
  g.add(cyl(1.1, 0.6, mat('#2563eb', 0.5), 'z', [-2.6, 0.1, 5.3]));
  const ok = flat('#22c55e');
  const bad = flat('#ef4444');
  const tripFlag = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.8, 0.3), ok);
  tripFlag.position.set(3.1, 2.9, 5.15);
  g.add(tripFlag);
  const btn = cyl(0.8, 0.8, mat('#2563eb', 0.45), 'z', [1.2, -0.6, 5.4]);
  g.add(btn);
  clickable(btn, { name: tag, kind: 'toggle', get: (p) => (p as WiredPlant).sim.dev[tag].tripped });
  return {
    g,
    set(tripped: boolean) {
      tripFlag.material = tripped ? bad : ok;
      btn.position.z = tripped ? 6.0 : 5.4;
    },
  };
}

// ------------------------------------------------------------------ field equipment

export function motorModel(parent: THREE.Object3D, x: number, d: DeviceDef, base = true) {
  const AY = 17;
  const g = new THREE.Group();
  g.position.x = x;
  parent.add(g);
  if (base) g.add(box(56, 3, 26, mat('#4b525c', 0.6, 0.2), [8, 1.5, 0]));
  const body = mat('#2f5f9f', 0.55);
  g.add(cyl(10.5, 30, body, 'x', [0, AY, 0], 48));
  for (let i = 0; i < 22; i++) {
    const a = (i / 22) * Math.PI * 2;
    if (Math.abs(Math.sin(a) + 1) < 0.25) continue;
    const fin = new THREE.Mesh(new THREE.BoxGeometry(28, 0.7, 2.2), body);
    fin.position.set(0, AY + Math.sin(a) * 11.2, Math.cos(a) * 11.2);
    fin.rotation.x = -a + Math.PI / 2;
    g.add(fin);
  }
  g.add(cyl(11.6, 8, mat('#9aa1a9', 0.55, 0.15), 'x', [-19, AY, 0], 48));
  g.add(cyl(10.8, 2.4, body, 'x', [16.2, AY, 0], 48));
  g.add(box(10, 7, 10, body, [2, AY + 13.5, 0]));
  for (const fx of [-10, 10]) g.add(box(5, AY - 7, 22, body, [fx, 3 + (AY - 7) / 2, 0]));
  const rating = canvasTex(10, 4.6, 36, (c, w, h) => {
    c.fillStyle = '#eceef1';
    c.fillRect(0, 0, w, h);
    c.strokeStyle = '#6b7280';
    c.lineWidth = 3;
    c.strokeRect(4, 4, w - 8, h - 8);
    text(c, `-${d.tag}  3~ motor`, 14, h * 0.27, 24, '#111827', { weight: 800 });
    text(c, d.desc.slice(0, 22), 14, h * 0.62, 18, '#374151', { mono: true });
  });
  g.add(plate(10, 4.6, 0.3, mat('#d1d5db'), rating, [0, AY + 2, 11.6]));
  const spin = new THREE.Group();
  spin.position.set(0, AY, 0);
  g.add(spin);
  spin.add(cyl(1.6, 9, mat('#c7ccd3', 0.35, 0.5), 'x', [21.5, 0, 0], 24, false));
  spin.add(cyl(4.2, 3, mat('#5b6470', 0.5, 0.3), 'x', [26, 0, 0], 32));
  spin.add(box(3.4, 1.2, 0.5, flat('#facc15'), [26, 0, 4.25], false)); // the paint mark shows rotation
  let speed = 0;
  let angle = 0;
  return {
    g,
    anchor: [x, AY + 17.5, 3] as V3,
    speed: () => speed,
    set(state: string, dir: number, dt: number) {
      const target = state === 'run' || state === 'delta' ? 1 : state === 'star' ? 0.55 : 0;
      speed += (target * dir - speed) * Math.min(1, dt * 1.6);
      angle += speed * Math.PI * 2 * 2.2 * dt;
      spin.rotation.x = angle;
    },
  };
}

function heaterModel(parent: THREE.Object3D, x: number, d: DeviceDef) {
  const g = new THREE.Group();
  g.position.set(x, 0, 0);
  parent.add(g);
  const steel = mat('#c9cfd7', 0.45, 0.3);
  for (const sx of [-14, 14]) g.add(box(3, 20, 3, mat('#5a616b', 0.6, 0.2), [sx, 10, 0]));
  g.add(box(36, 26, 24, steel, [0, 33, -1]));
  g.add(box(30, 18, 0.6, mat('#2a2f36', 0.6), [0, 33, 11.3], false));
  const cold = mat('#7c838c', 0.5, 0.4);
  const hot = new THREE.MeshStandardMaterial({ color: '#fb923c', emissive: '#f97316', emissiveIntensity: 0.9, roughness: 0.4 });
  const rods: THREE.Mesh[] = [];
  for (let i = 0; i < 3; i++) {
    const r = cyl(0.9, 26, cold, 'x', [0, 27 + i * 6, 11.8], 16, false);
    g.add(r);
    rods.push(r);
  }
  const name = canvasTex(14, 4, 30, (c, w, h) => {
    c.fillStyle = '#eceef1';
    c.fillRect(0, 0, w, h);
    text(c, `-${d.tag}  ${d.desc}`.slice(0, 26), 10, h / 2, 22, '#111827', { weight: 800 });
  });
  g.add(plate(14, 4, 0.3, mat('#d1d5db'), name, [0, 48, 11]));
  return {
    anchor: [x, 46, 11] as V3,
    set(on: boolean) {
      for (const r of rods) r.material = on ? hot : cold;
    },
  };
}

// ------------------------------------------------------------------ the scene

export const buildCabinet: SceneBuilder = (scene, clickable, p0) => {
  const plant = p0 as WiredPlant;
  const def = plant.sim.def;
  const io = plant.def.io;

  // devices on the lower DIN rail, in the order of the power circuit
  const power = def.sheets.find((s) => s.kind === 'power');
  const order: string[] = [];
  if (power) {
    const els = [...power.els].sort((a, b) => a.at[0] - b.at[0] || a.at[1] - b.at[1]);
    for (const e of els) if (!order.includes(e.tag)) order.push(e.tag);
  }
  for (const d of def.devices) if (!order.includes(d.tag)) order.push(d.tag);
  const byTag = (t: string) => def.devices.find((d) => d.tag === t)!;
  const railKinds = new Set(['mcb', 'contactor', 'relay', 'timer', 'timerOff']);
  const railTags = order.filter((t) => railKinds.has(byTag(t).kind));
  const width = (t: string) => (byTag(t).kind === 'mcb' ? 5.4 : 9);
  const railLen = railTags.reduce((s, t) => s + width(t) + 2.2, 0) + 16;
  const CWID = Math.max(64, railLen + 14);
  const CX = -40 - CWID / 2;
  const CY = 68;

  // ---------------- cabinet shell, stand and mounting plate
  const cab = new THREE.Group();
  cab.position.set(CX, CY, 0);
  scene.add(cab);
  const shell = mat('#dde1e6', 0.7);
  cab.add(box(CWID, 76, 1.2, shell, [0, 0, -11.4]));
  cab.add(box(1.2, 76, 24, shell, [-CWID / 2 + 0.6, 0, 0]));
  cab.add(box(1.2, 76, 24, shell, [CWID / 2 - 0.6, 0, 0]));
  cab.add(box(CWID, 1.2, 24, shell, [0, 37.4, 0]));
  cab.add(box(CWID, 1.2, 24, shell, [0, -37.4, 0]));
  cab.add(box(CWID - 2.4, 73.6, 0.8, mat('#eef0f2', 0.6, 0.15), [0, 0, -10.4]));
  const steel = mat('#5a616b', 0.6, 0.2);
  for (const sx of [-CWID / 2 + 8, CWID / 2 - 8]) {
    scene.add(box(3, CY - 38, 3, steel, [CX + sx, (CY - 38) / 2, -6]));
    scene.add(box(8, 0.8, 14, steel, [CX + sx, 0.4, -4]));
  }
  cab.add(duct(CWID - 2.4, true, [0, 31, -7]));
  cab.add(duct(CWID - 10, true, [0, 2.5, -7]));
  cab.add(duct(CWID - 2.4, true, [0, -30.5, -7]));
  cab.add(duct(53, false, [-CWID / 2 + 4.5, 0.25, -7]));
  cab.add(duct(53, false, [CWID / 2 - 4.5, 0.25, -7]));
  const rail = mat('#c9ced5', 0.38, 0.45);
  cab.add(box(CWID - 14, 3.5, 0.8, rail, [0, 16.5, -9.6]));
  cab.add(box(CWID - 14, 3.5, 0.8, rail, [0, -12, -9.6]));

  // ---------------- upper rail: PSU, CPU, DI, DO
  const rowZ = -5.1;
  const x0 = -CWID / 2 + 12;
  const psuFace = canvasTex(9, 18, 40, (g, w, h) => {
    g.fillStyle = LIGHT;
    g.fillRect(0, 0, w, h);
    screwRow(g, h * 0.05, 3, w, true);
    screwRow(g, h * 0.95, 3, w, true);
    text(g, 'PSU', w * 0.1, h * 0.17, 32, '#1f2937', { weight: 800 });
    text(g, '24 V DC', w * 0.1, h * 0.26, 26, '#374151', { mono: true });
    g.fillStyle = '#b9bfc7';
    for (let i = 0; i < 9; i++) g.fillRect(w * 0.12, h * (0.6 + i * 0.03), w * 0.76, 5);
  });
  cab.add(plate(9, 18, 9, mat(LIGHT), psuFace, [x0, 16.5, rowZ]));
  const cpuFace = canvasTex(12, 18, 40, (g, w, h) => {
    g.fillStyle = ANTHRACITE;
    g.fillRect(0, 0, w, h);
    screwRow(g, h * 0.95, 6, w);
    text(g, '-A1', w * 0.08, h * 0.12, 34, '#ffffff', { weight: 800 });
    text(g, 'PLC CPU', w * 0.08, h * 0.2, 20, '#aab2bf', { mono: true });
    text(g, 'RUN', w * 0.28, h * 0.32, 22, '#e6e9ee', { mono: true });
  });
  cab.add(plate(12, 18, 9, mat(ANTHRACITE), cpuFace, [x0 + 11, 16.5, rowZ]));
  cab.add(led([x0 + 11 - 6 + 1.6, 16.5 + 9 - 0.32 * 18, -0.45], LED_ON));
  const ins = io.filter((p) => p.dir === 'in');
  const outs = io.filter((p) => p.dir === 'out');
  const short = (a: string) => a.replace('%IX', 'I').replace('%QX', 'Q');
  const di = ioCard('DI 8', ins.map((p) => `${short(p.address)} ${p.name}`), [x0 + 22, 16.5, rowZ]);
  const dq = ioCard('DO 8', outs.map((p) => `${short(p.address)} ${p.name}`), [x0 + 32, 16.5, rowZ]);
  cab.add(di.g, dq.g);
  const blue = mat('#1f4fbf', 0.55);
  for (const [xc, n] of [
    [x0 + 22, ins.length],
    [x0 + 32, outs.length],
  ] as const)
    for (let i = 0; i < n; i++) {
      const x = xc - 3.6 + i * 1.8;
      cab.add(tube([[x, 7.6, -1.5], [x, 6.4, -2.6], [x + 0.3, 4.8, -5]], 0.32, blue).mesh);
    }

  // ---------------- lower rail: breakers, contactors (overloads hang under their contactor)
  const contactors: Record<string, ReturnType<typeof contactorModule>> = {};
  const overloads: Record<string, ReturnType<typeof overloadModule>> = {};
  const breakers: Record<string, ReturnType<typeof mcbModule>> = {};
  const callouts: Callout[] = [];
  let x = -CWID / 2 + 10;
  const KY = -6;
  const olTags = order.filter((t) => byTag(t).kind === 'overload');
  const olUnder: Record<string, string> = {};
  if (power) {
    // an overload sits under the contactor that feeds it in the same power path
    for (const ol of olTags) {
      const e = power.els.find((x) => x.tag === ol);
      const k = power.els.filter((x) => x.kind === 'main3' && e && x.at[0] === e.at[0] && x.at[1] < e.at[1]).pop();
      if (k) olUnder[k.tag] = ol;
    }
  }
  for (const t of railTags) {
    const d = byTag(t);
    const w = width(t);
    const cx = x + w / 2;
    if (d.kind === 'mcb') {
      const m = mcbModule(t, clickable);
      m.g.position.set(cx, -10, -6.1);
      cab.add(m.g);
      breakers[t] = m;
    } else {
      const k = contactorModule(t, d.desc);
      k.g.position.set(cx, KY, -4.6);
      cab.add(k.g);
      contactors[t] = k;
      callouts.push(callout(`<b>-${t}</b> ${d.kind}`, [CX + cx + 3, CY + KY - 2, 1.5], 'bottom'));
      const ol = olUnder[t];
      if (ol) {
        const o = overloadModule(ol, clickable);
        o.g.position.set(cx, KY - 10.5, -4.6);
        cab.add(o.g);
        overloads[ol] = o;
      }
    }
    x += w + 2.2;
  }
  // terminal strip X1
  const tFace = canvasTex(1.1, 10, 40, (g, w, h) => {
    g.fillStyle = '#b8bec6';
    g.fillRect(0, 0, w, h);
    for (const yy of [0.15, 0.85]) {
      g.fillStyle = '#2b3038';
      g.fillRect(w * 0.15, h * yy - 9, w * 0.7, 18);
    }
  });
  const nT = Math.min(14, Math.max(8, io.length + 3));
  const tx0 = Math.max(x + 2, CWID / 2 - 8 - nT * 1.2);
  for (let i = 0; i < nT; i++) cab.add(plate(1.1, 10, 8, mat('#b8bec6'), tFace, [tx0 + i * 1.2, -12, -5.6]));

  // ---------------- control station: lamps on top, operator devices below
  const opKinds = new Set(['button', 'estop', 'selector']);
  const ops = def.devices.filter((d) => opKinds.has(d.kind));
  const lamps = def.devices.filter((d) => d.kind === 'lamp');
  const cols = Math.max(ops.length, lamps.length, 2);
  const SW = cols * 10 + 4;
  const SX = -20 + SW / 2;
  const st = pedestalStation(scene, SX, 0, SW, 40, 86);
  const colX = (i: number, n: number) => (i - (n - 1) / 2) * 10;
  const lampSet = lamps.map((d, i) => {
    const [on, off] = lampColor(d.desc);
    legend(st, `${d.tag}`, [colX(i, lamps.length), 7.5, 0], 7);
    return { tag: d.tag, l: pilotLamp(st, [colX(i, lamps.length), 13, 0], on, off) };
  });
  const opSet = ops.map((d, i) => {
    const px = colX(i, ops.length);
    legend(st, legendOf(d), [px, -12, 0], 9);
    if (d.kind === 'selector') return { tag: d.tag, sel: selector(st, [px, -3, 0], { name: d.tag, kind: 'toggle', get: (p) => (p as WiredPlant).sim.dev[d.tag].pressed }, clickable) };
    if (d.kind === 'estop')
      return { tag: d.tag, pb: pushButton(st, [px, -3, 0], '#dc2626', { name: d.tag, kind: 'toggle', get: (p) => (p as WiredPlant).sim.dev[d.tag].pressed }, clickable, true) };
    const red = /stop/i.test(d.desc);
    return { tag: d.tag, pb: pushButton(st, [px, -3, 0], red ? '#dc2626' : /reverse|black/i.test(d.desc) ? '#1f2937' : '#16a34a', { name: d.tag, kind: 'hold' }, clickable) };
  });
  scene.add(tube([[CX + CWID / 2 - 6, CY - 38, 2], [CX + CWID / 2 - 6, 12, 4], [SX - 8, 1, 8], [SX, 1, 2], [SX, 3, 0]], 0.7, mat('#8a929c', 0.6)).mesh);

  // ---------------- machines in the room
  const addon = ADDONS[plant.def.id];
  const machines = def.devices.filter((d) => (d.kind === 'motor' || d.kind === 'heater') && !addon?.claims.includes(d.tag));
  const powerFlow = canvasTex(4, 1, 32, (g, w, h) => {
    g.fillStyle = '#22262d';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#22c55e';
    g.fillRect(0, h * 0.15, w * 0.45, h * 0.7);
  });
  powerFlow.wrapS = powerFlow.wrapT = THREE.RepeatWrapping;
  const cableOff = mat('#22262d', 0.6);
  const cableOn = new THREE.MeshStandardMaterial({ map: powerFlow, roughness: 0.6 });
  let mx = SX + SW / 2 + 42;
  const machineSet = machines.map((d, i) => {
    const z = 0;
    const m = d.kind === 'motor' ? motorModel(scene, mx, d) : heaterModel(scene, mx, d);
    const c = tube([[CX + CWID / 2 - 12 + i * 2, CY - 38, 1], [CX + CWID / 2 - 12 + i * 2, 4, 3 + i * 3], [mx - 22, 1.1, 16 + i * 3], [mx, 1.1, 16], [mx + (d.kind === 'motor' ? 2 : 0), d.kind === 'motor' ? 29 : 20, z + (d.kind === 'motor' ? 4 : 8)]], 0.9, cableOff);
    scene.add(c.mesh);
    const lbl = callout(`<b>-${d.tag}</b> ${d.kind}`, m.anchor);
    const state = document.createElement('span');
    lbl.el.append(' ', state);
    callouts.push(lbl);
    const out = { d, m, cable: c.mesh, state, x: mx };
    mx += d.kind === 'motor' ? 74 : 54;
    return out;
  });
  powerFlow.repeat.set(30, 1);
  const ad = addon?.build(scene, mx, clickable, plant);
  if (ad) {
    callouts.push(...ad.callouts);
    mx = ad.end;
  }
  // limit switches no add-on has placed: a switch on a post, operated by clicking it
  const placed = new Set(addon?.claims ?? []);
  const limits = def.devices.filter((d) => d.kind === 'limit' && !placed.has(d.tag)).map((d) => {
    const x = mx;
    mx += 30;
    scene.add(box(3, 40, 3, mat('#5a616b', 0.6, 0.2), [x, 20, 0]));
    const body = box(6, 8, 5, mat('#e5b218', 0.6), [x, 44, 0]);
    scene.add(body);
    const arm = new THREE.Group();
    arm.position.set(x, 48, 3);
    scene.add(arm);
    arm.add(box(0.8, 8, 0.8, mat('#30353d'), [0, 4, 0]));
    arm.add(cyl(1.6, 1.2, mat('#1f2329'), 'z', [0, 8, 0]));
    clickable(body, { name: d.tag, kind: 'toggle', get: (p) => (p as WiredPlant).sim.dev[d.tag].pressed });
    clickable(arm, { name: d.tag, kind: 'toggle', get: (p) => (p as WiredPlant).sim.dev[d.tag].pressed });
    callouts.push(callout(`<b>-${d.tag}</b> ${d.desc.split(',')[0].toLowerCase()}`, [x, 50, 3], 'bottom'));
    return { d, arm };
  });

  callouts.unshift(callout('<b>-A1</b> PLC', [CX + x0 + 27, CY + 26, -0.5]), callout(`<b>${ops.map((d) => d.tag).join(' ')}</b> station`, [SX + SW / 2 - 2, 82, 3]));
  // the floor covers the whole layout
  const half = Math.max(450, -(CX - CWID / 2) + 160, mx + 160);
  ground(scene, 2 * half);
  const midX = (CX - CWID / 2 + mx) / 2;
  const spanX = mx - (CX - CWID / 2);

  return {
    callouts,
    views: [
      { label: 'Overview', pos: [midX, 120, spanX * 0.95 + 60], target: [midX, 44, 0] },
      { label: 'Cabinet', pos: [CX + 4, CY + 2, CWID * 1.05 + 62], target: [CX, CY, -4] },
      { label: 'Station', pos: [SX + 10, 76, 90], target: [SX, 66, 0] },
      { label: 'Machines', pos: [(SX + SW / 2 + mx) / 2, 125, Math.max(220, (mx - SX - SW / 2) * 1.05)], target: [(SX + SW / 2 + mx) / 2, 68, 0] },
    ],
    update(p0, dt) {
      const p = p0 as WiredPlant;
      const sim = p.sim;
      const inputs = p.inputs();
      ins.forEach((q, i) => (di.leds[i].material = inputs[q.name] ? ledOn : ledOff));
      outs.forEach((q, i) => (dq.leds[i].material = p.out[q.name] ? ledOn : ledOff));
      for (const [t, k] of Object.entries(contactors)) k.set(sim.dev[t].closed || sim.dev[t].welded, sim.dev[t].coil, dt);
      for (const [t, o] of Object.entries(overloads)) o.set(sim.dev[t].tripped);
      for (const l of lampSet) l.l.set(sim.isPowered(l.tag));
      for (const o of opSet) {
        if ('sel' in o && o.sel) o.sel.set(sim.dev[o.tag].pressed, dt);
        if ('pb' in o && o.pb) o.pb.set(sim.dev[o.tag].pressed);
      }
      let anyOn = false;
      for (const ms of machineSet) {
        const st = sim.motor(ms.d.tag);
        const on = st.state !== 'stopped' && st.state !== 'open';
        anyOn ||= on;
        ms.cable.material = on ? cableOn : cableOff;
        if (ms.d.kind === 'motor') {
          (ms.m as ReturnType<typeof motorModel>).set(st.state, st.dir, dt);
          setText(ms.state, !on ? (st.state === 'open' ? 'windings open' : 'stopped') : st.state === 'star' ? 'star Y' : st.state === 'delta' ? 'delta Δ' : st.dir > 0 ? 'running ⟳' : 'reverse ⟲');
        } else {
          (ms.m as ReturnType<typeof heaterModel>).set(on);
          setText(ms.state, on ? 'heating' : 'cold');
        }
        ms.state.className = on ? 'p3-ok' : 'p3-num';
      }
      if (anyOn) powerFlow.offset.x -= dt * 2.5;
      for (const [t, b] of Object.entries(breakers)) b.set(sim.dev[t].blown);
      for (const l of limits) l.arm.rotation.z = sim.dev[l.d.tag].pressed ? -0.6 : 0;
      ad?.update(p, dt);
    },
  };
}

