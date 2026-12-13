// Standard electrical drawings used across Stage 2. Each function returns a fresh DiagramDef so a
// lesson can adapt it. Layout notes: columns are current paths (1…n), rows run top to bottom.
import type { DeviceDef, DiagramDef, ElDef, SheetDef } from '../engine/schematic';

type W = [number, number][];
/** a horizontal jumper between two columns on one row */
export const jumper = (r: number, c0: number, c1: number): W => [
  [c0, r],
  [c1, r],
];
/** a vertical wire in a column */
export const vwire = (c: number, r0: number, r1: number): W => [
  [c, r0],
  [c, r1],
];

export const dev = (tag: string, kind: DeviceDef['kind'], desc: string, delayMs?: number): DeviceDef => ({ tag, kind, desc, ...(delayMs ? { delayMs } : {}) });

export function controlSheet(cols: number, rows: number, els: ElDef[], wires: W[], title = 'Control circuit 24 V DC'): SheetDef {
  return { id: 'ctl', title, kind: 'control', cols, rows, top: 'L+', bottom: 'M', els, wires };
}
export function powerSheet(cols: number, rows: number, els: ElDef[], wires: W[], title = 'Power circuit 400 V'): SheetDef {
  return { id: 'pwr', title, kind: 'power', cols, rows, top: 'L1 L2 L3', els, wires };
}

/**
 * Direct-on-line starter with seal-in: F2 95-96 → S0 → S1 ∥ K1 13-14 → K1 coil.
 * Path 3: run lamp H1 on K1 43-44. Path 4: fault lamp H2 on F2 97-98.
 */
export function dolStarter(): DiagramDef {
  return {
    title: 'DOL starter',
    devices: [
      dev('Q1', 'mcb', 'Motor circuit breaker'),
      dev('F2', 'overload', 'Thermal overload relay'),
      dev('S0', 'button', 'Stop push button (red, NC)'),
      dev('S1', 'button', 'Start push button (green, NO)'),
      dev('K1', 'contactor', 'Motor contactor'),
      dev('H1', 'lamp', 'Run lamp (green)'),
      dev('H2', 'lamp', 'Fault lamp (red)'),
      dev('M1', 'motor', 'Pump motor 4 kW'),
    ],
    sheets: [
      powerSheet(1, 4, [
        { id: 'Q1', kind: 'mcb3', tag: 'Q1', at: [0, 0], pins: ['1', '2'] },
        { id: 'K1main', kind: 'main3', tag: 'K1', at: [0, 1], pins: ['1', '2'] },
        { id: 'F2th', kind: 'ol3', tag: 'F2', at: [0, 2] },
        { id: 'M1', kind: 'motor3', tag: 'M1', at: [0, 3] },
      ], []),
      controlSheet(
        4,
        5,
        [
          { id: 'F2nc', kind: 'olNc', tag: 'F2', at: [0, 0], pins: ['95', '96'] },
          { id: 'S0', kind: 'pbNc', tag: 'S0', at: [0, 1], pins: ['11', '12'] },
          { id: 'S1', kind: 'pbNo', tag: 'S1', at: [0, 2], pins: ['13', '14'] },
          { id: 'K1coil', kind: 'coil', tag: 'K1', at: [0, 3], len: 2, pins: ['A1', 'A2'] },
          { id: 'K1hold', kind: 'no', tag: 'K1', at: [1, 2], pins: ['13', '14'] },
          { id: 'K1run', kind: 'no', tag: 'K1', at: [2, 0], len: 3, pins: ['43', '44'] },
          { id: 'H1', kind: 'lamp', tag: 'H1', at: [2, 3], len: 2, pins: ['X1', 'X2'] },
          { id: 'F2no', kind: 'olNo', tag: 'F2', at: [3, 0], len: 3, pins: ['97', '98'] },
          { id: 'H2', kind: 'lamp', tag: 'H2', at: [3, 3], len: 2, pins: ['X1', 'X2'] },
        ],
        [jumper(2, 0, 1), jumper(3, 0, 1)],
      ),
    ],
  };
}
