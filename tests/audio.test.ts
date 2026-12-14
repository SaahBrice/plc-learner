import { describe, expect, it } from 'vitest';
import { schematicSnapshots } from '../content/schematicSim';
import { Conveyor } from '../plants/conveyor';
import { MotorStarter } from '../plants/motorStarter';
import { PLANTS } from '../plants';
import { starterDrawing } from '../plants/wiredStarter';
import { diagramFrame, plantFrame, transitions } from '../src/lib/audio/events';

describe('machine sound cues', () => {
  it('starts quietly and stays quiet on unchanged frames for every plant', () => {
    for (const def of Object.values(PLANTS)) {
      const plant = def.create();
      const f = plantFrame(plant);
      expect(f.motor).toBe(0);
      expect(transitions(f, plantFrame(plant)).size).toBe(0);
    }
  });

  it('follows actual contact travel, acceleration, coast and overload', () => {
    const p = PLANTS.motorStarter.create() as MotorStarter;
    let last = plantFrame(p);
    const step = (ms: number) => {
      p.step(ms);
      const next = plantFrame(p);
      const sounds = transitions(last, next);
      last = next;
      return [...sounds];
    };
    p.writeOutputs({ MOTOR: true });
    expect(step(10)).toEqual([]);
    expect(step(20)).toEqual(['close']);
    const slow = last.motor;
    expect(step(100)).toEqual([]);
    expect(last.motor).toBeGreaterThan(slow);
    expect(last.load).toBeGreaterThan(0);
    p.writeOutputs({ MOTOR: false });
    expect(step(30)).toEqual(['open']);
    expect(last.motor).toBeGreaterThan(0);
    expect(last.load).toBe(0);
    p.setFault('jam', true);
    p.writeOutputs({ MOTOR: true });
    step(30);
    const sounds = Array.from({ length: 30 }, () => step(100)).flat();
    expect(sounds).toEqual(['trip']);
  });

  it('uses the same contact sounds for live and animated drawing states, including supply loss', () => {
    const def = starterDrawing();
    const frames = schematicSnapshots(def, [{}, { plc: { MOTOR: true } }, { brk: { W_MOTOR: true } }, { weld: { K1: true } }])
      .map(s => diagramFrame(def, s.dev, s.results));
    expect([...transitions(frames[0], frames[1])]).toEqual(['close']);
    expect(frames[1].motor).toBe(1);
    expect([...transitions(frames[1], frames[2])]).toEqual(['open']);
    expect(frames[2].motor).toBe(0);
    expect(frames[3].motor).toBe(1);
    const plant = PLANTS.wiredStarter.create();
    plant.writeOutputs({ MOTOR: true });
    plant.step(60);
    expect(plantFrame(plant)).toEqual(frames[1]);
  });

  it('distinguishes a slipping belt from motor failure and a box arriving', () => {
    const p = PLANTS.conveyor.create() as Conveyor;
    p.writeOutputs({ CONV: true });
    p.step(10);
    const normal = plantFrame(p);
    p.setFault('beltSlip', true);
    const slip = plantFrame(p);
    expect(slip.motor).toBe(normal.motor);
    expect(slip.belt).toBeLessThan(normal.belt);
    p.operate('box', true);
    expect([...transitions(slip, plantFrame(p))]).toEqual(['sensor']);
    p.step(40000);
    expect(transitions(slip, plantFrame(p)).has('box')).toBe(true);
    p.setFault('motorFail', true);
    p.step(10);
    expect(plantFrame(p).motor).toBe(0);
  });

  it('a dry pump makes motor noise but no water, a failed pump makes neither', () => {
    const p = PLANTS.tank.create();
    p.operate('level', 0);
    p.writeOutputs({ PUMP: true });
    p.step(10);
    expect(plantFrame(p).motor).toBeGreaterThan(0);
    expect(plantFrame(p).water).toBe(0);
    p.setFault('pumpFail', true);
    p.step(10);
    expect(plantFrame(p).motor).toBe(0);
    p.writeOutputs({ VALVE_IN: true });
    p.step(10);
    expect(plantFrame(p).water).toBeGreaterThan(0);
  });
});
