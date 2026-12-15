// Pure editing operations on a ladder program. Every function returns a new LadderSource.
import { boxRows, cellKey, emptyRung, linkKey, type Cell, type LadderSource, type Rung } from '../../../engine/ladder/model';
import { fbType } from '../../../engine/stdlib';

export type Sel = { rung: number; r: number; c: number };

const clone = (p: LadderSource): LadderSource => JSON.parse(JSON.stringify(p));

/** The anchor of the box covering (r, c), if any. */
export function boxAt(rung: Rung, r: number, c: number): { r: number; cell: Extract<Cell, { t: 'fb' }> } | null {
  for (let rr = r; rr >= 0; rr--) {
    const cell = rung.cells[cellKey(rr, c)];
    if (cell?.t === 'fb') return rr + boxRows(cell.fbType) > r ? { r: rr, cell } : null;
    if (cell) return null;
  }
  return null;
}

const PREFIX: Record<string, string> = { TON: 'T', TOF: 'T', TP: 'T', CTU: 'C', CTD: 'C', CTUD: 'C', R_TRIG: 'RT', F_TRIG: 'FT', SR: 'L', RS: 'L' };

export function nextInstanceName(p: LadderSource, type: string, taken: string[] = []) {
  const used = new Set([...p.vars.map((v) => v.name.toUpperCase()), ...taken.map((t) => t.toUpperCase())]);
  const pre = PREFIX[type] ?? 'FB';
  for (let i = 1; ; i++) if (!used.has(`${pre}${i}`)) return `${pre}${i}`;
}

/** Puts an element in a cell. Boxes grow the rung if needed and declare their instance. Returns null with a reason if it cannot. */
export function place(p: LadderSource, s: Sel, cell: Cell | null, taken: string[] = []): { prog: LadderSource; error?: string } {
  const q = clone(p);
  const rung = q.rungs[s.rung];
  const cover = boxAt(rung, s.r, s.c);
  if (cover && cover.r !== s.r) return { prog: p, error: 'That cell is inside a function block box. Select the box itself to change it.' };
  if (cell?.t === 'fb') {
    const n = boxRows(cell.fbType);
    for (let i = 1; i < n; i++) {
      if (s.r + i < rung.rows && rung.cells[cellKey(s.r + i, s.c)]) return { prog: p, error: `A ${cell.fbType} box needs ${n} free cells going down; clear the cells below first.` };
    }
    while (rung.rows < s.r + n) rung.rows++;
    const box = cell;
    const inst = box.inst.toUpperCase();
    if (!inst || !q.vars.some((v) => v.name.toUpperCase() === inst && v.type.toUpperCase() === box.fbType)) {
      const name = inst && !q.vars.some((v) => v.name.toUpperCase() === inst) ? box.inst : nextInstanceName(q, box.fbType, taken);
      cell = { ...box, inst: name };
      q.vars.push({ name, type: box.fbType });
    }
  }
  const k = cellKey(s.r, s.c);
  if (cell) rung.cells[k] = cell;
  else delete rung.cells[k];
  if (cell?.t === 'coil') autoWire(rung, s.r, s.c);
  return { prog: q };
}

/** Fills empty cells to the left of (r, c) with wire, up to the previous element or the rail. */
function autoWire(rung: Rung, r: number, c: number) {
  for (let cc = c - 1; cc >= 0; cc--) {
    if (rung.cells[cellKey(r, cc)] || boxAt(rung, r, cc)) break;
    if (rung.links.includes(linkKey(r, cc + 1)) || (r > 0 && rung.links.includes(linkKey(r - 1, cc + 1)))) break;
    rung.cells[cellKey(r, cc)] = { t: 'wire' };
  }
}

/** Toggles a vertical link from row r to the row above, at the left (edge='left') or right edge of column c. */
export function toggleLink(p: LadderSource, s: Sel, edge: 'left' | 'right'): { prog: LadderSource; error?: string } {
  if (s.r === 0) return { prog: p, error: 'A branch joins a row to the row above it: select a cell in the second row or lower.' };
  const q = clone(p);
  const rung = q.rungs[s.rung];
  const k = linkKey(s.r - 1, edge === 'left' ? s.c : s.c + 1);
  rung.links = rung.links.includes(k) ? rung.links.filter((l) => l !== k) : [...rung.links, k];
  return { prog: q };
}

export function insertRow(p: LadderSource, s: Sel): LadderSource {
  const q = clone(p);
  const rung = q.rungs[s.rung];
  const cells: Record<string, Cell> = {};
  for (const [k, v] of Object.entries(rung.cells)) {
    const [r, c] = k.split(',').map(Number);
    cells[cellKey(r > s.r ? r + 1 : r, c)] = v;
  }
  rung.cells = cells;
  rung.links = rung.links.map((l) => {
    const [r, b] = l.split(',').map(Number);
    return linkKey(r > s.r ? r + 1 : r, b);
  });
  rung.rows++;
  return q;
}

