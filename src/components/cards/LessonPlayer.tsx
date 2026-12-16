import {MeterDesk} from '../bench/MeterDesk'
import {SafetyBench} from '../bench/SafetyBench'
import {Gear} from '../bench/Gear'
import {TimerBench} from '../bench/TimerBench'
import {Instances} from './Instances'
import {MachineCard} from './MachineCard';
import { Field } from '../bench/Field';
import { Station } from '../bench/Station';
import { Bench } from '../bench/Bench';
// Plays a list of cards one at a time. Wrong quiz answers are re-queued at the end.
import { SoundButton } from '../SoundButton';
import { cue } from '../../lib/audio/sound';
import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useMemo, useState } from 'react';
import type { Card } from '../../../content/types';
import { QuizCard } from '../quiz/QuizCard';
import { ExerciseCard } from './ExerciseCard';
import { AnimationCard, SchematicCard, CautionCard, ProgramCard, TextCard, TipCard } from './SimpleCards';

export interface LessonOutcome { mistakes: string[]; usedSolution: boolean; stars: number }

interface Props {
  route?:boolean;
  cards: Card[];
  title: string;
  onExit: () => void;
  onFinish: (o: LessonOutcome) => void;
  onItemResult?: (id: string, correct: boolean) => void;
  startAt?: number; // jump straight to a card (URL ?card=N), handy for review
}

