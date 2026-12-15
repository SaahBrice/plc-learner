import type { Card, Lesson } from '../types';
import { rows } from './fieldLedger';
export type Model = 'protection' | 'drive' | 'valve' | 'rack' | 'switches' | 'eyes' | 'level';
export type FieldCard = {
  type: 'field';
  title: string;
  body: string;
  scene:
    Model | 'starter' | 'cabinet' | 'cycle' | 'print' | 'time' | 'input' | 'stopWire' | 'rungs' | 'syntax' | 'repair';
  mode: number;
  controls: string[];
  goal?: number[];
  solution?: string;
  lines?: string[][];
};
export const lab = (
  scene: FieldCard['scene'],
  mode: number,
  title: string,
  body: string,
  controls: string,
  goal?: number[],
  solution?: string,
  lines?: string[][],
): FieldCard => ({ type: 'field', scene, mode, title, body, controls: controls.split('|'), goal, solution, lines });
export const read = (title: string, body: string): Card => ({ type: 'text', title, body });
export const ask = (id: string, question: string, options: string[], answer: number, explain: string): Card => ({
  type: 'quiz',
  id: 's1.field.' + id,
  quiz: { kind: 'mcq', question, options, answer, explain },
});
export const fill = (id: string, question: string, template: string, answers: string[], explain: string): Card => ({
  type: 'quiz',
  id: 's1.field.' + id,
  quiz: { kind: 'fill', question, template, answers, explain },
});
export function lesson(n: number, id: string, title: string, cards: Card[]): Lesson {
  return { id, title, cards, concepts: rows(n) };
}
