import { describe, expect, it } from 'vitest';
import { stage1 } from '../content/stage1';
import { diagnostic } from '../content/stage1/mission';
import { prerequisites } from '../scripts/prerequisites';
import type { Lesson } from '../content/types';

const lessons = stage1.substages.flatMap((s) => s.lessons);
function check(sequence: Lesson[]) {
  const errors: string[] = [];
  prerequisites(sequence, (location, issue) => errors.push(location + ' ' + issue));
  return errors;
}

describe('Stage 1 learning sequence', () => {
  it('keeps saved lessons, checks every card and ends every lesson with a practical task', () => {
    expect(lessons).toHaveLength(30);
    expect(check(lessons)).toEqual([]);
    const ids = lessons.map((l) => l.id);
    for (const [group, count] of [2, 3, 3, 2, 2, 2].entries()) {
      for (let i = 1; i <= count; i++) expect(ids).toContain(`s1.${group + 1}.${i}`);
    }
    for (const lesson of lessons) {
      const last = lesson.cards.at(-1)!;
      expect(
        last.type === 'exercise' ||
          (last.type === 'field' && !!last.goal) ||
          (last.type === 'station' && last.page === 'challenge') ||
          (last.type === 'bench' && !!last.job),
        lesson.id,
      ).toBe(true);
    }
  });

  it('rejects premature schematic, address and program terms', () => {
    const bad: Lesson = {
      id: 'early',
      title: 'early',
      concepts: [{ needs: [], introduces: [] }],
      cards: [{ type: 'text', body: 'F2 and K2, %IW0, IF and END_IF, RETAIN, DINT, 4–20 mA' }],
    };
    const issues = check([...lessons.slice(0, 8), bad]);
    for (const term of ['F2', 'wordAddress', 'IF', 'END_IF', 'RETAIN', 'DINT', 'loop']) {
      expect(issues).toContain('early card 0 untaught ' + term);
    }
  });

  it('requires the real signal path to be restored in each service call', () => {
    for (const [job, fix] of [[0], [1], [2, 0]].entries()) {
      expect(diagnostic(job, []).solved).toBe(false);
      expect(diagnostic(job, fix).solved).toBe(true);
    }
    expect(diagnostic(2, [2]).solved).toBe(false);
    expect(diagnostic(2, [0]).solved).toBe(false);
    expect(diagnostic(2, [0, 2]).solved).toBe(true);
    expect(diagnostic(1, [0]).readings).toEqual(diagnostic(1, []).readings);
  });
});
