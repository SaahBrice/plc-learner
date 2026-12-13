// Structured Text compiler: type-checks the AST and turns it into closures the runtime calls once per scan.
// Messages are written for a learner: say what is wrong, where, and how to fix it.
import type { Memory, Slot } from '../memory.js';
import type { CompiledProgram, ExecContext } from '../runtime.js';
import { fbType, type FbInstance } from '../stdlib.js';
import { addressType, coerce, isElemType, parseAddress, PlcError, type ElemType, type Value, type VarDecl } from '../types.js';
import { parse, type Expr, type LValue, type Pos, type Stmt } from './parser.js';

/** A variable the program can use without declaring it (the plant's I/O tags). */
export interface GlobalTag {
  name: string;
  type: string;
  address?: string;
  dir?: 'in' | 'out';
}

export interface CompileOptions {
  globals?: GlobalTag[];
}

// Static types: elementary types plus untyped literals that adapt to their context.
type T = ElemType | 'ANYINT' | 'ANYREAL';

interface Env {
  mem: Memory;
  now: number;
  line: number;
  loops: number;
}

type Ev = (env: Env) => Value;
type Ex = (env: Env) => 0 | 1 | 2; // 0 normal, 1 EXIT, 2 RETURN

interface Sym {
  name: string;
  type: string; // ElemType or FB type name
  isFb: boolean;
  dir?: 'in' | 'out';
  constant?: boolean;
  loopVar?: boolean;
}

const WATCHDOG = 200_000;

const isInt = (t: T) => t === 'INT' || t === 'DINT' || t === 'ANYINT';
const isNum = (t: T) => isInt(t) || t === 'REAL' || t === 'ANYREAL';
const isRealT = (t: T) => t === 'REAL' || t === 'ANYREAL';
const show = (t: T) => (t === 'ANYINT' ? 'an integer' : t === 'ANYREAL' ? 'a REAL number' : t);

/** The wider of two numeric types (ANYINT < INT < DINT < REAL). */
function widen(a: T, b: T): T {
  const rank = (t: T) => ({ ANYINT: 0, INT: 1, DINT: 2, ANYREAL: 3, REAL: 4 })[t as 'INT'] ?? -1;
  const w = rank(a) >= rank(b) ? a : b;
  if (w === 'ANYREAL' && (a === 'REAL' || b === 'REAL')) return 'REAL';
  return w;
}

function levenshtein(a: string, b: string) {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++) {
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1); // swapped letters
    }
  return d[a.length][b.length];
}

/** Cached slot lookup: resolves once per Memory instance. */
function slotOf(name: string) {
  let m: Memory | undefined;
  let s: Slot | undefined;
  return (env: Env): Slot => {
    if (env.mem !== m) {
      m = env.mem;
      s = m.resolve(name);
      if (!s) throw new PlcError(`Unknown variable ${name}.`, env.line, undefined, 'runtime');
    }
    return s!;
  };
}

const rt = (env: Env, msg: string): never => {
  throw new PlcError(msg, env.line, undefined, 'runtime');
};

