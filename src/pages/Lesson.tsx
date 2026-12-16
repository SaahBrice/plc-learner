import { motion } from 'framer-motion';
import { useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { courseLessons, findLesson, lessonLocation } from '../../content/course';
import { LessonPlayer, type LessonOutcome } from '../components/cards/LessonPlayer';
import { api } from '../lib/api';
import { useProgress } from '../lib/progress';

export function LessonPage() {
  const { id = '' } = useParams();
  const [search] = useSearchParams();
  const nav = useNavigate();
  const { progress, setProgress, isUnlocked } = useProgress();
  const [outcome, setOutcome] = useState<LessonOutcome | null>(null);
  const [attempt, setAttempt] = useState(0);
  const lesson = findLesson(id);
  const loc = lessonLocation(id);

  if (!progress) return <div className="loading">Loading…</div>;
  if (!lesson || !loc) return <div className="center-msg">Lesson not found. <Link to="/">Back to map</Link></div>;
  if (!isUnlocked(id)) return <div className="center-msg">🔒 Finish the previous lesson first. <Link to="/">Back to map</Link></div>;

  const idx = courseLessons.findIndex((l) => l.id === id);
  const nextLesson = idx >= 0 ? courseLessons[idx + 1] : undefined;

  const finish = async (o: LessonOutcome) => {
    setOutcome(o);
    setProgress(await api.completeLesson(id, o.stars, o.mistakes));
  };

  if (outcome) {
    return (
      <div className="finish">
        <Confetti />
        <motion.div className="finish-card" initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 200, damping: 18 }}>
          <div className="finish-kicker">Lesson complete</div>
          <h1>{lesson.title}</h1>
          <div className="finish-stars">
            {[1, 2, 3].map((k) => (
              <motion.span key={k} className={k <= outcome.stars ? 'on' : ''} initial={{ scale: 0, rotate: -40 }} animate={{ scale: 1, rotate: 0 }} transition={{ delay: 0.3 + k * 0.25, type: 'spring', stiffness: 300, damping: 12 }}>★</motion.span>
            ))}
          </div>
          <p className="finish-msg">
            {outcome.stars === 3 ? 'Perfect: everything right on the first try!' : outcome.stars === 2 ? `Good work. ${outcome.mistakes.length} item(s) needed a retry; they are saved in Review.` : 'Done with help from the solution. Retake it later to earn more stars.'}
          </p>
          <div className="btn-row center">
            <button className="btn ghost" onClick={() => { setOutcome(null); setAttempt(attempt + 1); }}>↻ Retake</button>
            <button className="btn ghost" onClick={() => nav('/')}>Map</button>
            {nextLesson && <button className="btn primary big" onClick={() => { setOutcome(null); setAttempt(attempt + 1); nav(`/lesson/${nextLesson.id}`); }}>Next: {nextLesson.title} →</button>}
          </div>
        </motion.div>
      </div>
    );
  }

  return (
    <LessonPlayer
      key={`${id}:${attempt}`}
      cards={lesson.cards}
      route={loc.sub.id.startsWith('s2.ld.')}
      startAt={Number(search.get('card')) || 0}
      title={loc.sub.id.startsWith('s2.ld.8') ? 'Teaching simulation only · Unsuitable for machine safety design · '+lesson.title : `${loc.sub.title} · ${lesson.title}`}
      onExit={() => nav('/')}
      onFinish={finish}
    />
  );
}

function Confetti() {
  const colors = ['#5b8cff', '#3ddc97', '#ffb547', '#c792ea', '#ff6b9a'];
  return (
    <div className="confetti" aria-hidden>
      {Array.from({ length: 48 }, (_, k) => (
        <motion.span
          key={k}
          style={{ left: `${(k * 37) % 100}%`, background: colors[k % colors.length] }}
          initial={{ y: -40, opacity: 1, rotate: 0 }}
          animate={{ y: '105vh', opacity: [1, 1, 0], rotate: 360 * (k % 2 ? 1 : -1) }}
          transition={{ duration: 2.4 + (k % 7) * 0.25, delay: (k % 10) * 0.08, ease: 'easeIn' }}
        />
      ))}
    </div>
  );
}
