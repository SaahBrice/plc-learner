import { devStage } from './dev';
import { stage1 } from './stage1';
import type { Card, Exercise, Lesson, Stage } from './types';

const soon = (id: string, title: string, desc: string): Stage => ({ id, title, desc, substages: [], comingSoon: true });

export const course: Stage[] = [
  stage1,
  soon('s2', 'Stage 2 · Ladder logic', 'Seal-in, set and reset, edges, timers, counters, interlocks, and a fail-safe E-stop.'),
  soon('s3', 'Stage 3 · Structured Text and sequences', 'ST in depth, SFC, state machines, analog scaling and a first PID loop.'),
  soon('s4', 'Stage 4 · Machine projects', 'Whole machines from specification to tested program.'),
  soon('s5', 'Stage 5 · Communication', 'Modbus RTU and TCP, OPC UA, MQTT.'),
  soon('s6', 'Stage 6 · SCADA and HMI', 'Tags, screens (ISA-101), alarms (ISA-18.2), trends, historians, IEC 62443 basics.'),
  soon('s7', 'Stage 7 · Real tools', 'OpenPLC on a real board, CODESYS and FUXA.'),
  devStage,
];

/** Stages shown on the stage map. */
export const visibleStages = course.filter((s) => !s.hidden);

/** Lessons on the stage map, in course order: these unlock one after another. */
export const courseLessons: Lesson[] = visibleStages.flatMap((s) => s.substages.flatMap((ss) => ss.lessons));

/** All lessons (the hidden sampler included, so its URL works). */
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
