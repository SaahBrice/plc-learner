// A graded challenge: the learner's program runs headless against the plant scenarios, and each
// scenario comes back as pass/fail with a timing diagram of what actually happened.
import { cue } from '../../lib/audio/sound';
import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useMemo, useState } from 'react';
import { grade, type GradeResult } from '../../../content/grade';
import { toProgram } from '../../../content/helpers';
import type { Exercise, Src } from '../../../content/types';
import type { ProgramSource } from '../../../engine/program';
import type { ScenarioResult } from '../../../engine/scenario';
import { PLANTS } from '../../../plants';
import { CodeBlock } from '../../lib/highlight';
import { Markdown } from '../../lib/Markdown';
import { LadderStatic } from '../ladder/LadderStatic';
import { TimingDiagram } from '../timing/TimingDiagram';
import { MiniLab } from './MiniLab';

const HINT_AFTER = 2;

function loadDraft(key: string, starter: Src): ProgramSource {
  try {
    const raw = localStorage.getItem(key);
    if (raw) {
      const p = JSON.parse(raw) as ProgramSource;
      if (p.lang === starter.lang) return p;
    }
  } catch {
    /* a corrupt draft falls back to the starter */
  }
  return toProgram(starter);
}

export function ExerciseCard({ id, exercise, onResult }: { id: string; exercise: Exercise; onResult: (passed: boolean, usedSolution: boolean) => void }) {
  const workshop = exercise.starter.lang === 'ladder' && exercise.starter.palette;
  const draftKey = `draft:${id}`;
  const [prog, setProg] = useState<ProgramSource>(() => loadDraft(draftKey, exercise.starter));
  const [labKey, setLabKey] = useState(0); // remounts the mini lab when the program is replaced wholesale
  const [res, setRes] = useState<GradeResult | null>(null);
  const [fails, setFails] = useState(0);
  const [showHint, setShowHint] = useState(false);
  const [usedSolution, setUsedSolution] = useState(false);
  const [solOpen, setSolOpen] = useState(false);
  const [solAsk, setSolAsk] = useState(false);
  const [passed, setPassed] = useState(false);

  useEffect(() => {
    localStorage.setItem(draftKey, JSON.stringify(prog));
  }, [prog]);

  const replace = (p: ProgramSource) => {
    setProg(p);
    setLabKey((k) => k + 1);
    setRes(null);
  };

  const submit = () => {
    const g = grade(exercise, prog);
    setRes(g);
    if (g.passed) {
      setPassed(true);
      localStorage.removeItem(draftKey);
      onResult(true, usedSolution);
    } else {
      cue('retry');
      setFails((f) => f + 1);
    }
  };

  return (
    <div className="exercise">
      <div className="ex-brief">
      <div className="ex-head">
        <span className="ex-badge">Challenge</span>
      </div>
      <Markdown>{exercise.task}</Markdown>
      </div>

      <MiniLab
        key={labKey}
        plantId={exercise.plant}
        palette={exercise.starter.lang==='ladder'?exercise.starter.palette:undefined}
        value={prog}
        onChange={(p) => {
          setProg(p);
          if (res) setRes(null);
        }}
        show={exercise.show}
        faults
        actions={
          <>
            {fails >= HINT_AFTER && !showHint && (
              <button className="btn ghost" onClick={() => setShowHint(true)}>
                💡 Hint
              </button>
            )}
            <button
              className={`btn ghost ${solOpen ? 'active' : ''}`}
              onClick={() => {
                if (solOpen) setSolOpen(false);
                else if (passed || usedSolution) setSolOpen(true);
                else { if (workshop) setRes(null); setSolAsk(true); }
              }}
            >
              {solOpen ? 'Hide solution' : 'Solution'}
            </button>
            <button className="btn ghost" onClick={() => replace(toProgram(exercise.starter))} title="Back to the starting program">
              Start over
            </button>
            <button className="btn primary" onClick={submit} disabled={passed}>
              {passed ? '✓ Passed' : 'Submit'}
            </button>
          </>
        }
      />

      <div className="ex-review">
      <AnimatePresence>
        {showHint && (
          <motion.div className="callout tip" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }}>
            <div className="callout-icon">💡</div>
            <div>
              <div className="callout-title">Hint</div>
              <Markdown>{exercise.hint}</Markdown>
            </div>
          </motion.div>
        )}
        {solAsk && !solOpen && (
          <motion.div className="callout caution sol-ask" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            <div className="callout-icon">👀</div>
            <div>
              Looking at the solution before your program passes counts this lesson as 1 star. You can retake the lesson later for full marks.
              <div className="btn-row">
                <button
                  className="btn primary"
                  onClick={() => {
                    setUsedSolution(true);
                    setSolOpen(true);
                    setSolAsk(false);
                  }}
                >
                  Show it
                </button>
                <button className="btn ghost" onClick={() => setSolAsk(false)}>
                  Keep trying
                </button>
              </div>
            </div>
          </motion.div>
        )}
        {solOpen && workshop && exercise.solution.lang === 'ladder' && (
          <dialog className="work-solution" ref={el => { if (el && !el.open) el.showModal(); }} onCancel={() => setSolOpen(false)}>
            <div className="sol-head">
              <strong>Reference solution</strong>
              <button className="btn ghost" onClick={() => { replace(toProgram(exercise.solution)); setSolOpen(false); }}>Copy into editor</button>
              <button className="btn ghost" onClick={() => setSolOpen(false)}>Close</button>
            </div>
            <LadderStatic text={exercise.solution.text} vars={exercise.solution.vars} />
          </dialog>
        )}
        {solOpen && !workshop && (
          <motion.div className="sol-panel" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }}>
            <div className="sol-head">
              <span>Reference solution</span>
              <button className="btn ghost small" onClick={() => replace(toProgram(exercise.solution))}>
                Copy into editor
              </button>
            </div>
            {exercise.solution.lang === 'st' ? <CodeBlock code={exercise.solution.code} /> : <LadderStatic text={exercise.solution.text} vars={exercise.solution.vars} />}
          </motion.div>
        )}
      </AnimatePresence>

      {res && <Results res={res} exercise={exercise} />}
      </div>
    </div>
  );
}

