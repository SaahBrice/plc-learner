// Snapshots of a simulated drawing, for step-by-step animations and for checking quiz keys.
import { DiagramSim, type DevState, type DiagramDef, type SheetResult } from '../engine/schematic';

export interface SchSnap {
  dev: Record<string, DevState>;
  results: Record<string, SheetResult>;
  short: string | null;
  blown: Record<string, boolean>;
  time: number;
}

/** One animation step: operator actions, faults, then a wait so contacts can follow. */
export interface SchStep {
  /** hold/release buttons, latch E-stops, turn selectors, actuate limit switches */
  ops?: Record<string, boolean>;
  trip?: Record<string, boolean>;
  weld?: Record<string, boolean>;
  /** replace a blown control fuse */
  fuse?: boolean;
  /** PLC output bits, as the program would write them */
  plc?: Record<string, boolean>;
  /** break (true) or repair field wires and devices: { W_MOTOR: true } */
  brk?: Record<string, boolean>;
  /** fit (true) or remove jumpers */
  jumper?: Record<string, boolean>;
  /** ms to let pass after the actions (default 60, enough for contactors to pull in) */
  wait?: number;
  /** device tags to highlight */
  hl?: string[];
  note: string;
  calc?: string;
}

export function snapOf(sim: DiagramSim): SchSnap {
  const blown: Record<string, boolean> = {};
  for (const s of sim.def.sheets) blown[s.id] = sim.blown(s.id);
  return { dev: structuredClone(sim.dev), results: { ...sim.results }, short: sim.short(), blown, time: sim.time };
}

export function applyStep(sim: DiagramSim, st: Omit<SchStep, 'note'>) {
  for (const [t, v] of Object.entries(st.ops ?? {})) sim.operate(t, v);
  for (const [t, v] of Object.entries(st.trip ?? {})) sim.setTrip(t, v);
  for (const [t, v] of Object.entries(st.weld ?? {})) sim.setWelded(t, v);
  if (st.plc) sim.setPlc(st.plc);
  for (const [t, v] of Object.entries(st.brk ?? {})) sim.setBroken(t, v);
  for (const [t, v] of Object.entries(st.jumper ?? {})) sim.setJumper(t, v);
  if (st.fuse) sim.replaceFuse();
  sim.step(st.wait ?? 60);
}

export function schematicSnapshots(def: DiagramDef, steps: Omit<SchStep, 'note'>[]): SchSnap[] {
  const sim = new DiagramSim(def);
  return steps.map((st) => {
    applyStep(sim, st);
    return snapOf(sim);
  });
}