export function LessonPlayer({ route, cards, title, onExit, onFinish, onItemResult, startAt = 0 }: Props) {
  const [queue, setQueue] = useState<number[]>(() => cards.map((_, i) => i));
  const [pos, setPos] = useState(() => Math.max(0, Math.min(startAt, cards.length - 1)));
  const [done, setDone] = useState<Record<number, boolean>>({}); // position -> completed
  const [mistakes, setMistakes] = useState<string[]>([]);
  const [usedSolution, setUsedSolution] = useState(false);
  const [dir, setDir] = useState(1);

  const cardIdx = queue[pos];
  const card = cards[cardIdx];
  const isRetry = queue.indexOf(cardIdx) < pos;
  const interactive = (card.type==='field' && !!card.goal) || (card.type === 'station' && card.page==='challenge') || (card.type === 'bench' && !!card.job) || card.type === 'quiz' || card.type === 'exercise';
  const canContinue = !interactive || done[pos];
  const progress = (pos + (canContinue ? 1 : 0)) / queue.length;

  const result = (correct: boolean, id: string) => {
    cue(correct ? 'correct' : 'retry');
    setDone((d) => ({ ...d, [pos]: true }));
    onItemResult?.(id, correct);
    if (!correct) {
      setMistakes((m) => (m.includes(id) ? m : [...m, id]));
      setQueue((q) => [...q, cardIdx]);
    }
  };

  const next = () => {
    if (!canContinue) return;
    if (pos + 1 < queue.length) { cue('tick'); setDir(1); setPos(pos + 1); return; }
    const stars = usedSolution ? 1 : mistakes.length ? 2 : 3;
    cue('finish');
    onFinish({ mistakes, usedSolution, stars });
  };
  const back = () => { if (pos > 0) { cue('tick'); setDir(-1); setPos(pos - 1); } };

  // Enter = continue (only when not typing in an editor/input)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement;
      if (el.closest('button,.ld.editing,select')) return;
      if (e.key !== 'Enter' || e.ctrlKey || el.closest('input, textarea, .monaco-editor')) return;
      if (canContinue) { e.preventDefault(); next(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const body = useMemo(() => {
    switch (card.type) {
      case 'gear': return <Gear {...card}/>;
      case 'safetyBench': return <SafetyBench {...card}/>;
      case 'meterDesk': return <MeterDesk {...card}/>;
      case 'timerBench': return <TimerBench {...card}/>;
      case 'records': return <Instances {...card}/>;
      case 'machine': return <MachineCard {...card}/>;
      case 'field': return <Field card={card} onPass={sol => { if(sol) setUsedSolution(true); setDone(d => ({...d, [pos]: true})); }} />;
      case 'station': return <Station card={card} onPass={sol => { if(sol) setUsedSolution(true); setDone(d => ({...d, [pos]: true})); }} />;
      case 'bench': return <Bench card={card} onPass={sol => { if(sol) setUsedSolution(true); setDone(d => ({...d, [pos]: true})); }} />;
      case 'text': return <TextCard {...card} />;
      case 'tip': return <TipCard {...card} />;
      case 'caution': return <CautionCard {...card} />;
      case 'program': return <ProgramCard {...card} />;
      case 'animation': return <AnimationCard {...card} />;
      case 'schematic': return <SchematicCard {...card} />;
      case 'quiz': return <QuizCard quiz={card.quiz} retry={isRetry} onResult={(ok) => result(ok, card.id)} />;
      case 'exercise': return <ExerciseCard id={card.id} exercise={card.exercise} onResult={(ok, sol) => { if (sol) setUsedSolution(true); result(ok, card.id); }} />;
    }
  }, [pos, cardIdx]);

  const wide = card.type==='meterDesk'||card.type==='safetyBench'||card.type==='gear'||card.type==='timerBench'||card.type==='records'||card.type==='machine'||card.type==='field' || card.type==='station' || card.type === 'bench' || card.type === 'exercise' || card.type === 'animation' || card.type === 'program' || card.type === 'schematic' || (card.type === 'quiz' && (card.quiz.kind === 'predict' || card.quiz.kind === 'pick'));

  const workshop = cards.some(c => {
    const src = c.type === 'exercise' ? c.exercise.starter : c.type === 'program' ? c.src : null;
    return src?.lang === 'ladder' && src.palette;
  });
  route ||= cards.some(c=>Array.isArray(c.type==='exercise'&&c.exercise.starter.lang==='ladder'?c.exercise.starter.palette:undefined))
  const foundations = route || workshop || cards.some(c => c.type === 'field') || location.pathname.includes('/lesson/s1.');
  return (
    <div className={`player${route?' route':''}${foundations ? ' foundations' : ''}${workshop ? ' workshop' : ''}`}>
      <div className="player-top">
        <button className="icon-btn" onClick={onExit} title="Leave lesson">✕</button>
        <div className="player-title">{title}</div>
        <div className="pbar"><motion.div className="pbar-fill" animate={{ width: `${progress * 100}%` }} transition={{ type: 'spring', stiffness: 120, damping: 20 }} /></div>
        <SoundButton />
        <div className="player-count">{Math.min(pos + 1, queue.length)}/{queue.length}</div>
      </div>

      <div className={`player-stage ${wide ? 'wide' : ''}`}>
        <AnimatePresence mode="wait" custom={dir}>
          <motion.div
            key={pos}
            className={`card card-${card.type}`}
            custom={dir}
            initial={{ opacity: 0, x: dir * 60 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: dir * -60 }}
            transition={{ duration: 0.18, ease: 'easeOut' }}
          >
            {body}
          </motion.div>
        </AnimatePresence>
      </div>

      <div className="player-foot">
        <button className="btn ghost" onClick={back} disabled={pos === 0}>← Back</button>
        <span className="foot-hint">{interactive && !canContinue ? ((card.type === 'bench'||card.type==='station'||card.type==='field') ? card.type==='field'?'Complete the test to continue':'Check your circuit to continue' : card.type === 'exercise' ? 'Pass every scenario to continue' : 'Answer to continue') : 'Press Enter ↵'}</span>
        <motion.button className="btn primary big" onClick={next} disabled={!canContinue} animate={canContinue && interactive ? { scale: [1, 1.06, 1] } : {}}>
          {pos + 1 === queue.length && canContinue ? 'Finish' : 'Continue'}
        </motion.button>
      </div>
    </div>
  );
}