function Results({ res, exercise }: { res: GradeResult; exercise: Exercise }) {
  if (res.compileError)
    return (
      <div className="ex-results">
        <div className="res-banner bad">
          Your program does not compile yet.{' '}
          {res.compileError.line ? `Line ${res.compileError.line}: ` : res.compileError.rung !== undefined && res.compileError.rung >= 0 ? `Rung ${res.compileError.rung + 1}: ` : ''}
          {res.compileError.message}
        </div>
      </div>
    );
  const n = res.results.filter((r) => r.passed).length;
  return (
    <div className="ex-results">
      <div className={`res-banner ${res.passed ? 'good' : 'bad'}`}>
        {res.passed ? 'Every scenario passed. The machine behaves as specified.' : `${n} of ${res.results.length} scenarios passed.`}
      </div>
      {res.requireFailures.map((m) => (
        <div key={m} className="res-require">
          {m}
        </div>
      ))}
      {res.results.map((r, i) => (
        <ScenarioView key={i} r={r} exercise={exercise} open={!r.passed && res.results.findIndex((x) => !x.passed && !x.hidden) === i} />
      ))}
    </div>
  );
}

function ScenarioView({ r, exercise, open: initial }: { r: ScenarioResult; exercise: Exercise; open: boolean }) {
  const [open, setOpen] = useState(initial);
  const signals = useMemo(() => {
    if (exercise.show) return exercise.show;
    const checked = [...new Set(r.checks.map((c) => c.key))];
    const io = PLANTS[exercise.plant].io.map((p) => p.name).filter((n) => r.trace.signals.some((s) => s.name === n && s.points.length > 1) || checked.includes(n));
    return [...new Set([...io, ...checked])];
  }, [r, exercise]);
  const marks = r.checks.map((c) => ({ key: c.key, at: c.at, end: Math.max(c.windowEnd, c.at + 20), passed: c.passed, failedAt: c.failedAt }));

  if (r.hidden)
    return (
      <div className={`scn ${r.passed ? 'pass' : 'fail'}`}>
        <div className="scn-head">
          <span className="scn-icon">{r.passed ? '✓' : '✗'}</span>
          <span>
            Hidden test
            {!r.passed && <span className="muted scn-hidden-why">: an extra case you were not shown. Re-read the task for a requirement you missed.</span>}
          </span>
        </div>
      </div>
    );

  const firstFail = r.checks.find((c) => !c.passed);
  return (
    <div className={`scn ${r.passed ? 'pass' : 'fail'}`}>
      <button className="scn-head" onClick={() => setOpen(!open)}>
        <span className="scn-icon">{r.passed ? '✓' : '✗'}</span>
        <span>{r.name}</span>
        <span className="spacer" />
        <span className="muted">{open ? '▾' : '▸'}</span>
      </button>
      {r.error && <div className="res-require">The PLC stopped: {r.error.message}</div>}
      {firstFail && (
        <div className="scn-fail">
          {firstFail.note ? <strong>{firstFail.note}. </strong> : null}
          At {(firstFail.at / 1000).toFixed(2)} s{firstFail.windowEnd > firstFail.at ? ` (allowed until ${(firstFail.windowEnd / 1000).toFixed(2)} s)` : ''}, <code>{firstFail.key}</code> should be{' '}
          <code>{firstFail.expected}</code>, but it was <code>{firstFail.got}</code>.
        </div>
      )}
      {open && (
        <div className="scn-body">
          <TimingDiagram trace={r.trace} signals={signals} marks={marks} width={1000} to={Math.max(r.trace.end, ...marks.map((m) => m.end)) + 150} />
          <ul className="scn-checks">
            {r.checks.map((c, i) => (
              <li key={i} className={c.passed ? 'ok' : 'bad'}>
                {c.passed ? '✓' : '✗'} {(c.at / 1000).toFixed(2)} s · {c.key} = {c.expected}
                {!c.passed && <> (got {c.got})</>}
                {c.note && <span className="muted"> · {c.note}</span>}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
