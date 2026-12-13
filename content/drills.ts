// Generated practice drills for the Drill page. A drill id is `drill:<kind>:<seed>`, and the same id
// always builds the same card, so a missed drill can be served again in a later session.
// Answer keys come from the simulators (the PLC runtime and the drawing solver), so they cannot be wrong.
import { DiagramSim, elId, LOAD_KINDS, type DiagramDef, type ElDef, type SheetDef } from '../engine/schematic';
import type { ScenarioStep } from '../engine/scenario';
import { gateDrawing } from '../plants/wiredGate';
import { mixerDrawing } from '../plants/wiredMixer';
import { ovenDrawing } from '../plants/wiredOven';
import { starDeltaDrawing } from '../plants/wiredStarDelta';
import { starterDrawing } from '../plants/wiredStarter';
import { ld } from './helpers';
import { simulatePredict } from './predict';
import { applyStep, type SchStep } from './schematicSim';
import type { Card, PredictAsk, Quiz } from './types';

export type DrillKind = 'logic' | 'timer' | 'counter' | 'tags' | 'meter';

export const DRILL_KINDS: { id: DrillKind; title: string; desc: string }[] = [
  { id: 'logic', title: 'Ladder logic', desc: 'Branches, NC contacts, seal-ins, Set/Reset and rung order: predict the lamps.' },
  { id: 'timer', title: 'Timers', desc: 'TON, TOF and TP fed with awkward pulse patterns: predict Q and ET.' },
  { id: 'counter', title: 'Counters', desc: 'CTU and CTD after a run of presses, loads and resets: predict CV and Q.' },
  { id: 'tags', title: 'Reading drawings', desc: 'Find a device by its tag and terminal numbers on a real drawing.' },
  { id: 'meter', title: 'Fault finding', desc: 'A dark LED or a dead coil: measure with the voltmeter and click the culprit.' },
];

export const drillId = (kind: DrillKind, seed: number) => `drill:${kind}:${seed}`;
export const drillKind = (id: string) => id.split(':')[1] as DrillKind;

/** Builds the card for a drill id. */
export function makeDrill(id: string): Card {
  const [, kind, s] = id.split(':');
  const seed = Number(s) >>> 0;
  const gen = GENERATORS[kind as DrillKind];
  if (!gen) throw new Error(`unknown drill ${id}`);
  // a few generators reject unlucky draws (an all-FALSE answer key, say): try the next sub-seed
  for (let k = 0; k < 40; k++) {
    const quiz = gen(new Rand(seed * 41 + k));
    if (quiz) return { type: 'quiz', id, quiz };
  }
  throw new Error(`drill ${id}: no usable variant`);
}

// ---------- randomness ----------

