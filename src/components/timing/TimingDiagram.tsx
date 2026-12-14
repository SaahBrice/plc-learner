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
  /** per-signal drawing options for numeric lanes (animations) */
  lanes?: Record<string, LaneOpts>;
}

export interface LaneOpts {
  range?: [number, number];
  guides?: { v: number; label: string }[];
  tall?: boolean;
}

const TALL = 140;

const LANE = 62;

const PAD_R = 14;


function niceStep(span: number) {
  const target = span / 6;
  const steps = [10, 20, 50, 100, 200, 500, 1000, 2000, 5000, 10000, 20000, 30000, 60000];
  return steps.find((s) => s >= target) ?? 60000;
}

const fmtT = (ms: number, step: number) => (step < 100 ? `${ms} ms` : step < 1000 ? `${(ms / 1000).toFixed(1)} s` : `${Math.round(ms / 1000)} s`);

export function TimingDiagram({ trace, signals, from, to, marks = [], width = 900, now, cursor, lanes = {} }: Props) {
  const all = new Map(trace.signals.map((s) => [s.name, s]));
  const names = (signals ?? trace.signals.map((s) => s.name)).filter((n) => all.has(n));
  const t0 = from ?? trace.start;
  const t1 = Math.max(to ?? trace.end, t0 + 100);
  const AXIS_H = cursor ? 65 : 32;
  const LABEL_W = Math.max(140,...names.map(n=>n.length*9.2+18));
  const guideWidth = Math.max(0,...Object.values(lanes).flatMap(l=>l.guides?.map(g=>g.label.length*9.2+22)??[]));
  const plotW = width - LABEL_W - PAD_R - guideWidth;
  const xOf = (t: number) => LABEL_W + ((Math.min(Math.max(t, t0), t1) - t0) / (t1 - t0)) * plotW;
  const laneH = names.map((n) => (lanes[n]?.tall ? TALL : LANE));
  const laneY = laneH.map((_, i) => laneH.slice(0, i).reduce((a, b) => a + b, 0));
  const height = laneY.length ? laneY[laneY.length - 1] + laneH[laneH.length - 1] + AXIS_H : AXIS_H;
  const step = niceStep(t1 - t0);

  const lane = (s: Signal, i: number) => {
    const opt = lanes[s.name] ?? {};
    const yTop = laneY[i] + 8;
    const yBot = laneY[i] + laneH[i] - 8;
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
      let lo = opt.range ? opt.range[0] : Math.min(...nums);
      let hi = opt.range ? opt.range[1] : Math.max(...nums);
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
      for (const [k, g] of (opt.guides ?? []).entries())
        els.push(
          <g key={`g${k}`}>
            <line x1={LABEL_W} y1={yv(g.v)} x2={LABEL_W + plotW} y2={yv(g.v)} className="td-guide" />
            <text x={LABEL_W + plotW + 9} y={yv(g.v) + 5} className="td-guide-t">
              {g.label}
            </text>
          </g>,
        );
      els.push(<path key="l" d={d} className="td-line num" />);
      const lastV = segs.length ? segs[segs.length - 1][1] : undefined;
      if (lastV !== undefined)
        els.push(
          <text key="v" x={8} y={yTop + 39} className={opt.tall ? 'td-val big' : 'td-val'}>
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
          <text x={xOf(t)} y={height - 8} textAnchor={xOf(t) > width - 30 ? "end" : "middle"} className="td-tick">
            {fmtT(t, step)}
          </text>
        </g>
      ))}
      {marks.map((m, i) => {
        const li = names.indexOf(m.key);
        if (li < 0) return null;
        const yTop = laneY[li] + 4;
        const x = xOf(m.at);
        const xe = Math.max(xOf(m.end), x + 4);
        return (
          <g key={i}>
            <rect x={x - 2} y={yTop} width={xe - x + 4} height={laneH[li] - 8} className={m.passed ? 'td-mark ok' : 'td-mark bad'} />
            {!m.passed && m.failedAt !== undefined && <line x1={xOf(m.failedAt)} y1={0} x2={xOf(m.failedAt)} y2={height - AXIS_H} className="td-fail" />}
          </g>
        );
      })}
      {names.map((n, i) => lane(all.get(n)!, i))}
      {now !== undefined && <line x1={xOf(now)} y1={0} x2={xOf(now)} y2={height - AXIS_H} className="td-now" />}
      {cursor &&
        (() => {
          const x = xOf(cursor.at);
          const w = cursor.label.length * 9.3 + 16;
          // flip the label to the left of the cursor near the right edge
          const bx = x + 4 + w > width - 2 ? Math.max(1,x - 4 - w) : x + 4;
          return (
            <g>
              <line x1={x} y1={0} x2={x} y2={height - AXIS_H} className="td-cursor" />
              <rect x={bx} y={height - AXIS_H + 4} width={w} height={26} rx={4} className="td-cursor-box" />
              <text x={bx + 6} y={height - AXIS_H + 23} className="td-cursor-t">
                {cursor.label}
              </text>
            </g>
          );
        })()}
    </svg>
  );
}
