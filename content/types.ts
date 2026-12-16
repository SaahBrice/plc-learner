// Shared types for course content. Used by the browser app and by scripts/check-content.ts.
// Card rule: a short optional title + body. Keep it lean.
import type { ScenarioStep, Scenario } from '../engine/scenario';
import type { Value, VarDecl } from '../engine/types';
import type { DiagramDef } from '../engine/schematic';
import type { SchStep } from './schematicSim';

/** A program as lessons write it: ST source, or ladder in the text notation (see engine/ladder/model.ts). */
export type Src = { lang: 'st'; code: string } | { lang: 'ladder'; text: string; vars?: VarDecl[]; palette?: import('./stage2/pilotLedger').Palette };

export type Card =
  | {type:'gear';body:string;variant:'pair'|'changeover'}
  | {type:'safetyBench';body:string}
  | {type:'meterDesk';mode:'volts'|'parallel'|'repair';body:string}
  | {type:'timerBench';body:string}
  | {type:'records';body:string;shared?:boolean}
  | { type: 'machine'; plant: string; body: string }
  | import('./stage1/field').FieldCard
  | import('./station').StationCard
  | import('./bench').BenchCard
  | { type: 'text'; title?: string; body: string }
  | { type: 'tip'; body: string; from?: string } // "Remember…" reminder of an earlier concept
  | { type: 'caution'; body: string }
  /** a runnable program on a plant (a mini lab); the learner may edit it */
  | { type: 'program'; body?: string; plant: string; src: Src; show?: string[]; editable?: boolean; faults?: boolean; /** a deliberately faulty program shown as a bug to find: compiler warnings are expected */ broken?: boolean; /** hidden plant faults, present from the start (troubleshooting missions) */ inject?: Record<string, boolean> }
  // animations autoplay; loop (default true) restarts after a short pause. The body is the opening of step 1's note.
  | { type: 'animation'; body?: string; anim: AnimSpec; loop?: boolean; speedMs?: number }
  /** an electrical drawing the learner can operate (buttons, E-stops, overloads, welded contacts) */
  | { type: 'schematic'; body?: string; diagram: DiagramDef; sheets?: string[]; faults?: boolean }
  | { type: 'quiz'; id: string; quiz: Quiz }
  | { type: 'exercise'; id: string; exercise: Exercise };

export type Quiz =
  | { kind: 'mcq'; question: string; src?: Src; options: string[]; answer: number; explain: string }
  // template uses ___ for each blank; answers[i] = accepted values separated by |
  | { kind: 'fill'; question: string; template: string; answers: string[]; explain: string }
  // lines given in the correct order; shown shuffled
  | { kind: 'order'; question: string; lines: string[]; explain: string }
  /**
   * Predict: the program runs against the plant (or bare I/O) with the given input timeline; the learner
   * predicts each asked signal. The answer key comes from the simulation itself, so it is always right.
   */
  | { kind: 'predict'; question: string; plant: string; src: Src; steps: ScenarioStep[]; ask: PredictAsk[]; show?: string[]; explain: string }
  /** click elements on a drawing; `answer` lists element ids (ElDef.id); `state` presets buttons/faults first */
  | { kind: 'pick'; question: string; diagram: DiagramDef; sheets?: string[]; state?: Omit<SchStep, 'note'> | Omit<SchStep, 'note'>[]; answer: string[]; explain: string; /** hide the live colouring and give the learner a voltmeter */ meter?: boolean };

export interface PredictAsk {
  key: string; // signal or variable, e.g. MOTOR or T1.Q
  at: number; // ms
  label?: string; // e.g. "MOTOR after Start is released"
  /** for numbers: answers within ± tol count */
  tol?: number;
}

export interface Exercise {
  /** markdown; exercise cards show only a "Challenge" badge and this task */
  task: string;
  plant: string;
  starter: Src;
  solution: Src;
  hint: string;
  scenarios: Scenario[];
  /** signals drawn in result timing diagrams (default: everything the scenarios check plus the plant I/O) */
  show?: string[];
  /** source checks, e.g. must use a TON. ST: regex on code (comments removed); ladder: regex on the rung text */
  requires?: { pattern: string; message: string }[];
}

