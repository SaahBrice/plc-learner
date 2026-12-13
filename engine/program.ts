// One entry point for both languages: compile a program against a plant's I/O tags.
import { compileLadder, type CompiledLadder } from './ladder/compile.js';
import type { LadderSource } from './ladder/model.js';
import type { PlantDef } from './plant.js';
import type { CompiledProgram } from './runtime.js';
import { compileST, type GlobalTag } from './st/compile.js';

export type ProgramSource = { lang: 'st'; code: string } | { lang: 'ladder'; ladder: LadderSource };

export const plantGlobals = (def?: PlantDef): GlobalTag[] =>
  (def?.io ?? []).map((p) => ({ name: p.name, type: p.type, address: p.address, dir: p.dir }));

export function compileProgram(src: ProgramSource, plant?: PlantDef): CompiledProgram | CompiledLadder {
  const globals = plantGlobals(plant);
  return src.lang === 'st' ? compileST(src.code, { globals }) : compileLadder(src.ladder, { globals });
}
