import { describe, expect, it } from 'vitest';
import { Memory } from '../engine/memory';
import { BasePlant, type PlantDef } from '../engine/plant';
import { jsProgram, Runtime } from '../engine/runtime';
import { runScenario, type Scenario } from '../engine/scenario';
import { createFb, STDLIB } from '../engine/stdlib';
import { coerce, formatTime, normAddress, parseAddress } from '../engine/types';

const exec = (t: string, inst: any, now: number, inputs: Record<string, any>) => {
  Object.assign(inst, inputs);
  STDLIB[t].exec(inst, now);
  return inst;
};

describe('types', () => {
  it('parses and normalises addresses', () => {
    expect(parseAddress('%IX0.3')).toEqual({ area: 'I', size: 'X', index: 0, bit: 3 });
    expect(normAddress('%i1.2')).toBe('%IX1.2');
    expect(normAddress('%QW4')).toBe('%QW4');
    expect(parseAddress('%IX0.8')).toBeNull();
    expect(parseAddress('%IW0.1')).toBeNull();
  });
  it('wraps INT like hardware', () => {
    expect(coerce('INT', 32767 + 1)).toBe(-32768);
    expect(coerce('INT', 12.9)).toBe(12);
    expect(coerce('BOOL', 2)).toBe(true);
  });
  it('formats TIME literals', () => {
    expect(formatTime(90500)).toBe('T#1m30s500ms');
    expect(formatTime(0)).toBe('T#0s');
  });
});

describe('stdlib timers', () => {
  it('TON: Q after PT of continuous IN, resets when IN drops', () => {
    const t = createFb('TON');
    t.PT = 2000;
    exec('TON', t, 100, { IN: true });
    expect(t.Q).toBe(false);
    exec('TON', t, 2090, { IN: true });
    expect(t.Q).toBe(false);
    expect(t.ET).toBe(1990);
    exec('TON', t, 2100, { IN: true });
    expect(t.Q).toBe(true);
    expect(t.ET).toBe(2000);
    exec('TON', t, 2110, { IN: false });
    expect(t.Q).toBe(false);
    expect(t.ET).toBe(0);
  });
  it('TOF: holds Q for PT after IN drops, restarts if IN returns', () => {
    const t = createFb('TOF');
    t.PT = 500;
    exec('TOF', t, 0, { IN: false });
    expect(t.Q).toBe(false);
    exec('TOF', t, 10, { IN: true });
    expect(t.Q).toBe(true);
    exec('TOF', t, 20, { IN: false });
    exec('TOF', t, 300, { IN: false });
    expect(t.Q).toBe(true);
    exec('TOF', t, 310, { IN: true });
    exec('TOF', t, 320, { IN: false });
    exec('TOF', t, 810, { IN: false });
    expect(t.Q).toBe(true);
    exec('TOF', t, 820, { IN: false });
    expect(t.Q).toBe(false);
  });
  it('TP: fixed-length pulse, not retriggerable', () => {
    const t = createFb('TP');
    t.PT = 300;
    exec('TP', t, 0, { IN: true });
    expect(t.Q).toBe(true);
    exec('TP', t, 50, { IN: false });
    exec('TP', t, 100, { IN: true }); // edge during pulse: ignored
    exec('TP', t, 290, { IN: true });
    expect(t.Q).toBe(true);
    exec('TP', t, 300, { IN: true });
    expect(t.Q).toBe(false);
    expect(t.ET).toBe(300);
    exec('TP', t, 310, { IN: false });
    expect(t.ET).toBe(0);
  });
});

