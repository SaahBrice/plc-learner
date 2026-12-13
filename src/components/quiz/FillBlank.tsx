import { useState } from 'react';
import type { Quiz } from '../../../content/types';
import type { KindProps } from './QuizCard';

type Q = Extract<Quiz, { kind: 'fill' }>;
const norm = (s: string) => s.trim().replace(/\s+/g, ' ').toLowerCase();
export const accepts = (spec: string, v: string) => spec.split('|').some((a) => norm(a) === norm(v));

export function FillBlank({ quiz, checked, onChange }: KindProps<Q>) {
  const parts = quiz.template.split('___');
  const [vals, setVals] = useState<string[]>(quiz.answers.map(() => ''));
  const update = (k: number, v: string) => {
    const next = vals.map((x, j) => (j === k ? v : x));
    setVals(next);
    onChange(next.some((x) => !x.trim()) ? null : next.every((x, j) => accepts(quiz.answers[j], x)));
  };
  return (
    <div className="fill">
      <pre className="fill-line">
        {parts.map((p, k) => (
          <span key={k}>
            {p}
            {k < parts.length - 1 && (
              <span className="blank-wrap">
                <input
                  className={`blank ${checked ? (accepts(quiz.answers[k], vals[k]) ? 'right' : 'wrong') : ''}`}
                  value={vals[k]}
                  disabled={checked}
                  autoFocus={k === 0}
                  spellCheck={false}
                  style={{ width: `${Math.max(5, vals[k].length + 3, quiz.answers[k].split('|')[0].length + 3)}ch` }}
                  onChange={(e) => update(k, e.target.value)}
                />
                {checked && !accepts(quiz.answers[k], vals[k]) && <span className="blank-fix">{quiz.answers[k].split('|')[0]}</span>}
              </span>
            )}
          </span>
        ))}
      </pre>
    </div>
  );
}
