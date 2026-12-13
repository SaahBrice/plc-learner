// Structured Text parser: tokens → AST. Accepts a full PROGRAM … END_PROGRAM or a bare
// list of VAR blocks and statements (handy for short lesson snippets).
import { PlcError, type Section } from '../types.js';
import { lex, type Token } from './lexer.js';

export interface Pos {
  line: number;
  col: number;
}

export type Expr =
  | { k: 'int'; v: number; pos: Pos }
  | { k: 'real'; v: number; pos: Pos }
  | { k: 'time'; v: number; pos: Pos }
  | { k: 'bool'; v: boolean; pos: Pos }
  | { k: 'var'; name: string; pos: Pos } // identifier or %address
  | { k: 'field'; base: string; field: string; pos: Pos } // T1.Q
  | { k: 'un'; op: '-' | 'NOT'; e: Expr; pos: Pos }
  | { k: 'bin'; op: string; l: Expr; r: Expr; pos: Pos }
  | { k: 'call'; name: string; args: Expr[]; pos: Pos };

export type LValue = { k: 'var'; name: string; pos: Pos } | { k: 'field'; base: string; field: string; pos: Pos };

export type Stmt =
  | { k: 'assign'; target: LValue; e: Expr; pos: Pos }
  | { k: 'fbcall'; name: string; ins: { name: string; e: Expr; pos: Pos }[]; outs: { name: string; target: LValue; pos: Pos }[]; pos: Pos }
  | { k: 'if'; branches: { cond: Expr; body: Stmt[] }[]; els?: Stmt[]; pos: Pos }
  | { k: 'case'; e: Expr; arms: { labels: CaseLabel[]; body: Stmt[] }[]; els?: Stmt[]; pos: Pos }
  | { k: 'for'; v: string; from: Expr; to: Expr; by?: Expr; body: Stmt[]; pos: Pos }
  | { k: 'while'; cond: Expr; body: Stmt[]; pos: Pos }
  | { k: 'repeat'; body: Stmt[]; cond: Expr; pos: Pos }
  | { k: 'exit'; pos: Pos }
  | { k: 'return'; pos: Pos };

export type CaseLabel = { lo: Expr; hi?: Expr };

export interface DeclAst {
  names: { name: string; pos: Pos }[];
  address?: string;
  type: string;
  typePos: Pos;
  init?: Expr;
  section: Section;
  retain: boolean;
  constant: boolean;
}

export interface ProgramAst {
  name?: string;
  decls: DeclAst[];
  body: Stmt[];
}

const describe = (t: Token) => (t.kind === 'eof' ? 'the end of the program' : `"${t.text}"`);

