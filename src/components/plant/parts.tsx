// Small flat SVG parts shared by the plant drawings: buttons, lamps, switches.
import type { PlantInstance } from '../../../engine/plant';

export interface PlantViewProps {
  plant: PlantInstance;
  onOperate: (name: string, value: boolean | number) => void;
}

/** Press-and-hold behaviour for a push button. */
export const hold = (onOperate: PlantViewProps['onOperate'], name: string) => ({
  onMouseDown: (e: React.MouseEvent) => {
    e.preventDefault();
    onOperate(name, true);
  },
  onMouseUp: () => onOperate(name, false),
  onMouseLeave: (e: React.MouseEvent) => {
    if (e.buttons) onOperate(name, false);
  },
  onTouchStart: (e: React.TouchEvent) => {
    e.preventDefault();
    onOperate(name, true);
  },
  onTouchEnd: () => onOperate(name, false),
  style: { cursor: 'pointer' },
});

export function PushButton(props: {
  x: number;
  y: number;
  r?: number;
  color: string;
  pressed: boolean;
  label: string;
  sub?: string;
  name: string;
  onOperate: PlantViewProps['onOperate'];
  mushroom?: boolean;
}) {
  const { x, y, r = 20, color, pressed, label, sub, name, onOperate, mushroom } = props;
  return (
    <g {...hold(onOperate, name)} className="pv-btn">
      <rect x={x - r - 8} y={y - r - 8} width={2 * r + 16} height={2 * r + 16} rx={8} className="pv-bezel" />
      <circle cx={x} cy={y} r={mushroom ? r + 3 : r} fill={color} stroke="var(--text)" strokeWidth={pressed ? 4 : 2} />
      {pressed && <circle cx={x} cy={y} r={(mushroom ? r + 3 : r) - 7} fill="none" stroke="#fff" strokeWidth={2} opacity={0.8} />}
      <text x={x} y={y + r + 26} textAnchor="middle" className="pv-label">
        {label}
      </text>
      {sub && (
        <text x={x} y={y + r + 42} textAnchor="middle" className="pv-sub">
          {sub}
        </text>
      )}
    </g>
  );
}

export function Lamp({ x, y, on, color, label, r = 15 }: { x: number; y: number; on: boolean; color: string; label: string; r?: number }) {
  return (
    <g>
      <circle cx={x} cy={y} r={r + 5} className="pv-bezel" />
      <circle cx={x} cy={y} r={r} fill={on ? color : '#eef1f6'} stroke={on ? color : 'var(--line2)'} strokeWidth={2} />
      <text x={x} y={y + r + 22} textAnchor="middle" className="pv-label">
        {label}
      </text>
    </g>
  );
}

export function ToggleSwitch({ x, y, on, label, name, onOperate, offText = 'OFF', onText = 'ON' }: { x: number; y: number; on: boolean; label: string; name: string; onOperate: PlantViewProps['onOperate']; offText?: string; onText?: string }) {
  return (
    <g onClick={() => onOperate(name, !on)} style={{ cursor: 'pointer' }}>
      <rect x={x - 28} y={y - 28} width={56} height={56} rx={8} className="pv-bezel" />
      <circle cx={x} cy={y} r={18} fill="#fff" stroke="var(--text)" strokeWidth={2} />
      <line x1={x} y1={y} x2={x + (on ? 12 : -12)} y2={y - 12} stroke="var(--text)" strokeWidth={6} strokeLinecap="round" />
      <text x={x - 30} y={y - 34} className="pv-sub">
        {offText}
      </text>
      <text x={x + 30} y={y - 34} textAnchor="end" className={on ? 'pv-sub on' : 'pv-sub'}>
        {onText}
      </text>
      <text x={x} y={y + 46} textAnchor="middle" className="pv-label">
        {label}
      </text>
    </g>
  );
}

export function Readout({ x, y, label, value, w = 110 }: { x: number; y: number; label: string; value: string; w?: number }) {
  return (
    <g>
      <rect x={x} y={y} width={w} height={44} rx={6} className="pv-readout" />
      <text x={x + 8} y={y + 15} className="pv-sub">
        {label}
      </text>
      <text x={x + w - 8} y={y + 36} textAnchor="end" className="pv-value">
        {value}
      </text>
    </g>
  );
}
