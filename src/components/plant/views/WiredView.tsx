// A wired plant's view is its electrical drawing, operated with the mouse like a live schematic.
import { useState } from 'react';
import type { WiredPlant } from '../../../../plants/wired';
import { snapOf } from '../../../../content/schematicSim';
import { SchematicView, toggleProbe, type Act } from '../../schematic/SchematicView';
import type { PlantViewProps } from '../parts';

export function WiredView({ plant, onOperate }: PlantViewProps) {
  const p = plant as WiredPlant;
  const [meter, setMeter] = useState(false);
  const [probes, setProbes] = useState<string[]>([]);
  const onAct = (tag: string, act: Act) => {
    const d = p.sim.dev[tag];
    if (act === 'down') onOperate(tag, true);
    else if (act === 'up') onOperate(tag, false);
    else if (act === 'toggle') onOperate(tag, !d.pressed);
    else onOperate(tag, !d.tripped);
  };
  return (
    <div className="pv-wired">
      <SchematicView def={p.sim.def} snap={snapOf(p.sim)} onAct={onAct} meter={meter ? { probes, onProbe: (k) => setProbes((x) => toggleProbe(x, k)) } : undefined} />
      <div className="pv-wired-bar">
        <span className="live-sch-hint">
          {meter
            ? 'Voltmeter on: colours are hidden, as on a real panel. The black probe is on M; click a terminal point to measure it.'
            : 'Hold a push button with the mouse · click a selector, E-stop or limit switch to change it · click the overload contact to trip or reset it'}
        </span>
        <button className={`btn ghost small ${meter ? 'on' : ''}`} onClick={() => (setMeter(!meter), setProbes([]))}>
          {meter ? 'Meter off' : 'Voltmeter'}
        </button>
        {p.sim.trippedBreakers().length > 0 && (
          <button className="btn ghost small" onClick={() => onOperate('RESET_BREAKER', true)}>
            Reset {p.sim.trippedBreakers().map((t) => '-' + t).join(' ')}
          </button>
        )}
      </div>
    </div>
  );
}
