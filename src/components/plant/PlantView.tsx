import { Fragment, Suspense, lazy, useEffect, useState } from 'react';
import type { PlantInstance } from '../../../engine/plant';
import { formatValue, type Value } from '../../../engine/types';
import type { PlantViewProps } from './parts';
import { ConveyorView } from './views/ConveyorView';
import { MotorStarterView } from './views/MotorStarterView';
import { PanelView } from './views/PanelView';
import { TankView } from './views/TankView';
import { TrafficView } from './views/TrafficView';
import { WiredView } from './views/WiredView';

const VIEWS: Record<string, (p: PlantViewProps) => JSX.Element> = {
  panel: PanelView,
  motorStarter: MotorStarterView,
  conveyor: ConveyorView,
  tank: TankView,
  trafficLight: TrafficView,
};

// 3D scenes load on demand, so three.js stays out of the main bundle.
const Plant3D = lazy(() => import('./three/Plant3D'));
const IDS_3D = new Set(['motorStarter', 'conveyor', 'tank', 'trafficLight', 'panel']);

const modeListeners = new Set<(k: string, m: string) => void>();
/** The 2D/3D choice is remembered: one setting for machines (default 3D), one for drawings (default the drawing). */
function useViewMode(key: string, dflt: string): [string, (m: string) => void] {
  const [mode, setMode] = useState(() => localStorage.getItem(key) ?? dflt);
  useEffect(() => {
    const f = (k: string, m: string) => k === key && setMode(m);
    modeListeners.add(f);
    return () => void modeListeners.delete(f);
  }, [key]);
  return [
    mode,
    (m) => {
      localStorage.setItem(key, m);
      modeListeners.forEach((f) => f(key, m));
    },
  ];
}

export function PlantView({ plant, onOperate, inspection }: PlantViewProps & {inspection?:boolean}) {
  const V = plant.def.diagram ? WiredView : VIEWS[plant.def.id];
  const V3 = IDS_3D.has(plant.def.id) || plant.def.diagram ? Plant3D : undefined;
  const wired = !!plant.def.diagram;
  const [mode, setMode] = useViewMode(inspection ? 'plc.inspectionView' : wired ? 'plc.wiredView' : 'plc.plantView', wired && !inspection ? '2d' : '3d');
  const flat = V ? <V plant={plant} onOperate={onOperate} /> : <div className="pv-missing">No drawing for {plant.def.title}</div>;
  return (
    <div className="pv">
      {V3 && mode === '3d' ? (
        <Suspense fallback={<div className="p3-loading">Loading the 3D plant…</div>}>
          <V3 plant={plant} onOperate={onOperate} />
        </Suspense>
      ) : (
        flat
      )}
      {V3 && mode !== '3d' && <div className="p3-bar" />}
      {V3 && (
        <div className="pv-mode">
          {['2d', '3d'].map((m) => (
            <button key={m} className={mode === m ? 'on' : ''} onClick={() => setMode(m)}>
              {m === '2d' && wired ? 'Drawing' : m.toUpperCase()}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/** The plant's I/O list with live values. In the Lab, a click on the value forces a signal. */
export function IoTable({
  plant,
  read,
  forces,
  onForce,
}: {
  plant: PlantInstance;
  read: (name: string) => Value | undefined;
  forces?: Map<string, Value>;
  onForce?: (name: string, v: Value | undefined) => void;
}) {
  const rows = plant.def.io;
  const field = plant.inputs();
  return (
    <table className="io-table">
      <thead>
        <tr>
          <th>Tag</th>
          <th>Address</th>
          <th>Value</th>
          <th>Meaning</th>
          {onForce && <th title="Force overrides the signal, as on a real PLC">Force</th>}
        </tr>
      </thead>
      <tbody>
        {(['in', 'out'] as const).map((dir) => (
          <Fragment key={dir}>
            <tr className="io-sep">
              <td colSpan={onForce ? 5 : 4}>{dir === 'in' ? 'Inputs' : 'Outputs'}</td>
            </tr>
            {rows
              .filter((r) => r.dir === dir)
              .map((r) => {
                const v = read(r.name);
                const forced = forces?.has(r.name);
                return (
                  <tr key={r.name} className={forced ? 'forced' : ''}>
                    <td className="io-name">{r.name}</td>
                    <td className="io-addr">{r.address}</td>
                    <td>
                      {r.type === 'BOOL' ? (
                        <span className={`io-led ${v ? 'on' : ''}`}>{v ? 'TRUE' : 'FALSE'}</span>
                      ) : (
                        <span className="io-num">{formatValue(v, r.type)}</span>
                      )}
                      {r.dir === 'in' && field[r.name] !== undefined && field[r.name] !== v && (
                        <span className="io-field" title="The wire already carries a new value; the PLC sees it at its next READ phase">
                          field {formatValue(field[r.name], r.type)}
                        </span>
                      )}
                    </td>
                    <td className="io-desc">{r.desc}</td>
                    {onForce && (
                      <td>
                        {r.type === 'BOOL' ? (
                          <select
                            className="io-force"
                            value={forced ? String(forces!.get(r.name)) : ''}
                            onChange={(e) => onForce(r.name, e.target.value === '' ? undefined : e.target.value === 'true')}
                          >
                            <option value="">—</option>
                            <option value="true">TRUE</option>
                            <option value="false">FALSE</option>
                          </select>
                        ) : (
                          <input
                            className="io-force"
                            placeholder="—"
                            value={forced ? String(forces!.get(r.name)) : ''}
                            onChange={(e) => onForce(r.name, e.target.value === '' || Number.isNaN(Number(e.target.value)) ? undefined : Number(e.target.value))}
                          />
                        )}
                      </td>
                    )}
                  </tr>
                );
              })}
          </Fragment>
        ))}
      </tbody>
    </table>
  );
}

export function FaultPanel({ plant, onFault }: { plant: PlantInstance; onFault: (id: string, on: boolean) => void }) {
  const f = plant.faults();
  if (!plant.def.faults.length) return null;
  return (
    <div className="faults">
      <div className="faults-title">Inject a fault</div>
      {plant.def.faults.map((d) => (
        <label key={d.id} className={`fault ${f[d.id] ? 'on' : ''}`} title={d.desc}>
          <input type="checkbox" checked={!!f[d.id]} onChange={(e) => onFault(d.id, e.target.checked)} />
          <span>{d.label}</span>
        </label>
      ))}
    </div>
  );
}
