// A hidden lesson that exercises every card, quiz and animation kind. Open /lesson/dev.sampler.
// It is not on the stage map; it exists so the lesson engine can be checked end to end.
import { ld, ramp, st } from './helpers';
import type { Stage } from './types';
import { dolStarter } from './diagrams';

const sealIn = ld()`
// Start pulls the motor in; its own contact holds it in
[START]   [STOP]  (MOTOR)
[MOTOR]  +.
`;

export const devStage: Stage = {
  id: 'dev',
  title: 'Developer sampler',
  desc: 'Every card kind, for checking the lesson engine.',
  hidden: true,
  substages: [
    {
      id: 'dev',
      title: 'Sampler',
      desc: 'Every card kind.',
      lessons: [
        {
          id: 'dev.sampler',
          title: 'Sampler of every card',
          cards: [
            {
              type: 'program',
              body: 'Star-delta.',
              plant: 'wiredStarDelta',
              src: ld([{ name: 'T1', type: 'TON' }])`
                [START]  [STOP]  [OL]  (MAIN)
                [MAIN]  +.

                [MAIN]  {TON T1 PT=T#3s}  (DELTA)
                .  .

                [MAIN]  [/T1.Q]  (STAR)

                [MAIN]  (LAMP_RUN)
              `,
              faults: true,
            },
            {
              type: 'program',
              body: 'Gate.',
              plant: 'wiredGate',
              src: ld()`
                [OPEN]  ---  [STOP]  [LS_OPEN]  [/K_CLOSE]  [OL]  (K_OPEN)
                [K_OPEN]  +.

                [CLOSE]  ---  [STOP]  [LS_CLOSED]  [/K_OPEN]  [BEAM]  [OL]  (K_CLOSE)
                [K_CLOSE]  +.

                [K_OPEN]  (BEACON)
                [K_CLOSE]  +.
              `,
              faults: true,
            },
            {
              type: 'program',
              body: 'Mixer.',
              plant: 'wiredMixer',
              src: ld()`
                [START]  ---  [STOP]  [ESTOP_OK]  [GUARD]  [OL]  (MOTOR)
                [MOTOR]  +.

                [MOTOR]  (LAMP_RUN)
              `,
              faults: true,
            },
            {
              type: 'program',
              body: 'A wired plant: the drawing is the plant.',
              plant: 'wiredStarter',
              src: ld()`
                [START]  [STOP]  [OL]  (MOTOR)
                [MOTOR] +.
                [AUX]  (LAMP_RUN)
                [/OL]  (LAMP_FAULT)
              `,
              show: ['START', 'STOP', 'OL', 'AUX', 'MOTOR'],
            },
            {
              type: 'program',
              body: 'The oven as a wired plant.',
              plant: 'wiredOven',
              src: ld()`
                [FAN_START]  [STOP]  [OL]  (FAN)
                [FAN] +.
                [FAN]  [HEAT_SEL]  (HEATER)
                [HEATER]  (LAMP_HEAT)
              `,
            },
            { type: 'schematic', body: 'A DOL starter you can operate.', diagram: dolStarter(), faults: true },
            {
              type: 'animation',
              body: 'The starter, step by step.',
              anim: {
                kind: 'schematic',
                diagram: dolStarter(),
                steps: [
                  { note: 'At rest.', hl: ['S1'] },
                  { ops: { S1: true }, note: 'S1 pressed: K1 pulls in.', hl: ['S1', 'K1'] },
                  { ops: { S1: false }, note: 'S1 released: 13-14 holds.', hl: ['K1'] },
                  { trip: { F2: true }, note: 'F2 trips.', hl: ['F2'] },
                ],
              },
            },
            {
              type: 'quiz',
              id: 'dev.pick',
              quiz: { kind: 'pick', question: 'Click the contact that keeps K1 in after S1 is released.', diagram: dolStarter(), sheets: ['ctl'], answer: ['K1hold'], explain: 'K1 13-14 in path 2.' },
            },
            {
              type: 'text',
              title: 'Text with code',
              body: 'A PLC runs a scan cycle forever. Inside one scan the program reads the process image, never the live terminals.\n\n```ladder\n[START]   [STOP]  (MOTOR)\n[MOTOR]  +.\n```\n\nThe same logic in ST:\n\n```st\nMOTOR := (START OR MOTOR) AND STOP;\n```',
            },
            { type: 'tip', body: 'Remember: a NC contact on a NC-wired stop button reads TRUE while everything is healthy.' },
            { type: 'caution', body: 'Never rely on software alone for an emergency stop.' },
            {
              type: 'animation',
              body: 'Watch one scan of a motor starter.',
              anim: {
                kind: 'scan',
                inputs: ['START', 'STOP'],
                outputs: ['MOTOR'],
                steps: [
                  { phase: 'idle', field: { START: false, STOP: true, MOTOR: false }, image: { START: false, STOP: true, MOTOR: false }, note: 'Nothing pressed yet: field and image agree.' },
                  { phase: 'idle', field: { START: true, STOP: true, MOTOR: false }, image: { START: false, STOP: true, MOTOR: false }, hl: ['START'], note: 'The operator presses Start in the middle of a scan. The image still says FALSE.' },
                  { phase: 'read', field: { START: true, STOP: true, MOTOR: false }, image: { START: true, STOP: true, MOTOR: false }, hl: ['START'], note: 'Read: the input terminals are copied into the input image.' },
                  { phase: 'execute', field: { START: true, STOP: true, MOTOR: false }, image: { START: true, STOP: true, MOTOR: true }, program: 'MOTOR := (START OR MOTOR) AND STOP;', hl: ['MOTOR'], note: 'Execute: the program solves against the image.', calc: '(TRUE OR FALSE) AND TRUE = TRUE' },
                  { phase: 'write', field: { START: true, STOP: true, MOTOR: true }, image: { START: true, STOP: true, MOTOR: true }, hl: ['MOTOR'], note: 'Write: the output image goes to the terminals. The contactor pulls in.' },
                ],
              },
            },
            {
              type: 'animation',
              body: 'A relay hold-in circuit.',
              anim: {
                kind: 'ladder',
                schematic: true,
                src: { text: '[START]   [STOP]  (K1)\n[K1]  +.' },
                io: [
                  { name: 'START', dir: 'in' },
                  { name: 'STOP', dir: 'in' },
                  { name: 'K1', dir: 'out' },
                ],
                steps: [
                  { set: { STOP: true }, note: 'At rest the stop button closes the circuit but Start is open, so K1 is off.' },
                  { set: { START: true }, note: 'Press Start: current reaches the coil and K1 pulls in.' },
                  { set: { START: false }, note: 'Release Start: K1 holds itself through its own contact.' },
                  { set: { STOP: false }, note: 'Press Stop: the circuit opens and K1 drops out.' },
                ],
              },
            },
            {
              type: 'animation',
              anim: {
                kind: 'ladder',
                src: sealIn.lang === 'ladder' ? { text: sealIn.text } : { text: '' },
                steps: [
                  { set: { STOP: true }, note: 'The same circuit as a rung. Power flow is drawn green.' },
                  { set: { START: true }, note: 'Start TRUE: power reaches MOTOR.' },
                  { set: { START: false }, note: 'The MOTOR contact holds the rung.' },
                ],
              },
            },
            {
              type: 'animation',
              body: 'A TON delays the rising edge.',
              anim: {
                kind: 'timing',
                duration: 4000,
                signals: [
                  { name: 'IN', points: [[0, false], [500, true], [3200, false]] },
                  { name: 'Q', points: [[0, false], [2500, true], [3200, false]] },
                  { name: 'ET', type: 'TIME', points: [[0, 0], ...ramp(500, 0, 2500, 2000), [3200, 0]] },
                ],
                steps: [
                  { upTo: 500, mark: { at: 500, label: 'IN rises' }, note: 'IN goes TRUE and the timer starts counting.' },
                  { upTo: 2500, mark: { at: 2500, label: 'ET = PT' }, note: 'After PT = 2 s, Q goes TRUE.', calc: '500 ms + 2000 ms = 2500 ms' },
                  { upTo: 4000, mark: { at: 3200, label: 'IN falls' }, note: 'IN falls: Q and ET reset at once.' },
                ],
              },
            },
            {
              type: 'animation',
              body: 'A PNP sensor on a sinking card.',
              anim: {
                kind: 'wiring',
                sensor: 'PNP',
                card: 'sinking',
                steps: [
                  { on: false, hl: 'none', note: 'No target: the output is open.' },
                  { on: true, hl: 'path', note: 'Target present: current flows from +24 V through the sensor into the input and back to 0 V.' },
                  { on: true, hl: 'led', note: 'The input LED lights.' },
                ],
              },
            },
            {
              type: 'animation',
              body: 'A 4–20 mA level loop.',
              anim: {
                kind: 'loop',
                steps: [
                  { level: 0, note: 'Empty tank: 4 mA.', calc: '4 + 16 × 0 = 4 mA' },
                  { level: 50, note: 'Half full: 12 mA.', calc: '4 + 16 × 0.5 = 12 mA' },
                  { level: 100, note: 'Full: 20 mA.' },
                  { level: 'break', note: 'Wire cut: 0 mA, outside the live range, so the PLC knows.' },
                ],
              },
            },
            {
              type: 'animation',
              body: 'A scaling line with a wrong one beside it.',
              anim: {
                kind: 'scale',
                x: { label: 'raw counts', min: 0, max: 30000, ticks: [0, 5530, 27648] },
                y: { label: 'level', min: -30, max: 130, unit: '%' },
                lines: [
                  { id: 'bad', label: '0 counts = 0 %', from: [0, 0], to: [27648, 100], tone: 'bad' },
                  { id: 'ok', label: '5530 counts = 0 %', from: [5530, 0], to: [27648, 100] },
                ],
                bands: [{ from: 0, to: 5253, label: 'fault' }],
                steps: [
                  { x: 14377, note: 'The same raw value on both lines.' },
                  { x: 0, lines: ['ok'], note: 'Cut cable.' },
                ],
              },
            },
            {
              type: 'animation',
              body: 'Registers bit by bit.',
              anim: {
                kind: 'register',
                regs: [
                  { name: 'count', bits: 16, signed: true },
                  { name: '%IB0', bits: 8, labels: ['%IX0.0\nSTART', '%IX0.1\nSTOP', '', '', '', '', '', ''] },
                ],
                steps: [
                  { values: { count: 32767, '%IB0': 2 }, note: 'The largest INT.' },
                  { values: { count: 32768, '%IB0': 3 }, hl: { count: [15] }, note: 'One more wraps to −32768.' },
                ],
              },
            },
            { type: 'program', body: 'Run the seal-in and press Start and Stop on the drawing.', plant: 'motorStarter', src: sealIn, editable: true },
            { type: 'program', body: 'The tank in ST.', plant: 'tank', src: st`PUMP := LS_HIGH AND AUTO;` },
            {
              type: 'quiz',
              id: 'dev.q1',
              quiz: { kind: 'mcq', question: 'What happens when Start is released?', src: sealIn, options: ['The motor stops', 'The motor keeps running'], answer: 1, explain: 'The MOTOR contact holds the rung.' },
            },
            { type: 'quiz', id: 'dev.q2', quiz: { kind: 'fill', question: 'Complete the hold-in.', template: 'MOTOR := (START OR ___) AND STOP;', answers: ['MOTOR'], explain: 'The output feeds back.' } },
            { type: 'quiz', id: 'dev.q3', quiz: { kind: 'order', question: 'Order the scan phases.', lines: ['Read inputs', 'Execute program', 'Write outputs'], explain: 'Read, execute, write.' } },
            {
              type: 'quiz',
              id: 'dev.q4',
              quiz: {
                kind: 'predict',
                question: 'Predict the motor at each moment.',
                plant: 'motorStarter',
                src: sealIn,
                steps: [
                  { at: 0, set: { START: true }, note: 'Start pressed' },
                  { at: 200, set: { START: false }, note: 'Start released' },
                  { at: 600, set: { STOP: true }, note: 'Stop pressed' },
                  { at: 800, set: { STOP: false }, note: 'Stop released' },
                ],
                ask: [
                  { key: 'MOTOR', at: 400, label: 'MOTOR after Start is released' },
                  { key: 'MOTOR', at: 700, label: 'MOTOR while Stop is held' },
                  { key: 'MOTOR', at: 1000, label: 'MOTOR after Stop is released' },
                  { key: 'speed', at: 400, label: 'Motor speed at 0.4 s (rpm)', tol: 60 },
                ],
                show: ['START', 'STOP', 'MOTOR'],
                explain: 'The seal-in holds until Stop breaks it, and nothing re-starts it afterwards.',
              },
            },
            {
              type: 'exercise',
              id: 'dev.ex1',
              exercise: {
                task: 'Make the motor keep running after Start is released, and stop when Stop is pressed.',
                plant: 'motorStarter',
                starter: ld()`[START]  (MOTOR)`,
                solution: sealIn,
                hint: 'Put a MOTOR contact in parallel with START.',
                scenarios: [
                  {
                    name: 'Start, release, stop',
                    steps: [
                      { at: 0, set: { START: true } },
                      { at: 100, set: { START: false } },
                      { at: 300, expect: { MOTOR: true }, note: 'Start released: the motor must keep running' },
                      { at: 500, set: { STOP: true } },
                      { at: 600, expect: { MOTOR: false }, note: 'Stop pressed: the motor must drop out' },
                    ],
                  },
                  { name: 'Stop wins', hidden: true, steps: [{ at: 0, set: { START: true, STOP: true } }, { at: 100, expect: { MOTOR: false }, hold: 300 }] },
                ],
              },
            },
            {
              type: 'exercise',
              id: 'dev.ex2',
              exercise: {
                task: 'In AUTO, start the pump when the high float trips and keep it running until the low float uncovers.',
                plant: 'tank',
                starter: st`PUMP := LS_HIGH AND AUTO;`,
                solution: st`
                  IF AUTO AND LS_HIGH THEN
                    PUMP := TRUE;
                  END_IF;
                  IF NOT AUTO OR NOT LS_LOW THEN
                    PUMP := FALSE;
                  END_IF;
                `,
                hint: 'Set the pump on one condition, reset it on another.',
                requires: [{ pattern: '\\bIF\\b', message: 'Use IF statements for the set and reset conditions.' }],
                scenarios: [
                  {
                    name: 'Pump down from high to low',
                    steps: [
                      { at: 0, set: { level: 95 } },
                      { at: 0, expect: { PUMP: true }, within: 50, note: 'High float tripped: the pump must start' },
                      { at: 2000, expect: { PUMP: true }, note: 'Below the high float: the pump must keep going' },
                      { at: 14000, expect: { PUMP: false }, within: 1000, note: 'Low float uncovered: the pump must stop' },
                    ],
                  },
                ],
              },
            },
          ],
        },
      ],
    },
  ],
};
