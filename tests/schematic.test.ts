import { describe, expect, it } from 'vitest';
import { checkDiagram, DiagramSim, type DiagramDef, type SheetDef } from '../engine/schematic';

// Seal-in starter: S0 (NC) and S1 (NO) feed K1; K1 13-14 holds S1; H1 lamp on a K1 contact.
const dol: DiagramDef = {
  devices: [
    { tag: 'S0', kind: 'button', desc: 'Stop' },
    { tag: 'S1', kind: 'button', desc: 'Start' },
    { tag: 'K1', kind: 'contactor', desc: 'Motor contactor' },
    { tag: 'H1', kind: 'lamp', desc: 'Run lamp' },
    { tag: 'S9', kind: 'button', desc: 'A button wired across the supply (a wiring fault)' },
    { tag: 'F1', kind: 'fuse', desc: 'Main fuses' },
    { tag: 'F2', kind: 'overload', desc: 'Overload' },
    { tag: 'M1', kind: 'motor', desc: 'Motor' },
  ],
  sheets: [
    {
      id: 'ctl',
      title: 'Control',
      kind: 'control',
      cols: 4,
      rows: 3,
      top: 'L+',
      bottom: 'M',
      els: [
        { kind: 'pbNc', tag: 'S0', at: [0, 0], pins: ['11', '12'] },
        { kind: 'pbNo', tag: 'S1', at: [0, 1], pins: ['13', '14'] },
        { kind: 'coil', tag: 'K1', at: [0, 2], pins: ['A1', 'A2'] },
        { kind: 'no', tag: 'K1', at: [1, 1], pins: ['13', '14'] },
        { kind: 'no', tag: 'K1', at: [2, 0], len: 2, pins: ['43', '44'] },
        { kind: 'lamp', tag: 'H1', at: [2, 2] },
        { kind: 'pbNo', tag: 'S9', at: [3, 0], len: 3 },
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
    {
      id: 'pwr',
      title: 'Power',
      kind: 'power',
      cols: 1,
      rows: 4,
      top: 'L1 L2 L3',
      els: [
        { kind: 'fuse3', tag: 'F1', at: [0, 0] },
        { kind: 'main3', tag: 'K1', at: [0, 1] },
        { kind: 'ol3', tag: 'F2', at: [0, 2] },
        { kind: 'motor3', tag: 'M1', at: [0, 3] },
      ],
      wires: [],
    },
  ],
};

describe('schematic: seal-in starter', () => {
  it('is a valid drawing', () => {
    expect(checkDiagram(dol)).toEqual([]);
  });

  it('starts, holds, stops', () => {
    const sim = new DiagramSim(dol);
    expect(sim.isPowered('K1')).toBe(false);
    sim.operate('S1', true);
    expect(sim.isPowered('K1')).toBe(true);
    expect(sim.dev.K1.closed).toBe(false); // not pulled in yet
    sim.step(40);
    expect(sim.dev.K1.closed).toBe(true);
    expect(sim.isPowered('H1')).toBe(true);
    expect(sim.motor('M1').state).toBe('run');
    sim.operate('S1', false);
    sim.step(40);
    expect(sim.isPowered('K1')).toBe(true); // held by 13-14
    sim.operate('S0', true);
    sim.step(60); // 30 ms drop-out, then the arc in the main contacts
    expect(sim.dev.K1.closed).toBe(false);
    expect(sim.motor('M1').state).toBe('stopped');
    sim.operate('S0', false);
    sim.step(40);
    expect(sim.isPowered('K1')).toBe(false); // stays off
  });

  it('shows the current route through the closed contacts', () => {
    const sim = new DiagramSim(dol);
    sim.operate('S1', true);
    const r = sim.results.ctl;
    expect(r.flow.size).toBeGreaterThan(2);
    expect(r.live.has('0,2')).toBe(true); // top of the coil
    expect(r.live.has('0,3')).toBe(false); // bottom rail side
  });

  it('a short blows the control fuse until it is replaced', () => {
    const sim = new DiagramSim(dol);
    sim.operate('S1', true);
    sim.step(40);
    sim.operate('S9', true);
    expect(sim.short()).toMatch(/Short circuit|fuse/);
    sim.step(40);
    expect(sim.dev.K1.closed).toBe(false);
    sim.operate('S9', false);
    sim.step(40);
    expect(sim.isPowered('K1')).toBe(false); // still dead: the fuse is blown
    sim.replaceFuse();
    expect(sim.short()).toBeNull();
    expect(sim.isPowered('K1')).toBe(true); // S1 is still held
  });

  it('a tripped overload is just an open contact here', () => {
    const sim = new DiagramSim(dol);
    sim.setTrip('F2', true);
    expect(sim.dev.F2.tripped).toBe(true);
  });

  it('the contact mirror lists where K1 is used', () => {
    const sim = new DiagramSim(dol);
    const m = sim.mirror('K1');
    expect(m.map((x) => `${x.kind}@${x.sheet}:${x.col}`).sort()).toEqual(['main3@pwr:1', 'no@ctl:2', 'no@ctl:3']);
  });
});

// three selector-driven contactors, for the power-circuit tests
const selectors: SheetDef = {
  id: 'ctl',
  title: 'Control',
  kind: 'control',
  cols: 3,
  rows: 2,
  top: 'L+',
  bottom: 'M',
  els: [
    { kind: 'selNo', tag: 'S1', at: [0, 0] },
    { kind: 'coil', tag: 'K1', at: [0, 1] },
    { kind: 'selNo', tag: 'S2', at: [1, 0] },
    { kind: 'coil', tag: 'K2', at: [1, 1] },
    { kind: 'selNo', tag: 'S3', at: [2, 0] },
    { kind: 'coil', tag: 'K3', at: [2, 1] },
  ],
  wires: [],
};
const devs: DiagramDef['devices'] = [...['S1', 'S2', 'S3'].map((t) => ({ tag: t, kind: 'selector' as const, desc: t })), ...['K1', 'K2', 'K3'].map((t) => ({ tag: t, kind: 'contactor' as const, desc: t }))];

describe('schematic: reversing power circuit', () => {
  const rev: DiagramDef = {
    devices: [...devs, { tag: 'M1', kind: 'motor', desc: 'Motor' }, { tag: 'F1', kind: 'fuse', desc: 'Fuses' }],
    sheets: [
      selectors,
      {
        id: 'pwr',
        title: 'Power',
        kind: 'power',
        cols: 2,
        rows: 3,
        top: 'L1 L2 L3',
        els: [
          { kind: 'fuse3', tag: 'F1', at: [0, 0] },
          { kind: 'main3', tag: 'K1', at: [0, 1] },
          { kind: 'main3', tag: 'K2', at: [1, 1], swap: true },
          { kind: 'motor3', tag: 'M1', at: [0, 2] },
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
  };
  it('runs forward on K1 and reverse on K2', () => {
    expect(checkDiagram(rev)).toEqual([]);
    const sim = new DiagramSim(rev);
    sim.operate('S1', true);
    sim.step(50);
    expect(sim.motor('M1')).toEqual({ state: 'run', dir: 1 });
    sim.operate('S1', false);
    sim.step(60);
    sim.operate('S2', true);
    sim.step(50);
    expect(sim.motor('M1')).toEqual({ state: 'run', dir: -1 });
  });
  it('changing over in one instant shorts through the arc of the opening contactor', () => {
    const sim = new DiagramSim(rev);
    sim.operate('S1', true);
    sim.step(50);
    sim.operate('S1', false);
    sim.operate('S2', true);
    sim.step(50);
    expect(sim.trippedBreakers()).toEqual(['F1']);
  });
  it('both contactors at once is a phase-to-phase short', () => {
    const sim = new DiagramSim(rev);
    sim.operate('S1', true);
    sim.operate('S2', true);
    sim.step(50);
    expect(sim.short()).toMatch(/power circuit: -F1 tripped/);
    expect(sim.trippedBreakers()).toEqual(['F1']);
    expect(sim.motor('M1').state).toBe('stopped');
    sim.operate('S2', false);
    sim.step(50); // K2 drops out first, or the reset re-trips at once
    sim.replaceFuse();
    sim.step(50);
    expect(sim.short()).toBeNull();
    expect(sim.motor('M1').state).toBe('run');
  });
});

describe('schematic: star-delta power circuit', () => {
  const sd: DiagramDef = {
    devices: [...devs, { tag: 'M1', kind: 'motor', desc: 'Motor' }],
    sheets: [
      selectors,
      {
        id: 'pwr',
        title: 'Power',
        kind: 'power',
        cols: 3,
        rows: 3,
        top: 'L1 L2 L3',
        els: [
          { kind: 'main3', tag: 'K1', at: [0, 0] },
          { kind: 'motor3', tag: 'M1', at: [0, 1], six: true },
          { kind: 'star3', tag: 'K2', at: [1, 2] },
          { kind: 'main3', tag: 'K3', at: [2, 1] },
        ],
        wires: [
          [
            [0, 1],
            [2, 1],
          ],
          [
            [0, 2],
            [2, 2],
          ],
        ],
      },
    ],
  };
  const run = (on: string[]) => {
    const sim = new DiagramSim(sd);
    for (const s of on) sim.operate(s, true);
    sim.step(50);
    return sim;
  };
  it('K1 + K2 is star, K1 + K3 is delta', () => {
    expect(checkDiagram(sd)).toEqual([]);
    expect(run(['S1', 'S2']).motor('M1').state).toBe('star');
    expect(run(['S1', 'S3']).motor('M1').state).toBe('delta');
    expect(run(['S1']).motor('M1').state).toBe('open');
  });
  it('K2 + K3 together shorts the supply', () => {
    expect(run(['S1', 'S2', 'S3']).short()).toMatch(/star point/);
  });
});

describe('schematic: timer relay', () => {
  const tdef: DiagramDef = {
    devices: [
      { tag: 'S1', kind: 'selector', desc: 'On' },
      { tag: 'K2', kind: 'timer', desc: 'On-delay timer', delayMs: 500 },
      { tag: 'H1', kind: 'lamp', desc: 'Lamp' },
    ],
    sheets: [
      {
        id: 'ctl',
        title: 'Control',
        kind: 'control',
        cols: 2,
        rows: 2,
        top: 'L+',
        bottom: 'M',
        els: [
          { kind: 'selNo', tag: 'S1', at: [0, 0] },
          { kind: 'timerCoil', tag: 'K2', at: [0, 1] },
          { kind: 'tno', tag: 'K2', at: [1, 0], pins: ['17', '18'] },
          { kind: 'lamp', tag: 'H1', at: [1, 1] },
        ],
        wires: [],
      },
    ],
  };
  it('switches its timed contact after the set time', () => {
    const sim = new DiagramSim(tdef);
    sim.operate('S1', true);
    sim.step(400);
    expect(sim.isPowered('H1')).toBe(false);
    sim.step(150);
    expect(sim.isPowered('H1')).toBe(true);
    sim.operate('S1', false);
    sim.step(10);
    expect(sim.isPowered('H1')).toBe(false);
  });
});
