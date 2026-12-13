// A 3-wire sensor on a digital input card. Shows where the current flows (or why none can).
import type { WiringStep } from '../../../content/types';

interface Props {
  sensor: 'PNP' | 'NPN';
  card: 'sinking' | 'sourcing';
  step: WiringStep;
}

export function WiringView({ sensor, card, step }: Props) {
  const matched = (sensor === 'PNP' && card === 'sinking') || (sensor === 'NPN' && card === 'sourcing');
  const flowing = step.on && matched;
  const hl = step.hl ?? 'path';
  const P = 'M'; // svg path shorthand
  // geometry
  const yP = 40; // +24 V rail
  const yM = 300; // 0 V rail
  const sx = 170; // sensor body centre x
  const cx = 610; // card x
  const yOut = 170; // signal wire height
  const comY = card === 'sinking' ? yM : yP; // where the card common goes

  // current path (drawn over the wires when flowing): supply + → … → supply 0 V
  const L = cx + 90; // the LED branch inside the card
  const path =
    sensor === 'PNP'
      ? `${P} 60 ${yP} L ${sx - 40} ${yP} L ${sx - 40} 150 L ${sx + 22} 170 L ${cx} ${yOut} L ${L} ${yOut} L ${L} ${yM} L 60 ${yM}`
      : `${P} 60 ${yP} L ${cx + 215} ${yP} L ${cx + 215} 276 L ${L} 276 L ${L} ${yOut} L ${cx} ${yOut} L ${sx + 10} ${yOut} L ${sx} 200 L ${sx} ${yM} L 60 ${yM}`;

  return (
    <svg viewBox="0 0 860 340" className="wv-svg">
      {/* rails */}
      <line x1={40} y1={yP} x2={845} y2={yP} className="wv-rail plus" />
      <text x={40} y={yP - 10} className="wv-label plus">
        +24 V
      </text>
      <line x1={40} y1={yM} x2={845} y2={yM} className="wv-rail minus" />
      <text x={40} y={yM + 24} className="wv-label minus">
        0 V
      </text>

      {/* sensor */}
      <rect x={sx - 80} y={110} width={160} height={120} rx={12} className="wv-box" />
      <text x={sx + 14} y={132} textAnchor="middle" className="wv-title">
        {sensor} sensor
      </text>
      {/* brown to +24 V, blue to 0 V */}
      <line x1={sx - 40} y1={yP} x2={sx - 40} y2={110} className="wv-wire bn" />
      <text x={sx - 34} y={90} className="wv-wl">
        BN
      </text>
      <line x1={sx} y1={230} x2={sx} y2={yM} className="wv-wire bu" />
      <text x={sx + 6} y={270} className="wv-wl">
        BU
      </text>
      {/* the switching transistor shown as a switch */}
      {sensor === 'PNP' ? (
        <g>
          <line x1={sx - 40} y1={110} x2={sx - 40} y2={150} className="wv-int" />
          <line x1={sx - 40} y1={150} x2={sx - 10} y2={150} className="wv-int" />
          <line x1={sx - 10} y1={150} x2={step.on ? sx + 22 : sx + 14} y2={step.on ? 170 : 140} className="wv-sw" />
          <line x1={sx + 22} y1={170} x2={sx + 40} y2={170} className="wv-int" />
          <text x={sx} y={214} textAnchor="middle" className="wv-small">
            +24 V → BK when on
          </text>
        </g>
      ) : (
        <g>
          <line x1={sx + 40} y1={170} x2={sx + 10} y2={170} className="wv-int" />
          <line x1={sx + 10} y1={170} x2={step.on ? sx : sx - 10} y2={step.on ? 200 : 190} className="wv-sw" />
          <line x1={sx} y1={200} x2={sx} y2={230} className="wv-int" />
          <text x={sx} y={150} textAnchor="middle" className="wv-small">
            BK → 0 V when on
          </text>
        </g>
      )}
      {/* black signal wire */}
      <line x1={sx + 80} y1={yOut} x2={cx} y2={yOut} className="wv-wire bk" />
      <line x1={sx + 40} y1={yOut} x2={sx + 80} y2={yOut} className="wv-int" />
      <text x={(sx + cx) / 2} y={yOut - 10} textAnchor="middle" className="wv-wl">
        BK signal
      </text>
      {/* target */}
      <rect x={sx - 150} y={150} width={46} height={40} rx={4} className={step.on ? 'wv-target on' : 'wv-target'} />
      <text x={sx - 127} y={206} textAnchor="middle" className="wv-small">
        {step.on ? 'target' : 'nothing'}
      </text>

      {/* input card */}
      <rect x={cx - 20} y={110} width={220} height={150} rx={12} className="wv-box" />
      <text x={cx + 90} y={132} textAnchor="middle" className="wv-title">
        {card} input card
      </text>
      <circle cx={cx} cy={yOut} r={6} className="wv-term" />
      <text x={cx + 10} y={yOut - 10} className="wv-small">
        I0
      </text>
      {/* optocoupler LED + resistor between I0 and the common */}
      <line x1={cx} y1={yOut} x2={cx + 90} y2={yOut} className="wv-int" />
      <path d={`M ${cx + 80} ${yOut + 10} L ${cx + 100} ${yOut + 10} L ${cx + 90} ${yOut + 26} Z`} className={flowing ? 'wv-led on' : 'wv-led'} transform={card === 'sourcing' ? `rotate(180 ${cx + 90} ${yOut + 18})` : undefined} />
      <line x1={cx + 90} y1={yOut} x2={cx + 90} y2={yOut + 10} className="wv-int" />
      <line x1={cx + 90} y1={yOut + 26} x2={cx + 90} y2={230} className="wv-int" />
      <circle cx={cx + 90} cy={240} r={6} className={`wv-term ${hl === 'common' ? 'hl' : ''}`} />
      <text x={cx + 100} y={236} className="wv-small">
        {card === 'sinking' ? 'M (common)' : 'COM'}
      </text>
      <line x1={cx + 90} y1={246} x2={cx + 90} y2={comY === yM ? yM : 256} className="wv-wire" />
      {card === 'sourcing' && <path d={`M ${cx + 90} 246 L ${cx + 90} 276 L ${cx + 215} 276 L ${cx + 215} ${yP}`} className="wv-wire" fill="none" />}
      <circle cx={cx + 170} cy={yOut} r={9} className={flowing ? 'wv-ind on' : 'wv-ind'} />
      <text x={cx + 170} y={yOut + 26} textAnchor="middle" className="wv-small">
        I0 LED
      </text>
      <text x={cx + 78} y={288} textAnchor="end" className={flowing ? 'wv-state on' : 'wv-state'}>
        %IX0.0 = {flowing ? 'TRUE' : 'FALSE'}
      </text>

      {/* current path */}
      {flowing && hl !== 'none' && <path d={path} className="wv-current" fill="none" />}
      {step.on && !matched && (
        <text x={435} y={196} textAnchor="middle" className="wv-warn">
          {['No current can flow:', 'I0 and the common are', `both at ${sensor === 'PNP' ? '+24 V' : '0 V'}`].map((t, k) => (
            <tspan key={k} x={435} dy={k ? 18 : 0}>
              {t}
            </tspan>
          ))}
        </text>
      )}
    </svg>
  );
}
