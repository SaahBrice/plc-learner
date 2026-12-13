// Electrical drawings that simulate: IEC-style control and power circuits laid out on a grid of
// current paths. Devices (buttons, relays, contactors, timer relays, overloads, limit switches) own
// elements spread over the sheets: a contactor's coil sits in the control circuit, its main
// contacts in the power circuit, its auxiliary contacts wherever they are used.
//
// Geometry: a sheet has `cols` current paths (numbered 1…cols on the drawing) and `rows` rows.
// An element sits in a column and spans `len` rows from its top terminal at [col,row] to its bottom
// terminal at [col,row+len]. Wires are axis-aligned polylines between grid points. In a control
// sheet the top rail (L+) runs along row 0 and the bottom rail (M) along row `rows`. In a power
// sheet the top rail is the three-phase supply; each line drawn stands for the three phases.

export type ElKind =
  // control circuit
  | 'no' // contactor / relay contact, normally open (13-14, 43-44 …)
  | 'nc' // normally closed (21-22, 31-32 …)
  | 'tno' // timer relay timed contact, normally open (17-18 / 67-68)
  | 'tnc' // timed, normally closed (15-16 / 55-56)
  | 'pbNo' // push button, NO
  | 'pbNc' // push button, NC
  | 'estop' // emergency stop: NC, latching
  | 'selNo' // selector switch contact, closed when switched on
  | 'selNc'
  | 'lsNo' // limit / position switch, closed when actuated
  | 'lsNc'
  | 'olNc' // overload relay auxiliary 95-96
  | 'olNo' // overload relay auxiliary 97-98
  | 'fuse'
  | 'coil'
  | 'timerCoil'
  | 'lamp'
  // PLC terminals (device kind 'plc', tag A1): the program sits between them
  | 'plcIn' // input terminal: a load to M; the input bit `ch` is TRUE while it sees 24 V
  | 'plcOut' // sourcing output: a switch from L+ that the program's bit `ch` closes
  // wiring (device kind 'wire')
  | 'link' // a piece of field wiring: drawn as a plain wire; it conducts unless it is broken
  | 'jumper' // a bridge fitted across a contact (e.g. left from commissioning): conducts while fitted
  // power circuit (one line = three phases)
  | 'fuse3'
  | 'mcb3'
  | 'main3' // contactor main contacts 1-2, 3-4, 5-6
  | 'ol3' // overload thermal elements
  | 'star3' // star-point bridge of a star contactor
  | 'motor3'
  | 'heater3'; // resistive heater bank, three elements

export type DevKind = 'button' | 'estop' | 'selector' | 'limit' | 'relay' | 'contactor' | 'timer' | 'timerOff' | 'overload' | 'lamp' | 'motor' | 'fuse' | 'mcb' | 'plc' | 'heater' | 'wire';

export interface DeviceDef {
  tag: string; // without the leading '-', e.g. K1
  kind: DevKind;
  desc: string;
  /** timer relays: the set time in ms */
  delayMs?: number;
}

export interface ElDef {
  id?: string;
  kind: ElKind;
  tag: string;
  at: [number, number];
  len?: number;
  /** terminal markings, top then bottom: ['13','14'], ['A1','A2'] */
  pins?: [string, string];
  /** main3: this path swaps two phases (reversing contactor) */
  swap?: boolean;
  /** motor3: a six-terminal motor whose bottom terminals (U2 V2 W2) are wired out */
  six?: boolean;
  /** plcIn / plcOut: the program's tag name for this terminal, e.g. START */
  ch?: string;
}

export interface SheetDef {
  id: string;
  title: string;
  kind: 'control' | 'power';
  cols: number;
  rows: number;
  /** rail labels: control 'L+' / 'M'; power 'L1 L2 L3' */
  top: string;
  bottom?: string;
  els: ElDef[];
  wires: [number, number][][];
}

export interface DiagramDef {
  title?: string;
  /** many current paths: let the power sheet go under the control sheet instead of shrinking both */
  wrap?: boolean;
  devices: DeviceDef[];
  sheets: SheetDef[];
}

export interface DevState {
  /** operator side: button held, E-stop latched in, selector on, limit actuated */
  pressed: boolean;
  /** coil voltage present */
  coil: boolean;
  /** armature pulled in: NO contacts closed */
  closed: boolean;
  /** timer relays: timed contacts switched */
  timed: boolean;
  /** ms since the coil last changed */
  since: number;
  tripped: boolean;
  welded: boolean;
  blown: boolean;
  /** PLC: output bits written by the program */
  bits?: Record<string, boolean>;
  /** contactors: ms left of the arc that keeps main contacts conducting after they open under load */
  arc?: number;
}

