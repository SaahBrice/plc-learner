// IEC 61131-3 standard function blocks: timers, counters, edge detectors, bistables.
// An instance is a plain object holding its inputs, outputs and hidden state (fields starting with _).
// exec() is called once per FB call with the current PLC time in ms.
import type { ElemType, Value } from './types.js';

export interface FbParam {
  name: string;
  type: ElemType;
}
export type FbInstance = { __type: string; [field: string]: any };

export interface FbType {
  name: string;
  desc: string;
  inputs: FbParam[];
  outputs: FbParam[];
  exec(i: FbInstance, now: number): void;
}

const B = (name: string): FbParam => ({ name, type: 'BOOL' });
const T = (name: string): FbParam => ({ name, type: 'TIME' });
const I = (name: string): FbParam => ({ name, type: 'INT' });

const INT_MAX = 32767;
const INT_MIN = -32768;

export const STDLIB: Record<string, FbType> = {
  TON: {
    name: 'TON',
    desc: 'On-delay timer: Q turns on once IN has been on for PT, and off as soon as IN turns off.',
    inputs: [B('IN'), T('PT')],
    outputs: [B('Q'), T('ET')],
    exec(i, now) {
      if (!i.IN) {
        i._run = false;
        i.Q = false;
        i.ET = 0;
        return;
      }
      if (!i._run) {
        i._run = true;
        i._start = now;
      }
      i.ET = Math.min(now - i._start, i.PT);
      i.Q = i.ET >= i.PT;
    },
  },
  TOF: {
    name: 'TOF',
    desc: 'Off-delay timer: Q turns on with IN, and stays on for PT after IN turns off.',
    inputs: [B('IN'), T('PT')],
    outputs: [B('Q'), T('ET')],
    exec(i, now) {
      if (i.IN) {
        i.Q = true;
        i.ET = 0;
        i._run = false;
      } else {
        if (i._prevIn) {
          i._run = true;
          i._start = now;
        }
        if (i._run) {
          i.ET = Math.min(now - i._start, i.PT);
          if (i.ET >= i.PT) {
            i.Q = false;
            i._run = false;
          }
        }
      }
      i._prevIn = i.IN;
    },
  },
  TP: {
    name: 'TP',
    desc: 'Pulse timer: a rising edge on IN gives a pulse on Q exactly PT long, whatever IN does meanwhile.',
    inputs: [B('IN'), T('PT')],
    outputs: [B('Q'), T('ET')],
    exec(i, now) {
      if (!i._run && i.IN && !i._prevIn && !i.Q) {
        i._run = true;
        i._start = now;
      }
      if (i._run) {
        i.ET = Math.min(now - i._start, i.PT);
        i.Q = i.ET < i.PT;
        if (!i.Q) i._run = false;
      } else {
        i.Q = false;
        if (!i.IN) i.ET = 0;
      }
      i._prevIn = i.IN;
    },
  },
  CTU: {
    name: 'CTU',
    desc: 'Up counter: each rising edge on CU adds 1 to CV; Q is on while CV >= PV; R clears CV.',
    inputs: [B('CU'), B('R'), I('PV')],
    outputs: [B('Q'), I('CV')],
    exec(i) {
      if (i.R) i.CV = 0;
      else if (i.CU && !i._prevCU && i.CV < INT_MAX) i.CV += 1;
      i._prevCU = i.CU;
      i.Q = i.CV >= i.PV;
    },
  },
  CTD: {
    name: 'CTD',
    desc: 'Down counter: LD loads CV with PV; each rising edge on CD subtracts 1; Q is on while CV <= 0.',
    inputs: [B('CD'), B('LD'), I('PV')],
    outputs: [B('Q'), I('CV')],
    exec(i) {
      if (i.LD) i.CV = i.PV;
      else if (i.CD && !i._prevCD && i.CV > INT_MIN) i.CV -= 1;
      i._prevCD = i.CD;
      i.Q = i.CV <= 0;
    },
  },
  CTUD: {
    name: 'CTUD',
    desc: 'Up/down counter: CU counts up, CD counts down, R clears, LD loads PV. QU: CV >= PV. QD: CV <= 0.',
    inputs: [B('CU'), B('CD'), B('R'), B('LD'), I('PV')],
    outputs: [B('QU'), B('QD'), I('CV')],
    exec(i) {
      if (i.R) i.CV = 0;
      else if (i.LD) i.CV = i.PV;
      else {
        const up = i.CU && !i._prevCU;
        const down = i.CD && !i._prevCD;
        if (up && !down && i.CV < INT_MAX) i.CV += 1;
        else if (down && !up && i.CV > INT_MIN) i.CV -= 1;
      }
      i._prevCU = i.CU;
      i._prevCD = i.CD;
      i.QU = i.CV >= i.PV;
      i.QD = i.CV <= 0;
    },
  },
  R_TRIG: {
    name: 'R_TRIG',
    desc: 'Rising-edge detector: Q is on for exactly one scan when CLK goes from off to on.',
    inputs: [B('CLK')],
    outputs: [B('Q')],
    exec(i) {
      i.Q = i.CLK && !i._m;
      i._m = i.CLK;
    },
  },
  F_TRIG: {
    name: 'F_TRIG',
    desc: 'Falling-edge detector: Q is on for exactly one scan when CLK goes from on to off.',
    inputs: [B('CLK')],
    outputs: [B('Q')],
    exec(i) {
      i.Q = !i.CLK && !!i._m;
      i._m = i.CLK;
    },
  },
  SR: {
    name: 'SR',
    desc: 'Set-dominant latch: S1 sets Q1, R resets it; if both are on, Q1 stays set.',
    inputs: [B('S1'), B('R')],
    outputs: [B('Q1')],
    exec(i) {
      i.Q1 = i.S1 || (!i.R && i.Q1);
    },
  },
  RS: {
    name: 'RS',
    desc: 'Reset-dominant latch: S sets Q1, R1 resets it; if both are on, Q1 is reset.',
    inputs: [B('S'), B('R1')],
    outputs: [B('Q1')],
    exec(i) {
      i.Q1 = !i.R1 && (i.S || i.Q1);
    },
  },
};

export const isFbType = (t: string) => t.toUpperCase() in STDLIB;
export const fbType = (t: string): FbType | undefined => STDLIB[t.toUpperCase()];

export function createFb(typeName: string): FbInstance {
  const t = fbType(typeName);
  if (!t) throw new Error(`Unknown function block type ${typeName}`);
  const inst: FbInstance = { __type: t.name };
  for (const p of [...t.inputs, ...t.outputs]) inst[p.name] = (p.type === 'BOOL' ? false : 0) as Value;
  return inst;
}

/** The visible (non-hidden) fields of an instance, for watch tables and ladder boxes. */
export function fbFields(inst: FbInstance): Record<string, Value> {
  const out: Record<string, Value> = {};
  for (const [k, v] of Object.entries(inst)) if (!k.startsWith('_')) out[k] = v;
  return out;
}
