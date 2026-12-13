// Helpers for drawing wired plants. Every PLC path carries a `link`: the field wire between the
// device and the terminal, which troubleshooting scenarios can break (fault `break:<CHANNEL>`).
import type { DeviceDef, DiagramDef, ElDef, SheetDef } from '../engine/schematic.js';

export const dev = (tag: string, kind: DeviceDef['kind'], desc: string): DeviceDef => ({ tag, kind, desc });

type Part = Omit<ElDef, 'at'> & { at?: [number, number] };

/** Input path in column c: field contacts from L+ down, the field wire, the input terminal on M. */
export function inPath(c: number, rows: number, contacts: Part[], ch: string, addr: string): ElDef[] {
  const out: ElDef[] = [];
  let r = 0;
  contacts.forEach((k, i) => {
    const len = i === contacts.length - 1 ? rows - 2 - r : (k.len ?? 1);
    out.push({ ...k, at: [c, r], len } as ElDef);
    r += len;
  });
  out.push({ id: `L_${ch}`, kind: 'link', tag: `W_${ch}`, at: [c, rows - 2] });
  out.push({ id: `I_${ch}`, kind: 'plcIn', tag: 'A1', ch, at: [c, rows - 1], pins: [addr, ''] });
  return out;
}

/** Output path in column c: the output terminal on L+, contacts wired in series (hardwired safety), the field wire, the load on M. */
export function outPath(c: number, rows: number, ch: string, addr: string, series: Part[], load: Part): ElDef[] {
  const out: ElDef[] = [{ id: `Q_${ch}`, kind: 'plcOut', tag: 'A1', ch, at: [c, 0], pins: ['', addr] }];
  let r = 1;
  for (const k of series) {
    out.push({ ...k, at: [c, r], len: 1 } as ElDef);
    r++;
  }
  out.push({ id: `L_${ch}`, kind: 'link', tag: `W_${ch}`, at: [c, r], len: rows - 1 - r });
  out.push({ ...load, at: [c, rows - 1], len: 1 } as ElDef);
  return out;
}

export const ioSheet = (cols: number, els: ElDef[], rows = 3): SheetDef => ({ id: 'io', title: 'PLC inputs and outputs 24 V DC', kind: 'control', cols, rows, top: 'L+', bottom: 'M', els, wires: [] });

/** Adds a `wire` device for every link and jumper that has none. */
export function withWires(d: DiagramDef): DiagramDef {
  const tags = new Set(d.devices.map((x) => x.tag));
  for (const s of d.sheets)
    for (const e of s.els)
      if ((e.kind === 'link' || e.kind === 'jumper') && !tags.has(e.tag)) {
        tags.add(e.tag);
        d.devices.push({ tag: e.tag, kind: 'wire', desc: e.kind === 'link' ? `Field wire of ${e.tag.slice(2)}` : 'Jumper' });
      }
  return d;
}
