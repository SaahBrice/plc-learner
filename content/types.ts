// Shared types for course content. Used by both the browser app and the server.
// Card rule: a short optional title + body. Keep it lean.

export type Card =
  | { type: 'text'; title?: string; body: string }
  | { type: 'tip'; body: string; from?: string } // "Remember…" reminder of an earlier concept
  | { type: 'caution'; body: string }
  | { type: 'code'; title?: string; body?: string; code: string; stdin?: string }
  // animations autoplay; loop (default true) restarts after a short pause. User can pause / step anytime.
  | { type: 'animation'; title?: string; body?: string; anim: AnimSpec; loop?: boolean; speedMs?: number }
  | { type: 'quiz'; id: string; quiz: Quiz }
  | { type: 'exercise'; id: string; exercise: Exercise };

export type Quiz =
  | { kind: 'mcq'; question: string; code?: string; options: string[]; answer: number; explain: string }
  // template uses ___ for each blank; answers[i] = accepted values separated by |
  | { kind: 'fill'; question: string; template: string; answers: string[]; explain: string }
  // lines given in the correct order; shown shuffled
  | { kind: 'order'; question: string; lines: string[]; explain: string }
  // user types the exact output
  | { kind: 'output'; question: string; code: string; answer: string; explain: string };

export interface ExerciseTest {
  name: string;
  stdin?: string;
  /** function-mode only: C statements placed inside a generated main() */
  call?: string;
  expected: string;
  hidden?: boolean;
}

export interface Exercise {
  title: string;
  task: string; // markdown
  /** io: whole program, judged by stdout. function: user writes functions, each test's `call` is run in a generated main */
  mode: 'io' | 'function';
  starter: string;
  solution: string;
  hint: string;
  tests: ExerciseTest[];
  /** optional source checks, e.g. "must use a for loop" */
  requires?: { pattern: string; message: string }[];
}

// ---------- animations ----------
export type AnimSpec =
  | { kind: 'stepper'; code: string; steps: StepperStep[] }
  | { kind: 'memory'; steps: MemoryStep[] }
  // labels replace [i] under cells; sublabels add a second row (e.g. place values 128 64 32 …)
  | { kind: 'array'; variant?: 'array' | 'string'; name: string; steps: ArrayStep[]; labels?: string[]; sublabels?: string[] }
  | { kind: 'stack'; steps: StackStep[] }
  | { kind: 'pipeline' }
  // notes/calcs: optional custom text per step (one step per field, then a summary step)
  // gapLabel names the unfilled (hatched) bytes in the legend, e.g. 'reserved' for register maps
  | { kind: 'struct'; name: string; fields: StructField[]; total: number; notes?: string[]; calcs?: string[]; gapLabel?: string };

export interface StepperStep {
  line: number; // 1-based line in code
  vars?: Record<string, string>;
  out?: string; // full output so far
  note: string;
  calc?: string; // worked calculation shown under the visual, e.g. "1000 / 4095 = 0.24 → 0"
}
export interface MemBox {
  name: string;
  type: string;
  value: string;
  addr?: string;
  hl?: boolean;
}
export interface MemoryStep {
  boxes: MemBox[];
  arrows?: { from: string; to: string }[]; // box names
  note: string;
  calc?: string;
}
export interface ArrayStep {
  cells: string[];
  hl?: number[];
  bad?: number[]; // cells drawn as "outside the array"
  pointer?: { label: string; index: number };
  pointers?: { label: string; index: number }[]; // several markers, e.g. head and tail
  groups?: { from: number; to: number; label: string }[]; // brackets under cell ranges
  note: string;
  calc?: string;
}
export interface StackFrame {
  fn: string;
  vars: Record<string, string>;
}
export interface StackStep {
  frames: StackFrame[]; // bottom (main) first
  note: string;
  calc?: string;
}
export interface StructField {
  name: string;
  type: string;
  offset: number;
  size: number;
}

// ---------- course tree ----------
export interface Lesson {
  id: string;
  title: string;
  cards: Card[];
}
export interface Substage {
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
}