// ---------- animations ----------
export type AnimSpec =
  /** the scan cycle: field devices, input image, program, output image, field outputs */
  | { kind: 'scan'; inputs: string[]; outputs: string[]; steps: ScanStep[] }
  /** a ladder or relay schematic with power flow; each step can change inputs and run scans */
  | { kind: 'ladder'; src: { text: string; vars?: VarDecl[]; palette?: import('./stage2/pilotLedger').Palette }; schematic?: boolean; io?: { name: string; dir: 'in' | 'out' }[]; steps: LadderStep[] }
  /** a timing diagram revealed step by step */
  | { kind: 'timing'; signals: TimingSignal[]; duration: number; steps: TimingStep[] }
  /** a two-point scaling line (raw value → engineering value) with a moving operating point */
  | { kind: 'scale'; x: ScaleAxis; y: ScaleAxis; lines: ScaleLine[]; bands?: { from: number; to: number; label: string }[]; steps: ScaleStep[] }
  /** registers drawn bit by bit: binary, two's complement, overflow, the bits of an I/O byte */
  | { kind: 'register'; regs: RegDef[]; steps: RegStep[] }
  /** a 3-wire sensor wired to a digital input card, with the current path */
  | { kind: 'wiring'; sensor: 'PNP' | 'NPN'; card: 'sinking' | 'sourcing'; steps: WiringStep[] }
  /** a 4–20 mA current loop from transmitter to analog card, with scaling */
  | { kind: 'loop'; steps: LoopStep[] }
  /** an electrical drawing operated step by step: buttons, trips, welds, waits */
  | { kind: 'schematic'; diagram: DiagramDef; sheets?: string[]; steps: SchStep[] };

export interface ScanStep {
  /** the phase that is happening in this step; 'idle' = between scans */
  phase: 'read' | 'execute' | 'write' | 'idle';
  /** field (real-world) values by signal name */
  field: Record<string, Value>;
  /** process image values by signal name */
  image: Record<string, Value>;
  /** the program line or rung being solved (shown in the program box) */
  program?: string;
  hl?: string[];
  note: string;
  calc?: string;
}

export interface LadderStep {
  /** inputs/tags to set before this step */
  set?: Record<string, Value>;
  /** scans to run in this step (default 1; 0 = just show) */
  scans?: number;
  /** highlight a rung */
  rung?: number;
  note: string;
  calc?: string;
}

export interface TimingSignal {
  name: string;
  type?: 'BOOL' | 'INT' | 'REAL' | 'TIME';
  points: [number, Value][];
  /** numeric lanes: a fixed vertical range instead of fitting the data shown so far */
  range?: [number, number];
  /** numeric lanes: labelled horizontal reference lines (thresholds, setpoints) */
  guides?: { v: number; label: string }[];
  /** numeric lanes: draw taller, for analog signals */
  tall?: boolean;
}

export interface ScaleAxis {
  label: string;
  min: number;
  max: number;
  unit?: string;
  /** tick values; default five evenly spaced */
  ticks?: number[];
}

export interface ScaleLine {
  id: string;
  label: string;
  from: [number, number];
  to: [number, number];
  /** 'bad' draws a wrong line in red */
  tone?: 'ok' | 'bad';
}

export interface ScaleStep {
  /** the raw value of the operating point; omit for no point */
  x?: number;
  /** lines visible in this step (default all) */
  lines?: string[];
  note: string;
  calc?: string;
}

export interface RegDef {
  name: string;
  bits: 8 | 16 | 32;
  signed?: boolean;
  /** a caption under each bit, least significant bit first (I/O bytes: the terminal and tag) */
  labels?: string[];
}

export interface RegStep {
  values: Record<string, number>;
  /** bit indices to emphasise, per register (0 = least significant) */
  hl?: Record<string, number[]>;
  note: string;
  calc?: string;
}

export interface TimingStep {
  /** reveal traces up to this time */
  upTo: number;
  /** a labelled cursor */
  mark?: { at: number; label: string };
  note: string;
  calc?: string;
}

export interface WiringStep {
  /** is the sensor detecting a target */
  on: boolean;
  /** what to emphasise: the current path, the card LED, or the wiring mistake */
  hl?: 'path' | 'led' | 'common' | 'none';
  note: string;
  calc?: string;
}

export interface LoopStep {
  /** process value 0–100 %, or 'break' for a cut wire */
  level: number | 'break';
  note: string;
  calc?: string;
}

// ---------- course tree ----------
export interface Lesson {
  concepts?: { introduces: string[]; needs: string[] }[];
  id: string;
  title: string;
  cards: Card[];
}
export interface Substage {
  module?: string;
  label?: string;
  id: string;
  title: string;
  desc: string;
  lessons: Lesson[];
}
export interface Stage {
  id: string;
  title: string;
  desc: string;
  substages: Substage[];
  comingSoon?: boolean;
  /** not shown on the stage map (developer sampler) */
  hidden?: boolean;
}
