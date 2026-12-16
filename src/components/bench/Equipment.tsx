import { GraphicsNotice } from '../GraphicsNotice';
import type { Model } from '../../../content/stage1/field';
import { miniPlc } from '../plant/three/parts3d';
import { coolingFins } from '../plant/three/hardware';
import { useEffect, useRef, useState } from 'react';
import * as T from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { box, mat, plate, canvasTex, cyl, disposeScene, text, tube } from '../plant/three/kit';
import { contactorModule } from '../plant/three/switchgear';
import type { Device } from '../../../content/station';

function assemble(canvas: HTMLCanvasElement, d: Device | Model | 'safety' | 'timer' | 'pair' | 'changeover', marked: boolean, route: number) {
  const r = new T.WebGLRenderer({ canvas, antialias: true });
  r.setPixelRatio(Math.min(2, devicePixelRatio));
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-12, 12, 8, -8, 1, 160);
  const orbit = new OrbitControls(camera, canvas);
  orbit.enablePan = false;
  orbit.enableZoom = false;
  const body = new T.Group();
  scene.add(body);
  const dark = mat('#202831', 0.4),
    grey = mat('#545e68'),
    white = mat('#e2e4df', 0.42),
    steel = mat('#bbc5cc', 0.27, 0.45),
    gold = mat('#cc8844', 0.33, 0.33);
  const add = (...objects: T.Object3D[]) => body.add(...objects);
  function badge(s: string, x: number, y: number, z: number, w: number, h: number, bg = '#f6f5ea', ink = '#192026') {
    const face = canvasTex(w, h, 100, (g, a, b) => {
      g.fillStyle = bg;
      g.fillRect(0, 0, a, b);
      text(g, s, a / 2, b / 2, Math.min(b * 0.73, (a * 1.48) / s.length), ink, { align: 'center', mono: true });
    });
    add(plate(w, h, 0.09, grey, face, [x, y, z]));
  }
  function screw(x: number, y: number, z: number, k = 0.52) {
    add(cyl(k * 1.3, 0.14, dark, 'z', [x, y, z]), cyl(k, 0.17, steel, 'z', [x, y, z + 0.08]));
    for (const a of [0.3, 1.87]) {
      const head = box(k * 1.55, k * 0.24, 0.04, dark, [x, y, z + 0.18]);
      head.rotation.z = a + x;
      add(head);
    }
  }
  function rail(width: number, z: number) {
    add(box(width, 3.8, 0.22, steel, [0, 0, z]));
    for (const sign of [-1, 1])
      add(box(width, 0.26, 1, steel, [0, sign * 1.9, z + 0.5]), box(width, 0.54, 0.2, steel, [0, sign * 2.08, z + 1]));
    for (let i = -9; i < 10; i += 2) add(box(1.16, 0.52, 0.06, grey, [i, 0, z + 0.13]));
  }
  let animate = (t: number, l: boolean, held: boolean, _seconds=2) => {
    void t;
    void l;
    void held;
  };
  // Field equipment shares the same camera, lighting and orbit controls.
  if (d === 'safety') {
    rail(22,-4.85)
    const yellow=mat('#facc20'),red=mat('#b21d15')
    add(box(7.5,13,9,yellow,[5,0,0]),box(7.3,8.5,.36,dark,[5,0,4.52]))
    for(const side of [-1,1]){
      add(box(7.55,2.1,1,grey,[5,5.4*side,4.48]))
      for(let i=0;i<4;i++){
        const x=2.3+i*1.8
        screw(x,side*5.7,5,.44)
        badge((side>0?['A1','S11','S21','13']:['A2','S12','S22','14'])[i],x,side*4.74,5.1,1.56,.72)
      }
    }
    badge('KSR1',5,3.35,4.8,6,1.05,'#f8cb29')
    badge('SAFETY RELAY',5,2.08,4.8,6,.87)
    const lamps=['POWER','CH 1','CH 2','OUT'].map((name,i)=>{
      const lamp=mat('#223927')
      add(cyl(.32,.23,lamp,'z',[2.7,.74-i*1.19,4.8]))
      badge(name,5.72,.74-i*1.19,4.77,4,.78)
      return lamp
    })
    add(box(10,11,1,white,[-5,0,0]),cyl(4.35,.49,yellow,'z',[-5,0,.7]),cyl(2.7,1.24,dark,'z',[-5,0,1.42]))
    badge('S0',-5,4.88,.59,2,.8)
    const cap=new T.Group()
    cap.position.x=-5
    cap.add(cyl(1.95,2,red,'z',[0,0,2.5]),cyl(3.55,1.22,red,'z',[0,0,3.58],64),cyl(3.42,.27,mat('#e92a22'),'z',[0,0,4.2],64))
    add(cap)
    animate=(t,permit)=>{
      cap.position.z=-t*.8
      lamps.forEach((lamp,i)=>lamp.emissive.setHex((i===0||(i===3?permit:t<.5))?0x55cc48:0))
    }
  } else if (d === 'pair' || d === 'changeover') {

    const pair=d==='pair'
    rail(pair?23:33,-5.2)
    const modules=(pair?['Open','Close']:['Line','Star','Delta']).map((desc,i)=>{
      const unit=contactorModule('K'+(i+1),desc)
      unit.g.position.x=pair?(i-.5)*11:(i-1)*10.7
      add(unit.g)
      return unit
    })
    const pivot=pair?0:5.35
    add(box(1.7,7,9,dark,[pivot,0,.4]),box(1.5,4,.4,grey,[pivot,0,5]))
    const arm=new T.Group()
    arm.position.set(pivot,0,5.6)
    arm.add(box(3.2,.48,.42,mat('#e89a35'),[0,0,0]),cyl(.22,.62,steel,'z',[0,0,0]))
    add(arm)
    for(const s of [-1,1])screw(pivot,2.7*s,4.92,.34)
    if(!pair)body.scale.setScalar(.7)
    animate=(t,gap,other)=>{
      const first=t>.5
      modules.forEach((unit,i)=>unit.set(!pair&&i===0?first:i===modules.length-1?other:pair?first:first&&!other&&!gap,false,.2))
      arm.rotation.z=other ? .55:first&&(pair||!gap)?-.55:0
    }
  } else if (d === 'timer') {

    rail(19,-4)
    add(box(5.8,13,7.9,white,[0,0,0.2]),box(5.74,9.5,2,grey,[0,0,5]),box(5.5,9.28,.2,white,[0,0,6]))
    for(const s of [-1,1]){
      const tags=s===1?['A1','15']:['A2','18']
      for(let i=0;i<2;i++){
        const x=i?1.32:-1.32
        screw(x,5.6*s,4.2,.62)
        badge(tags[i],x,4*s,6.12,2.4,.94)
        add(box(1.55,.14,1.8,dark,[x,s*6.53,1.6]))
      }
      for(let j=0;j<12;j++)add(box(.1,.18,4,grey,[s*2.91,j*.65-3.6,.5]))
    }
    badge('KT1   ON DELAY',0,2.93,6.12,5,.88,'#11525c','#ffffff')
    const face=canvasTex(5,4.8,100,(g,w,h)=>{
      g.fillStyle='#f6f5ea'
      g.fillRect(0,0,w,h)
      for(let i=0;i<=8;i++){
        const a=(i-4)*Math.PI/6
        text(g,String(1+i/2),w/2+187*Math.sin(a),h/2-187*Math.cos(a),37,'#192026',{align:'center'})
      }
      text(g,'sec',w/2,h-48,40,'#192026',{align:'center'})
    })
    add(plate(5,4.8,.12,grey,face,[0,0,6.13]),cyl(1.45,.42,dark,'z',[0,0,6.4]),cyl(1.3,.54,mat('#207995'),'z',[0,0,6.62]))
    const pointer=new T.Group()
    pointer.position.z=6.92
    pointer.add(box(.14,.81,.07,white,[0,.86,0]),box(1.17,.19,.09,dark,[0,0,0]))
    const lamp=mat('#36462f')
    add(pointer,cyl(.25,.17,lamp,'z',[-1.85,-2.93,6.23]))
    badge('15 – 18',.45,-2.94,6.12,3,.78)
    animate=(_,lit,__,seconds=2)=>{
      pointer.rotation.z=(3-seconds)*Math.PI/3
      lamp.emissive.setHex(lit?0x75ee44:0)
    }
  } else if (d === 'drive') {

    const paint = mat('#256795', 0.45, 0.27);
    add(
      box(21, 0.62, 8, grey, [0, -4.36, 0]),
      cyl(3.47, 8, paint, 'x', [-5, 0, 0]),
      cyl(3.9, 1.42, dark, 'x', [-9.5, 0, 0]),
      box(4, 2, 4, paint, [-5, 4, 0]),
      cyl(0.71, 7, steel, 'x', [1, 0, 0]),
      cyl(1.55, 2, gold, 'x', [1.4, 0, 0]),
      cyl(3.8, 4, paint, 'x', [6.5, 0, 0]),
      cyl(1.53, 4, steel, 'x', [10, 0, 0]),
      cyl(1.42, 5, paint, 'y', [6.5, 3.8, 0]),
      cyl(2.31, 0.67, steel, 'y', [6.5, 6.1, 0]),
    );
    coolingFins(body, [-5, 0, 0], 7.6, 3.4, paint);
    for (const x of [-7, -3, 6]) add(box(1.2, 1.3, 6, paint, [x, -3.6, 0]));
    badge(marked ? 'M1   3~  400 V' : '3~  400 V', -5, 0, 4, 6, 1.45);
  } else if (d === 'valve') {
    add(
      box(7, 3.3, 4, gold, [0, -2.5, 0]),
      cyl(2.8, 1.65, gold, 'y', [0, -0.58, 0]),
      cyl(0.95, 7, steel, 'y', [0, 3, 0]),
      box(5.1, 4.6, 4.6, dark, [0, 3.1, 0]),
      box(3.3, 3.6, 3.3, grey, [4, 3.1, 0]),
      cyl(1, 2.4, grey, 'x', [6.3, 3, 0]),
      cyl(0.46, 4, dark, 'x', [9, 3, 0]),
    );
    for (const sign of [-1, 1]) {
      add(cyl(2.12, 3, gold, 'x', [4 * sign, -2.5, 0], 6), cyl(1.49, 0.12, dark, 'x', [5.53 * sign, -2.5, 0]));
      screw(sign * 2.35, -2.56, 2, 0.34);
    }
    badge(marked ? 'Y1   1   2' : '24 V DC', 0, 3.1, 2.4, 4.7, 1.1);
    badge('→', 0, -2.5, 2.1, 2.5, 1.3);
  } else if (d === 'rack') {
    const rack = miniPlc(body, [1, 0, 0], ['Start', 'Stop', 'AUX'], ['K2', 'Lamp']);
    rack.g.scale.setScalar(0.51);
    add(box(4, 9, 5, white, [-10, 0, 0]));
    badge('24 V', -10, 0.6, 2.6, 3, 0.94);
    for (const s of [-1, 1]) for (const x of [-11, -10, -9]) screw(x, s * 3.77, 2.55, 0.29);
    animate = (t, _, inputOnly) => {
      rack.di.set(0, inputOnly || t > 0.3);
      rack.dq.set(0, t > 0.7);
    };
  } else if (d === 'switches') {
    const paint = mat('#296789'),
      orange = mat('#e78720');
    add(
      box(4.5, 6.6, 4, paint, [-6, -1.7, 0]),
      box(4, 5.9, 0.45, grey, [-6, -1.7, 2.1]),
      cyl(1, 1.55, dark, 'y', [-6, -5.7, 0]),
      box(3.9, 2, 3.8, steel, [-6, 2.55, 0]),
      cyl(0.92, 1.2, steel, 'z', [-6, 2.53, 2]),
    );
    screw(-6, 2.53, 2.73);
    screw(-7.3, 0.44, 2.42, 0.33);
    screw(-4.7, -3.85, 2.42, 0.33);
    badge(marked ? '13   14' : 'NO', -6, -1.7, 2.4, 3.6, 0.85);
    const lever = new T.Group();
    lever.position.set(-6, 2.53, 2.66);
    add(lever);
    lever.add(
      box(0.7, 4.2, 0.33, steel, [0, 2.1, 0]),
      cyl(1, 0.8, dark, 'z', [0, 4, 0.1]),
      cyl(0.39, 1, steel, 'z', [0, 4, 0.3]),
    );
    add(
      cyl(1, 10, steel, 'y', [6, 0, 0]),
      cyl(2.2, 1.4, steel, 'y', [6, 5, 0], 6),
      cyl(1.38, 0.42, dark, 'y', [6, -5, 0]),
      cyl(0.41, 2, dark, 'y', [6, 6, 0]),
    );
    const ring = cyl(2.8, 3.45, orange, 'y', [6, -3, 0]);
    add(ring);
    animate = (t) => {
      lever.rotation.z = -t * 0.8;
      ring.position.y = -3 + t * 5;
    };
  } else if (d === 'eyes') {
    add(
      cyl(1.6, 10, steel, 'y', [-5, 0, 0]),
      cyl(1.65, 1.3, mat('#1f77b5'), 'y', [-5, 5, 0]),
      cyl(0.55, 2, dark, 'y', [-5, -6, 0]),
    );
    for (let i = 0; i < 31; i++) add(cyl(1.68, 0.125, grey, 'y', [-5, i * 0.28 - 4.1, 0]));
    for (const y of [2, -2]) add(cyl(2.4, 0.84, steel, 'y', [-5, y, 0], 6));
    add(
      box(5.3, 8, 4.2, mat('#166291'), [4, 0, 0]),
      box(4.5, 6.6, 0.38, dark, [4, 0, 2.24]),
      cyl(0.77, 3, dark, 'y', [4, -5, 0]),
    );
    for (const y of [-1.4, 1.4])
      add(cyl(1.25, 0.36, grey, 'z', [4, y, 2.65]), cyl(1.09, 0.42, mat('#9f1f29', 0.15), 'z', [4, y, 2.75]));
    for (const x of [2, 6]) screw(x, 3.54, 2.2, 0.26);
  } else if (d === 'level') {
    const blue = mat('#196ab0');
    add(
      cyl(3.43, 4, blue, 'z', [-4, 2, 0]),
      cyl(3.1, 0.7, steel, 'z', [-4, 2, 2.2]),
      cyl(2.74, 0.65, dark, 'z', [-4, 2, 2.6]),
      cyl(1.31, 5, steel, 'y', [-4, -3.6, 0]),
      cyl(2, 1.3, steel, 'y', [-4, -3, 0], 6),
      cyl(0.96, 3, steel, 'x', [0, 2, 0]),
      cyl(0.51, 4, dark, 'x', [2, 2, 0]),
      box(5.2, 10, 5, grey, [6, 0, 0]),
    );
    badge(marked ? 'LT1' : '50.0 %', -4, 2, 3, 4.6, 1.73, '#c7d6a5');
    badge('mA', 6, 2.6, 2.6, 3, 0.94);
    for (const x of [4.5, 6, 7.5]) for (const y of [-4, 4]) screw(x, y, 2.55, 0.45);
    for (let i = 0; i < 8; i++) add(box(3, 0.18, 0.2, dark, [6, 1.65 - i * 0.47, 2.6]));
    for (let i = 0; i < 7; i++) add(cyl(1.43, 0.15, grey, 'y', [-4, -4.58 - i * 0.25, 0]));
  } else if (d === 'protection') {
    rail(22, -3);
    const blue = mat('#1269a0');
    for (const x of [-5, 5]) {
      const breaker = x < 0;
      add(box(8.7, 11, 5, breaker ? white : grey, [x, 0, 0]), box(8.45, 6.6, 2, breaker ? white : dark, [x, 0, 3.35]));
      for (const dx of [-2.7, 0, 2.7])
        for (const s of [-1, 1]) {
          screw(x + dx, 4.36 * s, 2.55, 0.65);
          add(box(1.7, 0.32, 2, dark, [x + dx, 5.45 * s, 0.6]));
        }
      badge(breaker ? '3P  •  C16' : marked ? 'F2   4 – 6 A' : '4 – 6 A', x, 2.46, 4.42, 7, 0.94);
      if (breaker) {
        for (const dx of [-2.7, 0, 2.7]) add(box(1.7, 3.4, 0.4, grey, [x + dx, -0.25, 4.4]));
        const bar = box(7.7, 1.15, 1.7, blue, [x, 0.4, 5.12]);
        add(bar);
        badge(marked ? 'Q1    I / O' : 'I    /    O', x, -2.61, 4.42, 5, 0.85);
        animate = (t) => {
          bar.position.y = 0.54 - t * 1.72;
        };
      } else {
        add(
          cyl(1.45, 0.46, white, 'z', [3, 0, 4.55]),
          box(1.6, 0.18, 0.1, dark, [3, 0, 4.81]),
          cyl(0.68, 0.65, blue, 'z', [7.6, 0.58, 4.56]),
          box(1.54, 0.8, 0.67, mat('#cb392a'), [7.6, -1.2, 4.55]),
        );
        for (const dx of [-1, 1]) screw(5 + dx, -2.46, 4.47, 0.38);
        if (marked) badge('95   96', 5, -3.39, 4.54, 3.42, 0.74);
      }
    }
  } else if (d === 'panel' || d === 'stop') {
    const stop = d === 'stop',
      x = stop ? 0 : -4;
    add(box(stop ? 11 : 17, 11, 0.48, white, [0, 0, -0.8]));
    for (const i of [-1, 1]) for (const j of [-1, 1]) screw(i * (stop ? 4.6 : 7.6), j * 4.65, -0.51, 0.3);
    if (stop) add(cyl(4.32, 0.38, mat('#ffd21e'), 'z', [0, 0, -0.37], 80));
    add(
      cyl(2.65, 0.96, dark, 'z', [x, 0, 0.2], 72),
      cyl(2.4, 0.4, grey, 'z', [x, 0, 0.74], 72),
      cyl(2.23, 0.35, dark, 'z', [x, 0, 1.05], 72),
    );
    const handle = new T.Group();
    handle.position.set(x, 0, 1.22);
    add(handle);
    if (stop) {
      const red = mat('#da2017', 0.3);
      handle.add(
        cyl(1.66, 1.94, red, 'z', [0, 0, 0.45]),
        cyl(3.12, 1.32, red, 'z', [0, 0, 1.92], 80, 2.88),
        cyl(2.72, 0.27, red, 'z', [0, 0, 2.67], 80),
      );
      for (const side of [0, Math.PI]) {
        const arc = new T.Mesh(new T.TorusGeometry(2, 0.095, 8, 56, 1.85), white);
        arc.position.z = 2.84;
        arc.rotation.z = side;
        handle.add(arc);
        const tip = new T.Mesh(new T.ConeGeometry(0.26, 0.64, 12), white);
        tip.position.set(side ? -2 : 2, 0, 2.84);
        tip.rotation.z = side + Math.PI;
        handle.add(tip);
      }
      animate = (_, __, held) => {
        handle.position.z = held ? 0.32 : 1.22;
      };
    } else {
      handle.add(box(1.08, 4.2, 1.4, dark, [0, 0, 0.53]), box(0.26, 1.83, 0.08, white, [0, 1, 1.25]));
      badge(marked ? 'S3   0   1' : '0       1', x, 3.55, -0.49, 5.5, 1.02);
      const lens = mat('#846013', 0.29);
      add(cyl(2.62, 1.18, dark, 'z', [4, 0, 0.12], 64), cyl(2.29, 0.94, lens, 'z', [4, 0, 1.17], 64));
      for (let i = 0; i < 8; i++) {
        const rim = new T.Mesh(new T.TorusGeometry(0.35 + i * 0.25, 0.042, 6, 56), lens);
        rim.position.set(4, 0, 1.65);
        add(rim);
      }
      badge(marked ? 'H1   CALL' : 'CALL', 4, 3.55, -0.49, 5.3, 1.02);
      animate = (_, lit, held) => {
        handle.rotation.z = held ? -0.67 : 0.67;
        lens.emissive.set(lit ? '#ffb700' : '#120600');
      };
    }
    for (const i of stop ? [0] : [-4, 4]) {
      add(cyl(2, 2, dark, 'z', [i, 0, -2]), box(3.8, 4.3, 3.2, grey, [i, 0, -4]));
      for (const y of [-1, 1]) add(cyl(0.55, 0.35, steel, 'z', [i, y, -5.62]));
    }
  } else if (d === 'rail') {
    rail(21, -3.3);
    add(box(7.5, 12, 6, white, [-4.7, 0, 0.4]), box(7.62, 7, 1, white, [-4.7, 0, 3.65]));
    for (let i = 0; i < 14; i++) add(box(5, 0.16, 0.9, dark, [-4.8, 2.1 - i * 0.33, 3.79]));
    for (const y of [-5, 5]) for (let i = 0; i < 4; i++) screw(-7.3 + 1.72 * i, y, 3.44);
    badge('DC   24 V', -4.7, 3, 4.21, 6.6, 1, '#15605b', '#ffffff');
    badge('−    −    +    +', -4.7, -3.05, 4.21, 6.7, 0.74);
    for (const i of [0, 1, 2]) {
      const m = mat(i === 1 ? '#338bd3' : '#a9b0b4'),
        x = 2 + i * 2.25;
      add(box(2.18, 8, 5, m, [x, 0, 0.3]), box(2.16, 4, 1, m, [x, 0, 3.2]));
      for (const y of [-1, 1]) {
        screw(x, 1.18 * y, 3.72, 0.42);
        add(box(1.28, 1.1, 0.2, dark, [x, 2.98 * y, 2.83]));
      }
      badge(String(i + 1), x, 0, 3.8, 1.45, 0.75);
    }
    for (const i of [0, 1]) {
      const x = i ? [6.5, 2.4, 4.25][route] : route === 1 ? 1.6 : 2;
      const color = mat(i ? '#175fba' : '#c72f27');
      add(
        tube(
          [
            [x, 3, 2.85],
            [x, 3, 3.7],
            [x, 4.6, 4.1],
            [x, 6.65, 4.1],
            [x + 0.48, 7.65, 3.5],
          ],
          0.21,
          color,
        ).mesh,
      );
      add(cyl(0.33, 0.9, grey, 'y', [x, 4, 4]));
      if (marked) badge(String(101 + i), x, 5 + i * 1.12, 4.25, 1.9, 0.94);
    }
  } else if (d === 'relay') {
    rail(17, -4.1);
    add(box(8.7, 12.5, 4, dark, [0, 0, -1.35]), box(8.45, 8.35, 6.2, grey, [0, 0, 1.4]));
    for (const sign of [-1, 1])
      for (let i = 0; i < 3; i++) {
        const x = (i - 1) * 2.8;
        add(box(2.65, 2.35, 2.1, dark, [x, sign * 5.15, 1.45]));
        screw(x, sign * 5.23, 2.52);
        if (marked) badge((sign > 0 ? ['A1', '13', '21'] : ['A2', '14', '22'])[i], x, sign * 4.12, 4.65, 2, 0.75);
      }
    add(box(7.75, 7.22, 0.3, dark, [0, 0, 4.5]));
    add(cyl(1.4, 3.98, dark, 'y', [-1.88, 0, 6]));
    const enamel = mat('#d58039', 0.29, 0.21);
    for (let i = 0; i < 24; i++) {
      const turn = new T.Mesh(new T.TorusGeometry(1.415, 0.082, 8, 48), enamel);
      turn.rotation.x = Math.PI / 2;
      turn.position.set(-1.88, -1.86 + i * 0.162, 6);
      add(turn);
    }
    for (const y of [-2.06, 2.06]) add(cyl(1.68, 0.22, dark, 'y', [-1.88, y, 6]));
    add(cyl(0.87, 5, steel, 'y', [-1.88, 0, 6]));
    const arm = new T.Group();
    add(arm);
    arm.add(box(5.45, 0.34, 1.7, steel, [0, 2.65, 6]), box(0.45, 4.65, 0.52, white, [2.38, 0.29, 6.14]));
    const spring = tube(
      Array.from({ length: 85 }, (_, i): [number, number, number] => [
        0.49 + 0.27 * Math.cos(i * 0.52),
        i * 0.027,
        0.27 * Math.sin(i * 0.52),
      ]),
      0.053,
      steel,
    ).mesh;
    spring.position.set(0, 0.35, 6.6);
    add(spring);
    for (const x of [1.3, 2.5]) {
      const nc = x > 2;
      add(
        box(0.38, nc ? 1.92 : 2.6, 0.57, gold, [x, nc ? 1.51 : -2, 6.5]),
        cyl(0.32, 0.44, steel, 'y', [x, nc ? 0.66 : -0.58, 6.5]),
      );
      arm.add(box(0.66, 0.32, 1, gold, [x, -0.2, 6.5]));
    }
    const cover = mat('#aecadb', 0.14);
    cover.transparent = true;
    cover.opacity = 0.12;
    cover.depthWrite = false;
    add(box(8, 7.34, 3.61, cover, [0, 0, 6.36]));
    for (const x of [-3.88, 3.88]) add(box(0.14, 7.35, 3.77, steel, [x, 0, 6.32]));
    badge(marked ? 'K1    24 V DC' : '24 V DC', 0, -2.98, 8.23, 6.86, 0.94);
    animate = (t) => {
      arm.position.y = 0.48 * (1 - t);
      spring.scale.y = 1 + 0.22 * (1 - t);
    };
  } else {
    const main = contactorModule(marked ? 'K2' : '  ', '24 V DC', marked);
    add(main.g);
    for (let i = 0; i < 7; i++)
      for (const s of [-1, 1]) add(box(0.2, 0.25, 5, grey, [4.49 * s, i * 0.83 - 2.6, -0.82]));
    const block = mat('#e8e8dd');
    add(box(3, 10, 7, block, [6.1, 0, 1.28]));
    for (const sign of [-1, 1]) {
      screw(6.1, sign * 3.92, 4.84);
      badge(sign > 0 ? '13' : '14', 6.1, sign * 2.52, 4.88, 2.2, 1);
    }
    add(box(1.13, 3.1, 0.3, dark, [6.1, 0, 4.9]));
    const slider = box(0.85, 1.22, 0.28, mat('#e98c28'), [6.1, 0, 5.08]);
    add(slider);
    badge('NO', 6.1, -1.96, 4.92, 1.95, 0.49);
    animate = (t, _, held) => {
      main.set(t > 0.5, held, 0.2);
      slider.position.y = 0.85 - t * 1.7;
    };
  }
  scene.add(new T.HemisphereLight(0xfffcf4, 0xc0cfdd, 1.28));
  const key = new T.DirectionalLight(0xfff6e8, 2.05);
  key.position.set(-14, 28, 21);
  key.castShadow = true;
  Object.assign(key.shadow.camera, { left: -14, right: 14, top: 14, bottom: -14, near: 1, far: 80 });
  key.shadow.camera.updateProjectionMatrix();
  key.shadow.mapSize.setScalar(1024);
  key.shadow.normalBias = 0.018;
  scene.add(key);
  const fill = new T.DirectionalLight(0xdfebff, 0.75);
  fill.position.set(12, 2, -7);
  scene.add(fill);
  body.traverse((m) => {
    if (m instanceof T.Mesh && !m.material.transparent) m.castShadow = m.receiveShadow = true;
  });
  r.shadowMap.enabled = true;
  r.shadowMap.type = T.PCFSoftShadowMap;
  r.toneMapping = T.NeutralToneMapping;
  scene.background = new T.Color('#e9eef1');
  const draw = () => r.render(scene, camera);
  orbit.addEventListener('change', draw);
  function reset() {
    camera.position.set(d==="timer"?7:15, d === 'relay' && marked ? 1 : 9, 38);
    orbit.update();
    draw();
  }
  function size() {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (!w || !h) return;
    const half = d==="timer"?Math.max(8,10*h/w):Math.max(d === 'relay' ? 8.26 : 8.8, (12 * h) / w);
    camera.top = half;
    camera.bottom = -half;
    camera.right = (half * w) / h;
    camera.left = -camera.right;
    camera.updateProjectionMatrix();
    r.setSize(w, h, false);
    draw();
  }
  const resize = new ResizeObserver(size);
  resize.observe(canvas);
  size();
  reset();
  let frame = 0,
    t = 0;
  return {
    reset,
    set(run: boolean, lit: boolean, held: boolean, seconds:number) {
      cancelAnimationFrame(frame);
      const from = t,
        start = performance.now();
      function move(now: number) {
        const k = matchMedia('(prefers-reduced-motion: reduce)').matches ? 1 : Math.min(1, (now - start) / 260);
        t = from + (+run - from) * k;
        animate(t, lit, held, seconds);
        draw();
        if (k < 1 && from !== +run) frame = requestAnimationFrame(move);
      }
      move(start);
    },
    dispose() {
      cancelAnimationFrame(frame);
      resize.disconnect();
      orbit.dispose();
      key.shadow.dispose();
      disposeScene(scene);
      r.dispose();
    },
  };
}
export default function Equipment({
  device,
  marked,
  active,
  lit,
  held,
  fallback,
  route = 2,
  seconds=2,
}: {
  fallback: React.ReactNode;
  route?: number;
  seconds?: number;
  device: Device | Model | 'safety' | 'timer' | 'pair' | 'changeover';
  marked: boolean;
  active: boolean;
  lit: boolean;
  held: boolean;
}) {
  const ref = useRef<HTMLCanvasElement>(null),
    model = useRef<ReturnType<typeof assemble>>();
  const [error, setError] = useState(false);
  useEffect(() => {
    try {
      model.current = assemble(ref.current!, device, marked, route);
    } catch (e) {
      console.warn(e);
      setError(true);
    }
    return () => model.current?.dispose();
  }, [device, marked, route]);
  useEffect(() => model.current?.set(active, lit, held, seconds), [active, lit, held, seconds, device, marked, route]);
  return error ? (
    <><GraphicsNotice />{fallback}</>
  ) : (
    <div className="button-view">
      <canvas ref={ref} aria-label={device + ' model'} />
      <div>
        Drag to rotate<button onClick={() => model.current?.reset()}>Reset view</button>
      </div>
    </div>
  );
}