export function compileST(src: string, opts: CompileOptions = {}): CompiledProgram {
  const ast = parse(src);
  const syms = new Map<string, Sym>();
  const err = (msg: string, p: Pos): never => {
    throw new PlcError(msg, p.line, p.col);
  };

  for (const g of opts.globals ?? []) syms.set(g.name.toUpperCase(), { name: g.name, type: g.type.toUpperCase(), isFb: false, dir: g.dir });
  const ioByAddr = new Map((opts.globals ?? []).filter((g) => g.address).map((g) => [g.address!, g]));

  // ---------- declarations ----------
  const vars: VarDecl[] = [];
  for (const d of ast.decls) {
    const type = d.type;
    const fb = fbType(type);
    if (!fb && !isElemType(type)) {
      const known = ['BOOL', 'INT', 'DINT', 'REAL', 'TIME', 'TON', 'TOF', 'TP', 'CTU', 'CTD', 'CTUD', 'R_TRIG', 'F_TRIG', 'SR', 'RS'];
      const near = known.find((k) => levenshtein(k, type) <= 1);
      err(`Unknown type ${type}.${near ? ` Did you mean ${near}?` : ' Use BOOL, INT, DINT, REAL, TIME or a function block such as TON.'}`, d.typePos);
    }
    if (fb && d.init) err(`A ${type} instance cannot be given a value. Set its inputs when you call it.`, d.typePos);
    if (d.address) {
      const at = addressType(parseAddress(d.address)!);
      if (fb) err(`A function block instance cannot sit at an address.`, d.typePos);
      if ((at === 'BOOL') !== (type === 'BOOL'))
        err(`${d.names[0].name} is ${type} but ${d.address} is a ${at === 'BOOL' ? 'single bit: use BOOL' : 'word: use INT or DINT'}.`, d.typePos);
    }
    let init: Value | undefined;
    if (d.init) init = constEval(d.init, type as ElemType);
    for (const n of d.names) {
      const key = n.name.toUpperCase();
      const prev = syms.get(key);
      if (prev) {
        if (prev.dir) {
          const io = (opts.globals ?? []).find((g) => g.name.toUpperCase() === key)!;
          if (!(d.address && io.address === d.address)) err(`${n.name} is already a plant I/O tag (${io.address}). Use it directly without declaring it.`, n.pos);
        } else err(`${n.name} is declared twice.`, n.pos);
      }
      const io = d.address ? ioByAddr.get(d.address) : undefined;
      if (io && io.type.toUpperCase() !== type) err(`${d.address} is the plant's ${io.name} (${io.type}); declare it as ${io.type}.`, d.typePos);
      syms.set(key, { name: n.name, type, isFb: !!fb, dir: io?.dir, constant: d.constant });
      vars.push({ name: n.name, type, address: d.address, init, retain: d.retain, section: d.section });
    }
  }

  function constEval(e: Expr, target: ElemType): Value {
    const { t, ev } = expr(e);
    assignable(target, t, e.pos, 'initial value');
    try {
      return coerce(target, ev({ mem: undefined as any, now: 0, line: e.pos.line, loops: 0 }));
    } catch {
      return err('An initial value must be a constant, such as 5, 2.5, TRUE or T#3s.', e.pos);
    }
  }

  // ---------- symbols ----------
  function lookup(name: string, p: Pos): Sym {
    if (name.startsWith('%')) {
      const a = parseAddress(name)!;
      const io = ioByAddr.get(name);
      return { name, type: addressType(a), isFb: false, dir: io?.dir ?? (a.area === 'I' ? 'in' : a.area === 'Q' ? 'out' : undefined) };
    }
    const s = syms.get(name.toUpperCase());
    if (s) return s;
    const cands = [...syms.values()].map((x) => x.name);
    const near = cands.map((c) => [c, levenshtein(c.toUpperCase(), name.toUpperCase())] as const).sort((a, b) => a[1] - b[1])[0];
    const hint = near && near[1] <= (name.length <= 3 ? 1 : 2) ? ` Did you mean ${near[0]}?` : ' Declare it in a VAR block first.';
    return err(`Unknown variable ${name}.${hint}`, p);
  }

  function assignable(target: T, src: T, p: Pos, what = 'value') {
    if (target === src) return;
    if (target === 'BOOL' || src === 'BOOL')
      err(`Cannot use ${show(src)} as ${show(target)}${what !== 'value' ? ` for the ${what}` : ''}. BOOL is TRUE/FALSE; use a comparison such as x > 0 to get a BOOL.`, p);
    if (target === 'TIME' || src === 'TIME')
      err(
        target === 'TIME'
          ? `This needs a TIME such as T#2s, not ${show(src)}. Convert a number of milliseconds with DINT_TO_TIME(…).`
          : `Cannot use a TIME as ${show(target)}. Convert it with TIME_TO_DINT(…), which gives milliseconds.`,
        p,
      );
    if (src === 'ANYINT') return; // integer literals fit any numeric type
    if (src === 'ANYREAL' && target === 'REAL') return;
    if (isRealT(src) && isInt(target)) err(`A REAL cannot go into ${target} without saying how to round: use REAL_TO_${target}(…) (rounds) or TRUNC(…).`, p);
    if (src === 'DINT' && target === 'INT') err(`A DINT may not fit in an INT (−32768…32767): convert it with DINT_TO_INT(…).`, p);
    // remaining cases widen (INT→DINT, INT/DINT→REAL)
  }

  // ---------- expressions ----------
  function expr(e: Expr): { t: T; ev: Ev } {
    switch (e.k) {
      case 'int':
        return { t: 'ANYINT', ev: () => e.v };
      case 'real':
        return { t: 'ANYREAL', ev: () => e.v };
      case 'time':
        return { t: 'TIME', ev: () => e.v };
      case 'bool':
        return { t: 'BOOL', ev: () => e.v };
      case 'var': {
        const s = lookup(e.name, e.pos);
        if (s.isFb) err(`${s.name} is a ${s.type} timer/counter block, not a value. Read one of its outputs, e.g. ${s.name}.Q.`, e.pos);
        const slot = slotOf(e.name);
        return { t: s.type as ElemType, ev: (env) => slot(env).value as Value };
      }
      case 'field': {
        const s = lookup(e.base, e.pos);
        if (!s.isFb) err(`${s.name} is a ${s.type} variable; it has no field ${e.field}.`, e.pos);
        const fb = fbType(s.type)!;
        const prm = [...fb.inputs, ...fb.outputs].find((x) => x.name === e.field);
        if (!prm) err(`${s.type} has no ${e.field}. Its fields are ${[...fb.inputs, ...fb.outputs].map((x) => x.name).join(', ')}.`, e.pos);
        const slot = slotOf(e.base);
        const f = e.field;
        return { t: prm!.type, ev: (env) => (slot(env).value as FbInstance)[f] };
      }
      case 'un': {
        const a = expr(e.e);
        if (e.op === 'NOT') {
          if (a.t === 'BOOL') return { t: 'BOOL', ev: (env) => !a.ev(env) };
          if (isInt(a.t)) return { t: a.t, ev: (env) => ~(a.ev(env) as number) };
          return err(`NOT works on BOOL (or bits of an integer), not on ${show(a.t)}.`, e.pos);
        }
        if (!isNum(a.t) && a.t !== 'TIME') err(`Cannot negate ${show(a.t)}.`, e.pos);
        return { t: a.t, ev: (env) => -(a.ev(env) as number) };
      }
      case 'bin':
        return binary(e);
      case 'call':
        return call(e);
    }
  }

  function binary(e: Extract<Expr, { k: 'bin' }>): { t: T; ev: Ev } {
    const a = expr(e.l);
    const b = expr(e.r);
    const op = e.op;
    const A = a.ev;
    const B = b.ev;
    const num = (env: Env, f: Ev) => f(env) as number;

    if (op === 'AND' || op === 'OR' || op === 'XOR') {
      if (a.t === 'BOOL' && b.t === 'BOOL') {
        if (op === 'AND') return { t: 'BOOL', ev: (env) => (A(env) as boolean) && (B(env) as boolean) };
        if (op === 'OR') return { t: 'BOOL', ev: (env) => (A(env) as boolean) || (B(env) as boolean) };
        return { t: 'BOOL', ev: (env) => A(env) !== B(env) };
      }
      if (isInt(a.t) && isInt(b.t)) {
        const t = widen(a.t, b.t);
        if (op === 'AND') return { t, ev: (env) => num(env, A) & num(env, B) };
        if (op === 'OR') return { t, ev: (env) => num(env, A) | num(env, B) };
        return { t, ev: (env) => num(env, A) ^ num(env, B) };
      }
      return err(`${op} needs two BOOLs, but got ${show(a.t)} and ${show(b.t)}.${a.t !== 'BOOL' && isNum(a.t) ? ' To test a number, compare it: x > 0.' : ''}`, e.pos);
    }

    if (['=', '<>', '<', '>', '<=', '>='].includes(op)) {
      const ok = (isNum(a.t) && isNum(b.t)) || (a.t === 'TIME' && b.t === 'TIME') || (a.t === 'BOOL' && b.t === 'BOOL' && (op === '=' || op === '<>'));
      if (!ok) err(`Cannot compare ${show(a.t)} with ${show(b.t)}.${a.t === 'TIME' || b.t === 'TIME' ? ' Compare a TIME with a TIME literal such as T#5s.' : ''}`, e.pos);
      const cmp: Record<string, (x: any, y: any) => boolean> = {
        '=': (x, y) => x === y,
        '<>': (x, y) => x !== y,
        '<': (x, y) => x < y,
        '>': (x, y) => x > y,
        '<=': (x, y) => x <= y,
        '>=': (x, y) => x >= y,
      };
      const f = cmp[op];
      return { t: 'BOOL', ev: (env) => f(A(env), B(env)) };
    }

    // arithmetic
    if (a.t === 'TIME' || b.t === 'TIME') {
      if ((op === '+' || op === '-') && a.t === 'TIME' && b.t === 'TIME')
        return { t: 'TIME', ev: op === '+' ? (env) => num(env, A) + num(env, B) : (env) => num(env, A) - num(env, B) };
      if (op === '*' && ((a.t === 'TIME' && isNum(b.t)) || (b.t === 'TIME' && isNum(a.t)))) return { t: 'TIME', ev: (env) => Math.trunc(num(env, A) * num(env, B)) };
      if (op === '/' && a.t === 'TIME' && isNum(b.t))
        return {
          t: 'TIME',
          ev: (env) => {
            const d = num(env, B);
            if (d === 0) rt(env, `Division by zero on line ${env.line}. The PLC stopped.`);
            return Math.trunc(num(env, A) / d);
          },
        };
      return err(`Cannot ${op === '+' ? 'add' : op === '-' ? 'subtract' : 'combine'} ${show(a.t)} and ${show(b.t)} with ${op}.`, e.pos);
    }
    if (!isNum(a.t) || !isNum(b.t)) err(`${op} needs numbers, but got ${show(a.t)} and ${show(b.t)}.`, e.pos);
    if (op === '**') return { t: 'REAL', ev: (env) => Math.pow(num(env, A), num(env, B)) };
    const t = widen(a.t, b.t);
    const intMath = isInt(t);
    switch (op) {
      case '+':
        return { t, ev: (env) => num(env, A) + num(env, B) };
      case '-':
        return { t, ev: (env) => num(env, A) - num(env, B) };
      case '*':
        return { t, ev: (env) => num(env, A) * num(env, B) };
      case '/':
        return {
          t,
          ev: (env) => {
            const d = num(env, B);
            if (d === 0) rt(env, `Division by zero on line ${env.line}. The PLC stopped, as a real one would.`);
            return intMath ? Math.trunc(num(env, A) / d) : num(env, A) / d;
          },
        };
      case 'MOD':
        if (!intMath) err('MOD works on integers only.', e.pos);
        return {
          t,
          ev: (env) => {
            const d = num(env, B);
            if (d === 0) rt(env, `MOD by zero on line ${env.line}. The PLC stopped.`);
            return num(env, A) % d;
          },
        };
    }
    return err(`Unknown operator ${op}.`, e.pos);
  }

  function call(e: Extract<Expr, { k: 'call' }>): { t: T; ev: Ev } {
    const name = e.name;
    const args = e.args.map(expr);
    const n = (k: number) => {
      if (args.length !== k) err(`${name} takes ${k} argument${k === 1 ? '' : 's'}, but got ${args.length}.`, e.pos);
    };
    const needNum = (i: number) => {
      if (!isNum(args[i].t)) err(`${name} needs a number, but argument ${i + 1} is ${show(args[i].t)}.`, e.args[i].pos);
    };
    const f = (i: number) => args[i].ev;

    if (fbType(name) || syms.get(name)?.isFb)
      err(`${name} is a function block: call an instance as a statement (T1(IN := …, PT := …);) and read T1.Q.`, e.pos);

    // type conversions X_TO_Y
    const conv = /^(BOOL|INT|DINT|REAL|TIME)_TO_(BOOL|INT|DINT|REAL|TIME)$/.exec(name);
    if (conv) {
      n(1);
      const [from, to] = [conv[1] as ElemType, conv[2] as ElemType];
      const at = args[0].t;
      const okFrom = at === from || (at === 'ANYINT' && from !== 'BOOL' && from !== 'TIME') || (at === 'ANYREAL' && from === 'REAL') || (isInt(at) && (from === 'DINT' || from === 'INT'));
      if (!okFrom) err(`${name} converts from ${from}, but its argument is ${show(at)}.`, e.args[0].pos);
      const g = f(0);
      return {
        t: to,
        ev: (env) => {
          const v = g(env);
          if (to === 'BOOL') return typeof v === 'boolean' ? v : v !== 0;
          const x = typeof v === 'boolean' ? (v ? 1 : 0) : v;
          return to === 'REAL' ? x : (coerce(to, Math.round(x)) as number);
        },
      };
    }

    switch (name) {
      case 'ABS':
        n(1);
        needNum(0);
        return { t: args[0].t, ev: (env) => Math.abs(f(0)(env) as number) };
      case 'SQRT':
      case 'LN':
      case 'LOG':
      case 'EXP':
      case 'SIN':
      case 'COS':
      case 'TAN':
      case 'ASIN':
      case 'ACOS':
      case 'ATAN': {
        n(1);
        needNum(0);
        const m = { SQRT: Math.sqrt, LN: Math.log, LOG: Math.log10, EXP: Math.exp, SIN: Math.sin, COS: Math.cos, TAN: Math.tan, ASIN: Math.asin, ACOS: Math.acos, ATAN: Math.atan }[name];
        return { t: 'REAL', ev: (env) => m(f(0)(env) as number) };
      }
      case 'EXPT':
        n(2);
        needNum(0);
        needNum(1);
        return { t: 'REAL', ev: (env) => Math.pow(f(0)(env) as number, f(1)(env) as number) };
      case 'TRUNC':
        n(1);
        needNum(0);
        return { t: 'DINT', ev: (env) => Math.trunc(f(0)(env) as number) };
      case 'MOVE':
        n(1);
        return { t: args[0].t, ev: f(0) };
      case 'MIN':
      case 'MAX': {
        if (args.length < 2) err(`${name} needs at least two values.`, e.pos);
        const allTime = args.every((a) => a.t === 'TIME');
        if (!allTime) args.forEach((_, i) => needNum(i));
        const t = allTime ? 'TIME' : args.map((a) => a.t).reduce(widen);
        const m = name === 'MIN' ? Math.min : Math.max;
        return { t, ev: (env) => m(...args.map((a) => a.ev(env) as number)) };
      }
      case 'LIMIT': {
        n(3);
        const allTime = args.every((a) => a.t === 'TIME');
        if (!allTime) args.forEach((_, i) => needNum(i));
        const t = allTime ? 'TIME' : args.map((a) => a.t).reduce(widen);
        return { t, ev: (env) => Math.min(Math.max(f(1)(env) as number, f(0)(env) as number), f(2)(env) as number) };
      }
      case 'SEL': {
        n(3);
        if (args[0].t !== 'BOOL') err('SEL(G, IN0, IN1): G must be a BOOL.', e.args[0].pos);
        const t = args[1].t === args[2].t ? args[1].t : isNum(args[1].t) && isNum(args[2].t) ? widen(args[1].t, args[2].t) : err('SEL needs IN0 and IN1 of the same type.', e.pos);
        return { t, ev: (env) => (f(0)(env) ? f(2)(env) : f(1)(env)) };
      }
      case 'SHL':
      case 'SHR': {
        n(2);
        if (!isInt(args[0].t) || !isInt(args[1].t)) err(`${name} works on integers.`, e.pos);
        const t = args[0].t;
        return { t, ev: name === 'SHL' ? (env) => (f(0)(env) as number) << (f(1)(env) as number) : (env) => ((f(0)(env) as number) & 0xffff) >>> (f(1)(env) as number) };
      }
    }
    return err(`Unknown function ${name}.`, e.pos);
  }

  // ---------- statements ----------
  function store(target: LValue, t: T, p: Pos): (env: Env, v: Value) => void {
    if (target.k === 'field') {
      const s = lookup(target.base, target.pos);
      if (!s.isFb) err(`${s.name} has no field ${target.field}.`, target.pos);
      const fb = fbType(s.type)!;
      const inp = fb.inputs.find((x) => x.name === target.field);
      if (!inp) {
        if (fb.outputs.some((x) => x.name === target.field)) err(`${s.name}.${target.field} is an output of ${s.type}; only the block itself writes it.`, target.pos);
        err(`${s.type} has no input ${target.field}.`, target.pos);
      }
      assignable(inp!.type, t, p);
      const slot = slotOf(target.base);
      const f = target.field;
      const ty = inp!.type;
      return (env, v) => {
        (slot(env).value as FbInstance)[f] = coerce(ty, v);
      };
    }
    const s = lookup(target.name, target.pos);
    if (s.isFb) err(`${s.name} is a ${s.type} block; set its inputs instead, e.g. ${s.name}.IN := …`, target.pos);
    if (s.dir === 'in') err(`${s.name} is an input: the PLC reads it from the plant every scan, so a program cannot write it.`, target.pos);
    if (s.constant) err(`${s.name} is a CONSTANT and cannot be changed.`, target.pos);
    assignable(s.type as ElemType, t, p);
    const slot = slotOf(target.name);
    const ty = s.type as ElemType;
    return (env, v) => {
      slot(env).value = coerce(ty, v);
    };
  }

  const cond = (e: Expr, what: string): Ev => {
    const c = expr(e);
    if (c.t !== 'BOOL') err(`The ${what} must be TRUE or FALSE, but this is ${show(c.t)}.${isNum(c.t) ? ' Compare it, e.g. level > 50.' : ''}`, e.pos);
    return c.ev;
  };

  function block(ss: Stmt[]): Ex {
    const fs = ss.map(stmt);
    if (fs.length === 1) return fs[0];
    return (env) => {
      for (const f of fs) {
        const r = f(env);
        if (r) return r;
      }
      return 0;
    };
  }

  function stmt(s: Stmt): Ex {
    const line = s.pos.line;
    switch (s.k) {
      case 'assign': {
        const v = expr(s.e);
        if (s.target.k === 'var' && syms.get(s.target.name.toUpperCase())?.loopVar)
          err(`${s.target.name} is the FOR loop counter; changing it inside the loop is not allowed.`, s.target.pos);
        const put = store(s.target, v.t, s.e.pos);
        const ev = v.ev;
        return (env) => {
          env.line = line;
          put(env, ev(env));
          return 0;
        };
      }
      case 'fbcall': {
        const sym = lookup(s.name, s.pos);
        if (!sym.isFb) {
          if (fbType(s.name)) err(`${s.name} is a block type. Declare an instance (T1 : ${s.name.toUpperCase()};) and call T1(…).`, s.pos);
          err(`${sym.name} is a variable, not a function block instance.`, s.pos);
        }
        const fb = fbType(sym.type)!;
        const ins = s.ins.map((a) => {
          const prm = fb.inputs.find((x) => x.name === a.name);
          if (!prm) err(`${sym.type} has no input ${a.name}. Its inputs are ${fb.inputs.map((x) => x.name).join(', ')}.`, a.pos);
          const v = expr(a.e);
          assignable(prm!.type, v.t, a.e.pos, `${a.name} input`);
          return { name: a.name, ty: prm!.type, ev: v.ev };
        });
        const outs = s.outs.map((o) => {
          const prm = fb.outputs.find((x) => x.name === o.name);
          if (!prm) err(`${sym.type} has no output ${o.name}. Its outputs are ${fb.outputs.map((x) => x.name).join(', ')}.`, o.pos);
          return { name: o.name, put: store(o.target, prm!.type, o.pos) };
        });
        const slot = slotOf(s.name);
        return (env) => {
          env.line = line;
          const inst = slot(env).value as FbInstance;
          for (const a of ins) inst[a.name] = coerce(a.ty, a.ev(env));
          fb.exec(inst, env.now);
          for (const o of outs) o.put(env, inst[o.name]);
          return 0;
        };
      }
      case 'if': {
        const brs = s.branches.map((b) => ({ c: cond(b.cond, 'IF condition'), body: block(b.body) }));
        const els = s.els ? block(s.els) : undefined;
        return (env) => {
          env.line = line;
          for (const b of brs) if (b.c(env)) return b.body(env);
          return els ? els(env) : 0;
        };
      }
      case 'case': {
        const sel = expr(s.e);
        if (!isInt(sel.t)) err(`CASE needs an integer selector (such as a step number), but this is ${show(sel.t)}.`, s.e.pos);
        const seen = new Set<number>();
        const arms = s.arms.map((a) => ({
          tests: a.labels.map((l) => {
            const lo = constInt(l.lo);
            const hi = l.hi ? constInt(l.hi) : lo;
            for (let v = lo; v <= Math.min(hi, lo + 10000); v++) {
              if (seen.has(v)) err(`CASE label ${v} is used twice.`, l.lo.pos);
              seen.add(v);
            }
            return [lo, hi] as const;
          }),
          body: block(a.body),
        }));
        const els = s.els ? block(s.els) : undefined;
        return (env) => {
          env.line = line;
          const v = sel.ev(env) as number;
          for (const a of arms) if (a.tests.some(([lo, hi]) => v >= lo && v <= hi)) return a.body(env);
          return els ? els(env) : 0;
        };
      }
      case 'for': {
        const sym = lookup(s.v, s.pos);
        if (!isInt(sym.type as T)) err(`The FOR counter ${s.v} must be an INT or DINT.`, s.pos);
        const from = expr(s.from);
        const to = expr(s.to);
        const by = s.by ? expr(s.by) : undefined;
        for (const x of [from, to, by]) if (x && !isInt(x.t)) err('FOR limits and steps must be integers.', s.pos);
        const put = store({ k: 'var', name: s.v, pos: s.pos }, 'ANYINT', s.pos);
        const get = slotOf(s.v);
        sym.loopVar = true;
        const body = block(s.body);
        sym.loopVar = false;
        return (env) => {
          env.line = line;
          const step = by ? (by.ev(env) as number) : 1;
          if (step === 0) rt(env, `FOR … BY 0 never ends.`);
          const end = to.ev(env) as number;
          put(env, from.ev(env));
          for (;;) {
            const i = get(env).value as number;
            if (step > 0 ? i > end : i < end) break;
            if (++env.loops > WATCHDOG) watchdog(env);
            const r = body(env);
            if (r === 1) break;
            if (r === 2) return 2;
            put(env, i + step);
          }
          return 0;
        };
      }
      case 'while': {
        const c = cond(s.cond, 'WHILE condition');
        const body = block(s.body);
        return (env) => {
          env.line = line;
          while (c(env)) {
            if (++env.loops > WATCHDOG) watchdog(env, line);
            const r = body(env);
            if (r === 1) break;
            if (r === 2) return 2;
          }
          return 0;
        };
      }
      case 'repeat': {
        const body = block(s.body);
        const c = cond(s.cond, 'UNTIL condition');
        return (env) => {
          env.line = line;
          do {
            if (++env.loops > WATCHDOG) watchdog(env, line);
            const r = body(env);
            if (r === 1) break;
            if (r === 2) return 2;
          } while (!c(env));
          return 0;
        };
      }
      case 'exit':
        return () => 1;
      case 'return':
        return () => 2;
    }
  }

  function constInt(e: Expr): number {
    if (e.k === 'int') return e.v;
    return err('A CASE label must be an integer constant such as 3 or 10..20.', e.pos);
  }

  const body = block(ast.body);
  return {
    lang: 'st',
    vars,
    run(ctx: ExecContext) {
      const env: Env = { mem: ctx.mem, now: ctx.now, line: 0, loops: 0 };
      try {
        body(env);
      } catch (e) {
        if (e instanceof PlcError) throw e;
        throw new PlcError(String((e as Error).message), env.line, undefined, 'runtime');
      }
    },
  };
}

function watchdog(env: Env, line = env.line): never {
  throw new PlcError(
    `Watchdog: the loop on line ${line} ran more than ${WATCHDOG.toLocaleString('en')} times in one scan, so the PLC stopped. ` +
      `A PLC program must finish every scan quickly; never wait inside a loop for something to happen.`,
    line,
    undefined,
    'runtime',
  );
}
