// Compiles a program source whenever it changes (debounced), keeping the last good program.
import { useEffect, useState } from 'react';
import type { CompiledLadder, LadderError, LadderWarning } from '../../engine/ladder/compile';
import type { PlantDef } from '../../engine/plant';
import { compileProgram, type ProgramSource } from '../../engine/program';
import type { CompiledProgram } from '../../engine/runtime';
import { PlcError } from '../../engine/types';

export interface CompileError {
  message: string;
  line?: number;
  col?: number;
  /** ladder location */
  rung?: number;
  row?: number;
  cell?: number;
}

export interface Compiled {
  program: CompiledProgram | null;
  error: CompileError | null;
  warnings: LadderWarning[];
  /** true when program is the last good one and the current source does not compile */
  stale?: boolean;
  plantId?: string;
}

export function compileNow(src: ProgramSource, plant?: PlantDef): Compiled {
  try {
    const program = compileProgram(src, plant);
    return { program, error: null, warnings: (program as CompiledLadder).warnings ?? [], plantId: plant?.id };
  } catch (e) {
    if (e instanceof PlcError) {
      const le = e as LadderError;
      return {
        program: null,
        error: { message: e.message, line: e.line, col: e.col, rung: le.rung, row: le.row, cell: le.colIdx },
        warnings: [],
        plantId: plant?.id,
      };
    }
    return { program: null, error: { message: String((e as Error).message ?? e) }, warnings: [], plantId: plant?.id };
  }
}

export function useCompiled(src: ProgramSource, plant: PlantDef | undefined, delay = 350): Compiled {
  const [res, setRes] = useState<Compiled>(() => compileNow(src, plant));
  const key = JSON.stringify(src) + (plant?.id ?? '');
  useEffect(() => {
    const t = setTimeout(
      () =>
        setRes((prev) => {
          const r = compileNow(src, plant);
          // keep running the last good program while the source has an error
          const same = prev.plantId === r.plantId && prev.program?.lang === src.lang;
          return r.program || !same ? r : { ...r, program: prev.program, stale: true };
        }),
      delay,
    );
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return res;
}
