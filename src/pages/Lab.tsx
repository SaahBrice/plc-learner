// The Lab: pick a plant, write ladder or ST, run it against the simulated machine, step scan by scan,
// force signals, inject faults and watch everything on a timing diagram.
import { useEffect, useMemo, useState } from 'react';
import type { CompiledLadder } from '../../engine/ladder/compile';
import { emptyRung, type LadderSource } from '../../engine/ladder/model';
import type { ProgramSource } from '../../engine/program';
import { fbFields, type FbInstance } from '../../engine/stdlib';
import { formatValue, PHASES, type Value } from '../../engine/types';
import { PLANTS } from '../../plants';
import { LadderEditor } from '../components/ladder/LadderEditor';
import { FaultPanel, IoTable, PlantView } from '../components/plant/PlantView';
import { STEditor } from '../components/st/STEditor';
import { TimingDiagram } from '../components/timing/TimingDiagram';
import { useSim } from '../lib/sim';
import { useCompiled } from '../lib/useCompiled';

type Lang = 'ladder' | 'st';

const stTemplate = (plantId: string) => {
  const io = PLANTS[plantId].io;
  const w = Math.max(...io.map((p) => p.name.length));
  return `(* ${PLANTS[plantId].title}: the plant's I/O tags are already declared:
${io.map((p) => `   ${p.name.padEnd(w)}  ${p.address.padEnd(7)} ${p.dir === 'in' ? 'in ' : 'out'}  ${p.desc}`).join('\n')}
*)
VAR
END_VAR

`;
};

const load = <T,>(key: string, fallback: T): T => {
  try {
    const v = localStorage.getItem(key);
    return v ? (JSON.parse(v) as T) : fallback;
  } catch {
    return fallback;
  }
};

