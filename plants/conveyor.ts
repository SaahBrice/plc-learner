// A 3 m belt conveyor with an entry and an end photo-eye. Boxes are placed at the entry and fall into a bin at the end.
import { BasePlant, type PlantDef } from '../engine/plant.js';

export const BELT_CM = 300;
export const PE_IN_CM = 30;
export const PE_END_CM = 270;
export const BOX_CM = 30;
const SPEED = 30; // cm/s

export interface Box {
  id: number;
  x: number; // centre, cm from the entry end
}

export class Conveyor extends BasePlant {
  state = { boxes: [] as Box[], delivered: 0, nextId: 1, feeder: false, feedTimer: 0, beltPos: 0, moving: false };

  private blocked(at: number) {
    return this.state.boxes.some((b) => Math.abs(b.x - at) < BOX_CM / 2);
  }

  inputs() {
    return {
      START: this.panel('START'),
      STOP: this.panel('STOP'),
      PE_IN: this.blocked(PE_IN_CM),
      PE_END: this.fault.peDirty ? true : this.blocked(PE_END_CM),
    };
  }

  private addBox() {
    const s = this.state;
    if (s.boxes.some((b) => b.x < BOX_CM * 1.6)) return false;
    // placed on the entry eye, so PE_IN sees it even while the belt stands
    s.boxes.push({ id: s.nextId++, x: BOX_CM / 2 + 1 });
    return true;
  }

  step(dt: number) {
    const s = this.state;
    s.moving = !!this.out.CONV && !this.fault.motorFail;
    if (s.moving) {
      const d = (SPEED * (this.fault.beltSlip ? 0.3 : 1) * dt) / 1000;
      s.beltPos = (s.beltPos + d) % 40;
      for (const b of s.boxes) b.x += d;
      const before = s.boxes.length;
      s.boxes = s.boxes.filter((b) => b.x - BOX_CM / 2 < BELT_CM);
      s.delivered += before - s.boxes.length;
    }
    if (s.feeder) {
      s.feedTimer += dt;
      if (s.feedTimer >= 2500 && this.addBox()) s.feedTimer = 0;
    }
  }

  operate(name: string, value: boolean | number) {
    if (name === 'box') {
      if (value) this.addBox();
      return true;
    }
    if (name === 'feeder') {
      this.state.feeder = !!value;
      this.state.feedTimer = 2500;
      return true;
    }
    return super.operate(name, value);
  }

  probe(name: string) {
    const s = this.state;
    if (name === 'delivered') return s.delivered;
    if (name === 'onBelt') return s.boxes.length;
    if (name === 'moving') return s.moving;
    return super.probe(name);
  }
}

export const conveyor: PlantDef = {
  id: 'conveyor',
  title: 'Conveyor',
  desc: 'A 3 m belt conveyor at 0.3 m/s with an entry photo-eye, an end photo-eye and a collection bin.',
  io: [
    { name: 'START', address: '%IX0.0', type: 'BOOL', dir: 'in', desc: 'Start push button (NO)', control: 'push' },
    { name: 'STOP', address: '%IX0.1', type: 'BOOL', dir: 'in', desc: 'Stop push button, wired NC: TRUE while NOT pressed', control: 'push', nc: true },
    { name: 'PE_IN', address: '%IX0.2', type: 'BOOL', dir: 'in', desc: 'Entry photo-eye B1: TRUE while a box blocks the beam', control: 'sensor' },
    { name: 'PE_END', address: '%IX0.3', type: 'BOOL', dir: 'in', desc: 'End photo-eye B2: TRUE while a box blocks the beam', control: 'sensor' },
    { name: 'CONV', address: '%QX0.0', type: 'BOOL', dir: 'out', desc: 'Belt motor contactor' },
    { name: 'LAMP_RUN', address: '%QX0.1', type: 'BOOL', dir: 'out', desc: 'Green lamp: conveyor running' },
  ],
  faults: [
    { id: 'peDirty', label: 'End photo-eye dirty', desc: 'Dirt on the lens of B2: it reports a box all the time.' },
    { id: 'beltSlip', label: 'Belt slipping', desc: 'The belt slips on the drive drum and moves at a third of its speed.' },
    { id: 'motorFail', label: 'Motor failed', desc: 'The belt motor does not turn even when switched on.' },
  ],
  actions: { box: 'place a box at the entry', feeder: 'automatic feeder: a box every 2.5 s' },
  create: () => new Conveyor(conveyor),
};