export type MotorState = { state: 'stopped' | 'run' | 'star' | 'delta' | 'open'; dir: 1 | -1 };

export interface SheetResult {
  /** points at L+ potential (control) or at line potential (power) */
  live: Set<string>;
  /** edge keys carrying current: wire segments 'c,r|c,r' and element ids */
  flow: Set<string>;
  /** element ids of loads with voltage across them */
  powered: Set<string>;
  short: string | null;
  motors: Record<string, MotorState>;
}

const PULL_MS: Partial<Record<DevKind, number>> = { contactor: 30, relay: 15, timer: 15, timerOff: 15 };
/** after main contacts open under load, the arc carries current this long */
export const ARC_MS = 15;

export const pt = (c: number, r: number) => `${c},${r}`;
export const segKey = (a: string, b: string) => (a < b ? `${a}|${b}` : `${b}|${a}`);
export const elId = (sheet: SheetDef, e: ElDef, i: number) => e.id ?? `${sheet.id}.${e.tag}.${i}`;


interface Edge {
  to: string;
  key: string;
  swap?: boolean;
}

/** Validates a diagram; returns problems in plain English. */
export function checkDiagram(d: DiagramDef): string[] {
  const errs: string[] = [];
  const tags = new Set(d.devices.map((x) => x.tag));
  for (const s of d.sheets) {
    s.els.forEach((e, i) => {
      if (!tags.has(e.tag)) errs.push(`${s.id}: element ${i} (${e.kind}) names unknown device ${e.tag}`);
      const [c, r] = e.at;
      const len = e.len ?? 1;
      if ((e.kind === 'plcIn' || e.kind === 'plcOut') && !e.ch) errs.push(`${s.id}: PLC terminal ${i} has no channel name`);
      if (c < 0 || c >= s.cols || r < 0 || r + len > s.rows) errs.push(`${s.id}: ${e.kind} ${e.tag} at ${c},${r} is outside the sheet`);
    });
    s.wires.forEach((w, i) => {
      for (let k = 1; k < w.length; k++) {
        const [a, b] = [w[k - 1], w[k]];
        if (a[0] !== b[0] && a[1] !== b[1]) errs.push(`${s.id}: wire ${i} has a diagonal segment`);
      }
    });
  }
  return errs;
}

/** Does an element conduct, given its device's state? Loads never "conduct". */
export function elementConducts(e: ElDef, d: DevState | undefined): boolean {
  if (!d) return false;
  switch (e.kind) {
    case 'no':
      return d.closed || d.welded;
    case 'main3':
    case 'star3':
      return d.closed || d.welded || (d.arc ?? 0) > 0;
    case 'nc':
      return !(d.closed || d.welded);
    case 'tno':
      return d.timed;
    case 'tnc':
      return !d.timed;
    case 'pbNo':
    case 'selNo':
    case 'lsNo':
      return d.pressed;
    case 'pbNc':
    case 'selNc':
    case 'lsNc':
    case 'estop':
      return !d.pressed;
    case 'olNc':
      return !d.tripped;
    case 'olNo':
      return d.tripped;
    case 'fuse':
    case 'fuse3':
    case 'mcb3':
      return !d.blown;
    case 'ol3':
      return true;
    case 'plcOut':
      return !!d.bits?.[e.ch ?? ''];
    case 'link':
      return !d.blown;
    case 'jumper':
      return d.pressed;
    default:
      return false;
  }
}

/** Unit wire segments of a sheet, rails included, as [pointA, pointB]. */
export function sheetSegments(s: SheetDef): [string, string][] {
  const out: [string, string][] = [];
  const poly = (w: [number, number][]) => {
    for (let k = 1; k < w.length; k++) {
      const [c0, r0] = w[k - 1];
      const [c1, r1] = w[k];
      const n = Math.max(Math.abs(c1 - c0), Math.abs(r1 - r0));
      for (let j = 0; j < n; j++) {
        out.push([pt(c0 + Math.sign(c1 - c0) * j, r0 + Math.sign(r1 - r0) * j), pt(c0 + Math.sign(c1 - c0) * (j + 1), r0 + Math.sign(r1 - r0) * (j + 1))]);
      }
    }
  };
  poly([
    [0, 0],
    [s.cols - 1, 0],
  ]);
  if (s.kind === 'control')
    poly([
      [0, s.rows],
      [s.cols - 1, s.rows],
    ]);
  for (const w of s.wires) poly(w);
  return out;
}

