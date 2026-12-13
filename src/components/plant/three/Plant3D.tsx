// Picks the 3D scene for a plant; without WebGL it falls back to the flat 2D drawing.
import type { PlantViewProps } from '../parts';
import { ConveyorView } from '../views/ConveyorView';
import { MotorStarterView } from '../views/MotorStarterView';
import { PanelView } from '../views/PanelView';
import { TankView } from '../views/TankView';
import { TrafficView } from '../views/TrafficView';
import { buildCabinet } from './cabinetScene';
import { buildConveyor } from './conveyorScene';
import { WiredView } from '../views/WiredView';
import { buildMotorStarter } from './motorStarterScene';
import { buildPanel } from './panelScene';
import { Scene3D, type SceneBuilder } from './Scene3D';
import { buildTank } from './tankScene';
import { buildTraffic } from './trafficScene';

const SCENES: Record<string, [SceneBuilder, (p: PlantViewProps) => JSX.Element]> = {
  motorStarter: [buildMotorStarter, MotorStarterView],
  conveyor: [buildConveyor, ConveyorView],
  tank: [buildTank, TankView],
  trafficLight: [buildTraffic, TrafficView],
  panel: [buildPanel, PanelView],
};

export const HAS_3D = Object.keys(SCENES);

export default function Plant3D(props: PlantViewProps) {
  // a wired plant's 3D view is the cabinet built from its drawing
  const [build, Flat] = props.plant.def.diagram ? [buildCabinet, WiredView] : SCENES[props.plant.def.id];
  return <Scene3D key={props.plant.def.id} {...props} build={build} fallback={<Flat {...props} />} />;
}
