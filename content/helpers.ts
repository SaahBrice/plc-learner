// Helpers for writing lessons.
import { parseLadderText } from '../engine/ladder/model';
import type { ProgramSource } from '../engine/program';
import type { VarDecl } from '../engine/types';
import type { Src } from './types';

const trim = (s: string) => s.replace(/^\n/, '').replace(/\n[ \t]*$/, '');

/** Structured Text, written as a template literal: st`MOTOR := START;` */
export const st = (s: TemplateStringsArray, ...v: unknown[]): Src => ({ lang: 'st', code: dedent(trim(String.raw(s, ...v))) });

/** Ladder in the text notation, with optional program tags: ld([{ name: 'T1', type: 'TON' }])`[START] (MOTOR)` */
export const ld =
  (vars: VarDecl[] = []) =>
  (s: TemplateStringsArray, ...v: unknown[]): Src => ({ lang: 'ladder', text: trim(String.raw(s, ...v)), vars });

export function dedent(s: string) {
  const lines = s.split('\n');
  const ind = Math.min(...lines.filter((l) => l.trim()).map((l) => l.match(/^ */)![0].length));
  return lines.map((l) => l.slice(ind)).join('\n');
}

/** Converts a lesson Src into what the compiler takes. */
export function toProgram(src: Src): ProgramSource {
  return src.lang === 'st' ? { lang: 'st', code: src.code } : { lang: 'ladder', ladder: { vars: src.vars ?? [], rungs: parseLadderText(src.text) } };
}

/** Points for a timing-animation number lane that climbs linearly (e.g. a timer's ET): every `step` ms from t0 to t1. */
export function ramp(t0: number, v0: number, t1: number, v1: number, step = 50): [number, number][] {
  const pts: [number, number][] = [];
  for (let t = t0; t < t1; t += step) pts.push([t, Math.round(v0 + ((v1 - v0) * (t - t0)) / (t1 - t0))]);
  pts.push([t1, v1]);
  return pts;
}
