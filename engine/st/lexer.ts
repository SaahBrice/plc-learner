// Structured Text lexer. Keywords and identifiers are case-insensitive (stored upper-case in `up`).
import { normAddress, PlcError } from '../types.js';

export type TokKind = 'id' | 'kw' | 'int' | 'real' | 'time' | 'addr' | 'op' | 'eof';

export interface Token {
  kind: TokKind;
  text: string; // as written
  up: string; // upper-case text (keywords, identifiers) or the normalised address
  value?: number; // int, real, time (ms)
  line: number;
  col: number;
}

export const KEYWORDS = new Set(
  `PROGRAM END_PROGRAM FUNCTION_BLOCK END_FUNCTION_BLOCK VAR VAR_INPUT VAR_OUTPUT VAR_GLOBAL END_VAR RETAIN CONSTANT AT
   IF THEN ELSIF ELSE END_IF CASE OF END_CASE FOR TO BY DO END_FOR WHILE END_WHILE REPEAT UNTIL END_REPEAT
   EXIT RETURN AND OR XOR NOT MOD TRUE FALSE`.split(/\s+/),
);

// longest first
const OPS = [':=', '=>', '<=', '>=', '<>', '**', '..', '+', '-', '*', '/', '=', '<', '>', '(', ')', ',', ';', ':', '.', '&', '[', ']'];

const TIME_UNITS: [string, number][] = [
  ['MS', 1],
  ['D', 86400000],
  ['H', 3600000],
  ['M', 60000],
  ['S', 1000],
];

export function lex(src: string): Token[] {
  const toks: Token[] = [];
  let i = 0;
  let line = 1;
  let col = 1;
  const err = (msg: string, l = line, c = col): never => {
    throw new PlcError(msg, l, c);
  };
  const adv = (n: number) => {
    for (let k = 0; k < n; k++) {
      if (src[i] === '\n') {
        line++;
        col = 1;
      } else col++;
      i++;
    }
  };

  while (i < src.length) {
    const ch = src[i];
    // whitespace
    if (/\s/.test(ch)) {
      adv(1);
      continue;
    }
    // comments: (* … *), /* … */, // …
    if (src.startsWith('(*', i) || src.startsWith('/*', i)) {
      const close = src[i] === '(' ? '*)' : '*/';
      const l = line;
      const c = col;
      const end = src.indexOf(close, i + 2);
      if (end < 0) err(`This comment is never closed: add ${close}.`, l, c);
      adv(end + 2 - i);
      continue;
    }
    if (src.startsWith('//', i)) {
      while (i < src.length && src[i] !== '\n') adv(1);
      continue;
    }
    const l = line;
    const c = col;
    const rest = src.slice(i);

    // time literal T#… / TIME#…
    let m = /^(T|TIME)#(-?)([0-9_.a-z]+)/i.exec(rest);
    if (m) {
      const body = m[3].replace(/_/g, '').toUpperCase();
      let ms = 0;
      let j = 0;
      let any = false;
      while (j < body.length) {
        const num = /^\d+(\.\d+)?/.exec(body.slice(j));
        if (!num) err(`"${m[0]}" is not a valid time. Write it like T#500ms, T#2s or T#1m30s.`, l, c);
        j += num![0].length;
        const unit = TIME_UNITS.find(([u]) => body.startsWith(u, j));
        if (!unit) err(`"${m[0]}" needs a unit after ${num![0]}: d, h, m, s or ms.`, l, c);
        ms += Number(num![0]) * unit![1];
        j += unit![0].length;
        any = true;
      }
      if (!any) err(`"${m[0]}" is not a valid time.`, l, c);
      ms = Math.round(ms) * (m[2] ? -1 : 1);
      toks.push({ kind: 'time', text: m[0], up: m[0].toUpperCase(), value: ms, line: l, col: c });
      adv(m[0].length);
      continue;
    }

    // direct address %IX0.0
    m = /^%[IQM][XWD]?\d+(\.\d)?/i.exec(rest);
    if (m) {
      const a = normAddress(m[0]);
      if (!a) err(`"${m[0]}" is not a valid address. Bits look like %IX0.3 (bit 0–7), words like %IW2.`, l, c);
      toks.push({ kind: 'addr', text: m[0], up: a!, line: l, col: c });
      adv(m[0].length);
      continue;
    }

    // based integers 16#FF, 2#1010_0001, 8#17
    m = /^(2|8|16)#([0-9a-f_]+)/i.exec(rest);
    if (m) {
      const v = parseInt(m[2].replace(/_/g, ''), Number(m[1]));
      if (Number.isNaN(v)) err(`"${m[0]}" is not a valid base-${m[1]} number.`, l, c);
      toks.push({ kind: 'int', text: m[0], up: m[0], value: v, line: l, col: c });
      adv(m[0].length);
      continue;
    }

    // decimal numbers (a range like 1..5 must not lex as the real 1.)
    m = /^\d[\d_]*(\.\d[\d_]*)?([eE][+-]?\d+)?/.exec(rest);
    if (m) {
      const isReal = !!(m[1] || m[2]);
      const v = Number(m[0].replace(/_/g, ''));
      toks.push({ kind: isReal ? 'real' : 'int', text: m[0], up: m[0], value: v, line: l, col: c });
      adv(m[0].length);
      continue;
    }

    // identifiers and keywords
    m = /^[A-Za-z_][A-Za-z0-9_]*/.exec(rest);
    if (m) {
      const up = m[0].toUpperCase();
      toks.push({ kind: KEYWORDS.has(up) ? 'kw' : 'id', text: m[0], up, line: l, col: c });
      adv(m[0].length);
      continue;
    }

    const op = OPS.find((o) => src.startsWith(o, i));
    if (op) {
      toks.push({ kind: 'op', text: op, up: op, line: l, col: c });
      adv(op.length);
      continue;
    }
    if (ch === "'" || ch === '"') err('Strings are not supported yet.', l, c);
    err(`Unexpected character "${ch}".`, l, c);
  }
  toks.push({ kind: 'eof', text: '', up: '', line, col });
  return toks;
}
