// Ladder diagram model: each rung is a grid of cells plus vertical links between rows.
// Power flows left to right; a vertical link at boundary b joins rows r and r+1 just left of column b.
import { fbType } from '../stdlib.js';
import type { VarDecl } from '../types.js';

export type ContactKind = 'NO' | 'NC' | 'P' | 'N';
export type CoilKind = 'normal' | 'negated' | 'set' | 'reset' | 'P' | 'N';
export type CmpOp = '>' | '<' | '>=' | '<=' | '=' | '<>';
export type MathOp = 'MOVE' | 'ADD' | 'SUB' | 'MUL' | 'DIV';

export type Cell =
  | { t: 'wire' }
  | { t: 'contact'; kind: ContactKind; tag: string }
  | { t: 'coil'; kind: CoilKind; tag: string }
  | { t: 'cmp'; op: CmpOp; a: string; b: string }
  | { t: 'op'; op: MathOp; a: string; b?: string; out: string }
  /** function block box; its anchor is the top cell and it covers one row per pin */
  | { t: 'fb'; fbType: string; inst: string; params: Record<string, string> };

export interface Rung {
  comment?: string;
  rows: number;
  cols: number;
  /** key "r,c" */
  cells: Record<string, Cell>;
  /** key "r,b": a vertical link between row r and r+1 at boundary b (left edge of column b) */
  links: string[];
}

export interface LadderSource {
  vars: VarDecl[];
  rungs: Rung[];
}

export const cellKey = (r: number, c: number) => `${r},${c}`;
export const linkKey = (r: number, b: number) => `${r},${b}`;

/** Number of grid rows a function block box covers. */
export function boxRows(t: string): number {
  const fb = fbType(t);
  return fb ? Math.max(fb.inputs.length, fb.outputs.length) : 1;
}

export function emptyRung(rows = 1, cols = 6): Rung {
  return { rows, cols, cells: {}, links: [] };
}

// ---------- text notation for lessons and tests ----------
//
//   // Seal-in: Start latches the motor, Stop breaks it
//   [START]   [/STOP]  (MOTOR)
//   [MOTOR]  +.
//
// One line per row and one token per column. Tokens:
//   [TAG] NO contact   [/TAG] NC   [P TAG] rising edge   [N TAG] falling edge
//   [LEVEL > 80] compare contact (>, <, >=, <=, =, <>)
//   (TAG) coil   (/TAG) negated   (S TAG) set   (R TAG) reset   (P TAG) / (N TAG) pulse coils
//   {TON T1 PT=T#2s}  FB box; other pins: PV=5, R=RESET (BOOL pin bound to a tag), ET=>elapsed (output to a tag)
//   {MOVE 0 -> COUNT}   {ADD COUNT 1 -> COUNT}  (also SUB, MUL, DIV)
//   ---  wire     .  empty (also the rows a box covers below its top)
// A leading + on a token adds a vertical link at its left edge to the row above.
// Rungs are separated by blank lines; a // line before a rung is its comment.

const TOKEN_RE = /\+?(\[[^\]]*\]|\([^)]*\)|\{[^}]*\}|-+|\.)/g;

export function parseLadderText(text: string): Rung[] {
  const rungs: Rung[] = [];
  const blocks = text.replace(/\r/g, '').split(/\n\s*\n/);
  for (const block of blocks) {
    const lines = block.split('\n').map((l) => l.trim()).filter(Boolean);
    if (!lines.length) continue;
    const comments = lines.filter((l) => l.startsWith('//')).map((l) => l.replace(/^\/\/\s?/, ''));
    const rows = lines.filter((l) => !l.startsWith('//'));
    const rung: Rung = { rows: rows.length, cols: 0, cells: {}, links: [], comment: comments.join(' ') || undefined };
    rows.forEach((line, r) => {
      const toks = line.match(TOKEN_RE) ?? [];
      const leftover = line.replace(TOKEN_RE, '').trim();
      if (leftover) throw new Error(`Ladder text: cannot read "${leftover}" in "${line}"`);
      toks.forEach((tok, c) => {
        rung.cols = Math.max(rung.cols, c + 1);
        if (tok.startsWith('+')) {
          if (r === 0) throw new Error(`Ladder text: a + link on the first row has no row above: "${line}"`);
          rung.links.push(linkKey(r - 1, c));
          tok = tok.slice(1);
        }
        const cell = parseToken(tok);
        if (cell) rung.cells[cellKey(r, c)] = cell;
      });
    });
    rung.cols = Math.max(rung.cols, 1);
    rungs.push(rung);
  }
  return rungs;
}

function parseToken(tok: string): Cell | null {
  if (tok === '.') return null;
  if (/^-+$/.test(tok)) return { t: 'wire' };
  const inner = tok.slice(1, -1).trim();
  if (tok.startsWith('[')) {
    const cmp = /^(.+?)\s*(>=|<=|<>|>|<|=)\s*(.+)$/.exec(inner);
    if (cmp) return { t: 'cmp', op: cmp[2] as CmpOp, a: cmp[1].trim(), b: cmp[3].trim() };
    if (inner.startsWith('/')) return { t: 'contact', kind: 'NC', tag: inner.slice(1).trim() };
    const e = /^([PN])\s+(\S+)$/.exec(inner);
    if (e) return { t: 'contact', kind: e[1] as 'P' | 'N', tag: e[2] };
    return { t: 'contact', kind: 'NO', tag: inner };
  }
  if (tok.startsWith('(')) {
    if (inner.startsWith('/')) return { t: 'coil', kind: 'negated', tag: inner.slice(1).trim() };
    const e = /^([SRPN])\s+(\S+)$/.exec(inner);
    if (e) return { t: 'coil', kind: ({ S: 'set', R: 'reset', P: 'P', N: 'N' } as const)[e[1] as 'S'], tag: e[2] };
    return { t: 'coil', kind: 'normal', tag: inner };
  }
  // {…}
  const words = inner.split(/\s+/);
  const head = words[0].toUpperCase();
  if (fbType(head)) {
    const params: Record<string, string> = {};
    for (const w of words.slice(2)) {
      const m = /^(\w+)(=>|=)(.+)$/.exec(w);
      if (!m) throw new Error(`Ladder text: box parameter "${w}" should look like PT=T#2s or ET=>elapsed`);
      params[m[1].toUpperCase()] = m[2] === '=>' ? `=>${m[3]}` : m[3];
    }
    return { t: 'fb', fbType: head, inst: words[1], params };
  }
  if (['MOVE', 'ADD', 'SUB', 'MUL', 'DIV'].includes(head)) {
    const arrow = words.indexOf('->');
    if (arrow < 0) throw new Error(`Ladder text: ${head} needs "-> target", e.g. {${head} … -> COUNT}`);
    const args = words.slice(1, arrow);
    return { t: 'op', op: head as MathOp, a: args[0], b: args[1], out: words[arrow + 1] };
  }
  throw new Error(`Ladder text: unknown box "${tok}"`);
}

/** Builds a program from vars and ladder text. */
export function ladder(vars: VarDecl[], text: string): LadderSource {
  return { vars, rungs: parseLadderText(text) };
}