export function removeRow(p: LadderSource, s: Sel): { prog: LadderSource; error?: string } {
  const rung = p.rungs[s.rung];
  if (rung.rows <= 1) return { prog: p, error: 'A rung needs at least one row. Delete the rung instead.' };
  for (let c = 0; c < rung.cols; c++) if (rung.cells[cellKey(s.r, c)] || boxAt(rung, s.r, c)) return { prog: p, error: 'Clear this row before removing it.' };
  const q = clone(p);
  const R = q.rungs[s.rung];
  const cells: Record<string, Cell> = {};
  for (const [k, v] of Object.entries(R.cells)) {
    const [r, c] = k.split(',').map(Number);
    cells[cellKey(r > s.r ? r - 1 : r, c)] = v;
  }
  R.cells = cells;
  R.links = R.links
    .map((l) => l.split(',').map(Number))
    .filter(([r]) => r !== s.r && r !== s.r - 1)
    .map(([r, b]) => linkKey(r > s.r ? r - 1 : r, b));
  R.rows--;
  return { prog: q };
}

export function setCols(p: LadderSource, rungIdx: number, cols: number): { prog: LadderSource; error?: string } {
  const rung = p.rungs[rungIdx];
  if (cols < 1 || cols > 14) return { prog: p, error: 'A rung has between 1 and 14 columns.' };
  for (const k of Object.keys(rung.cells)) if (Number(k.split(',')[1]) >= cols) return { prog: p, error: 'Clear the last column before removing it.' };
  const q = clone(p);
  q.rungs[rungIdx].cols = cols;
  q.rungs[rungIdx].links = q.rungs[rungIdx].links.filter((l) => Number(l.split(',')[1]) <= cols);
  return { prog: q };
}

export function addRung(p: LadderSource, after: number, minCols = 6): LadderSource {
  const q = clone(p);
  const cols = Math.max(minCols, ...q.rungs.map((r) => r.cols));
  q.rungs.splice(after + 1, 0, emptyRung(1, cols));
  return q;
}

export function removeRung(p: LadderSource, idx: number): LadderSource {
  const q = clone(p);
  q.rungs.splice(idx, 1);
  if (!q.rungs.length) q.rungs.push(emptyRung(1, 6));
  return q;
}

export function moveRung(p: LadderSource, idx: number, dir: -1 | 1): LadderSource {
  const j = idx + dir;
  if (j < 0 || j >= p.rungs.length) return p;
  const q = clone(p);
  [q.rungs[idx], q.rungs[j]] = [q.rungs[j], q.rungs[idx]];
  return q;
}

export function setComment(p: LadderSource, idx: number, comment: string): LadderSource {
  const q = clone(p);
  q.rungs[idx].comment = comment || undefined;
  return q;
}

/** Template elements created by palette buttons and keys. */
export const TEMPLATES: { id: string; key: string; label: string; title: string; make: () => Cell }[] = [
  { id: 'no', key: 'c', label: '┤ ├', title: 'Normally open contact: passes power while its tag is TRUE', make: () => ({ t: 'contact', kind: 'NO', tag: '' }) },
  { id: 'nc', key: '/', label: '┤/├', title: 'Normally closed contact: passes power while its tag is FALSE', make: () => ({ t: 'contact', kind: 'NC', tag: '' }) },
  { id: 'p', key: 'p', label: '┤P├', title: 'Rising-edge contact: passes power for one scan when its tag turns TRUE', make: () => ({ t: 'contact', kind: 'P', tag: '' }) },
  { id: 'coil', key: 'o', label: '( )', title: 'Coil: writes the power it receives to its tag', make: () => ({ t: 'coil', kind: 'normal', tag: '' }) },
  { id: 'set', key: 's', label: '(S)', title: 'Set coil: makes its tag TRUE when powered, and leaves it', make: () => ({ t: 'coil', kind: 'set', tag: '' }) },
  { id: 'reset', key: 'r', label: '(R)', title: 'Reset coil: makes its tag FALSE when powered', make: () => ({ t: 'coil', kind: 'reset', tag: '' }) },
  { id: 'wire', key: 'w', label: '───', title: 'Wire: connects across an empty cell', make: () => ({ t: 'wire' }) },
  { id: 'cmp', key: 'k', label: 'a>b', title: 'Compare contact: passes power while the comparison is true', make: () => ({ t: 'cmp', op: '>', a: '', b: '' }) },
  { id: 'move', key: 'm', label: 'MOVE', title: 'MOVE / math box: when powered, writes a value or a result to a tag', make: () => ({ t: 'op', op: 'MOVE', a: '', out: '' }) },
  { id: 'ton', key: 't', label: 'TON', title: 'Timer box (TON, TOF, TP)', make: () => ({ t: 'fb', fbType: 'TON', inst: '', params: { PT: 'T#1s' } }) },
  { id: 'ctu', key: 'u', label: 'CTU', title: 'Counter box (CTU, CTD, CTUD)', make: () => ({ t: 'fb', fbType: 'CTU', inst: '', params: { PV: '5' } }) },
];

export const FB_CHOICES = ['TON', 'TOF', 'TP', 'CTU', 'CTD', 'CTUD', 'R_TRIG', 'F_TRIG', 'SR', 'RS'];

/** Default parameter bindings when switching a box to another type. */
export function defaultParams(type: string): Record<string, string> {
  const fb = fbType(type)!;
  const out: Record<string, string> = {};
  for (const p of fb.inputs) if (p.type === 'TIME') out[p.name] = 'T#1s';
  else if (p.type === 'INT') out[p.name] = '5';
  return out;
}
