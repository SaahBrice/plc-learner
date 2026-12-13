// A drying oven: a circulation fan and a heater bank. The heater must never run without the fan,
// or the elements overheat and the product scorches. Drawn as PLC wiring plus the power circuit.
import type { DiagramDef } from '../engine/schematic.js';
import { wiredPlant } from './wired.js';
import { dev, inT, ioSheet, outT } from './wiredKit.js';

export function ovenDrawing(): DiagramDef {
  return {
    title: 'Drying oven',
    devices: [
      dev('Q1', 'mcb', 'Fan motor circuit breaker'),
      dev('Q2', 'mcb', 'Heater circuit breaker'),
      dev('F2', 'overload', 'Fan motor overload relay'),
      dev('S0', 'button', 'Stop (red), NC contact'),
      dev('S1', 'button', 'Fan start (green), NO contact'),
      dev('S2', 'selector', 'Heater on/off selector'),
      dev('A1', 'plc', 'PLC'),
      dev('K1', 'contactor', 'Fan contactor'),
      dev('K2', 'contactor', 'Heater contactor'),
      dev('H1', 'lamp', 'Heater-on lamp (white)'),
      dev('M1', 'motor', 'Circulation fan 2.2 kW'),
      dev('E1', 'heater', 'Heater bank 9 kW'),
    ],
    sheets: [
      ioSheet(7, [
        { id: 'S0', kind: 'pbNc', tag: 'S0', at: [0, 0], pins: ['11', '12'] },
        inT(0, 'STOP', '%IX0.0'),
        { id: 'S1', kind: 'pbNo', tag: 'S1', at: [1, 0], pins: ['13', '14'] },
        inT(1, 'FAN_START', '%IX0.1'),
        { id: 'S2', kind: 'selNo', tag: 'S2', at: [2, 0], pins: ['13', '14'] },
        inT(2, 'HEAT_SEL', '%IX0.2'),
        { id: 'F2nc', kind: 'olNc', tag: 'F2', at: [3, 0], pins: ['95', '96'] },
        inT(3, 'OL', '%IX0.3'),
        outT(4, 'FAN', '%QX0.0'),
        { id: 'K1coil', kind: 'coil', tag: 'K1', at: [4, 1], len: 2, pins: ['A1', 'A2'] },
        outT(5, 'HEATER', '%QX0.1'),
        { id: 'K2coil', kind: 'coil', tag: 'K2', at: [5, 1], len: 2, pins: ['A1', 'A2'] },
        outT(6, 'LAMP_HEAT', '%QX0.2'),
        { id: 'H1', kind: 'lamp', tag: 'H1', at: [6, 1], len: 2, pins: ['X1', 'X2'] },
      ]),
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
          { id: 'F2th', kind: 'ol3', tag: 'F2', at: [0, 2] },
          { id: 'M1', kind: 'motor3', tag: 'M1', at: [0, 3] },
          { id: 'Q2', kind: 'mcb3', tag: 'Q2', at: [1, 0], pins: ['1', '2'] },
          { id: 'K2main', kind: 'main3', tag: 'K2', at: [1, 1], pins: ['1', '2'] },
          { id: 'E1', kind: 'heater3', tag: 'E1', at: [1, 3] },
        ],
        wires: [
          [
            [1, 2],
            [1, 3],
          ],
        ],
      },
    ],
  };
}

export const wiredOven = wiredPlant({
  id: 'wiredOven',
  title: 'Drying oven (drawing)',
  desc: 'A circulation fan and a heater bank. The heater may only run while the fan runs.',
  diagram: ovenDrawing(),
  io: [
    { name: 'STOP', address: '%IX0.0', type: 'BOOL', dir: 'in', desc: 'Stop S0, wired NC: TRUE while NOT pressed', control: 'push', nc: true, dev: 'S0' },
    { name: 'FAN_START', address: '%IX0.1', type: 'BOOL', dir: 'in', desc: 'Fan start S1, NO', control: 'push', dev: 'S1' },
    { name: 'HEAT_SEL', address: '%IX0.2', type: 'BOOL', dir: 'in', desc: 'Heater selector S2: TRUE when switched on', control: 'toggle', dev: 'S2' },
    { name: 'OL', address: '%IX0.3', type: 'BOOL', dir: 'in', desc: 'Fan overload F2 95-96, NC: TRUE while healthy', control: 'push', nc: true, dev: 'F2' },
    { name: 'FAN', address: '%QX0.0', type: 'BOOL', dir: 'out', desc: 'Fan contactor K1' },
    { name: 'HEATER', address: '%QX0.1', type: 'BOOL', dir: 'out', desc: 'Heater contactor K2' },
    { name: 'LAMP_HEAT', address: '%QX0.2', type: 'BOOL', dir: 'out', desc: 'Heater-on lamp H1' },
  ],
  faults: [
    { id: 'trip', label: 'Fan overloaded', desc: 'The fan bearing seizes and F2 trips.', apply: (sim, on) => sim.setTrip('F2', on) },
    { id: 'weldK2', label: 'K2 contacts welded', desc: 'The heater contactor has welded shut.', apply: (sim, on) => sim.setWelded('K2', on) },
  ],
});