describe('stdlib counters, edges, latches', () => {
  it('CTU counts rising edges only', () => {
    const c = createFb('CTU');
    c.PV = 3;
    for (const cu of [true, true, false, true, false, true]) exec('CTU', c, 0, { CU: cu });
    expect(c.CV).toBe(3);
    expect(c.Q).toBe(true);
    exec('CTU', c, 0, { R: true });
    expect(c.CV).toBe(0);
  });
  it('CTD loads and counts down', () => {
    const c = createFb('CTD');
    exec('CTD', c, 0, { LD: true, PV: 2 });
    exec('CTD', c, 0, { LD: false, CD: true });
    exec('CTD', c, 0, { CD: false });
    expect(c.Q).toBe(false);
    exec('CTD', c, 0, { CD: true });
    expect(c.CV).toBe(0);
    expect(c.Q).toBe(true);
  });
  it('CTUD tracks up and down', () => {
    const c = createFb('CTUD');
    c.PV = 2;
    exec('CTUD', c, 0, { CU: true });
    exec('CTUD', c, 0, { CU: false });
    exec('CTUD', c, 0, { CU: true });
    expect(c.QU).toBe(true);
    exec('CTUD', c, 0, { CU: false, CD: true });
    expect(c.CV).toBe(1);
  });
  it('R_TRIG / F_TRIG fire for one call', () => {
    const r = createFb('R_TRIG');
    const f = createFb('F_TRIG');
    expect(exec('R_TRIG', r, 0, { CLK: true }).Q).toBe(true);
    expect(exec('R_TRIG', r, 0, { CLK: true }).Q).toBe(false);
    expect(exec('F_TRIG', f, 0, { CLK: false }).Q).toBe(false);
    exec('F_TRIG', f, 0, { CLK: true });
    expect(exec('F_TRIG', f, 0, { CLK: false }).Q).toBe(true);
  });
  it('SR is set-dominant, RS is reset-dominant', () => {
    expect(exec('SR', createFb('SR'), 0, { S1: true, R: true }).Q1).toBe(true);
    expect(exec('RS', createFb('RS'), 0, { S: true, R1: true }).Q1).toBe(false);
  });
});

describe('memory', () => {
  it('resolves names case-insensitively and aliases addresses', () => {
    const m = new Memory();
    m.declare({ name: 'Start', type: 'BOOL', address: '%IX0.0' });
    m.declare({ name: 'pb_start', type: 'BOOL', address: '%I0.0' });
    m.set('START', true);
    expect(m.get('%IX0.0')).toBe(true);
    expect(m.get('PB_START')).toBe(true);
    expect(m.get('%MX5.0')).toBe(false); // auto-created
  });
  it('rejects type/address mismatches and double declarations', () => {
    const m = new Memory();
    expect(() => m.declare({ name: 'x', type: 'INT', address: '%QX0.0' })).toThrow(/single bit/);
    m.declare({ name: 'x', type: 'INT' });
    expect(() => m.declare({ name: 'X', type: 'INT' })).toThrow(/twice/);
  });
  it('keeps retentive variables over a power cycle', () => {
    const m = new Memory();
    m.declare({ name: 'count', type: 'INT', retain: true });
    m.declare({ name: 'tmp', type: 'INT', init: 5 });
    m.set('count', 7);
    m.set('tmp', 9);
    m.restart();
    expect(m.get('count')).toBe(7);
    expect(m.get('tmp')).toBe(5);
  });
});

// A tiny plant: Start (NO push), Stop (NC push), contactor output, motor spins up after 100 ms.
class TestPlant extends BasePlant {
  state = { speed: 0 };
  inputs() {
    return { START: this.panel('START'), STOP: this.panel('STOP') };
  }
  step(dt: number) {
    this.state.speed = this.out.MOTOR ? Math.min(100, this.state.speed + dt) : Math.max(0, this.state.speed - dt);
  }
  probe(n: string) {
    return n === 'speed' ? this.state.speed : super.probe(n);
  }
}
const testPlant: PlantDef = {
  id: 'test',
  title: 'Test',
  desc: '',
  io: [
    { name: 'START', address: '%IX0.0', type: 'BOOL', dir: 'in', desc: 'Start', control: 'push' },
    { name: 'STOP', address: '%IX0.1', type: 'BOOL', dir: 'in', desc: 'Stop (NC)', control: 'push', nc: true },
    { name: 'MOTOR', address: '%QX0.0', type: 'BOOL', dir: 'out', desc: 'Contactor' },
  ],
  faults: [],
  create: () => new TestPlant(testPlant),
};
// Seal-in: MOTOR := (START OR MOTOR) AND STOP
const sealIn = jsProgram([], ({ mem }) => mem.set('MOTOR', ((mem.get('START') as boolean) || (mem.get('MOTOR') as boolean)) && (mem.get('STOP') as boolean)));

