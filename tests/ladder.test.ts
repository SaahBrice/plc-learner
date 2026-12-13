import { describe, expect, it } from 'vitest';
import { compileLadder, LadderError } from '../engine/ladder/compile';
import { ladder, parseLadderText } from '../engine/ladder/model';
import { Runtime } from '../engine/runtime';
import type { GlobalTag } from '../engine/st/compile';
import type { VarDecl } from '../engine/types';

const IO: GlobalTag[] = [
  { name: 'START', type: 'BOOL', address: '%IX0.0', dir: 'in' },
  { name: 'STOP', type: 'BOOL', address: '%IX0.1', dir: 'in' },
  { name: 'PE', type: 'BOOL', address: '%IX0.2', dir: 'in' },
  { name: 'LEVEL', type: 'INT', address: '%IW0', dir: 'in' },
  { name: 'MOTOR', type: 'BOOL', address: '%QX0.0', dir: 'out' },
  { name: 'LAMP', type: 'BOOL', address: '%QX0.1', dir: 'out' },
];
const decls = IO.map(({ name, type, address }) => ({ name, type, address }));

function build(vars: VarDecl[], text: string) {
  const p = compileLadder(ladder(vars, text), { globals: IO });
  const rt = new Runtime(p, undefined, { globals: decls });
  return { p, rt, set: (k: string, v: any) => rt.mem.set(k, v), get: (k: string) => rt.read(k) };
}

function ldErr(vars: VarDecl[], text: string) {
  try {
    compileLadder(ladder(vars, text), { globals: IO });
  } catch (e) {
    if (e instanceof LadderError) return e;
    throw e;
  }
  throw new Error('expected a ladder error');
}

describe('ladder text notation', () => {
  it('parses contacts, coils, links and comments', () => {
    const [r] = parseLadderText(`
      // seal-in
      [START]   [/STOP]  (MOTOR)
      [MOTOR]  +.
    `);
    expect(r.comment).toBe('seal-in');
    expect(r.rows).toBe(2);
    expect(r.cols).toBe(3);
    expect(r.cells['0,1']).toEqual({ t: 'contact', kind: 'NC', tag: 'STOP' });
    expect(r.cells['0,2']).toEqual({ t: 'coil', kind: 'normal', tag: 'MOTOR' });
    expect(r.links).toEqual(['0,1']);
  });
  it('parses boxes and compare contacts', () => {
    const [r] = parseLadderText('[LEVEL >= 80]  {TON T1 PT=T#2s ET=>elapsed}  (LAMP)\n.  .');
    expect(r.cells['0,0']).toEqual({ t: 'cmp', op: '>=', a: 'LEVEL', b: '80' });
    expect(r.cells['0,1']).toEqual({ t: 'fb', fbType: 'TON', inst: 'T1', params: { PT: 'T#2s', ET: '=>elapsed' } });
  });
});

