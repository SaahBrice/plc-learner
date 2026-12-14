import { bench } from './bench';
// Stage 1 Foundations: one file per substage, registered here in course order.
import type { Stage } from '../types';
import { s1_1 } from './s1_1';
import { s1_2 } from './s1_2';
import { s1_3 } from './s1_3';
import { s1_4 } from './s1_4';
import { s1_5 } from './s1_5';
import { s1_6 } from './s1_6';

export const stage1: Stage = {
  id: 's1',
  title: 'Stage 1 · Foundations',
  desc: 'What a PLC is, the field devices it talks to, and the relay logic that ladder grew out of.',
  substages: [bench, s1_1, s1_2, s1_3, s1_4, s1_5, s1_6],
};
