import { vehicle } from './vehicle';
import { fasteners } from './hardware';
// Machine add-ons for the cabinet scene: what a wired plant drives, beyond motors on the floor.
// Each add-on claims the device tags it draws itself, so the generic layout leaves them out.
import * as THREE from 'three';
import type { GatePlant } from '../../../../plants/wiredGate';
import type { WiredPlant } from '../../../../plants/wired';
import { motorModel } from './cabinetScene';
import { box, callout, canvasTex, cyl, flat, mat, plate, setText, text, type Callout } from './kit';
import { beacon, type Clickable, type V3 } from './parts3d';

export interface Addon {
  claims: string[];
  build(scene: THREE.Scene, x0: number, clickable: Clickable, plant: WiredPlant): { end: number; callouts: Callout[]; update(p: WiredPlant, dt: number): void };
}

function limitSwitch(scene: THREE.Scene, p: V3, flip = false) {
  const g = new THREE.Group();
  g.position.set(...p);
  scene.add(g);
  g.add(box(6, 8, 5, mat('#e5b218', 0.6), [0, 4, 0]));
  const arm = new THREE.Group();
  arm.position.set(0, 7, 2.6);
  g.add(arm);
  arm.add(box(0.8, 7, 0.8, mat('#30353d'), [0, 3.5, 0]));
  arm.add(cyl(1.5, 1.2, mat('#1f2329'), 'z', [0, 7, 0]));
  return { set: (on: boolean) => (arm.rotation.z = on ? (flip ? -0.55 : 0.55) : 0) };
}

