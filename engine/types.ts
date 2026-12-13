// Core IEC 61131-3 types shared by the ST compiler, the ladder evaluator, the runtime and the plants.
// Pure TypeScript: no DOM, so it runs in the browser and in Node (tests, check-content).

export type Value = boolean | number;

/** Elementary types supported so far. TIME is stored as milliseconds. */
export type ElemType = 'BOOL' | 'INT' | 'DINT' | 'REAL' | 'TIME';
export const ELEM_TYPES: ElemType[] = ['BOOL', 'INT', 'DINT', 'REAL', 'TIME'];

export const isElemType = (t: string): t is ElemType => (ELEM_TYPES as string[]).includes(t);

export function defaultValue(t: ElemType): Value {
  return t === 'BOOL' ? false : 0;
}

/** Converts a value to the storage form of a type. INT and DINT wrap like real PLC hardware. */
export function coerce(t: ElemType, v: Value): Value {
  if (t === 'BOOL') return typeof v === 'boolean' ? v : v !== 0;
  const n = typeof v === 'boolean' ? (v ? 1 : 0) : v;
  switch (t) {
    case 'INT':
      return ((Math.trunc(n) + 32768) & 0xffff) - 32768;
    case 'DINT':
      return Math.trunc(n) | 0;
    case 'TIME':
      return Math.trunc(n);
    case 'REAL':
      return Math.fround(n);
  }
}

// ---------- direct addresses (%IX0.0, %QW2, %MX1.3 …) ----------
export type Area = 'I' | 'Q' | 'M';
export type Size = 'X' | 'W' | 'D';
export interface Address {
  area: Area;
  size: Size;
  index: number; // byte for X, word/dword number for W/D
  bit?: number; // X only, 0..7
}

const ADDR_RE = /^%([IQM])([XWD]?)(\d+)(?:\.(\d))?$/i;

export function parseAddress(s: string): Address | null {
  const m = ADDR_RE.exec(s.trim());
  if (!m) return null;
  const area = m[1].toUpperCase() as Area;
  let size = (m[2] || '').toUpperCase() as Size | '';
  const index = Number(m[3]);
  const bit = m[4] === undefined ? undefined : Number(m[4]);
  if (!size) size = bit === undefined ? 'W' : 'X'; // %I0.0 is shorthand for %IX0.0
  if (size === 'X' && (bit === undefined || bit > 7)) return null;
  if (size !== 'X' && bit !== undefined) return null;
  return { area, size, index, bit };
}

export const formatAddress = (a: Address) =>
  `%${a.area}${a.size}${a.index}${a.size === 'X' ? `.${a.bit}` : ''}`;

/** Normalises any accepted spelling of an address, or returns null. */
export const normAddress = (s: string) => {
  const a = parseAddress(s);
  return a ? formatAddress(a) : null;
};

export const addressType = (a: Address): ElemType => (a.size === 'X' ? 'BOOL' : a.size === 'W' ? 'INT' : 'DINT');

// ---------- declarations ----------
export type Section = 'VAR' | 'VAR_INPUT' | 'VAR_OUTPUT' | 'VAR_GLOBAL';

export interface VarDecl {
  name: string;
  /** an elementary type or a function block type name such as TON */
  type: string;
  address?: string;
  init?: Value;
  retain?: boolean;
  section?: Section;
  comment?: string;
}

export type Phase = 'read' | 'execute' | 'write';
export const PHASES: Phase[] = ['read', 'execute', 'write'];

/** Thrown by compilers and by the runtime. line/col are 1-based when known. */
export class PlcError extends Error {
  constructor(
    message: string,
    public line?: number,
    public col?: number,
    public kind: 'compile' | 'runtime' = 'compile',
  ) {
    super(message);
  }
}

/** Formats milliseconds as an IEC TIME literal: T#1m30s, T#250ms. */
export function formatTime(ms: number): string {
  if (ms === 0) return 'T#0s';
  const neg = ms < 0;
  let r = Math.abs(ms);
  const parts: string[] = [];
  const units: [string, number][] = [['d', 86400000], ['h', 3600000], ['m', 60000], ['s', 1000], ['ms', 1]];
  for (const [u, n] of units) {
    if (r >= n) {
      parts.push(`${Math.floor(r / n)}${u}`);
      r %= n;
    }
  }
  return `T#${neg ? '-' : ''}${parts.join('')}`;
}

export function formatValue(v: Value | undefined, t?: string): string {
  if (v === undefined) return '?';
  if (typeof v === 'boolean') return v ? 'TRUE' : 'FALSE';
  if (t === 'TIME') return formatTime(v);
  if (t === 'REAL') return Number.isInteger(v) ? v.toFixed(1) : String(Math.round(v * 1000) / 1000);
  return String(v);
}
