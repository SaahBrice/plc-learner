// A scaling graph: raw value on x, engineering value on y, one or more straight lines through two
// points, shaded bands where the raw value is not a measurement, and a moving operating point
// projected onto both axes.
import type { AnimSpec } from '../../../content/types';

type Scale = Extract<AnimSpec, { kind: 'scale' }>;

const W = 860;
const H = 400;
const L = 96;
const R = 820;
const T = 24;
const B = 328;

const fmt = (v: number, unit?: string) => `${Math.abs(v) >= 1000 ? Math.round(v) : Number.isInteger(v) ? v : v.toFixed(1)}${unit ? ` ${unit}` : ''}`;

export function ScaleView({ anim, i }: { anim: Scale; i: number }) {
  const st = anim.steps[i];
  const { x: ax, y: ay } = anim;
  const xOf = (v: number) => L + ((v - ax.min) / (ax.max - ax.min)) * (R - L);
  const yOf = (v: number) => B - ((v - ay.min) / (ay.max - ay.min)) * (B - T);
  const clampY = (y: number) => Math.max(T - 6, Math.min(B + 6, y));
  const ticks = (a: typeof ax) => a.ticks ?? [0, 1, 2, 3, 4].map((k) => a.min + ((a.max - a.min) * k) / 4);
  const visible = anim.lines.filter((l) => !st.lines || st.lines.includes(l.id));
  const at = (l: Scale['lines'][number], x: number) => l.from[1] + ((x - l.from[0]) * (l.to[1] - l.from[1])) / (l.to[0] - l.from[0]);
  // a line drawn across the whole x range, clipped to the plot
  const seg = (l: Scale['lines'][number]) => [ax.min, ax.max].map((x) => [xOf(x), yOf(at(l, x))] as const);

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="sg-svg">
      <defs>
        <clipPath id="sg-plot">
          <rect x={L} y={T} width={R - L} height={B - T} />
        </clipPath>
      </defs>
      {(anim.bands ?? []).map((b, k) => (
        <g key={`b${k}`}>
          <rect x={xOf(b.from)} y={T} width={xOf(b.to) - xOf(b.from)} height={B - T} className="sg-band" />
          <text x={(xOf(b.from) + xOf(b.to)) / 2} y={(b.from + b.to) / 2 > (ax.min + ax.max) / 2 ? B - 8 : T + 16} textAnchor="middle" className="sg-band-t">
            {b.label}
          </text>
        </g>
      ))}
      {ticks(ax).map((v) => (
        <g key={`x${v}`}>
          <line x1={xOf(v)} y1={T} x2={xOf(v)} y2={B} className="sg-grid" />
          <text x={xOf(v)} y={B + 20} textAnchor="middle" className="sg-tick">
            {fmt(v)}
          </text>
        </g>
      ))}
      {ticks(ay).map((v) => (
        <g key={`y${v}`}>
          <line x1={L} y1={yOf(v)} x2={R} y2={yOf(v)} className="sg-grid" />
          <text x={L - 10} y={yOf(v) + 4} textAnchor="end" className="sg-tick">
            {fmt(v)}
          </text>
        </g>
      ))}
      <line x1={L} y1={B} x2={R} y2={B} className="sg-axis" />
      <line x1={L} y1={T} x2={L} y2={B} className="sg-axis" />
      <text x={(L + R) / 2} y={H - 18} textAnchor="middle" className="sg-label">
        {ax.label}
        {ax.unit ? ` (${ax.unit})` : ''}
      </text>
      <text x={20} y={(T + B) / 2} textAnchor="middle" className="sg-label" transform={`rotate(-90 20 ${(T + B) / 2})`}>
        {ay.label}
        {ay.unit ? ` (${ay.unit})` : ''}
      </text>

      <g clipPath="url(#sg-plot)">
        {visible.map((l) => {
          const [[x1, y1], [x2, y2]] = seg(l);
          return <line key={l.id} x1={x1} y1={y1} x2={x2} y2={y2} className={`sg-line ${l.tone ?? 'ok'}`} />;
        })}
      </g>
      {visible.map((l) => (
        <g key={`p${l.id}`}>
          {[l.from, l.to].map(([px, py], k) => (
            <circle key={k} cx={xOf(px)} cy={yOf(py)} r={5} className={`sg-anchor ${l.tone ?? 'ok'}`} />
          ))}
          {/* label three quarters along the line: the right line labelled below it, a wrong one above */}
          <text
            x={xOf(l.from[0] + 0.72 * (l.to[0] - l.from[0])) + (l.tone === 'bad' ? -6 : 10)}
            y={clampY(yOf(l.from[1] + 0.72 * (l.to[1] - l.from[1]))) + (l.tone === 'bad' ? -12 : 22)}
            textAnchor={l.tone === 'bad' ? 'end' : 'start'}
            className={`sg-line-t ${l.tone ?? 'ok'}`}
          >
            {l.label}
          </text>
        </g>
      ))}

      {st.x !== undefined &&
        visible.map((l, k) => {
          const yv = at(l, st.x!);
          const px = xOf(st.x!);
          const py = clampY(yOf(yv));
          const out = yv < ay.min || yv > ay.max;
          return (
            <g key={`op${l.id}`}>
              <line x1={px} y1={B} x2={px} y2={py} className="sg-drop" />
              <line x1={L} y1={py} x2={px} y2={py} className="sg-drop" />
              <circle cx={px} cy={py} r={8} className={`sg-dot ${l.tone ?? 'ok'}`} />
              <rect x={L + 6} y={py - 24 - k * 0} width={92} height={20} rx={4} className={`sg-val-box ${out ? 'bad' : l.tone ?? 'ok'}`} />
              <text x={L + 52} y={py - 10} textAnchor="middle" className="sg-val">
                {fmt(yv, ay.unit)}
              </text>
              {k === 0 && (
                <>
                  <rect x={px - 40} y={B - 26} width={80} height={20} rx={4} className="sg-val-box ok" />
                  <text x={px} y={B - 12} textAnchor="middle" className="sg-val">
                    {fmt(st.x!, ax.unit)}
                  </text>
                </>
              )}
            </g>
          );
        })}
    </svg>
  );
}
