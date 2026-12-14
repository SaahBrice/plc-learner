// Shared player for every animation: autoplay, loop, pause, step back/forward, speed.
import { cue, type Cue } from '../../lib/audio/sound';
import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Segs, splitTerms } from '../../lib/terms';

function noteText(text: string, seen = new Set<string>()) {
  return text.split(/(`[^`]+`)/g).map((part,i) =>
    i % 2 ? <code key={i}>{part.slice(1,-1)}</code> : <Segs key={i} segs={splitTerms(part, seen)} />);
}

interface Props {
  count: number;
  note: (i: number) => string;
  calc?: (i: number) => string | undefined; // live worked calculation for the step
  loop?: boolean;
  speedMs?: number;
  /** opening sentence(s) shown with step 1 only, so no caption sits fixed above the animation */
  intro?: string;
  stepCue?: (i: number) => Cue | undefined;
  children: (i: number, playing: boolean) => ReactNode;
}

const END_PAUSE = 2600;
const reduced = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

export function StepPlayer({ count, note, calc, loop = true, speedMs = 2200, intro, stepCue, children }: Props) {
  const [i, setI] = useState(0);
  const [playing, setPlaying] = useState(!reduced);
  const [looping, setLooping] = useState(loop);
  const [speed, setSpeed] = useState(1);
  const previous = useRef(i);
  useEffect(() => {
    if (previous.current === i) return;
    previous.current = i;
    const sound = stepCue ? stepCue(i) : 'tick';
    if (sound) cue(sound);
  }, [i, stepCue]);

  useEffect(() => {
    if (!playing) return;
    const last = i >= count - 1;
    if (last && !looping) { setPlaying(false); return; }
    // longer notes stay on screen longer, so there is time to read them
    const readMs = Math.max(speedMs, ((i === 0 && intro ? intro.length : 0) + note(i).length) * 60);
    const t = setTimeout(() => setI(last ? 0 : i + 1), (last ? Math.max(END_PAUSE, readMs) : readMs) / speed);
    return () => clearTimeout(t);
  }, [i, playing, looping, speed, count, speedMs]);

  const manual = (n: number) => { setPlaying(false); setI(Math.max(0, Math.min(count - 1, n))); };

  return (
    <div className="anim">
      <div className="anim-stage">{children(i, playing)}</div>
      <AnimatePresence mode="wait">
        {calc?.(i) && (
          <motion.div key={`calc-${i}`} className="anim-calc" initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }}>
            {calc(i)!.split('\n').map((line, k) => (
              <motion.div key={k} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.15 + k * 0.35 }}>{noteText(line)}</motion.div>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
      <div className="anim-note-wrap">
        <AnimatePresence mode="wait">
          <motion.div key={i} className="anim-note" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.25 }}>
            <span className="anim-step-no">{i + 1}/{count}</span>
            {(() => {
              const seen = new Set<string>();
              const introSegs = i === 0 && intro ? noteText(intro, seen) : null;
              const noteSegs = noteText(note(i), seen);
              return (
                <span className="anim-note-text">
                  {introSegs && <span className="anim-intro">{introSegs} </span>}
                  {noteSegs}
                </span>
              );
            })()}
          </motion.div>
        </AnimatePresence>
      </div>
      <div className="anim-controls">
        <button className="ctl" title="Restart" onClick={() => { cue('reset'); setI(0); setPlaying(true); }}>⟲</button>
        <button className="ctl" title="Previous step" onClick={() => manual(i - 1)} disabled={i === 0}>◀</button>
        <button className="ctl play" title={playing ? 'Pause' : 'Play'} onClick={() => { cue(playing ? 'pause' : 'run'); if (!playing && i >= count - 1) setI(0); setPlaying(!playing); }}>
          {playing ? '❚❚' : '▶'}
        </button>
        <button className="ctl" title="Next step" onClick={() => manual(i + 1)} disabled={i >= count - 1}>▶</button>
        <div className="anim-dots">
          {Array.from({ length: count }, (_, k) => (
            <button key={k} className={`adot ${k === i ? 'on' : k < i ? 'past' : ''}`} onClick={() => manual(k)} aria-label={`Step ${k + 1}`} />
          ))}
        </div>
        <button className={`ctl small ${looping ? 'active' : ''}`} title="Loop" onClick={() => setLooping(!looping)}>↻ loop</button>
        <button className="ctl small" title="Speed" onClick={() => setSpeed(speed === 1 ? 2 : speed === 2 ? 0.5 : 1)}>{speed}×</button>
      </div>
    </div>
  );
}

/** Carry forward the last defined value at or before step i. */
export function carry<T, K extends keyof T>(steps: T[], i: number, key: K): T[K] | undefined {
  for (let k = i; k >= 0; k--) if (steps[k][key] !== undefined) return steps[k][key];
  return undefined;
}