export const LOAD_KINDS = new Set<ElKind>(['coil', 'timerCoil', 'lamp', 'motor3', 'heater3', 'plcIn']);

export class DiagramSim {
  readonly def: DiagramDef;
  dev: Record<string, DevState> = {};
  time = 0;
  results: Record<string, SheetResult> = {};
  /** a control short blows its fuse until reset */
  private blownSheets = new Set<string>();
  /** breakers tripped by a power short */
  private tripped3 = new Set<string>();
  private graphs: Record<string, { adj: Map<string, Edge[]>; els: { id: string; e: ElDef }[] }> = {};

  constructor(def: DiagramDef) {
    this.def = def;
    for (const d of def.devices) this.dev[d.tag] = { pressed: false, coil: false, closed: false, timed: false, since: 0, tripped: false, welded: false, blown: false };
    for (const s of def.sheets) this.graphs[s.id] = this.buildWires(s);
    this.settle();
  }

  kind(tag: string) {
    return this.def.devices.find((d) => d.tag === tag)?.kind;
  }

  private buildWires(s: SheetDef) {
    const adj = new Map<string, Edge[]>();
    for (const [a, b] of sheetSegments(s)) {
      const key = segKey(a, b);
      (adj.get(a) ?? adj.set(a, []).get(a)!).push({ to: b, key });
      (adj.get(b) ?? adj.set(b, []).get(b)!).push({ to: a, key });
    }
    return { adj, els: s.els.map((e, i) => ({ id: elId(s, e, i), e })) };
  }

  /** is this element conducting right now? */
  conducts(e: ElDef): boolean {
    return elementConducts(e, this.dev[e.tag]);
  }

  /** Solves one sheet: potentials, powered loads, the current's route, shorts and motors. */
  solve(s: SheetDef): SheetResult {
    const g = this.graphs[s.id];
    const adj = new Map<string, Edge[]>();
    for (const [k, v] of g.adj) adj.set(k, [...v]);
    const add = (a: string, b: string, key: string, swap?: boolean) => {
      (adj.get(a) ?? adj.set(a, []).get(a)!).push({ to: b, key, swap });
      (adj.get(b) ?? adj.set(b, []).get(b)!).push({ to: a, key, swap });
    };
    const star = new Set<string>();
    for (const { id, e } of g.els) {
      const len = e.len ?? 1;
      const a = pt(e.at[0], e.at[1]);
      const b = pt(e.at[0], e.at[1] + len);
      if (e.kind === 'star3') star.add(b);
      if (!LOAD_KINDS.has(e.kind) && this.conducts(e)) add(a, b, id, e.swap);
    }
    const res: SheetResult = { live: new Set(), flow: new Set(), powered: new Set(), short: null, motors: {} };
    const dead = this.blownSheets.has(s.id);
    const top = pt(0, 0);
    const bottom = pt(0, s.rows);

    // reachability with phase order (power sheets) from the supply
    const order = new Map<string, Set<number>>();
    const queue: [string, number][] = [[top, 0]];
    order.set(top, new Set([0]));
    while (queue.length && !dead) {
      const [p, o] = queue.shift()!;
      for (const ed of adj.get(p) ?? []) {
        const no = ed.swap ? 1 - o : o;
        const seen = order.get(ed.to) ?? order.set(ed.to, new Set()).get(ed.to)!;
        if (!seen.has(no)) {
          seen.add(no);
          queue.push([ed.to, no]);
        }
      }
    }
    for (const [p] of order) res.live.add(p);

    const reach = (from: string[]) => {
      const seen = new Set(from);
      const q = [...from];
      while (q.length) {
        const p = q.shift()!;
        for (const ed of adj.get(p) ?? []) if (!seen.has(ed.to)) (seen.add(ed.to), q.push(ed.to));
      }
      return seen;
    };
    const path = (from: string[], to: string): string[] => {
      const prev = new Map<string, { p: string; key: string } | null>();
      for (const f of from) prev.set(f, null);
      const q = [...from];
      while (q.length) {
        const p = q.shift()!;
        if (p === to) break;
        for (const ed of adj.get(p) ?? []) if (!prev.has(ed.to)) (prev.set(ed.to, { p, key: ed.key }), q.push(ed.to));
      }
      const keys: string[] = [];
      let cur: string | undefined = to;
      while (cur && prev.get(cur)) {
        const st: { p: string; key: string } = prev.get(cur)!;
        keys.push(st.key);
        cur = st.p;
      }
      return prev.has(to) ? keys : [];
    };

    if (s.kind === 'control') {
      if (!dead && res.live.has(bottom)) {
        res.short = 'Short circuit: L+ is connected straight to M. The control fuse blows.';
      } else if (!dead) {
        const neg = reach([bottom]);
        for (const { id, e } of g.els) {
          if (!LOAD_KINDS.has(e.kind)) continue;
          const a = pt(e.at[0], e.at[1]);
          const b = pt(e.at[0], e.at[1] + (e.len ?? 1));
          const on = (res.live.has(a) && neg.has(b)) || (res.live.has(b) && neg.has(a));
          if (!on) continue;
          res.powered.add(id);
          const [hi, lo] = res.live.has(a) ? [a, b] : [b, a];
          for (const k of path([top], hi)) res.flow.add(k);
          for (const k of path([lo], bottom)) res.flow.add(k);
          res.flow.add(id);
        }
      }
    } else if (!dead) {
      for (const [p, os] of order) if (os.size > 1) res.short = `Phase-to-phase short circuit at path ${Number(p.split(',')[0]) + 1}: two contactors feed the same line with different phase order.`;
      for (const sp of star) if (res.live.has(sp)) res.short = 'Short circuit: the star point is connected to the supply (star and delta contactors closed together).';
      const starSide = reach([...star]);
      for (const { id, e } of g.els) {
        if (e.kind !== 'motor3' && e.kind !== 'heater3') continue;
        const a = pt(e.at[0], e.at[1]);
        const b = pt(e.at[0], e.at[1] + (e.len ?? 1));
        const oa = order.get(a);
        let m: MotorState = { state: 'stopped', dir: 1 };
        if (oa && !res.short) {
          const dir: 1 | -1 = oa.has(1) ? -1 : 1;
          if (!e.six) m = { state: 'run', dir };
          else if (res.live.has(b)) m = { state: 'delta', dir };
          else if (starSide.has(b)) m = { state: 'star', dir };
          else m = { state: 'open', dir };
        }
        res.motors[e.tag] = m;
        if (m.state !== 'stopped' && m.state !== 'open') {
          res.powered.add(id);
          for (const k of path([top], a)) res.flow.add(k);
          if (m.state === 'star') for (const k of path([...star], b)) res.flow.add(k);
          if (m.state === 'delta') for (const k of path([top], b)) res.flow.add(k);
          res.flow.add(id);
        }
      }
    }
    return res;
  }

