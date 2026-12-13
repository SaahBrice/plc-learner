import { useState } from 'react';
import type { Quiz } from '../../../content/types';
import { CodeBlock } from '../../lib/highlight';
import type { KindProps } from './QuizCard';

type Q = Extract<Quiz, { kind: 'output' }>;
const norm = (s: string) => s.replace(/\r/g, '').split('\n').map((l) => l.trimEnd()).join('\n').trim();

export function PredictOutput({ quiz, checked, onChange }: KindProps<Q>) {
  const [v, setV] = useState('');
  const right = norm(v) === norm(quiz.answer);
  return (
    <div className="predict">
      <CodeBlock code={quiz.code} />
      <label className="predict-label">Output (one line per line):</label>
      <textarea
        className={`predict-input ${checked ? (right ? 'right' : 'wrong') : ''}`}
        value={v}
        disabled={checked}
        spellCheck={false}
        rows={Math.max(2, quiz.answer.split('\n').length + 1)}
        onChange={(e) => { setV(e.target.value); onChange(e.target.value.trim() ? norm(e.target.value) === norm(quiz.answer) : null); }}
        placeholder="Type exactly what the program prints…"
      />
      {checked && !right && (
        <div className="predict-answer"><label>Correct output</label><pre>{quiz.answer}</pre></div>
      )}
    </div>
  );
}
