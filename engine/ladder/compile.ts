// Ladder compiler and evaluator. Validates every cell, then solves power flow column by column,
// rung by rung, recording where power reached so the editor can animate it.
import type { Memory, Slot } from '../memory.js';
import type { CompiledProgram, ExecContext } from '../runtime.js';
import { lex } from '../st/lexer.js';
import type { GlobalTag } from '../st/compile.js';
import { fbType, type FbInstance } from '../stdlib.js';
import { addressType, coerce, isElemType, parseAddress, PlcError, type ElemType, type Value, type VarDecl } from '../types.js';
import { boxRows, cellKey, linkKey, type Cell, type LadderSource, type Rung } from './model.js';

export class LadderError extends PlcError {
  constructor(
    message: string,
    public rung: number,
    public row?: number,
    public colIdx?: number,
  ) {
    super(message, rung + 1, colIdx === undefined ? undefined : colIdx + 1);
  }
}

export interface LadderWarning {
  message: string;
  rung: number;
  row?: number;
  col?: number;
}

/** Power at every column boundary of a rung after a scan: pre = what the column to the left produced, post = after vertical links merged. */
export interface RungTrace {
  pre: boolean[][]; // [boundary][row]
  post: boolean[][];
}

export interface CompiledLadder extends CompiledProgram {
  lang: 'ladder';
  rungCount: number;
  runRung(ctx: ExecContext, i: number): void;
  lastTrace: RungTrace[];
  warnings: LadderWarning[];
}

type Getter = (mem: Memory) => Value;
type Setter = (mem: Memory, v: Value) => void;

interface Sym {
  type: string;
  isFb: boolean;
  dir?: 'in' | 'out';
}

function cached(name: string) {
  let m: Memory | undefined;
  let s: Slot | undefined;
  return (mem: Memory): Slot => {
    if (mem !== m) {
      m = mem;
      s = mem.resolve(name);
      if (!s) throw new PlcError(`Unknown tag ${name}.`, undefined, undefined, 'runtime');
    }
    return s!;
  };
}

