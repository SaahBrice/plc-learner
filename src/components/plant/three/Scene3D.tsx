// Hosts a three.js plant scene: renderer, camera with gentle orbit, callout labels, camera presets,
// press-and-hold on 3D push buttons, and a render loop that reads the live plant every frame.
import { useEffect, useReducer, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import type { PlantInstance } from '../../../../engine/plant';
import type { PlantViewProps } from '../parts';
import { disposeScene, type Callout } from './kit';

export interface Op {
  name: string;
  /** hold: TRUE while pressed · tap: a TRUE/FALSE pulse · toggle: flips the value `get` reads */
  kind: 'hold' | 'tap' | 'toggle';
  get?: (p: PlantInstance) => boolean;
}
/** Operator actions shown in the footer bar, for things that are not panel devices. */
export type Extra =
  | { kind: 'button'; label: (p: PlantInstance) => string; active?: (p: PlantInstance) => boolean; run: (p: PlantInstance, op: PlantViewProps['onOperate']) => void }
  | { kind: 'range'; label: string; unit: string; min: number; max: number; step: number; get: (p: PlantInstance) => number; set: (op: PlantViewProps['onOperate'], v: number) => void };
export interface CamView {
  label: string;
  pos: [number, number, number];
  target: [number, number, number];
}
export interface BuiltScene {
  update(plant: PlantInstance, dt: number, t: number): void;
  views: CamView[];
  callouts: Callout[];
  extras?: Extra[];
}
export type SceneBuilder = (scene: THREE.Scene, clickable: (obj: THREE.Object3D, op: Op) => void, plant: PlantInstance) => BuiltScene;

export function Scene3D({ plant, onOperate, build, fallback }: PlantViewProps & { build: SceneBuilder; fallback: JSX.Element }) {
  const host = useRef<HTMLDivElement>(null);
  const plantRef = useRef(plant);
  plantRef.current = plant;
  const opRef = useRef(onOperate);
  opRef.current = onOperate;
  const [failed, setFailed] = useState(false);
  const [views, setViews] = useState<CamView[]>([]);
  const [extras, setExtras] = useState<Extra[]>([]);
  const [, bump] = useReducer((x: number) => x + 1, 0);
  const [active, setActive] = useState(0);
  const go = useRef<(i: number) => void>(() => {});

  useEffect(() => {
    const el = host.current!;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true });
    } catch {
      setFailed(true);
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setClearColor(0xffffff);
    const canvas = renderer.domElement;
    canvas.className = 'p3-canvas';
    el.appendChild(canvas);
    const labels = document.createElement('div');
    labels.className = 'p3-labels';
    el.appendChild(labels);

    const scene = new THREE.Scene();
    scene.add(new THREE.HemisphereLight(0xffffff, 0xd5dbe4, 2.1));
    const key = new THREE.DirectionalLight(0xffffff, 1.5);
    key.position.set(-60, 140, 120);
    const fill = new THREE.DirectionalLight(0xffffff, 0.55);
    fill.position.set(140, 50, 60);
    scene.add(key, fill);

    const camera = new THREE.PerspectiveCamera(34, 16 / 9, 1, 2000);
    const clickables: THREE.Object3D[] = [];
    const built = build(scene, (obj, op) => {
      obj.userData.op = op;
      clickables.push(obj);
    }, plantRef.current);
    setViews(built.views);
    setExtras(built.extras ?? []);
    const leaders = makeLeaders(labels, built.callouts);

    // Buttons first: this listener must run before OrbitControls' own, so a press does not orbit.
    const ray = new THREE.Raycaster();
    const ndc = new THREE.Vector2();
    const pick = (e: PointerEvent): Op | null => {
      const r = canvas.getBoundingClientRect();
      ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
      ray.setFromCamera(ndc, camera);
      let o: THREE.Object3D | null | undefined = ray.intersectObjects(clickables, true)[0]?.object;
      while (o && !o.userData.op) o = o.parent;
      return (o?.userData.op as Op) ?? null;
    };
    let held: string | null = null;
    const down = (e: PointerEvent) => {
      const op = pick(e);
      if (!op) return;
      e.preventDefault();
      controls.enabled = false;
      if (op.kind === 'hold') {
        held = op.name;
        opRef.current(op.name, true);
      } else if (op.kind === 'toggle') {
        opRef.current(op.name, !op.get?.(plantRef.current));
      } else {
        opRef.current(op.name, true);
        opRef.current(op.name, false);
      }
    };
    const up = () => {
      if (held) opRef.current(held, false);
      held = null;
      controls.enabled = true;
    };
    const move = (e: PointerEvent) => {
      if (!e.buttons) canvas.style.cursor = pick(e) ? 'pointer' : 'grab';
    };
    canvas.addEventListener('pointerdown', down);
    canvas.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);

    const controls = new OrbitControls(camera, canvas);
    controls.enablePan = false;
    controls.enableZoom = false; // the wheel keeps scrolling the lesson; presets give the close-ups
    controls.enableDamping = true;
    controls.dampingFactor = 0.12;
    controls.rotateSpeed = 0.55;
    controls.minAzimuthAngle = -0.85;
    controls.maxAzimuthAngle = 0.85;
    controls.minPolarAngle = 0.55;
    controls.maxPolarAngle = 1.52;

    // camera presets, eased
    const v0 = built.views[0];
    camera.position.set(...v0.pos);
    controls.target.set(...v0.target);
    let tween: { p0: THREE.Vector3; t0: THREE.Vector3; p1: THREE.Vector3; t1: THREE.Vector3; k: number } | null = null;
    go.current = (i: number) => {
      const v = built.views[i];
      tween = { p0: camera.position.clone(), t0: controls.target.clone(), p1: new THREE.Vector3(...v.pos), t1: new THREE.Vector3(...v.target), k: 0 };
      setActive(i);
    };

    const resize = () => {
      const w = el.clientWidth;
      const h = el.clientHeight;
      if (!w || !h) return;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    const ro = new ResizeObserver(resize);
    ro.observe(el);
    resize();

    let visible = true;
    const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting));
    io.observe(el);

    let raf = 0;
    let last = performance.now();
    let t = 0;
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      if (!visible || document.hidden) return;
      t += dt;
      if (tween) {
        tween.k = Math.min(1, tween.k + dt / 0.7);
        const e = tween.k < 0.5 ? 2 * tween.k * tween.k : 1 - (-2 * tween.k + 2) ** 2 / 2;
        camera.position.lerpVectors(tween.p0, tween.p1, e);
        controls.target.lerpVectors(tween.t0, tween.t1, e);
        if (tween.k >= 1) tween = null;
      }
      controls.update();
      built.update(plantRef.current, dt, t);
      renderer.render(scene, camera);
      leaders.layout(camera, el.clientWidth, el.clientHeight);
    };
    raf = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      canvas.removeEventListener('pointerdown', down);
      canvas.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
      if (held) opRef.current(held, false);
      controls.dispose();
      disposeScene(scene);
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
      labels.remove();
    };
  }, [build]);

  if (failed) return fallback;
  return (
    <div className="p3">
      <div className="p3-stage" ref={host} title="Drag to turn the view. Press the push buttons and the blue reset on F2." />
      <div className="p3-bar">
        {views.map((v, i) => (
          <button key={v.label} className={i === active ? 'on' : ''} onClick={() => go.current(i)}>
            {v.label}
          </button>
        ))}
        {extras.length > 0 && <span className="p3-sep" />}
        {extras.map((x, i) =>
          x.kind === 'button' ? (
            <button
              key={i}
              className={x.active?.(plant) ? 'act on' : 'act'}
              onClick={() => {
                x.run(plantRef.current, opRef.current);
                bump();
              }}
            >
              {x.label(plant)}
            </button>
          ) : (
            <label key={i} className="p3-range">
              {x.label}
              <input
                type="range"
                min={x.min}
                max={x.max}
                step={x.step}
                value={x.get(plant)}
                onChange={(e) => {
                  x.set(opRef.current, Number(e.target.value));
                  bump();
                }}
              />
              <span>
                {x.get(plant)} {x.unit}
              </span>
            </label>
          ),
        )}
      </div>
    </div>
  );
}

