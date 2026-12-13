// Picks the right animation for a spec and wraps it in the shared player.
import type { AnimSpec } from '../../../content/types';
import { ArrayView } from './ArrayView';
import { CodeStepper } from './CodeStepper';
import { MemoryView } from './MemoryView';
import { PIPELINE_STEPS, PipelineView } from './PipelineView';
import { StackView } from './StackView';
import { StepPlayer } from './StepPlayer';
import { StructView, structSteps } from './StructView';

export function AnimationView({ anim, loop, speedMs, intro }: { anim: AnimSpec; loop?: boolean; speedMs?: number; intro?: string }) {
  const p = { loop, speedMs, intro };
  switch (anim.kind) {
    case 'stepper':
      return <StepPlayer {...p} speedMs={speedMs ?? 2600} count={anim.steps.length} note={(i) => anim.steps[i].note} calc={(i) => anim.steps[i].calc}>{(i) => <CodeStepper code={anim.code} steps={anim.steps} i={i} />}</StepPlayer>;
    case 'memory':
      return <StepPlayer {...p} speedMs={speedMs ?? 2800} count={anim.steps.length} note={(i) => anim.steps[i].note} calc={(i) => anim.steps[i].calc}>{(i) => <MemoryView steps={anim.steps} i={i} />}</StepPlayer>;
    case 'array':
      return <StepPlayer {...p} count={anim.steps.length} note={(i) => anim.steps[i].note} calc={(i) => anim.steps[i].calc}>{(i) => <ArrayView name={anim.name} steps={anim.steps} i={i} variant={anim.variant} labels={anim.labels} sublabels={anim.sublabels} />}</StepPlayer>;
    case 'stack':
      return <StepPlayer {...p} speedMs={speedMs ?? 2600} count={anim.steps.length} note={(i) => anim.steps[i].note} calc={(i) => anim.steps[i].calc}>{(i) => <StackView steps={anim.steps} i={i} />}</StepPlayer>;
    case 'pipeline':
      return <StepPlayer {...p} speedMs={speedMs ?? 3000} count={PIPELINE_STEPS.length} note={(i) => PIPELINE_STEPS[i].note}>{(i) => <PipelineView i={i} />}</StepPlayer>;
    case 'struct': {
      const auto = structSteps(anim.fields, anim.total);
      const notes = auto.map((n, k) => anim.notes?.[k] ?? n);
      return <StepPlayer {...p} count={notes.length} note={(i) => notes[i]} calc={(i) => anim.calcs?.[i]}>{(i) => <StructView name={anim.name} fields={anim.fields} total={anim.total} i={i} gapLabel={anim.gapLabel} />}</StepPlayer>;
    }
  }
}
