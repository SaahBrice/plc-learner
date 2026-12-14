// Standard electrical drawings used across Stage 2. Each function returns a fresh DiagramDef so a
// lesson can adapt it. Layout notes: columns are current paths (1…n), rows run top to bottom.
import type { DeviceDef, DiagramDef, ElDef, SheetDef } from '../engine/schematic';
import * as kit from '../plants/wiredKit';
import { inPath, ioSheet, outPath, withWires } from '../plants/wiredKit';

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

/** One device of every kind, each driving its own lamp: for learning the symbols by operating them. */
export function symbolBoard(): DiagramDef {
  return {
    title: 'Symbol board',
    devices: [
      dev('S1', 'button', 'Push button, normally open (13-14)'),
      dev('S2', 'button', 'Push button, normally closed (11-12)'),
      dev('S3', 'selector', 'Selector switch, contact 13-14'),
      dev('B1', 'limit', 'Position (limit) switch, contact 13-14'),
      dev('S4', 'estop', 'Emergency stop, latching, NC contact 11-12'),
      dev('F2', 'overload', 'Overload relay auxiliary contact 95-96'),
      ...['H1', 'H2', 'H3', 'H4', 'H5', 'H6'].map((t) => dev(t, 'lamp', `Lamp ${t}`)),
    ],
    sheets: [
      controlSheet(
        6,
        3,
        [
          { id: 'S1', kind: 'pbNo', tag: 'S1', at: [0, 0], len: 2, pins: ['13', '14'] },
          { id: 'S2', kind: 'pbNc', tag: 'S2', at: [1, 0], len: 2, pins: ['11', '12'] },
          { id: 'S3', kind: 'selNo', tag: 'S3', at: [2, 0], len: 2, pins: ['13', '14'] },
          { id: 'B1', kind: 'lsNo', tag: 'B1', at: [3, 0], len: 2, pins: ['13', '14'] },
          { id: 'S4', kind: 'estop', tag: 'S4', at: [4, 0], len: 2, pins: ['11', '12'] },
          { id: 'F2', kind: 'olNc', tag: 'F2', at: [5, 0], len: 2, pins: ['95', '96'] },
          ...[0, 1, 2, 3, 4, 5].map((c) => ({ id: `H${c + 1}`, kind: 'lamp' as const, tag: `H${c + 1}`, at: [c, 2] as [number, number], pins: ['X1', 'X2'] as [string, string] })),
        ],
        [],
        'Symbol board 24 V DC',
      ),
    ],
  };
}

/**
 * Fan and heater: the fan K1 has a seal-in starter; the heater K2 may only switch on while the fan
 * runs, because K1 43-44 sits in the heater's path (a permissive). H1 shows the heater is on.
 */
export function fanHeater(): DiagramDef {
  return {
    title: 'Fan and heater',
    devices: [
      dev('F2', 'overload', 'Fan motor overload relay'),
      dev('S0', 'button', 'Stop (NC)'),
      dev('S1', 'button', 'Fan start (NO)'),
      dev('K1', 'contactor', 'Fan contactor'),
      dev('S2', 'selector', 'Heater on/off selector'),
      dev('K2', 'contactor', 'Heater contactor'),
      dev('H1', 'lamp', 'Heater-on lamp'),
    ],
    sheets: [
      controlSheet(
        4,
        5,
        [
          { id: 'F2', kind: 'olNc', tag: 'F2', at: [0, 0], pins: ['95', '96'] },
          { id: 'S0', kind: 'pbNc', tag: 'S0', at: [0, 1], pins: ['11', '12'] },
          { id: 'S1', kind: 'pbNo', tag: 'S1', at: [0, 2], pins: ['13', '14'] },
          { id: 'K1coil', kind: 'coil', tag: 'K1', at: [0, 3], len: 2, pins: ['A1', 'A2'] },
          { id: 'K1hold', kind: 'no', tag: 'K1', at: [1, 2], pins: ['13', '14'] },
          { id: 'K1perm', kind: 'no', tag: 'K1', at: [2, 0], len: 2, pins: ['43', '44'] },
          { id: 'S2', kind: 'selNo', tag: 'S2', at: [2, 2], pins: ['13', '14'] },
          { id: 'K2coil', kind: 'coil', tag: 'K2', at: [2, 3], len: 2, pins: ['A1', 'A2'] },
          { id: 'K2lamp', kind: 'no', tag: 'K2', at: [3, 0], len: 3, pins: ['13', '14'] },
          { id: 'H1', kind: 'lamp', tag: 'H1', at: [3, 3], len: 2, pins: ['X1', 'X2'] },
        ],
        [jumper(2, 0, 1), jumper(3, 0, 1)],
      ),
    ],
  };
}

