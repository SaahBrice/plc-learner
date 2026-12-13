import { describe, expect, it } from 'vitest';
import { compileProgram } from '../engine/program';
import { runScenario } from '../engine/scenario';
import { wiredStarter } from '../plants';
import { WiredPlant } from '../plants/wired';

const prog = compileProgram({ lang: 'st', code: 'MOTOR := (START OR MOTOR) AND STOP AND OL; LAMP_RUN := AUX; LAMP_FAULT := NOT OL;' }, wiredStarter);

describe('wired motor starter', () => {
  it('reads the drawing: NC stop and overload give TRUE at rest', () => {
    const p = wiredStarter.create() as WiredPlant;
    expect(p.inputs()).toEqual({ STOP: true, START: false, OL: true, AUX: false, JOG: false });
    p.operate('S1', true);
    expect(p.inputs().START).toBe(true);
    p.operate('STOP', true);
    expect(p.inputs().STOP).toBe(false);
  });

  it('the program drives the contactor through the output terminal', () => {
    const r = runScenario(prog, wiredStarter, {
      name: 'start/stop',
      steps: [
        { at: 0, set: { START: true } },
        { at: 200, set: { START: false } },
        { at: 300, expect: { K1: true, M1: true, AUX: true, LAMP_RUN: true, H1: true } },
        { at: 500, set: { STOP: true } },
        { at: 600, expect: { K1: false, M1: false, LAMP_RUN: false } },
      ],
    });
    expect(r.checks.filter((c) => !c.passed)).toEqual([]);
  });

  it('an overload trip stops the motor and lights the fault lamp', () => {
    const r = runScenario(prog, wiredStarter, {
      name: 'trip',
      steps: [
        { at: 0, set: { START: true } },
        { at: 100, set: { START: false } },
        { at: 300, fault: { trip: true } },
        { at: 400, expect: { M1: false, LAMP_FAULT: true, H2: true } },
      ],
    });
    expect(r.checks.filter((c) => !c.passed)).toEqual([]);
  });

  it('a welded contactor keeps the motor and AUX on with MOTOR off', () => {
    const r = runScenario(prog, wiredStarter, {
      name: 'weld',
      steps: [
        { at: 0, set: { START: true } },
        { at: 100, set: { START: false }, fault: { weldK1: true } },
        { at: 300, set: { STOP: true } },
        { at: 400, expect: { MOTOR: false, AUX: true, M1: true } },
      ],
    });
    expect(r.checks.filter((c) => !c.passed)).toEqual([]);
  });
});

describe('wired oven', () => {
  it('heater runs from its output and lights the heater bank', async () => {
    const { wiredOven } = await import('../plants');
    const p = compileProgram({ lang: 'st', code: 'FAN := (FAN_START OR FAN) AND STOP AND OL; HEATER := FAN AND HEAT_SEL; LAMP_HEAT := HEATER;' }, wiredOven);
    const r = runScenario(p, wiredOven, {
      name: 'oven',
      steps: [
        { at: 0, set: { FAN_START: true } },
        { at: 100, set: { FAN_START: false, HEAT_SEL: true } },
        { at: 300, expect: { M1: true, E1: true, H1: true } },
        { at: 400, set: { STOP: true } },
        { at: 500, expect: { M1: false, E1: false } },
      ],
    });
    expect(r.checks.filter((c) => !c.passed)).toEqual([]);
  });
});

describe('new wired plants', () => {
  it('star-delta: star then delta; overlapping with bridged interlocks shorts and trips Q1', async () => {
    const { wiredStarDelta } = await import('../plants');
    const code = `
      PROGRAM P VAR T1 : TON; END_VAR
      MAIN := (START OR MAIN) AND STOP AND OL;
      T1(IN := MAIN, PT := T#1s);
      STAR := MAIN AND NOT T1.Q;
      DELTA := MAIN AND T1.Q;
      LAMP_RUN := MAIN;
      END_PROGRAM`;
    const p = compileProgram({ lang: 'st', code }, wiredStarDelta);
    const ok = runScenario(p, wiredStarDelta, {
      name: 'sd',
      steps: [
        { at: 0, set: { START: true } },
        { at: 100, set: { START: false } },
        { at: 500, expect: { 'M1.star': true, K2: true, K3: false } },
        { at: 1500, expect: { 'M1.delta': true, K2: false, K3: true, SHORT: false } },
      ],
    });
    expect(ok.checks.filter((c) => !c.passed)).toEqual([]);
    // the program changes over in one scan: harmless behind the interlock, a short through the arc without it
    const bad = runScenario(p, wiredStarDelta, {
      name: 'bridged',
      steps: [
        { at: 0, set: { START: true }, fault: { jumpers: true } },
        { at: 100, set: { START: false } },
        { at: 1500, expect: { SHORT: true, M1: false } },
      ],
    });
    expect(bad.checks.filter((c) => !c.passed)).toEqual([]);
  });

  it('gate: opens to the limit, closes back; driving past a limit stalls and trips', async () => {
    const { wiredGate } = await import('../plants');
    const good = compileProgram({ lang: 'st', code: 'K_OPEN := (OPEN OR K_OPEN) AND STOP AND LS_OPEN AND NOT K_CLOSE AND OL; K_CLOSE := (CLOSE OR K_CLOSE) AND STOP AND LS_CLOSED AND NOT K_OPEN AND OL; BEACON := K_OPEN OR K_CLOSE;' }, wiredGate);
    const r = runScenario(good, wiredGate, {
      name: 'gate',
      steps: [
        { at: 50, expect: { LS_CLOSED: false, LS_OPEN: true } },
        { at: 100, set: { OPEN: true } },
        { at: 200, set: { OPEN: false } },
        { at: 2000, expect: { K_OPEN: true, 'M1.dir': 1 } },
        { at: 5400, expect: { K_OPEN: false, LS_OPEN: false, pos: { min: 99, max: 103 } } },
        { at: 5500, set: { CLOSE: true } },
        { at: 5600, set: { CLOSE: false } },
        { at: 11000, expect: { K_CLOSE: false, LS_CLOSED: false } },
      ],
    });
    expect(r.checks.filter((c) => !c.passed)).toEqual([]);
    const blind = compileProgram({ lang: 'st', code: 'K_OPEN := (OPEN OR K_OPEN) AND STOP AND OL;' }, wiredGate);
    const r2 = runScenario(blind, wiredGate, {
      name: 'no limits',
      steps: [
        { at: 0, set: { OPEN: true } },
        { at: 100, set: { OPEN: false } },
        { at: 8000, expect: { F2: true, K1: false, OL: false } },
      ],
    });
    expect(r2.checks.filter((c) => !c.passed)).toEqual([]);
  });

  it('mixer: the hardwired E-stop contact stops the motor even with the output stuck on', async () => {
    const { wiredMixer } = await import('../plants');
    const p = compileProgram({ lang: 'st', code: 'MOTOR := (START OR MOTOR) AND STOP AND ESTOP_OK AND GUARD AND OL;' }, wiredMixer);
    const r = runScenario(p, wiredMixer, {
      name: 'estop',
      steps: [
        { at: 50, expect: { GUARD: true, ESTOP_OK: true } },
        { at: 0, set: { START: true } },
        { at: 100, set: { START: false }, fault: { stuck: true } },
        { at: 300, set: { STOP: true } },
        { at: 400, expect: { MOTOR: false, K1: true, M1: true } },
        { at: 500, set: { S0: true } },
        { at: 600, expect: { K1: false, M1: false, ESTOP_OK: false } },
      ],
    });
    expect(r.checks.filter((c) => !c.passed)).toEqual([]);
  });
});