const SVG = 'http://www.w3.org/2000/svg';
let uid = 0;

/** Keeps callout text in two bands (top, bottom edge), spread apart so none overlaps, with a
 *  hairline arrow from each label to its anchor. Labels whose anchor is off-screen are hidden. */
function makeLeaders(host: HTMLElement, callouts: Callout[]) {
  const id = `p3-arrow-${++uid}`;
  const svg = document.createElementNS(SVG, 'svg');
  svg.setAttribute('class', 'p3-leaders');
  svg.innerHTML = `<defs><marker id="${id}" viewBox="0 0 8 8" refX="7.5" refY="4" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,1 L8,4 L0,7 z" fill="#5b6880"/></marker></defs>`;
  host.appendChild(svg);
  const items = callouts.map((c) => {
    host.appendChild(c.el);
    const line = document.createElementNS(SVG, 'line');
    line.setAttribute('marker-end', `url(#${id})`);
    svg.appendChild(line);
    return { c, line, x: 0, y: 0, w: 0, h: 0, on: false };
  });
  const v = new THREE.Vector3();
  const PAD = 6;
  return {
    layout(camera: THREE.Camera, W: number, H: number) {
      for (const it of items) {
        v.copy(it.c.anchor).project(camera);
        it.x = ((v.x + 1) / 2) * W;
        it.y = ((1 - v.y) / 2) * H;
        it.on = !it.c.hidden && v.z < 1 && it.x > 2 && it.x < W - 2 && it.y > 2 && it.y < H - 2;
        it.w = it.c.el.offsetWidth;
        it.h = it.c.el.offsetHeight;
      }
      for (const side of ['top', 'bottom'] as const) {
        const row = items.filter((it) => it.on && it.c.side === side).sort((a, b) => a.x - b.x);
        const left = row.map((it) => Math.min(Math.max(it.x - it.w / 2, PAD), W - it.w - PAD));
        for (let k = 1; k < row.length; k++) left[k] = Math.max(left[k], left[k - 1] + row[k - 1].w + 10);
        for (let k = row.length - 1; k >= 0; k--) {
          const max = k === row.length - 1 ? W - row[k].w - PAD : left[k + 1] - row[k].w - 10;
          left[k] = Math.max(PAD, Math.min(left[k], max));
        }
        row.forEach((it, k) => {
          const top = side === 'top' ? PAD : H - it.h - PAD;
          it.c.el.style.transform = `translate(${Math.round(left[k])}px, ${Math.round(top)}px)`;
          const sx = Math.min(Math.max(it.x, left[k] + 8), left[k] + it.w - 8);
          const sy = side === 'top' ? top + it.h + 1 : top - 1;
          it.line.setAttribute('x1', sx.toFixed(1));
          it.line.setAttribute('y1', sy.toFixed(1));
          it.line.setAttribute('x2', it.x.toFixed(1));
          it.line.setAttribute('y2', it.y.toFixed(1));
        });
      }
      for (const it of items) {
        it.c.el.style.visibility = it.on ? 'visible' : 'hidden';
        it.line.style.visibility = it.on ? 'visible' : 'hidden';
      }
    },
  };
}
