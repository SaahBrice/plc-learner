import { lazy, Suspense } from 'react';
import { initial } from '../../../content/station';
import { Section } from '../bench/Sections';
import type { BasePlant } from '../../../engine/plant';
import type { Palette } from '../../../content/stage2/pilotLedger';
import type { Sim } from '../../lib/sim';
import { PlantView } from '../plant/PlantView';
import './workshop.css';

const Equipment = lazy(() => import('../bench/Equipment'));
export function WorkshopPanel({ sim, names, palette }: { sim: Sim; names: string[]; palette: Exclude<Palette,string[]> }) {
  const plant = sim.plant as BasePlant;
  const panel = plant.def.id === 'panel',
    field = plant.inputs(),
    faults = plant.faults();
  const sample = !['cells', 'paths'].includes(palette);
  const inputs = names.filter((n) => n in field);
  return (
    <div className="work-panel">
      {!panel && (
        <div className="work-starter">
          <Suspense fallback="Loading K1…">
            <Equipment
              device="contactor"
              marked={false}
              active={!!field.AUX}
              held={false}
              lit={false}
              fallback={<Section device="contactor" s={{ ...initial, run: !!field.AUX }} lit={false} />}
            />
          </Suspense>
          <strong>K1 · {field.AUX ? 'pulled in' : 'released'}</strong>
        </div>
      )}
      {panel && <PlantView plant={plant} onOperate={sim.operate} />}
      {inputs.includes('PB3') && (
        <div className="work-contact">
          <strong>PB3 · NC</strong>
          <svg viewBox="0 0 170 46" width="154" aria-label={plant.operator.PB3 ? 'Contact open' : 'Contact closed'}>
            <path
              stroke="currentColor"
              fill="none"
              strokeWidth="2.5"
              d={`M0 30H52 M88 30H120 ${faults.pb3WireBreak ? 'M142 30' : ''} H170`}
            />
            <g fill="currentColor">
              <rect x="43" y="27" width="10" height="6" rx="1" />
              <rect x="87" y="27" width="10" height="6" rx="1" />
            </g>
            <rect
              x="43"
              y="21"
              width="54"
              height="6"
              rx="1"
              fill="#b26325"
              style={{ transform: plant.operator.PB3 ? 'translateY(-13px)' : 'none', transition: 'transform 150ms' }}
            />
            <text x="24" y="20" fontSize="17" fill="currentColor">
              21
            </text>
            <text x="104" y="20" fontSize="17" fill="currentColor">
              22
            </text>
          </svg>
          <span className={field.PB3 ? 'led active' : 'led'}>LED</span>
        </div>
      )}
      <div className="work-signals">
        {sample && (
          <div>
            <strong>Input</strong>
            <span>Field</span>
            <span>Copy</span>
          </div>
        )}
        {inputs.map((n) => {
          const held = !!plant.operator[n];
          const label =
            n === 'JOG'
              ? held
                ? 'Jog'
                : 'Run'
              : n.startsWith('PB') || ['START', 'STOP'].includes(n)
                ? held
                  ? 'pressed'
                  : 'released'
                : held
                  ? 'on'
                  : 'off';
          return (
            <div key={n}>
              {n === 'OL' ? (
                <button onClick={() => sim.setFault('trip', !faults.trip)}>
                  OL · {faults.trip ? 'tripped' : 'healthy'}
                </button>
              ) : n === 'AUX' ? (
                <strong>AUX</strong>
              ) : (
                <button aria-pressed={held} onClick={() => sim.operate(n, !held)}>
                  {n} · {label}
                </button>
              )}
              {sample && (
                <>
                  <span className={field[n] ? 'lit' : ''}>{Number(field[n])}</span>
                  <span>{sim.rt?.time ? Number(sim.rt.read(n)) : '–'}</span>
                </>
              )}
            </div>
          );
        })}
      </div>
      <div className="work-lamps">
        {names
          .filter((n) => !(n in field))
          .map((n) => (
            <span key={n} className={plant.probe(n) ? 'lit' : ''}>
              {n} · {plant.probe(n) ? 'on' : 'off'}
            </span>
          ))}
        {inputs.includes('PB3') && ['break', 'rungs'].includes(palette) && (
          <button aria-pressed={faults.pb3WireBreak} onClick={() => sim.setFault('pb3WireBreak', !faults.pb3WireBreak)}>
            {faults.pb3WireBreak ? 'Repair wire' : 'Break wire'}
          </button>
        )}
      </div>
    </div>
  );
}
