// A sliding gate on a reversing starter: K1 drives the motor to open it, K2 (two phases swapped) to
// close it. Limit switches B1 (fully open) and B2 (fully closed) are wired NC, so their inputs are TRUE
// while the gate has NOT reached that end, and a broken wire reads as "reached": the gate stops.
// A photo-eye B3 across the opening reads TRUE while its beam is clear. K1 and K2 are interlocked in
// the output wiring; a fault bridges the interlock. Driven into an end stop, the motor stalls and
// F2 trips after 1.5 s.
import type { PlantDef } from '../engine/plant.js';
import type { DiagramDef } from '../engine/schematic.js';
import { WiredPlant, wiredPlant, type WiredConfig } from './wired.js';
import { dev, inPath, ioSheet, outPath, withWires } from './wiredKit.js';

/** % of the full travel per second */
export const GATE_SPEED = 20;

export function gateDrawing(): DiagramDef {
  return withWires({
    title: 'Sliding gate',
    wrap: true,
    devices: [
      dev('Q1', 'mcb', 'Motor circuit breaker'),
      dev('F2', 'overload', 'Overload relay'),
      dev('S0', 'button', 'Stop (red), NC contact'),
      dev('S1', 'button', 'Open (white), NO contact'),
      dev('S2', 'button', 'Close (black), NO contact'),
      dev('B1', 'limit', 'Limit switch, gate fully open'),
      dev('B2', 'limit', 'Limit switch, gate fully closed'),
      dev('B3', 'limit', 'Photo-eye across the opening (actuated = beam broken)'),
      dev('A1', 'plc', 'PLC'),
      dev('K1', 'contactor', 'Contactor, open direction'),
      dev('K2', 'contactor', 'Contactor, close direction'),
      dev('H1', 'lamp', 'Warning beacon (amber)'),
      dev('M1', 'motor', 'Gate motor 0.75 kW'),
      dev('J1', 'wire', 'Jumper across K2 21-22'),
      dev('J2', 'wire', 'Jumper across K1 21-22'),
    ],
    sheets: [
      ioSheet(
        10,
        [
          ...inPath(0, 4, [{ id: 'S0', kind: 'pbNc', tag: 'S0', pins: ['11', '12'] }], 'STOP', '%IX0.0'),
          ...inPath(1, 4, [{ id: 'S1', kind: 'pbNo', tag: 'S1', pins: ['13', '14'] }], 'OPEN', '%IX0.1'),
          ...inPath(2, 4, [{ id: 'S2', kind: 'pbNo', tag: 'S2', pins: ['13', '14'] }], 'CLOSE', '%IX0.2'),
          ...inPath(3, 4, [{ id: 'B1', kind: 'lsNc', tag: 'B1', pins: ['11', '12'] }], 'LS_OPEN', '%IX0.3'),
          ...inPath(4, 4, [{ id: 'B2', kind: 'lsNc', tag: 'B2', pins: ['11', '12'] }], 'LS_CLOSED', '%IX0.4'),
          ...inPath(5, 4, [{ id: 'B3', kind: 'lsNc', tag: 'B3', pins: ['11', '12'] }], 'BEAM', '%IX0.5'),
          ...inPath(6, 4, [{ id: 'F2nc', kind: 'olNc', tag: 'F2', pins: ['95', '96'] }], 'OL', '%IX0.6'),
          ...outPath(7, 4, 'K_OPEN', '%QX0.0', [{ id: 'K2il', kind: 'nc', tag: 'K2', pins: ['21', '22'] }], { id: 'K1coil', kind: 'coil', tag: 'K1', pins: ['A1', 'A2'] }),
          ...outPath(8, 4, 'K_CLOSE', '%QX0.1', [{ id: 'K1il', kind: 'nc', tag: 'K1', pins: ['21', '22'] }], { id: 'K2coil', kind: 'coil', tag: 'K2', pins: ['A1', 'A2'] }),
          ...outPath(9, 4, 'BEACON', '%QX0.2', [], { id: 'H1', kind: 'lamp', tag: 'H1', pins: ['X1', 'X2'] }),
          { id: 'J1', kind: 'jumper', tag: 'J1', at: [7, 1] },
          { id: 'J2', kind: 'jumper', tag: 'J2', at: [8, 1] },
        ],
        4,
      ),
      {
        id: 'pwr',
        title: 'Power circuit 400 V',
        kind: 'power',
        cols: 2,
        rows: 4,
        top: 'L1 L2 L3',
        els: [
          { id: 'Q1', kind: 'mcb3', tag: 'Q1', at: [0, 0], pins: ['1', '2'] },
          { id: 'K1main', kind: 'main3', tag: 'K1', at: [0, 1], pins: ['1', '2'] },
          { id: 'K2main', kind: 'main3', tag: 'K2', at: [1, 1], pins: ['1', '2'], swap: true },
          { id: 'F2th', kind: 'ol3', tag: 'F2', at: [0, 2] },
          { id: 'M1', kind: 'motor3', tag: 'M1', at: [0, 3] },
        ],
        wires: [
          [
            [0, 1],
            [1, 1],
          ],
          [
            [0, 2],
            [1, 2],
          ],
        ],
      },
    ],
  });
}

