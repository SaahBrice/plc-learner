// Scenario tests: drive a plant over virtual time and check what the PLC program does.
// Used to grade exercises and by check-content to prove every reference solution.
import type { PlantDef } from './plant.js';
import { Runtime, type CompiledProgram } from './runtime.js';
import type { TraceData } from './trace.js';
import { formatValue, PlcError, type Value } from './types.js';

export type Expect = Value | { min?: number; max?: number };

export interface ScenarioStep {
  /** time in ms from the start */
  at: number;
  /** operator actions or inputs: { START: true } presses Start */
  set?: Record<string, Value>;
  /** switch the PLC off and on again: non-retentive variables restart from their initial values */
  powerCycle?: boolean;
  /** fault injection: { wireBreak: true } */
  fault?: Record<string, boolean>;
  /** checks on outputs, variables (T1.Q) or plant probes (level) */
  expect?: Record<string, Expect>;
  /** pass if the expectation becomes true anywhere in [at, at + within] */
  within?: number;
  /** once true, it must stay true for this long */
  hold?: number;
  /** plain-English description shown in results, e.g. "Stop pressed: motor must drop out" */
  note?: string;
}

export interface Scenario {
  name: string;
  steps: ScenarioStep[];
  hidden?: boolean;
  /** extra time simulated after the last step (default 200 ms) */
  tail?: number;
  /** extra variables to draw in the result's timing diagram */
  record?: string[];
}

export interface CheckResult {
  key: string;
  at: number;
  windowEnd: number;
  expected: string;
  got: string;
  passed: boolean;
  /** time at which it failed (for the marker on the timing diagram) */
  failedAt?: number;
  note?: string;
}

export interface ScenarioResult {
  name: string;
  hidden: boolean;
  passed: boolean;
  checks: CheckResult[];
  trace: TraceData;
  error?: { message: string; line?: number };
}

const describe = (e: Expect) =>
  typeof e === 'object' ? (e.min !== undefined && e.max !== undefined ? `${e.min}…${e.max}` : e.min !== undefined ? `≥ ${e.min}` : `≤ ${e.max}`) : formatValue(e);

function matches(e: Expect, v: Value | undefined): boolean {
  if (v === undefined) return false;
  if (typeof e === 'object') {
    const n = Number(v);
    return (e.min === undefined || n >= e.min - 1e-6) && (e.max === undefined || n <= e.max + 1e-6);
  }
  if (typeof e === 'boolean') return v === e;
  return Math.abs(Number(v) - e) < 1e-6;
}

interface PendingCheck {
  key: string;
  exp: Expect;
  at: number;
  end: number;
  hold: number;
  note?: string;
  passedAt?: number;
  result?: CheckResult;
}

export function runScenario(program: CompiledProgram, plantDef: PlantDef | undefined, sc: Scenario, scanMs = 10): ScenarioResult {
  const plant = plantDef?.create();
  const record = new Set<string>(sc.record ?? []);
  for (const st of sc.steps) for (const k of Object.keys(st.expect ?? {})) record.add(k);
  let rt: Runtime;
  try {
    rt = new Runtime(program, plant, { scanMs, record: [] });
  } catch (e) {
    const err = e as PlcError;
    return { name: sc.name, hidden: !!sc.hidden, passed: false, checks: [], trace: { start: 0, end: 0, signals: [] }, error: { message: err.message, line: err.line } };
  }
  for (const r of record) rt.watch(r);

  const steps = [...sc.steps].sort((a, b) => a.at - b.at);
  const checks: PendingCheck[] = [];
  for (const st of steps)
    for (const [key, exp] of Object.entries(st.expect ?? {}))
      checks.push({ key, exp, at: st.at, end: st.at + (st.within ?? 0), hold: st.hold ?? 0, note: st.note });
  const lastT = Math.max(0, ...steps.map((s) => s.at + (s.within ?? 0) + (s.hold ?? 0)));
  const endT = lastT + (sc.tail ?? 200);

  let si = 0;
  const evaluate = (t: number) => {
    for (const c of checks) {
      if (c.result || t < c.at) continue;
      const v = rt.read(c.key);
      const ok = matches(c.exp, v);
      if (c.passedAt === undefined) {
        if (ok) c.passedAt = t;
        else if (t >= c.end) c.result = fail(c, v, t);
      } else if (!ok) {
        c.result = fail(c, v, t, `changed after ${t - c.passedAt} ms; it had to hold for ${c.hold} ms`);
      }
      if (c.passedAt !== undefined && !c.result && t >= c.passedAt + c.hold)
        c.result = { key: c.key, at: c.at, windowEnd: c.end, expected: describe(c.exp), got: formatValue(v), passed: true, note: c.note };
    }
  };

  while (rt.time <= endT) {
    evaluate(rt.time);
    while (si < steps.length && steps[si].at <= rt.time) {
      const st = steps[si++];
      if (st.powerCycle) rt.powerCycle();
      for (const [id, on] of Object.entries(st.fault ?? {})) plant?.setFault(id, on);
      for (const [k, v] of Object.entries(st.set ?? {})) {
        if (plant?.operate(k, v)) continue;
        if (rt.mem.has(k)) rt.mem.set(k, v);
        else throw new Error(`Scenario "${sc.name}": nothing called ${k} to set`);
      }
    }
    if (checks.every((c) => c.result) && si >= steps.length) break;
    rt.scan();
    if (rt.fault) break;
  }
  for (const c of checks) if (!c.result) c.result = fail(c, rt.read(c.key), rt.time);

  const res = checks.map((c) => c.result!);
  return {
    name: sc.name,
    hidden: !!sc.hidden,
    passed: !rt.fault && res.every((r) => r.passed),
    checks: res,
    trace: rt.trace.toJSON(),
    error: rt.fault ? { message: rt.fault.message, line: rt.fault.line } : undefined,
  };

  function fail(c: PendingCheck, v: Value | undefined, t: number, why?: string): CheckResult {
    return {
      key: c.key,
      at: c.at,
      windowEnd: c.end,
      expected: describe(c.exp),
      got: v === undefined ? 'not found' : formatValue(v) + (why ? ` (${why})` : ''),
      passed: false,
      failedAt: t,
      note: c.note,
    };
  }
}

export function runScenarios(program: CompiledProgram, plantDef: PlantDef | undefined, scs: Scenario[], scanMs = 10) {
  const results = scs.map((s) => runScenario(program, plantDef, s, scanMs));
  return { passed: results.every((r) => r.passed), results };
}
