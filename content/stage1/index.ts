import { bench } from './bench';
// Stage 1 Foundations: one file per substage, registered here in course order.
import type { Stage } from '../types';
import {route} from './route';

export const stage1: Stage = {
  id: 's1',
  title: 'Stage 1 · Foundations',
  desc: 'What a PLC is, the field devices it talks to, and the relay logic that ladder grew out of.',
  substages: [bench,...route()],
};
