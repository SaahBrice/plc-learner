// Grades an exercise: compile, check required constructs, then run every scenario on the plant.
// Shared by the exercise card (in the browser) and scripts/check-content.ts (in Node).
import { compileProgram, type ProgramSource } from '../engine/program';
import { runScenarios, type ScenarioResult } from '../engine/scenario';
import { PlcError } from '../engine/types';
import { PLANTS } from '../plants';
import type { Exercise } from './types';

export interface GradeResult {
  passed: boolean;
  compileError?: { message: string; line?: number; rung?: number };
  requireFailures: string[];
  results: ScenarioResult[];
}

/** The text that `requires` patterns are matched against. */
export function requireText(src: ProgramSource): string {
  if (src.lang === 'st') return src.code.replace(/\(\*[\s\S]*?\*\)/g, ' ').replace(/\/\/.*$/gm, ' ');
  return JSON.stringify(src.ladder);
}

export function grade(ex: Exercise, src: ProgramSource): GradeResult {
  const plant = PLANTS[ex.plant];
  const text = requireText(src);
  const requireFailures = (ex.requires ?? []).filter((r) => !new RegExp(r.pattern, 'i').test(text)).map((r) => r.message);
  let program;
  try {
    program = compileProgram(src, plant);
  } catch (e) {
    const pe = e as PlcError & { rung?: number };
    return { passed: false, compileError: { message: pe.message, line: pe.line, rung: pe.rung }, requireFailures, results: [] };
  }
  const { passed, results } = runScenarios(program, plant, ex.scenarios);
  return { passed: passed && requireFailures.length === 0, requireFailures, results };
}
