import type { Palette } from '../../../content/stage2/pilotLedger';
import { cue } from '../../lib/audio/sound';
// Grid ladder editor in the style of CODESYS / OpenPLC: select a cell, then pick an element from the
// palette or press its key; edit the element's tag in the properties bar. Online mode animates power flow.
import { useEffect, useMemo, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import type { LadderWarning, RungTrace } from '../../../engine/ladder/compile';
import { cellKey, type Cell, type CmpOp, type ContactKind, type CoilKind, type LadderSource, type MathOp } from '../../../engine/ladder/model';
import { fbType } from '../../../engine/stdlib';
import type { Value } from '../../../engine/types';
import {
  addRung,
  boxAt,
  defaultParams,
  FB_CHOICES,
  insertRow,
  moveRung,
  place,
  removeRow,
  removeRung,
  setCols,
  setComment,
  TEMPLATES,
  toggleLink,
  type Sel,
} from './edit';
import { RungView } from './RungView';

export interface TagInfo {
  name: string;
  type: string;
  dir?: 'in' | 'out';
  address?: string;
  desc?: string;
}

export interface LadderLive {
  traces?: RungTrace[];
  read: (ref: string) => Value | undefined;
  activeRung?: number;
}

interface Props {
  palette?: Palette;
  value: LadderSource;
  onChange?: (v: LadderSource) => void;
  globals: TagInfo[];
  live?: LadderLive;
  readOnly?: boolean;
  error?: { rung: number; row?: number; col?: number; message: string } | null;
  warnings?: LadderWarning[];
}

export function LadderEditor({ palette, value, onChange, globals, live, readOnly, error, warnings = [] }: Props) {
  const guided = Array.isArray(palette) ? palette : undefined;
  const [name,setName]=useState('');
  const [kind,setKind]=useState('BOOL');
  const [retain,setRetain]=useState(false);
  const blocks=FB_CHOICES.filter(b=>guided?.includes(b));
  const paths = !palette || palette!=='cells';
  const rungs = Array.isArray(palette)||!palette || palette==='rungs';
  const inverse = rungs || palette==='inverse'||palette==='break';
  const choices:Record<string,string>={p:'P',move:'arithmetic',cmp:'comparison',set:'set',reset:'resetCoil',ton:'TON',ctu:'CTU'};
  const available=TEMPLATES.filter(t=>!palette || guided?.includes(choices[t.id]) || ['no','coil'].includes(t.id) || (paths&&t.id==='wire') || (inverse&&t.id==='nc'));
  if(guided?.includes('N'))available.push({id:'n',key:'n',label:'┤N├',title:'Falling edge',make:()=>({t:'contact',kind:'N',tag:''})})
  const editable = !readOnly && !!onChange;
  const [sel, setSel] = useState<Sel | null>(editable ? { rung: 0, r: 0, c: 0 } : null);
  const [msg, setMsg] = useState<string | null>(null);
  const undo = useRef<LadderSource[]>([]);
  const redo = useRef<LadderSource[]>([]);
  const rootRef = useRef<HTMLDivElement>(null);

  const commit = (next: LadderSource, err?: string) => {
    if (err) {
      cue('retry');
      setMsg(err);
      return;
    }
    setMsg(null);
    if (next === value) return;
    undo.current.push(value);
    if (undo.current.length > 100) undo.current.shift();
    redo.current = [];
    onChange?.(next);
  };

  // keep the selection inside the program
  useEffect(() => {
    if (!sel) return;
    const rung = value.rungs[sel.rung];
    if (!rung) setSel({ rung: Math.max(0, value.rungs.length - 1), r: 0, c: 0 });
    else if (sel.r >= rung.rows || sel.c >= rung.cols) setSel({ ...sel, r: Math.min(sel.r, rung.rows - 1), c: Math.min(sel.c, rung.cols - 1) });
  }, [value, sel]);

  const tagNames = useMemo(() => {
    const out: string[] = [];
    for (const g of globals) out.push(g.name);
    for (const v of value.vars) {
      const fb = fbType(v.type);
      if (fb) for (const p of [...fb.inputs, ...fb.outputs]) out.push(`${v.name}.${p.name}`);
      else out.push(v.name);
    }
    return out;
  }, [globals, value.vars]);

  const selCell: Cell | undefined = sel ? value.rungs[sel.rung]?.cells[cellKey(sel.r, sel.c)] : undefined;

  const put = (cell: Cell | null) => {
    if (!sel) return;
    const res = place(value, sel, cell);
    if (!res.error && res.prog !== value) cue('tick');
    commit(res.prog, res.error);
  };
  const updateSel = (patch: Partial<Cell>) => {
    if (!sel || !selCell) return;
    put({ ...selCell, ...patch } as Cell);
  };

  const onCell = (rung: number, r: number, c: number) => {
    const b = boxAt(value.rungs[rung], r, c);
    setSel({ rung, r: b ? b.r : r, c });
    setMsg(null);
    rootRef.current?.focus();
  };

  const declare=()=>{
    const tag=name.trim().toUpperCase()
    if(!/^[A-Z_][A-Z_0-9]*$/.test(tag)||tagNames.some(v=>v.toUpperCase()===tag))return setMsg('Choose a new name with letters, digits or underscores. Start with a letter.')
    commit({...value,vars:[...value.vars,{name:tag,type:kind,retain}]})
    setName('')
  }

  const doUndo = () => {
    const prev = undo.current.pop();
    if (!prev) return;
    redo.current.push(value);
    onChange?.(prev);
  };
  const doRedo = () => {
    const nxt = redo.current.pop();
    if (!nxt) return;
    undo.current.push(value);
    onChange?.(nxt);
  };

  const onKey = (e: React.KeyboardEvent) => {
    if (!editable || !sel) return;
    if ((e.target as HTMLElement).tagName === 'INPUT' || (e.target as HTMLElement).tagName === 'SELECT') return;
    const rung = value.rungs[sel.rung];
    const key = e.key.toLowerCase();
    if (palette&&!rungs&&(e.ctrlKey||e.metaKey)) return;
    if ((e.ctrlKey || e.metaKey) && key === 'z') {
      e.preventDefault();
      e.shiftKey ? doRedo() : doUndo();
      return;
    }
    if ((e.ctrlKey || e.metaKey) && key === 'y') {
      e.preventDefault();
      doRedo();
      return;
    }
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const move = (dr: number, dc: number) => {
      e.preventDefault();
      let { rung: ri, r, c } = sel;
      r += dr;
      c = Math.max(0, Math.min(rung.cols - 1, c + dc));
      if (r < 0 && ri > 0) {
        ri--;
        r = value.rungs[ri].rows - 1;
      } else if (r >= rung.rows && ri < value.rungs.length - 1) {
        ri++;
        r = 0;
      }
      r = Math.max(0, Math.min(value.rungs[ri].rows - 1, r));
      c = Math.min(c, value.rungs[ri].cols - 1);
      const b = boxAt(value.rungs[ri], r, c);
      setSel({ rung: ri, r: b && dr <= 0 ? b.r : r, c });
    };
    if (key === 'arrowleft') return move(0, -1);
    if (key === 'arrowright') return move(0, 1);
    if (key === 'arrowup') return move(-1, 0);
    if (key === 'arrowdown') return move(1, 0);
    if (key === 'delete' || key === 'backspace') {
      e.preventDefault();
      return put(null);
    }
    if (key === 'enter') {
      e.preventDefault();
      (rootRef.current?.querySelector('.ld-props input') as HTMLInputElement | null)?.focus();
      return;
    }
    if (paths && key === 'b') return commit(...unpack(toggleLink(value, sel, 'left')));
    if (paths && key === 'e') return commit(...unpack(toggleLink(value, sel, 'right')));
    const t = available.find((x) => x.key === key);
    if (t) {
      e.preventDefault();
      const res = place(value, sel, t.make());
      // render synchronously so the tag box exists and has focus before the next key arrives
      flushSync(() => commit(res.prog, res.error));
      if (!res.error && t.id !== 'wire') (rootRef.current?.querySelector('.ld-props input:not([readonly])') as HTMLInputElement | null)?.focus();
    }
  };

  const errCell = (ri: number) => (error && error.rung === ri ? { r: error.row, c: error.col } : null);

  return (
    <div className={`ld ${editable ? 'editing' : ''}`} tabIndex={editable ? 0 : -1} ref={rootRef} onKeyDown={onKey}>
      <datalist id="ld-tags">
        {tagNames.map((n) => (
          <option key={n} value={n} />
        ))}
      </datalist>

      {editable && guided?.includes('local')&&<details className="ld-local">
        <summary>Local tags · {value.vars.length}</summary>
        <div>{value.vars.map(v=><span key={v.name}>{v.name} · {v.type}{v.retain?' · RETAIN':''} </span>)}</div>
        <input aria-label="Local name" value={name} onChange={e=>setName(e.target.value)} placeholder="New tag"/>
        <select aria-label="Local type" value={kind} onChange={e=>setKind(e.target.value)}><option>BOOL</option>{guided.includes('arithmetic')&&<option>INT</option>}{guided.includes('duration')&&<option>TIME</option>}</select>
        {guided.includes('retain')&&<label><input type="checkbox" checked={retain} onChange={e=>setRetain(e.target.checked)}/>RETAIN</label>}
        <button onClick={declare}>Add tag</button>
      </details>}
      {editable && (
        <div className="ld-toolbar">
          {blocks.length>0&&<select aria-label="Insert block" value="" disabled={!sel} onChange={e=>put({t:'fb',fbType:e.target.value,inst:'',params:defaultParams(e.target.value)})}>
          <option value="" disabled>+ Block</option>
          {blocks.map(t=><option key={t}>{t}</option>)}</select>}
          <div className="ld-group">
            {available.map((t) => (
              <button key={t.id} className="ld-tool" title={`${guided&&["ctu","ton"].includes(t.id)?t.label:t.title}  [${t.key.toUpperCase()}]`} onClick={() => put(t.make())} disabled={!sel}>
                <span className="ld-tool-sym">{t.label}</span>
                <span className="ld-tool-key">{t.key.toUpperCase()}</span>
              </button>
            ))}
          </div>
          <div className="ld-group">
            {paths && <><button className="ld-tool" title="Branch start: link the left edge of this cell to the row above  [B]" onClick={() => sel && commit(...unpack(toggleLink(value, sel, 'left')))} disabled={!sel}>
              <span className="ld-tool-sym">┌ ↑</span>
              <span className="ld-tool-key">B</span>
            </button>
            <button className="ld-tool" title="Branch end: link the right edge of this cell to the row above  [E]" onClick={() => sel && commit(...unpack(toggleLink(value, sel, 'right')))} disabled={!sel}>
              <span className="ld-tool-sym">↑ ┐</span>
              <span className="ld-tool-key">E</span>
            </button>
            </>}<button className="ld-tool" title="Clear the selected cell  [Del]" onClick={() => put(null)} disabled={!sel}>
              <span className="ld-tool-sym">✕</span>
              <span className="ld-tool-key">Del</span>
            </button>
          </div>
          {paths && <div className="ld-group">
            <button className="ld-mini" onClick={() => sel && commit(insertRow(value, sel))} disabled={!sel} title="Add a row below the selected row (for a parallel branch)">
              + Row
            </button>
            <button className="ld-mini" onClick={() => sel && commit(...unpack(removeRow(value, sel)))} disabled={!sel} title="Remove the selected row (must be empty)">
              − Row
            </button>
            <button className="ld-mini" onClick={() => sel && commit(...unpack(setCols(value, sel.rung, value.rungs[sel.rung].cols + 1)))} disabled={!sel}>
              + Col
            </button>
            <button className="ld-mini" onClick={() => sel && commit(...unpack(setCols(value, sel.rung, value.rungs[sel.rung].cols - 1)))} disabled={!sel}>
              − Col
            </button>
          </div>}
          {rungs && <div className="ld-group">
            <button
              className="ld-mini"
              onClick={() => {
                const at = sel?.rung ?? value.rungs.length - 1;
                commit(addRung(value, at, palette ? 2 : 6));
                setSel({ rung: at + 1, r: 0, c: 0 });
              }}
            >
              + Rung
            </button>
            <button
              className="ld-mini"
              onClick={() => {
                if (!sel) return;
                const rung = value.rungs[sel.rung];
                if (Object.keys(rung.cells).length && !confirm(`Delete rung ${sel.rung + 1}?`)) return;
                commit(removeRung(value, sel.rung));
              }}
              disabled={!sel}
            >
              − Rung
            </button>
            <button className="ld-mini" onClick={() => sel && (commit(moveRung(value, sel.rung, -1)), setSel({ ...sel, rung: Math.max(0, sel.rung - 1) }))} disabled={!sel || sel.rung === 0} title="Move rung up">
              ↑
            </button>
            <button
              className="ld-mini"
              onClick={() => sel && (commit(moveRung(value, sel.rung, 1)), setSel({ ...sel, rung: Math.min(value.rungs.length - 1, sel.rung + 1) }))}
              disabled={!sel || sel.rung === value.rungs.length - 1}
              title="Move rung down"
            >
              ↓
            </button>
            <button className="ld-mini" onClick={doUndo} disabled={!undo.current.length} title="Undo  [Ctrl+Z]">
              ↶
            </button>
            <button className="ld-mini" onClick={doRedo} disabled={!redo.current.length} title="Redo  [Ctrl+Y]">
              ↷
            </button>
          </div>}
        </div>
      )}

      {editable && sel && (
        <div className="ld-props">
          <span className="ld-props-where">
            Rung {sel.rung + 1} · row {sel.r + 1} · col {sel.c + 1}
          </span>
          <CellProps palette={palette} cell={selCell} onPatch={updateSel} onReplace={put} />
        </div>
      )}
      {msg && <div className="ld-msg">{msg}</div>}

      <div className="ld-rungs">
        {value.rungs.map((rung, ri) => (
          <div key={ri} className={`ld-rung ${live?.activeRung === ri ? 'active' : ''} ${sel?.rung === ri ? 'focus' : ''}`}>
            <div className="ld-rung-head">
              <span className="ld-rung-no">{ri + 1}</span>
              {editable && rungs ? (
                <input className="ld-comment" placeholder="Rung comment: what does this rung do?" value={rung.comment ?? ''} onChange={(e) => onChange?.(setComment(value, ri, e.target.value))} />
              ) : (
                rung.comment && <span className="ld-comment-ro">{rung.comment}</span>
              )}
            </div>
            <div className="ld-scroll">
              <RungView
                rung={rung}
                live={live ? { trace: live.traces?.[ri], read: live.read } : undefined}
                selected={sel?.rung === ri ? { r: sel.r, c: sel.c } : null}
                errorCell={errCell(ri)}
                editing={editable}
                onCell={editable ? (r, c) => onCell(ri, r, c) : undefined}
              />
            </div>
            {warnings
              .filter((w) => w.rung === ri)
              .map((w, i) => (
                <div key={i} className="ld-warn">
                  {w.message}
                </div>
              ))}
          </div>
        ))}
      </div>
    </div>
  );
}

const unpack = (r: { prog: LadderSource; error?: string }): [LadderSource, string | undefined] => [r.prog, r.error];

function CellProps({ palette, cell, onPatch, onReplace }: { palette?: Palette; cell?: Cell; onPatch: (p: Partial<Cell>) => void; onReplace: (c: Cell | null) => void }) {
  const allowed=(key:string)=> !palette || (Array.isArray(palette)&&palette.includes(key));
  if (!cell) return <span className="ld-props-hint">Empty cell. Pick an element above, or press its key.</span>;
  const tagInput = (value: string, onVal: (v: string) => void, placeholder: string, width = 150) => (
    <input list="ld-tags" className="ld-input" style={{ width }} value={value} placeholder={placeholder} spellCheck={false} onChange={(e) => onVal(e.target.value.trim())} />
  );
  switch (cell.t) {
    case 'wire':
      return <span className="ld-props-hint">Wire: carries power straight across.</span>;
    case 'contact':
      return (
        <>
          <select className="ld-input" value={cell.kind} onChange={(e) => onPatch({ kind: e.target.value as ContactKind })}>
            <option value="NO">Normally open ┤ ├</option>
            {palette!=='cells'&&palette!=='paths'&&palette!=='sample'&&<option value="NC">Normally closed ┤/├</option>}
            {allowed("P") && <option value="P">Rising edge ┤P├</option>} {allowed("N") &&
            <option value="N">Falling edge ┤N├</option>}
          </select>
          {tagInput(cell.tag, (v) => onPatch({ tag: v }), 'BOOL tag, e.g. START')}
        </>
      );
    case 'coil':
      return (
        <>
          <select className="ld-input" value={cell.kind} onChange={(e) => onPatch({ kind: e.target.value as CoilKind })}>
            <option value="normal">Coil ( )</option>
            {!palette && <option value="negated">Negated coil (/)</option>} {allowed("set") &&
            <option value="set">Set coil (S)</option>} {allowed("resetCoil") &&
            <option value="reset">Reset coil (R)</option>} {!palette && <>
            <option value="P">Pulse on rising power (P)</option>
            <option value="N">Pulse on falling power (N)</option></>}
          </select>
          {tagInput(cell.tag, (v) => onPatch({ tag: v }), 'BOOL output, e.g. MOTOR')}
        </>
      );
    case 'cmp':
      return (
        <>
          {tagInput(cell.a, (v) => onPatch({ a: v }), 'value, e.g. LEVEL', 130)}
          <select className="ld-input" value={cell.op} onChange={(e) => onPatch({ op: e.target.value as CmpOp })}>
            {['>', '>=', '<', '<=', '=', '<>'].map((o) => (
              <option key={o}>{o}</option>
            ))}
          </select>
          {tagInput(cell.b, (v) => onPatch({ b: v }), 'value, e.g. 80', 130)}
        </>
      );
    case 'op':
      return (
        <>
          <select className="ld-input" value={cell.op} onChange={(e) => onPatch({ op: e.target.value as MathOp })}>
            {(palette?['MOVE','ADD','SUB']:['MOVE', 'ADD', 'SUB', 'MUL', 'DIV']).map((o) => (
              <option key={o}>{o}</option>
            ))}
          </select>
          {tagInput(cell.a, (v) => onPatch({ a: v }), cell.op === 'MOVE' ? 'value to move' : 'first value', 120)}
          {cell.op !== 'MOVE' && tagInput(cell.b ?? '', (v) => onPatch({ b: v }), 'second value', 120)}
          <span className="ld-arrow">→</span>
          {tagInput(cell.out, (v) => onPatch({ out: v }), 'result tag', 120)}
        </>
      );
    case 'fb': {
      const fb = fbType(cell.fbType)!;
      return (
        <>
          <select
            className="ld-input"
            value={cell.fbType}
            onChange={(e) => {
              const t = e.target.value;
              if (t !== cell.fbType) onReplace({ t: 'fb', fbType: t, inst: '', params: defaultParams(t) });
            }}
          >
            {FB_CHOICES.filter(allowed).map((o) => (
              <option key={o}>{o}</option>
            ))}
          </select>
          <span className="ld-props-label">instance</span>
          <input className="ld-input" style={{ width: 80 }} value={cell.inst} readOnly title="Instances are named automatically; each box needs its own." />
          {fb.inputs
            .filter((p) => p.type !== 'BOOL' || p.name !== fb.inputs[0].name)
            .map((p) => (
              <label key={p.name} className="ld-pin-edit">
                <span className="ld-props-label">{p.name}</span>
                {tagInput(
                  cell.params[p.name] ?? '',
                  (v) => onPatch({ params: { ...cell.params, [p.name]: v } } as any),
                  p.type === 'BOOL' ? 'rung power' : p.type === 'TIME' ? 'T#2s' : '5',
                  96,
                )}
              </label>
            ))}
          {fb.outputs
            .filter((p) => p.type !== 'BOOL')
            .map((p) => (
              <label key={p.name} className="ld-pin-edit">
                <span className="ld-props-label">{p.name} →</span>
                {tagInput(
                  (cell.params[p.name] ?? '').replace(/^=>/, ''),
                  (v) => onPatch({ params: { ...cell.params, [p.name]: v ? `=>${v}` : '' } } as any),
                  'optional tag',
                  96,
                )}
              </label>
            ))}
        </>
      );
    }
  }
}
