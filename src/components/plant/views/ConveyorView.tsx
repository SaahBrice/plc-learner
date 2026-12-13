import { BELT_CM, BOX_CM, PE_END_CM, PE_IN_CM, type Conveyor } from '../../../../plants/conveyor';
import { Lamp, PushButton, type PlantViewProps } from '../parts';

const X0 = 40;
const PX = 1.7; // px per cm
const BELT_Y = 150;
const xOf = (cm: number) => X0 + cm * PX;

export function ConveyorView({ plant, onOperate }: PlantViewProps) {
  const c = plant as Conveyor;
  const s = c.state;
  const inputs = c.inputs();
  const beltEnd = xOf(BELT_CM);

  const eye = (cm: number, blocked: boolean, name: string, dirty?: boolean) => (
    <g>
      <rect x={xOf(cm) - 9} y={BELT_Y - 92} width={18} height={18} rx={3} fill="#fff" stroke="var(--text)" strokeWidth={2} />
      <rect x={xOf(cm) - 9} y={BELT_Y - 4} width={18} height={10} rx={2} fill="#fff" stroke="var(--text)" strokeWidth={2} />
      <line x1={xOf(cm)} y1={BELT_Y - 74} x2={xOf(cm)} y2={BELT_Y - 4} stroke={blocked ? 'var(--bad)' : 'var(--power)'} strokeWidth={2} strokeDasharray={blocked ? '4 4' : undefined} />
      <text x={xOf(cm)} y={BELT_Y - 100} textAnchor="middle" className="pv-label">
        {name}
      </text>
      <text x={xOf(cm) + 14} y={BELT_Y - 78} className={blocked ? 'pv-sub bad' : 'pv-sub on'}>
        {blocked ? 'TRUE' : 'FALSE'}
        {dirty ? ' (dirty)' : ''}
      </text>
    </g>
  );

  return (
    <svg viewBox="0 0 640 330" className="pv-svg">
      <rect x={14} y={14} width={612} height={200} rx={10} className="pv-panel" />
      <text x={30} y={38} className="pv-title">
        Belt conveyor · 3 m · 0.3 m/s
      </text>
      {/* belt */}
      <rect x={X0 - 14} y={BELT_Y + 6} width={beltEnd - X0 + 28} height={28} rx={14} fill="#fff" stroke="var(--text)" strokeWidth={2} />
      {Array.from({ length: Math.ceil((BELT_CM + 40) / 40) }, (_, i) => {
        const x = xOf(i * 40 + s.beltPos - 40);
        return x > X0 - 6 && x < beltEnd + 6 ? <line key={i} x1={x} y1={BELT_Y + 8} x2={x} y2={BELT_Y + 32} stroke="var(--line2)" strokeWidth={3} /> : null;
      })}
      <circle cx={X0} cy={BELT_Y + 20} r={10} fill={s.moving ? 'var(--power-bg)' : '#fff'} stroke="var(--text)" strokeWidth={2} />
      <circle cx={beltEnd} cy={BELT_Y + 20} r={10} fill={s.moving ? 'var(--power-bg)' : '#fff'} stroke="var(--text)" strokeWidth={2} />
      <text x={beltEnd} y={BELT_Y + 56} textAnchor="middle" className="pv-sub">
        M1 {s.moving ? 'running' : 'stopped'}
        {c.fault.motorFail ? ' (failed)' : c.fault.beltSlip ? ' (slipping)' : ''}
      </text>
      {/* boxes */}
      {s.boxes.map((b) => (
        <g key={b.id}>
          <rect x={xOf(b.x - BOX_CM / 2)} y={BELT_Y + 6 - BOX_CM * PX * 0.8} width={BOX_CM * PX} height={BOX_CM * PX * 0.8} rx={3} fill="#fde68a" stroke="#a16207" strokeWidth={2} />
          <text x={xOf(b.x)} y={BELT_Y - 8} textAnchor="middle" className="pv-sub">
            #{b.id}
          </text>
        </g>
      ))}
      {eye(PE_IN_CM, !!inputs.PE_IN, 'PE_IN')}
      {eye(PE_END_CM, !!inputs.PE_END, 'PE_END', c.fault.peDirty)}
      {/* bin */}
      <path d={`M ${beltEnd + 10} ${BELT_Y + 40} L ${beltEnd + 18} ${BELT_Y + 40} L ${beltEnd + 18} ${BELT_Y + 2} M ${beltEnd + 10} ${BELT_Y + 40} L ${beltEnd + 10} ${BELT_Y + 30}`} fill="none" stroke="var(--text)" strokeWidth={2} />
      <text x={beltEnd + 4} y={BELT_Y - 20} textAnchor="middle" className="pv-sub">
        bin {s.delivered}
      </text>
      <text x={30} y={BELT_Y + 56} className="pv-sub">
        on belt {s.boxes.length} · delivered {s.delivered}
      </text>

      {/* control station and feeder */}
      <rect x={14} y={226} width={612} height={92} rx={10} className="pv-panel" />
      <PushButton x={64} y={262} r={16} color="#16a34a" pressed={!!c.operator.START} label="START" name="START" onOperate={onOperate} />
      <PushButton x={140} y={262} r={16} color="#dc2626" pressed={!!c.operator.STOP} label="STOP (NC)" name="STOP" onOperate={onOperate} mushroom />
      <Lamp x={214} y={262} r={12} on={!!c.out.LAMP_RUN} color="#16a34a" label="run" />
      <g onClick={() => onOperate('box', true)} style={{ cursor: 'pointer' }}>
        <rect x={300} y={246} width={140} height={40} rx={8} fill="#fff" stroke="var(--line2)" strokeWidth={2} />
        <text x={370} y={272} textAnchor="middle" className="pv-label">
          + Place a box
        </text>
      </g>
      <g onClick={() => onOperate('feeder', !s.feeder)} style={{ cursor: 'pointer' }}>
        <rect x={456} y={246} width={150} height={40} rx={8} fill={s.feeder ? 'var(--accent-bg)' : '#fff'} stroke={s.feeder ? 'var(--accent)' : 'var(--line2)'} strokeWidth={2} />
        <text x={531} y={272} textAnchor="middle" className="pv-label">
          Feeder {s.feeder ? 'ON' : 'OFF'}
        </text>
      </g>
    </svg>
  );
}