  private solveAll() {
    for (const s of this.def.sheets) this.results[s.id] = this.solve(s);
  }

  /** Coils follow the voltage across them; armatures follow after their pull-in time. */
  private update(dt: number) {
    let changed = false;
    const coilOn: Record<string, boolean> = {};
    for (const s of this.def.sheets) {
      const r = this.results[s.id];
      if (s.kind === 'control' && r.short && !this.blownSheets.has(s.id)) {
        this.blownSheets.add(s.id);
        changed = true;
      }
      // a short in the power circuit trips its breakers (or blows its fuses)
      if (s.kind === 'power' && r.short)
        for (const e of s.els)
          if ((e.kind === 'mcb3' || e.kind === 'fuse3') && !this.dev[e.tag].blown) {
            this.dev[e.tag].blown = true;
            this.tripped3.add(e.tag);
            changed = true;
          }
      s.els.forEach((e, i) => {
        if (e.kind === 'coil' || e.kind === 'timerCoil') coilOn[e.tag] = coilOn[e.tag] || r.powered.has(elId(s, e, i));
      });
    }
    for (const d of this.def.devices) {
      const st = this.dev[d.tag];
      const pull = PULL_MS[d.kind];
      if (pull === undefined) continue;
      const on = !!coilOn[d.tag];
      if (on !== st.coil) {
        st.coil = on;
        st.since = 0;
        changed = true;
      } else st.since += dt;
      if (st.arc) {
        st.arc = Math.max(0, st.arc - dt);
        if (!st.arc) changed = true;
      }
      if (st.closed !== on && st.since >= pull) {
        if (st.closed && d.kind === 'contactor') st.arc = ARC_MS;
        st.closed = on;
        changed = true;
      }
      if (d.kind === 'timer') {
        const t = on && st.since >= (d.delayMs ?? 0);
        if (t !== st.timed) (st.timed = t), (changed = true);
      }
      if (d.kind === 'timerOff') {
        const t = on || (st.timed && st.since < (d.delayMs ?? 0));
        if (t !== st.timed) (st.timed = t), (changed = true);
      }
    }
    return changed;
  }

