// The scan cycle: field inputs → input image → program → output image → field outputs.
import type { ScanStep } from '../../../content/types';
import { formatValue, type Value } from '../../../engine/types';

const W = 900;
const ROW = 38;

function val(v: Value | undefined) {
  return v === undefined ? '—' : typeof v === 'boolean' ? (v ? '1' : '0') : formatValue(v);
}

export function ScanView({ inputs, outputs, step }: { inputs: string[]; outputs: string[]; step: ScanStep }) {
  // the program box needs room for every line of code (about 18 px each)
  const progLines = (step.program ?? '').split('\n').length;
  const n = Math.max(inputs.length, outputs.length, 3, Math.ceil((progLines * 18 + 50) / ROW));
  const top = 70;
  const H = top + n * ROW + 70;
  const ph = step.phase;
  const hl = new Set(step.hl ?? []);
  const yOf = (k: number) => top + 28 + k * ROW;

  const cell = (x: number, y: number, w: number, name: string, v: Value | undefined, opts: { stale?: boolean; active?: boolean }) => (
    <g key={`${x}-${name}`}>
      <rect x={x} y={y - 15} width={w} height={28} rx={6} className={`sc-cell ${opts.active ? 'active' : ''} ${hl.has(name) ? 'hl' : ''}`} />
      <text x={x + 10} y={y + 4} className="sc-name">
        {name}
      </text>
      <text x={x + w - 10} y={y + 4} textAnchor="end" className={`sc-val ${v === true || (typeof v === 'number' && v !== 0) ? 'on' : ''} ${opts.stale ? 'stale' : ''}`}>
        {val(v)}
      </text>
    </g>
  );

  const phases: { id: ScanStep['phase']; label: string; x: number }[] = [
    { id: 'read', label: '1  READ inputs', x: 250 },
    { id: 'execute', label: '2  EXECUTE program', x: 450 },
    { id: 'write', label: '3  WRITE outputs', x: 650 },
  ];

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="sc-svg">
      {/* phase banner */}
      {phases.map((p) => (
        <g key={p.id}>
          <rect x={p.x - 90} y={8} width={180} height={34} rx={17} className={`sc-phase ${ph === p.id ? 'on' : ''}`} />
          <text x={p.x} y={30} textAnchor="middle" className={`sc-phase-t ${ph === p.id ? 'on' : ''}`}>
            {p.label}
          </text>
        </g>
      ))}
      <path d={`M 340 25 L 358 25 M 540 25 L 558 25`} className="sc-arrow-s" />
      <path d={`M 740 25 L 884 25 Q 894 25 894 35 L 894 ${H - 28} Q 894 ${H - 18} 884 ${H - 18} L 16 ${H - 18} Q 6 ${H - 18} 6 ${H - 28} L 6 35 Q 6 25 16 25 L 160 25`} className="sc-loop" fill="none" />
      <text x={450} y={H - 24} textAnchor="middle" className="sc-sub">
        …and again, every scan, forever
      </text>

      {/* columns */}
      <text x={20} y={top + 4} className="sc-head">
        Field inputs
      </text>
      <rect x={210} y={top - 14} width={480} height={n * ROW + 40} rx={12} className="sc-plc" />
      <text x={450} y={top + 4} textAnchor="middle" className="sc-head">
        PLC memory
      </text>
      <text x={230} y={top + 4} className="sc-sub">
        input image
      </text>
      <text x={670} y={top + 4} textAnchor="end" className="sc-sub">
        output image
      </text>
      <text x={880} y={top + 4} textAnchor="end" className="sc-head">
        Field outputs
      </text>

      {inputs.map((name, k) => {
        const y = yOf(k);
        const stale = step.field[name] !== step.image[name];
        return (
          <g key={name}>
            {cell(20, y, 150, name, step.field[name], {})}
            <line x1={172} y1={y} x2={222} y2={y} className={`sc-flow ${ph === 'read' ? 'on' : ''}`} markerEnd="url(#sc-arrow)" />
            {cell(226, y, 130, name, step.image[name], { stale, active: ph === 'read' })}
          </g>
        );
      })}
      {outputs.map((name, k) => {
        const y = yOf(k);
        const stale = step.field[name] !== step.image[name];
        return (
          <g key={name}>
            {cell(544, y, 130, name, step.image[name], { active: ph === 'execute' })}
            <line x1={676} y1={y} x2={726} y2={y} className={`sc-flow ${ph === 'write' ? 'on' : ''}`} markerEnd="url(#sc-arrow)" />
            {cell(730, y, 150, name, step.field[name], { stale })}
          </g>
        );
      })}

      {/* program */}
      <rect x={372} y={top + 14} width={156} height={n * ROW - 4} rx={8} className={`sc-prog ${ph === 'execute' ? 'on' : ''}`} />
      <text x={450} y={top + 36} textAnchor="middle" className="sc-sub">
        program
      </text>
      <foreignObject x={378} y={top + 44} width={144} height={Math.max(40, n * ROW - 44)}>
        <div className="sc-code">{step.program ?? ''}</div>
      </foreignObject>
      <defs>
        <marker id="sc-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto">
          <path d="M 0 0 L 10 5 L 0 10 z" fill="currentColor" />
        </marker>
      </defs>
    </svg>
  );
}
