import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

export function mat(color: THREE.ColorRepresentation, rough = 0.72, metal = 0) {
  return new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal });
}

/** A plain unlit colour: LEDs, lit lenses and indicator flags. */
export function flat(color: THREE.ColorRepresentation, opts: THREE.MeshBasicMaterialParameters = {}) {
  return new THREE.MeshBasicMaterial({ color, ...opts });
}

type M = THREE.Material | THREE.Material[];

export function box(w: number, h: number, d: number, m: M, at?: [number, number, number], bevel = true) {
  const radius = Math.min(0.65, Math.min(w, h, d) * 0.085);
  const geometry = bevel && radius > 0.04 ? new RoundedBoxGeometry(w, h, d, 1, radius) : new THREE.BoxGeometry(w, h, d);
  const mesh = new THREE.Mesh(geometry, m);
  if (at) mesh.position.set(...at);
  return mesh;
}

/** A box whose front (+z) face carries a texture: module faceplates, name plates. */
export function plate(w: number, h: number, d: number, body: THREE.Material, face: THREE.Texture, at?: [number, number, number]) {
  const front = new THREE.MeshStandardMaterial({ map: face, roughness: 0.8 });
  return box(w, h, d, [body, body, body, body, front, body], at);
}

export type Axis = 'x' | 'y' | 'z';

/** A cylinder along the given axis. */
export function cyl(r: number, len: number, m: M, axis: Axis = 'y', at?: [number, number, number], seg = 40, rTop = r) {
  const g = new THREE.CylinderGeometry(rTop, r, len, seg);
  if (axis === 'x') g.rotateZ(-Math.PI / 2);
  if (axis === 'z') g.rotateX(Math.PI / 2);
  const mesh = new THREE.Mesh(g, m);
  if (at) mesh.position.set(...at);
  return mesh;
}

export function tube(points: [number, number, number][], r: number, m: THREE.Material, tension = 0.5) {
  const curve = new THREE.CatmullRomCurve3(
    points.map((p) => new THREE.Vector3(...p)),
    false,
    'catmullrom',
    tension,
  );
  const mesh = new THREE.Mesh(new THREE.TubeGeometry(curve, Math.max(24, points.length * 16), r, 12, false), m);
  return { mesh, length: curve.getLength() };
}

/** Draws on a canvas and wraps it as a texture. `px` is pixels per scene unit. */
export function canvasTex(w: number, h: number, px: number, draw: (g: CanvasRenderingContext2D, W: number, H: number) => void) {
  const c = document.createElement('canvas');
  c.width = Math.round(w * px);
  c.height = Math.round(h * px);
  const g = c.getContext('2d')!;
  draw(g, c.width, c.height);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

export const FONT = `'Inter', system-ui, sans-serif`;
export const MONO = `'JetBrains Mono', ui-monospace, monospace`;

export function text(g: CanvasRenderingContext2D, s: string, x: number, y: number, size: number, color: string, opts: { align?: CanvasTextAlign; weight?: number; mono?: boolean } = {}) {
  g.fillStyle = color;
  g.font = `${opts.weight ?? 700} ${size}px ${opts.mono ? MONO : FONT}`;
  g.textAlign = opts.align ?? 'left';
  g.textBaseline = 'middle';
  g.fillText(s, x, y);
}

export interface Callout {
  el: HTMLDivElement;
  anchor: THREE.Vector3;
  side: 'top' | 'bottom';
  /** set to hide the callout, e.g. a warning that only matters in a fault */
  hidden?: boolean;
}

/** A callout: small text kept in a band along the top or bottom edge, with a hairline arrow to `anchor`. */
export function callout(html: string, anchor: [number, number, number], side: Callout['side'] = 'top'): Callout {
  const el = document.createElement('div');
  el.className = 'p3-tag';
  el.innerHTML = html;
  return { el, anchor: new THREE.Vector3(...anchor), side };
}

/** Sets a label's text only when it changes, to keep the DOM quiet at 60 fps. */
export function setText(el: HTMLElement, s: string) {
  if (el.textContent !== s) el.textContent = s;
}

export function disposeScene(scene: THREE.Scene) {
  scene.traverse((o) => {
    const m = o as THREE.Mesh;
    if (m instanceof THREE.InstancedMesh) m.dispose();
    m.geometry?.dispose();
    const mats = Array.isArray(m.material) ? m.material : m.material ? [m.material] : [];
    for (const mt of mats) {
      for (const v of Object.values(mt)) if (v instanceof THREE.Texture) v.dispose();
      mt.dispose();
    }
  });
}

/** Repeatable grain for concrete, rubber and paper, generated once at scene creation. */
export function grain(g: CanvasRenderingContext2D, w: number, h: number, strength: number) {
  const pixels = g.getImageData(0, 0, w, h);
  let seed = 41;
  for (let i = 0; i < pixels.data.length; i += 4) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const delta = (seed / 0x100000000 - 0.5) * strength;
    for (let j = 0; j < 3; j++) pixels.data[i + j] += delta;
  }
  g.putImageData(pixels, 0, 0);
}
