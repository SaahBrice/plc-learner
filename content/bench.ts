export type View = 'outside' | 'inside' | 'test' | 'symbol' | 'wire' | 'named' | 'series' | 'parallel';
export type Job = 'rest' | 'call' | 'inhibit';
export type BenchCard = { type: 'bench'; view: View; title?: string; body: string; job?: Job };
export type Pin = 13 | 14 | 21 | 22;
export type Link = 'series' | 'parallel';
export const pins: Pin[] = [13, 14, 21, 22];
export const mate = (a: Pin, b: Pin) => (a === 13 && b === 14) || (a === 21 && b === 22);
export function conducts(a: Pin, b: Pin, down: boolean) {
  return (mate(a, b) || mate(b, a)) && (a < 20 ? down : !down);
}
export interface Wiring {
  a: Pin;
  b: Pin;
  second: Pin;
  link: Link;
}
export function closed(w: Wiring, first: boolean, second: boolean, two: boolean) {
  const x = conducts(w.a, w.b, first);
  const y = conducts(w.second, w.second === 13 ? 14 : 22, second);
  return !two ? x : w.link === 'series' ? x && y : x || y;
}
export function cases(job: Job) {
  return (job === 'inhibit' ? [0, 1, 2, 3] : [0, 1]).map((i) => {
    const first = !!(i & 1),
      second = !!(i & 2);
    return { first, second, expected: job === 'rest' ? !first : first && !second };
  });
}
