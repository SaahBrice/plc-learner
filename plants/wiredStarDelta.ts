// Star-delta starter: K1 feeds the line ends U1 V1 W1; K2 (star) shorts U2 V2 W2 together; K3 (delta)
// connects U2 V2 W2 to the lines. The motor starts in star at a third of the current, then the
// program changes over to delta. K2 and K3 are interlocked in the output wiring by each other's NC
// contact 21-22; a fault fits jumpers across both, as if a commissioning bridge had been left in.
import type { DiagramDef } from '../engine/schematic.js';
import { wiredPlant } from './wired.js';
import { dev, inPath, ioSheet, outPath, withWires } from './wiredKit.js';

export function starDeltaDrawing(): DiagramDef {
  return withWires({
    title: 'Star-delta starter',
    devices: [
      dev('Q1', 'mcb', 'Motor circuit breaker'),
      dev('F2', 'overload', 'Overload relay, set to the phase current'),
      dev('S0', 'button', 'Stop (red), NC contact'),
      dev('S1', 'button', 'Start (green), NO contact'),
      dev('A1', 'plc', 'PLC'),
      dev('K1', 'contactor', 'Main contactor'),
      dev('K2', 'contactor', 'Star contactor'),
      dev('K3', 'contactor', 'Delta contactor'),
      dev('H1', 'lamp', 'Run lamp (green)'),
      dev('M1', 'motor', 'Fan motor 22 kW, six terminals'),
      dev('J1', 'wire', 'Jumper across K3 21-22'),
      dev('J2', 'wire', 'Jumper across K2 21-22'),
    ],
    sheets: [
      ioSheet(
        7,
        [
          ...inPath(0, 4, [{ id: 'S0', kind: 'pbNc', tag: 'S0', pins: ['11', '12'] }], 'STOP', '%IX0.0'),
          ...inPath(1, 4, [{ id: 'S1', kind: 'pbNo', tag: 'S1', pins: ['13', '14'] }], 'START', '%IX0.1'),
          ...inPath(2, 4, [{ id: 'F2nc', kind: 'olNc', tag: 'F2', pins: ['95', '96'] }], 'OL', '%IX0.2'),
          ...outPath(3, 4, 'MAIN', '%QX0.0', [], { id: 'K1coil', kind: 'coil', tag: 'K1', pins: ['A1', 'A2'] }),
          ...outPath(4, 4, 'STAR', '%QX0.1', [{ id: 'K3il', kind: 'nc', tag: 'K3', pins: ['21', '22'] }], { id: 'K2coil', kind: 'coil', tag: 'K2', pins: ['A1', 'A2'] }),
          ...outPath(5, 4, 'DELTA', '%QX0.2', [{ id: 'K2il', kind: 'nc', tag: 'K2', pins: ['21', '22'] }], { id: 'K3coil', kind: 'coil', tag: 'K3', pins: ['A1', 'A2'] }),
          ...outPath(6, 4, 'LAMP_RUN', '%QX0.3', [], { id: 'H1', kind: 'lamp', tag: 'H1', pins: ['X1', 'X2'] }),
          { id: 'J1', kind: 'jumper', tag: 'J1', at: [4, 1] },
          { id: 'J2', kind: 'jumper', tag: 'J2', at: [5, 1] },
        ],
        4,
      ),
      {
        id: 'pwr',
        title: 'Power circuit 400 V',
        kind: 'power',
        cols: 3,
        rows: 5,
        top: 'L1 L2 L3',
        els: [
          { id: 'Q1', kind: 'mcb3', tag: 'Q1', at: [0, 0], pins: ['1', '2'] },
          { id: 'K1main', kind: 'main3', tag: 'K1', at: [0, 1], pins: ['1', '2'] },
          { id: 'F2th', kind: 'ol3', tag: 'F2', at: [0, 2] },
          { id: 'M1', kind: 'motor3', tag: 'M1', at: [0, 3], six: true, pins: ['U1', 'U2'] },
          { id: 'K2main', kind: 'star3', tag: 'K2', at: [1, 4], pins: ['1', '2'] },
          { id: 'K3main', kind: 'main3', tag: 'K3', at: [2, 3], pins: ['1', '2'] },
        ],
        wires: [
          [
            [0, 3],
            [2, 3],
          ],
          [
            [0, 4],
            [2, 4],
          ],
        ],
      },
    ],
  });
}

export const wiredStarDelta = wiredPlant({
  id: 'wiredStarDelta',
  title: 'Star-delta starter (drawing)',
  desc: 'A 22 kW fan started in star, then changed over to delta by the PLC. K2 and K3 are interlocked in the output wiring.',
  diagram: starDeltaDrawing(),
  io: [
    { name: 'STOP', address: '%IX0.0', type: 'BOOL', dir: 'in', desc: 'Stop S0, wired NC: TRUE while NOT pressed', control: 'push', nc: true, dev: 'S0' },
    { name: 'START', address: '%IX0.1', type: 'BOOL', dir: 'in', desc: 'Start S1, NO', control: 'push', dev: 'S1' },
    { name: 'OL', address: '%IX0.2', type: 'BOOL', dir: 'in', desc: 'Overload F2 95-96, NC: TRUE while healthy', control: 'push', nc: true, dev: 'F2' },
    { name: 'MAIN', address: '%QX0.0', type: 'BOOL', dir: 'out', desc: 'Main contactor K1' },
    { name: 'STAR', address: '%QX0.1', type: 'BOOL', dir: 'out', desc: 'Star contactor K2' },
    { name: 'DELTA', address: '%QX0.2', type: 'BOOL', dir: 'out', desc: 'Delta contactor K3' },
    { name: 'LAMP_RUN', address: '%QX0.3', type: 'BOOL', dir: 'out', desc: 'Run lamp H1' },
  ],
  faults: [
    { id: 'trip', label: 'Motor overloaded', desc: 'The fan is clogged and F2 trips.', apply: (sim, on) => sim.setTrip('F2', on) },
    {
      id: 'jumpers',
      label: 'Interlock bridged',
      desc: 'Jumpers left from commissioning bridge the K2/K3 interlock contacts.',
      apply: (sim, on) => {
        sim.setJumper('J1', on);
        sim.setJumper('J2', on);
      },
    },
  ],
});
