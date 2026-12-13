import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useState } from 'react';
import type { Exercise } from '../../../content/types';
import { api, type GradeResult, type RunResponse } from '../../lib/api';
import { CodeBlock } from '../../lib/highlight';
import { Markdown } from '../../lib/Markdown';
import { CodeEditor } from '../editor/CodeEditor';
import { OutputConsole } from '../editor/OutputConsole';
import { TestResults } from '../editor/TestResults';

const HINT_AFTER = 2;

export function ExerciseCard({ id, exercise, onResult }: { id: string; exercise: Exercise; onResult: (passed: boolean, usedSolution: boolean) => void }) {
  const draftKey = `draft:${id}`;
  const [code, setCode] = useState(() => localStorage.getItem(draftKey) ?? exercise.starter);
  const [stdin, setStdin] = useState(exercise.tests.find((t) => t.stdin && !t.hidden)?.stdin ?? '');
  const [run, setRun] = useState<RunResponse | null>(null);
  const [gradeRes, setGrade] = useState<GradeResult | null>(null);
  const [busy, setBusy] = useState<'run' | 'grade' | null>(null);
  const [fails, setFails] = useState(0);
  const [showHint, setShowHint] = useState(false);
  const [usedSolution, setUsedSolution] = useState(false);
  const [solOpen, setSolOpen] = useState(false);
  const [solAsk, setSolAsk] = useState(false);
  const [passed, setPassed] = useState(false);
  const [tab, setTab] = useState<'output' | 'tests'>('output');
  const needsInput = exercise.mode === 'io' && exercise.tests.some((t) => t.stdin);

  useEffect(() => { localStorage.setItem(draftKey, code); }, [code]);

  const doRun = async () => {
    setBusy('run'); setTab('output');
    try {
      // function-mode code has no main: run it with the first visible test's call
      const t = exercise.tests.find((x) => !x.hidden);
      const program = exercise.mode === 'function'
        ? `${code}\n\n#include <stdio.h>\nint main(void) {\n${t?.call ?? ''}\n  return 0;\n}\n`
        : code;
      setRun(await api.run(program, stdin));
    } finally { setBusy(null); }
  };

  const submit = async () => {
    setBusy('grade'); setTab('tests');
    try {
      const g = await api.grade(id, code);
      setGrade(g);
      if (g.passed) { setPassed(true); localStorage.removeItem(draftKey); onResult(true, usedSolution); }
      else setFails((f) => f + 1);
      if (g.compile) setRun({ compile: g.compile });
    } finally { setBusy(null); }
  };

  return (
    <div className="exercise">
      <div className="ex-head"><span className="ex-badge">Code challenge</span></div>
      <Markdown>{exercise.task}</Markdown>

      <CodeEditor value={code} onChange={setCode} onRun={doRun} diags={run?.compile.diags} height={Math.min(Math.max(code.split("\n").length + 3, 10) * 23 + 24, 540)} />

      {needsInput && (
        <div className="stdin-row">
          <label>Input (stdin) for Run</label>
          <textarea value={stdin} onChange={(e) => setStdin(e.target.value)} rows={2} spellCheck={false} />
        </div>
      )}

      <div className="btn-row">
        <button className="btn run" onClick={doRun} disabled={!!busy}>▶ Run</button>
        <button className="btn primary" onClick={submit} disabled={!!busy || passed}>{busy === 'grade' ? 'Checking…' : passed ? '✓ Passed' : 'Submit'}</button>
        <span className="spacer" />
        {fails >= HINT_AFTER && !showHint && <button className="btn ghost" onClick={() => setShowHint(true)}>💡 Hint</button>}
        <button
          className={`btn ghost ${solOpen ? 'active' : ''}`}
          onClick={() => {
            if (solOpen) setSolOpen(false);
            else if (passed || usedSolution) setSolOpen(true);
            else setSolAsk(true);
          }}
        >{solOpen ? 'Hide solution' : 'Solution'}</button>
        <button className="btn ghost" onClick={() => { setCode(exercise.starter); setRun(null); setGrade(null); }}>Reset</button>
      </div>

      <AnimatePresence>
        {showHint && (
          <motion.div className="callout tip" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }}>
            <div className="callout-icon">💡</div><div><div className="callout-title">Hint</div><Markdown>{exercise.hint}</Markdown></div>
          </motion.div>
        )}
        {solAsk && !solOpen && (
          <motion.div className="callout caution sol-ask" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            <div className="callout-icon">👀</div>
            <div>
              Looking at the solution before your code passes counts this lesson as 1 star. You can retake the lesson later for full marks.
              <div className="btn-row">
                <button className="btn primary" onClick={() => { setUsedSolution(true); setSolOpen(true); setSolAsk(false); }}>Show it</button>
                <button className="btn ghost" onClick={() => setSolAsk(false)}>Keep trying</button>
              </div>
            </div>
          </motion.div>
        )}
        {solOpen && (
          <motion.div className="sol-panel" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }}>
            <div className="sol-head">
              <span>Reference solution</span>
              <button className="btn ghost small" onClick={() => setCode(exercise.solution)}>Copy into editor</button>
            </div>
            <CodeBlock code={exercise.solution} />
          </motion.div>
        )}
      </AnimatePresence>

      {(run || gradeRes || busy) && (
        <div className="ex-results">
          <div className="tabs">
            <button className={tab === 'output' ? 'on' : ''} onClick={() => setTab('output')}>Output</button>
            <button className={tab === 'tests' ? 'on' : ''} onClick={() => setTab('tests')} disabled={!gradeRes}>Tests{gradeRes && ` (${gradeRes.tests.filter((t) => t.passed).length}/${gradeRes.tests.length})`}</button>
          </div>
          {tab === 'output' ? <OutputConsole result={run} running={busy === 'run'} /> : gradeRes && (gradeRes.compile ? <OutputConsole result={{ compile: gradeRes.compile }} /> : <TestResults result={gradeRes} />)}
          {busy === 'grade' && <div className="console-running"><span className="spinner" /> running tests…</div>}
        </div>
      )}
    </div>
  );
}
