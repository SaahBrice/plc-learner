// Runs a PLC program against a plant in real time (scaled by speed) for the Lab and lesson program cards.
import { cue } from './audio/sound';
import { plantFrame } from './audio/events';
import { useMachine } from './audio/useMachine';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { PlantDef, PlantInstance } from '../../engine/plant';
import { Runtime, type CompiledProgram } from '../../engine/runtime';
import type { Phase, Value } from '../../engine/types';

export interface Sim {
  rt: Runtime | null;
  plant: PlantInstance;
  running: boolean;
  speed: number;
  /** increments on every visible change, to re-render */
  tick: number;
  run(): void;
  pause(): void;
  stepScan(): void;
  stepPhase(): Phase | undefined;
  reset(): void;
  powerCycle(): void;
  setSpeed(s: number): void;
  operate(name: string, v: Value): void;
  setFault(id: string, on: boolean): void;
  force(name: string, v: Value | undefined): void;
}

const MAX_SCANS_PER_FRAME = 400;

export function useSim(program: CompiledProgram | null, plantDef: PlantDef, opts: { windowMs?: number; record?: string[]; inject?: Record<string, boolean> } = {}): Sim {
  // hidden faults (troubleshooting missions) are present in every fresh plant
  const make = () => {
    const p = plantDef.create();
    for (const [id, on] of Object.entries(opts.inject ?? {})) p.setFault(id, on);
    return p;
  };
  const plantRef = useRef<PlantInstance>(make());
  const rtRef = useRef<Runtime | null>(null);
  const [running, setRunning] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [tick, setTick] = useState(0);
  const currentPlant = plantRef.current;
  useMachine(currentPlant, () => plantFrame(currentPlant), running && !rtRef.current?.fault);
  const acc = useRef(0);
  const last = useRef(0);
  const bump = useCallback(() => setTick((t) => t + 1), []);
  const windowMs = opts.windowMs ?? 20000;
  const recordKey = (opts.record ?? []).join(',');

  // New plant type: fresh plant and runtime.
  useEffect(() => {
    if (plantRef.current.def !== plantDef) plantRef.current = make();
  }, [plantDef]);

  // New program: "download" it. The plant keeps its physical state; PLC memory starts fresh.
  useEffect(() => {
    if (plantRef.current.def !== plantDef) plantRef.current = make();
    if (!program) {
      rtRef.current = null;
      bump();
      return;
    }
    const prev = rtRef.current;
    try {
      const rt = new Runtime(program, plantRef.current, { traceWindowMs: windowMs, record: opts.record });
      if (prev) {
        // online change: variables that still exist with the same type keep their values
        for (const slot of prev.mem.slots()) {
          const n = rt.mem.resolve(slot.name);
          if (n && n.type === slot.type) n.value = slot.isFb ? { ...(slot.value as object) } as any : slot.value;
        }
        rt.time = prev.time;
        rt.scanCount = prev.scanCount;
        for (const [k, v] of prev.forces) rt.force(k, v);
        rt.trace.clear(prev.time);
        rt.trace.record(prev.time, (n) => rt.read(n));
      }
      rtRef.current = rt;
    } catch {
      rtRef.current = null;
    }
    bump();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [program, plantDef, recordKey]);

  // animation loop
  useEffect(() => {
    if (!running) return;
    let raf = 0;
    last.current = performance.now();
    const frame = (now: number) => {
      const rt = rtRef.current;
      const dt = Math.min(100, now - last.current);
      last.current = now;
      if (rt && !rt.fault) {
        acc.current += dt * speed;
        let n = 0;
        while (acc.current >= rt.scanMs && n < MAX_SCANS_PER_FRAME) {
          rt.scan();
          acc.current -= rt.scanMs;
          n++;
          if (rt.fault) break;
        }
        if (n >= MAX_SCANS_PER_FRAME) acc.current = 0;
        if (rt.fault) {
          cue('fault');
          setRunning(false);
        }
      } else if (!rt) {
        // no valid program: the plant still evolves (e.g. a tank keeps filling) with outputs off
        plantRef.current.step(dt * speed);
      }
      bump();
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [running, speed, bump]);

  return {
    rt: rtRef.current,
    plant: plantRef.current,
    running,
    speed,
    tick,
    run: () => {
      if (rtRef.current?.fault) return;
      if (!running) cue('run');
      // finish a half-stepped scan first so phases stay in order
      setRunning(true);
    },
    pause: () => {
      cue('pause');
      setRunning(false);
    },
    stepScan: () => {
      setRunning(false);
      rtRef.current?.scan();
      if (rtRef.current) cue(rtRef.current.fault ? 'fault' : 'tick');
      bump();
    },
    stepPhase: () => {
      setRunning(false);
      const p = rtRef.current?.stepPhase();
      bump();
      if (p) cue(rtRef.current?.fault ? 'fault' : p);
      return p;
    },
    reset: () => {
      cue('reset');
      setRunning(false);
      plantRef.current = make();
      if (program) {
        try {
          rtRef.current = new Runtime(program, plantRef.current, { traceWindowMs: windowMs, record: opts.record });
        } catch {
          rtRef.current = null;
        }
      }
      acc.current = 0;
      bump();
    },
    powerCycle: () => {
      rtRef.current?.powerCycle();
      if (rtRef.current) cue('power');
      bump();
    },
    setSpeed,
    operate: (name, v) => {
      const accepted = plantRef.current.operate(name, v);
      if (accepted && name === 'box' && v) cue('down');
      bump();
    },
    setFault: (id, on) => {
      plantRef.current.setFault(id, on);
      bump();
    },
    force: (name, v) => {
      rtRef.current?.force(name, v);
      if (rtRef.current) cue('tick');
      bump();
    },
  };
}