// ---------- Stage 1 ----------

/** The Stage 1 motor starter (plant `motorStarter`) as its PLC I/O drawing, with the same addresses. */
export function stage1Starter(): DiagramDef {
  return withWires({
    title: 'Pump starter',
    devices: [
      kit.dev('Q1', 'mcb', 'Motor circuit breaker'),
      kit.dev('F2', 'overload', 'Thermal overload relay'),
      kit.dev('S0', 'button', 'Stop push button (red), NC contact'),
      kit.dev('S1', 'button', 'Start push button (green), NO contact'),
      kit.dev('A1', 'plc', 'PLC'),
      kit.dev('K1', 'contactor', 'Motor contactor'),
      kit.dev('H1', 'lamp', 'Run lamp (green)'),
      kit.dev('H2', 'lamp', 'Fault lamp (red)'),
      kit.dev('M1', 'motor', 'Pump motor 4 kW'),
    ],
    sheets: [
      ioSheet(7, [
        ...inPath(0, 3, [{ id: 'S1', kind: 'pbNo', tag: 'S1', pins: ['13', '14'] }], 'START', '%IX0.0'),
        ...inPath(1, 3, [{ id: 'S0', kind: 'pbNc', tag: 'S0', pins: ['11', '12'] }], 'STOP', '%IX0.1'),
        ...inPath(2, 3, [{ id: 'F2nc', kind: 'olNc', tag: 'F2', pins: ['95', '96'] }], 'OL', '%IX0.2'),
        ...inPath(3, 3, [{ id: 'K1aux', kind: 'no', tag: 'K1', pins: ['13', '14'] }], 'AUX', '%IX0.3'),
        ...outPath(4, 3, 'MOTOR', '%QX0.0', [], { id: 'K1coil', kind: 'coil', tag: 'K1', pins: ['A1', 'A2'] }),
        ...outPath(5, 3, 'LAMP_RUN', '%QX0.1', [], { id: 'H1', kind: 'lamp', tag: 'H1', pins: ['X1', 'X2'] }),
        ...outPath(6, 3, 'LAMP_FAULT', '%QX0.2', [], { id: 'H2', kind: 'lamp', tag: 'H2', pins: ['X1', 'X2'] }),
      ]),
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

/** Two stop buttons side by side: S3 wired normally open (the instinct), S0 wired normally closed (fail-safe). */
export function stopWiring(): DiagramDef {
  return withWires({
    title: 'Two ways to wire a stop button',
    devices: [kit.dev('S3', 'button', 'Stop button wired normally open: closes when pressed'), kit.dev('S0', 'button', 'Stop button wired normally closed: opens when pressed'), kit.dev('A1', 'plc', 'PLC')],
    sheets: [
      ioSheet(2, [
        ...inPath(0, 3, [{ id: 'S3', kind: 'pbNo', tag: 'S3', pins: ['13', '14'] }], 'STOP_NO', '%IX0.0'),
        ...inPath(1, 3, [{ id: 'S0', kind: 'pbNc', tag: 'S0', pins: ['11', '12'] }], 'STOP_NC', '%IX0.1'),
      ]),
    ],
  });
}
