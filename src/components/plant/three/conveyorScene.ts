import { cartonGeometry } from './carton';
import { coolingFins, fasteners } from './hardware';
// The conveyor in 3D: a 3 m belt on an aluminium frame, a shaft-mounted gear motor on the head
// drum, two retro-reflective photo-eyes with visible beams, cardboard boxes riding the belt and
// dropping into a bin, and a pedestal push-button station. Units are centimetres.
import * as THREE from 'three';
import { BELT_CM, BOX_CM, PE_END_CM, PE_IN_CM, type Conveyor } from '../../../../plants/conveyor';
import type { PlantInstance } from '../../../../engine/plant';
import { box, callout, canvasTex, cyl, flat, grain, mat, plate, setText, text, tube } from './kit';
import { ground, legend, pedestalStation, pilotLamp, pushButton } from './parts3d';
import type { SceneBuilder } from './Scene3D';

const TOP = 80; // belt surface height
const X0 = -BELT_CM / 2; // world x of the entry end
const BOX_H = 24;
const BOX_D = 28;
const BIN_X = BELT_CM / 2 + 38;

export const buildConveyor: SceneBuilder = (scene, clickable) => {
  ground(scene, 1100);
  const alu = mat('#c3c9d1', 0.45, 0.35);
  const rubber = mat('#2b2f36', 0.85);

  // frame: side rails, legs, cross braces
  for (const z of [-27, 27]) {
    scene.add(box(BELT_CM + 6, 8, 3, alu, [0, TOP - 5, z]));
    for (const x of [-130, 0, 130]) scene.add(box(4, TOP - 9, 4, alu, [x, (TOP - 9) / 2, z]));
  }
  for (const x of [-130, 0, 130]) {
    scene.add(box(4, 4, 54, alu, [x, 22, 0]));
    for (const z of [-27, 27]) scene.add(box(10, 1, 10, mat('#5a616b', 0.6), [x, 0.5, z]));
  }

  const trim = mat('#444a50', 0.53, 0.35);
  for (const side of [-1, 1]) {
    for (const y of [TOP - 7, TOP - 3]) scene.add(box(BELT_CM, 0.55, 0.12, trim, [0, y, side * 28.5], false));
    for (const x of [-130, 0, 130]) {
      scene.add(box(8, 10, 0.7, alu, [x, TOP - 8, side * 29.4]));
      scene.add(box(0.5, 65, 0.12, trim, [x, 34, side * 29], false));
      if (side > 0) fasteners(scene, [[x-2, TOP-5, 29.8], [x+2, TOP-5, 29.8], [x, TOP-11, 29.8]]);
    }
  }
  for (let x = -135; x <= 135; x += 30) scene.add(cyl(3.8, 51, alu, 'z', [x, TOP - 5, 0], 24));

  // belt: the top run carries a scrolling texture, the return run is plain
  const beltTex = canvasTex(20, 50, 8, (g, w, h) => {
    g.fillStyle = '#2f343b';
    g.fillRect(0, 0, w, h);
    grain(g, w, h, 25);
    g.fillStyle = '#41474f';
    g.fillRect(w * 0.45, 0, w * 0.1, h);
  });
  beltTex.wrapS = THREE.RepeatWrapping;
  beltTex.repeat.set(BELT_CM / 20, 1);
  const beltTop = new THREE.MeshStandardMaterial({ map: beltTex, roughness: 0.85 });
  scene.add(box(BELT_CM, 1, 50, [rubber, rubber, beltTop, rubber, rubber, rubber], [0, TOP - 0.5, 0]));
  scene.add(box(BELT_CM, 1, 50, rubber, [0, TOP - 10.5, 0]));

  // drums with a paint mark on the hub, so their rotation shows
  const drums: THREE.Group[] = [];
  for (const x of [X0, -X0]) {
    const d = new THREE.Group();
    d.position.set(x, TOP - 5, 0);
    scene.add(d);
    d.add(cyl(5.2, 51, rubber, 'z', [0, 0, 0], 40));
    d.add(cyl(2.6, 58, mat('#c7ccd3', 0.35, 0.5), 'z', [0, 0, 0], 24));
    for (const z of [29.1, -29.1]) d.add(box(1, 2.4, 0.3, flat('#facc15'), [0, 1.3, z], false));
    drums.push(d);
  }

  // shaft-mounted gear motor on the head drum
  const motorMat = mat('#2f5f9f', 0.55);
  scene.add(box(14, 16, 12, motorMat, [-X0, TOP - 5, 36]));
  scene.add(cyl(6.5, 22, motorMat, 'x', [-X0 - 18, TOP - 5, 36], 40));
  scene.add(cyl(7, 6, mat('#9aa1a9', 0.55, 0.15), 'x', [-X0 - 31, TOP - 5, 36], 40));
  scene.add(box(7, 5, 7, motorMat, [-X0 - 16, TOP + 3.5, 36]));
  coolingFins(scene, [-X0 - 18, TOP - 5, 36], 20, 6.5, motorMat);
  scene.add(cyl(5.5, 1.2, motorMat, 'z', [-X0, TOP - 5, 42.5]));
  fasteners(scene, [[145, 69, 42], [155, 69, 42], [145, 81, 42], [155, 81, 42]]);
  const rating = canvasTex(9, 3.6, 36, (g, w, h) => {
    g.fillStyle = '#eceef1';
    g.fillRect(0, 0, w, h);
    text(g, 'M1 0.75 kW', 10, h * 0.32, 24, '#111827', { weight: 800 });
    text(g, '400 V · i=40', 10, h * 0.72, 20, '#374151', { mono: true });
  });
  scene.add(plate(9, 3.6, 0.3, mat('#d1d5db'), rating, [-X0 - 18, TOP - 5, 43.4]));

  // photo-eyes: sensor on the front rail, reflector on the back rail, beam across the belt
  const beamY = TOP + 12;
  const eye = (cm: number) => {
    const x = X0 + cm;
    scene.add(box(2, 16, 2, alu, [x, TOP + 4, 30]));
    scene.add(box(2, 16, 2, alu, [x, TOP + 4, -30]));
    const body = mat('#e9b824', 0.55);
    scene.add(box(4.4, 6, 5, body, [x, beamY, 31.5]));
    scene.add(box(3.4, 3.4, 0.4, mat('#111418', 0.3), [x, beamY, 28.8], false)); // lens
    scene.add(cyl(1, 2, trim, 'y', [x, beamY - 4, 33]));
    scene.add(tube([[x, beamY - 5, 33], [x + 2, TOP - 3, 34], [x + 6, TOP - 8, 31], [x + 10, TOP - 8, 28]], 0.42, rubber).mesh);
    scene.add(box(5.5, 5.5, 1, trim, [x, beamY, -30]));
    const dirt = box(3.2, 2.2, 0.2, flat('#7c5a33'), [x - 0.2, beamY - 0.3, 28.5], false);
    dirt.visible = false;
    scene.add(dirt);
    const outLed = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.5, 0.9), flat('#4a515c'));
    outLed.position.set(x - 1, beamY + 3.1, 32.5);
    scene.add(outLed);
    const pwr = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.5, 0.9), flat('#22e07a'));
    pwr.position.set(x + 1, beamY + 3.1, 32.5);
    scene.add(pwr);
    scene.add(cyl(2.2, 0.6, mat('#be2523', 0.22), 'z', [x, beamY, -29.1], 24));
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 1, 8), flat('#ef4444'));
    beam.rotation.x = Math.PI / 2;
    scene.add(beam);
    const ledOn = flat('#fbbf24');
    const ledOff = flat('#4a515c');
    return {
      x,
      set(out: boolean, blockedAt: number | null, dirty: boolean) {
        outLed.material = out ? ledOn : ledOff;
        dirt.visible = dirty;
        const z1 = blockedAt ?? -28.8;
        beam.scale.y = 28.8 - z1;
        beam.position.set(x, beamY, (28.8 + z1) / 2);
      },
    };
  };
  const b1 = eye(PE_IN_CM);
  const b2 = eye(PE_END_CM);

  // collection bin
  const binMat = mat('#3b6ea8', 0.6);
  scene.add(box(64, 2, 60, binMat, [BIN_X, 1, 0]));
  scene.add(box(64, 44, 2, binMat, [BIN_X, 22, -29]));
  scene.add(box(64, 44, 2, binMat, [BIN_X, 22, 29]));
  scene.add(box(2, 44, 60, binMat, [BIN_X - 31, 22, 0]));
  scene.add(box(2, 44, 60, binMat, [BIN_X + 31, 22, 0]));

  for (const z of [-29, 29]) {
    scene.add(box(68, 3, 5, binMat, [BIN_X, 43, z]));
    for (const x of [-29, -20, 20, 29]) scene.add(box(2, 39, 3.8, binMat, [BIN_X + x, 22, z]));
    scene.add(box(18, 4, 0.6, trim, [BIN_X, 36, z * 1.03]));
  }
  const carton = cartonGeometry(BOX_CM, BOX_H, BOX_D);
  carton.visible = false;
  scene.add(carton); // retain shared geometry and textures for disposal even when the belt is empty
  const makeBox = () => {
    const m = carton.clone();
    m.visible = true;
    scene.add(m);
    return m;
  };
  const onBelt = new Map<number, { mesh: THREE.Mesh; x: number }>();
  const falling: { mesh: THREE.Mesh; t: number; slot: number }[] = [];
  const inBin: THREE.Mesh[] = [];
  const slot = (k: number): [number, number, number] => [BIN_X + (k % 2 ? 15 : -15), 2 + BOX_H / 2 + Math.floor(k / 2) * BOX_H, (k % 4 < 2 ? 0 : 1) * 2 - 1];
  let binCount = 0;

  // push-button station before the entry end
  const st = pedestalStation(scene, X0 - 34, 42, 16, 34, 104);
  const lamp = pilotLamp(st, [0, 11, 0], '#4ade80', '#245c3b');
  legend(st, 'RUN', [0, 6.8, 0]);
  const start = pushButton(st, [0, 0, 0], '#16a34a', { name: 'START', kind: 'hold' }, clickable);
  legend(st, 'START', [0, -4.4, 0]);
  const stop = pushButton(st, [0, -10.5, 0], '#dc2626', { name: 'STOP', kind: 'hold' }, clickable, true);
  legend(st, 'STOP', [0, -15.6, 0]);

  // callouts
  const cB1 = callout('<b>B1</b> PE_IN', [b1.x, beamY + 3, 32]);
  const cB2 = callout('<b>B2</b> PE_END', [b2.x, beamY + 3, 32]);
  const cSt = callout('<b>S1 S0</b> station', [X0 - 34, 104, 47]);
  const cM1 = callout('<b>M1</b> drive', [-X0 - 18, TOP - 11, 42], 'bottom');
  const cBin = callout('<b>bin</b>', [BIN_X + 20, 40, 30], 'bottom');
  const s1 = document.createElement('span');
  const s2 = document.createElement('span');
  const sm = document.createElement('span');
  const sb = document.createElement('span');
  sb.className = 'p3-num';
  cB1.el.append(' ', s1);
  cB2.el.append(' ', s2);
  cM1.el.append(' ', sm);
  cBin.el.append(' ', sb);

  let lastPlant: PlantInstance | null = null;
  let lastPos = 0;
  let drumAngle = 0;
  let beltOffset = 0;
  const clear = () => {
    for (const b of onBelt.values()) scene.remove(b.mesh);
    for (const f of falling) scene.remove(f.mesh);
    for (const m of inBin) scene.remove(m);
    onBelt.clear();
    falling.length = 0;
    inBin.length = 0;
    binCount = 0;
  };

  return {
    callouts: [cSt, cB1, cB2, cM1, cBin],
    views: [
      { label: 'Overview', pos: [0, 250, 520], target: [0, 50, 0] },
      { label: 'Entry', pos: [-110, 150, 230], target: [-140, 75, 10] },
      { label: 'Photo-eye', pos: [-163, 120, 80], target: [-122, 88, 8] },
      { label: 'Discharge', pos: [150, 150, 240], target: [165, 55, 0] },
    ],
    extras: [
      { kind: 'button', label: () => '+ Place a box', run: (_p, op) => op('box', true) },
      {
        kind: 'button',
        label: (p) => `Feeder ${(p as Conveyor).state.feeder ? 'ON' : 'OFF'}`,
        active: (p) => (p as Conveyor).state.feeder,
        run: (p, op) => op('feeder', !(p as Conveyor).state.feeder),
      },
    ],
    update(plant, dt, t) {
      const c = plant as Conveyor;
      const s = c.state;
      if (plant !== lastPlant || s.delivered < binCount) {
        clear();
        lastPlant = plant;
        lastPos = s.beltPos;
        binCount = s.delivered;
      }
      const io = c.inputs();

      // belt travel since the last frame (beltPos wraps at 40 cm)
      const d = (s.beltPos - lastPos + 40) % 40;
      lastPos = s.beltPos;
      beltOffset -= d / 20;
      beltTex.offset.x = beltOffset;
      // a slipping belt lags the drum: the drum turns at full speed
      const drumTravel = c.fault.beltSlip && s.moving ? d / 0.3 : d;
      drumAngle -= drumTravel / 5.2;
      for (const dr of drums) dr.rotation.z = drumAngle;

      // boxes on the belt
      const seen = new Set<number>();
      for (const b of s.boxes) {
        seen.add(b.id);
        let v = onBelt.get(b.id);
        if (!v) {
          v = { mesh: makeBox(), x: b.x };
          onBelt.set(b.id, v);
        }
        v.x = b.x;
        v.mesh.position.set(X0 + b.x, TOP + BOX_H / 2, 0);
        // The leading edge tips once the centre passes the end drum.
        const overhang = Math.max(0, b.x - BELT_CM);
        const tilt = 0.26 * (overhang / (BOX_CM / 2)) ** 2;
        v.mesh.rotation.z = -tilt;
        v.mesh.position.y -= overhang * Math.tan(tilt);
      }
      for (const [id, v] of onBelt) {
        if (seen.has(id)) continue;
        onBelt.delete(id);
        if (binCount % 4 === 0) {
          for (const old of inBin) scene.remove(old);
          inBin.length = 0;
        }
        falling.push({ mesh: v.mesh, t: 0, slot: binCount % 4 });
        binCount++;
      }
      for (let i = falling.length - 1; i >= 0; i--) {
        const f = falling[i];
        const [tx, ty, tz] = slot(f.slot);
        const sx = -X0 + BOX_CM / 2;
        const sy = TOP + BOX_H / 2 - BOX_CM / 2 * Math.tan(0.26);
        const duration = Math.sqrt(2 * (sy - ty) / 981);
        f.t += dt;
        const k = Math.min(1, f.t / duration);
        const bounce = Math.min(1, Math.max(0, (f.t - duration) / 0.13));
        const lift = 3.6 * bounce * (1 - bounce);
        f.mesh.position.set(sx + (tx - sx) * k, sy - (sy - ty) * k * k + lift, tz * k);
        f.mesh.rotation.z = -(0.26 + 0.55 * k) * (1 - k) - lift * 0.035;
        if (bounce === 1) {
          falling.splice(i, 1);
          inBin.push(f.mesh);
        }
      }

      // photo-eyes: where does the beam stop?
      const hit = (cm: number) => (s.boxes.some((b) => Math.abs(b.x - cm) < BOX_CM / 2) ? BOX_D / 2 : null);
      b1.set(!!io.PE_IN, hit(PE_IN_CM), false);
      b2.set(!!io.PE_END, hit(PE_END_CM), !!c.fault.peDirty);
      setText(s1, io.PE_IN ? 'blocked' : 'clear');
      s1.className = io.PE_IN ? 'p3-warn' : 'p3-ok';
      setText(s2, io.PE_END ? (c.fault.peDirty ? 'blocked (dirty lens)' : 'blocked') : 'clear');
      s2.className = io.PE_END ? 'p3-warn' : 'p3-ok';
      setText(sm, s.moving ? (c.fault.beltSlip ? 'running, belt slipping' : 'running') : c.fault.motorFail && c.out.CONV ? 'failed' : 'stopped');
      sm.className = s.moving ? (c.fault.beltSlip ? 'p3-bad' : 'p3-ok') : c.fault.motorFail && c.out.CONV ? 'p3-bad' : '';
      setText(sb, `${s.delivered} delivered`);

      lamp.set(!!c.out.LAMP_RUN);
      start.set(!!c.operator.START, dt);
      stop.set(!!c.operator.STOP, dt);
      void t;
    },
  };
};