export function Lab() {
  const [plantId, setPlantId] = useState<string>(() => load('lab.plant', 'motorStarter'));
  const [lang, setLang] = useState<Lang>(() => load('lab.lang', 'ladder'));
  const [ladder, setLadder] = useState<LadderSource>(() => load(`lab.ladder.${plantId}`, { vars: [], rungs: [emptyRung(1, 6)] }));
  const [st, setSt] = useState<string>(() => load(`lab.st.${plantId}`, stTemplate(plantId)));
  const [plotted, setPlotted] = useState<string[]>([]);
  const [tab, setTab] = useState<'io' | 'watch'>('io');
  const plantDef = PLANTS[plantId];

  // per-plant programs persist in the browser
  useEffect(() => localStorage.setItem('lab.plant', JSON.stringify(plantId)), [plantId]);
  useEffect(() => localStorage.setItem('lab.lang', JSON.stringify(lang)), [lang]);
  useEffect(() => localStorage.setItem(`lab.ladder.${plantId}`, JSON.stringify(ladder)), [ladder, plantId]);
  useEffect(() => localStorage.setItem(`lab.st.${plantId}`, JSON.stringify(st)), [st, plantId]);

  const switchPlant = (id: string) => {
    setPlantId(id);
    setLadder(load(`lab.ladder.${id}`, { vars: [], rungs: [emptyRung(1, 6)] }));
    setSt(load(`lab.st.${id}`, stTemplate(id)));
    setPlotted([]);
  };

  const src: ProgramSource = useMemo(() => (lang === 'st' ? { lang: 'st', code: st } : { lang: 'ladder', ladder }), [lang, st, ladder]);
  const compiled = useCompiled(src, plantDef);
  const sim = useSim(compiled.program, plantDef, { record: plotted });
  const rt = sim.rt;

  // keyboard: space = run/pause, s = step scan (when focus is not in an editor)
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (t.closest('.monaco-editor, input, select, textarea, .ld')) return;
      if (e.key === ' ') {
        e.preventDefault();
        sim.running ? sim.pause() : sim.run();
      }
    };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  });

  const globals = plantDef.io.map((p) => ({ name: p.name, type: p.type, dir: p.dir, address: p.address, desc: p.desc }));
  const progVars = rt ? rt.mem.slots().filter((s) => !s.io && !s.name.startsWith('%')) : [];
  const directAddrs = rt ? rt.mem.slots().filter((s) => !s.io && s.name.startsWith('%')) : [];
  const ladderLive = lang === 'ladder' && rt && compiled.program?.lang === 'ladder' && !compiled.stale
    ? { traces: (compiled.program as CompiledLadder).lastTrace, read: (r: string) => rt.read(r) }
    : undefined;
  const signals = [...plantDef.io.map((p) => p.name), ...plotted];
  const togglePlot = (name: string) => setPlotted((p) => (p.includes(name) ? p.filter((x) => x !== name) : [...p, name]));

  return (
    <div className="lab">
      <div className="lab-bar">
        <select className="lab-select" value={plantId} onChange={(e) => switchPlant(e.target.value)} title="Plant">
          {Object.values(PLANTS).map((p) => (
            <option key={p.id} value={p.id}>
              {p.title}
            </option>
          ))}
        </select>
        <div className="seg">
          <button className={lang === 'ladder' ? 'on' : ''} onClick={() => setLang('ladder')}>
            Ladder
          </button>
          <button className={lang === 'st' ? 'on' : ''} onClick={() => setLang('st')}>
            Structured Text
          </button>
        </div>
        <span className="spacer" />
        {sim.running ? (
          <button className="btn" onClick={sim.pause} title="Pause  [Space]">
            ❚❚ Pause
          </button>
        ) : (
          <button className="btn run" onClick={sim.run} disabled={!rt || !!rt.fault} title="Run  [Space]">
            ▶ Run
          </button>
        )}
        <button className="btn" onClick={sim.stepScan} disabled={!rt || !!rt.fault} title="Run exactly one scan, then stop">
          Step scan
        </button>
        <button className="btn" onClick={() => sim.stepPhase()} disabled={!rt || !!rt.fault} title="Run one phase of the scan cycle">
          Step phase
        </button>
        <div className="scan-phases" title="The phase that runs next">
          {PHASES.map((p) => (
            <span key={p} className={rt?.next === p && !sim.running ? 'on' : ''}>
              {p === 'read' ? 'Read inputs' : p === 'execute' ? 'Execute' : 'Write outputs'}
            </span>
          ))}
        </div>
        <select className="lab-select small" value={sim.speed} onChange={(e) => sim.setSpeed(Number(e.target.value))} title="Simulation speed">
          {[0.1, 0.25, 0.5, 1, 2, 4].map((s) => (
            <option key={s} value={s}>
              {s}×
            </option>
          ))}
        </select>
        <button className="btn ghost" onClick={sim.powerCycle} disabled={!rt} title="Switch the PLC off and on: RETAIN variables survive, the rest restart">
          Power cycle
        </button>
        <button className="btn ghost" onClick={sim.reset} title="Reset the plant and the PLC to their starting state">
          Reset
        </button>
      </div>

      <div className="lab-status">
        <span className="mono">t = {((rt?.time ?? 0) / 1000).toFixed(2)} s</span>
        <span className="mono">scan #{rt?.scanCount ?? 0}</span>
        <span className="mono">scan time {rt?.scanMs ?? 10} ms</span>
        {rt?.fault && (
          <span className="lab-fault">
            PLC STOPPED: {rt.fault.message} <button className="btn ghost small" onClick={sim.powerCycle}>Restart</button>
          </span>
        )}
        {compiled.error && (
          <span className="lab-error">
            {compiled.stale ? 'Not downloaded: ' : ''}
            {compiled.error.line && lang === 'st' ? `Line ${compiled.error.line}: ` : compiled.error.rung !== undefined && compiled.error.rung >= 0 ? `Rung ${compiled.error.rung + 1}: ` : ''}
            {compiled.error.message}
          </span>
        )}
      </div>

      <div className="lab-main">
        <div className="lab-editor">
          {lang === 'ladder' ? (
            <LadderEditor
              value={ladder}
              onChange={setLadder}
              globals={globals}
              live={ladderLive}
              error={compiled.error && compiled.error.rung !== undefined ? { rung: compiled.error.rung, row: compiled.error.row, col: compiled.error.cell, message: compiled.error.message } : null}
              warnings={compiled.warnings}
            />
          ) : (
            <STEditor
              value={st}
              onChange={setSt}
              height={560}
              diags={compiled.error?.line ? [{ line: compiled.error.line, col: compiled.error.col, message: compiled.error.message }] : []}
              onRun={sim.run}
            />
          )}
          {lang === 'ladder' && <TagTable value={ladder} onChange={setLadder} />}
        </div>
        <div className="lab-plant">
          <PlantView plant={sim.plant} onOperate={sim.operate} />
          <FaultPanel plant={sim.plant} onFault={sim.setFault} />
          <div className="tabs">
            <button className={tab === 'io' ? 'on' : ''} onClick={() => setTab('io')}>
              Plant I/O
            </button>
            <button className={tab === 'watch' ? 'on' : ''} onClick={() => setTab('watch')}>
              Program variables ({progVars.length + directAddrs.length})
            </button>
          </div>
          {tab === 'io' ? (
            <IoTable plant={sim.plant} read={(n) => rt?.read(n)} forces={rt?.forces} onForce={sim.force} />
          ) : (
            <WatchTable slots={[...progVars, ...directAddrs]} plotted={plotted} onPlot={togglePlot} />
          )}
        </div>
      </div>

      <div className="lab-timing">
        <div className="lab-timing-head">
          Timing diagram <span className="muted">· last 20 s · tick ☐ in Program variables to add a lane</span>
        </div>
        {rt && <TimingDiagram trace={rt.trace.toJSON()} signals={signals} from={Math.max(0, rt.time - 20000)} to={Math.max(rt.time, 20000)} width={1200} now={rt.time} />}
      </div>
    </div>
  );
}

