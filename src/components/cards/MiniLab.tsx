import {RoutePanel} from './RoutePanel';
// A compact lab for lesson cards: program (ladder or ST) beside the plant, with run controls and a timing diagram.
import { WorkshopPanel } from './WorkshopPanel';
import type { Palette } from '../../../content/stage2/pilotLedger';
import { useMemo, useState, type ReactNode } from 'react';
import type { CompiledLadder } from '../../../engine/ladder/compile';
import type { ProgramSource } from '../../../engine/program';
import { PLANTS } from '../../../plants';
import { CodeBlock } from '../../lib/highlight';
import { useSim } from '../../lib/sim';
import { useCompiled } from '../../lib/useCompiled';
import { LadderEditor } from '../ladder/LadderEditor';
import { FaultPanel, PlantView } from '../plant/PlantView';
import { STEditor } from '../st/STEditor';
import { TimingDiagram } from '../timing/TimingDiagram';

interface Props {
  plantId: string;
  palette?: Palette;
  value: ProgramSource;
  onChange?: (v: ProgramSource) => void;
  show?: string[];
  faults?: boolean;
  /** extra buttons placed after the run controls (e.g. Submit) */
  actions?: ReactNode;
  /** hidden plant faults present from the start */
  inject?: Record<string, boolean>;
}

export function MiniLab({ palette, plantId, value, onChange, show, faults, actions, inject }: Props) {
  const plantDef = PLANTS[plantId];
  const compiled = useCompiled(value, plantDef, onChange ? 350 : 0);
  const record = useMemo(() => (show ?? []).filter((s) => !plantDef.io.some((p) => p.name === s)), [show, plantDef]);
  const sim = useSim(compiled.program, plantDef, { windowMs: 15000, record, inject });
  const rt = sim.rt;
  const [showTiming, setShowTiming] = useState(() => !palette && !location.pathname.includes("/lesson/s1."));
  const globals = plantDef.io.map((p) => ({ name: p.name, type: p.type, dir: p.dir, address: p.address, desc: p.desc }));
  const signals = show ?? plantDef.io.map((p) => p.name);
  // read-only code with long lines would be clipped beside the plant: put the plant underneath
  const stacked = !palette && ( !!plantDef.diagram || (!onChange && value.lang === 'st' && Math.max(...value.code.split('\n').map((l) => l.length)) > 52));
  const live =
    value.lang === 'ladder' && rt && (!palette || rt.time > 0) && compiled.program?.lang === 'ladder' && !compiled.stale
      ? { traces: (compiled.program as CompiledLadder).lastTrace, read: (r: string) => rt.read(r) }
      : undefined;

  return (
    <div className="minilab">
      <div className={`minilab-grid ${stacked ? 'stacked' : ''} ${!palette && plantDef.diagram ? 'wired' : ''}`}>
        <div className="minilab-prog">
          {value.lang === 'ladder' ? (
            <LadderEditor
              value={value.ladder}
              palette={palette}
              onChange={onChange ? (l) => onChange({ lang: 'ladder', ladder: l }) : undefined}
              readOnly={!onChange}
              globals={globals}
              live={live}
              error={compiled.error && compiled.error.rung !== undefined ? { rung: compiled.error.rung, row: compiled.error.row, col: compiled.error.cell, message: compiled.error.message } : null}
              warnings={compiled.warnings}
            />
          ) : onChange ? (
            <STEditor
              value={value.code}
              onChange={(code) => onChange({ lang: 'st', code })}
              onRun={sim.run}
              diags={compiled.error?.line ? [{ line: compiled.error.line, col: compiled.error.col, message: compiled.error.message }] : []}
              height={Math.min(Math.max(value.code.split('\n').length + 2, 8) * 23 + 24, 460)}
            />
          ) : (
            <CodeBlock code={value.code} />
          )}
          {compiled.error && (
            <div className="minilab-error">
              {value.lang === 'st' && compiled.error.line ? `Line ${compiled.error.line}: ` : compiled.error.rung !== undefined && compiled.error.rung >= 0 ? `Rung ${compiled.error.rung + 1}: ` : ''}
              {compiled.error.message}
            </div>
          )}
          {rt?.fault && <div className="minilab-error">PLC stopped: {rt.fault.message}</div>}
        </div>
        <div className="minilab-plant">
          {Array.isArray(palette) ? <RoutePanel sim={sim} tools={palette} faults={faults}/> : palette ? <WorkshopPanel sim={sim} names={signals} palette={palette} /> : <PlantView plant={sim.plant} onOperate={sim.operate} />}
          {!palette && faults && <FaultPanel plant={sim.plant} onFault={sim.setFault} />}
        </div>
      </div>
      <div className="minilab-bar">
        {sim.running ? (
          <button className="btn" onClick={sim.pause}>
            ❚❚ Pause
          </button>
        ) : (
          <button className="btn run" onClick={sim.run} disabled={!rt || !!rt.fault}>
            ▶ Run
          </button>
        )}
        <button className="btn ghost" onClick={sim.stepScan} disabled={!rt || !!rt.fault} title="One scan">
          Step
        </button>
        <button className="btn ghost" onClick={sim.reset} title="Reset the plant and the PLC">
          Reset
        </button>
        <span className="mono muted">t = {palette ? (rt?.time ?? 0) + ' ms' : ((rt?.time ?? 0) / 1000).toFixed(1) + ' s'}</span>
        <span className="spacer" />
        {actions}
      </div>
      {rt && rt.time > 0 && (
        <div className="minilab-timing">
          <button className="minilab-toggle" onClick={() => setShowTiming(!showTiming)}>
            {showTiming ? '▾' : '▸'} Timing diagram
          </button>
          {showTiming && <TimingDiagram trace={rt.trace.toJSON()} signals={signals} from={Math.max(0, rt.time - 15000)} to={Math.max(rt.time, 15000)} width={1000} now={rt.time} />}
        </div>
      )}
    </div>
  );
}
