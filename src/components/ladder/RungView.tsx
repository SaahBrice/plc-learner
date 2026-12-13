// Draws one rung as SVG. Pure rendering: power flow comes from the compiled program's trace,
// live values from read(). Flat drawing: strokes and fills only.
import type { RungTrace } from '../../../engine/ladder/compile';
import { boxRows, cellKey, linkKey, type Cell, type Rung } from '../../../engine/ladder/model';
import { fbType } from '../../../engine/stdlib';
import { formatValue, type Value } from '../../../engine/types';

export const W = 124; // cell width
export const H = 86; // row height
export const RAIL = 16; // left rail x
const ON = 'var(--power)';
const OFF = 'var(--wire)';

export const X = (b: number) => RAIL + b * W;
export const Y = (r: number) => r * H + H / 2 + 6;
export const rungWidth = (rung: Rung) => X(rung.cols) + RAIL;
export const rungHeight = (rung: Rung) => rung.rows * H + 12;

export interface Live {
  trace?: RungTrace;
  read: (ref: string) => Value | undefined;
}

interface Props {
  rung: Rung;
  live?: Live;
  selected?: { r: number; c: number } | null;
  errorCell?: { r?: number; c?: number } | null;
  editing?: boolean;
  onCell?: (r: number, c: number) => void;
  /** draw power flow only, without TRUE/FALSE labels (relay schematics) */
  hideValues?: boolean;
}

const short = (s: string, n = 12) => (s.length > n ? s.slice(0, n - 1) + '…' : s);

