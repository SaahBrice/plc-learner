// Picks the right animation for a spec and wraps it in the shared player.
import type { AnimSpec } from '../../../content/types';
import { TimingDiagram } from '../timing/TimingDiagram';
import { useMemo } from 'react';
import { schematicSnapshots } from '../../../content/schematicSim';
import { SchematicView } from '../schematic/SchematicView';
import { LadderAnim } from './LadderAnim';
import { LoopView } from './LoopView';
import { RegisterView } from './RegisterView';
import { ScaleView } from './ScaleView';
import { ScanView } from './ScanView';
import { StepPlayer } from './StepPlayer';
import { WiringView } from './WiringView';

export function AnimationView({ anim, loop, speedMs, intro }: { anim: AnimSpec; loop?: boolean; speedMs?: number; intro?: string }) {
  const p = { loop, speedMs, intro };
  const steps = anim.steps as { note: string; calc?: string }[];
  const common = { ...p, count: steps.length, note: (i: number) => steps[i].note, calc: (i: number) => steps[i].calc };
  switch (anim.kind) {
    case 'scan':
      return <StepPlayer {...common} speedMs={speedMs ?? 3000}>{(i) => <ScanView inputs={anim.inputs} outputs={anim.outputs} step={anim.steps[i]} />}</StepPlayer>;
    case 'ladder':
      return (
        <StepPlayer {...common} speedMs={speedMs ?? 2800}>
          {(i) => <LadderAnim text={anim.src.text} vars={anim.src.vars} steps={anim.steps} i={i} schematic={anim.schematic} io={anim.io} />}
        </StepPlayer>
      );
    case 'timing':
      return (
        <StepPlayer {...common} speedMs={speedMs ?? 2800}>
          {(i) => (
            <div className="ta">
              <TimingDiagram
                trace={{ start: 0, end: anim.steps[i].upTo, signals: anim.signals.map((s) => ({ name: s.name, type: s.type ?? 'BOOL', points: s.points })) }}
                from={0}
                to={anim.duration}
                width={860}
                cursor={anim.steps[i].mark}
                lanes={Object.fromEntries(anim.signals.map((s) => [s.name, { range: s.range, guides: s.guides, tall: s.tall }]))}
              />
            </div>
          )}
        </StepPlayer>
      );
    case 'wiring':
      return <StepPlayer {...common} speedMs={speedMs ?? 3000}>{(i) => <WiringView sensor={anim.sensor} card={anim.card} step={anim.steps[i]} />}</StepPlayer>;
    case 'schematic':
      return <SchematicAnim anim={anim} common={common} speedMs={speedMs} />;
    case 'scale':
      return <StepPlayer {...common} speedMs={speedMs ?? 3000}>{(i) => <ScaleView anim={anim} i={i} />}</StepPlayer>;
    case 'register':
      return <StepPlayer {...common} speedMs={speedMs ?? 3000}>{(i) => <RegisterView anim={anim} i={i} />}</StepPlayer>;
    case 'loop':
      return <StepPlayer {...common} speedMs={speedMs ?? 3000}>{(i) => <LoopView step={anim.steps[i]} />}</StepPlayer>;
  }
}

function SchematicAnim({ anim, common, speedMs }: { anim: Extract<AnimSpec, { kind: 'schematic' }>; common: Omit<Parameters<typeof StepPlayer>[0], 'children'>; speedMs?: number }) {
  const snaps = useMemo(() => schematicSnapshots(anim.diagram, anim.steps), [anim]);
  return (
    <StepPlayer {...common} speedMs={speedMs ?? 3200}>
      {(i) => <SchematicView def={anim.diagram} snap={snaps[i]} hl={anim.steps[i].hl} sheets={anim.sheets} />}
    </StepPlayer>
  );
}
