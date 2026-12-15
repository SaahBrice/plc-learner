import { expect, it } from 'vitest';
import { initial, step, checkStation, setups, answers, type Device } from '../content/station';
it('rejects every wrong setup including automatic restart and false feedback', () => {
  for (const key of Object.keys(setups)) {
    const d = key as Device;
    expect(setups[d].map((_, i) => !checkStation(d, i))).toEqual(setups[d].map((_, i) => i === answers[d]));
  }
});
it('loses the holding path with power and requires a fresh press after a latched stop', () => {
  let s = initial;
  for (const a of ['press', 'release', 'off', 'on'] as const) s = step('relay', 1, s, a);
  expect(s.run).toBe(false);
  for (const a of ['press', 'stop', 'restore'] as const) s = step('stop', 1, s, a);
  expect(s.run).toBe(false);
});
