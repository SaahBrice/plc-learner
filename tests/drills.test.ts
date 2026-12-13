import { describe, expect, it } from 'vitest';
import { DRILL_KINDS, drillId, makeDrill, pickSession, Rand, type DrillStats } from '../content/drills';
import { simulatePredict } from '../content/predict';
import { elId } from '../engine/schematic';

describe('generated drills', () => {
  for (const { id: kind } of DRILL_KINDS)
    it(`builds 40 valid ${kind} drills`, () => {
      for (let seed = 1; seed <= 40; seed++) {
        const id = drillId(kind, seed * 7919);
        const card = makeDrill(id);
        expect(card.type).toBe('quiz');
        if (card.type !== 'quiz') continue;
        expect(card.id).toBe(id);
        const q = card.quiz;
        if (q.kind === 'predict') {
          const run = simulatePredict(q);
          expect(run.answers.length).toBe(q.ask.length);
        } else if (q.kind === 'pick') {
          const ids = new Set(q.diagram.sheets.filter((s) => !q.sheets || q.sheets.includes(s.id)).flatMap((s) => s.els.map((e, i) => elId(s, e, i))));
          for (const a of q.answer) expect(ids.has(a), `${id}: ${a}`).toBe(true);
        } else throw new Error(`unexpected quiz kind ${q.kind}`);
      }
    });

  it('is deterministic: the same id gives the same card', () => {
    for (const { id: kind } of DRILL_KINDS) expect(JSON.stringify(makeDrill(drillId(kind, 12345)))).toBe(JSON.stringify(makeDrill(drillId(kind, 12345))));
  });

  it('brings missed drills back and favours weak kinds', () => {
    const stats: DrillStats = { today: 0, total: 0, missed: ['drill:timer:5', 'drill:tags:9', 'drill:logic:3'], kinds: { timer: { right: 0, wrong: 20 }, logic: { right: 40, wrong: 0 } } };
    const s = pickSession(stats, ['timer', 'logic', 'tags'], 9, new Rand(1));
    expect(s).toHaveLength(9);
    expect(new Set(s).size).toBe(9);
    expect(s).toEqual(expect.arrayContaining(stats.missed));
    let timers = 0;
    let logics = 0;
    for (let k = 0; k < 200; k++)
      for (const id of pickSession({ ...stats, missed: [] }, ['timer', 'logic'], 10, new Rand(k + 2))) id.includes(':timer:') ? timers++ : logics++;
    expect(timers).toBeGreaterThan(logics * 2);
  });
});
