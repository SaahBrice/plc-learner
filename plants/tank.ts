// A sump tank with an inlet valve, a drain pump, two float switches and a 4–20 mA level transmitter.
// The analog card measures 0–20 mA as 0–27648 counts, so 4 mA reads 5530 and 20 mA reads 27648.
import { BasePlant, type PlantDef } from '../engine/plant.js';

export const RAW_FULL = 27648;
export const mAtoRaw = (mA: number) => Math.round((mA / 20) * RAW_FULL);

export class Tank extends BasePlant {
  state = { level: 40, inflow: 0, overflowed: false, dryRunMs: 0, pumping: false, filling: false };

  constructor(def: PlantDef) {
    super(def);
    this.operator.AUTO = true;
  }

  mA() {
    return this.fault.transmitterWireBreak ? 0 : 4 + (16 * this.state.level) / 100;
  }

  inputs() {
    const lv = this.state.level;
    return {
      LEVEL_RAW: mAtoRaw(this.mA()),
      LS_HIGH: this.fault.highFloatStuck ? false : lv >= 90,
      LS_LOW: this.fault.lowFloatWireBreak ? false : lv >= 10,
      AUTO: this.panel('AUTO'),
    };
  }

  step(dt: number) {
    const s = this.state;
    s.pumping = !!this.out.PUMP && !this.fault.pumpFail;
    s.filling = !!this.out.VALVE_IN;
    const inRate = (s.filling ? 4 : 0) + s.inflow; // % per second
    const outRate = s.pumping && s.level > 0 ? 6 : 0;
    s.level = Math.min(100, Math.max(0, s.level + ((inRate - outRate) * dt) / 1000));
    if (s.level >= 100) s.overflowed = true;
    if (s.pumping && s.level <= 0.5) s.dryRunMs += dt;
  }

  operate(name: string, value: boolean | number) {
    if (name === 'inflow') {
      this.state.inflow = Number(value);
      return true;
    }
    if (name === 'level') {
      this.state.level = Math.min(100, Math.max(0, Number(value)));
      return true;
    }
    return super.operate(name, value);
  }

  probe(name: string) {
    const s = this.state;
    switch (name) {
      case 'level':
        return Math.round(s.level * 100) / 100;
      case 'mA':
        return Math.round(this.mA() * 100) / 100;
      case 'overflowed':
        return s.overflowed;
      case 'dryRun':
        return s.dryRunMs > 0;
      case 'pumping':
        return s.pumping;
    }
    return super.probe(name);
  }
}

export const tank: PlantDef = {
  id: 'tank',
  title: 'Pump station',
  desc: 'A 2 m sump tank: an inlet valve fills it, a pump drains it. Float switches mark high and low; a 4–20 mA transmitter measures the level.',
  io: [
    { name: 'LEVEL_RAW', address: '%IW0', type: 'INT', dir: 'in', desc: 'Level transmitter LT1, 4–20 mA on a 0–20 mA card: 0…27648 counts', control: 'analog', range: [0, RAW_FULL] },
    { name: 'LS_HIGH', address: '%IX0.0', type: 'BOOL', dir: 'in', desc: 'High float switch LSH: TRUE when the level is at or above 90 %', control: 'sensor' },
    { name: 'LS_LOW', address: '%IX0.1', type: 'BOOL', dir: 'in', desc: 'Low float switch LSL: TRUE while liquid covers it (level ≥ 10 %)', control: 'sensor' },
    { name: 'AUTO', address: '%IX0.2', type: 'BOOL', dir: 'in', desc: 'Auto/Off selector switch: TRUE in AUTO', control: 'toggle' },
    { name: 'PUMP', address: '%QX0.0', type: 'BOOL', dir: 'out', desc: 'Drain pump P1 contactor (6 %/s)' },
    { name: 'VALVE_IN', address: '%QX0.1', type: 'BOOL', dir: 'out', desc: 'Inlet valve XV1 (4 %/s)' },
    { name: 'ALARM', address: '%QX0.2', type: 'BOOL', dir: 'out', desc: 'Red alarm beacon' },
  ],
  faults: [
    { id: 'transmitterWireBreak', label: 'Transmitter wire broken', desc: 'The 4–20 mA loop to LT1 is cut: no current flows.' },
    { id: 'highFloatStuck', label: 'High float stuck', desc: 'The high float switch is stuck down and never reports high.' },
    { id: 'lowFloatWireBreak', label: 'Low float wire broken', desc: 'The wire from the low float switch is cut.' },
    { id: 'pumpFail', label: 'Pump failed', desc: 'The pump motor does not run even when switched on.' },
  ],
  actions: { inflow: 'rain/process inflow in % per second', level: 'set the level directly (%)' },
  create: () => new Tank(tank),
};
