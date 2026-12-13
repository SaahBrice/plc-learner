// A plant that IS an electrical drawing: the field devices, the PLC's input and output terminals,
// the contactors and the motor are all elements of a DiagramDef, and the PLC program sits between
// the plcIn and plcOut terminals. The physics is the schematic solver: pressing S1 puts 24 V on
// %IX0.1, the program writes %QX0.0, the output terminal closes, K1 pulls in, and the motor runs.
//
// Faults: those listed in the config (shown in the fault panel), plus hidden ones scenarios can use:
//   break:<CH>   the field wire of channel CH is broken
//   stuck:<CH>   output CH is stuck on (failed output transistor)
import { BasePlant, type FaultDef, type IoPoint, type PlantDef } from '../engine/plant.js';
import { DiagramSim, type DiagramDef } from '../engine/schematic.js';
import type { Value } from '../engine/types.js';

export interface WiredFault extends FaultDef {
  apply: (sim: DiagramSim, on: boolean) => void;
}

export interface WiredConfig {
  id: string;
  title: string;
  desc: string;
  diagram: DiagramDef;
  /** PLC I/O. An input's `dev` is the field device a scenario operates when it sets the input's name. */
  io: (IoPoint & { dev?: string })[];
  faults?: WiredFault[];
  /** state at power-up, e.g. a guard that starts closed */
  init?: (sim: DiagramSim) => void;
  /** a subclass with machine physics (a gate that moves and actuates limit switches) */
  cls?: new (def: PlantDef, cfg: WiredConfig) => WiredPlant;
  actions?: Record<string, string>;
}

export class WiredPlant extends BasePlant {
  sim: DiagramSim;
  state: any = {};

  constructor(
    def: PlantDef,
    protected cfg: WiredConfig,
  ) {
    super(def);
    this.sim = new DiagramSim(cfg.diagram);
    cfg.init?.(this.sim);
    this.sim.settle();
  }

  inputs() {
    const out: Record<string, Value> = {};
    for (const p of this.def.io) if (p.dir === 'in') out[p.name] = this.sim.input(p.name);
    return out;
  }

  writeOutputs(outputs: Record<string, Value>) {
    super.writeOutputs(outputs);
    const bits: Record<string, boolean> = {};
    for (const [k, v] of Object.entries(this.out)) bits[k] = !!v;
    this.sim.setPlc(bits);
  }

  step(dt: number) {
    this.sim.step(dt);
  }

  /** By PLC input name (operates its field device), by device tag (S1, F2…), or 'RESET_BREAKER'. */
  operate(name: string, value: Value): boolean {
    if (name === 'RESET_BREAKER') {
      if (value) this.sim.replaceFuse();
      return true;
    }
    const p = this.cfg.io.find((x) => x.name === name && x.dir === 'in');
    const tag = p?.dev ?? name;
    const kind = this.sim.kind(tag);
    if (!kind) return false;
    if (kind === 'overload') this.sim.setTrip(tag, !!value);
    else this.sim.operate(tag, !!value);
    if (p) this.operator[p.name] = value;
    return true;
  }

  /** Outputs, then devices: a contactor reads TRUE while pulled in, a motor while it turns
   *  (`M1.dir` is 1 or -1), a lamp while lit, a button while actuated. SHORT: a breaker tripped on a short. */
  probe(name: string): Value | undefined {
    if (name in this.out) return this.out[name];
    if (name === 'SHORT') return this.sim.trippedBreakers().length > 0;
    if (name in this.state && typeof this.state[name] !== 'object') return this.state[name];
    const [tag, sub] = name.split('.');
    const kind = this.sim.kind(tag);
    if (!kind) return undefined;
    if (kind === 'heater') return this.sim.motor(tag).state === 'run';
    if (kind === 'motor') {
      const m = this.sim.motor(tag);
      if (sub === 'dir') return m.state === 'stopped' || m.state === 'open' ? 0 : m.dir;
      if (sub === 'star') return m.state === 'star';
      if (sub === 'delta') return m.state === 'delta';
      return m.state !== 'stopped' && m.state !== 'open';
    }
    const d = this.sim.dev[tag];
    if (kind === 'lamp') return this.sim.isPowered(tag);
    if (kind === 'overload') return d.tripped;
    if (kind === 'contactor' || kind === 'relay' || kind === 'timer' || kind === 'timerOff') return d.closed || d.welded;
    if (kind === 'mcb' || kind === 'fuse') return d.blown;
    return d.pressed;
  }

  setFault(id: string, on: boolean) {
    const [k, ch] = id.split(':');
    if (k === 'break' && ch) return this.sim.setBroken(`W_${ch}`, on);
    if (k === 'stuck' && ch) return this.sim.setStuck(ch, on);
    if (!(id in this.fault)) return;
    this.fault[id] = on;
    this.cfg.faults?.find((f) => f.id === id)?.apply(this.sim, on);
  }
}

export function wiredPlant(cfg: WiredConfig): PlantDef {
  const def: PlantDef = {
    id: cfg.id,
    title: cfg.title,
    desc: cfg.desc,
    io: cfg.io.map(({ dev: _d, ...p }) => p),
    faults: (cfg.faults ?? []).map(({ apply: _a, ...f }) => f),
    diagram: cfg.diagram,
    actions: cfg.actions,
    create: () => new (cfg.cls ?? WiredPlant)(def, cfg),
  };
  return def;
}
