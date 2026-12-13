// Hosts a three.js plant scene: renderer, camera with gentle orbit, HTML labels, camera presets,
// press-and-hold on 3D push buttons, and a render loop that reads the live plant every frame.
import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { CSS2DRenderer } from 'three/examples/jsm/renderers/CSS2DRenderer.js';
import type { PlantInstance } from '../../../../engine/plant';
import type { PlantViewProps } from '../parts';
import { disposeScene } from './kit';

export interface Op {
  name: string;
  kind: 'hold' | 'tap';
}
export interface CamView {
  label: string;
  pos: [number, number, number];
  target: [number, number, number];
}
export interface BuiltScene {
  update(plant: PlantInstance, dt: number, t: number): void;
  views: CamView[];
}
export type SceneBuilder = (scene: THREE.Scene, clickable: (obj: THREE.Object3D, op: Op) => void) => BuiltScene;

export function Scene3D({ plant, onOperate, build, fallback }: PlantViewProps & { build: SceneBuilder; fallback: JSX.Element }) {
  const host = useRef<HTMLDivElement>(null);
  const plantRef = useRef(plant);
  plantRef.current = plant;
  const opRef = useRef(onOperate);
  opRef.current = onOperate;
  const [failed, setFailed] = useState(false);
  const [views, setViews] = useState<CamView[]>([]);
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
    const labels = new CSS2DRenderer();
    labels.domElement.className = 'p3-labels';
    el.appendChild(labels.domElement);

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
    });
    setViews(built.views);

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
      labels.setSize(w, h);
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
      labels.render(scene, camera);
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
      labels.domElement.remove();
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
      </div>
    </div>
  );
}
