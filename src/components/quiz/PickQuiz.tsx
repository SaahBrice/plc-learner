// Click the right elements on a drawing: "which contact holds K1 in?", "click everything that must be closed for H1".
import { cue } from '../../lib/audio/sound';
import { useMemo, useState } from 'react';
import type { Quiz } from '../../../content/types';
import { schematicSnapshots } from '../../../content/schematicSim';
import { SchematicView, toggleProbe } from '../schematic/SchematicView';
import type { KindProps } from './QuizCard';

type Pick = Extract<Quiz, { kind: 'pick' }>;

export function PickQuiz({ quiz, checked, onChange }: KindProps<Pick>) {
  const snap = useMemo(() => {
    const steps = Array.isArray(quiz.state) ? quiz.state : [quiz.state ?? {}];
    return schematicSnapshots(quiz.diagram, steps.length ? steps : [{}]).at(-1)!;
  }, [quiz]);
  const [sel, setSel] = useState<string[]>([]);
  const [probes, setProbes] = useState<string[]>([]);
  const toggle = (id: string) => {
    if (checked) return;
    cue('tick');
    const next = sel.includes(id) ? sel.filter((x) => x !== id) : [...sel, id];
    setSel(next);
    onChange(next.length ? next.length === quiz.answer.length && next.every((x) => quiz.answer.includes(x)) : null);
  };
  const marks: Record<string, 'ok' | 'bad' | 'missed'> = {};
  if (checked) {
    for (const id of sel) marks[id] = quiz.answer.includes(id) ? 'ok' : 'bad';
    for (const id of quiz.answer) if (!sel.includes(id)) marks[id] = 'missed';
  }
  return (
    <div className="pick">
      {quiz.meter && <div className="meter-bar">Voltmeter: the black probe is on M. Click any terminal point to measure it; the last four readings stay on the drawing.</div>}
      <SchematicView
        def={quiz.diagram}
        snap={snap}
        sheets={quiz.sheets}
        pick={{ selected: sel, onPick: toggle, marks }}
        meter={quiz.meter && !checked ? { probes, onProbe: (k) => setProbes((p) => toggleProbe(p, k)) } : undefined}
      />
      <div className="pick-count">
        {sel.length === 0 ? 'Click on the drawing to choose.' : `${sel.length} chosen · click again to unselect`}
        {quiz.answer.length > 1 && ' · more than one answer'}
      </div>
    </div>
  );
}
