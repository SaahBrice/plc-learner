// Small helpers for drawing wired plants.
import type { DeviceDef, ElDef, SheetDef } from '../engine/schematic.js';

export const dev = (tag: string, kind: DeviceDef['kind'], desc: string): DeviceDef => ({ tag, kind, desc });
/** a field contact from L+ (row 0) feeding the PLC input terminal below it (rows 1-3) */
export const inT = (c: number, ch: string, addr: string): ElDef => ({ id: `I_${ch}`, kind: 'plcIn', tag: 'A1', ch, at: [c, 1], len: 2, pins: [addr, ''] });
/** a PLC output terminal from L+ (row 0) feeding the load below it */
export const outT = (c: number, ch: string, addr: string): ElDef => ({ id: `Q_${ch}`, kind: 'plcOut', tag: 'A1', ch, at: [c, 0], pins: ['', addr] });
export const ioSheet = (cols: number, els: ElDef[]): SheetDef => ({ id: 'io', title: 'PLC inputs and outputs 24 V DC', kind: 'control', cols, rows: 3, top: 'L+', bottom: 'M', els, wires: [] });
