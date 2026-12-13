// A 4–20 mA loop: 24 V supply → two-wire level transmitter → loop meter → analog input card → back to the supply.
import type { LoopStep } from '../../../content/types';

const RAW_FULL = 27648;

export function loopValues(level: number | 'break') {
  const mA = level === 'break' ? 0 : 4 + (16 * level) / 100;
  const raw = Math.round((mA / 20) * RAW_FULL);
  const pct = ((raw - 5530) * 100) / (RAW_FULL - 5530);
  return { mA, raw, pct };
}

export function LoopView({ step }: { step: LoopStep }) {
  const broken = step.level === 'break';
  const lvl = broken ? 55 : (step.level as number); // a cut wire does not empty the tank
  const { mA, raw, pct } = loopValues(step.level);
  // the series loop, in order
  const toTx = 'M 350 76 L 350 100 L 249 100 L 249 110';
  const txToMeter = broken ? 'M 225 134 L 225 196 L 252 196' : 'M 225 134 L 225 196 L 300 196';
  const meterToCard = 'M 440 196 L 600 196 L 600 210';
  const back = 'M 650 210 L 650 136 L 440 136 L 440 76';
  return (
    <svg viewBox="0 0 860 320" className="lv-svg">
      {/* tank with transmitter */}
      <rect x={40} y={70} width={150} height={200} className="lv-tank" />
      <rect x={41} y={70 + 200 - 2 * lvl} width={148} height={2 * lvl} className="lv-liquid" />
      <text x={115} y={292} textAnchor="middle" className="lv-small">
        level {lvl} %{broken ? ' (still there)' : ''}
      </text>
      <line x1={190} y1={110} x2={201} y2={110} className="lv-wire" />
      <circle cx={225} cy={110} r={24} className="lv-tx" />
      <text x={225} y={115} textAnchor="middle" className="lv-title">
        LT
      </text>
      <text x={238} y={76} textAnchor="middle" className="lv-small">
        transmitter
      </text>

      {/* supply */}
      <rect x={320} y={20} width={150} height={56} rx={8} className="lv-box" />
      <text x={395} y={44} textAnchor="middle" className="lv-title">
        24 V DC supply
      </text>
      <text x={338} y={70} className="lv-title">
        +
      </text>
      <text x={448} y={70} className="lv-title">
        −
      </text>

      {/* wiring */}
      {[toTx, txToMeter, meterToCard, back].map((d) => (
        <path key={d} d={d} className="lv-wire" fill="none" />
      ))}
      {broken && (
        <>
          <path d="M 274 196 L 300 196" className="lv-wire" fill="none" />
          <text x={263} y={184} textAnchor="middle" className="lv-bad">
            ✂ cut
          </text>
        </>
      )}
      {!broken && <path d={[toTx, txToMeter, meterToCard, back].join(' ')} className="lv-current" fill="none" />}

      {/* meter in series with the loop */}
      <rect x={300} y={168} width={140} height={56} rx={8} className="lv-box" />
      <text x={312} y={186} className="lv-small">
        loop current
      </text>
      <text x={428} y={214} textAnchor="end" className={broken ? 'lv-big bad' : 'lv-big'}>
        {mA.toFixed(2)} mA
      </text>

      {/* analog card */}
      <rect x={560} y={210} width={260} height={84} rx={10} className="lv-box" />
      <circle cx={600} cy={210} r={5} className="lv-term" />
      <circle cx={650} cy={210} r={5} className="lv-term" />
      <text x={572} y={234} className="lv-title">
        analog input card · 0–20 mA
      </text>
      <text x={572} y={260} className="lv-small">
        %IW0 raw counts
      </text>
      <text x={808} y={260} textAnchor="end" className="lv-num">
        {raw}
      </text>
      <text x={572} y={284} className="lv-small">
        scaled level
      </text>
      <text x={808} y={284} textAnchor="end" className={pct < -1 ? 'lv-num bad' : 'lv-num'}>
        {pct.toFixed(1)} %
      </text>

      {/* scale bar 0–20 mA */}
      <g transform="translate(560,34)">
        <text x={130} y={0} textAnchor="middle" className="lv-small">
          loop current, mA
        </text>
        <line x1={0} y1={30} x2={260} y2={30} className="lv-axis" />
        {[0, 4, 8, 12, 16, 20].map((m) => (
          <g key={m}>
            <line x1={(m / 20) * 260} y1={24} x2={(m / 20) * 260} y2={36} className="lv-axis" />
            <text x={(m / 20) * 260} y={52} textAnchor="middle" className="lv-small">
              {m}
            </text>
          </g>
        ))}
        <rect x={0} y={22} width={(4 / 20) * 260} height={16} className="lv-dead" />
        <text x={26} y={16} textAnchor="middle" className="lv-small bad">
          fault zone
        </text>
        <circle cx={(mA / 20) * 260} cy={30} r={8} className={broken ? 'lv-dot bad' : 'lv-dot'} />
      </g>
    </svg>
  );
}
