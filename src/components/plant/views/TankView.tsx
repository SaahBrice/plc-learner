import type { Tank } from '../../../../plants/tank';
import { Lamp, Readout, ToggleSwitch, type PlantViewProps } from '../parts';

const TX = 190;
const TY = 60;
const TW = 170;
const TH = 220;
const yOf = (pct: number) => TY + TH - (TH * pct) / 100;

export function TankView({ plant, onOperate }: PlantViewProps) {
  const t = plant as Tank;
  const s = t.state;
  const inp = t.inputs();
  const mA = t.mA();
  const valve = !!t.out.VALVE_IN;
  const pump = s.pumping;

  const float = (pct: number, on: boolean, name: string) => (
    <g>
      <line x1={TX + TW} y1={yOf(pct)} x2={TX + TW + 26} y2={yOf(pct)} stroke="var(--text)" strokeWidth={2} />
      <rect x={TX + TW - 34} y={yOf(pct) + (on ? -16 : 2)} width={26} height={14} rx={7} fill={on ? 'var(--power-bg)' : '#fff'} stroke="var(--text)" strokeWidth={2} />
      <text x={TX + TW + 32} y={yOf(pct) - 2} className="pv-label">
        {name}
      </text>
      <text x={TX + TW + 32} y={yOf(pct) + 14} className={on ? 'pv-sub on' : 'pv-sub'}>
        {on ? 'TRUE' : 'FALSE'}
      </text>
    </g>
  );

  return (
    <svg viewBox="0 0 640 330" className="pv-svg">
      <rect x={14} y={14} width={612} height={304} rx={10} className="pv-panel" />
      <text x={30} y={38} className="pv-title">
        Sump tank · 2 m
      </text>

      {/* inlet with valve */}
      <line x1={40} y1={78} x2={TX + 40} y2={78} className="pv-pipe" />
      <line x1={TX + 40} y1={78} x2={TX + 40} y2={TY + 4} className="pv-pipe" />
      <path d={`M 92 64 L 92 92 L 120 64 L 120 92 Z`} fill={valve ? 'var(--power-bg)' : '#fff'} stroke="var(--text)" strokeWidth={2} />
      <text x={106} y={112} textAnchor="middle" className="pv-label">
        XV1 {valve ? 'open' : 'closed'}
      </text>
      {s.inflow > 0 && (
        <text x={150} y={58} className="pv-sub">
          + inflow {s.inflow} %/s
        </text>
      )}

      {/* tank */}
      <rect x={TX} y={yOf(s.level)} width={TW} height={(TH * s.level) / 100} fill="#bfdbfe" />
      <rect x={TX} y={TY} width={TW} height={TH} fill="none" stroke="var(--text)" strokeWidth={3} />
      {[25, 50, 75].map((m) => (
        <line key={m} x1={TX} y1={yOf(m)} x2={TX + 10} y2={yOf(m)} stroke="var(--text)" strokeWidth={1.5} />
      ))}
      <text x={TX + TW / 2} y={yOf(s.level) - 8} textAnchor="middle" className="pv-value">
        {s.level.toFixed(1)} %
      </text>
      {s.overflowed && (
        <text x={TX + TW / 2} y={TY - 10} textAnchor="middle" className="pv-sub bad">
          OVERFLOWED
        </text>
      )}
      {float(90, !!inp.LS_HIGH, 'LS_HIGH')}
      {float(10, !!inp.LS_LOW, 'LS_LOW')}

      {/* transmitter */}
      <line x1={TX + 120} y1={TY} x2={TX + 120} y2={TY - 16} stroke="var(--text)" strokeWidth={2} />
      <circle cx={TX + 120} cy={TY - 30} r={14} fill="#fff" stroke="var(--text)" strokeWidth={2} />
      <text x={TX + 120} y={TY - 26} textAnchor="middle" className="pv-sub">
        LT
      </text>
      <Readout x={470} y={44} label="LT1 current" value={`${mA.toFixed(2)} mA`} w={142} />
      <Readout x={470} y={96} label="LEVEL_RAW %IW0" value={String(inp.LEVEL_RAW)} w={142} />

      {/* outlet with pump */}
      <line x1={TX + 30} y1={TY + TH} x2={TX + 30} y2={TY + TH + 22} className="pv-pipe" />
      <line x1={TX + 30} y1={TY + TH + 22} x2={120} y2={TY + TH + 22} className="pv-pipe" />
      <circle cx={140} cy={TY + TH + 22} r={18} fill={pump ? 'var(--power-bg)' : '#fff'} stroke="var(--text)" strokeWidth={2} />
      <path d={`M 132 ${TY + TH + 10} L 152 ${TY + TH + 22} L 132 ${TY + TH + 34}`} fill="none" stroke="var(--text)" strokeWidth={2} />
      <line x1={122} y1={TY + TH + 22} x2={40} y2={TY + TH + 22} className="pv-pipe" />
      <text x={86} y={TY + TH} textAnchor="middle" className="pv-label">
        P1 {pump ? 'running' : t.out.PUMP ? 'ON but not running' : 'off'}
      </text>
      {s.dryRunMs > 0 && (
        <text x={86} y={TY + TH - 18} textAnchor="middle" className="pv-sub bad">
          ran dry!
        </text>
      )}

      {/* operator side */}
      <ToggleSwitch x={505} y={200} on={!!t.operator.AUTO} label="AUTO" name="AUTO" onOperate={onOperate} offText="OFF" onText="AUTO" />
      <Lamp x={585} y={200} on={!!t.out.ALARM} color="#dc2626" label="ALARM" />
      <text x={470} y={282} className="pv-sub">
        inflow {s.inflow} %/s
      </text>
      <foreignObject x={466} y={286} width={150} height={26}>
        <input type="range" min={0} max={8} step={0.5} value={s.inflow} onChange={(e) => onOperate('inflow', Number(e.target.value))} style={{ width: 144 }} />
      </foreignObject>
    </svg>
  );
}
