// A training panel: three switches, three push buttons (one wired NC) and four lamps.
import { BasePlant, type PlantDef } from '../engine/plant.js';

export class Panel extends BasePlant {
  state = {};
  inputs() {
    const out: Record<string, boolean | number> = {};
    for (const p of this.def.io) if (p.dir === 'in') out[p.name] = this.fault.pb3WireBreak && p.name === 'PB3' ? false : this.panel(p.name);
    return out;
  }
}

export const panel: PlantDef = {
  id: 'panel',
  title: 'Training panel',
  desc: 'Three switches, three push buttons and four lamps, for practising logic before driving a machine.',
  io: [
    { name: 'S1', address: '%IX0.0', type: 'BOOL', dir: 'in', desc: 'Selector switch S1', control: 'toggle' },
    { name: 'S2', address: '%IX0.1', type: 'BOOL', dir: 'in', desc: 'Selector switch S2', control: 'toggle' },
    { name: 'S3', address: '%IX0.2', type: 'BOOL', dir: 'in', desc: 'Selector switch S3', control: 'toggle' },
    { name: 'PB1', address: '%IX0.3', type: 'BOOL', dir: 'in', desc: 'Push button PB1 (NO)', control: 'push' },
    { name: 'PB2', address: '%IX0.4', type: 'BOOL', dir: 'in', desc: 'Push button PB2 (NO)', control: 'push' },
    { name: 'PB3', address: '%IX0.5', type: 'BOOL', dir: 'in', desc: 'Push button PB3, wired NC: TRUE while NOT pressed', control: 'push', nc: true },
    { name: 'H1', address: '%QX0.0', type: 'BOOL', dir: 'out', desc: 'Lamp H1 (green)' },
    { name: 'H2', address: '%QX0.1', type: 'BOOL', dir: 'out', desc: 'Lamp H2 (yellow)' },
    { name: 'H3', address: '%QX0.2', type: 'BOOL', dir: 'out', desc: 'Lamp H3 (red)' },
    { name: 'H4', address: '%QX0.3', type: 'BOOL', dir: 'out', desc: 'Lamp H4 (white)' },
  ],
  faults: [{ id: 'pb3WireBreak', label: 'PB3 wire broken', desc: 'The wire from PB3 to %IX0.5 is cut.' }],
  create: () => new Panel(panel),
};
