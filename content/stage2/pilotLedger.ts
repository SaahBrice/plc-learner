import type { Lesson } from '../types';

// In teaching order, one row per card. The opening set comes from Stage 1.
// After > are concepts demonstrated on this card, never just named in a quiz.
export const palette = {
  cells: 'selectCell placeContact placeCoil bindTag clearCell liveColour run pause singleScan restart',
  paths: 'wireTool addRow leftJoin rightJoin columns',
  sample: 'fieldColumn copyColumn',
  inverse: 'invertTool',
  break: 'injectBreak',
  rungs: 'insertRung removeRung moveRung commentRung undo redo',
} as const;
export type Palette = keyof typeof palette | string[];
export function actions(level: Palette) {
  if(Array.isArray(level)) return level;
  const keys = Object.keys(palette) as (keyof typeof palette)[];
  return keys.slice(0, keys.indexOf(level) + 1).flatMap((k) => palette[k].split(' '));
}
export const pilotPlan = [
  // 1A. A demonstration in the actual editor before independent work.
  [
    'S1 H1 ladder>selectCell placeContact placeCoil bindTag clearCell',
    'scan test assignment>liveColour run pause singleScan restart',
    'liveColour',
    'bindTag singleScan',
  ],
  [
    'branch selectCell>wireTool columns',
    'wireTool branch>addRow leftJoin rightJoin',
    'leftJoin rightJoin',
    'addRow columns',
  ],
  [
    'branch series>service',
    'service rightJoin>submit scenarios restore hint solution',
    'service',
    'liveColour',
    'series',
  ],
  // 1B. A scan and a shared permission.
  ['image singleScan>fieldColumn copyColumn', 'copyColumn', 'copyColumn', 'service copyColumn'],
  ['service branch>permission', 'permission', 'permission scenarios', 'copyColumn', 'rightJoin', 'service'],
  // 1C. A metal contact, a test, and the broken lead.
  ['NC PB3', 'PB3 NC>healthySignal', 'healthySignal', 'healthySignal copyColumn'],
  ['healthySignal test>invertTool', 'invertTool', 'invertTool', 'invertTool'],
  ['healthySignal>injectBreak', 'injectBreak', 'injectBreak scenarios', 'healthySignal', 'copyColumn', 'service'],
  // 1D. Order, duplicate writes, mode selection and project.
  [
    'assignment image>insertRung removeRung moveRung commentRung undo redo',
    'moveRung>previousValue',
    'previousValue',
    'previousValue',
  ],
  ['assignment>doubleWrite', 'doubleWrite', 'doubleWrite', 'doubleWrite'],
  [
    'jog holding OL AUX>modeSelect feedbackLamp faultLamp startTag stopTag motorTag',
    'modeSelect',
    'modeSelect',
    'modeSelect feedbackLamp',
  ],
  [
    'doubleWrite modeSelect',
    'modeSelect',
    'modeSelect doubleWrite feedbackLamp',
    'doubleWrite',
    'invertTool',
    'previousValue',
  ],
];
export function pilotRows(n: number): NonNullable<Lesson['concepts']> {
  return pilotPlan[n - 1].map((row) => {
    const [prior, fresh = ''] = row.split('>');
    return { needs: prior.split(' '), introduces: fresh.split(' ').filter(Boolean) };
  });
}
