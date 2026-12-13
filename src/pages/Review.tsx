import { motion } from 'framer-motion';
import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { allLessons, itemIndex } from '../../content/course';
import type { Card } from '../../content/types';
import { LessonPlayer } from '../components/cards/LessonPlayer';
import { api } from '../lib/api';
import { useProgress } from '../lib/progress';
import { Stars } from './Home';

const label = (card: Card) =>
  card.type === 'quiz' ? card.quiz.question : card.type === 'exercise' ? `Challenge: ${card.exercise.task.split('\n')[0].replace(/[*_`#]/g, '').slice(0, 90)}` : '';

export function Review({ practice }: { practice?: boolean }) {
  const { progress, setProgress } = useProgress();
  const nav = useNavigate();
  const [finished, setFinished] = useState(false);

  const open = useMemo(
    () => Object.values(progress?.mistakes ?? {}).filter((m) => !m.resolved && itemIndex[m.itemId]),
    [progress === null],
  );

  if (!progress) return <div className="loading">Loading…</div>;

  if (practice) {
    if (finished || open.length === 0)
      return (
        <div className="center-msg">
          <motion.div initial={{ scale: 0.8 }} animate={{ scale: 1 }} className="finish-card">
            <h1>{open.length ? 'Practice done 💪' : 'Nothing to review 🎉'}</h1>
            <div className="btn-row center"><button className="btn primary" onClick={() => nav('/review')}>Back to Review</button></div>
          </motion.div>
        </div>
      );
    return (
      <LessonPlayer
        cards={open.map((m) => itemIndex[m.itemId].card)}
        title="Practice your mistakes"
        onExit={() => nav('/review')}
        onItemResult={async (id, ok) => setProgress(await api.review(id, ok))}
        onFinish={() => setFinished(true)}
      />
    );
  }

  const live = Object.values(progress.mistakes).filter((m) => !m.resolved && itemIndex[m.itemId]);
  const byLesson = allLessons.map((l) => ({ l, items: live.filter((m) => m.lessonId === l.id) })).filter((g) => g.items.length);
  const improve = allLessons.filter((l) => { const s = progress.lessons[l.id]?.bestStars; return s && s < 3; });

  return (
    <div className="review">
      <div className="review-head">
        <div>
          <h1>Review</h1>
          <p>Everything you got wrong is collected here. Practice until it sticks.</p>
        </div>
        <button className="btn primary big" disabled={!live.length} onClick={() => nav('/practice')}>Practice {live.length} item{live.length === 1 ? '' : 's'} →</button>
      </div>
      {!live.length && <div className="empty">No open mistakes. 🎉</div>}
      {byLesson.map(({ l, items }) => (
        <div key={l.id} className="review-group">
          <h3><Link to={`/lesson/${l.id}`}>{l.title}</Link></h3>
          {items.map((m) => (
            <div key={m.itemId} className="review-item">
              <span className="review-q">{label(itemIndex[m.itemId].card)}</span>
              <span className="review-count">missed {m.count}×</span>
            </div>
          ))}
        </div>
      ))}
      {improve.length > 0 && (
        <>
          <h2 className="review-sub">Earn more stars</h2>
          <div className="improve">
            {improve.map((l) => (
              <Link key={l.id} to={`/lesson/${l.id}`} className="improve-item">
                <span>{l.title}</span><Stars n={progress.lessons[l.id].bestStars} />
              </Link>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
