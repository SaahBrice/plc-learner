import type { TrafficLight } from '../../../../plants/trafficLight';
import { PushButton, ToggleSwitch, type PlantViewProps } from '../parts';

function Head({ x, y, r, yel, g, label }: { x: number; y: number; r: boolean; yel: boolean; g: boolean; label: string }) {
  return (
    <g>
      <rect x={x - 18} y={y} width={36} height={100} rx={8} fill="#27272a" />
      <circle cx={x} cy={y + 18} r={12} fill={r ? '#ef4444' : '#52525b'} />
      <circle cx={x} cy={y + 50} r={12} fill={yel ? '#f59e0b' : '#52525b'} />
      <circle cx={x} cy={y + 82} r={12} fill={g ? '#22c55e' : '#52525b'} />
      <text x={x} y={y + 120} textAnchor="middle" className="pv-label">
        {label}
      </text>
    </g>
  );
}

export function TrafficView({ plant, onOperate }: PlantViewProps) {
  const t = plant as TrafficLight;
  const o = t.out;
  return (
    <svg viewBox="0 0 640 330" className="pv-svg">
      <rect x={14} y={14} width={612} height={304} rx={10} className="pv-panel" />
      {/* roads */}
      <rect x={30} y={130} width={360} height={70} fill="#e5e7eb" />
      <rect x={175} y={24} width={70} height={286} fill="#e5e7eb" />
      <line x1={30} y1={165} x2={175} y2={165} stroke="#fff" strokeWidth={3} strokeDasharray="12 10" />
      <line x1={245} y1={165} x2={390} y2={165} stroke="#fff" strokeWidth={3} strokeDasharray="12 10" />
      <line x1={210} y1={24} x2={210} y2={130} stroke="#fff" strokeWidth={3} strokeDasharray="12 10" />
      <line x1={210} y1={200} x2={210} y2={310} stroke="#fff" strokeWidth={3} strokeDasharray="12 10" />
      {/* zebra across A */}
      {Array.from({ length: 6 }, (_, i) => (
        <rect key={i} x={120} y={134 + i * 11} width={34} height={6} fill="#fff" />
      ))}
      <text x={40} y={124} className="pv-sub">
        direction A →
      </text>
      <text x={252} y={40} className="pv-sub">
        direction B ↓
      </text>
      <Head x={440} y={40} r={!!o.RED_A} yel={!!o.YEL_A} g={!!o.GRN_A} label="A" />
      <Head x={500} y={40} r={!!o.RED_B} yel={!!o.YEL_B} g={!!o.GRN_B} label="B" />
      <g>
        <rect x={548} y={40} width={50} height={60} rx={8} fill="#27272a" />
        <text x={573} y={76} textAnchor="middle" fill={o.WALK ? '#22c55e' : '#52525b'} fontWeight={800} fontSize={13}>
          WALK
        </text>
        <text x={573} y={120} textAnchor="middle" className="pv-label">
          ped.
        </text>
      </g>
      <PushButton x={460} y={230} r={16} color="#f59e0b" pressed={!!t.operator.PED_BTN} label="PED_BTN" name="PED_BTN" onOperate={onOperate} />
      <ToggleSwitch x={560} y={236} on={!!t.operator.NIGHT} label="NIGHT" name="NIGHT" onOperate={onOperate} />
      {t.state.conflict && (
        <text x={210} y={260} textAnchor="middle" className="pv-title bad">
          CONFLICT: both directions had go!
        </text>
      )}
    </svg>
  );
}
