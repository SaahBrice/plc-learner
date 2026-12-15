export type Device = 'panel' | 'rail' | 'relay' | 'stop' | 'contactor';
export type StationCard = {
  type: 'station';
  device: Device;
  page: 'product' | 'section' | 'drawing' | 'challenge';
  title?: string;
  body: string;
};
export type Condition = { start: boolean; stop: boolean; run: boolean; power: boolean };
export const initial: Condition = { start: false, stop: false, run: false, power: true };
export type Action = 'press' | 'release' | 'stop' | 'restore' | 'off' | 'on';
export const setups = {
  panel: ['Selector alone', 'Selector and button in series', 'Selector and button in parallel'],
  rail: ['Return to spare 3', 'Return to feed 1', 'Return to blue 2'],
  relay: ['Across Stop', 'Across Start', 'No holding path'],
  stop: ['Close again on release', 'Stay off until Start', 'Ignore mushroom'],
  contactor: ['Lamp from command', 'Lamp from 13–14', 'Lamp from supply'],
};
export const answers: Record<Device, number> = { panel: 2, rail: 2, relay: 1, stop: 1, contactor: 1 };
export const hints: Record<Device, string> = {
  panel: 'Put the selector and push button in parallel. Either route can now light the lamp.',
  rail: 'Connect the return to blue 2. That block carries the return to the negative side of the supply.',
  relay: 'Put the NO pair 13–14 across Start. Stop must break both paths.',
  stop: 'Keep the call off until Start. After a stop, twist to release and then make a fresh request.',
  contactor:
    'Take the lamp through 13–14. The auxiliary pair follows the moving carrier, even when the coil command fails to pull it in.',
};
// In the stop demo start represents a discrete press. A held key cannot rearm it.
export function step(device: Device, choice: number, s: Condition, a: Action): Condition {
  const start = a === 'press' || (a !== 'release' && s.start);
  const stop = a === 'stop' || (a !== 'restore' && s.stop);
  const power = a === 'on' || (a !== 'off' && s.power);
  let run = false;
  if (power)
    switch (device) {
      case 'panel':
        run = choice === 0 ? stop : choice === 1 ? start && stop : start || stop;
        break;
      case 'rail':
        run = start && choice === 2;
        break;
      case 'relay':
        run = choice === 0 ? start && (!stop || s.run) : !stop && (start || (choice === 1 && s.run));
        break;
      case 'stop':
        run = choice === 0 ? !stop : (!stop || choice === 2) && (s.run || (a === 'press' && !s.start));
        break;
      case 'contactor':
        run = start && !stop;
        break;
    }
  return { start, stop, run, power };
}
export function lamp(device: Device, choice: number, s: Condition) {
  return device === 'contactor' && s.power ? (choice === 0 ? s.start : choice === 2 || s.run) : s.run;
}
const checks: Record<Device, [Action, boolean, string][]> = {
  panel: [
    ['press', true, 'Button alone'],
    ['release', false, 'Both released'],
    ['stop', true, 'Selector alone'],
    ['press', true, 'Both paths closed'],
  ],
  rail: [
    ['press', true, 'Call pressed'],
    ['release', false, 'Call released'],
  ],
  relay: [
    ['press', true, 'Start'],
    ['release', true, 'Start released'],
    ['stop', false, 'Stop'],
    ['restore', false, 'Stop released'],
    ['press', true, 'New call'],
    ['stop', false, 'Stop during Start'],
  ],
  stop: [
    ['press', true, 'Call'],
    ['release', true, 'Holding'],
    ['stop', false, 'Mushroom latched'],
    ['restore', false, 'Twist release'],
    ['press', true, 'New request'],
  ],
  contactor: [
    ['press', true, 'Normal pickup'],
    ['release', false, 'Released'],
    ['stop', false, 'Carrier blocked'],
    ['press', false, 'Command with no movement'],
  ],
};
export function checkStation(device: Device, choice: number) {
  let state = initial;
  for (const [a, expected, name] of checks[device]) {
    state = step(device, choice, state, a);
    if (lamp(device, choice, state) !== expected)
      return { state, message: name + ' — the lamp should be ' + (expected ? 'on.' : 'off.') };
  }
}
