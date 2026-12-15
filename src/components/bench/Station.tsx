import { lazy, Suspense, useState, useEffect, useRef } from 'react';
import { Markdown } from '../../lib/Markdown';
import { cue } from '../../lib/audio/sound';
import {
  answers,
  checkStation,
  hints,
  initial,
  lamp,
  setups,
  step,
  type StationCard,
  type Action,
} from '../../../content/station';
import { Press } from './Press';
import { Drawing, Section } from './Sections';
import { Flow, Lamp } from './Circuit';
const Equipment = lazy(() => import('./Equipment'));

function TestBank({ closed }: { closed: boolean }) {
  return (
    <svg viewBox="0 0 510 196" fontSize="16" fill="#26394b" fontWeight="bold" aria-label="Three test lamps">
      <text x="12" y="24">
        +24 V
      </text>
      <text x="12" y="184">
        0 V
      </text>
      <path d="M75 18 H429 M75 180 H429" stroke="#26394b" strokeWidth="3" fill="none" />
      {closed && <Flow d="M75 18 H415 M415 180 H75" />}
      {[0, 1, 2].map((i) => (
        <g key={i} transform={`translate(${115 + i * 150} 0)`}>
          <path
            d="M0 18 V53 M-16 51 L0 82 V109 M0 149 V180"
            stroke={closed ? '#007759' : '#26394b'}
            strokeWidth="3"
            fill="none"
          />
          {closed && <Flow d="M0 18 V109 M0 149 V180" />}
          <text x="14" y="49">
            {1 + i * 2}/L{i + 1}
          </text>
          <text x="14" y="94">
            {2 + i * 2}/T{i + 1}
          </text>
          <Lamp x={0} y={129} on={closed} />
        </g>
      ))}
    </svg>
  );
}

export function Station({ card, onPass }: { card: StationCard; onPass: (solution: boolean) => void }) {
  const { device: d, page } = card;
  const task = page === 'challenge',
    drawing = task || page === 'drawing',
    inside = page === 'section';
  const panel = d === 'panel',
    rail = d === 'rail',
    relay = d === 'relay',
    stop = d === 'stop',
    main = d === 'contactor';
  const [choice, choose] = useState(task ? (stop ? 2 : 0) : panel && !drawing ? 0 : answers[d]);
  const [s, set] = useState(initial),
    [shown, show] = useState(false),
    [passed, pass] = useState(false),
    [msg, tell] = useState('');
  const [play, auto] = useState(inside && !matchMedia('(prefers-reduced-motion: reduce)').matches);
  const lit = lamp(d, choice, s);
  const prev = useRef(false);
  useEffect(() => {
    if (prev.current !== s.run) {
      cue(relay ? 'relay' : main ? (s.run ? 'close' : 'open') : 'tick');
      prev.current = s.run;
    }
  }, [s.run, d]);
  function act(a: Action) {
    auto(false);
    tell('');
    set((old) => step(d, choice, old, a));
  }
  useEffect(() => {
    if (!play) return;
    const id = setInterval(
      () =>
        set((old) =>
          relay
            ? { ...initial, start: !old.start, run: !old.start }
            : step(d, choice, old, panel || stop ? (old.stop ? 'restore' : 'stop') : old.start ? 'release' : 'press'),
        ),
      2100,
    );
    return () => clearInterval(id);
  }, [play, d, choice]);
  const simple = (relay || stop) && !drawing;
  function check() {
    const fail = checkStation(d, choice);
    if (fail) {
      cue('retry');
      set(fail.state);
      tell(fail.message);
    } else {
      cue('correct');
      tell('All checks passed. Try it once more by hand.');
      pass(true);
      onPass(shown);
    }
  }
  return (
    <section className="bench">
      {task ? <strong className="ex-badge">Challenge</strong> : <h2>{card.title}</h2>}
      <div className="bench-layout">
        <div>
          <Suspense fallback={<p>Loading model…</p>}>
            <Equipment
              fallback={<Section device={d} s={s} lit={lit} />}
              route={rail ? choice : undefined}
              device={d}
              marked={drawing}
              active={s.run}
              lit={lit}
              held={main ? s.start : s.stop}
            />
          </Suspense>
          <span className="state" aria-live="polite">
            {panel
              ? 'Selector ' + (s.stop ? '1' : '0')
              : rail
                ? inside
                  ? s.start
                    ? 'Clamps seated'
                    : 'Clamps raised'
                  : 'Supply on'
                : stop
                  ? s.stop
                    ? 'Mushroom latched'
                    : 'Mushroom released'
                  : main && s.stop
                    ? 'Carrier blocked'
                    : s.run
                      ? 'Pulled in'
                      : 'Released'}
            {drawing || panel ? ' · Lamp ' + (lit ? 'lit' : 'off') : ''}
            {drawing && (
              <>
                {' · S1 ' + (s.start ? 'pressed' : 'released')}
                {relay ? ' · S2 ' + (s.stop ? 'pressed' : 'released') : ''}
              </>
            )}
          </span>
          <div className="bench-row">
            {panel && <button onClick={() => act(s.stop ? 'restore' : 'stop')}>Turn to {s.stop ? '0' : '1'}</button>}
            {((!panel && (!stop || drawing)) || (panel && drawing)) && !rail && (
              <Press
                name={drawing ? 'S1' : ''}
                down={s.start}
                change={(v) => {
                  if (simple && relay) {
                    auto(false);
                    set({ ...initial, start: v, run: v });
                  } else act(v ? 'press' : 'release');
                }}
              />
            )}
            {rail &&
              (inside ? (
                <button onClick={() => act(s.start ? 'release' : 'press')}>
                  {s.start ? 'Raise clamps' : 'Seat clamps'}
                </button>
              ) : (
                drawing && <Press name="S1" down={s.start} change={(v) => act(v ? 'press' : 'release')} />
              ))}
            {relay && drawing && <Press name="S2" down={s.stop} change={(v) => act(v ? 'stop' : 'restore')} />}
            {stop && (
              <button onClick={() => act(s.stop ? 'restore' : 'stop')}>
                {s.stop ? 'Twist to release' : 'Press mushroom'}
              </button>
            )}
            {main && drawing && (
              <button onClick={() => act(s.stop ? 'restore' : 'stop')}>
                {s.stop ? 'Free carrier' : 'Block carrier'}
              </button>
            )}
            {inside && <button onClick={() => auto(!play)}>{play ? 'Pause' : 'Play'}</button>}
          </div>
          {drawing && main && <TestBank closed={s.run} />}
          {drawing && (
            <div className="bench-row">
              {setups[d].map((option, i) => (
                <button
                  key={i}
                  disabled={passed}
                  onClick={() => {
                    choose(i);
                    set((prev) => step(d, i, main || panel || rail ? prev : initial, 'on'));
                    tell('');
                  }}
                  aria-pressed={i === choice}
                >
                  {option}
                </button>
              ))}
            </div>
          )}
        </div>
        <div>
          <Markdown>{card.body}</Markdown>
          {inside && <Section device={d} s={s} lit={lit} />}
          {drawing && <Drawing device={d} s={s} choice={choice} lit={lit} />}
          {task && (
            <>
              <div className="bench-row">
                <button className="action" disabled={passed} onClick={check}>
                  Check circuit
                </button>
                <button onClick={() => show(true)}>See solution</button>
              </div>
              <div role="status">{msg}</div>
              {shown && <p>{hints[d]}</p>}
            </>
          )}
        </div>
      </div>
    </section>
  );
}
