// The motor starter of Stage 1, now as the electrician's drawing: field devices wired to the PLC's
// inputs, the PLC's outputs wired to the contactor coil and the lamps, and the power circuit.
import type { DeviceDef, DiagramDef, ElDef } from '../engine/schematic.js';
import { wiredPlant } from './wired.js';

const dev = (tag: string, kind: DeviceDef['kind'], desc: string): DeviceDef => ({ tag, kind, desc });
const inT = (c: number, ch: string, addr: string): ElDef => ({ kind: 'plcIn', tag: 'A1', ch, at: [c, 1], len: 2, pins: [addr, ''] });
const outT = (c: number, ch: string, addr: string): ElDef => ({ kind: 'plcOut', tag: 'A1', ch, at: [c, 0], pins: ['', addr] });

export function starterDrawing(): DiagramDef {
  return {
    title: 'PLC motor starter',
    devices: [
      dev('Q1', 'mcb', 'Motor circuit breaker'),
      dev('F2', 'overload', 'Thermal overload relay'),
      dev('S0', 'button', 'Stop push button (red), NC contact'),
      dev('S1', 'button', 'Start push button (green), NO contact'),
      dev('A1', 'plc', 'PLC'),
      dev('K1', 'contactor', 'Motor contactor'),
      dev('H1', 'lamp', 'Run lamp (green)'),
      dev('H2', 'lamp', 'Fault lamp (red)'),
      dev('M1', 'motor', 'Pump motor 4 kW'),
    ],
    sheets: [
      {
        id: 'io',
        title: 'PLC inputs and outputs 24 V DC',
        kind: 'control',
        cols: 7,
        rows: 3,
        top: 'L+',
        bottom: 'M',
        els: [
          { id: 'S0', kind: 'pbNc', tag: 'S0', at: [0, 0], pins: ['11', '12'] },
          inT(0, 'STOP', '%IX0.0'),
          { id: 'S1', kind: 'pbNo', tag: 'S1', at: [1, 0], pins: ['13', '14'] },
          inT(1, 'START', '%IX0.1'),
          { id: 'F2nc', kind: 'olNc', tag: 'F2', at: [2, 0], pins: ['95', '96'] },
          inT(2, 'OL', '%IX0.2'),
          { id: 'K1aux', kind: 'no', tag: 'K1', at: [3, 0], pins: ['13', '14'] },
          inT(3, 'AUX', '%IX0.3'),
          outT(4, 'MOTOR', '%QX0.0'),
          { id: 'K1coil', kind: 'coil', tag: 'K1', at: [4, 1], len: 2, pins: ['A1', 'A2'] },
          outT(5, 'LAMP_RUN', '%QX0.1'),
          { id: 'H1', kind: 'lamp', tag: 'H1', at: [5, 1], len: 2, pins: ['X1', 'X2'] },
          outT(6, 'LAMP_FAULT', '%QX0.2'),
          { id: 'H2', kind: 'lamp', tag: 'H2', at: [6, 1], len: 2, pins: ['X1', 'X2'] },
        ],
        wires: [],
      },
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
  };
}

export const wiredStarter = wiredPlant({
  id: 'wiredStarter',
  title: 'Motor starter (drawing)',
  desc: 'The motor starter as its electrical drawing: Stop, Start, the overload contact and the contactor feedback on PLC inputs; the contactor coil and two lamps on PLC outputs.',
  diagram: starterDrawing(),
  io: [
    { name: 'STOP', address: '%IX0.0', type: 'BOOL', dir: 'in', desc: 'Stop S0, wired NC: TRUE while NOT pressed', control: 'push', nc: true, dev: 'S0' },
    { name: 'START', address: '%IX0.1', type: 'BOOL', dir: 'in', desc: 'Start S1, NO', control: 'push', dev: 'S1' },
    { name: 'OL', address: '%IX0.2', type: 'BOOL', dir: 'in', desc: 'Overload F2 95-96, NC: TRUE while healthy', control: 'push', nc: true, dev: 'F2' },
    { name: 'AUX', address: '%IX0.3', type: 'BOOL', dir: 'in', desc: 'K1 auxiliary contact 13-14: TRUE while the contactor is pulled in', control: 'sensor' },
    { name: 'MOTOR', address: '%QX0.0', type: 'BOOL', dir: 'out', desc: 'Contactor coil K1' },
    { name: 'LAMP_RUN', address: '%QX0.1', type: 'BOOL', dir: 'out', desc: 'Run lamp H1 (green)' },
    { name: 'LAMP_FAULT', address: '%QX0.2', type: 'BOOL', dir: 'out', desc: 'Fault lamp H2 (red)' },
  ],
  faults: [
    { id: 'weldK1', label: 'K1 contacts welded', desc: 'The main contacts of K1 have welded shut: the motor runs whatever the coil does.', apply: (sim, on) => sim.setWelded('K1', on) },
    { id: 'trip', label: 'Motor overloaded', desc: 'The motor is jammed and the overload relay F2 trips.', apply: (sim, on) => sim.setTrip('F2', on) },
  ],
});
