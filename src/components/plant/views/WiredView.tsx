// A wired plant's view is its electrical drawing, operated with the mouse like a live schematic.
import type { WiredPlant } from '../../../../plants/wired';
import { snapOf } from '../../../../content/schematicSim';
import { SchematicView, type Act } from '../../schematic/SchematicView';
import type { PlantViewProps } from '../parts';

export function WiredView({ plant, onOperate }: PlantViewProps) {
  const p = plant as WiredPlant;
  const onAct = (tag: string, act: Act) => {
    const d = p.sim.dev[tag];
    if (act === 'down') onOperate(tag, true);
    else if (act === 'up') onOperate(tag, false);
    else if (act === 'toggle') onOperate(tag, !d.pressed);
    else onOperate(tag, !d.tripped);
  };
  return (
    <div className="pv-wired">
      <SchematicView def={p.sim.def} snap={snapOf(p.sim)} onAct={onAct} />
      <div className="live-sch-hint">Hold a push button with the mouse · click the overload contact to trip or reset it</div>
    </div>
  );
}