export function parse(src: string): ProgramAst {
  const toks = lex(src);
  let p = 0;
  const peek = (o = 0) => toks[Math.min(p + o, toks.length - 1)];
  const pos = (t: Token): Pos => ({ line: t.line, col: t.col });
  const err = (msg: string, t: Token = peek()): never => {
    throw new PlcError(msg, t.line, t.col);
  };
  const isKw = (kw: string, t = peek()) => t.kind === 'kw' && t.up === kw;
  const isOp = (op: string, t = peek()) => t.kind === 'op' && t.text === op;
  const next = () => toks[p++];
  const eatKw = (kw: string, why?: string) => {
    if (!isKw(kw)) err(`Expected ${kw}${why ? ` ${why}` : ''}, but found ${describe(peek())}.`);
    return next();
  };
  const eatOp = (op: string, why?: string) => {
    if (!isOp(op)) {
      // A missing ';' is reported at the end of the previous token, where the learner should type it.
      if (op === ';' && p > 0) {
        const prev = toks[p - 1];
        throw new PlcError(`Missing ";" after ${describe(prev)}${why ? ` ${why}` : ''}.`, prev.line, prev.col + prev.text.length);
      }
      err(`Expected "${op}"${why ? ` ${why}` : ''}, but found ${describe(peek())}.`);
    }
    return next();
  };
  const ident = (what: string) => {
    const t = peek();
    if (t.kind !== 'id') err(t.kind === 'kw' ? `${t.text} is a reserved word and cannot be used as ${what}.` : `Expected ${what}, but found ${describe(t)}.`);
    return next();
  };

  // ---------- declarations ----------
  const SECTIONS = ['VAR', 'VAR_INPUT', 'VAR_OUTPUT', 'VAR_GLOBAL'];
  function varBlock(): DeclAst[] {
    const section = next().up as Section;
    let retain = false;
    let constant = false;
    while (isKw('RETAIN') || isKw('CONSTANT')) {
      if (next().up === 'RETAIN') retain = true;
      else constant = true;
    }
    const out: DeclAst[] = [];
    while (!isKw('END_VAR')) {
      if (peek().kind === 'eof') err(`This ${section} block is never closed: add END_VAR.`);
      const names = [ident('a variable name')];
      while (isOp(',')) {
        next();
        names.push(ident('a variable name'));
      }
      let address: string | undefined;
      if (isKw('AT')) {
        next();
        const a = peek();
        if (a.kind !== 'addr') err(`After AT, write an address such as %IX0.0.`);
        address = next().up;
        if (names.length > 1) err('Only one variable can sit at an address.', names[1]);
      }
      if (isOp(':=')) err(`Give the type first, then the initial value: ${names[0].text} : INT := 5;`);
      eatOp(':', `between the name and the type (e.g. ${names[0].text} : BOOL;)`);
      const tt = peek();
      if (tt.kind !== 'id') err(`Expected a type such as BOOL, INT, REAL, TIME or TON, but found ${describe(tt)}.`);
      next();
      let init: Expr | undefined;
      if (isOp(':=')) {
        next();
        init = expr();
      }
      eatOp(';', 'to end the declaration');
      out.push({ names: names.map((n) => ({ name: n.text, pos: pos(n) })), address, type: tt.up, typePos: pos(tt), init, section, retain, constant });
    }
    next(); // END_VAR
    return out;
  }

  // ---------- statements ----------
  const ENDERS = new Set(['END_IF', 'ELSIF', 'ELSE', 'END_CASE', 'END_FOR', 'END_WHILE', 'UNTIL', 'END_REPEAT', 'END_PROGRAM']);
  function stmts(stopAt: string[]): Stmt[] {
    const out: Stmt[] = [];
    for (;;) {
      const t = peek();
      if (t.kind === 'eof') return out;
      if (t.kind === 'kw' && stopAt.includes(t.up)) return out;
      if (t.kind === 'kw' && ENDERS.has(t.up)) err(`${t.text} does not match anything open here.`);
      if (isCaseArmStart()) return out; // next CASE label
      const s = stmt();
      if (s) out.push(s);
    }
  }

  // inside CASE: a label like `2:` or `3, 4:` or `5..9:` starts a new arm
  let caseDepth = 0;
  function isCaseArmStart(): boolean {
    if (!caseDepth) return false;
    let q = p;
    const t0 = toks[q];
    if (!(t0.kind === 'int' || (t0.kind === 'op' && t0.text === '-') || t0.kind === 'id')) return false;
    // scan a label list: (-)? atom (.. (-)? atom)? (, …)* followed by ':' (not ':=')
    for (;;) {
      if (toks[q].kind === 'op' && toks[q].text === '-') q++;
      if (!(toks[q].kind === 'int' || toks[q].kind === 'id')) return false;
      q++;
      if (toks[q].kind === 'op' && toks[q].text === '..') {
        q++;
        if (toks[q].kind === 'op' && toks[q].text === '-') q++;
        if (!(toks[q].kind === 'int' || toks[q].kind === 'id')) return false;
        q++;
      }
      if (toks[q].kind === 'op' && toks[q].text === ',') {
        q++;
        continue;
      }
      return toks[q].kind === 'op' && toks[q].text === ':';
    }
  }

  function lvalue(): LValue {
    const t = peek();
    if (t.kind === 'addr') {
      next();
      return { k: 'var', name: t.up, pos: pos(t) };
    }
    const id = ident('a variable name');
    if (isOp('.')) {
      next();
      const f = ident('a field name after "."');
      return { k: 'field', base: id.text, field: f.up, pos: pos(id) };
    }
    return { k: 'var', name: id.text, pos: pos(id) };
  }

  function stmt(): Stmt | null {
    const t = peek();
    if (isOp(';')) {
      next();
      return null;
    }
    if (t.kind === 'kw') {
      switch (t.up) {
        case 'IF': {
          next();
          const branches: { cond: Expr; body: Stmt[] }[] = [];
          const cond = expr();
          eatKw('THEN', 'after the IF condition');
          branches.push({ cond, body: stmts(['ELSIF', 'ELSE', 'END_IF']) });
          let els: Stmt[] | undefined;
          for (;;) {
            if (isKw('ELSIF')) {
              next();
              const c = expr();
              eatKw('THEN', 'after the ELSIF condition');
              branches.push({ cond: c, body: stmts(['ELSIF', 'ELSE', 'END_IF']) });
            } else if (isKw('ELSE')) {
              next();
              els = stmts(['END_IF']);
            } else break;
          }
          if (!isKw('END_IF')) err(`This IF (line ${t.line}) is never closed: add END_IF;`, t);
          next();
          eatOp(';', 'after END_IF');
          return { k: 'if', branches, els, pos: pos(t) };
        }
        case 'CASE': {
          next();
          const e = expr();
          eatKw('OF', 'after the CASE selector');
          caseDepth++;
          const arms: { labels: CaseLabel[]; body: Stmt[] }[] = [];
          let els: Stmt[] | undefined;
          while (!isKw('END_CASE')) {
            if (peek().kind === 'eof') err(`This CASE (line ${t.line}) is never closed: add END_CASE;`, t);
            if (isKw('ELSE')) {
              next();
              els = stmts(['END_CASE']);
              continue;
            }
            const labels: CaseLabel[] = [];
            for (;;) {
              const lo = unary();
              let hi: Expr | undefined;
              if (isOp('..')) {
                next();
                hi = unary();
              }
              labels.push({ lo, hi });
              if (isOp(',')) {
                next();
                continue;
              }
              break;
            }
            eatOp(':', 'after the CASE label');
            arms.push({ labels, body: stmts(['END_CASE', 'ELSE']) });
          }
          caseDepth--;
          next();
          eatOp(';', 'after END_CASE');
          return { k: 'case', e, arms, els, pos: pos(t) };
        }
        case 'FOR': {
          next();
          const v = ident('the loop counter');
          eatOp(':=', 'to give the loop counter its start value');
          const from = expr();
          eatKw('TO', 'in the FOR loop');
          const to = expr();
          let by: Expr | undefined;
          if (isKw('BY')) {
            next();
            by = expr();
          }
          eatKw('DO', 'to start the FOR loop body');
          const saved = caseDepth;
          caseDepth = 0;
          const body = stmts(['END_FOR']);
          caseDepth = saved;
          if (!isKw('END_FOR')) err(`This FOR (line ${t.line}) is never closed: add END_FOR;`, t);
          next();
          eatOp(';', 'after END_FOR');
          return { k: 'for', v: v.text, from, to, by, body, pos: pos(t) };
        }
        case 'WHILE': {
          next();
          const cond = expr();
          eatKw('DO', 'after the WHILE condition');
          const saved = caseDepth;
          caseDepth = 0;
          const body = stmts(['END_WHILE']);
          caseDepth = saved;
          if (!isKw('END_WHILE')) err(`This WHILE (line ${t.line}) is never closed: add END_WHILE;`, t);
          next();
          eatOp(';', 'after END_WHILE');
          return { k: 'while', cond, body, pos: pos(t) };
        }
        case 'REPEAT': {
          next();
          const saved = caseDepth;
          caseDepth = 0;
          const body = stmts(['UNTIL']);
          caseDepth = saved;
          eatKw('UNTIL', `to close the REPEAT on line ${t.line}`);
          const cond = expr();
          eatKw('END_REPEAT', 'after the UNTIL condition');
          eatOp(';', 'after END_REPEAT');
          return { k: 'repeat', body, cond, pos: pos(t) };
        }
        case 'EXIT':
          next();
          eatOp(';', 'after EXIT');
          return { k: 'exit', pos: pos(t) };
        case 'RETURN':
          next();
          eatOp(';', 'after RETURN');
          return { k: 'return', pos: pos(t) };
        case 'VAR':
        case 'VAR_INPUT':
        case 'VAR_OUTPUT':
        case 'VAR_GLOBAL':
          err('Declare variables before the first statement.');
        default:
          err(`${t.text} cannot start a statement here.`);
      }
    }
    if (t.kind !== 'id' && t.kind !== 'addr') err(`A statement cannot start with ${describe(t)}.`);

    // FB call: Name( … );
    if (t.kind === 'id' && isOp('(', peek(1))) {
      next();
      next();
      const ins: { name: string; e: Expr; pos: Pos }[] = [];
      const outs: { name: string; target: LValue; pos: Pos }[] = [];
      while (!isOp(')')) {
        const pn = ident('a parameter name, e.g. IN := …');
        if (isOp(':=')) {
          next();
          ins.push({ name: pn.up, e: expr(), pos: pos(pn) });
        } else if (isOp('=>')) {
          next();
          outs.push({ name: pn.up, target: lvalue(), pos: pos(pn) });
        } else err(`Name each parameter: ${pn.text} := value for inputs, ${pn.text} => variable for outputs.`);
        if (isOp(',')) next();
        else if (!isOp(')')) err(`Expected "," or ")" in the call to ${t.text}.`);
      }
      next();
      eatOp(';', `after the call to ${t.text}`);
      return { k: 'fbcall', name: t.text, ins, outs, pos: pos(t) };
    }

    const target = lvalue();
    if (isOp('=')) err(`Use := to assign a value. A single = compares two values.`);
    if (!isOp(':=')) err(`Expected := after ${target.k === 'var' ? target.name : `${target.base}.${target.field}`}, but found ${describe(peek())}.`);
    next();
    const e = expr();
    eatOp(';', 'to end the assignment');
    return { k: 'assign', target, e, pos: pos(t) };
  }

  // ---------- expressions (IEC precedence, lowest first) ----------
  function binLevel(ops: string[], nextLevel: () => Expr, kwOps = false): () => Expr {
    return () => {
      let l = nextLevel();
      for (;;) {
        const t = peek();
        const op = kwOps ? (t.kind === 'kw' ? t.up : t.text) : t.text;
        if (!(t.kind === 'op' || t.kind === 'kw') || !ops.includes(op)) return l;
        next();
        const r = nextLevel();
        l = { k: 'bin', op: op === '&' ? 'AND' : op, l, r, pos: pos(t) };
      }
    };
  }
  const power = (): Expr => {
    const l = primary();
    if (isOp('**')) {
      const t = next();
      return { k: 'bin', op: '**', l, r: unary(), pos: pos(t) };
    }
    return l;
  };
  function unary(): Expr {
    const t = peek();
    if (isOp('-')) {
      next();
      const e = unary();
      if (e.k === 'int' || e.k === 'real' || e.k === 'time') return { ...e, v: -e.v, pos: pos(t) } as Expr;
      return { k: 'un', op: '-', e, pos: pos(t) };
    }
    if (isOp('+')) {
      next();
      return unary();
    }
    if (isKw('NOT')) {
      next();
      return { k: 'un', op: 'NOT', e: unary(), pos: pos(t) };
    }
    return power();
  }
  const mul = binLevel(['*', '/', 'MOD'], unary, true);
  const add = binLevel(['+', '-'], mul);
  const rel = binLevel(['<', '>', '<=', '>='], add);
  const eq = binLevel(['=', '<>'], rel);
  const and = binLevel(['AND', '&'], eq, true);
  const xor = binLevel(['XOR'], and, true);
  const expr = binLevel(['OR'], xor, true);

  function primary(): Expr {
    const t = peek();
    switch (t.kind) {
      case 'int':
        next();
        return { k: 'int', v: t.value!, pos: pos(t) };
      case 'real':
        next();
        return { k: 'real', v: t.value!, pos: pos(t) };
      case 'time':
        next();
        return { k: 'time', v: t.value!, pos: pos(t) };
      case 'addr':
        next();
        return { k: 'var', name: t.up, pos: pos(t) };
      case 'kw':
        if (t.up === 'TRUE' || t.up === 'FALSE') {
          next();
          return { k: 'bool', v: t.up === 'TRUE', pos: pos(t) };
        }
        return err(`${t.text} cannot be used inside an expression.`);
      case 'id': {
        next();
        if (isOp('(')) {
          next();
          const args: Expr[] = [];
          while (!isOp(')')) {
            if (peek().kind === 'id' && (isOp(':=', peek(1)) || isOp('=>', peek(1))))
              err(`${t.text}(…) with named parameters is a function block call; write it as its own statement: ${t.text}(…); then read ${t.text}.Q.`);
            args.push(expr());
            if (isOp(',')) next();
            else if (!isOp(')')) err(`Expected "," or ")" in the call to ${t.text}.`);
          }
          next();
          return { k: 'call', name: t.up, args, pos: pos(t) };
        }
        if (isOp('.')) {
          next();
          const f = ident('a field name after "."');
          return { k: 'field', base: t.text, field: f.up, pos: pos(t) };
        }
        return { k: 'var', name: t.text, pos: pos(t) };
      }
      case 'op':
        if (t.text === '(') {
          next();
          const e = expr();
          eatOp(')', 'to close the bracket');
          return e;
        }
        return err(`Expected a value, but found ${describe(t)}.`);
      default:
        return err(`Expected a value, but found ${describe(t)}.`);
    }
  }

  // ---------- program ----------
  const decls: DeclAst[] = [];
  let name: string | undefined;
  const wrapped = isKw('PROGRAM');
  if (wrapped) {
    next();
    name = ident('the program name').text;
  }
  while (peek().kind === 'kw' && SECTIONS.includes(peek().up)) decls.push(...varBlock());
  const body = stmts(wrapped ? ['END_PROGRAM'] : []);
  if (wrapped) {
    eatKw('END_PROGRAM', 'at the end');
    if (isOp(';')) next();
  }
  if (peek().kind !== 'eof') err(`Unexpected ${describe(peek())} after the end of the program.`);
  return { name, decls, body };
}
