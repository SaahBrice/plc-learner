import type { PlantDef } from '../engine/plant.js';
import { conveyor } from './conveyor.js';
import { motorStarter } from './motorStarter.js';
import { panel } from './panel.js';
import { tank } from './tank.js';
import { trafficLight } from './trafficLight.js';
import { wiredOven } from './wiredOven.js';
import { wiredStarter } from './wiredStarter.js';

export const PLANTS: Record<string, PlantDef> = { panel, motorStarter, conveyor, tank, trafficLight, wiredStarter, wiredOven };
export const plantById = (id: string) => PLANTS[id];
export { conveyor, motorStarter, panel, tank, trafficLight, wiredStarter, wiredOven };
