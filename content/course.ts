import type { Card, Exercise, Lesson, Stage } from './types';
import { stage1 } from './stage1';
import { stage2 } from './stage2';

export const course: Stage[] = [
  stage1,
  stage2,
  {
    id: 's3',
    title: 'Stage 3 · Microcontroller Basics',
    desc: 'GPIO, timers, interrupts, ADC on a real or virtual board.',
    substages: [],
    comingSoon: true,
  },
];

/** All lessons in course order. */
export const allLessons: Lesson[] = course.flatMap((s) => s.substages.flatMap((ss) => ss.lessons));

export function findLesson(id: string): Lesson | undefined {
  return allLessons.find((l) => l.id === id);
}

export function lessonLocation(id: string) {
  for (const stage of course)
    for (const sub of stage.substages) {
      const idx = sub.lessons.findIndex((l) => l.id === id);
      if (idx >= 0) return { stage, sub, idx };
    }
  return undefined;
}

/** Map of quiz/exercise item id -> { card, lesson } for Review mode. */
export const itemIndex: Record<string, { card: Card; lesson: Lesson }> = {};
for (const lesson of allLessons)
  for (const card of lesson.cards)
    if (card.type === 'quiz' || card.type === 'exercise') itemIndex[card.id] = { card, lesson };

export function findExercise(id: string): Exercise | undefined {
  const it = itemIndex[id];
  return it && it.card.type === 'exercise' ? it.card.exercise : undefined;
}
