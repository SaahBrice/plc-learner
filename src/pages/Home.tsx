import { Fragment } from 'react';
import { motion } from 'framer-motion';
import { Link, useNavigate } from 'react-router-dom';
import { courseLessons, findLesson, visibleStages } from '../../content/course';
import type { Substage } from '../../content/types';
import { useProgress } from '../lib/progress';

function Ring({ value, size = 46 }: { value: number; size?: number }) {
  const r = size / 2 - 4, C = 2 * Math.PI * r;
  return (
    <svg width={size} height={size} className="ring">
      <circle cx={size / 2} cy={size / 2} r={r} className="ring-bg" />
      <motion.circle cx={size / 2} cy={size / 2} r={r} className="ring-fg" strokeDasharray={C}
        initial={{ strokeDashoffset: C }} animate={{ strokeDashoffset: C * (1 - value) }} transition={{ duration: 1, ease: 'easeOut' }}
        transform={`rotate(-90 ${size / 2} ${size / 2})`} />
      <text x="50%" y="54%" textAnchor="middle" dominantBaseline="middle" className="ring-txt">{Math.round(value * 100)}%</text>
    </svg>
  );
}

function Stars({ n }: { n: number }) {
  return <span className="stars">{[1, 2, 3].map((k) => <span key={k} className={k <= n ? 'on' : ''}>★</span>)}</span>;
}

export function Home() {
  const { progress, isUnlocked, nextLessonId } = useProgress();
  const nav = useNavigate();
  if (!progress) return <div className="loading">Loading…</div>;

  const doneCount = courseLessons.filter((l) => progress.lessons[l.id]?.bestStars).length;
  const nextId = nextLessonId();
  const next = nextId ? findLesson(nextId) : undefined;
  const subDone = (s: Substage) => s.lessons.filter((l) => progress.lessons[l.id]?.bestStars).length;

  return (
    <div className="home">
      <motion.section className="hero" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
        <div>
          <h1>{doneCount === 0 ? 'Welcome. Let\'s learn to program PLCs.' : 'Keep going.'}</h1>
          <p>{doneCount} of {courseLessons.length} lessons done · aim for one lesson a day.</p>
        </div>
        {next && (
          <button className="btn primary big" onClick={() => nav(`/lesson/${next.id}`)}>
            {doneCount === 0 ? 'Start' : 'Continue'}: {next.title} →
          </button>
        )}
      </motion.section>

      {visibleStages.map((stage, si) => (
        <section key={stage.id} className={`stage ${stage.comingSoon ? 'soon' : ''}`}>
          <div className="stage-head">
            <h2>{stage.title}</h2>
            <p>{stage.desc}</p>
            {stage.comingSoon && <span className="soon-tag">coming soon</span>}
          </div>
          <div className="subs">
            {stage.substages.map((sub, k) => {
              const d = subDone(sub);
              const subOpen = isUnlocked(sub.lessons[0]?.id);
              return (
                <Fragment key={sub.id}>
                  {sub.module && stage.substages[k-1]?.module!==sub.module && <div className="module-heading">
                    <h3>{sub.module}</h3>
                    <span>{stage.substages.filter(s=>s.module===sub.module).reduce((n,s)=>n+subDone(s),0)} / {stage.substages.filter(s=>s.module===sub.module).reduce((n,s)=>n+s.lessons.length,0)} lessons</span>
                  </div>}
                  {!sub.module && stage.substages[k-1]?.module && <h3 className="module-heading">Existing Stage 2 lessons</h3>}
                <motion.div key={sub.id} className={`sub ${subOpen ? '' : 'locked'}`} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: si * 0.1 + k * 0.05 }}>
                  <div className="sub-head">
                    <Ring value={sub.lessons.length ? d / sub.lessons.length : 0} />
                    <div>
                      <div className="sub-no">{sub.label ?? sub.id.replace('s', '').replace('.', ' · ')}</div>
                      <h3>{sub.title}</h3>
                      <p>{sub.desc}</p>
                    </div>
                  </div>
                  <div className="path">
                    {sub.lessons.map((l, li) => {
                      const lp = progress.lessons[l.id];
                      const open = isUnlocked(l.id);
                      const current = l.id === nextId;
                      return (
                        <Link key={l.id} to={open ? `/lesson/${l.id}` : '#'} className={`node ${lp?.bestStars ? 'done' : ''} ${open ? '' : 'locked'} ${current ? 'current' : ''}`} onClick={(e) => !open && e.preventDefault()}>
                          <span className="node-dot">
                            {current && <motion.span className="node-pulse" animate={{ scale: [1, 1.6], opacity: [0.6, 0] }} transition={{ duration: 1.6, repeat: Infinity }} />}
                            {open ? (lp?.bestStars ? '✓' : li + 1) : '🔒'}
                          </span>
                          <span className="node-title">{l.title}</span>
                          {lp?.bestStars ? <Stars n={lp.bestStars} /> : null}
                        </Link>
                      );
                    })}
                  </div>
                </motion.div>
                </Fragment>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}
export { Stars };
