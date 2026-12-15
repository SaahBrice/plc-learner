import { describe, it, expect } from 'vitest';
import { pilot } from '../content/stage2/pilot';
import { stage1 } from '../content/stage1';
import { checkPilot } from '../scripts/pilotPrerequisites';
import { prerequisites } from '../scripts/prerequisites';
import type { Lesson } from '../content/types';

const base = prerequisites(
  stage1.substages.flatMap((s) => s.lessons),
  () => {
    throw Error('Stage 1 prerequisite');
  },
);
const sequence = pilot.flatMap((s) => s.lessons);
function errors(lessons: Lesson[]) {
  const problems: string[] = [];
  checkPilot(lessons, new Set(base), (_, issue) => problems.push(issue));
  return problems.join('\n');
}
describe('Ladder workshop', () => {
  it('starts from Stage 1 and accounts for each card', () => {
    expect(errors(sequence)).toBe('');
    expect(errors([{ ...sequence[0], concepts: [] }])).toContain('missing pilot ledger row');
  });
  it('retains the saved starter items and finishes each group with practice and recall', () => {
    const anchor = sequence.at(-1)!;
    expect(anchor.id).toBe('s2.2.3');
    expect(anchor.cards.flatMap((c) => ('id' in c ? [c.id] : []))).toEqual([
      's2.2.3.ex1',
      's2.2.3.q1',
      's2.2.3.q2',
      's2.2.3.q3',
    ]);
    for (const group of pilot)
      expect(
        group.lessons
          .at(-1)!
          .cards.slice(-4)
          .map((c) => c.type),
      ).toEqual(['exercise', 'quiz', 'quiz', 'quiz']);
  });
  it('checks both the text and the tools visible in the editor', () => {
    const first = structuredClone(sequence[0]);
    first.cards[0] = { type: 'text', body: 'Use + Row and enter PT on TON.' };
    const lab = first.cards[1];
    if (lab.type !== 'program' || lab.src.lang !== 'ladder') throw Error('expected editor');
    lab.src.palette = 'rungs';
    expect(errors([first])).toContain('missing timing chart for TON');
    for (const term of ['pin PT', 'block TON', 'addRow', 'moveRung'])
      expect(errors([first])).toContain('untaught ' + term);
  });
  it('looks inside the solution before the inverted test is taught', () => {
    const early = structuredClone(sequence.slice(0, 3));
    const card = early[2].cards[1];
    if (card.type !== 'exercise' || card.exercise.solution.lang !== 'ladder') throw Error('expected exercise');
    card.exercise.solution.text = '[/S1] (H1)';
    expect(errors(early)).toContain('untaught invertTool');
  });
});