const gate: Addon = {
  claims: ['B1', 'B2', 'B3'],
  build(scene, x0, clickable) {
    const W = 170; // leaf length = opening + overlap
    const gx = x0 + 30; // post A, the closing end
    const steel = mat('#5a616b', 0.6, 0.2);
    const galv = mat('#aeb5bd', 0.45, 0.4);
    scene.add(box(2 * W + 20, 1.2, 8, galv, [gx + W, 0.6, 0])); // ground track
    scene.add(box(8, 150, 8, steel, [gx - 6, 75, 0])); // post A
    scene.add(box(8, 150, 8, steel, [gx + W - 4, 75, -14])); // post B, guide rollers
    for (const x of [gx - 6, gx + W - 4]) {
      const z = x === gx - 6 ? 0 : -14;
      scene.add(box(15, 1, 15, steel, [x, 0.5, z]));
      fasteners(scene, [[x-5, 1, z-5], [x+5, 1, z-5], [x-5, 1, z+5], [x+5, 1, z+5]], 0.8, 'y');
      scene.add(box(9, 1.4, 9, galv, [x, 149.4, z]));
    }
    // the leaf: a frame with vertical bars
    const leaf = new THREE.Group();
    scene.add(leaf);
    leaf.add(box(W, 5, 4, galv, [W / 2, 8, 0]));
    leaf.add(box(W, 5, 4, galv, [W / 2, 120, 0]));
    leaf.add(box(5, 117, 4, galv, [2.5, 64, 0]));
    leaf.add(box(5, 117, 4, galv, [W - 2.5, 64, 0]));
    for (let x = 14; x < W - 8; x += 12) leaf.add(box(1.6, 110, 1.6, galv, [x, 64, 0], false));
    leaf.add(cyl(3, 3, mat('#30353d'), 'z', [20, 4, 0]));
    leaf.add(cyl(3, 3, mat('#30353d'), 'z', [W - 20, 4, 0]));
    // limit switches: B2 at the closed end (actuated by the leaf's front edge), B1 at the open end
    const b2 = limitSwitch(scene, [gx + 6, 0, 12]);
    const b1 = limitSwitch(scene, [gx + 2 * W - 4, 0, 12], true);
    scene.add(box(4, 3, 10, mat('#30353d'), [gx + 2 * W, 1.5, 6])); // end stop
    // the photo-eye across the opening, in front of the gate
    const pz = 34;
    const tx = canvasTex(4, 6, 30, (g, w, h) => {
      g.fillStyle = '#e2e5e9';
      g.fillRect(0, 0, w, h);
      g.fillStyle = '#1f2329';
      g.beginPath();
      g.arc(w / 2, h * 0.45, w * 0.28, 0, Math.PI * 2);
      g.fill();
      text(g, 'B3', w / 2, h * 0.86, 22, '#111827', { align: 'center', weight: 800 });
    });
    const emitter = plate(4, 6, 4, mat('#e2e5e9'), tx, [gx + 6, 50, pz]);
    emitter.rotation.y = Math.PI / 2;
    scene.add(box(2.4, 47, 2.4, steel, [gx + 6, 23.5, pz]), emitter);
    const recv = plate(4, 6, 4, mat('#e2e5e9'), tx, [gx + W - 10, 50, pz]);
    recv.rotation.y = -Math.PI / 2;
    scene.add(box(2.4, 47, 2.4, steel, [gx + W - 10, 23.5, pz]), recv);
    const beam = box(W - 20, 0.35, 0.35, flat('#ef4444', { transparent: true, opacity: 0.7 }), [gx + W / 2 - 2, 50, pz], false);
    scene.add(beam);
    clickable(emitter, { name: 'CAR', kind: 'toggle', get: (p) => (p as WiredPlant).sim.dev.B3.pressed });
    // a car that drives into the opening when CAR is on
    const van = vehicle('#2563eb');
    const car = van.g;
    car.rotation.y = Math.PI / 2;
    car.scale.setScalar(3.75);
    scene.add(car);
    car.position.set(gx + W / 2 - 4, 0, pz + 2);
    clickable(car, { name: 'CAR', kind: 'toggle', get: (p) => (p as WiredPlant).sim.dev.B3.pressed });
    const bc = beacon(scene, [gx - 6, 150, 0], '#f59e0b');
    const lGate = callout('<b>gate</b>', [gx + W / 2, 124, 0]);
    const pos = document.createElement('span');
    pos.className = 'p3-num';
    lGate.el.append(' ', pos);
    const lB1 = callout('<b>-B1</b> open limit', [gx + 2 * W - 4, 12, 15], 'bottom');
    const lB2 = callout('<b>-B2</b> closed limit', [gx + 6, 12, 15], 'bottom');
    const lB3 = callout('<b>-B3</b> photo-eye', [gx + 6, 53, pz], 'bottom');
    let t = 0;
    let carZ = 260;
    return {
      end: gx + 2 * W + 40,
      callouts: [lGate, lB2, lB3, lB1],
      update(p0, dt) {
        const p = p0 as GatePlant;
        t += dt;
        const g = p.state.pos;
        leaf.position.x = gx + (W * Math.max(-3, Math.min(103, g))) / 100;
        b1.set(p.sim.dev.B1.pressed);
        b2.set(p.sim.dev.B2.pressed);
        const blocked = p.sim.dev.B3.pressed;
        beam.visible = !blocked;
        const travel = (carZ - (blocked ? pz + 60 : 260)) * (1 - Math.exp(-dt * 3));
        carZ -= travel;
        van.roll(travel / car.scale.x, blocked && carZ < pz + 80);
        car.position.z = carZ;
        car.visible = carZ < 250;
        bc.set(p.sim.isPowered('H1'), t);
        setText(pos, `${Math.round(Math.max(0, Math.min(100, g)))} % open`);
      },
    };
  },
};

