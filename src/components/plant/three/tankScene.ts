import { coolingFins, flange } from './hardware';
// The pump station in 3D: a cut-away 2 m sump tank whose water rises and falls, the inlet valve XV1
// with its stream, process inflow, float switches LSH and LSL that lift with the water, an
// ultrasonic level transmitter LT1 with a live mA display, the drain pump P1, and a local panel
// with the AUTO/OFF selector and the alarm beacon. Units are centimetres.
import * as THREE from 'three';
import type { Tank } from '../../../../plants/tank';
import { box, callout, canvasTex, cyl, flat, mat, plate, setText, text, tube } from './kit';
import { beacon, ground, legend, pedestalStation, selector, stream } from './parts3d';
import type { SceneBuilder } from './Scene3D';

const R = 55;
const H = 200;
const CUT = 0.95; // half-angle of the cut-away facing the viewer

export const buildTank: SceneBuilder = (scene, clickable) => {
  ground(scene, 1200);
  const steel = mat('#5a616b', 0.6, 0.2);
  const pipeMat = mat('#c9cfd7', 0.45, 0.25);

  // tank shell, open toward the viewer so the water is visible
  const wallMat = new THREE.MeshStandardMaterial({ color: '#d5dae1', roughness: 0.6, metalness: 0.15, side: THREE.DoubleSide });
  const wallGeo = new THREE.CylinderGeometry(R, R, H, 72, 1, true, CUT, Math.PI * 2 - 2 * CUT);
  const wall = new THREE.Mesh(wallGeo, wallMat);
  wall.position.y = H / 2;
  for (const y of [1, H / 2, H - 1]) {
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(R + 1, R + 1, 2, 72, 1, true, CUT, Math.PI * 2 - 2 * CUT), mat('#929da5', 0.32, 0.65));
    rim.position.y = y;
    scene.add(rim);
  }
  scene.add(wall);
  const inner = new THREE.Mesh(new THREE.CylinderGeometry(R - 0.8, R - 0.8, H, 72, 1, true, CUT, Math.PI * 2 - 2 * CUT), new THREE.MeshStandardMaterial({ color: '#eef1f5', roughness: 0.7, side: THREE.BackSide }));
  inner.position.y = H / 2;
  scene.add(inner);
  const floorDisc = new THREE.Mesh(new THREE.CircleGeometry(R, 72), mat('#c3c9d1', 0.7));
  floorDisc.rotation.x = -Math.PI / 2;
  floorDisc.position.y = 0.4;
  scene.add(floorDisc);
  for (const a of [CUT, -CUT]) scene.add(box(1.6, H, 1.6, mat('#b8bfc8', 0.5, 0.2), [R * Math.sin(a), H / 2, R * Math.cos(a)]));

  // water: a sector of a cylinder plus its two cut faces, scaled to the level
  const water = new THREE.Group();
  scene.add(water);
  // the water body is the circle minus the front segment, cut flat along the chord, extruded upward
  const seg = new THREE.Shape();
  const n = 72;
  for (let i = 0; i <= n; i++) {
    const a = CUT + (i / n) * (Math.PI * 2 - 2 * CUT);
    const x = (R - 1) * Math.sin(a);
    const y = -(R - 1) * Math.cos(a);
    if (i === 0) seg.moveTo(x, y);
    else seg.lineTo(x, y);
  }
  seg.closePath();
  const wGeo = new THREE.ExtrudeGeometry(seg, { depth: 1, bevelEnabled: false });
  wGeo.rotateX(-Math.PI / 2);
  const wSide = new THREE.MeshStandardMaterial({ color: '#267e9e', roughness: 0.19, transparent: true, opacity: 0.61 });
  const wTop = new THREE.MeshStandardMaterial({ color: '#58a8bf', roughness: 0.12, transparent: true, opacity: 0.76 });
  const rippleMap = canvasTex(1, 1, 128, (ctx, w, h) => {
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const a = x * Math.PI * 2 / w;
      const b = y * Math.PI * 2 / h;
      const value = 128 + 56 * Math.sin(4 * a + Math.cos(3 * b)) + 48 * Math.cos(5 * b + Math.sin(2 * a));
      ctx.fillStyle = 'rgb(' + value + ',0,0)';
      ctx.fillRect(x, y, 1, 1);
    }
  });
  rippleMap.wrapS = rippleMap.wrapT = THREE.RepeatWrapping;
  rippleMap.repeat.setScalar(1 / 48);
  wTop.bumpMap = rippleMap;
  wTop.bumpScale = 0.32;
  const wMesh = new THREE.Mesh(wGeo, [wTop, wSide]);
  wMesh.renderOrder = 2;
  water.add(wMesh);

  // level scale on the right edge of the cut
  const scaleTex = canvasTex(8, H, 6, (g, w, h) => {
    g.fillStyle = '#ffffff';
    g.fillRect(0, 0, w, h);
    g.strokeStyle = '#111827';
    for (let i = 0; i <= 20; i++) {
      const y = h - (i / 20) * h;
      g.lineWidth = i % 2 ? 1.5 : 3;
      g.beginPath();
      g.moveTo(0, y);
      g.lineTo(i % 2 ? w * 0.3 : w * 0.5, y);
      g.stroke();
      if (i % 2 === 0 && i > 0 && i < 20) text(g, String(i * 5), w * 0.55, y, 14, '#111827', { mono: true });
    }
    for (const pct of [10, 90]) {
      g.fillStyle = '#f59e0b';
      g.fillRect(0, h - (pct / 100) * h - 2, w, 4);
    }
  });
  scene.add(plate(8, H, 0.6, mat('#e5e7eb'), scaleTex, [R * Math.sin(CUT) + 5, H / 2, R * Math.cos(CUT) + 1]));

  // float switches hang from the rim at the back; they lift as the water reaches them
  const float = (x: number, z: number, hang: number, color: string) => {
    scene.add(tube([[x, H + 2, z], [x, hang, z]], 0.35, mat('#1f2329', 0.6)).mesh);
    const pivot = new THREE.Group();
    pivot.position.set(x, hang, z);
    scene.add(pivot);
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(2.6, 6, 6, 16), mat(color, 0.5));
    body.position.y = -5.6;
    pivot.add(body);
    let a = 0;
    return (up: boolean, dt: number) => {
      a += ((up ? 2.4 : 0) - a) * Math.min(1, dt * 4);
      pivot.rotation.z = a;
    };
  };
  const lsh = float(-24, -30, H * 0.9 + 5.6, '#f97316');
  const lsl = float(8, -38, H * 0.1 + 5.6, '#eab308');

  // ultrasonic level transmitter on a bridge across the top, with pulses travelling to the surface
  scene.add(box(2 * R + 8, 4, 6, steel, [0, H + 3, -12]));
  scene.add(cyl(4.5, 10, mat('#9aa1a9', 0.5, 0.2), 'y', [0, H + 10, -12], 32));
  scene.add(box(12, 9, 6, mat('#e4e7eb', 0.6), [0, H + 19, -12]));
  let shown = '';
  const lcdCanvas = document.createElement('canvas');
  lcdCanvas.width = 220;
  lcdCanvas.height = 90;
  const lcdTex = new THREE.CanvasTexture(lcdCanvas);
  lcdTex.colorSpace = THREE.SRGBColorSpace;
  const drawLcd = (s: string, bad: boolean) => {
    const g = lcdCanvas.getContext('2d')!;
    g.fillStyle = bad ? '#fde2e2' : '#d9f2dc';
    g.fillRect(0, 0, 220, 90);
    text(g, s, 110, 48, 50, bad ? '#b91c1c' : '#14532d', { align: 'center', mono: true });
    lcdTex.needsUpdate = true;
  };
  const lcd = new THREE.Mesh(new THREE.PlaneGeometry(9, 3.7), new THREE.MeshBasicMaterial({ map: lcdTex }));
  lcd.position.set(0, H + 19.5, -8.9);
  scene.add(lcd);
  const pulses: THREE.Mesh[] = [];
  for (let i = 0; i < 3; i++) {
    const p = new THREE.Mesh(new THREE.TorusGeometry(3, 0.2, 6, 32), flat('#64748b', { transparent: true, opacity: 0.6 }));
    p.rotation.x = Math.PI / 2;
    scene.add(p);
    pulses.push(p);
  }

  // inlet line with valve XV1
  const inY = H + 26;
  scene.add(tube([[-190, inY, -20], [-34, inY, -20], [-26, inY - 4, -20], [-26, H + 8, -20]], 4, pipeMat, 0.1).mesh);
  const XV = -110;
  scene.add(cyl(6, 12, mat('#64748b', 0.5, 0.2), 'x', [XV, inY, -20], 32));
  scene.add(cyl(7.5, 2, mat('#64748b', 0.5, 0.2), 'x', [XV - 7, inY, -20], 32));
  scene.add(cyl(7.5, 2, mat('#64748b', 0.5, 0.2), 'x', [XV + 7, inY, -20], 32));
  scene.add(box(3, 8, 3, steel, [XV, inY + 9, -20]));
  scene.add(cyl(8, 14, mat('#9aa6b4', 0.5, 0.2), 'z', [XV, inY + 19, -20], 40));
  flange(scene, [XV - 9, inY, -20], 7.5, 'x');
  flange(scene, [XV + 9, inY, -20], 7.5, 'x');
  const indicator = new THREE.Group();
  indicator.position.set(XV, inY + 27.5, -20);
  scene.add(indicator);
  indicator.add(cyl(4, 2.5, mat('#facc15', 0.5), 'y', [0, 0, 0], 32));
  const vane = box(7.5, 1, 1.6, flat('#111827'), [0, 1.6, 0], false);
  indicator.add(vane);
  const inletStream = stream(scene, 2.6);

  // process inflow at the back right
  scene.add(tube([[190, H + 14, -60], [40, H + 14, -26], [26, H + 10, -26], [26, H + 4, -26]], 3, pipeMat, 0.2).mesh);
  const inflowStream = stream(scene, 2);

  // drain pump P1 beside the tank
  const AY = 16;
  scene.add(tube([[R - 2, 10, 0], [R + 30, 10, 0], [R + 36, AY, 0], [R + 44, AY, 0]], 4, pipeMat, 0.2).mesh);
  scene.add(box(70, 3, 24, mat('#4b525c', 0.6, 0.2), [R + 80, 1.5, 0]));
  const pumpMat = mat('#5e7286', 0.6, 0.1);
  scene.add(cyl(10, 9, pumpMat, 'x', [R + 50, AY, 0], 48));
  scene.add(box(9, AY - 4, 12, pumpMat, [R + 50, 3 + (AY - 4) / 2, 0]));
  scene.add(cyl(3.2, 6, pumpMat, 'x', [R + 58, AY, 0], 24));
  const motorMat = mat('#2f5f9f', 0.55);
  scene.add(cyl(8.5, 26, motorMat, 'x', [R + 82, AY, 0], 40));
  scene.add(cyl(9.2, 6, mat('#9aa1a9', 0.55, 0.15), 'x', [R + 98, AY, 0], 40));
  scene.add(box(7, 5, 7, motorMat, [R + 84, AY + 10.5, 0]));
  for (const fx of [R + 74, R + 90]) scene.add(box(4, AY - 6, 16, motorMat, [fx, 3 + (AY - 6) / 2, 0]));
  coolingFins(scene, [R + 82, AY, 0], 24, 8.5, motorMat);
  flange(scene, [R + 16, 10, 0], 6.8, 'x');
  flange(scene, [R + 50, AY + 18, 4], 5.8, 'y');
  scene.add(cyl(1.7, 9, steel, 'x', [R + 65, AY, 0]));
  const spin = new THREE.Group();
  spin.position.set(R + 63, AY, 0);
  scene.add(spin);
  spin.add(cyl(3.6, 5, mat('#1f2329', 0.7), 'x', [0, 0, 0], 32));
  spin.add(box(4.4, 1, 0.4, flat('#facc15'), [0, 0, 3.6], false));
  scene.add(tube([[R + 50, AY + 9, 4], [R + 50, 70, 4], [R + 56, 76, 4], [R + 145, 76, 4], [R + 152, 72, 4], [R + 152, 66, 4]], 3, pipeMat, 0.15).mesh);
  scene.add(box(30, 1, 22, mat('#9aa1a9', 0.5, 0.2), [R + 152, 0.6, 4]));
  for (let i = -5; i <= 5; i++) scene.add(box(1.3, 0.2, 18, steel, [R + 152 + i * 2.4, 1.12, 4], false));
  const outStream = stream(scene, 2.4);
  const overflow = stream(scene, 3.5);

  // local panel: AUTO/OFF selector and the alarm beacon
  const PX = -120;
  const PZ = 70;
  const st = pedestalStation(scene, PX, PZ, 24, 22, 112);
  const auto = selector(st, [0, -1, 0], { name: 'AUTO', kind: 'toggle', get: (p) => !!(p as Tank).operator.AUTO }, clickable, 'OFF', 'AUTO');
  legend(st, 'MODE', [0, -7.5, 0], 9);
  const alarm = beacon(scene, [PX, 112, PZ], '#ef4444');

  // callouts
  const cLT = callout('<b>LT1</b>', [0, H + 22, -9]);
  const cXV = callout('<b>XV1</b> inlet', [XV, inY + 28, -18]);
  const cLSH = callout('<b>LSH</b>', [-24, H * 0.9, -28]);
  const cLSL = callout('<b>LSL</b>', [8, H * 0.1, -36], 'bottom');
  const cP1 = callout('<b>P1</b> pump', [R + 82, AY + 9, 8], 'bottom');
  const cAuto = callout('<b>S1</b> mode', [PX, 100, PZ + 6], 'bottom');
  const cAl = callout('<b>H1</b> alarm', [PX, 121, PZ]);
  const span = (c: { el: HTMLElement }, cls = '') => {
    const s = document.createElement('span');
    s.className = cls;
    c.el.append(' ', s);
    return s;
  };
  const sLT = span(cLT, 'p3-num');
  const sXV = span(cXV);
  const sLSH = span(cLSH);
  const sLSL = span(cLSL);
  const sP1 = span(cP1);
  const sAuto = span(cAuto);
  const sAl = span(cAl);

  let rotorSpeed = 0;
  let pulseT = 0;
  return {
    callouts: [cXV, cLT, cAl, cLSH, cAuto, cLSL, cP1],
    views: [
      { label: 'Overview', pos: [40, 330, 610], target: [20, 105, 0] },
      { label: 'Inside the tank', pos: [10, 320, 300], target: [0, 110, -10] },
      { label: 'Pump', pos: [R + 110, 75, 150], target: [R + 80, 28, 0] },
      { label: 'Panel', pos: [PX + 30, 140, PZ + 140], target: [PX, 100, PZ] },
    ],
    extras: [
      {
        kind: 'range',
        label: 'Process inflow',
        unit: '%/s',
        min: 0,
        max: 8,
        step: 0.5,
        get: (p) => (p as Tank).state.inflow,
        set: (op, v) => op('inflow', v),
      },
    ],
    update(plant, dt, t) {
      const k = plant as Tank;
      const s = k.state;
      const io = k.inputs();
      const surface = (s.level / 100) * H;
      water.visible = surface > 0.3;
      water.scale.y = Math.max(0.3, surface);
      rippleMap.offset.set(t * 0.055, t * 0.028);

      lsh(!k.fault.highFloatStuck && s.level >= 90, dt);
      lsl(s.level >= 10, dt);

      // valve: the vane turns 90° to open
      indicator.rotation.y += ((s.filling ? Math.PI / 2 : 0) - indicator.rotation.y) * Math.min(1, dt * 6);
      inletStream.set(s.filling, -26, -20, H + 8, Math.max(surface, 0.5), dt);
      inflowStream.set(s.inflow > 0, 26, -26, H + 4, Math.max(surface, 0.5), dt);
      inflowStream.mesh.scale.x = inflowStream.mesh.scale.z = 0.6 + s.inflow * 0.12;
      const delivering = s.pumping && s.level > 0;
      rotorSpeed += ((s.pumping ? 14 : 0) - rotorSpeed) * (1 - Math.exp(-dt * 6));
      spin.rotation.x += rotorSpeed * dt;
      outStream.set(delivering, R + 152, 4, 66, 1.2, dt);
      overflow.set(s.level >= 99.9 && (s.filling || s.inflow > 0), -R * 1.04 * Math.sin(1.2), R * 1.04 * Math.cos(1.2), H, 0.5, dt);

      // transmitter: pulses run from the sensor down to the surface
      pulseT += dt;
      pulses.forEach((p, i) => {
        const f = (pulseT * 0.9 + i / 3) % 1;
        p.position.set(0, H + 4 - (H + 4 - surface) * f, -12);
        (p.material as THREE.MeshBasicMaterial).opacity = 0.6 * (1 - f);
      });
      const mA = k.mA();
      const disp = `${mA.toFixed(1)} mA`;
      if (disp !== shown) {
        shown = disp;
        drawLcd(disp, mA < 3.8);
      }
      const raw = Number(io.LEVEL_RAW);
      setText(sLT, `${disp} · ${raw} counts · ${s.level.toFixed(0)} %`);
      sLT.className = mA < 3.8 ? 'p3-bad' : 'p3-num';
    
      setText(sXV, s.filling ? 'open' : 'closed');
      sXV.className = s.filling ? 'p3-ok' : '';
      setText(sLSH, io.LS_HIGH ? 'TRUE' : 'FALSE');
      sLSH.className = io.LS_HIGH ? 'p3-warn' : '';
      setText(sLSL, io.LS_LOW ? 'TRUE' : 'FALSE');
      sLSL.className = io.LS_LOW ? 'p3-ok' : '';
      const dry = s.pumping && s.level <= 0.5;
      setText(sP1, dry ? 'running dry!' : s.pumping ? 'running' : k.fault.pumpFail && k.out.PUMP ? 'failed' : 'stopped');
      sP1.className = dry || (k.fault.pumpFail && k.out.PUMP) ? 'p3-bad' : s.pumping ? 'p3-ok' : '';
      setText(sAuto, io.AUTO ? 'AUTO' : 'OFF');
      sAuto.className = io.AUTO ? 'p3-ok' : '';
      setText(sAl, k.out.ALARM ? 'ON' : s.overflowed ? 'off · tank overflowed!' : 'off');
      sAl.className = k.out.ALARM || s.overflowed ? 'p3-bad' : '';

      auto.set(!!k.operator.AUTO, dt);
      alarm.set(!!k.out.ALARM, t);
    },
  };
};
