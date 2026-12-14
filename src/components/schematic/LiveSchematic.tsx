// A drawing you can operate: press the buttons on the symbols, trip the overload, weld a contactor,
// and watch current flow and contacts switch in real time.
import { cue } from '../../lib/audio/sound';
import { diagramFrame } from '../../lib/audio/events';
import { useMachine } from '../../lib/audio/useMachine';
import { useEffect, useReducer, useRef, useState } from 'react';
import { DiagramSim, type DiagramDef } from '../../../engine/schematic';
import { snapOf } from '../../../content/schematicSim';
import { SchematicView, type Act } from './SchematicView';

const signature = (sim: DiagramSim) =>
  JSON.stringify([sim.short(), Object.values(sim.dev).map((d) => [d.pressed, d.coil, d.closed, d.timed, d.tripped, d.welded, d.coil ? Math.floor(d.since / 100) : 0])]);

export function LiveSchematic({ def, faults, sheets }: { def: DiagramDef; faults?: boolean; sheets?: string[] }) {
  const [sim, setSim] = useState(() => new DiagramSim(def));
  const [, bump] = useReducer((x: number) => x + 1, 0);
  useMachine(sim, () => diagramFrame(def, sim.dev, sim.results, def.sheets.some(s => sim.blown(s.id))), true);
  const simRef = useRef(sim);
  simRef.current = sim;

  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    let sig = '';
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      const dt = Math.min(100, now - last);
      last = now;
      simRef.current.step(dt);
      const s = signature(simRef.current);
      if (s !== sig) {
        sig = s;
        bump();
      }
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  const onAct = (tag: string, act: Act) => {
    const d = sim.dev[tag];
    if (act === 'down') sim.operate(tag, true);
    else if (act === 'up') sim.operate(tag, false);
    else if (act === 'toggle') sim.operate(tag, !d.pressed);
    else sim.setTrip(tag, !d.tripped);
    bump();
  };

  const contactors = def.devices.filter((d) => d.kind === 'contactor' || d.kind === 'relay');
  const blown = def.sheets.some((s) => sim.blown(s.id));

  return (
    <div className="live-sch">
      <SchematicView def={def} snap={snapOf(sim)} onAct={onAct} sheets={sheets} />
      <div className="live-sch-bar">
        <span className="live-sch-hint">Hold a push button with the mouse · click an E-stop, selector or limit switch to change it · click an overload to trip or reset it</span>
        {faults &&
          contactors.map((d) => (
            <label key={d.tag} className={`fault ${sim.dev[d.tag].welded ? 'on' : ''}`}>
              <input
                type="checkbox"
                checked={sim.dev[d.tag].welded}
                onChange={(e) => {
                  sim.setWelded(d.tag, e.target.checked);
                  bump();
                }}
              />
              <span>-{d.tag} welded</span>
            </label>
          ))}
        {blown && (
          <button
            className="btn ghost small"
            onClick={() => {
              sim.replaceFuse();
              bump();
            }}
          >
            Replace the fuse
          </button>
        )}
        <button className="btn ghost small" onClick={() => { cue('reset'); setSim(new DiagramSim(def)); }}>
          Reset
        </button>
      </div>
    </div>
  );
}
