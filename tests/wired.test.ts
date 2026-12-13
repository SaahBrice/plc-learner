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
