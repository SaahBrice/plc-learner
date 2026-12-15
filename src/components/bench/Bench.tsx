import { lazy, Suspense, useState, useEffect } from 'react';
import { firstFailure, jobs, conducts, type BenchCard, type Wiring, type Pin, pins } from '../../../content/bench';
import { Markdown } from '../../lib/Markdown';
import { cue } from '../../lib/audio/sound';
import './bench.css';

const ButtonView = lazy(() => import('./ButtonView'));
import { Circuit, Symbols } from './Circuit';
import { Press } from './Press';
import { Detail, Meter } from './Instruments';
const start: Wiring = { a: 13, b: 14, second: 13, link: 'series' };
export function Bench({ card, onPass }: { card: BenchCard; onPass: (solution: boolean) => void }) {
  const { view, job } = card;
  const [door, openDoor] = useState<'front' | 'back' | undefined>(view === 'outside' ? 'front' : undefined);
  const [w, set] = useState<Wiring>(
    job ? jobs[job].starter : view === 'parallel' ? { ...start, link: 'parallel' } : start,
  );
  const [first, press] = useState(false),
    [second, other] = useState(false);
  const [cut, section] = useState(view === 'inside');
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
    const miss = firstFailure(job, w);
    if (miss) {
      press(miss.first);
      other(miss.second);
      cue('retry');
      tell(
        (two
          ? 'S1 ' + (miss.first ? 'pressed' : 'released') + ', S2 ' + (miss.second ? 'pressed' : 'released')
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
          {view === 'test' && !cut ? (
            <Meter upper={w.a === 13} connected={conducts(w.a, w.b, first)} />
          ) : (
            !two && (
              <Suspense fallback={<p>Loading model…</p>}>
                <ButtonView door={door} wiring={wire ? w : undefined} numbered={numbered} cut={cut} down={first} />
              </Suspense>
            )
          )}
          {two && <Circuit w={w} first={first} second={second} two />}
          {view === 'outside' && (
            <div className="bench-row">
              <button aria-pressed={door === 'front'} onClick={() => openDoor('front')}>
                Front
              </button>
              <button aria-pressed={door === 'back'} onClick={() => openDoor('back')}>
                Open door
              </button>
              <button aria-pressed={!door} onClick={() => openDoor(undefined)}>
                Close-up
              </button>
            </div>
          )}
          <span className="state" aria-live="polite">
            {named ? 'S1' : 'Button'} {first ? 'pressed' : 'released'}
            {two ? ' · S2 ' + (second ? 'pressed' : 'released') : ''}
          </span>
          <div className="bench-row">
            <Press
              name={named ? 'S1' : ''}
              down={first}
              change={(v) => {
                play(false);
                press(v);
              }}
            />
            {!two && !door && view !== 'test' && (
              <button onClick={() => section(!cut)}>{cut ? 'Show outside' : 'Cut away'}</button>
            )}
            {view === 'inside' && <button onClick={() => play(!playing)}>{playing ? 'Pause' : 'Play'}</button>}
          </div>
          {two && (
            <div className="bench-row">
              <Press name="S2" down={second} change={other} />
            </div>
          )}
        </div>
        <div>
          <Markdown>{card.body}</Markdown>
          {cut && !door && <Detail down={first} />}
          {view === 'symbol' && <Symbols down={first} />}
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
              {shown && <p>{jobs[job].explanation}</p>}
            </>
          )}
        </div>
      </div>
    </section>
  );
}
