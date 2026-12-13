import { describe, expect, it } from 'vitest';
import { compileProgram } from '../engine/program';
import { Runtime } from '../engine/runtime';
import { runScenario } from '../engine/scenario';
import { conveyor, motorStarter, panel, tank, trafficLight } from '../plants';
import { mAtoRaw } from '../plants/tank';

const st = (code: string, plant: any) => compileProgram({ lang: 'st', code }, plant);

describe('motor starter', () => {
  const prog = st('MOTOR := (START OR MOTOR) AND STOP AND OL; LAMP_RUN := AUX; LAMP_FAULT := NOT OL;', motorStarter);

  it('starts, runs up to speed and stops', () => {
    const r = runScenario(prog, motorStarter, {
      name: 'start/stop',
      steps: [
        { at: 0, set: { START: true } },
        { at: 200, set: { START: false } },
        { at: 100, expect: { contactor: true, AUX: true } },
        { at: 3000, expect: { speed: { min: 1400 }, LAMP_RUN: true } },
        { at: 3000, set: { STOP: true } },
        { at: 3100, expect: { contactor: false } },
      ],
    });
    expect(r.checks.filter((c) => !c.passed)).toEqual([]);
  });

  it('a jammed pump trips the overload after about 2.5 s', () => {
    const r = runScenario(prog, motorStarter, {
      name: 'jam',
      steps: [
        { at: 0, set: { START: true }, fault: { jam: true } },
        { at: 2000, expect: { tripped: false } },
        { at: 2600, expect: { tripped: true, MOTOR: false, LAMP_FAULT: true }, within: 100 },
      ],
    });
    expect(r.checks.filter((c) => !c.passed)).toEqual([]);
  });

  it('ignoring the overload burns the motor', () => {
    const careless = st('MOTOR := (START OR MOTOR) AND STOP;', motorStarter);
    const r = runScenario(careless, motorStarter, {
      name: 'careless',
      steps: [
        { at: 0, set: { START: true }, fault: { jam: true } },
        { at: 12000, expect: { burnt: true } },
      ],
    });
    expect(r.passed).toBe(true);
  });

  it('a broken Stop wire means the motor cannot start (fail-safe NC wiring)', () => {
    const r = runScenario(prog, motorStarter, {
      name: 'wire break',
      steps: [
        { at: 0, fault: { stopWireBreak: true }, set: { START: true } },
        { at: 500, expect: { contactor: false } },
      ],
    });
    expect(r.passed).toBe(true);
  });

  it('a welded contactor keeps the motor running after Stop', () => {
    const plant = motorStarter.create();
    const rt = new Runtime(prog, plant);
    plant.operate('START', true);
    rt.runFor(200);
    plant.setFault('contactorWelded', true);
    plant.operate('START', false);
    plant.operate('STOP', true);
    rt.runFor(500);
    expect(rt.read('MOTOR')).toBe(false);
    expect(plant.probe('contactor')).toBe(true);
  });
});

describe('conveyor', () => {
  it('carries a box past both photo-eyes into the bin', () => {
    const prog = st('CONV := (START OR CONV) AND STOP;', conveyor);
    const plant = conveyor.create();
    const rt = new Runtime(prog, plant);
    plant.operate('box', true);
    plant.operate('START', true);
    rt.runFor(100);
    plant.operate('START', false);
    expect(rt.read('PE_IN')).toBe(true); // box starts under the entry eye
    rt.runFor(2000);
    expect(rt.read('PE_IN')).toBe(false);
    rt.runFor(6500); // centre reaches 270 cm after (270-15)/30 = 8.5 s
    expect(rt.read('PE_END')).toBe(true);
    rt.runFor(2000);
    expect(plant.probe('delivered')).toBe(1);
  });
  it('a dirty end eye reads blocked all the time', () => {
    const plant = conveyor.create();
    plant.setFault('peDirty', true);
    expect(plant.inputs().PE_END).toBe(true);
  });
});

describe('tank', () => {
  it('reports 4–20 mA as raw counts with a live zero', () => {
    const plant = tank.create();
    plant.operate('level', 0);
    expect(plant.inputs().LEVEL_RAW).toBe(5530);
    plant.operate('level', 100);
    expect(plant.inputs().LEVEL_RAW).toBe(27648);
    plant.operate('level', 50);
    expect(plant.inputs().LEVEL_RAW).toBe(mAtoRaw(12));
    plant.setFault('transmitterWireBreak', true);
    expect(plant.inputs().LEVEL_RAW).toBe(0);
  });
  it('a two-float pump control keeps the level between the floats', () => {
    const prog = st('IF LS_HIGH THEN PUMP := TRUE; ELSIF NOT LS_LOW THEN PUMP := FALSE; END_IF;', tank);
    const r = runScenario(prog, tank, {
      name: 'auto drain',
      steps: [
        { at: 0, set: { level: 50, inflow: 3 } },
        { at: 60000, expect: { overflowed: false, dryRun: false, level: { min: 5, max: 95 } } },
      ],
    });
    expect(r.checks.filter((c) => !c.passed)).toEqual([]);
  });
  it('scales the raw value to percent in ST', () => {
    const prog = st(
      `VAR pct : REAL; END_VAR
       pct := (INT_TO_REAL(LEVEL_RAW) - 5530.0) * 100.0 / (27648.0 - 5530.0);`,
      tank,
    );
    const plant = tank.create();
    plant.operate('level', 73);
    const rt = new Runtime(prog, plant);
    rt.scan();
    expect(rt.read('pct') as number).toBeCloseTo(73, 1);
  });
});

describe('traffic lights and panel', () => {
  it('flags conflicting greens', () => {
    const prog = st('GRN_A := TRUE; GRN_B := NIGHT;', trafficLight);
    const r = runScenario(prog, trafficLight, {
      name: 'conflict',
      steps: [
        { at: 100, expect: { conflict: false } },
        { at: 100, set: { NIGHT: true } },
        { at: 200, expect: { conflict: true } },
      ],
    });
    expect(r.passed).toBe(true);
  });
  it('panel: PB3 is wired NC', () => {
    const p = panel.create();
    expect(p.inputs().PB3).toBe(true);
    p.operate('PB3', true);
    expect(p.inputs().PB3).toBe(false);
  });
});