export function RungView({ rung, live, selected, errorCell, editing, onCell, hideValues }: Props) {
  const tr = live?.trace;
  const pin = (b: number, r: number) => !!tr?.post[b]?.[r]; // power entering column b
  const pout = (b: number, r: number) => !!tr?.pre[b]?.[r]; // power produced by column b-1
  const wcol = (on: boolean) => (on ? ON : OFF);
  const els: JSX.Element[] = [];
  const top: JSX.Element[] = [];

  const covered = new Set<string>();
  for (let r = 0; r < rung.rows; r++)
    for (let c = 0; c < rung.cols; c++) {
      const cell = rung.cells[cellKey(r, c)];
      if (cell?.t === 'fb') for (let i = 1; i < boxRows(cell.fbType); i++) covered.add(cellKey(r + i, c));
    }

  for (let r = 0; r < rung.rows; r++)
    for (let c = 0; c < rung.cols; c++) {
      const k = cellKey(r, c);
      const cell = rung.cells[k];
      if (!cell) {
        if (editing && !covered.has(k)) els.push(<circle key={`d${k}`} cx={X(c) + W / 2} cy={Y(r)} r={2} className="ld-dot" />);
        continue;
      }
      els.push(<g key={k}>{drawCell(cell, r, c)}</g>);
    }

  function drawCell(cell: Cell, r: number, c: number) {
    const x0 = X(c);
    const x1 = X(c + 1);
    const cx = x0 + W / 2;
    const y = Y(r);
    const inP = pin(c, r);
    const outP = pout(c + 1, r);
    const stubs = (half: number) => (
      <>
        <line x1={x0} y1={y} x2={cx - half} y2={y} stroke={wcol(inP)} className="ld-wire" />
        <line x1={cx + half} y1={y} x2={x1} y2={y} stroke={wcol(outP)} className="ld-wire" />
      </>
    );
    const label = (text: string, yy = y - 26) => (
      <text x={cx} y={yy} className="ld-tag" textAnchor="middle">
        {short(text, 14)}
      </text>
    );

    switch (cell.t) {
      case 'wire':
        return <line x1={x0} y1={y} x2={x1} y2={y} stroke={wcol(inP)} className="ld-wire" />;
      case 'contact': {
        const v = live?.read(cell.tag);
        const closed = live && v !== undefined ? (cell.kind === 'NC' ? !v : !!v) : false;
        return (
          <>
            {stubs(11)}
            <rect x={cx - 11} y={y - 16} width={22} height={32} className={closed ? 'ld-closed' : 'ld-open'} />
            <line x1={cx - 11} y1={y - 17} x2={cx - 11} y2={y + 17} className="ld-plate" />
            <line x1={cx + 11} y1={y - 17} x2={cx + 11} y2={y + 17} className="ld-plate" />
            {cell.kind === 'NC' && <line x1={cx - 15} y1={y + 15} x2={cx + 15} y2={y - 15} className="ld-plate thin" />}
            {(cell.kind === 'P' || cell.kind === 'N') && (
              <text x={cx} y={y + 6} textAnchor="middle" className="ld-letter">
                {cell.kind}
              </text>
            )}
            {label(cell.tag || '???')}
            {live && !hideValues && v !== undefined && (
              <text x={cx} y={y + 34} textAnchor="middle" className={`ld-val ${v ? 'on' : ''}`}>
                {formatValue(v)}
              </text>
            )}
          </>
        );
      }
      case 'coil': {
        const v = live?.read(cell.tag);
        const letter = { normal: '', negated: '/', set: 'S', reset: 'R', P: 'P', N: 'N' }[cell.kind];
        return (
          <>
            {stubs(15)}
            <circle cx={cx} cy={y} r={15} className={live && v ? 'ld-coil-on' : 'ld-coil-off'} />
            <path d={`M ${cx - 8} ${y - 16} A 20 20 0 0 0 ${cx - 8} ${y + 16}`} className="ld-plate" fill="none" />
            <path d={`M ${cx + 8} ${y - 16} A 20 20 0 0 1 ${cx + 8} ${y + 16}`} className="ld-plate" fill="none" />
            {letter && (
              <text x={cx} y={y + 6} textAnchor="middle" className="ld-letter">
                {letter}
              </text>
            )}
            {label(cell.tag || '???')}
            {live && !hideValues && v !== undefined && (
              <text x={cx} y={y + 34} textAnchor="middle" className={`ld-val ${v ? 'on' : ''}`}>
                {formatValue(v)}
              </text>
            )}
          </>
        );
      }
      case 'cmp': {
        const a = live?.read(cell.a);
        const b = live?.read(cell.b);
        return (
          <>
            {stubs(48)}
            <rect x={cx - 48} y={y - 16} width={96} height={32} rx={4} className={outP ? 'ld-box on' : 'ld-box'} />
            <text x={cx} y={y + 6} textAnchor="middle" className="ld-boxtext">
              {short(`${cell.a} ${cell.op} ${cell.b}`, 14)}
            </text>
            {live && !hideValues && (a !== undefined || b !== undefined) && (
              <text x={cx} y={y + 34} textAnchor="middle" className="ld-val">
                {short(`${a !== undefined ? formatValue(a) : cell.a} ${cell.op} ${b !== undefined ? formatValue(b) : cell.b}`, 18)}
              </text>
            )}
          </>
        );
      }
      case 'op': {
        const expr = cell.op === 'MOVE' ? `${cell.a} → ${cell.out}` : `${cell.a} ${{ ADD: '+', SUB: '−', MUL: '×', DIV: '÷' }[cell.op]} ${cell.b ?? '?'}`;
        const out = live?.read(cell.out);
        return (
          <>
            {stubs(48)}
            <rect x={cx - 48} y={y - 22} width={96} height={44} rx={4} className={outP ? 'ld-box on' : 'ld-box'} />
            <text x={cx} y={y - 6} textAnchor="middle" className="ld-boxhead">
              {cell.op}
            </text>
            <text x={cx} y={y + 13} textAnchor="middle" className="ld-boxtext small">
              {short(expr, 15)}
            </text>
            {cell.op !== 'MOVE' && label(`→ ${cell.out}`, y - 30)}
            {live && !hideValues && out !== undefined && (
              <text x={cx} y={y + 36} textAnchor="middle" className="ld-val">
                {short(`${cell.out} = ${formatValue(out)}`, 18)}
              </text>
            )}
          </>
        );
      }
      case 'fb': {
        const fb = fbType(cell.fbType);
        if (!fb) return null;
        const n = boxRows(cell.fbType);
        const bx0 = x0 + 16;
        const bx1 = x1 - 16;
        const by0 = y - 24;
        const by1 = Y(r + n - 1) + 24;
        const parts: JSX.Element[] = [];
        fb.inputs.forEach((p, i) => {
          const yy = Y(r + i);
          const bound = cell.params[p.name];
          const powered = p.type === 'BOOL' && !bound;
          parts.push(<line key={`i${i}`} x1={x0} y1={yy} x2={bx0} y2={yy} stroke={powered ? wcol(pin(c, r + i)) : OFF} className="ld-wire" />);
          parts.push(
            <text key={`il${i}`} x={bx0 + 6} y={yy + 5} className="ld-pin">
              {p.name}
            </text>,
          );
          if (bound)
            parts.push(
              <text key={`ib${i}`} x={bx0 + 6} y={yy + 20} className="ld-pinval">
                {short(bound, 10)}
              </text>,
            );
        });
        fb.outputs.forEach((p, j) => {
          const yy = Y(r + j);
          const bound = cell.params[p.name]?.startsWith('=>') ? cell.params[p.name].slice(2) : undefined;
          if (p.type === 'BOOL') parts.push(<line key={`o${j}`} x1={bx1} y1={yy} x2={x1} y2={yy} stroke={wcol(pout(c + 1, r + j))} className="ld-wire" />);
          parts.push(
            <text key={`ol${j}`} x={bx1 - 6} y={yy + 5} textAnchor="end" className="ld-pin">
              {p.name}
            </text>,
          );
          const v = live?.read(`${cell.inst}.${p.name}`);
          const shown = live && v !== undefined ? formatValue(v, p.type) : bound ? `→${bound}` : undefined;
          if (shown && p.type !== 'BOOL')
            parts.push(
              <text key={`ov${j}`} x={bx1 - 6} y={yy + 20} textAnchor="end" className={live ? 'ld-pinval live' : 'ld-pinval'}>
                {short(shown, 11)}
              </text>,
            );
        });
        const q = live?.read(`${cell.inst}.${fb.outputs[0].name}`);
        return (
          <>
            <rect x={bx0} y={by0} width={bx1 - bx0} height={by1 - by0} rx={5} className={live && q ? 'ld-box on' : 'ld-box'} />
            <text x={(bx0 + bx1) / 2} y={by0 + 17} textAnchor="middle" className="ld-boxhead">
              {fb.name}
            </text>
            <text x={(bx0 + bx1) / 2} y={by0 - 7} textAnchor="middle" className="ld-tag">
              {short(cell.inst, 12)}
            </text>
            {parts}
          </>
        );
      }
    }
  }

  // vertical links
  for (const l of rung.links) {
    const [r, b] = l.split(',').map(Number);
    if (r + 1 >= rung.rows) continue;
    top.push(<line key={`l${l}`} x1={X(b)} y1={Y(r)} x2={X(b)} y2={Y(r + 1)} stroke={wcol(pin(b, r))} className="ld-wire" />);
  }

  const width = rungWidth(rung);
  const height = rungHeight(rung);
  return (
    <svg width={width} height={height} className="ld-svg" role="img">
      {selected && (
        <rect x={X(selected.c) + 2} y={selected.r * H + 4} width={W - 4} height={H - 4} rx={8} className="ld-sel" />
      )}
      {errorCell && errorCell.r !== undefined && errorCell.c !== undefined && (
        <rect x={X(errorCell.c) + 2} y={errorCell.r * H + 4} width={W - 4} height={H - 4} rx={8} className="ld-err" />
      )}
      {/* rails */}
      <line x1={RAIL} y1={4} x2={RAIL} y2={height - 4} className={live ? 'ld-rail on' : 'ld-rail'} />
      <line x1={X(rung.cols)} y1={4} x2={X(rung.cols)} y2={height - 4} className="ld-rail right" />
      {els}
      {top}
      {onCell &&
        Array.from({ length: rung.rows }, (_, r) =>
          Array.from({ length: rung.cols }, (_, c) => (
            <rect
              key={`h${r},${c}`}
              x={X(c)}
              y={r * H + 2}
              width={W}
              height={H}
              className="ld-hit"
              onMouseDown={(e) => {
                e.preventDefault();
                onCell(r, c);
              }}
            />
          )),
        )}
    </svg>
  );
}

export { linkKey };
