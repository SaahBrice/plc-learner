// Predict: read a program and an input timeline, then say what the PLC does.
// The answer key is computed by running the program, and the timing diagram afterwards shows why.
import { useMemo, useState } from 'react';
import { answerMatches, simulatePredict } from '../../../content/predict';
import type { Quiz } from '../../../content/types';
import { formatValue } from '../../../engine/types';
import { CodeBlock } from '../../lib/highlight';
import { LadderStatic } from '../ladder/LadderStatic';
import { TimingDiagram } from '../timing/TimingDiagram';
import type { KindProps } from './QuizCard';

type Q = Extract<Quiz, { kind: 'predict' }>;

const sec = (ms: number) => `${(ms / 1000).toFixed(ms % 1000 ? (ms % 100 ? 2 : 1) : 0)} s`;

export function PredictQuiz({ quiz, checked, onChange }: KindProps<Q>) {
  const sim = useMemo(() => {
    try {
      return simulatePredict(quiz);
    } catch (e) {
      return { error: (e as Error).message };
    }
  }, [quiz]);
  const [vals, setVals] = useState<string[]>(() => quiz.ask.map(() => ''));
  if ('error' in sim) return <div className="minilab-error">This question could not run: {sim.error}</div>;

  const set = (i: number, v: string) => {
    const next = vals.map((x, k) => (k === i ? v : x));
    setVals(next);
    onChange(next.every((x) => x.trim() !== '') ? next.every((x, k) => answerMatches(sim.answers[k], x, quiz.ask[k].tol)) : null);
  };
  const signals = quiz.show ?? [...new Set([...quiz.steps.flatMap((s) => Object.keys(s.set ?? {})), ...quiz.ask.map((a) => a.key)])];

  return (
    <div className="predict">
      <div className="predict-prog">{quiz.src.lang === 'st' ? <CodeBlock code={quiz.src.code} /> : <LadderStatic text={quiz.src.text} vars={quiz.src.vars} />}</div>
      <div className="predict-timeline">
        <div className="predict-label">What happens</div>
        <ol>
          {quiz.steps
            .filter((s) => s.set || s.fault || s.powerCycle || s.note)
            .map((s, i) => (
              <li key={i}>
                <span className="mono pt-at">{sec(s.at)}</span>
                {s.note ? (
                  <span>{s.note}</span>
                ) : (
                  <span>
                    {Object.entries(s.set ?? {}).map(([k, v]) => (
                      <code key={k}>
                        {k} := {formatValue(v)}
                      </code>
                    ))}
                    {s.powerCycle && <code>PLC power cycled</code>}
                    {Object.keys(s.fault ?? {}).map((f) => (
                      <code key={f}>fault: {f}</code>
                    ))}
                  </span>
                )}
              </li>
            ))}
        </ol>
      </div>
      <div className="predict-asks">
        {quiz.ask.map((a, i) => {
          const exp = sim.answers[i];
          const ok = checked && answerMatches(exp, vals[i], a.tol);
          const isBool = typeof exp === 'boolean';
          return (
            <div key={i} className={`pa ${checked ? (ok ? 'right' : 'wrong') : ''}`}>
              <span className="pa-label">{a.label ?? `${a.key} at ${sec(a.at)}`}</span>
              {isBool ? (
                <span className="pa-bool">
                  {['TRUE', 'FALSE'].map((b) => (
                    <button key={b} className={`pa-btn ${vals[i] === b ? 'on' : ''} ${b === 'TRUE' ? 't' : 'f'}`} disabled={checked} onClick={() => set(i, b)}>
                      {b}
                    </button>
                  ))}
                </span>
              ) : (
                <input className="pa-num mono" value={vals[i]} disabled={checked} inputMode="decimal" onChange={(e) => set(i, e.target.value)} placeholder="value" />
              )}
              {checked && !ok && <span className="pa-answer">It was {formatValue(exp)}</span>}
            </div>
          );
        })}
      </div>
      {checked && (
        <div className="predict-trace">
          <TimingDiagram
            trace={sim.trace}
            signals={signals}
            to={sim.end}
            width={900}
            marks={quiz.ask.map((a, i) => ({ key: a.key, at: a.at, end: a.at + 20, passed: answerMatches(sim.answers[i], vals[i], a.tol) }))}
          />
        </div>
      )}
    </div>
  );
}
