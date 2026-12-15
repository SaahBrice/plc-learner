import type { DiagramDef } from '../../../engine/schematic';
import { LiveSchematic } from '../schematic/LiveSchematic';
import { motion } from 'framer-motion';
import { useMemo, useState } from 'react';
import type { AnimSpec, Src } from '../../../content/types';
import { findLesson } from '../../../content/course';
import { toProgram } from '../../../content/helpers';
import type { ProgramSource } from '../../../engine/program';
import { Markdown } from '../../lib/Markdown';
import { AnimationView } from '../animations/AnimationView';
import { MiniLab } from './MiniLab';

export function TextCard({ title, body }: { title?: string; body: string }) {
  return (
    <div className="card-text">
      {title && <h2>{title}</h2>}
      <Markdown>{body}</Markdown>
    </div>
  );
}

export function TipCard({ body, from }: { body: string; from?: string }) {
  return (
    <motion.div className="callout tip" initial={{ scale: 0.98 }} animate={{ scale: 1 }}>
      <div className="callout-icon">💡</div>
      <div>
        <div className="callout-title">{from ? `Remember · ${findLesson(from)?.title ?? from}` : 'Tip'}</div>
        <Markdown>{body}</Markdown>
      </div>
    </motion.div>
  );
}

export function CautionCard({ body }: { body: string }) {
  return (
    <motion.div className="callout caution" initial={{ rotate: -0.4 }} animate={{ rotate: 0 }}>
      <div className="callout-icon">⚠️</div>
      <div>
        <div className="callout-title">Careful</div>
        <Markdown>{body}</Markdown>
      </div>
    </motion.div>
  );
}

/** A runnable program on a plant. Editable cards let the learner experiment; Reset restores the original. */
export function ProgramCard({ body, plant, src, show, editable, faults, inject }: { body?: string; plant: string; src: Src; show?: string[]; editable?: boolean; faults?: boolean; inject?: Record<string, boolean> }) {
  const original = useMemo(() => toProgram(src), [src]);
  const [value, setValue] = useState<ProgramSource>(original);
  return (
    <div className="card-program">
      {body && <Markdown>{body}</Markdown>}
      <MiniLab
        plantId={plant}
        palette={src.lang==='ladder'?src.palette:undefined}
        value={value}
        onChange={editable ? setValue : undefined}
        show={show}
        faults={faults}
        inject={inject}
        actions={
          editable && value !== original ? (
            <button className="btn ghost" onClick={() => setValue(original)}>
              Restore the original program
            </button>
          ) : undefined
        }
      />
    </div>
  );
}

export function AnimationCard({ body, anim, loop, speedMs }: { body?: string; anim: AnimSpec; loop?: boolean; speedMs?: number }) {
  return (
    <div className="card-anim">
      <AnimationView anim={anim} loop={loop} speedMs={speedMs} intro={body} />
    </div>
  );
}

export function SchematicCard({ body, diagram, sheets, faults }: { body?: string; diagram: DiagramDef; sheets?: string[]; faults?: boolean }) {
  return (
    <div className="card-program">
      {body && <Markdown>{body}</Markdown>}
      <LiveSchematic def={diagram} sheets={sheets} faults={faults} />
    </div>
  );
}
