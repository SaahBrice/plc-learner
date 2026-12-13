// Pure simulation behind the ladder animation, shared with check-content.
import { compileLadder, type RungTrace } from '../engine/ladder/compile';
import { parseLadderText } from '../engine/ladder/model';
import { Runtime } from '../engine/runtime';
import type { Value, VarDecl } from '../engine/types';
import type { LadderStep } from './types';

export interface Snap {
  traces: RungTrace[];
  values: Map<string, Value | undefined>;
}

/** Tags used by contacts and coils that are not declared: treated as BOOL I/O. */
export function implicitTags(text: string, vars: VarDecl[]) {
  const names = new Set<string>();
  for (const r of parseLadderText(text))
    for (const c of Object.values(r.cells)) if ((c.t === 'contact' || c.t === 'coil') && !c.tag.includes('.') && !c.tag.startsWith('%')) names.add(c.tag);
  const declared = new Set(vars.map((v) => v.name.toUpperCase()));
  return [...names].filter((n) => !declared.has(n.toUpperCase()));
}

export function ladderSnapshots(text: string, vars: VarDecl[], steps: LadderStep[], schematic?: boolean): { rungs: ReturnType<typeof parseLadderText>; snaps: Snap[]; names: string[] } {
  const rungs = parseLadderText(text);
  const tags = implicitTags(text, vars);
  const globals = tags.map((name) => ({ name, type: 'BOOL' }));
  const prog = compileLadder({ vars, rungs }, { globals });
  const rt = new Runtime(prog, undefined, { globals });
  const names = [...tags, ...vars.filter((v) => v.type !== 'TON' && v.type !== 'TOF' && v.type !== 'TP' && !v.type.startsWith('CT')).map((v) => v.name)];
  const snaps: Snap[] = [];
  for (const st of steps) {
    for (const [k, v] of Object.entries(st.set ?? {})) rt.mem.set(k, v);
    // a relay schematic settles instantly: solve until nothing changes
    const scans = schematic ? 4 : st.scans ?? 1;
    for (let k = 0; k < scans; k++) rt.scan();
    snaps.push({
      traces: prog.lastTrace.map((t) => ({ pre: t.pre.map((x) => [...x]), post: t.post.map((x) => [...x]) })),
      values: new Map([...names, ...vars.map((v) => v.name)].flatMap((n) => [[n, rt.read(n)] as const])),
    });
  }
  return { rungs, snaps, names };
}

