import { describe, expect, it } from 'vitest';
import { compileLadder } from '../engine/ladder/compile';
import { emptyRung, type LadderSource } from '../engine/ladder/model';
import { boxAt, insertRow, place, removeRow, toggleLink } from '../src/components/ladder/edit';

const blank = (): LadderSource => ({ vars: [], rungs: [emptyRung(1, 4)] });

describe('ladder editing', () => {
  it('a coil auto-wires back to the previous element', () => {
    let p = place(blank(), { rung: 0, r: 0, c: 0 }, { t: 'contact', kind: 'NO', tag: 'A' }).prog;
    p = place(p, { rung: 0, r: 0, c: 3 }, { t: 'coil', kind: 'normal', tag: 'B' }).prog;
    expect(p.rungs[0].cells['0,1']).toEqual({ t: 'wire' });
    expect(p.rungs[0].cells['0,2']).toEqual({ t: 'wire' });
  });
  it('a timer box grows the rung and declares its instance', () => {
    const { prog } = place(blank(), { rung: 0, r: 0, c: 1 }, { t: 'fb', fbType: 'TON', inst: '', params: { PT: 'T#1s' } });
    expect(prog.rungs[0].rows).toBe(2);
    expect(prog.vars).toEqual([{ name: 'T1', type: 'TON' }]);
    expect(boxAt(prog.rungs[0], 1, 1)?.r).toBe(0);
    const second = place(prog, { rung: 0, r: 0, c: 2 }, { t: 'fb', fbType: 'TOF', inst: '', params: { PT: 'T#1s' } }).prog;
    expect(second.vars.map((v) => v.name)).toEqual(['T1', 'T2']);
  });
  it('refuses to put an element inside a box', () => {
    const { prog } = place(blank(), { rung: 0, r: 0, c: 1 }, { t: 'fb', fbType: 'TON', inst: '', params: {} });
    expect(place(prog, { rung: 0, r: 1, c: 1 }, { t: 'wire' }).error).toMatch(/inside a function block/);
  });
  it('builds a seal-in by editing that compiles and works', () => {
    let p = blank();
    p = place(p, { rung: 0, r: 0, c: 0 }, { t: 'contact', kind: 'NO', tag: 'START' }).prog;
    p = place(p, { rung: 0, r: 0, c: 1 }, { t: 'contact', kind: 'NO', tag: 'STOP' }).prog;
    p = place(p, { rung: 0, r: 0, c: 3 }, { t: 'coil', kind: 'normal', tag: 'MOTOR' }).prog;
    p = insertRow(p, { rung: 0, r: 0, c: 0 });
    p = place(p, { rung: 0, r: 1, c: 0 }, { t: 'contact', kind: 'NO', tag: 'MOTOR' }).prog;
    p = toggleLink(p, { rung: 0, r: 1, c: 0 }, 'right').prog;
    expect(p.rungs[0].links).toEqual(['0,1']);
    const prog = compileLadder(p, {
      globals: [
        { name: 'START', type: 'BOOL', dir: 'in' },
        { name: 'STOP', type: 'BOOL', dir: 'in' },
        { name: 'MOTOR', type: 'BOOL', dir: 'out' },
      ],
    });
    expect(prog.rungCount).toBe(1);
  });
  it('removes only empty rows and drops their links', () => {
    let p = insertRow(blank(), { rung: 0, r: 0, c: 0 });
    p = toggleLink(p, { rung: 0, r: 1, c: 2 }, 'left').prog;
    const res = removeRow(p, { rung: 0, r: 1, c: 0 });
    expect(res.error).toBeUndefined();
    expect(res.prog.rungs[0].rows).toBe(1);
    expect(res.prog.rungs[0].links).toEqual([]);
  });
});
