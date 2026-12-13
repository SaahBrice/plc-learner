// A batch mixer with an emergency stop and a lid guard. Each safety device has two contacts: one
// tells the PLC (for messages and the reset logic), the other is wired in series with the K1 coil, so
// it cuts the motor even if the PLC or its output fails. The E-stop S0 latches when pressed and
// is released by turning it. The guard switch B1 is closed while the lid is closed.
import type { DiagramDef } from '../engine/schematic.js';
import { wiredPlant } from './wired.js';
import { dev, inPath, ioSheet, outPath, withWires } from './wiredKit.js';

export function mixerDrawing(): DiagramDef {
  return withWires({
    title: 'Batch mixer',
    wrap: true,
    devices: [
      dev('Q1', 'mcb', 'Motor circuit breaker'),
      dev('F2', 'overload', 'Overload relay'),
      dev('S0', 'estop', 'Emergency stop, latching: 11-12 to the PLC, 21-22 in the K1 coil circuit'),
      dev('B1', 'limit', 'Lid guard switch, closed while the lid is closed: 13-14 to the PLC, 23-24 in the K1 coil circuit'),
      dev('S1', 'button', 'Start (green), NO contact'),
      dev('S2', 'button', 'Stop (red), NC contact'),
      dev('S3', 'button', 'Reset (blue), NO contact'),
      dev('A1', 'plc', 'PLC'),
      dev('K1', 'contactor', 'Agitator contactor'),
      dev('H1', 'lamp', 'Run lamp (green)'),
      dev('H2', 'lamp', 'Reset required (blue)'),
      dev('M1', 'motor', 'Agitator motor 5.5 kW'),
    ],
    sheets: [
      ioSheet(
        9,
        [
          ...inPath(0, 5, [{ id: 'S0a', kind: 'estop', tag: 'S0', pins: ['11', '12'] }], 'ESTOP_OK', '%IX0.0'),
          ...inPath(1, 5, [{ id: 'B1a', kind: 'lsNo', tag: 'B1', pins: ['13', '14'] }], 'GUARD', '%IX0.1'),
          ...inPath(2, 5, [{ id: 'S1', kind: 'pbNo', tag: 'S1', pins: ['13', '14'] }], 'START', '%IX0.2'),
          ...inPath(3, 5, [{ id: 'S2', kind: 'pbNc', tag: 'S2', pins: ['11', '12'] }], 'STOP', '%IX0.3'),
          ...inPath(4, 5, [{ id: 'S3', kind: 'pbNo', tag: 'S3', pins: ['13', '14'] }], 'RESET', '%IX0.4'),
          ...inPath(5, 5, [{ id: 'F2nc', kind: 'olNc', tag: 'F2', pins: ['95', '96'] }], 'OL', '%IX0.5'),
          ...outPath(
            6,
            5,
            'MOTOR',
            '%QX0.0',
            [
              { id: 'S0b', kind: 'estop', tag: 'S0', pins: ['21', '22'] },
              { id: 'B1b', kind: 'lsNo', tag: 'B1', pins: ['23', '24'] },
            ],
            { id: 'K1coil', kind: 'coil', tag: 'K1', pins: ['A1', 'A2'] },
          ),
          ...outPath(7, 5, 'LAMP_RUN', '%QX0.1', [], { id: 'H1', kind: 'lamp', tag: 'H1', pins: ['X1', 'X2'] }),
          ...outPath(8, 5, 'LAMP_RESET', '%QX0.2', [], { id: 'H2', kind: 'lamp', tag: 'H2', pins: ['X1', 'X2'] }),
        ],
        5,
      ),
      {
        id: 'pwr',
        title: 'Power circuit 400 V',
        kind: 'power',
        cols: 1,
        rows: 4,
        top: 'L1 L2 L3',
        els: [
          { id: 'Q1', kind: 'mcb3', tag: 'Q1', at: [0, 0], pins: ['1', '2'] },
          { id: 'K1main', kind: 'main3', tag: 'K1', at: [0, 1], pins: ['1', '2'] },
          { id: 'F2th', kind: 'ol3', tag: 'F2', at: [0, 2] },
          { id: 'M1', kind: 'motor3', tag: 'M1', at: [0, 3] },
        ],
        wires: [],
      },
    ],
  });
}

export const wiredMixer = wiredPlant({
  id: 'wiredMixer',
  title: 'Batch mixer (drawing)',
  desc: 'An agitator with a latching emergency stop and a lid guard, each with one contact to the PLC and one hardwired in the contactor circuit.',
  diagram: mixerDrawing(),
  init: (sim) => sim.operate('B1', true),
  io: [
    { name: 'ESTOP_OK', address: '%IX0.0', type: 'BOOL', dir: 'in', desc: 'E-stop S0 11-12: TRUE while NOT pressed', control: 'toggle', nc: true, dev: 'S0' },
    { name: 'GUARD', address: '%IX0.1', type: 'BOOL', dir: 'in', desc: 'Lid switch B1 13-14: TRUE while the lid is closed', control: 'toggle', dev: 'B1' },
    { name: 'START', address: '%IX0.2', type: 'BOOL', dir: 'in', desc: 'Start S1, NO', control: 'push', dev: 'S1' },
    { name: 'STOP', address: '%IX0.3', type: 'BOOL', dir: 'in', desc: 'Stop S2, wired NC: TRUE while NOT pressed', control: 'push', nc: true, dev: 'S2' },
    { name: 'RESET', address: '%IX0.4', type: 'BOOL', dir: 'in', desc: 'Reset S3, NO', control: 'push', dev: 'S3' },
    { name: 'OL', address: '%IX0.5', type: 'BOOL', dir: 'in', desc: 'Overload F2 95-96, NC: TRUE while healthy', control: 'push', nc: true, dev: 'F2' },
    { name: 'MOTOR', address: '%QX0.0', type: 'BOOL', dir: 'out', desc: 'Agitator contactor K1 (through S0 21-22 and B1 23-24)' },
    { name: 'LAMP_RUN', address: '%QX0.1', type: 'BOOL', dir: 'out', desc: 'Run lamp H1' },
    { name: 'LAMP_RESET', address: '%QX0.2', type: 'BOOL', dir: 'out', desc: 'Reset-required lamp H2 (blue)' },
  ],
  faults: [
    { id: 'trip', label: 'Motor overloaded', desc: 'The batch is too thick and F2 trips.', apply: (sim, on) => sim.setTrip('F2', on) },
    { id: 'stuck', label: 'Output %QX0.0 failed on', desc: 'The output transistor of %QX0.0 has failed short: it conducts whatever the program writes.', apply: (sim, on) => sim.setStuck('MOTOR', on) },
  ],
});
