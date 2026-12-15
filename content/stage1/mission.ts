import { Runtime } from '../../engine/runtime';
import { compileProgram } from '../../engine/program';
import { tank } from '../../plants/tank';
import { toProgram } from '../helpers';
import { liftStation } from './s1_6';

export const repairs = ['transmitterWireBreak', 'pumpFail', 'lowFloatWireBreak'];
const faults = [[0], [1], [0, 2]];
export function diagnostic(job: number, cleared: number[]) {
  const plant = tank.create();
  plant.operate('level', [50, 82, 95][job]);
  for (const fault of faults[job]) plant.setFault(repairs[fault], !cleared.includes(fault));
  const rt = new Runtime(compileProgram(toProgram(liftStation), tank), plant);
  rt.runFor(1000);
  const solved =
    faults[job].every((i) => cleared.includes(i)) &&
    !rt.fault &&
    Number(rt.read('LEVEL_RAW')) > 0 &&
    rt.read('LS_LOW') === true &&
    rt.read('PUMP') === rt.read('pumping');
  return {
    solved,
    readings: ['level', 'LEVEL_RAW', 'LS_HIGH', 'LS_LOW', 'PUMP', 'pumping', 'ALARM'].map((key) => [
      key,
      String(rt.read(key)),
    ]),
  };
}
