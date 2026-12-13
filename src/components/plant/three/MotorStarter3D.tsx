import type { PlantViewProps } from '../parts';
import { MotorStarterView } from '../views/MotorStarterView';
import { buildMotorStarter } from './motorStarterScene';
import { Scene3D } from './Scene3D';

export default function MotorStarter3D(props: PlantViewProps) {
  return <Scene3D {...props} build={buildMotorStarter} fallback={<MotorStarterView {...props} />} />;
}
