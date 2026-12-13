// A crossroads: two directions A and B, each with red/yellow/green, plus a pedestrian crossing on A.
import { BasePlant, type PlantDef } from '../engine/plant.js';

export class TrafficLight extends BasePlant {
  state = { conflict: false, conflictAt: -1, t: 0 };

  inputs() {
    return { PED_BTN: this.panel('PED_BTN'), NIGHT: this.panel('NIGHT') };
  }

  step(dt: number) {
    const o = this.out;
    this.state.t += dt;
    const goA = o.GRN_A || o.YEL_A;
    const goB = o.GRN_B || o.YEL_B;
    if ((goA && goB) || (o.WALK && goA)) {
      if (!this.state.conflict) this.state.conflictAt = this.state.t;
      this.state.conflict = true;
    }
  }

  probe(name: string) {
    if (name === 'conflict') return this.state.conflict;
    return super.probe(name);
  }
}

export const trafficLight: PlantDef = {
  id: 'trafficLight',
  title: 'Traffic lights',
  desc: 'A crossroads with signals for directions A and B and a pedestrian crossing across A.',
  io: [
    { name: 'PED_BTN', address: '%IX0.0', type: 'BOOL', dir: 'in', desc: 'Pedestrian request button (NO)', control: 'push' },
    { name: 'NIGHT', address: '%IX0.1', type: 'BOOL', dir: 'in', desc: 'Night mode switch: flash yellow', control: 'toggle' },
    { name: 'RED_A', address: '%QX0.0', type: 'BOOL', dir: 'out', desc: 'Direction A red' },
    { name: 'YEL_A', address: '%QX0.1', type: 'BOOL', dir: 'out', desc: 'Direction A yellow' },
    { name: 'GRN_A', address: '%QX0.2', type: 'BOOL', dir: 'out', desc: 'Direction A green' },
    { name: 'RED_B', address: '%QX0.3', type: 'BOOL', dir: 'out', desc: 'Direction B red' },
    { name: 'YEL_B', address: '%QX0.4', type: 'BOOL', dir: 'out', desc: 'Direction B yellow' },
    { name: 'GRN_B', address: '%QX0.5', type: 'BOOL', dir: 'out', desc: 'Direction B green' },
    { name: 'WALK', address: '%QX0.6', type: 'BOOL', dir: 'out', desc: 'Pedestrian walk signal' },
  ],
  faults: [],
  create: () => new TrafficLight(trafficLight),
};
