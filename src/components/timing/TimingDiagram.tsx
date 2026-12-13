// Timing diagram: one lane per signal. BOOL lanes are step traces, numbers are line traces.
// Graded results add expectation windows (green when met, red when not) and a marker at the first failure.
import type { Signal, TraceData } from '../../../engine/trace';
import { formatValue, type Value } from '../../../engine/types';

export interface Mark {
  key: string;
  at: number;
  end: number;
  passed: boolean;
  label?: string;
  failedAt?: number;
}

interface Props {
  trace: TraceData;
  /** signals to draw, in order; default all */
  signals?: string[];
  /** visible time window; default the whole trace */
  from?: number;
  to?: number;
  marks?: Mark[];
  width?: number;
  /** current time cursor (live) */
  now?: number;
  /** a labelled cursor (animations) */
  cursor?: { at: number; label: string };
}

const LANE = 40;
const LABEL_W = 132;
const PAD_R = 14;
const AXIS_H = 28;

function niceStep(span: number) {
  const target = span / 8;
  const steps = [10, 20, 50, 100, 200, 500, 1000, 2000, 5000, 10000, 20000, 30000, 60000];
  return steps.find((s) => s >= target) ?? 60000;
}

const fmtT = (ms: number, step: number) => (step < 1000 ? `${(ms / 1000).toFixed(step < 100 ? 2 : 1)} s` : `${Math.round(ms / 1000)} s`);

export function TimingDiagram({ trace, signals, from, to, marks = [], width = 900, now, cursor }: Props) {
  const all = new Map(trace.signals.map((s) => [s.name, s]));
  const names = (signals ?? trace.signals.map((s) => s.name)).filter((n) => all.has(n));
  const t0 = from ?? trace.start;
  const t1 = Math.max(to ?? trace.end, t0 + 100);
  const plotW = width - LABEL_W - PAD_R;
  const xOf = (t: number) => LABEL_W + ((Math.min(Math.max(t, t0), t1) - t0) / (t1 - t0)) * plotW;
  const height = names.length * LANE + AXIS_H;
  const step = niceStep(t1 - t0);

  const lane = (s: Signal, i: number) => {
    const yTop = i * LANE + 8;
    const yBot = yTop + LANE - 16;
    const pts = s.points;
    // value at t0
    let start: Value | undefined;
    for (const [t, v] of pts) {
      if (t > t0) break;
      start = v;
    }
    const tEnd = Math.min(t1, trace.end);
    const segs: [number, Value][] = [];
    if (start !== undefined) segs.push([t0, start]);
    for (const [t, v] of pts) if (t > t0 && t <= tEnd) segs.push([t, v]);
    const els: JSX.Element[] = [];
    if (s.type === 'BOOL') {
      // one segment per level so TRUE draws in the power colour and FALSE in grey
      segs.forEach(([t, v], k) => {
        const x = xOf(t);
        const xn = k + 1 < segs.length ? xOf(segs[k + 1][0]) : xOf(tEnd);
        const y = v ? yTop : yBot;
        if (v) els.push(<rect key={`f${k}`} x={x} y={yTop} width={Math.max(0, xn - x)} height={yBot - yTop} className="td-fill" />);
        els.push(<line key={`h${k}`} x1={x} y1={y} x2={xn} y2={y} className={v ? 'td-line' : 'td-line low'} />);
        if (k + 1 < segs.length && !!segs[k + 1][1] !== !!v) els.push(<line key={`e${k}`} x1={xn} y1={yTop} x2={xn} y2={yBot} className="td-line" />);
      });
    } else {
      const nums = segs.map(([, v]) => Number(v));
      let lo = Math.min(...nums);
      let hi = Math.max(...nums);
      if (!Number.isFinite(lo)) lo = hi = 0;
      if (hi === lo) {
        hi += 1;
        lo -= 1;
      }
      const yv = (v: number) => yBot - ((v - lo) / (hi - lo)) * (yBot - yTop);
      let d = '';
      segs.forEach(([t, v], k) => {
        const x = xOf(t);
        const xn = k + 1 < segs.length ? xOf(segs[k + 1][0]) : xOf(tEnd);
        d += `${k === 0 ? 'M' : ' L'} ${x} ${yv(Number(v))} L ${xn} ${yv(Number(v))}`;
      });
      els.push(<path key="l" d={d} className="td-line num" />);
      const lastV = segs.length ? segs[segs.length - 1][1] : undefined;
      if (lastV !== undefined)
        els.push(
          <text key="v" x={LABEL_W + plotW - 4} y={yTop + 10} textAnchor="end" className="td-val">
            {formatValue(lastV, s.type)}
          </text>,
        );
    }
    return (
      <g key={s.name}>
        <line x1={LABEL_W} y1={yBot} x2={LABEL_W + plotW} y2={yBot} className="td-base" />
        <text x={8} y={yTop + 17} className="td-name">
          {s.name}
        </text>
        {els}
      </g>
    );
  };

  const ticks: number[] = [];
  for (let t = Math.ceil(t0 / step) * step; t <= t1; t += step) ticks.push(t);

  return (
    <svg width="100%" viewBox={`0 0 ${width} ${height}`} className="td" preserveAspectRatio="xMinYMin meet">
      {ticks.map((t) => (
        <g key={t}>
          <line x1={xOf(t)} y1={0} x2={xOf(t)} y2={height - AXIS_H + 4} className="td-grid" />
          <text x={xOf(t)} y={height - 8} textAnchor="middle" className="td-tick">
            {fmtT(t, step)}
          </text>
        </g>
      ))}
      {marks.map((m, i) => {
        const li = names.indexOf(m.key);
        if (li < 0) return null;
        const yTop = li * LANE + 4;
        const x = xOf(m.at);
        const xe = Math.max(xOf(m.end), x + 4);
        return (
          <g key={i}>
            <rect x={x - 2} y={yTop} width={xe - x + 4} height={LANE - 8} className={m.passed ? 'td-mark ok' : 'td-mark bad'} />
            {!m.passed && m.failedAt !== undefined && <line x1={xOf(m.failedAt)} y1={0} x2={xOf(m.failedAt)} y2={height - AXIS_H} className="td-fail" />}
          </g>
        );
      })}
      {names.map((n, i) => lane(all.get(n)!, i))}
      {now !== undefined && <line x1={xOf(now)} y1={0} x2={xOf(now)} y2={height - AXIS_H} className="td-now" />}
      {cursor && (
        <g>
          <line x1={xOf(cursor.at)} y1={0} x2={xOf(cursor.at)} y2={height - AXIS_H} className="td-cursor" />
          <rect x={xOf(cursor.at) + 4} y={height - AXIS_H - 22} width={cursor.label.length * 7.4 + 12} height={20} rx={4} className="td-cursor-box" />
          <text x={xOf(cursor.at) + 10} y={height - AXIS_H - 8} className="td-cursor-t">
            {cursor.label}
          </text>
        </g>
      )}
    </svg>
  );
}