/** mulberry32: small, fast, and the same in every browser */
export class Rand {
  private s: number;
  constructor(seed: number) {
    this.s = seed >>> 0 || 1;
  }
  next() {
    let t = (this.s = (this.s + 0x6d2b79f5) >>> 0);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  int(a: number, b: number) {
    return a + Math.floor(this.next() * (b - a + 1));
  }
  pick<T>(xs: readonly T[]): T {
    return xs[Math.floor(this.next() * xs.length)];
  }
  chance(p: number) {
    return this.next() < p;
  }
  shuffle<T>(xs: T[]): T[] {
    const a = [...xs];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(this.next() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }
}

const sec = (ms: number) => `${(ms / 1000).toFixed(ms % 100 ? 2 : 1)} s`;

type Predict = Extract<Quiz, { kind: 'predict' }>;

/** fills in the simulated answers and rejects keys that are all the same value */
function predictOk(q: Predict, boolKeys: string[]): Predict | null {
  const { answers } = simulatePredict(q);
  const bools = answers.filter((_, i) => boolKeys.includes(q.ask[i].key));
  if (bools.length > 1 && bools.every((b) => b === bools[0])) return null;
  return q;
}

// ---------- 1. ladder logic on the training panel ----------

const IN_NAMES = ['PB1', 'PB2', 'S1', 'S2'] as const;
const isPb = (t: string) => t.startsWith('PB');
const lit = (t: string, neg: boolean) => (neg ? `[/${t}]` : `[${t}]`);

interface Group {
  text: string;
  out: string;
  uses: string[];
  why: string;
}

function logic(r: Rand): Predict | null {
  const outs = ['H1', 'H2', 'H3'];
  const groups: Group[] = [];
  const n = r.int(2, 3);
  for (let g = 0; g < n; g++) {
    const o = outs[g];
    const [a, b, c] = r.shuffle([...IN_NAMES]);
    const prev = groups.filter((x) => x.out !== o).map((x) => x.out);
    const shapes = ['series', 'parallel', 'seriesPar', 'seal', 'setReset', ...(prev.length ? ['chain'] : [])];
    const shape = r.pick(shapes);
    const na = r.chance(0.3);
    const nb = r.chance(0.3);
    switch (shape) {
      case 'series':
        groups.push({ text: `${lit(a, na)}  ${lit(b, nb)}  (${o})`, out: o, uses: [a, b], why: `${o} is ${na ? `NOT ${a}` : a} AND ${nb ? `NOT ${b}` : b}: both contacts must conduct.` });
        break;
      case 'parallel':
        groups.push({ text: `${lit(a, na)}  ---  (${o})\n${lit(b, nb)}  +.`, out: o, uses: [a, b], why: `${o} is ${na ? `NOT ${a}` : a} OR ${nb ? `NOT ${b}` : b}: either branch is enough.` });
        break;
      case 'seriesPar':
        groups.push({ text: `${lit(a, na)}  ---  ${lit(c, false)}  (${o})\n${lit(b, nb)}  +.`, out: o, uses: [a, b, c], why: `${o} is (${na ? `NOT ${a}` : a} OR ${nb ? `NOT ${b}` : b}) AND ${c}: the branch first, then the contact in series.` });
        break;
      case 'seal': {
        const [st, sp] = r.shuffle(['PB1', 'PB2']);
        groups.push({ text: `[${st}]  ---  [/${sp}]  (${o})\n[${o}]  +.`, out: o, uses: [st, sp], why: `${o} is a seal-in: ${st} starts it, its own contact holds it after ${st} is released, and pressing ${sp} opens the [/${sp}] contact and breaks it.` });
        break;
      }
      case 'setReset': {
        const [s, rr] = r.shuffle(['PB1', 'PB2', 'S1', 'S2']);
        const resetLast = r.chance(0.5);
        const set = `[${s}]  (S ${o})`;
        const res = `[${rr}]  (R ${o})`;
        groups.push({
          text: resetLast ? `${set}\n\n${res}` : `${res}\n\n${set}`,
          out: o,
          uses: [s, rr],
          why: `${o} uses Set and Reset coils, so it keeps its value between presses. When ${s} and ${rr} are both on, the rung lower in the program wins: here ${resetLast ? 'Reset' : 'Set'}.`,
        });
        break;
      }
      case 'chain': {
        const p = r.pick(prev);
        groups.push({ text: `[${p}]  ${lit(a, na)}  (${o})`, out: o, uses: [a], why: `${o} reads ${p} as its rung above has just written it, in the same scan.` });
        break;
      }
    }
  }
  const used = [...new Set(groups.flatMap((g) => g.uses))].filter((t) => (IN_NAMES as readonly string[]).includes(t));
  // the input timeline: one to two changes per event
  const state: Record<string, boolean> = Object.fromEntries(used.map((t) => [t, false]));
  const steps: ScenarioStep[] = [];
  const times = [0, 500, 1000, 1500, 2000].slice(0, r.int(4, 5));
  for (const at of times) {
    const ch = r.shuffle(used).slice(0, r.chance(0.35) ? 2 : 1);
    const set: Record<string, boolean> = {};
    for (const t of ch) set[t] = state[t] = !state[t];
    const words = ch.map((t) => `${t} ${isPb(t) ? (set[t] ? 'pressed' : 'released') : set[t] ? 'on' : 'off'}`);
    steps.push({ at, set, note: words.join(', ') });
  }
  const cand = times.flatMap((t) => groups.map((g) => ({ key: g.out, at: t + 250 })));
  const ask: PredictAsk[] = r
    .shuffle(cand)
    .slice(0, 3)
    .sort((x, y) => x.at - y.at || x.key.localeCompare(y.key))
    .map((a) => ({ ...a, label: `${a.key} at ${sec(a.at)}` }));
  const text = groups.map((g) => g.text).join('\n\n');
  const q: Predict = {
    kind: 'predict',
    question: 'The training panel runs this program. Follow the inputs and predict the lamps.',
    plant: 'panel',
    src: ld()`${text}`,
    steps,
    ask,
    show: [...used, ...groups.map((g) => g.out).filter((v, i, a) => a.indexOf(v) === i)],
    explain: `${[...new Map(groups.map((g) => [g.out + g.why, g.why])).values()].join(' ')} At each asked moment, take the inputs as they are and solve the rungs from top to bottom.`,
  };
  return predictOk(q, ['H1', 'H2', 'H3']);
}

// ---------- 2. timers ----------

const TIMER_RULES: Record<string, string> = {
  TON: 'TON (on-delay): Q turns on only after IN has been TRUE for PT without a break. Any interruption throws ET back to 0. When IN falls, Q falls in the same scan.',
  TOF: 'TOF (off-delay): Q follows IN up at once and stays on for PT after IN falls. If IN comes back before PT has passed, ET resets and Q never dropped.',
  TP: 'TP (pulse): a rising edge of IN starts a pulse of exactly PT, and Q stays on for PT whatever IN does meanwhile. Edges during the pulse are ignored, and once the pulse is over a new one needs a new rising edge.',
};

function timer(r: Rand): Predict | null {
  const type = r.pick(['TON', 'TOF', 'TP'] as const);
  const pt = r.pick([300, 400, 500, 600, 800, 1000]);
  const steps: ScenarioStep[] = [];
  const changes: number[] = [];
  let t = 200;
  const pulses = r.int(2, 3);
  for (let i = 0; i < pulses; i++) {
    const on = Math.max(100, Math.round((pt * (0.4 + r.next() * 1.8)) / 100) * 100);
    const off = Math.max(200, Math.round((pt * (0.3 + r.next() * 1.4)) / 100) * 100);
    steps.push({ at: t, set: { PB1: true }, note: 'PB1 pressed' });
    steps.push({ at: t + on, set: { PB1: false }, note: 'released' });
    changes.push(t, t + on);
    t += on + off;
  }
  const end = t + pt;
  const critical = changes.flatMap((c) => [c, c + pt]);
  const free = (x: number) => critical.every((c) => Math.abs(x - c) > 70);
  const cand: number[] = [];
  for (let x = 150; x <= end; x += 50) if (free(x)) cand.push(x);
  if (cand.length < 5) return null;
  const qs = r.shuffle(cand).slice(0, 3).sort((a, b) => a - b);
  const et = r.pick(cand.filter((x) => !qs.includes(x)));
  const ask: PredictAsk[] = [
    ...qs.map((at) => ({ key: 'H1', at, label: `H1 at ${sec(at)}` })),
    { key: 'T1.ET', at: et, label: `T1.ET at ${sec(et)}, in ms`, tol: 30 },
  ];
  const q: Predict = {
    kind: 'predict',
    question: `A ${type} with PT = ${pt} ms, fed by PB1. Predict the lamp and the elapsed time.`,
    plant: 'panel',
    src: ld([{ name: 'T1', type }])`
[PB1]  {${type} T1 PT=T#${pt}ms}  (H1)
.      .
`,
    steps,
    ask,
    show: ['PB1', 'T1.ET', 'H1'],
    explain: `${TIMER_RULES[type]} Here PT is ${pt} ms: measure each press against it, and remember that ET is counted in ms from the moment the timer starts.`,
  };
  return predictOk(q, ['H1']);
}

// ---------- 3. counters ----------

function counter(r: Rand): Predict | null {
  const type = r.pick(['CTU', 'CTD'] as const);
  const pv = r.int(2, 5);
  const steps: ScenarioStep[] = [];
  const marks: number[] = [];
  let t = 200;
  const press = (tag: string, note: string) => {
    steps.push({ at: t, set: { [tag]: true }, note });
    steps.push({ at: t + 100, set: { [tag]: false } });
    marks.push(t + 200);
    t += 300;
  };
  if (type === 'CTU') {
    const first = r.int(1, pv + 2);
    for (let i = 0; i < first; i++) press('PB1', 'count');
    if (r.chance(0.5)) press('PB2', 'reset');
    for (let i = r.int(0, pv); i > 0; i--) press('PB1', 'count');
  } else {
    press('PB2', 'load');
    const first = r.int(1, pv);
    for (let i = 0; i < first; i++) press('PB1', 'count down');
    if (r.chance(0.4)) {
      press('PB2', 'load');
      for (let i = r.int(1, pv); i > 0; i--) press('PB1', 'count down');
    }
  }
  const mid = r.pick(marks.slice(0, -1).length ? marks.slice(0, -1) : marks);
  const last = marks[marks.length - 1];
  const ask: PredictAsk[] = [
    { key: 'C1.CV', at: mid, label: `C1.CV at ${sec(mid)}` },
    { key: 'C1.CV', at: last, label: `C1.CV at ${sec(last)}` },
    { key: 'H1', at: last, label: `H1 at ${sec(last)}` },
  ];
  const rule =
    type === 'CTU'
      ? `CTU: every rising edge on CU (PB1) adds 1 to CV, however long the button is held; R (PB2) sets CV back to 0. Q is TRUE while CV ≥ PV, here ${pv}, and CV keeps counting past PV.`
      : `CTD: LD (PB2) loads CV with PV, here ${pv}; every rising edge on CD (PB1) subtracts 1. Q is TRUE while CV ≤ 0, which is also the case at power-up, before the first load.`;
  return {
    kind: 'predict',
    question: `A ${type} with PV = ${pv} on the training panel: PB1 is ${type === 'CTU' ? 'CU' : 'CD'}, PB2 is ${type === 'CTU' ? 'R' : 'LD'}. Predict.`,
    plant: 'panel',
    src: ld([{ name: 'C1', type }])`
[PB1]  {${type} C1 PV=${pv}}  (H1)
[PB2]  .
.      .
`,
    steps,
    ask,
    show: ['PB1', 'PB2', 'C1.CV', 'H1'],
    explain: `${rule} Count the presses between the marks.`,
  };
}

// ---------- drawings ----------

const DRAWINGS: { name: string; make: () => DiagramDef; normal: Omit<SchStep, 'note'> }[] = [
  { name: 'motor starter', make: starterDrawing, normal: {} },
  { name: 'sauce mixer', make: mixerDrawing, normal: { ops: { B1: true } } },
  { name: 'yard gate', make: gateDrawing, normal: { ops: { B2: true } } },
  { name: 'oven', make: ovenDrawing, normal: {} },
  { name: 'star-delta starter', make: starDeltaDrawing, normal: {} },
];

const LETTER: Record<string, string> = {
  K: 'K is a contactor or relay',
  S: 'S is a manual switch or button',
  B: 'B is a sensor (limit switch, photo-eye)',
  F: 'F is a protective device',
  H: 'H is a signal lamp',
  Q: 'Q is a power switching device',
  A: 'A is an assembly, here the PLC',
  M: 'M is a motor',
  E: 'E is a heater',
};

function pinMeaning(e: ElDef): string {
  const [p, q] = e.pins ?? ['', ''];
  if (p === 'A1') return 'A1-A2 are always the two ends of a coil.';
  if (p === '95') return '95-96 is the overload relay\'s NC auxiliary contact: it opens when the relay trips.';
  if (p === '97') return '97-98 is the overload relay\'s NO auxiliary contact: it closes when the relay trips.';
  if (p === 'X1') return 'X1-X2 are the terminals of a lamp.';
  const f = p.slice(-1) + q.slice(-1);
  const pos = p.length > 1 ? ` The first digit (${p[0]}) numbers the contact on the device.` : '';
  if (f === '12') return `A second digit of 1-2 means a normally closed contact.${pos}`;
  if (f === '34') return `A second digit of 3-4 means a normally open contact.${pos}`;
  if (f === '56' || f === '78') return `A second digit of ${f[0]}-${f[1]} marks a special contact, here a timed one.${pos}`;
  return '';
}

const TAG_KINDS = new Set(['no', 'nc', 'tno', 'tnc', 'pbNo', 'pbNc', 'estop', 'selNo', 'selNc', 'lsNo', 'lsNc', 'olNc', 'olNo', 'coil', 'timerCoil', 'lamp', 'plcIn', 'plcOut']);

function tags(r: Rand): Quiz | null {
  const d = r.pick(DRAWINGS);
  const def = d.make();
  const sheets = def.sheets.filter((s) => s.kind !== 'power');
  const all = sheets.flatMap((s) => s.els.map((e, i) => ({ s, e, id: elId(s, e, i) }))).filter(({ e }) => TAG_KINDS.has(e.kind) && e.pins);
  const key = (e: ElDef) => (e.kind === 'plcIn' || e.kind === 'plcOut' ? `io:${e.pins!.join('')}` : e.kind === 'lamp' ? `lamp:${e.tag}` : `${e.tag}:${e.pins!.join('-')}`);
  const count = new Map<string, number>();
  for (const x of all) count.set(key(x.e), (count.get(key(x.e)) ?? 0) + 1);
  const unique = all.filter((x) => count.get(key(x.e)) === 1);
  if (!unique.length) return null;
  const { e, id } = r.pick(unique);
  let ask: string;
  let explain: string;
  if (e.kind === 'plcIn' || e.kind === 'plcOut') {
    const addr = e.pins!.find(Boolean)!;
    ask = `Click the PLC ${e.kind === 'plcIn' ? 'input' : 'output'} terminal **${addr}**.`;
    explain = `${addr} is written beside the terminal on -A1, the PLC. %I is an input and %Q an output, X means a single bit, and the numbers are the byte and the bit: ${addr.slice(3)}. In the program this terminal is called ${e.ch}.`;
  } else if (e.kind === 'coil' || e.kind === 'timerCoil') {
    ask = `Click the coil of **-${e.tag}**.`;
    explain = `-${e.tag}: ${LETTER[e.tag[0]] ?? 'a device'}. A coil is drawn as a rectangle with A1 at the top and A2 at the bottom. Its contacts are elsewhere in the drawing, listed in the contact mirror under the coil.`;
  } else if (e.kind === 'lamp') {
    ask = `Click the lamp **-${e.tag}**.`;
    explain = `-${e.tag}: ${LETTER[e.tag[0]] ?? 'a device'}, drawn as a circle with a cross. ${pinMeaning(e)}`;
  } else {
    ask = `Click the contact **-${e.tag} ${e.pins!.join('-')}**.`;
    explain = `-${e.tag}: ${LETTER[e.tag[0]] ?? 'a device'}. ${pinMeaning(e)} The tag tells you which device, the terminal numbers which of its contacts: together they point to exactly one place in the drawing.`;
  }
  return {
    kind: 'pick',
    question: `The ${d.name}. ${ask}`,
    diagram: def,
    sheets: sheets.map((s) => s.id),
    state: d.normal,
    answer: [id],
    explain,
  };
}

// ---------- fault finding with the voltmeter ----------

interface Fault {
  step: Omit<SchStep, 'note'>;
  answer: string;
  what: string;
}

function pathEls(s: SheetDef, col: number) {
  return s.els.map((e, i) => ({ e, id: elId(s, e, i) })).filter(({ e }) => e.at[0] === col);
}

function meter(r: Rand): Quiz | null {
  const d = r.pick(DRAWINGS);
  const def = d.make();
  const io = def.sheets.find((s) => s.id === 'io');
  if (!io) return null;
  const run = (steps: Omit<SchStep, 'note'>[]) => {
    const sim = new DiagramSim(def);
    for (const st of steps) applyStep(sim, st);
    return sim;
  };
  const cases: { question: string; state: Omit<SchStep, 'note'>[]; fault: Fault }[] = [];
  io.els.forEach((e) => {
    if (e.kind === 'plcIn' && e.ch) {
      if (!run([d.normal]).input(e.ch)) return; // a path that carries no voltage at rest cannot show a break
      const faults: Fault[] = [{ step: { brk: { [`W_${e.ch}`]: true } }, answer: `L_${e.ch}`, what: 'wire' }];
      for (const p of pathEls(io, e.at[0])) {
        if (p.e.kind === 'olNc') faults.push({ step: { trip: { [p.e.tag]: true } }, answer: p.id, what: 'trip' });
        if (p.e.kind === 'estop') faults.push({ step: { ops: { [p.e.tag]: true } }, answer: p.id, what: 'estop' });
      }
      for (const f of faults) {
        if (run([d.normal, f.step]).input(e.ch)) continue;
        cases.push({
          question: `The ${d.name} at rest. The PLC's LED for **${e.ch}** (${e.pins![0]}) is dark, and it should be lit. Measure along its path with the voltmeter, then click the part that interrupts it: a contact, or a stretch of wire.`,
          state: [d.normal, f.step],
          fault: f,
        });
      }
    }
    if (e.kind === 'plcOut' && e.ch) {
      const load = pathEls(io, e.at[0]).find((p) => LOAD_KINDS.has(p.e.kind));
      if (!load) return;
      const on = { plc: { [e.ch]: true } };
      const powered = (sim: DiagramSim) => sim.results.io.powered.has(load.id);
      if (!powered(run([d.normal, on]))) return;
      const f: Fault = { step: { brk: { [`W_${e.ch}`]: true } }, answer: `L_${e.ch}`, what: 'wire' };
      if (powered(run([d.normal, on, f.step]))) return;
      cases.push({
        question: `The ${d.name}. The program switches **${e.ch}** on and its output LED (${e.pins![1]}) is lit, but **-${load.e.tag}** does nothing. Measure with the voltmeter, then click the faulty part.`,
        state: [d.normal, on, f.step],
        fault: f,
      });
    }
  });
  if (!cases.length) return null;
  const c = r.pick(cases);
  const how: Record<string, string> = {
    wire: 'The field wire is broken: the terminal at the device end still reads 24 V, the PLC terminal reads 0 V, and there is nothing between them but copper. Repair the wire; the devices are innocent.',
    trip: 'The overload relay has tripped: 24 V on terminal 95, 0 V on 96. The wiring is fine. Before resetting it, find out why the motor drew too much current.',
    estop: 'The E-stop is latched in: 24 V on one side of its contact, 0 V on the other. Nothing is broken: find out why it was pressed, release it, and reset the machine.',
  };
  return {
    kind: 'pick',
    question: c.question,
    diagram: def,
    sheets: ['io'],
    meter: true,
    state: c.state,
    answer: [c.fault.answer],
    explain: `Measure from M along the path: the voltage is present above the culprit and missing below it. ${how[c.fault.what]}`,
  };
}

const GENERATORS: Record<DrillKind, (r: Rand) => Quiz | null> = { logic, timer, counter, tags, meter };

// ---------- choosing a session ----------

export interface DrillStats {
  day?: string;
  today: number;
  total: number;
  /** drill ids answered wrongly, oldest first: they come back until answered right first time */
  missed: string[];
  kinds: Partial<Record<DrillKind, { right: number; wrong: number }>>;
}

/** A session of n drills: up to a third from earlier mistakes, the rest weighted towards weak kinds. */
export function pickSession(stats: DrillStats, kinds: DrillKind[], n: number, r: Rand = new Rand(Date.now() % 2147483647)): string[] {
  const back = stats.missed.filter((id) => kinds.includes(drillKind(id))).slice(0, Math.ceil(n / 3));
  const ids = [...back];
  const weight = (k: DrillKind) => {
    const s = stats.kinds[k] ?? { right: 0, wrong: 0 };
    return 1 + (3 * (s.wrong + 1)) / (s.right + s.wrong + 2);
  };
  const total = kinds.reduce((a, k) => a + weight(k), 0);
  while (ids.length < n) {
    let x = r.next() * total;
    const k = kinds.find((kk) => (x -= weight(kk)) < 0) ?? kinds[kinds.length - 1];
    const id = drillId(k, r.int(1, 2 ** 31 - 2));
    if (!ids.includes(id)) ids.push(id);
  }
  return r.shuffle(ids);
}
