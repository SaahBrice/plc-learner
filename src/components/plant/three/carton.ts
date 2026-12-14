import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { canvasTex, grain, text } from './kit';

export function cartonGeometry(width: number, height: number, depth: number) {
  const panel = (w: number, h: number, face: 'end' | 'lid' | 'front') => {
    const paper = canvasTex(w, h, 22, (g, W, H) => {
      const kraft = g.createLinearGradient(0, 0, W, 0);
      kraft.addColorStop(0, '#946332');
      kraft.addColorStop(0.025, '#c3945d');
      kraft.addColorStop(0.92, '#cda36c');
      kraft.addColorStop(1, '#a4713e');
      g.fillStyle = kraft;
      g.fillRect(0, 0, W, H);
      g.fillStyle = '#5334170b';
      for (let x = 0; x < W; x += 8) g.fillRect(x, 0, 4, H);
      grain(g, W, H, 31);
      if (face === 'lid') {
        g.fillStyle = '#674323';
        g.fillRect(0, H / 2 - 2, W, 5);
      }
      if (face !== 'front') {
        g.fillStyle = '#aa7325a0';
        if (face === 'lid') g.fillRect(0, H / 2 - 54, W, 108);
        else for (const y of [0, H - 115]) g.fillRect(W / 2 - 54, y, 108, 115);
      }
      if (face === 'front') {
        g.translate(62, 82);
        g.rotate(-0.027);
        g.fillStyle = '#fffdf5';
        g.fillRect(0, 0, 312, 226);
        text(g, 'SHIP TO', 16, 23, 18, '#151515');
        text(g, 'B 12', 15, 69, 54, '#151515', { mono: true });
        text(g, 'SORT  03', 176, 65, 24, '#151515');
        g.fillStyle = '#181716';
        g.fillRect(12, 104, 288, 3);
        for (let x = 18; x < 290; x += 4 + x % 7) g.fillRect(x, 119, 1 + x % 4, 67);
        text(g, '006  98142  031', 153, 205, 18, '#151515', { align: 'center', mono: true });
        g.resetTransform();
      }
      if (face !== 'lid') {
        g.fillStyle = '#44321f';
        for (const x of [W - 142, W - 82]) {
          g.fillRect(x - 7, H - 139, 14, 72);
          g.beginPath();
          g.moveTo(x - 27, H - 132);
          g.lineTo(x, H - 171);
          g.lineTo(x + 27, H - 132);
          g.fill();
        }
        g.fillRect(W - 176, H - 55, 128, 10);
      }
    });
    const material = new THREE.MeshStandardMaterial({ map: paper, roughness: 0.92, bumpMap: paper, bumpScale: 0.045 });
    if (face !== 'front') {
      material.roughnessMap = canvasTex(w, h, 22, (g, W, H) => {
        g.fillStyle = '#fff';
        g.fillRect(0, 0, W, H);
        g.fillStyle = '#484848';
        if (face === 'lid') g.fillRect(0, H / 2 - 54, W, 108);
        else for (const y of [0, H - 115]) g.fillRect(W / 2 - 54, y, 108, 115);
      });
    }
    return material;
  };
  const end = panel(depth, height, 'end');
  const lid = panel(width, depth, 'lid');
  const front = panel(width, height, 'front');
  const prototype = new THREE.Mesh(new RoundedBoxGeometry(width, height, depth, 2, 0.42), [end, end, lid, lid, front, front]);
  prototype.castShadow = prototype.receiveShadow = true;
  return prototype;
}
