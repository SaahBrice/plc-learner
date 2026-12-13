// Runs a predict quiz's program through its input timeline and reads the asked signals.
// The quiz's answer key is whatever the simulation says, so it can never be wrong.
import { compileProgram } from '../engine/program';
import { Runtime } from '../engine/runtime';
import type { TraceData } from '../engine/trace';
import type { Value } from '../engine/types';
import { PLANTS } from '../plants';
import { toProgram } from './helpers';
import type { Quiz } from './types';

type Predict = Extract<Quiz, { kind: 'predict' }>;

export interface PredictRun {
  answers: Value[];
  trace: TraceData;
  end: number;
}

export function simulatePredict(q: Predict): PredictRun {
  const def = PLANTS[q.plant];
  if (!def) throw new Error(`unknown plant ${q.plant}`);
  const program = compileProgram(toProgram(q.src), def);
  const plant = def.create();
  const rt = new Runtime(program, plant, { scanMs: 10, record: [...new Set([...q.ask.map((a) => a.key), ...(q.show ?? [])])].filter((k) => !def.io.some((p) => p.name === k)) });
  const steps = [...q.steps].sort((a, b) => a.at - b.at);
  const asks = q.ask.map((a, i) => ({ ...a, i })).sort((a, b) => a.at - b.at);
  const answers: Value[] = [];
  const end = Math.max(...asks.map((a) => a.at), ...steps.map((s) => s.at)) + 300;
  let si = 0;
  let ai = 0;
  while (rt.time <= end) {
    // a question at time t sees the plant before that instant's operator action, like scenario checks
    while (ai < asks.length && asks[ai].at <= rt.time) {
      const v = rt.read(asks[ai].key);
      if (v === undefined) throw new Error(`predict: nothing called ${asks[ai].key}`);
      answers[asks[ai].i] = v;
      ai++;
    }
    while (si < steps.length && steps[si].at <= rt.time) {
      const st = steps[si++];
      if (st.powerCycle) rt.powerCycle();
      for (const [id, on] of Object.entries(st.fault ?? {})) plant.setFault(id, on);
      for (const [k, v] of Object.entries(st.set ?? {})) {
        if (plant.operate(k, v)) continue;
        if (rt.mem.has(k)) rt.mem.set(k, v);
        else throw new Error(`predict: nothing called ${k} to set`);
      }
    }
    rt.scan();
    if (rt.fault) throw new Error(`predict: the program faulted: ${rt.fault.message}`);
  }
  return { answers, trace: rt.trace.toJSON(), end };
}

/** Does a learner's answer match? BOOL answers are exact, numbers allow the ask's tolerance. */
export function answerMatches(expected: Value, given: string, tol = 0): boolean {
  if (typeof expected === 'boolean') return given === String(expected).toUpperCase();
  const n = Number(given.replace(',', '.'));
  return given.trim() !== '' && Number.isFinite(n) && Math.abs(n - Number(expected)) <= tol + 1e-6;
}
