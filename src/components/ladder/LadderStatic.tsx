// A read-only ladder diagram from the text notation, optionally with power flow for given tag values.
import { useMemo } from 'react';
import { compileLadder } from '../../../engine/ladder/compile';
import { parseLadderText } from '../../../engine/ladder/model';
import { Runtime } from '../../../engine/runtime';
import type { Value, VarDecl } from '../../../engine/types';
import { RungView } from './RungView';

/** Draws ladder text. With `values`, the rungs are solved once and drawn with power flow. */
export function LadderStatic({ text, vars = [], values, schematic }: { text: string; vars?: VarDecl[]; values?: Record<string, Value>; schematic?: boolean }) {
  const rungs = useMemo(() => {
    try {
      return parseLadderText(text);
    } catch {
      return [];
    }
  }, [text]);
  const live = useMemo(() => {
    if (!values) return undefined;
    try {
      const names = new Set<string>();
      for (const r of rungs)
        for (const c of Object.values(r.cells)) {
          if (c.t === 'contact' || c.t === 'coil') names.add(c.tag);
        }
      const declared = new Set(vars.map((v) => v.name.toUpperCase()));
      const globals = [...names].filter((n) => !declared.has(n.toUpperCase()) && !n.includes('.') && !n.startsWith('%')).map((name) => ({ name, type: 'BOOL' }));
      const prog = compileLadder({ vars, rungs }, { globals });
      const rt = new Runtime(prog, undefined, { globals });
      for (const [k, v] of Object.entries(values)) rt.mem.set(k, v);
      rt.scan();
      return { traces: prog.lastTrace.map((t) => ({ pre: t.pre.map((x) => [...x]), post: t.post.map((x) => [...x]) })), read: (r: string) => rt.read(r) };
    } catch {
      return undefined;
    }
  }, [rungs, vars, values]);
  return (
    <div className={`ld-static ${schematic ? 'schematic' : ''}`}>
      {rungs.map((r, i) => (
        <div key={i} className="ld-static-rung">
          {r.comment && <div className="ld-comment-ro">{r.comment}</div>}
          <div className="ld-scroll">
            <RungView rung={r} live={live ? { trace: live.traces[i], read: live.read } : undefined} />
          </div>
        </div>
      ))}
    </div>
  );
}
