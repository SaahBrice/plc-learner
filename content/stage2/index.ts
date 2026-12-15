import {groupLessons} from './route';
import {units} from './units';
import { pilot } from './pilot';
// Stage 2 Ladder and electrical drawings: one file per substage, registered here in course order.
import type { Stage } from '../types';
import { s2_1 } from './s2_1';
import { s2_2 } from './s2_2';
import { s2_3 } from './s2_3';
import { s2_4 } from './s2_4';
import { s2_5 } from './s2_5';
import { s2_6 } from './s2_6';
import { s2_7 } from './s2_7';
import { s2_8 } from './s2_8';
import { s2_9 } from './s2_9';
import { s2_10 } from './s2_10';

export const stage2: Stage = {
  id: 's2',
  title: 'Stage 2 · Ladder and electrical drawings',
  desc: 'Read electrical drawings fluently, then turn every classic relay circuit into ladder: latches, edges, timers, counters, interlocks, E-stop and fault-finding.',
  substages: [...pilot,...groupLessons(units),...[s2_1, s2_2, s2_3, s2_4, s2_5, s2_6, s2_7, s2_8, s2_9, s2_10].map(s=>({...s,lessons:s.lessons.filter(l=>!units.some(u=>u.id===l.id))})).filter(s=>s.lessons.length)],
};
