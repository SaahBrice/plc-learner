import type { PlantInstance, BasePlant } from '../../../engine/plant';
import type { DiagramDef, DevState, SheetResult } from '../../../engine/schematic';
import type { WiredPlant } from '../../../plants/wired';
import type { Cue } from './sound';

type Edge = 'button' | 'contactor' | 'relay' | 'trip' | 'fault' | 'valve' | 'sensor' | 'walk' | 'signal';
export interface SoundFrame {
  edges: Partial<Record<Edge, Record<string, boolean>>>;
  motor: number;
  load: number;
  belt: number;
  water: number;
  delivered: number;
}
const empty = (): SoundFrame => ({ edges: {}, motor: 0, load: 0, belt: 0, water: 0, delivered: 0 });
const sounds: Record<Edge, [Cue, Cue?]> = {
  button: ['down', 'up'], contactor: ['close', 'open'], relay: ['relay', 'relay'],
  trip: ['trip', 'relay'], fault: ['fault'], valve: ['valve', 'valve'],
  sensor: ['sensor'], walk: ['walk'], signal: ['signal', 'signal'],
};

export function transitions(before: SoundFrame, after: SoundFrame) {
  const events = new Set<Cue>();
  for (const kind of Object.keys(after.edges) as Edge[]) {
    for (const [tag, value] of Object.entries(after.edges[kind]!)) {
      if (!!before.edges[kind]?.[tag] === value) continue;
      const sound = sounds[kind][value ? 0 : 1];
      if (sound) events.add(sound);
    }
  }
  if (after.delivered > before.delivered) events.add('box');
  return events;
}

// Both a live DiagramSim and a lesson's frozen schematic snapshot expose these fields.
export function diagramFrame(def: DiagramDef, dev: Record<string, DevState>, results: Record<string, SheetResult>, blown = false) {
  const frame = empty();
  const edges = frame.edges;
  edges.trip = { controlFuse: blown };
  for (const { tag, kind } of def.devices) {
    const d = dev[tag];
    if (kind === 'contactor') (edges.contactor ??= {})[tag] = d.closed || d.welded;
    if (kind === 'relay') (edges.relay ??= {})[tag] = d.closed;
    if (kind === 'timer' || kind === 'timerOff') (edges.relay ??= {})[tag] = d.timed;
    if (kind === 'overload' || kind === 'mcb' || kind === 'fuse') (edges.trip ??= {})[tag] = d.tripped || d.blown;
    if (kind === 'button' || kind === 'selector' || kind === 'estop' || kind === 'limit') (edges.button ??= {})[tag] = d.pressed;
    // Heater banks also have power-circuit results. Only a motor makes rotating noise.
    if (kind === 'motor') {
      for (const sheet of Object.values(results)) {
        const mode = sheet.motors[tag]?.state;
        const speed = mode === 'star' ? 0.55 : mode === 'run' || mode === 'delta' ? 1 : 0;
        frame.motor = Math.max(frame.motor, speed);
      }
    }
  }
  frame.load = frame.motor;
  return frame;
}

export function plantFrame(plant: PlantInstance) {
  if (plant.def.diagram) {
    const { sim, def, fault, state } = plant as WiredPlant;
    const frame = diagramFrame(sim.def, sim.dev, sim.results, sim.def.sheets.some(s => sim.blown(s.id)));
    if (def.id === 'wiredGate' && !fault.blocked && !state.stall) frame.belt = frame.motor * 0.55;
    if (def.id === 'wiredMixer') frame.water = frame.motor * 0.44;
    return frame;
  }
  const { state: s, operator, out, fault, def } = plant as BasePlant;
  const frame = empty();
  const e = frame.edges;
  for (const point of def.io) {
    if (point.control === 'push' || point.control === 'toggle') (e.button ??= {})[point.name] = !!operator[point.name];
  }
  switch (def.id) {
    case 'motorStarter':
      e.contactor = { K1: s.contactor };
      e.trip = { F2: s.tripped };
      e.fault = { burnt: s.burnt };
      frame.motor = Math.max(0, Math.min(1, s.speed / 1450));
      break;
    case 'conveyor': {
      const inputs = plant.inputs();
      e.sensor = { entry: !!inputs.PE_IN, end: !!inputs.PE_END };
      frame.motor = s.moving ? 0.78 : 0;
      frame.belt = s.moving ? fault.beltSlip ? 0.3 : 1 : 0;
      frame.delivered = s.delivered;
      break;
    }
    case 'tank':
      frame.motor = s.pumping ? 0.9 : 0;
      e.valve = { inlet: s.filling };
      e.fault = { alarm: !!out.ALARM };
      frame.water = Math.min(1, (s.pumping && s.level > 0 ? 0.7 : 0) + (s.filling ? 0.55 : 0) + s.inflow / 10);
      break;
    case 'trafficLight':
      e.fault = { conflict: s.conflict };
      e.walk = { walk: !!out.WALK };
      break;
    case 'panel':
      for (const point of def.io) if (point.dir === 'out') (e.signal ??= {})[point.name] = !!out[point.name];
  }
  // The starter has measured current. During coast-down the rotor still turns without electrical hum.
  frame.load = def.id === 'motorStarter' ? Math.min(1, s.current / 32) : frame.motor;
  return frame;
}