  /** Re-solves until nothing changes (contacts may switch other coils). */
  settle() {
    for (let k = 0; k < 12; k++) {
      this.solveAll();
      if (!this.update(0)) break;
    }
  }

  /** Advances time in small slices so pull-in delays and timers resolve in order. */
  step(dt: number) {
    let left = dt;
    while (left > 0) {
      const h = Math.min(5, left);
      this.time += h;
      left -= h;
      this.solveAll();
      this.update(h);
      this.settle();
    }
  }

  /** Operator actions: hold a button, latch an E-stop, turn a selector, actuate a limit switch. */
  operate(tag: string, on: boolean) {
    const d = this.dev[tag];
    if (!d) return;
    d.pressed = on;
    this.settle();
  }

  setTrip(tag: string, on: boolean) {
    if (this.dev[tag]) this.dev[tag].tripped = on;
    this.settle();
  }

  setWelded(tag: string, on: boolean) {
    if (this.dev[tag]) this.dev[tag].welded = on;
    this.settle();
  }

  /** Replace the blown control fuse. */
  replaceFuse() {
    this.blownSheets.clear();
    for (const t of this.tripped3) this.dev[t].blown = false;
    this.tripped3.clear();
    this.settle();
  }

  /** breakers or fuses tripped by a short in the power circuit */
  trippedBreakers() {
    return [...this.tripped3];
  }

  blown(sheetId: string) {
    return this.blownSheets.has(sheetId);
  }

  /** Where each coil's contacts are used: the contact mirror printed under the coil. */
  mirror(tag: string): { kind: ElKind; pins?: [string, string]; sheet: string; col: number }[] {
    const out: { kind: ElKind; pins?: [string, string]; sheet: string; col: number }[] = [];
    for (const s of this.def.sheets) for (const e of s.els) if (e.tag === tag && !LOAD_KINDS.has(e.kind)) out.push({ kind: e.kind, pins: e.pins, sheet: s.id, col: e.at[0] + 1 });
    return out;
  }

  /** output channels whose transistor has failed short: they conduct whatever the program writes */
  private stuck = new Set<string>();

  /** The program's write phase: set output bits on every PLC device. */
  setPlc(bits: Record<string, boolean>) {
    for (const d of this.def.devices)
      if (d.kind === 'plc') {
        const b = { ...this.dev[d.tag].bits, ...bits };
        for (const ch of this.stuck) b[ch] = true;
        this.dev[d.tag].bits = b;
      }
    this.settle();
  }

  /** A failed output: channel `ch` stays switched on. */
  setStuck(ch: string, on: boolean) {
    if (on) this.stuck.add(ch);
    else this.stuck.delete(ch);
    this.setPlc({ [ch]: false });
  }

  /** A broken wire (link) or a blown device. */
  setBroken(tag: string, on: boolean) {
    if (this.dev[tag]) this.dev[tag].blown = on;
    this.settle();
  }

  /** Fit or remove a jumper. */
  setJumper(tag: string, on: boolean) {
    if (this.dev[tag]) this.dev[tag].pressed = on;
    this.settle();
  }

  /** The program's read phase: is there 24 V on the input terminal named `ch`? */
  input(ch: string): boolean {
    for (const s of this.def.sheets) {
      const r = this.results[s.id];
      for (let i = 0; i < s.els.length; i++) {
        const e = s.els[i];
        if (e.kind === 'plcIn' && e.ch === ch && r.powered.has(elId(s, e, i))) return true;
      }
    }
    return false;
  }

  /** Is a load (coil, lamp) powered, by device tag? */
  isPowered(tag: string) {
    for (const s of this.def.sheets) {
      const r = this.results[s.id];
      for (let i = 0; i < s.els.length; i++) if (s.els[i].tag === tag && r.powered.has(elId(s, s.els[i], i))) return true;
    }
    return false;
  }

  motor(tag: string): MotorState {
    for (const s of this.def.sheets) if (this.results[s.id]?.motors[tag]) return this.results[s.id].motors[tag];
    return { state: 'stopped', dir: 1 };
  }

  short(): string | null {
    for (const s of this.def.sheets) if (this.results[s.id]?.short) return this.results[s.id].short;
    for (const s of this.def.sheets) if (this.blownSheets.has(s.id)) return 'The control fuse has blown. Replace it after you have found the short.';
    if (this.tripped3.size) return `Short circuit in the power circuit: ${[...this.tripped3].map((t) => '-' + t).join(', ')} tripped. Find the cause before you reset it.`;
    return null;
  }
}
