// Records signals over time for timing diagrams. Only changes are stored.
import type { ElemType, Value } from './types.js';

export interface Signal {
  name: string;
  type: ElemType;
  points: [number, Value][]; // [time ms, value], strictly increasing time
}

export class Trace {
  signals = new Map<string, Signal>();
  start = 0;
  end = 0;

  add(name: string, type: ElemType) {
    if (!this.signals.has(name)) this.signals.set(name, { name, type, points: [] });
  }

  record(t: number, read: (name: string) => Value | undefined) {
    for (const s of this.signals.values()) {
      const v = read(s.name);
      if (v === undefined) continue;
      const last = s.points[s.points.length - 1];
      if (!last || last[1] !== v) s.points.push([t, v]);
    }
    this.end = t;
  }

  /** Value of a signal at time t (the last change at or before t). */
  valueAt(name: string, t: number): Value | undefined {
    const s = this.signals.get(name);
    if (!s) return undefined;
    let v: Value | undefined;
    for (const [pt, pv] of s.points) {
      if (pt > t) break;
      v = pv;
    }
    return v;
  }

  /** Drops history older than t, keeping the value that was current at t. */
  trimBefore(t: number) {
    for (const s of this.signals.values()) {
      let i = 0;
      while (i + 1 < s.points.length && s.points[i + 1][0] <= t) i++;
      if (i > 0) s.points.splice(0, i);
      if (s.points.length && s.points[0][0] < t) s.points[0] = [t, s.points[0][1]];
    }
    this.start = Math.max(this.start, t);
  }

  clear(t = 0) {
    for (const s of this.signals.values()) s.points = [];
    this.start = this.end = t;
  }

  toJSON() {
    return { start: this.start, end: this.end, signals: [...this.signals.values()] };
  }
}

export type TraceData = ReturnType<Trace['toJSON']>;
