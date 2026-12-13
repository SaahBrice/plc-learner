import type { Panel } from '../../../../plants/panel';
import { Lamp, PushButton, ToggleSwitch, type PlantViewProps } from '../parts';

export function PanelView({ plant, onOperate }: PlantViewProps) {
  const p = plant as Panel;
  const op = p.operator;
  const o = p.out;
  return (
    <svg viewBox="0 0 640 330" className="pv-svg">
      <rect x={14} y={14} width={612} height={304} rx={10} className="pv-panel" />
      <text x={30} y={40} className="pv-title">
        Training panel
      </text>
      <ToggleSwitch x={90} y={110} on={!!op.S1} label="S1" name="S1" onOperate={onOperate} />
      <ToggleSwitch x={200} y={110} on={!!op.S2} label="S2" name="S2" onOperate={onOperate} />
      <ToggleSwitch x={310} y={110} on={!!op.S3} label="S3" name="S3" onOperate={onOperate} />
      <PushButton x={90} y={232} color="#16a34a" pressed={!!op.PB1} label="PB1" sub="NO" name="PB1" onOperate={onOperate} />
      <PushButton x={200} y={232} color="#16a34a" pressed={!!op.PB2} label="PB2" sub="NO" name="PB2" onOperate={onOperate} />
      <PushButton x={310} y={232} color="#dc2626" pressed={!!op.PB3} label="PB3" sub="wired NC" name="PB3" onOperate={onOperate} mushroom />
      <line x1={400} y1={40} x2={400} y2={300} stroke="var(--line)" strokeWidth={2} />
      <Lamp x={460} y={110} r={20} on={!!o.H1} color="#16a34a" label="H1" />
      <Lamp x={560} y={110} r={20} on={!!o.H2} color="#f59e0b" label="H2" />
      <Lamp x={460} y={226} r={20} on={!!o.H3} color="#dc2626" label="H3" />
      <Lamp x={560} y={226} r={20} on={!!o.H4} color="#94a3b8" label="H4" />
    </svg>
  );
}
