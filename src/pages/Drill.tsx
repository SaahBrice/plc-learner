// The Drill page: endless generated exercises (ladder → predict, timers, counters, reading drawings,
// fault finding). Missed drills come back in later sessions, and weak topics are drawn more often.
import { motion } from 'framer-motion';
import { useMemo, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { DRILL_KINDS, drillKind, makeDrill, pickSession, type DrillKind, type DrillStats } from '../../content/drills';
import type { Card } from '../../content/types';
import { LessonPlayer } from '../components/cards/LessonPlayer';
import { api } from '../lib/api';
import { useProgress } from '../lib/progress';

export const DAILY_GOAL = 20;
const SESSION = 10;
const KEY = 'plc.drillKinds';

const todayStr = () => new Date().toLocaleDateString('en-CA');
const solvedToday = (d?: DrillStats) => (d && d.day === todayStr() ? d.today : 0);

function Today({ stats }: { stats?: DrillStats }) {
  const n = solvedToday(stats);
  return (
    <div className="drill-today">
      <div className="drill-today-n">
        <b>{n}</b> / {DAILY_GOAL} today
      </div>
      <div className="drill-bar">
        <div style={{ width: `${Math.min(100, (100 * n) / DAILY_GOAL)}%` }} className={n >= DAILY_GOAL ? 'done' : ''} />
      </div>
      <div className="drill-today-sub">{n >= DAILY_GOAL ? 'Daily goal reached. Anything more is a bonus.' : `${DAILY_GOAL - n} more to reach today's goal · ${stats?.total ?? 0} solved in all`}</div>
    </div>
  );
}

export function Drill() {
  const { progress } = useProgress();
  const nav = useNavigate();
  const [kinds, setKinds] = useState<DrillKind[]>(() => {
    try {
      const k = JSON.parse(localStorage.getItem(KEY) ?? '') as DrillKind[];
      if (Array.isArray(k) && k.length) return k;
    } catch {}
    return DRILL_KINDS.map((k) => k.id);
  });
  if (!progress) return <div className="loading">Loading…</div>;
  const stats = progress.drills as DrillStats | undefined;
  const toggle = (k: DrillKind) => {
    const next = kinds.includes(k) ? kinds.filter((x) => x !== k) : [...kinds, k];
    if (!next.length) return;
    setKinds(next);
    localStorage.setItem(KEY, JSON.stringify(next));
  };
  const waiting = (stats?.missed ?? []).filter((id) => kinds.includes(drillKind(id))).length;

  return (
    <div className="review drill">
      <div className="review-head">
        <div>
          <h1>Drill</h1>
          <p>Freshly generated exercises, as many as you want. A drill you miss comes back in a later session, and the topics you find hardest come up more often.</p>
        </div>
      </div>
      <Today stats={stats} />
      <h2 className="review-sub">Topics</h2>
      <div className="drill-kinds">
        {DRILL_KINDS.map((k) => {
          const s = stats?.kinds?.[k.id];
          const on = kinds.includes(k.id);
          const tries = s ? s.right + s.wrong : 0;
          return (
            <button key={k.id} className={`drill-kind ${on ? 'on' : ''}`} onClick={() => toggle(k.id)} aria-pressed={on}>
              <span className="drill-kind-title">
                <span className="drill-check">{on ? '✓' : ''}</span>
                {k.title}
              </span>
              <span className="drill-kind-desc">{k.desc}</span>
              <span className="drill-kind-stat">{tries ? `${Math.round((100 * s!.right) / tries)} % first-time right · ${tries} answered` : 'not tried yet'}</span>
            </button>
          );
        })}
      </div>
      <div className="btn-row drill-go">
        <button className="btn primary big" onClick={() => nav(`/drill/go?k=${kinds.join(',')}`)}>
          Start {SESSION} drills →
        </button>
        {waiting > 0 && <span className="drill-waiting">{waiting} missed drill{waiting === 1 ? '' : 's'} waiting to come back</span>}
      </div>
    </div>
  );
}

export function DrillRun() {
  const { progress, setProgress } = useProgress();
  const nav = useNavigate();
  const [params] = useSearchParams();
  const [round, setRound] = useState(0);
  const [finished, setFinished] = useState(false);
  const wrong = useRef(new Set<string>());
  const kinds = useMemo(() => {
    const k = (params.get('k') ?? '').split(',').filter((x) => DRILL_KINDS.some((d) => d.id === x)) as DrillKind[];
    return k.length ? k : DRILL_KINDS.map((d) => d.id);
  }, [params]);
  // a session is drawn once per round, from the stats as they were when it started
  const cards = useMemo<Card[]>(() => {
    if (!progress) return [];
    const stats = (progress.drills as DrillStats | undefined) ?? { today: 0, total: 0, missed: [], kinds: {} };
    const out: Card[] = [];
    for (const id of pickSession(stats, kinds, SESSION)) {
      try {
        out.push(makeDrill(id));
      } catch (e) {
        console.warn(e);
      }
    }
    return out;
  }, [progress === null, round, kinds]);

  if (!progress) return <div className="loading">Loading…</div>;
  if (finished)
    return (
      <div className="center-msg">
        <motion.div initial={{ scale: 0.8 }} animate={{ scale: 1 }} className="finish-card">
          <h1>{SESSION} drills done</h1>
          <Today stats={progress.drills as DrillStats} />
          <div className="btn-row center">
            <button className="btn" onClick={() => nav('/drill')}>
              Back
            </button>
            <button
              className="btn primary"
              onClick={() => {
                wrong.current.clear();
                setFinished(false);
                setRound((r) => r + 1);
              }}
            >
              Another {SESSION} →
            </button>
          </div>
        </motion.div>
      </div>
    );
  return (
    <LessonPlayer
      key={round}
      cards={cards}
      title={`Drill · ${solvedToday(progress.drills as DrillStats)} / ${DAILY_GOAL} today`}
      onExit={() => nav('/drill')}
      onItemResult={async (id, ok) => {
        const retry = wrong.current.has(id);
        if (!ok) wrong.current.add(id);
        setProgress(await api.drillResult(id, ok, retry));
      }}
      onFinish={() => setFinished(true)}
    />
  );
}
