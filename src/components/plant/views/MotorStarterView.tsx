import { useRef } from 'react';
import type { MotorStarter } from '../../../../plants/motorStarter';
import { Lamp, PushButton, Readout, type PlantViewProps } from '../parts';

export function MotorStarterView({ plant, onOperate }: PlantViewProps) {
  const p = plant as MotorStarter;
  const s = p.state;
  const angle = useRef(0);
  const last = useRef(performance.now());
  const now = performance.now();
  angle.current = (angle.current + (s.speed / 60) * 360 * Math.min(0.1, (now - last.current) / 1000) * 0.05) % 360;
  last.current = now;
  const K1 = s.contactor;
  const coil = !!p.out.MOTOR;

  return (
    <svg viewBox="0 0 640 330" className="pv-svg">
      {/* control station */}
      <rect x={14} y={14} width={186} height={300} rx={10} className="pv-panel" />
      <text x={107} y={38} textAnchor="middle" className="pv-title">
        Control station
      </text>
      <PushButton x={64} y={96} color="#16a34a" pressed={!!p.operator.START} label="START" sub="S1 · NO" name="START" onOperate={onOperate} />
      <PushButton x={150} y={96} color="#dc2626" pressed={!!p.operator.STOP} label="STOP" sub="S0 · NC" name="STOP" onOperate={onOperate} mushroom />
      <Lamp x={64} y={236} on={!!p.out.LAMP_RUN} color="#16a34a" label="H1 run" />
      <Lamp x={150} y={236} on={!!p.out.LAMP_FAULT} color="#dc2626" label="H2 fault" />

      {/* contactor K1 */}
      <rect x={228} y={14} width={150} height={150} rx={10} className="pv-panel" />
      <text x={303} y={38} textAnchor="middle" className="pv-title">
        Contactor K1
      </text>
      <rect x={258} y={52} width={90} height={34} rx={4} fill={coil ? 'var(--power-bg)' : '#fff'} stroke={coil ? 'var(--power)' : 'var(--text)'} strokeWidth={2} />
      <text x={303} y={74} textAnchor="middle" className="pv-sub">
        coil A1–A2 {coil ? '24 V' : '0 V'}
      </text>
      {[0, 1, 2].map((i) => (
        <g key={i}>
          <line x1={262 + i * 30} y1={100} x2={262 + i * 30} y2={112} className="pv-wire" />
          <line x1={262 + i * 30} y1={112} x2={K1 ? 262 + i * 30 : 272 + i * 30} y2={K1 ? 134 : 130} className="pv-wire thick" />
          <line x1={262 + i * 30} y1={134} x2={262 + i * 30} y2={148} className="pv-wire" />
        </g>
      ))}
      <text x={352} y={128} className={K1 ? 'pv-sub on' : 'pv-sub'}>
        {K1 ? 'closed' : 'open'}
      </text>
      {p.fault.contactorWelded && (
        <text x={303} y={158} textAnchor="middle" className="pv-sub bad">
          welded!
        </text>
      )}

      {/* overload relay */}
      <rect x={228} y={178} width={150} height={136} rx={10} className={s.tripped ? 'pv-panel bad' : 'pv-panel'} />
      <text x={303} y={202} textAnchor="middle" className="pv-title">
        Overload F2
      </text>
      <text x={303} y={226} textAnchor="middle" className={s.tripped ? 'pv-sub bad' : 'pv-sub'}>
        {s.tripped ? 'TRIPPED' : 'healthy'}
      </text>
      <rect x={244} y={236} width={118} height={10} rx={5} fill="#eef1f6" />
      <rect x={244} y={236} width={Math.min(118, (s.heat / 2500) * 118)} height={10} rx={5} fill={s.heat > 1800 ? 'var(--bad)' : 'var(--warn)'} />
      <g
        onClick={() => {
          onOperate('OL_RESET', true);
          onOperate('OL_RESET', false);
        }}
        style={{ cursor: 'pointer' }}
      >
        <rect x={268} y={258} width={70} height={30} rx={6} fill="#dbeafe" stroke="#2563eb" strokeWidth={2} />
        <text x={303} y={278} textAnchor="middle" className="pv-sub">
          RESET
        </text>
      </g>

      {/* motor */}
      <rect x={404} y={14} width={222} height={300} rx={10} className="pv-panel" />
      <text x={515} y={38} textAnchor="middle" className="pv-title">
        Pump motor M1
      </text>
      <circle cx={515} cy={136} r={70} fill={s.burnt ? '#3f3f46' : '#fff'} stroke="var(--text)" strokeWidth={3} />
      <g transform={`rotate(${angle.current} 515 136)`}>
        {[0, 90, 180, 270].map((a) => (
          <rect key={a} x={511} y={76} width={8} height={56} rx={4} fill={s.burnt ? '#71717a' : s.speed > 5 ? 'var(--power)' : 'var(--wire)'} transform={`rotate(${a} 515 136)`} />
        ))}
      </g>
      <circle cx={515} cy={136} r={12} fill="var(--text)" />
      <text x={515} y={226} textAnchor="middle" className={s.burnt ? 'pv-sub bad' : 'pv-sub'}>
        {s.burnt ? 'winding burnt out' : '3~ 400 V · 4 kW'}
      </text>
      <Readout x={418} y={250} label="speed" value={`${Math.round(s.speed)} rpm`} w={98} />
      <Readout x={522} y={250} label="current" value={`${s.current.toFixed(1)} A`} w={90} />
    </svg>
  );
}