describe('runtime', () => {
  it('runs read → execute → write, one phase at a time', () => {
    const plant = testPlant.create();
    const rt = new Runtime(sealIn, plant);
    plant.operate('START', true);
    expect(rt.stepPhase()).toBe('read');
    expect(rt.mem.get('START')).toBe(true);
    expect(rt.stepPhase()).toBe('execute');
    expect(rt.mem.get('MOTOR')).toBe(true);
    expect(plant.probe('MOTOR')).toBe(false); // not written to the field yet
    expect(rt.stepPhase()).toBe('write');
    expect(plant.probe('MOTOR')).toBe(true);
    expect(rt.time).toBe(10);
  });
  it('the program does not see an input change until the next READ', () => {
    const plant = testPlant.create();
    const rt = new Runtime(sealIn, plant);
    rt.stepPhase(); // read with START released
    plant.operate('START', true);
    rt.stepPhase();
    expect(rt.mem.get('MOTOR')).toBe(false);
  });
  it('forces override field signals', () => {
    const plant = testPlant.create();
    const rt = new Runtime(sealIn, plant);
    rt.force('START', true);
    rt.scan();
    expect(plant.probe('MOTOR')).toBe(true);
  });
  it('faults on a runtime error and stops scanning', () => {
    const bad = jsProgram([], () => {
      throw new Error('Division by zero');
    });
    const rt = new Runtime(bad, testPlant.create());
    rt.runFor(100);
    expect(rt.fault?.message).toMatch(/Division/);
    expect(rt.time).toBe(0);
  });
  it('records a trace of changes', () => {
    const plant = testPlant.create();
    const rt = new Runtime(sealIn, plant, { record: ['speed'] });
    rt.runFor(50);
    plant.operate('START', true);
    rt.runFor(50);
    const motor = rt.trace.signals.get('MOTOR')!;
    expect(motor.points).toEqual([[0, false], [60, true]]);
    expect(rt.trace.valueAt('speed', 100)).toBe(50); // spinning since the write at t=50
  });
});

describe('scenario runner', () => {
  const scenario: Scenario = {
    name: 'start, then stop',
    steps: [
      { at: 0, set: { START: true } },
      { at: 100, set: { START: false } },
      { at: 150, expect: { MOTOR: true }, note: 'seal-in holds the motor after Start is released' },
      { at: 300, expect: { speed: { min: 100 } } },
      { at: 400, set: { STOP: true } },
      { at: 400, expect: { MOTOR: false }, within: 30, hold: 100, note: 'stop drops the motor' },
    ],
  };
  it('passes a correct program', () => {
    const r = runScenario(sealIn, testPlant, scenario);
    expect(r.checks.map((c) => [c.key, c.passed])).toEqual([
      ['MOTOR', true],
      ['speed', true],
      ['MOTOR', true],
    ]);
    expect(r.passed).toBe(true);
  });
  it('fails a program without seal-in and says when', () => {
    const noSeal = jsProgram([], ({ mem }) => mem.set('MOTOR', (mem.get('START') as boolean) && (mem.get('STOP') as boolean)));
    const r = runScenario(noSeal, testPlant, scenario);
    expect(r.passed).toBe(false);
    expect(r.checks[0]).toMatchObject({ key: 'MOTOR', passed: false, got: 'FALSE', failedAt: 150 });
  });
  it('reports compile-time declaration errors', () => {
    const p = jsProgram([{ name: 'START', type: 'BOOL' }], () => {});
    const r = runScenario(p, testPlant, scenario);
    expect(r.error?.message).toMatch(/already a plant I\/O tag/);
  });
});

describe('scenario power cycle', () => {
  it('a power cycle clears ordinary variables and keeps RETAIN ones', async () => {
    const { compileST } = await import('../engine/st/compile');
    const { runScenario } = await import('../engine/scenario');
    const prog = compileST('VAR n : INT; END_VAR\nVAR RETAIN r : INT; END_VAR\nn := n + 1; r := r + 1;', { globals: [] });
    const res = runScenario(prog, undefined, {
      name: 'pc',
      steps: [{ at: 100, powerCycle: true }, { at: 100, expect: { n: { min: 10 }, r: { min: 10 } } }, { at: 150, expect: { n: { max: 6 }, r: { min: 14 } } }],
    });
    expect(res.checks.map((c) => c.passed)).toEqual([true, true, true, true]);
  });
});
