// The contract between the PLC runtime and a simulated machine or process.
// A plant owns the physics; the PLC only sees its input signals and drives its outputs.
import type { DiagramDef } from './schematic.js';
import type { Value } from './types.js';

export interface IoPoint {
  /** tag name used in programs, e.g. START */
  name: string;
  /** IEC address, e.g. %IX0.0 */
  address: string;
  type: 'BOOL' | 'INT';
  dir: 'in' | 'out';
  desc: string;
  /** how the I/O panel lets the learner drive an input */
  control?: 'push' | 'toggle' | 'sensor' | 'analog';
  /** for inputs wired normally closed (e.g. Stop): the signal is TRUE while the device is NOT actuated */
  nc?: boolean;
  /** analog raw range, e.g. [0, 27648] */
  range?: [number, number];
}

export interface FaultDef {
  id: string;
  label: string;
  desc: string;
}

export interface PlantInstance {
  readonly def: PlantDef;
  /** current field input signals, keyed by I/O name */
  inputs(): Record<string, Value>;
  /** the PLC's write phase: output signals, keyed by I/O name */
  writeOutputs(outputs: Record<string, Value>): void;
  /** advance the physics */
  step(dtMs: number): void;
  /** an operator or scenario action: press a button, place a box, set a level. Returns false if unknown. */
  operate(name: string, value: Value): boolean;
  /** physical state for grading and views, e.g. 'level' or 'motor.running' */
  probe(name: string): Value | undefined;
  setFault(id: string, on: boolean): void;
  faults(): Record<string, boolean>;
  /** state object read by the plant's SVG view */
  readonly state: any;
}

export interface PlantDef {
  id: string;
  title: string;
  desc: string;
  io: IoPoint[];
  faults: FaultDef[];
  /** names accepted by operate() besides input names, with a short description */
  actions?: Record<string, string>;
  /** wired plants: the electrical drawing that is the plant */
  diagram?: DiagramDef;
  create(): PlantInstance;
}

/**
 * Helper base class: stores outputs, handles push buttons, toggles and forced sensors,
 * and lets subclasses override physics.
 */
export abstract class BasePlant implements PlantInstance {
  out: Record<string, Value> = {};
  /** operator-side state of buttons and switches: TRUE means actuated (pressed) */
  operator: Record<string, Value> = {};
  fault: Record<string, boolean> = {};
  abstract readonly state: any;

  constructor(public readonly def: PlantDef) {
    for (const p of def.io) {
      if (p.dir === 'out') this.out[p.name] = p.type === 'BOOL' ? false : 0;
      else this.operator[p.name] = p.type === 'BOOL' ? false : 0;
    }
    for (const f of def.faults) this.fault[f.id] = false;
  }

  /** Signal for an operator-driven input; NC devices read TRUE while not actuated. */
  protected panel(name: string): Value {
    const p = this.def.io.find((x) => x.name === name)!;
    const v = this.operator[name];
    return p.type === 'BOOL' && p.nc ? !v : v;
  }

  abstract inputs(): Record<string, Value>;

  writeOutputs(outputs: Record<string, Value>) {
    for (const k of Object.keys(this.out)) if (k in outputs) this.out[k] = outputs[k];
  }

  step(_dt: number) {}

  operate(name: string, value: Value): boolean {
    if (name in this.operator) {
      this.operator[name] = value;
      return true;
    }
    return false;
  }

  probe(name: string): Value | undefined {
    if (name in this.out) return this.out[name];
    return undefined;
  }

  setFault(id: string, on: boolean) {
    if (id in this.fault) this.fault[id] = on;
  }

  faults() {
    return { ...this.fault };
  }
}