function WatchTable({ slots, plotted, onPlot }: { slots: { name: string; type: string; isFb: boolean; value: unknown }[]; plotted: string[]; onPlot: (n: string) => void }) {
  if (!slots.length) return <p className="muted">No program variables yet. Declare some in VAR (ST) or the tag table (ladder).</p>;
  return (
    <table className="io-table">
      <thead>
        <tr>
          <th>Plot</th>
          <th>Variable</th>
          <th>Type</th>
          <th>Value</th>
        </tr>
      </thead>
      <tbody>
        {slots.flatMap((s) =>
          s.isFb
            ? Object.entries(fbFields(s.value as FbInstance))
                .filter(([k]) => k !== '__type')
                .map(([k, v]) => {
                  const ref = `${s.name}.${k}`;
                  return (
                    <tr key={ref}>
                      <td>
                        <input type="checkbox" checked={plotted.includes(ref)} onChange={() => onPlot(ref)} />
                      </td>
                      <td className="io-name">{ref}</td>
                      <td className="io-addr">{s.type}</td>
                      <td>{typeof v === 'boolean' ? <span className={`io-led ${v ? 'on' : ''}`}>{v ? 'TRUE' : 'FALSE'}</span> : <span className="io-num">{formatValue(v as Value, k === 'ET' || k === 'PT' ? 'TIME' : undefined)}</span>}</td>
                    </tr>
                  );
                })
            : [
                <tr key={s.name}>
                  <td>
                    <input type="checkbox" checked={plotted.includes(s.name)} onChange={() => onPlot(s.name)} />
                  </td>
                  <td className="io-name">{s.name}</td>
                  <td className="io-addr">{s.type}</td>
                  <td>
                    {typeof s.value === 'boolean' ? (
                      <span className={`io-led ${s.value ? 'on' : ''}`}>{s.value ? 'TRUE' : 'FALSE'}</span>
                    ) : (
                      <span className="io-num">{formatValue(s.value as Value, s.type)}</span>
                    )}
                  </td>
                </tr>,
              ],
        )}
      </tbody>
    </table>
  );
}

/** The ladder program's own tags (internal bits, numbers, timer and counter instances). */
export function TagTable({ value, onChange }: { value: LadderSource; onChange: (v: LadderSource) => void }) {
  const [name, setName] = useState('');
  const [type, setType] = useState('BOOL');
  const add = () => {
    const n = name.trim();
    if (!/^[A-Za-z_]\w*$/.test(n) || value.vars.some((v) => v.name.toUpperCase() === n.toUpperCase())) return;
    onChange({ ...value, vars: [...value.vars, { name: n, type }] });
    setName('');
  };
  return (
    <div className="tagtable">
      <div className="tagtable-head">Program tags</div>
      <div className="tagtable-list">
        {value.vars.map((v, i) => (
          <span key={v.name} className="tag-chip">
            <b>{v.name}</b> {v.type}
            {v.retain && ' RETAIN'}
            <button
              title="Remove"
              onClick={() => onChange({ ...value, vars: value.vars.filter((_, j) => j !== i) })}
            >
              ×
            </button>
          </span>
        ))}
        {!value.vars.length && <span className="muted">Plant I/O tags are always available. Add internal tags here.</span>}
      </div>
      <div className="tagtable-add">
        <input className="ld-input" placeholder="new tag name" value={name} onChange={(e) => setName(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && add()} />
        <select className="ld-input" value={type} onChange={(e) => setType(e.target.value)}>
          {['BOOL', 'INT', 'DINT', 'REAL', 'TIME'].map((t) => (
            <option key={t}>{t}</option>
          ))}
        </select>
        <button className="btn small" onClick={add}>
          Add tag
        </button>
      </div>
    </div>
  );
}
