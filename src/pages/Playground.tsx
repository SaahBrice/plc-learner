import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useState } from 'react';
import { CodeEditor } from '../components/editor/CodeEditor';
import { OutputConsole } from '../components/editor/OutputConsole';
import { api, type RunResponse } from '../lib/api';
import { useProgress } from '../lib/progress';

const DEFAULT = `#include <stdio.h>

int main(void) {
    printf("Playground ready!\\n");
    return 0;
}
`;

interface Draft { id: string | null; name: string; code: string; stdin: string }
const load = (): Draft => {
  try { return JSON.parse(localStorage.getItem('playground') ?? ''); } catch { return { id: null, name: 'Untitled', code: DEFAULT, stdin: '' }; }
};

export function Playground() {
  const { progress, setProgress } = useProgress();
  const [d, setD] = useState<Draft>(load);
  const [result, setResult] = useState<RunResponse | null>(null);
  const [running, setRunning] = useState(false);
  const [toast, setToast] = useState('');

  useEffect(() => { localStorage.setItem('playground', JSON.stringify(d)); }, [d]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(''), 1600); return () => clearTimeout(t); } }, [toast]);

  const run = async () => {
    setRunning(true);
    try { setResult(await api.run(d.code, d.stdin)); } finally { setRunning(false); }
  };
  const save = async () => {
    const id = d.id ?? crypto.randomUUID();
    setD({ ...d, id });
    setProgress(await api.saveSnippet({ id, name: d.name, code: d.code, stdin: d.stdin }));
    setToast('Saved');
  };

  return (
    <div className="playground">
      <aside className="snips">
        <button className="btn primary full" onClick={() => { setD({ id: null, name: 'Untitled', code: DEFAULT, stdin: '' }); setResult(null); }}>+ New</button>
        <div className="snips-title">Saved snippets</div>
        {progress?.snippets.length === 0 && <div className="snips-empty">Save code with Ctrl+S to keep it here.</div>}
        {progress?.snippets.map((s) => (
          <div key={s.id} className={`snip ${s.id === d.id ? 'on' : ''}`} onClick={() => { setD({ id: s.id, name: s.name, code: s.code, stdin: s.stdin }); setResult(null); }}>
            <span>{s.name}</span>
            <button title="Delete" onClick={async (e) => { e.stopPropagation(); if (confirm(`Delete "${s.name}"?`)) setProgress(await api.deleteSnippet(s.id)); }}>✕</button>
          </div>
        ))}
      </aside>
      <section className="pg-main">
        <div className="pg-bar">
          <input className="pg-name" value={d.name} onChange={(e) => setD({ ...d, name: e.target.value })} />
          <button className="btn ghost" onClick={save}>Save <kbd>Ctrl+S</kbd></button>
          <button className="btn run" onClick={run} disabled={running}>▶ Run <kbd>Ctrl+↵</kbd></button>
        </div>
        <CodeEditor value={d.code} onChange={(code) => setD((x) => ({ ...x, code }))} onRun={run} onSave={save} diags={result?.compile.diags} height="calc(100vh - 190px)" />
      </section>
      <section className="pg-side">
        <div className="stdin-row">
          <label>Input (stdin)</label>
          <textarea value={d.stdin} onChange={(e) => setD({ ...d, stdin: e.target.value })} rows={4} spellCheck={false} placeholder="Typed input for scanf / fgets…" />
        </div>
        <OutputConsole result={result} running={running} />
        <div className="pg-flags">gcc -std=c17 -Wall -Wextra -fsanitize=address,undefined</div>
      </section>
      <AnimatePresence>{toast && <motion.div className="toast" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>{toast}</motion.div>}</AnimatePresence>
    </div>
  );
}
