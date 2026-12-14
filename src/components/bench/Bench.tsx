import { lazy, Suspense, useState, useEffect } from 'react';
import { mate, cases, closed, conducts, type BenchCard, type Wiring, type Pin, pins } from '../../../content/bench';
import { Markdown } from '../../lib/Markdown';
import { cue } from '../../lib/audio/sound';
import './bench.css';

const ButtonView = lazy(() => import('./ButtonView'));
const green = '#007759',
  grey = '#495666';
function Contact({ x, y, a, b, down, label }: { x: number; y: number; a: Pin; b: Pin; down: boolean; label?: string }) {
  if (!mate(a, b) && !mate(b, a))
    return (
      <g transform={`translate(${x} ${y})`}>
        <path d="M-70 0 H-48 M48 0 H70" stroke={grey} strokeWidth="3" />
        <text textAnchor="middle" y="6" fill={grey}>
          {a} · {b}
        </text>
        <text textAnchor="middle" y="34" fill={grey}>
          {a === b ? 'Same terminal' : 'Separate blocks'}
        </text>
      </g>
    );
  const on = conducts(a, b, down);
  return (
    <g transform={`translate(${x} ${y})`} stroke={on ? green : grey} strokeWidth="3" fill="white">
      <path d="M-70 0 H-28 M28 0 H70" />
      <path d={on ? 'M-28 0 L32 0' : 'M-28 0 L22 -27'} />
      {[-28, 28].map((v) => (
        <circle key={v} cx={v} r="4" />
      ))}
      <g fill="#203044" stroke="none" textAnchor="middle" fontSize="18">
        <text x="-46" y="-10">
          {a}
        </text>
        <text x="46" y="-10">
          {b}
        </text>
        <text y="26" fill={on ? green : grey}>
          {label} {on ? 'closed' : 'open'}
        </text>
      </g>
    </g>
  );
}
function Circuit({ w, first, second, two }: { w: Wiring; first: boolean; second: boolean; two: boolean }) {
  const split = two && w.link === 'parallel';
  const ok = closed(w, first, second, two);
  const y = split ? 50 : 90;
  return (
    <svg viewBox="0 0 420 226" role="img" aria-label="Test circuit">
      <g stroke={ok ? green : grey} strokeWidth="3" fill="none">
        <path d="M124 200 H27 V90 H50 M370 90 H393 V200 H296" />
        {split ? (
          <path d="M50 90 H100 V50 H140 M100 90 V145 H140 M280 50 H320 V145 H280 M320 90 H370" />
        ) : two ? (
          <path d="M190 90 H230" />
        ) : (
          <path d="M50 90 H140 M280 90 H370" />
        )}
      </g>
      {split && [100, 320].map((x) => <circle key={x} cx={x} cy={90} r={5} fill={grey} />)}
      <Contact x={two && !split ? 120 : 210} y={y} a={w.a} b={w.b} down={first} label={two ? 'S1' : ''} />
      {two && (
        <Contact
          x={split ? 210 : 300}
          y={split ? 145 : 90}
          a={w.second}
          b={w.second === 13 ? 14 : 22}
          down={second}
          label="S2"
        />
      )}
      <rect x="124" y="182" width="172" height="38" rx="5" fill={ok ? green : grey} />
      <text x="210" y="207" textAnchor="middle" fill="white" fontWeight="bold" fontSize="18">
        {ok ? 'Path complete' : 'No path'}
      </text>
    </svg>
  );
}
const start: Wiring = { a: 13, b: 14, second: 13, link: 'series' };
export function Bench({ card, onPass }: { card: BenchCard; onPass: (solution: boolean) => void }) {
  const { view, job } = card;
  const [w, set] = useState<Wiring>(
    view === 'parallel' && !job ? { ...start, link: 'parallel' } : job === 'call' ? { ...start, b: 22 } : start,
  );
  const [first, press] = useState(false),
    [second, other] = useState(false);
  const [cut, section] = useState(view === 'inside' || view === 'test');
  const [playing, play] = useState(view === 'inside' && !matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [shown, show] = useState(false),
    [passed, pass] = useState(false);
  const [message, tell] = useState('');
  const two = view === 'series' || view === 'parallel';
  const numbered = !['outside', 'inside', 'test'].includes(view);
  const named = view === 'named' || two;
  const wire = view === 'wire' || named;
  const update = (patch: Partial<Wiring>) => {
    set({ ...w, ...patch });
    tell('');
    cue('tick');
  };
  function toggle(b = false) {
    cue((b ? second : first) ? 'up' : 'down');
    if (b) other(!second);
    else press(!first);
  }
  useEffect(() => {
    if (!playing) return;
    const id = setInterval(() => toggle(), 2200);
    return () => clearInterval(id);
  }, [playing, first]);
  function check() {
    if (!job) return;
    const miss = cases(job).find((t) => closed(w, t.first, t.second, two) !== t.expected);
    if (miss) {
      press(miss.first);
      other(miss.second);
      cue('retry');
      tell(
        (two
          ? 'S1 ' + (miss.first ? 'down' : 'up') + ', S2 ' + (miss.second ? 'down' : 'up')
          : miss.first
            ? 'Pressed'
            : 'Released') +
          '. ' +
          (miss.expected ? 'The path should be complete.' : 'The path should be broken.'),
      );
    } else {
      pass(true);
      cue('correct');
      tell(two ? 'All four combinations work.' : 'Both positions work.');
      onPass(shown);
    }
  }
  const pair = (a: Pin) => ({ a, b: (a === 13 ? 14 : 22) as Pin });
  function choices<T extends string | number>(
    label: string,
    values: readonly T[],
    current: T,
    change: (v: T) => void,
    labels?: string[],
  ) {
    return (
      <div className="bench-row">
        <strong>{label}</strong>
        {values.map((v, i) => (
          <button
            key={v}
            disabled={passed || (label === 'Lead A' && v === w.b) || (label === 'Lead B' && v === w.a)}
            aria-pressed={current === v}
            onClick={() => change(v)}
          >
            {labels?.[i] ?? v}
          </button>
        ))}
      </div>
    );
  }
  return (
    <section className="bench">
      {job ? <strong className="ex-badge">Challenge</strong> : <h2>{card.title}</h2>}
      <div className="bench-layout">
        <div>
          {!two && (
            <Suspense fallback={<p>Loading model…</p>}>
              <ButtonView wiring={wire || view === 'test' ? w : undefined} numbered={numbered} cut={cut} down={first} />
            </Suspense>
          )}
          {two && <Circuit w={w} first={first} second={second} two />}
          <div className="bench-row">
            <button
              className="action"
              aria-pressed={first}
              onClick={() => {
                play(false);
                toggle();
              }}
            >
              {first ? 'Release' : 'Press'}
              {named ? ' S1' : ''}
            </button>
            {two ? (
              <button className="action" aria-pressed={second} onClick={() => toggle(true)}>
                {second ? 'Release' : 'Press'} S2
              </button>
            ) : (
              <button onClick={() => section(!cut)}>{cut ? 'Show outside' : 'Cut away'}</button>
            )}
            {view === 'inside' && <button onClick={() => play(!playing)}>{playing ? 'Pause' : 'Play'}</button>}
            <span aria-live="polite">
              {two ? 'S1 ' : ''}
              {first ? 'Down' : 'Up'}
              {two ? (second ? ' · S2 down' : ' · S2 up') : ''}
            </span>
          </div>
        </div>
        <div>
          <Markdown>{card.body}</Markdown>
          {view === 'symbol' && (
            <svg viewBox="0 0 400 106" aria-label="Contacts on the two blocks">
              <Contact x={100} y={56} a={13} b={14} down={first} />
              <Contact x={300} y={56} a={21} b={22} down={first} />
            </svg>
          )}
          {view === 'test' && (
            <>
              {choices('Test', [13, 21] as const, w.a, (v) => update(pair(v)), ['Upper block', 'Lower block'])}
              <output>{conducts(w.a, w.b, first) ? 'Continuity · path complete' : 'Open · no path'}</output>
            </>
          )}
          {wire && !two && (
            <>
              <Circuit w={w} first={first} second={false} two={false} />
              {named && !job ? (
                choices('S1', [13, 21] as const, w.a, (v) => update(pair(v)), ['13–14 · NO', '21–22 · NC'])
              ) : (
                <>
                  {choices('Lead A', pins, w.a, (a) => update({ a }))}
                  {choices('Lead B', pins, w.b, (b) => update({ b }))}
                </>
              )}
            </>
          )}
          {two && (
            <>
              {choices('S1', [13, 21] as const, w.a, (v) => update(pair(v)), ['13–14 · NO', '21–22 · NC'])}
              {choices('S2', [13, 21] as const, w.second, (second) => update({ second }), ['13–14 · NO', '21–22 · NC'])}
              {view === 'parallel' &&
                choices('Paths', ['series', 'parallel'] as const, w.link, (link) => update({ link }), [
                  'Series',
                  'Parallel',
                ])}
            </>
          )}
          {job && (
            <>
              <div className="bench-row">
                <button className="action" disabled={passed} onClick={check}>
                  Check circuit
                </button>
                <button onClick={() => show(true)}>See solution</button>
              </div>
              <div role="status">{message}</div>
              {shown && (
                <p>
                  {job === 'rest'
                    ? 'Use the lower block. Its bridge touches both sides until you press.'
                    : job === 'call'
                      ? 'Put one lead on 13 and the other on 14. The bridge closes that gap when you press.'
                      : 'Use series. Choose 13–14 on S1 and 21–22 on S2. Now S2 can interrupt the only path even while S1 is down.'}
                </p>
              )}
            </>
          )}
        </div>
      </div>
    </section>
  );
}
