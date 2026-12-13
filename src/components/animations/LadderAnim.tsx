// A ladder (or relay schematic) animation: each step sets inputs and runs scans; power flow is drawn.
import { useMemo } from 'react';
import { ladderSnapshots } from '../../../content/animSim';
import type { LadderStep } from '../../../content/types';
import { formatValue, type Value, type VarDecl } from '../../../engine/types';
import { RungView } from '../ladder/RungView';

interface Props {
  text: string;
  vars?: VarDecl[];
  steps: LadderStep[];
  i: number;
  schematic?: boolean;
  io?: { name: string; dir: 'in' | 'out' }[];
}

export function LadderAnim({ text, vars = [], steps, i, schematic, io }: Props) {
  const data = useMemo(() => ladderSnapshots(text, vars, steps, schematic), [text, vars, steps, schematic]);
  const snap = data.snaps[i];
  const read = (r: string): Value | undefined => {
    if (snap.values.has(r)) return snap.values.get(r);
    return undefined;
  };
  const strip = io ?? data.names.map((n) => ({ name: n, dir: 'in' as const }));
  const step = steps[i];
  return (
    <div className={`la ${schematic ? 'schematic' : ''}`}>
      {schematic && (
        <div className="la-rails">
          <span className="la-rail plus">+24 V</span>
          <span className="la-rail minus">0 V</span>
        </div>
      )}
      <div className="la-rungs">
        {data.rungs.map((r, k) => (
          <div key={k} className={`la-rung ${step.rung === k ? 'active' : ''}`}>
            {!schematic && <span className="ld-rung-no">{k + 1}</span>}
            <div className="ld-scroll">
              <RungView rung={r} live={{ trace: snap.traces[k], read }} hideValues={schematic} />
            </div>
          </div>
        ))}
      </div>
      <div className="la-io">
        {strip.map((s) => {
          const v = read(s.name);
          return (
            <span key={s.name} className={`la-chip ${v ? 'on' : ''} ${step.set && s.name in step.set ? 'changed' : ''}`}>
              {s.name} <b>{v === undefined ? '?' : typeof v === 'boolean' ? (v ? '1' : '0') : formatValue(v)}</b>
            </span>
          );
        })}
      </div>
    </div>
  );
}