describe('ladder power flow', () => {
  it('seal-in: start latches, release holds, stop breaks', () => {
    // STOP is wired NC, so the program uses a NO contact on it (TRUE while healthy)
    const { rt, set, get } = build([], `
      [START]   [STOP]  (MOTOR)
      [MOTOR]  +.
    `);
    set('STOP', true);
    rt.scan();
    expect(get('MOTOR')).toBe(false);
    set('START', true);
    rt.scan();
    expect(get('MOTOR')).toBe(true);
    set('START', false);
    rt.scan();
    expect(get('MOTOR')).toBe(true);
    set('STOP', false);
    rt.scan();
    expect(get('MOTOR')).toBe(false);
  });
  it('records pre/post power for the animation', () => {
    const { p, rt, set } = build([], `
      [START]   [STOP]  (MOTOR)
      [MOTOR]  +.
    `);
    set('START', true);
    rt.scan();
    const tr = p.lastTrace[0];
    // boundary 1: row 0 has power from START; the link merges it into row 1
    expect(tr.pre[1]).toEqual([true, false]);
    expect(tr.post[1]).toEqual([true, true]);
    // STOP is FALSE: no power reaches the coil
    expect(tr.pre[2]).toEqual([false, false]);
  });
  it('NC contacts, set/reset coils and negated coils', () => {
    const { rt, set, get } = build([{ name: 'latched', type: 'BOOL' }], `
      [START]  (S latched)

      [/STOP]  (R latched)

      [latched]  (/LAMP)
    `);
    set('STOP', true);
    set('START', true);
    rt.scan();
    expect(get('latched')).toBe(true);
    expect(get('LAMP')).toBe(false);
    set('START', false);
    set('STOP', false);
    rt.scan();
    expect(get('latched')).toBe(false);
    expect(get('LAMP')).toBe(true);
  });
  it('P contact passes power for exactly one scan', () => {
    const { rt, set, rt: { mem } } = build([{ name: 'count', type: 'INT' }], '[P PE]  {ADD count 1 -> count}');
    for (const v of [true, true, true, false, true, false, true, true]) {
      set('PE', v);
      rt.scan();
    }
    expect(mem.get('count')).toBe(3);
  });
  it('TON box: Q drives the rung after PT, ET goes to a tag', () => {
    const { rt, set, get } = build(
      [{ name: 'T1', type: 'TON' }, { name: 'elapsed', type: 'TIME' }],
      `[START]  {TON T1 PT=T#1s ET=>elapsed}  (LAMP)
       .        .`,
    );
    set('START', true);
    rt.runFor(990);
    expect(get('LAMP')).toBe(false);
    expect(get('elapsed')).toBe(980);
    rt.runFor(20);
    expect(get('LAMP')).toBe(true);
  });
  it('CTU box: R pin wired from its own row, PV bound', () => {
    const { rt, set, get } = build(
      [{ name: 'C1', type: 'CTU' }],
      `[P PE]   {CTU C1 PV=3}  (LAMP)
       [STOP]   .
       .        .`,
    );
    set('STOP', false);
    for (const v of [true, false, true, false, true, false]) {
      set('PE', v);
      rt.scan();
    }
    expect(get('C1.CV')).toBe(3);
    expect(get('LAMP')).toBe(true);
    set('STOP', true); // reset pin
    rt.scan();
    expect(get('C1.CV')).toBe(0);
    expect(get('LAMP')).toBe(false);
  });
  it('compare contacts and MOVE boxes', () => {
    const { rt, set, get } = build([{ name: 'setpoint', type: 'INT' }], `
      [LEVEL > 80]  (LAMP)

      [START]  {MOVE 42 -> setpoint}
    `);
    set('LEVEL', 81);
    set('START', true);
    rt.scan();
    expect(get('LAMP')).toBe(true);
    expect(get('setpoint')).toBe(42);
  });
  it('OR branch with a parallel contact in the middle of a rung', () => {
    // MOTOR := START AND (PE OR fb) AND STOP
    const { p, rt, set, get } = build([{ name: 'fb', type: 'BOOL' }], `
      [START]   [PE]   ---  [STOP]  (MOTOR)
      .        +[fb]  +.
    `);
    set('START', true);
    set('STOP', true);
    rt.scan();
    expect(get('MOTOR')).toBe(false);
    set('fb', true);
    rt.scan();
    expect(get('MOTOR')).toBe(true);
    expect(p.lastTrace[0].post[2]).toEqual([true, true]); // merged after the branch
    set('fb', false);
    set('PE', true);
    rt.scan();
    expect(get('MOTOR')).toBe(true);
    set('START', false);
    rt.scan();
    expect(get('MOTOR')).toBe(false);
  });
});

describe('ladder errors and warnings', () => {
  it('unknown tag with a suggestion, located at its cell', () => {
    const e = ldErr([], '---  [STRAT]  (MOTOR)');
    expect(e.message).toMatch(/Unknown tag STRAT\. Did you mean START\?/);
    expect([e.rung, e.row, e.colIdx]).toEqual([0, 0, 1]);
  });
  it('a coil cannot drive an input', () => {
    expect(ldErr([], '[STOP]  (START)').message).toMatch(/START is an input/);
  });
  it('a contact on a number suggests a compare contact', () => {
    expect(ldErr([], '[LEVEL]  (LAMP)').message).toMatch(/compare contact/);
  });
  it('a timer without PT', () => {
    expect(ldErr([{ name: 'T1', type: 'TON' }], '[START]  {TON T1}  (LAMP)\n.  .').message).toMatch(/Set TON\.PT/);
  });
  it('a timer with a plain number for PT', () => {
    expect(ldErr([{ name: 'T1', type: 'TON' }], '[START]  {TON T1 PT=2000}  (LAMP)\n.  .').message).toMatch(/T#2s/);
  });
  it('a box that does not fit', () => {
    expect(ldErr([{ name: 'C1', type: 'CTU' }], '[START]  {CTU C1 PV=3}  (LAMP)').message).toMatch(/needs 3 rows/);
  });
  it('warns about the same coil in two rungs', () => {
    const p = compileLadder(ladder([], '[START]  (MOTOR)\n\n[PE]  (MOTOR)'), { globals: IO });
    expect(p.warnings[0].message).toMatch(/MOTOR is driven by 2 coils \(rungs 1, 2\)/);
  });

  it('keeps edge memories per run, not per compiled program', () => {
    const p = compileLadder(ladder([], '[P START]  (S MOTOR)'), { globals: IO });
    const a = new Runtime(p, undefined, { globals: IO });
    a.mem.set('START', true);
    a.scan();
    expect(a.mem.get('MOTOR')).toBe(true);
    // a second run of the same compiled program must see the press as a fresh edge
    const b = new Runtime(p, undefined, { globals: IO });
    b.mem.set('START', true);
    b.scan();
    expect(b.mem.get('MOTOR')).toBe(true);
  });
});