const mixer: Addon = {
  claims: ['M1', 'B1'],
  build(scene, x0, clickable, plant) {
    const vx = x0 + 50;
    const steel = mat('#c9cfd7', 0.4, 0.45);
    // vessel on four legs
    for (const [lx, lz] of [
      [-26, -26],
      [26, -26],
      [-26, 26],
      [26, 26],
    ])
      scene.add(box(3, 40, 3, mat('#5a616b', 0.6, 0.2), [vx + lx, 20, lz]));
    // the shell is drawn see-through so the agitator inside can be watched
    const shell = new THREE.Mesh(new THREE.CylinderGeometry(34, 34, 60, 48, 1, true), new THREE.MeshStandardMaterial({ color: '#c9cfd7', roughness: 0.4, metalness: 0.3, side: THREE.DoubleSide, transparent: true, opacity: 0.32, depthWrite: false }));
    shell.position.set(vx, 70, 0);
    scene.add(shell);
    scene.add(cyl(34, 2, steel, 'y', [vx, 40, 0], 48));
    // product inside
    const product = new THREE.Mesh(new THREE.CylinderGeometry(33, 33, 46, 48), new THREE.MeshStandardMaterial({ color: '#d9a441', roughness: 0.7, transparent: true, opacity: 0.38, depthWrite: false }));
    product.position.set(vx, 64, 0);
    scene.add(product);
    for (const y of [41, 98]) {
      const rim = new THREE.Mesh(new THREE.TorusGeometry(34, 1.2, 10, 72), steel);
      rim.rotation.x = Math.PI / 2;
      rim.position.set(vx, y, 0);
      scene.add(rim);
    }
    // bridge over the vessel carrying the motor; the agitator shaft goes down through it
    scene.add(box(76, 4, 10, mat('#5a616b', 0.6, 0.2), [vx, 103, 0]));
    const m1 = plant.sim.def.devices.find((d) => d.tag === 'M1')!;
    const motor = motorModel(scene, 0, m1, false);
    motor.g.rotation.z = -Math.PI / 2;
    motor.g.position.set(vx - 17, 131, 0);
    scene.add(cyl(7, 12, mat('#2f5f9f', 0.55), 'y', [vx, 111, 0], 32)); // lantern between bridge and motor
    const agit = new THREE.Group();
    agit.position.set(vx, 0, 0);
    scene.add(agit);
    agit.add(cyl(1.4, 62, mat('#9aa1a9', 0.35, 0.5), 'y', [0, 76, 0], 16));
    for (let i = 0; i < 3; i++) {
      const blade = box(22, 1, 6, mat('#9aa1a9', 0.35, 0.5), [0, 50, 0]);
      blade.rotation.y = (i * Math.PI * 2) / 3;
      blade.position.set(Math.cos((i * Math.PI * 2) / 3) * 11, 50, -Math.sin((i * Math.PI * 2) / 3) * 11);
      agit.add(blade);
    }
    // the hinged lid (a half disc) with the guard switch B1 at its edge
    const hinge = new THREE.Group();
    hinge.position.set(vx, 101, 4);
    scene.add(hinge);
    const lidGeo = new THREE.CylinderGeometry(34, 34, 1.6, 48, 1, false, -Math.PI / 2, Math.PI);
    const lid = new THREE.Mesh(lidGeo, steel);
    lid.position.set(0, 0, 0);
    hinge.add(lid);
    hinge.add(box(10, 2, 3, mat('#30353d'), [0, 2, 28]));
    clickable(lid, { name: 'B1', kind: 'toggle', get: (p) => (p as WiredPlant).sim.dev.B1.pressed });
    const sw = box(6, 6, 5, mat('#e5b218', 0.6), [vx + 30, 98, 12]);
    scene.add(sw);
    const lM = callout('<b>-M1</b> agitator', [vx - 20, 150, 0]);
    const ms = document.createElement('span');
    lM.el.append(' ', ms);
    const lB1 = callout('<b>-B1</b> lid switch', [vx + 30, 101, 14], 'bottom');
    const ls = document.createElement('span');
    lB1.el.append(' ', ls);
    let lidA = 0;
    let ang = 0;
    return {
      end: vx + 70,
      callouts: [lM, lB1],
      update(p, dt) {
        const st = p.sim.motor('M1');
        motor.set(st.state, st.dir, dt);
        ang -= motor.speed() * Math.PI * 2 * 2.2 * dt;
        agit.rotation.y = ang;
        const closed = p.sim.dev.B1.pressed;
        lidA += ((closed ? 0 : 1.25) - lidA) * Math.min(1, dt * 6);
        hinge.rotation.x = -lidA;
        const on = st.state === 'run';
        setText(ms, on ? 'running' : 'stopped');
        ms.className = on ? 'p3-ok' : 'p3-num';
        setText(ls, closed ? 'lid closed' : 'LID OPEN');
        ls.className = closed ? 'p3-ok' : 'p3-bad';
      },
    };
  },
};

export const ADDONS: Record<string, Addon> = { wiredGate: gate, wiredMixer: mixer };