export function compileLadder(src: LadderSource, opts: { globals?: GlobalTag[] } = {}): CompiledLadder {
  const syms = new Map<string, Sym>();
  for (const g of opts.globals ?? []) syms.set(g.name.toUpperCase(), { type: g.type.toUpperCase(), isFb: false, dir: g.dir });
  const ioByAddr = new Map((opts.globals ?? []).filter((g) => g.address).map((g) => [g.address!, g]));
  const vars: VarDecl[] = [];
  for (const d of src.vars) {
    const type = d.type.toUpperCase();
    const key = d.name.toUpperCase();
    if (!fbType(type) && !isElemType(type)) throw new LadderError(`Tag ${d.name} has an unknown type ${d.type}.`, -1);
    if (syms.has(key)) {
      const io = (opts.globals ?? []).find((g) => g.name.toUpperCase() === key);
      throw new LadderError(io ? `${d.name} is already a plant I/O tag; remove it from the tag table.` : `Tag ${d.name} is declared twice.`, -1);
    }
    syms.set(key, { type, isFb: !!fbType(type) });
    vars.push({ ...d, type });
  }

  const names = () => [...syms.keys()];
  function lookup(name: string, ri: number, r: number, c: number): Sym {
    if (!name) throw new LadderError('This element has no tag yet. Click it and type a tag name.', ri, r, c);
    if (name.startsWith('%')) {
      const a = parseAddress(name);
      if (!a) throw new LadderError(`"${name}" is not a valid address.`, ri, r, c);
      const io = ioByAddr.get(name.toUpperCase());
      return { type: addressType(a), isFb: false, dir: io?.dir ?? (a.area === 'I' ? 'in' : a.area === 'Q' ? 'out' : undefined) };
    }
    const s = syms.get(name.toUpperCase());
    if (s) return s;
    const near = names().find((n) => close(n, name.toUpperCase()));
    throw new LadderError(`Unknown tag ${name}.${near ? ` Did you mean ${near}?` : ' Add it to the tag table first.'}`, ri, r, c);
  }

  /** An operand is a tag, an FB field (T1.ET), an address or a literal. */
  function operand(text: string, ri: number, r: number, c: number): { t: ElemType | 'ANY'; get: Getter } {
    const s = text.trim();
    let toks;
    try {
      toks = lex(s);
    } catch (e) {
      throw new LadderError((e as Error).message, ri, r, c);
    }
    const t0 = toks[0];
    if (toks.length === 2) {
      if (t0.kind === 'int' || t0.kind === 'real') return { t: 'ANY', get: () => t0.value! };
      if (t0.kind === 'time') return { t: 'TIME', get: () => t0.value! };
      if (t0.kind === 'kw' && (t0.up === 'TRUE' || t0.up === 'FALSE')) return { t: 'BOOL', get: () => t0.up === 'TRUE' };
    }
    if (toks.length === 3 && t0.kind === 'op' && t0.text === '-' && (toks[1].kind === 'int' || toks[1].kind === 'real')) {
      const v = -toks[1].value!;
      return { t: 'ANY', get: () => v };
    }
    const m = /^([A-Za-z_]\w*)\.([A-Za-z_]\w*)$/.exec(s);
    if (m) {
      const sym = lookup(m[1], ri, r, c);
      const fb = sym.isFb ? fbType(sym.type) : undefined;
      if (!fb) throw new LadderError(`${m[1]} is not a function block, so it has no .${m[2]}.`, ri, r, c);
      const f = m[2].toUpperCase();
      const p = [...fb.inputs, ...fb.outputs].find((x) => x.name === f);
      if (!p) throw new LadderError(`${fb.name} has no ${f}. It has ${[...fb.inputs, ...fb.outputs].map((x) => x.name).join(', ')}.`, ri, r, c);
      const slot = cached(m[1]);
      return { t: p.type, get: (mem) => (slot(mem).value as FbInstance)[f] };
    }
    if (!/^(%\S+|[A-Za-z_]\w*)$/.test(s)) throw new LadderError(`"${s}" is not a tag, a field like T1.ET, or a constant.`, ri, r, c);
    const sym = lookup(s, ri, r, c);
    if (sym.isFb) throw new LadderError(`${s} is a ${sym.type} block; use one of its fields, e.g. ${s}.Q.`, ri, r, c);
    const slot = cached(s);
    return { t: sym.type as ElemType, get: (mem) => slot(mem).value as Value };
  }

  function target(name: string, ri: number, r: number, c: number, what: string): { t: ElemType; set: Setter } {
    if (/\./.test(name)) throw new LadderError(`A ${what} cannot write ${name}: function block inputs are wired on the box itself.`, ri, r, c);
    const sym = lookup(name, ri, r, c);
    if (sym.isFb) throw new LadderError(`${name} is a ${sym.type} block, not a tag a ${what} can write.`, ri, r, c);
    if (sym.dir === 'in') throw new LadderError(`${name} is an input. The PLC reads it from the plant; a ${what} cannot drive it.`, ri, r, c);
    const t = sym.type as ElemType;
    const slot = cached(name);
    return {
      t,
      set: (mem, v) => {
        slot(mem).value = coerce(t, v);
      },
    };
  }

  /** Plain numbers (ANY) fit INT, DINT and REAL; TIME only matches TIME; BOOL only BOOL. */
  const compatible = (a: ElemType | 'ANY', b: ElemType | 'ANY') => {
    const num = (x: string) => x === 'INT' || x === 'DINT' || x === 'REAL' || x === 'ANY';
    return (num(a) && num(b)) || a === b;
  };

  const warnings: LadderWarning[] = [];
  const coilWriters = new Map<string, { rung: number; row: number; col: number }[]>();

  // ---------- per-cell evaluators ----------
  // Each returns a function (mem, now, powerIn) => powerOut. FB boxes are handled per column.
  type CellFn = (mem: Memory, now: number, p: boolean) => boolean;

  const edgeStore = new WeakMap<Memory, Map<string, boolean>>();
  const rungFns = src.rungs.map((rung, ri) => compileRung(rung, ri));

  function compileRung(rung: Rung, ri: number) {
    const R = rung.rows;
    const C = rung.cols;
    const fns: (CellFn | null)[][] = Array.from({ length: R }, () => Array(C).fill(null));
    const boxes: { r: number; c: number; run: (mem: Memory, now: number, pin: boolean[], out: boolean[]) => void }[] = [];
    // edge memories live with the runtime's memory, so every run (and every scenario) starts fresh
    const edgeMem = (m: Memory) => {
      let e = edgeStore.get(m);
      if (!e) edgeStore.set(m, (e = new Map()));
      return e;
    };

    for (let r = 0; r < R; r++)
      for (let c = 0; c < C; c++) {
        const cell = rung.cells[cellKey(r, c)];
        if (!cell) continue;
                const k = cellKey(r, c);
        fns[r][c] = compileCell(cell, ri, r, c, `${ri}:${k}`, edgeMem);
        if (cell.t === 'fb') {
          const n = boxRows(cell.fbType);
          if (r + n > R) throw new LadderError(`The ${cell.fbType} box needs ${n} rows; add rows to this rung.`, ri, r, c);
          for (let i = 1; i < n; i++) {
            if (rung.cells[cellKey(r + i, c)]) throw new LadderError(`The ${cell.fbType} box covers this cell; move the element.`, ri, r + i, c);
          }
          boxes.push({ r, c, run: compileBox(cell, ri, r, c) });
        }
      }

    const linkSet = new Set(rung.links);
    for (const l of rung.links) {
      const [lr, lb] = l.split(',').map(Number);
      if (lr < 0 || lr + 1 >= R || lb < 0 || lb > C) throw new LadderError('A vertical link points outside the rung.', ri, lr, lb);
    }

    const trace: RungTrace = { pre: [], post: [] };
    const run = (mem: Memory, now: number) => {
      let p: boolean[] = Array(R).fill(true); // left rail
      trace.pre = [];
      trace.post = [];
      for (let b = 0; b <= C; b++) {
        trace.pre.push(p.slice());
        // merge rows joined by vertical links at this boundary
        let r = 0;
        while (r < R) {
          let end = r;
          while (end + 1 < R && linkSet.has(linkKey(end, b))) end++;
          if (end > r) {
            let any = false;
            for (let k = r; k <= end; k++) any = any || p[k];
            for (let k = r; k <= end; k++) p[k] = any;
          }
          r = end + 1;
        }
        trace.post.push(p.slice());
        if (b === C) break;
        const out: boolean[] = Array(R).fill(false);
        for (let rr = 0; rr < R; rr++) {
          const f = fns[rr][b];
          if (f) out[rr] = f(mem, now, p[rr]);
        }
        for (const bx of boxes) if (bx.c === b) bx.run(mem, now, p, out);
        p = out;
      }
    };
    return { run, trace };
  }

  function compileCell(cell: Cell, ri: number, r: number, c: number, key: string, edgeMem: (m: Memory) => Map<string, boolean>): CellFn | null {
    switch (cell.t) {
      case 'wire':
        return (_m, _n, p) => p;
      case 'contact': {
        const o = operand(cell.tag, ri, r, c);
        if (o.t !== 'BOOL') throw new LadderError(`A contact needs a BOOL tag, but ${cell.tag} is ${o.t === 'ANY' ? 'a number' : o.t}. To test a number, use a compare contact like [${cell.tag} > 10].`, ri, r, c);
        const g = o.get;
        if (cell.kind === 'NO') return (m, _n, p) => p && (g(m) as boolean);
        if (cell.kind === 'NC') return (m, _n, p) => p && !(g(m) as boolean);
        const rising = cell.kind === 'P';
        return (m, _n, p) => {
          const v = g(m) as boolean;
          const e = edgeMem(m);
          const prev = e.get(key) ?? false;
          e.set(key, v);
          return p && (rising ? v && !prev : !v && prev);
        };
      }
      case 'coil': {
        const tg = target(cell.tag, ri, r, c, 'coil');
        if (tg.t !== 'BOOL') throw new LadderError(`A coil drives a BOOL, but ${cell.tag} is ${tg.t}. Use a MOVE box to write a number.`, ri, r, c);
        if (cell.kind === 'normal' || cell.kind === 'negated') {
          const k = cell.tag.toUpperCase();
          coilWriters.set(k, [...(coilWriters.get(k) ?? []), { rung: ri, row: r, col: c }]);
        }
        const set = tg.set;
        switch (cell.kind) {
          case 'normal':
            return (m, _n, p) => (set(m, p), p);
          case 'negated':
            return (m, _n, p) => (set(m, !p), p);
          case 'set':
            return (m, _n, p) => (p && set(m, true), p);
          case 'reset':
            return (m, _n, p) => (p && set(m, false), p);
          default: {
            const rising = cell.kind === 'P';
            return (m, _n, p) => {
              const e = edgeMem(m);
              const prev = e.get(key) ?? false;
              e.set(key, p);
              set(m, rising ? p && !prev : !p && prev);
              return p;
            };
          }
        }
      }
      case 'cmp': {
        const a = operand(cell.a, ri, r, c);
        const b = operand(cell.b, ri, r, c);
        if (a.t === 'BOOL' || b.t === 'BOOL') throw new LadderError('A compare contact compares numbers or times; for a BOOL use a normal contact.', ri, r, c);
        if (!compatible(a.t, b.t)) throw new LadderError(`Cannot compare ${cell.a} (${a.t}) with ${cell.b} (${b.t}).${a.t === 'TIME' || b.t === 'TIME' ? ' Write times as T#5s.' : ''}`, ri, r, c);
        const f = { '>': (x: number, y: number) => x > y, '<': (x: number, y: number) => x < y, '>=': (x: number, y: number) => x >= y, '<=': (x: number, y: number) => x <= y, '=': (x: number, y: number) => x === y, '<>': (x: number, y: number) => x !== y }[cell.op];
        return (m, _n, p) => p && f(a.get(m) as number, b.get(m) as number);
      }
      case 'op': {
        const a = operand(cell.a ?? '', ri, r, c);
        const b = cell.op === 'MOVE' ? undefined : operand(cell.b ?? '', ri, r, c);
        const out = target(cell.out, ri, r, c, `${cell.op} box`);
        if (a.t === 'BOOL' || b?.t === 'BOOL' || out.t === 'BOOL') throw new LadderError(`${cell.op} works on numbers and times; use contacts and coils for BOOLs.`, ri, r, c);
        if (!compatible(out.t, a.t) || (b && !compatible(out.t, b.t)))
          throw new LadderError(`${cell.op} mixes types: the result goes into ${cell.out} (${out.t}).`, ri, r, c);
        if (out.t !== 'REAL' && (a.t === 'REAL' || b?.t === 'REAL'))
          throw new LadderError(`The result is REAL but ${cell.out} is ${out.t}; use a REAL tag for the result.`, ri, r, c);
        const intOut = out.t !== 'REAL';
        const op = cell.op;
        return (m, _n, p) => {
          if (!p) return false;
          const x = a.get(m) as number;
          const y = b ? (b.get(m) as number) : 0;
          let v: number;
          if (op === 'MOVE') v = x;
          else if (op === 'ADD') v = x + y;
          else if (op === 'SUB') v = x - y;
          else if (op === 'MUL') v = x * y;
          else {
            if (y === 0) throw new LadderError(`DIV by zero (rung ${ri + 1}). The PLC stopped.`, ri, r, c);
            v = intOut ? Math.trunc(x / y) : x / y;
          }
          out.set(m, v);
          return true;
        };
      }
      case 'fb':
        return null; // handled as a box
    }
  }

  function compileBox(cell: Extract<Cell, { t: 'fb' }>, ri: number, r: number, c: number) {
    const fb = fbType(cell.fbType);
    if (!fb) throw new LadderError(`Unknown block ${cell.fbType}.`, ri, r, c);
    const sym = lookup(cell.inst, ri, r, c);
    if (!sym.isFb || sym.type !== fb.name) throw new LadderError(`${cell.inst} must be a ${fb.name} instance in the tag table${sym.isFb ? `, but it is a ${sym.type}` : ''}.`, ri, r, c);
    const known = new Set([...fb.inputs, ...fb.outputs].map((p) => p.name));
    for (const k of Object.keys(cell.params)) if (!known.has(k.toUpperCase())) throw new LadderError(`${fb.name} has no pin ${k}.`, ri, r, c);
    const ins = fb.inputs.map((p, i) => {
      const bound = cell.params[p.name];
      if (bound !== undefined && bound !== '' && !bound.startsWith('=>')) {
        const o = operand(bound, ri, r + i, c);
        if (!compatible(p.type, o.t))
          throw new LadderError(`${fb.name}.${p.name} needs ${p.type}, but ${bound} is ${o.t === 'ANY' ? 'a plain number' : o.t}.${p.type === 'TIME' ? ' Write a time like T#2s.' : ''}`, ri, r, c);
        return { name: p.name, type: p.type, get: o.get as Getter | undefined, row: i };
      }
      if (p.type !== 'BOOL') throw new LadderError(`Set ${fb.name}.${p.name} on the ${cell.inst} box (e.g. ${p.type === 'TIME' ? 'T#2s' : '5'}).`, ri, r, c);
      return { name: p.name, type: p.type, get: undefined, row: i };
    });
    const outs = fb.outputs.map((p, j) => {
      const bound = cell.params[p.name];
      const set = bound && bound.startsWith('=>') ? target(bound.slice(2), ri, r + j, c, `${fb.name}.${p.name} output`).set : undefined;
      return { name: p.name, type: p.type, set, row: j };
    });
    const slot = cached(cell.inst);
    return (mem: Memory, now: number, pin: boolean[], out: boolean[]) => {
      const inst = slot(mem).value as FbInstance;
      for (const i of ins) inst[i.name] = i.get ? coerce(i.type, i.get(mem)) : pin[r + i.row];
      fb.exec(inst, now);
      for (const o of outs) {
        if (o.set) o.set(mem, inst[o.name]);
        if (o.type === 'BOOL') out[r + o.row] = inst[o.name];
      }
    };
  }

  for (const [tag, ws] of coilWriters)
    if (ws.length > 1)
      warnings.push({
        message: `${tag} is driven by ${ws.length} coils (rungs ${ws.map((w) => w.rung + 1).join(', ')}). Only the last one counts each scan, so the earlier ones do nothing. Combine the conditions into one rung, or use Set/Reset coils.`,
        rung: ws[1].rung,
        row: ws[1].row,
        col: ws[1].col,
      });

  const traces = rungFns.map((f) => f.trace);
  const prog: CompiledLadder = {
    lang: 'ladder',
    vars,
    rungCount: rungFns.length,
    warnings,
    lastTrace: traces,
    runRung(ctx, i) {
      try {
        rungFns[i].run(ctx.mem, ctx.now);
      } catch (e) {
        if (e instanceof PlcError) {
          e.kind = 'runtime';
          throw e;
        }
        throw new LadderError(String((e as Error).message), i);
      }
    },
    run(ctx) {
      for (let i = 0; i < rungFns.length; i++) prog.runRung(ctx, i);
    },
  };
  return prog;
}

function close(a: string, b: string) {
  if (Math.abs(a.length - b.length) > 2) return false;
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++) {
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
    }
  return d[a.length][b.length] <= (b.length <= 3 ? 1 : 2);
}
