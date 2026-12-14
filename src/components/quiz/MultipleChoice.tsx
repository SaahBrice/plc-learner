import { cue } from '../../lib/audio/sound';
import { motion } from 'framer-motion';
import { useState } from 'react';
import type { Quiz } from '../../../content/types';
import type { KindProps } from './QuizCard';

type Q = Extract<Quiz, { kind: 'mcq' }>;

export function MultipleChoice({ quiz, checked, onChange }: KindProps<Q>) {
  const [pick, setPick] = useState<number | null>(null);
  return (
    <div className="options">
      {quiz.options.map((o, k) => {
        const state = checked ? (k === quiz.answer ? 'right' : k === pick ? 'wrong' : 'dim') : k === pick ? 'picked' : '';
        return (
          <motion.button
            key={k}
            className={`option ${state}`}
            disabled={checked}
            onClick={() => { cue('tick'); setPick(k); onChange(k === quiz.answer); }}
            whileHover={checked ? undefined : { x: 4 }}
            whileTap={checked ? undefined : { scale: 0.98 }}
            animate={checked && k === pick && k !== quiz.answer ? { x: [0, -6, 6, -4, 4, 0] } : {}}
          >
            <span className="option-key">{String.fromCharCode(65 + k)}</span>
            <code className="option-text">{o}</code>
          </motion.button>
        );
      })}
    </div>
  );
}
