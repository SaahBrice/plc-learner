import { motion } from 'framer-motion';
import { useState } from 'react';
import type { AnimSpec } from '../../../content/types';
import { api, type RunResponse } from '../../lib/api';
import { Markdown } from '../../lib/Markdown';
import { AnimationView } from '../animations/AnimationView';
import { CodeEditor } from '../editor/CodeEditor';
import { OutputConsole } from '../editor/OutputConsole';

export function TextCard({ title, body }: { title?: string; body: string }) {
  return (
    <div className="card-text">
      {title && <h2>{title}</h2>}
      <Markdown>{body}</Markdown>
    </div>
  );
}

export function TipCard({ body, from }: { body: string; from?: string }) {
  return (
    <motion.div className="callout tip" initial={{ scale: 0.96 }} animate={{ scale: 1 }}>
      <div className="callout-icon">💡</div>
      <div>
        <div className="callout-title">{from ? `Remember · ${from}` : 'Tip'}</div>
        <Markdown>{body}</Markdown>
      </div>
    </motion.div>
  );
}

export function CautionCard({ body }: { body: string }) {
  return (
    <motion.div className="callout caution" initial={{ rotate: -0.6 }} animate={{ rotate: 0 }}>
      <div className="callout-icon">⚠️</div>
      <div>
        <div className="callout-title">Careful</div>
        <Markdown>{body}</Markdown>
      </div>
    </motion.div>
  );
}

export function CodeCard({ title, body, code: initial, stdin: initialStdin }: { title?: string; body?: string; code: string; stdin?: string }) {
  const [code, setCode] = useState(initial);
  const [stdin, setStdin] = useState(initialStdin ?? '');
  const [result, setResult] = useState<RunResponse | null>(null);
  const [running, setRunning] = useState(false);
  const needsInput = /scanf|getchar|fgets/.test(code);

  const run = async () => {
    setRunning(true);
    try { setResult(await api.run(code, stdin)); } finally { setRunning(false); }
  };
  return (
    <div className="card-code">
      {body ? <Markdown>{body}</Markdown> : title && <h2>{title}</h2>}
      <CodeEditor value={code} onChange={setCode} onRun={run} diags={result?.compile.diags} />
      {needsInput && (
        <div className="stdin-row">
          <label>Input (stdin)</label>
          <textarea value={stdin} onChange={(e) => setStdin(e.target.value)} rows={2} spellCheck={false} placeholder="What you would type when the program asks…" />
        </div>
      )}
      <div className="btn-row">
        <button className="btn run" onClick={run} disabled={running}>▶ Run</button>
        {code !== initial && <button className="btn ghost" onClick={() => { setCode(initial); setResult(null); }}>Reset code</button>}
      </div>
      {(result || running) && <OutputConsole result={result} running={running} />}
    </div>
  );
}

export function AnimationCard({ title, body, anim, loop, speedMs }: { title?: string; body?: string; anim: AnimSpec; loop?: boolean; speedMs?: number }) {
  return (
    <div className="card-anim">
      <AnimationView anim={anim} loop={loop} speedMs={speedMs} intro={body ?? title} />
    </div>
  );
}
