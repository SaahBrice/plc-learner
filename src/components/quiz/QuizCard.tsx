import { AnimatePresence, motion } from 'framer-motion';
import { useState } from 'react';
import type { Quiz } from '../../../content/types';
import { CodeBlock } from '../../lib/highlight';
import { LadderStatic } from '../ladder/LadderStatic';
import { Markdown } from '../../lib/Markdown';
import { TermText } from '../../lib/terms';
import { FillBlank } from './FillBlank';
import { MultipleChoice } from './MultipleChoice';
import { PickQuiz } from './PickQuiz';
import { PredictQuiz } from './PredictQuiz';
import { ReorderLines } from './ReorderLines';

export interface KindProps<Q> { quiz: Q; checked: boolean; onChange: (correct: boolean | null) => void }

const LABEL: Record<Quiz['kind'], string> = { mcq: 'Choose one', fill: 'Fill in the blanks', order: 'Put in order', predict: 'Predict what the PLC does', pick: 'Click on the drawing' };

export function QuizCard({ quiz, onResult, retry }: { quiz: Quiz; onResult: (correct: boolean) => void; retry?: boolean }) {
  const [value, setValue] = useState<boolean | null>(null);
  const [checked, setChecked] = useState(false);

  const check = () => { if (value === null) return; setChecked(true); onResult(value); };

  return (
    <div className="quiz">
      <div className="quiz-kind">{retry ? '↻ Try again · ' : ''}{LABEL[quiz.kind]}</div>
      <div className="quiz-q"><Markdown>{quiz.question}</Markdown></div>
      {quiz.kind === 'mcq' && quiz.src && (quiz.src.lang === 'st' ? <CodeBlock code={quiz.src.code} /> : <LadderStatic text={quiz.src.text} vars={quiz.src.vars} />)}
      {quiz.kind === 'mcq' && <MultipleChoice quiz={quiz} checked={checked} onChange={setValue} />}
      {quiz.kind === 'fill' && <FillBlank quiz={quiz} checked={checked} onChange={setValue} />}
      {quiz.kind === 'order' && <ReorderLines quiz={quiz} checked={checked} onChange={setValue} />}
      {quiz.kind === 'predict' && <PredictQuiz quiz={quiz} checked={checked} onChange={setValue} />}
      {quiz.kind === 'pick' && <PickQuiz quiz={quiz} checked={checked} onChange={setValue} />}
      {!checked && (
        <button className="btn primary check" disabled={value === null} onClick={check}>Check</button>
      )}
      <AnimatePresence>
        {checked && (
          <motion.div className={`feedback ${value ? 'ok' : 'bad'}`} initial={{ opacity: 0, y: 14, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }}>
            <div className="feedback-title">{value ? '✓ Correct!' : '✗ Not quite'}</div>
            <div className="feedback-body"><TermText text={quiz.explain} /></div>
            {!value && <div className="feedback-note">This question will come back at the end of the lesson.</div>}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