export class GatePlant extends WiredPlant {
  state = { pos: 0, stall: 0 };

  constructor(def: PlantDef, cfg: WiredConfig) {
    super(def, cfg);
    this.sim.operate('B2', true);
  }

  step(dt: number) {
    super.step(dt);
    const m = this.sim.motor('M1');
    const s = this.state;
    if (m.state === 'run' && this.fault.blocked) s.stall = 0; // a slipping clutch: the motor turns, the leaf does not
    else if (m.state === 'run') {
      const next = s.pos + (m.dir * GATE_SPEED * dt) / 1000;
      // the end stops sit a little beyond the limit switches
      s.pos = Math.max(-3, Math.min(103, next));
      const atStop = (m.dir > 0 && s.pos >= 103) || (m.dir < 0 && s.pos <= -3);
      s.stall = atStop ? s.stall + dt : 0;
      if (s.stall > 1500 && !this.sim.dev.F2.tripped) this.sim.setTrip('F2', true);
    } else s.stall = 0;
    const open = s.pos >= 100;
    const closed = s.pos <= 0;
    if (this.sim.dev.B1.pressed !== open) this.sim.operate('B1', open);
    if (this.sim.dev.B2.pressed !== closed) this.sim.operate('B2', closed);
  }

  /** CAR: a car stands in the opening and breaks the photo-eye beam */
  operate(name: string, value: import('../engine/types.js').Value): boolean {
    if (name === 'CAR') return super.operate('B3', value);
    if (name === 'pos') {
      this.state.pos = Number(value);
      return true;
    }
    return super.operate(name, value);
  }
}

export const wiredGate = wiredPlant({
  id: 'wiredGate',
  title: 'Sliding gate (drawing)',
  desc: 'A sliding gate on a reversing starter, with NC limit switches at both ends, a photo-eye and a warning beacon.',
  diagram: gateDrawing(),
  cls: GatePlant,
  actions: { CAR: 'a car stands in the opening (breaks the beam)', pos: 'set the gate position in %' },
  io: [
    { name: 'STOP', address: '%IX0.0', type: 'BOOL', dir: 'in', desc: 'Stop S0, wired NC: TRUE while NOT pressed', control: 'push', nc: true, dev: 'S0' },
    { name: 'OPEN', address: '%IX0.1', type: 'BOOL', dir: 'in', desc: 'Open S1, NO', control: 'push', dev: 'S1' },
    { name: 'CLOSE', address: '%IX0.2', type: 'BOOL', dir: 'in', desc: 'Close S2, NO', control: 'push', dev: 'S2' },
    { name: 'LS_OPEN', address: '%IX0.3', type: 'BOOL', dir: 'in', desc: 'Limit B1, NC: TRUE while the gate is NOT fully open', control: 'sensor', nc: true, dev: 'B1' },
    { name: 'LS_CLOSED', address: '%IX0.4', type: 'BOOL', dir: 'in', desc: 'Limit B2, NC: TRUE while the gate is NOT fully closed', control: 'sensor', nc: true, dev: 'B2' },
    { name: 'BEAM', address: '%IX0.5', type: 'BOOL', dir: 'in', desc: 'Photo-eye B3: TRUE while the beam is clear', control: 'sensor', nc: true, dev: 'B3' },
    { name: 'OL', address: '%IX0.6', type: 'BOOL', dir: 'in', desc: 'Overload F2 95-96, NC: TRUE while healthy', control: 'push', nc: true, dev: 'F2' },
    { name: 'K_OPEN', address: '%QX0.0', type: 'BOOL', dir: 'out', desc: 'Contactor K1, open direction' },
    { name: 'K_CLOSE', address: '%QX0.1', type: 'BOOL', dir: 'out', desc: 'Contactor K2, close direction' },
    { name: 'BEACON', address: '%QX0.2', type: 'BOOL', dir: 'out', desc: 'Warning beacon H1' },
  ],
  faults: [
    { id: 'trip', label: 'Gate jammed', desc: 'Something blocks the gate and F2 trips.', apply: (sim, on) => sim.setTrip('F2', on) },
    { id: 'blocked', label: 'Leaf blocked, clutch slipping', desc: 'A stone wedges the leaf; the slip clutch lets the motor turn without moving it, so the overload does not trip.', apply: () => {} },
    { id: 'weldK1', label: 'K1 contacts welded', desc: 'The main contacts of the open contactor K1 have welded shut; its mirror contact 21-22 stays open.', apply: (sim, on) => sim.setWelded('K1', on) },
    {
      id: 'jumpers',
      label: 'Interlock bridged',
      desc: 'Jumpers bridge the K1/K2 interlock contacts in the output wiring.',
      apply: (sim, on) => {
        sim.setJumper('J1', on);
        sim.setJumper('J2', on);
      },
    },
  ],
});
