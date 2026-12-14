import { describe, expect, it } from 'vitest';
import { cases, closed, conducts, pins } from '../content/bench';
import { prerequisites } from '../scripts/prerequisites';
import type { Lesson } from '../content/types';

describe('bench contacts', () => {
  it('only connects the correct pair, in either direction', () => {
    for (const a of pins)
      for (const b of pins)
        for (const down of [true, false]) {
          expect(conducts(a, b, down)).toBe(a !== b && a + b === (down ? 27 : 43));
        }
  });
  it('checks every combination, including simultaneous presses', () => {
    for (const job of ['rest', 'call', 'inhibit'] as const) {
      const w = { a: 13, b: 14, second: 13, link: 'series' } as const;
      const correct =
        job === 'rest' ? ({ ...w, a: 21, b: 22 } as const) : job === 'inhibit' ? ({ ...w, second: 21 } as const) : w;
      const starter = job === 'call' ? ({ ...w, b: 22 } as const) : w;
      const run = (w: Parameters<typeof closed>[0]) =>
        cases(job).every((t) => closed(w, t.first, t.second, job === 'inhibit') === t.expected);
      expect(run(correct)).toBe(true);
      expect(run(starter)).toBe(false);
    }
  });
  it('detects an early diagram, undeclared labels and hidden solution tokens', () => {
    const errors: string[] = [];
    const lesson: Lesson = {
      id: 'bad',
      title: 'bad',
      concepts: [{ needs: ['spring'], introduces: [] }],
      cards: [{ type: 'bench', view: 'symbol', body: 'K1 %IX0.0 MOTOR := START AND STOP' }],
    };
    prerequisites([lesson], (_, msg) => errors.push(msg));
    for (const term of ['spring', 'K1', 'address', 'ST', 'symbol', '13'])
      expect(errors.some((e) => e.endsWith(term))).toBe(true);
  });
});

import { bench } from '../content/stage1/bench';
it('rejects a real lesson with its drawing moved before the physical button', () => {
  const errors: string[] = [];
  prerequisites([bench.lessons[1], bench.lessons[0]], (_, msg) => errors.push(msg));
  expect(errors).toContain('missing earlier explanation of bridge');
});
