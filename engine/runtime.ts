// The PLC runtime: a deterministic scan cycle on a virtual clock.
// Each scan: READ (field inputs → input image), EXECUTE (program), WRITE (output image → field),
// then the plant's physics advance by one scan time.
import { Memory } from './memory.js';
import type { PlantInstance } from './plant.js';
import { Trace } from './trace.js';
import { PHASES, PlcError, type ElemType, type Phase, type Value, type VarDecl } from './types.js';

export interface ExecContext {
  /** PLC time in ms at the start of this scan */
  now: number;
  /** scan time in ms */
  dt: number;
  scan: number;
  mem: Memory;
}

/** What the ST compiler and the ladder compiler both produce. */
export interface CompiledProgram {
  lang: 'st' | 'ladder' | 'js';
  vars: VarDecl[];
  run(ctx: ExecContext): void;
  /** optional hook to inspect the last execution (ladder: per-cell power flow) */
  lastTrace?: unknown;
}

export interface RuntimeOptions {
  scanMs?: number;
  /** extra variables to record in the trace besides the plant I/O */
  record?: string[];
  /** live mode: keep only this much history in the trace */
  traceWindowMs?: number;
  /** extra global tags declared before the program's own variables (I/O without a plant) */
  globals?: VarDecl[];
}

export class Runtime {
  readonly mem = new Memory();
  readonly scanMs: number;
  readonly trace = new Trace();
  time = 0;
  scanCount = 0;
  /** the phase that will run next */
  next: Phase = 'read';
  fault?: PlcError;
  forces = new Map<string, Value>();
  /** snapshots of the last READ and WRITE phases, for the scan-cycle view */
  inputImage: Record<string, Value> = {};
  outputImage: Record<string, Value> = {};
  private windowMs?: number;

  constructor(
    public readonly program: CompiledProgram,
    public readonly plant?: PlantInstance,
    opts: RuntimeOptions = {},
  ) {
    this.scanMs = opts.scanMs ?? 10;
    this.windowMs = opts.traceWindowMs;
    if (plant) {
      for (const p of plant.def.io)
        this.mem.declare({ name: p.name, type: p.type, address: p.address, section: 'VAR_GLOBAL', comment: p.desc }, p.dir);
    }
    for (const g of opts.globals ?? []) this.mem.declare({ ...g, section: 'VAR_GLOBAL' });
    for (const d of program.vars) {
      const s = this.mem.declare(d);
      if (s.io === 'in' && d.init !== undefined) throw new PlcError(`${d.name} is a plant input; it cannot have an initial value.`);
    }
    if (plant) for (const p of plant.def.io) this.trace.add(p.name, p.type);
    for (const r of opts.record ?? []) this.watch(r);
    this.trace.record(0, (n) => this.read(n));
  }

  /** Adds a variable (or FB output such as T1.Q) to the trace. */
  watch(ref: string) {
    const v = this.read(ref);
    if (v === undefined) return;
    const [base, field] = ref.split('.');
    let type: ElemType = typeof v === 'boolean' ? 'BOOL' : 'INT';
    if (!field) type = this.mem.resolve(base)?.elem ?? type;
    else if (field.toUpperCase() === 'ET' || field.toUpperCase() === 'PT') type = 'TIME';
    this.trace.add(ref, type);
  }

  /** Reads a variable, FB field (T1.ET) or plant probe for watch tables and grading. */
  read(ref: string): Value | undefined {
    const [base, field] = ref.split('.');
    const s = this.mem.resolve(base);
    if (s) {
      if (field) return s.isFb ? (s.value as any)[field.toUpperCase()] : undefined;
      return s.isFb ? undefined : (s.value as Value);
    }
    return this.plant?.probe(ref);
  }

  /** Runs one phase. Returns the phase that ran. Does nothing while faulted. */
  stepPhase(): Phase {
    const phase = this.next;
    if (this.fault) return phase;
    if (phase === 'read') this.readInputs();
    else if (phase === 'execute') this.execute();
    else this.writeOutputs();
    this.next = PHASES[(PHASES.indexOf(phase) + 1) % 3];
    return phase;
  }

  /** Completes the current scan (all remaining phases). */
  scan() {
    do this.stepPhase();
    while (this.next !== 'read' && !this.fault);
  }

  runFor(ms: number) {
    const end = this.time + ms;
    while (this.time < end && !this.fault) this.scan();
  }

  private readInputs() {
    if (!this.plant) return;
    const field = this.plant.inputs();
    const img: Record<string, Value> = {};
    for (const p of this.plant.def.io) {
      if (p.dir !== 'in') continue;
      const v = this.forces.has(p.name) ? this.forces.get(p.name)! : field[p.name];
      img[p.name] = v;
      this.mem.set(p.name, v);
    }
    this.inputImage = img;
  }

  private execute() {
    try {
      this.program.run({ now: this.time, dt: this.scanMs, scan: this.scanCount, mem: this.mem });
    } catch (e) {
      this.fault = e instanceof PlcError ? e : new PlcError(String((e as Error)?.message ?? e), undefined, undefined, 'runtime');
      this.fault.kind = 'runtime';
    }
  }

  private writeOutputs() {
    const img: Record<string, Value> = {};
    if (this.plant) {
      for (const p of this.plant.def.io) {
        if (p.dir !== 'out') continue;
        img[p.name] = this.forces.has(p.name) ? this.forces.get(p.name)! : this.mem.get(p.name);
      }
      this.plant.writeOutputs(img);
      this.plant.step(this.scanMs);
    }
    this.outputImage = img;
    this.time += this.scanMs;
    this.scanCount += 1;
    this.trace.record(this.time, (n) => this.read(n));
    if (this.windowMs && this.time - this.trace.start > this.windowMs * 1.5) this.trace.trimBefore(this.time - this.windowMs);
  }

  /** Overrides an I/O signal (as on a real PLC's force table). Pass undefined to release. */
  force(name: string, v: Value | undefined) {
    if (v === undefined) this.forces.delete(name);
    else this.forces.set(name, v);
  }

  /** Power cycle: retentive variables survive, the rest return to their initial values. */
  powerCycle() {
    this.mem.restart(true);
    this.fault = undefined;
    this.next = 'read';
  }
}

/** Wraps a plain JS function as a program; used by tests and by plant demos. */
export function jsProgram(vars: VarDecl[], run: (ctx: ExecContext) => void): CompiledProgram {
  return { lang: 'js', vars, run };
}
