// Stage 2.8: E-stop and fail-safe. Why the E-stop acts in copper (a stuck output), why the PLC must still
// read it (restart on release), reset after E-stop and after power-up, the closed-circuit principle,
// wire breaks, the limits of a standard PLC, and a fail-safe bug hunt.
import { mixerDrawing } from '../../plants/wiredMixer';
import { ld } from '../helpers';
import type { Substage } from '../types';

const trustCopper = ld()`
// The E-stop is in the coil circuit, so the program "does not need it"
[START]  [STOP]  [GUARD]  [OL]  (MOTOR)
[MOTOR]  +.

[MOTOR]  (LAMP_RUN)
`;

const RESET_VARS = [
  { name: 'RESET_REQ', type: 'BOOL' },
  { name: 'INIT', type: 'BOOL' },
];

const resetLogic = ld(RESET_VARS)`
// First scan after power-up: a reset is required
[/INIT]  (S RESET_REQ)

[/INIT]  (S INIT)

// The E-stop requires a reset
[/ESTOP_OK]  (S RESET_REQ)

// Reset, only once the E-stop is released
[RESET]  [ESTOP_OK]  (R RESET_REQ)

// Run: Stop, E-stop, lid, overload, and no reset pending
[START]  [STOP]  [ESTOP_OK]  [GUARD]  [OL]  [/RESET_REQ]  (MOTOR)
[MOTOR]  +.

[MOTOR]  (LAMP_RUN)

// Reset lamp: a reset is needed, and possible now
[RESET_REQ]  [ESTOP_OK]  (LAMP_RESET)
`;

const buggy = ld(RESET_VARS)`
// The E-stop requires a reset
[/ESTOP_OK]  (S RESET_REQ)

// Reset, once the E-stop is released
[RESET]  [ESTOP_OK]  (R RESET_REQ)

// Run (the lid and the overload are in the coil circuit anyway)
[START]  [STOP]  [ESTOP_OK]  [/RESET_REQ]  (MOTOR)
[MOTOR]  +.

[MOTOR]  (LAMP_RUN)

[RESET_REQ]  [ESTOP_OK]  (LAMP_RESET)
`;

export const s2_8: Substage = {
  id: 's2.8',
  title: 'E-stop and fail-safe design',
  desc: 'Why the emergency stop acts in copper and not only in the program, why the program must still read it, reset after an E-stop and after power-up, the closed-circuit principle, wire breaks, the limits of a standard PLC, and a fail-safe bug hunt.',
  lessons: [
    {
      id: 's2.8.1',
      title: 'The E-stop is not just an input',
      cards: [
        {
          type: 'text',
          title: 'An output that would not switch off',
          body: `Output cards switch their 24 V with transistors, and transistors fail. The usual way they fail is **short**: the switch is stuck closed, and the terminal delivers 24 V whatever the program writes. The status LED, which shows what the program commands, goes dark, while the contactor stays in. A lightning surge, a shorted coil wire, or plain old age can do it.

Picture that on the sauce mixer. The agitator runs, an operator presses Stop, the program writes MOTOR := FALSE, the output LED goes out, and the paddle keeps turning in an open vessel. Nothing in the program can help, because the program is not the problem: it is doing exactly the right thing, and its decision simply does not reach the machine.

Try it below. Start the agitator, tick **Output %QX0.0 failed on**, and press **S2**, the Stop button. Then press the red mushroom **S0**, the E-stop.`,
        },
        {
          type: 'program',
          body: 'The mixer with a failed output. Watch the MOTOR output LED on the drawing, and the agitator in 3D. What finally stops it?',
          plant: 'wiredMixer',
          src: trustCopper,
          show: ['START', 'STOP', 'ESTOP_OK', 'MOTOR', 'M1'],
          faults: true,
        },
        {
          type: 'quiz',
          id: 's2.8.1.q1',
          quiz: {
            kind: 'predict',
            question: 'The agitator is running when %QX0.0 fails short at 0.4 s. Stop is pressed at 0.5 s; the E-stop S0 at 0.8 s. Predict.',
            plant: 'wiredMixer',
            src: trustCopper,
            steps: [
              { at: 0, set: { START: true }, note: 'Start' },
              { at: 200, set: { START: false } },
              { at: 400, fault: { stuck: true }, note: 'output fails short' },
              { at: 500, set: { STOP: true }, note: 'Stop' },
              { at: 800, set: { STOP: false, S0: true }, note: 'E-stop' },
            ],
            ask: [
              { key: 'MOTOR', at: 700, label: 'MOTOR (what the program writes) at 0.7 s' },
              { key: 'M1', at: 700, label: 'Agitator turning at 0.7 s' },
              { key: 'M1', at: 1000, label: 'Agitator turning at 1.0 s, E-stop pressed' },
            ],
            show: ['STOP', 'ESTOP_OK', 'MOTOR', 'M1'],
            explain: 'Stop works in the program: MOTOR is written FALSE. But the failed transistor keeps the terminal at 24 V, so K1 stays in and the agitator keeps turning. The E-stop works anyway, because its contact S0 21-22 is wired in series with K1\'s coil, after the output terminal. It cuts the coil current in copper, whatever the PLC does.',
          },
        },
        {
          type: 'text',
          title: 'Why the E-stop acts in copper',
          body: `An **emergency stop** is the last thing a person reaches for when something is going wrong. It must work when everything else has failed, and "everything else" includes the PLC. A standard PLC is not built or certified for safety: its program can contain mistakes, someone can edit it online, its CPU can freeze with outputs on, and its output transistors can fail short, as you just saw.

So the E-stop acts **directly on the energy** that drives the hazard. On this mixer, a second contact block of S0, terminals 21-22, sits in series with K1's coil, after the PLC output. Pressing the mushroom opens the coil circuit physically. The lid switch B1 has a second contact in the same path, 23-24, so lifting the lid also stops the agitator in copper. On larger machines these contacts feed a **safety relay** that watches both channels and switches the contactors itself, but the principle is identical: the safety function does not depend on the standard PLC.

Two more rules come from the standards for emergency stops (ISO 13850 and EN 60204-1). The E-stop **latches**: once pressed, the mushroom stays down until somebody twists or pulls it out, so the stop cannot end because a hand slipped. And **releasing it must not restart anything**. A machine starts again only after a deliberate reset and a new start command.`,
        },
        {
          type: 'quiz',
          id: 's2.8.1.q2',
          quiz: {
            kind: 'pick',
            question: 'On the mixer\'s I/O drawing, click every contact that stops the agitator even if %QX0.0 has failed on.',
            diagram: mixerDrawing(),
            sheets: ['io'],
            state: { ops: { B1: true } },
            answer: ['S0b', 'B1b'],
            explain: 'S0 21-22 and B1 23-24 sit between the output terminal and K1\'s coil, so they interrupt the coil current whatever the output does. Every other contact on the sheet only feeds an input: it informs the program, and the program can only ask the output to switch off. Stop S2 is one of those, which is exactly why a stuck output defeats it.',
          },
        },
        {
          type: 'text',
          title: 'Why the program must still read it',
          body: `If the copper stops the agitator, why does S0 have a second contact, 11-12, wired to the PLC as **ESTOP_OK**? A colleague thought it was not needed and left [ESTOP_OK] out of the run rung: "the E-stop is hardwired, the program does not need to know". Run that thought forward.

The E-stop is pressed. K1 drops out in copper, the agitator stops. But the program saw nothing: START, STOP, GUARD and OL are unchanged, so the seal-in rung keeps MOTOR TRUE, and the output keeps commanding K1. The only thing between that command and the coil is the mushroom. Now somebody twists the mushroom out to release it, and the contact closes: K1 pulls in and the agitator starts, with a hand possibly still in the vessel. That is precisely the **unexpected restart** that the E-stop rules forbid.

So the program reads the E-stop for three reasons. It drops its own run command, so the release restarts nothing. It can **demand a reset**, a deliberate act, before anything can start. And it can tell the operator what happened: the blue reset lamp, an HMI message, a log entry.`,
        },
        {
          type: 'quiz',
          id: 's2.8.1.q3',
          quiz: {
            kind: 'predict',
            question: 'The colleague\'s program, without ESTOP_OK. The agitator runs; the E-stop is pressed at 0.5 s and released at 1.0 s. Predict.',
            plant: 'wiredMixer',
            src: trustCopper,
            steps: [
              { at: 0, set: { START: true }, note: 'Start' },
              { at: 200, set: { START: false } },
              { at: 500, set: { S0: true }, note: 'E-stop pressed' },
              { at: 1000, set: { S0: false }, note: 'E-stop released' },
            ],
            ask: [
              { key: 'M1', at: 800, label: 'Agitator at 0.8 s' },
              { key: 'MOTOR', at: 800, label: 'MOTOR at 0.8 s' },
              { key: 'M1', at: 1300, label: 'Agitator at 1.3 s, after the release' },
            ],
            show: ['ESTOP_OK', 'MOTOR', 'M1'],
            explain: 'While the E-stop is pressed the copper holds K1 out, but the program still commands MOTOR, because nothing in its rung changed. On release the coil circuit closes, and the agitator starts by itself. The E-stop worked as a stop and failed as a safety function.',
          },
        },
        {
          type: 'text',
          title: 'Reset: after an E-stop, and after power-up',
          body: `The program keeps a bit, **RESET_REQ**, meaning "a deliberate reset is needed before anything may start". The E-stop sets it. The Reset button clears it, but only once the E-stop has been released: a reset while the mushroom is still down would be meaningless. The run rung refuses to start while it is set.

\`\`\`ladder
[/ESTOP_OK]  (S RESET_REQ)

[RESET]  [ESTOP_OK]  (R RESET_REQ)
\`\`\`

Most machines also demand a reset **after power-up**: the plant may have changed while it was off, and somebody should look before it runs. That needs to know "is this the first scan?", and there is a neat pattern for it built from one bit that starts FALSE, like every non-retentive bit at power-up:

\`\`\`ladder
[/INIT]  (S RESET_REQ)

[/INIT]  (S INIT)
\`\`\`

In the first scan INIT is FALSE, so both rungs conduct: the reset requirement is set, and then INIT itself. From the second scan on, INIT is TRUE and both rungs are dead until the next power-up. The order matters once more: the rung that uses [/INIT] must come before the rung that sets it. Many PLCs also offer a system "first scan" bit, but this pattern works on all of them.

Finally the blue lamp: lit while a reset is needed **and possible**, that is, with the E-stop released. An operator who sees it knows exactly what to do.`,
        },
        {
          type: 'exercise',
          id: 's2.8.1.ex1',
          exercise: {
            task: `Give the sauce mixer a proper E-stop and reset behaviour:

- **S1** starts the agitator, **S2** stops it, Stop wins. It runs only with the E-stop released (**ESTOP_OK**), the lid closed (**GUARD**) and the overload healthy (**OL**)
- pressing the **E-stop** stops it, and **releasing** the E-stop must not restart it
- after an E-stop, and also **after power-up**, nothing can start until **S3 Reset** has been pressed. Reset has no effect while the E-stop is still pressed
- **LAMP_RESET** is lit while a reset is needed and the E-stop is released
- **LAMP_RUN** is lit while the agitator is commanded on`,
            plant: 'wiredMixer',
            starter: trustCopper,
            solution: resetLogic,
            hint: 'A bit RESET_REQ, set by [/ESTOP_OK] and by the first-scan pattern ([/INIT] (S RESET_REQ), then [/INIT] (S INIT)), reset by [RESET] [ESTOP_OK]. The run rung gets [ESTOP_OK] and [/RESET_REQ]. The lamp is [RESET_REQ] [ESTOP_OK].',
            show: ['START', 'ESTOP_OK', 'RESET', 'RESET_REQ', 'MOTOR', 'M1', 'LAMP_RESET'],
            scenarios: [
              {
                name: 'Power-up needs a reset',
                steps: [
                  { at: 0, set: { START: true } },
                  { at: 200, set: { START: false } },
                  { at: 50, expect: { MOTOR: false, LAMP_RESET: true }, hold: 300, note: 'Start refused, blue lamp lit' },
                  { at: 400, set: { RESET: true } },
                  { at: 600, set: { RESET: false } },
                  { at: 700, expect: { LAMP_RESET: false, MOTOR: false }, note: 'Reset clears the lamp and starts nothing' },
                  { at: 800, set: { START: true } },
                  { at: 1000, set: { START: false } },
                  { at: 1100, expect: { MOTOR: true, M1: true, LAMP_RUN: true } },
                ],
              },
              {
                name: 'E-stop, release, reset, start',
                steps: [
                  { at: 0, set: { RESET: true } },
                  { at: 200, set: { RESET: false } },
                  { at: 300, set: { START: true } },
                  { at: 500, set: { START: false } },
                  { at: 600, expect: { M1: true } },
                  { at: 1000, set: { S0: true } },
                  { at: 1100, expect: { MOTOR: false, M1: false, LAMP_RESET: false }, note: 'E-stop: stopped; no reset possible yet' },
                  { at: 1200, set: { RESET: true } },
                  { at: 1400, set: { RESET: false } },
                  { at: 1500, set: { S0: false } },
                  { at: 1600, expect: { MOTOR: false, M1: false, LAMP_RESET: true }, hold: 500, note: 'Released: no restart, and the early Reset did not count' },
                  { at: 2200, set: { START: true } },
                  { at: 2400, set: { START: false } },
                  { at: 2300, expect: { MOTOR: false }, hold: 300, note: 'Start refused before the reset' },
                  { at: 2700, set: { RESET: true } },
                  { at: 2900, set: { RESET: false } },
                  { at: 3000, set: { START: true } },
                  { at: 3200, set: { START: false } },
                  { at: 3300, expect: { M1: true, LAMP_RESET: false } },
                ],
              },
              {
                name: 'Lid and overload',
                steps: [
                  { at: 0, set: { RESET: true } },
                  { at: 200, set: { RESET: false } },
                  { at: 300, set: { START: true } },
                  { at: 500, set: { START: false } },
                  { at: 700, set: { B1: false } },
                  { at: 800, expect: { MOTOR: false, M1: false } },
                  { at: 900, set: { B1: true } },
                  { at: 1000, expect: { MOTOR: false }, hold: 400, note: 'Lid closed again: no restart' },
                  { at: 1500, set: { START: true } },
                  { at: 1700, set: { START: false } },
                  { at: 2000, fault: { trip: true } },
                  { at: 2100, expect: { MOTOR: false } },
                ],
              },
            ],
          },
        },
      ],
    },
    {
      id: 's2.8.2',
      title: 'Fail-safe by design',
      cards: [
        {
          type: 'text',
          title: 'Healthy means current flows',
          body: `Look back at every input that can stop something in this course: Stop, the overload contact, the E-stop, the lid switch, the gate's limit switches and its photo-eye. They are all wired so that **TRUE means healthy**, and the signal that says "stop" is the **absence** of 24 V. German engineers call this the Ruhestromprinzip, the closed-circuit principle, and the British "fail-safe wiring". You met its first instance in 1.2 with the Stop button.

The reason is about what fails. The likely failures of a signal are a broken wire, a loose terminal, a burnt fuse, a dirty contact, or the loss of the 24 V supply itself. Every one of them **removes** voltage. Wire a stopping signal so that losing voltage means "stop", and all those failures stop the machine instead of silently disabling the stop. The same thinking applies to outputs: a contactor is energised to run and drops out to stop, so a lost supply or a broken coil wire stops the motor too.

In the program, the principle becomes a habit: a permission is a normally open contact on a signal that is TRUE when it is safe, [ESTOP_OK], [GUARD], [OL]. If you catch yourself writing [/SOMETHING] to permit a hazardous movement, stop and check how that input is wired.`,
        },
        {
          type: 'quiz',
          id: 's2.8.2.q1',
          quiz: {
            kind: 'pick',
            question: 'The mixer is healthy and at rest, with the lid closed. Click every PLC input whose status LED is lit.',
            diagram: mixerDrawing(),
            sheets: ['io'],
            state: { ops: { B1: true } },
            answer: ['I_ESTOP_OK', 'I_GUARD', 'I_STOP', 'I_OL'],
            explain: 'E-stop, lid, Stop and overload all report "healthy" with 24 V, so their LEDs are lit at rest. Start and Reset are requests, wired normally open: they are dark until pressed. A technician who knows this pattern sees at a glance from the LED row whether the safety chain is complete.',
          },
        },
        {
          type: 'quiz',
          id: 's2.8.2.q2',
          quiz: {
            kind: 'mcq',
            question: 'On the mixer, which single broken wire to a PLC input could make the agitator run when it should not?',
            options: [
              'None: each one either stops the agitator or prevents a start',
              'The wire to START',
              'The wire to the lid switch input GUARD',
              'The wire to the E-stop input ESTOP_OK',
            ],
            answer: 0,
            explain: 'A broken wire reads FALSE. For START and RESET, FALSE means "not pressed": you cannot start or reset, which is annoying but safe. For STOP, ESTOP_OK, GUARD and OL, FALSE means "stop": the agitator stops and cannot start. That is the whole point of the closed-circuit principle: the wiring has been arranged so that the common failure is always on the safe side.',
          },
        },
        {
          type: 'quiz',
          id: 's2.8.2.q3',
          quiz: {
            kind: 'predict',
            question: 'Your 2.8.1 program. The agitator runs; at 0.8 s the wire to %IX0.0 (ESTOP_OK) breaks. The E-stop itself is not touched. At 1.2 s somebody presses Reset. Predict.',
            plant: 'wiredMixer',
            src: resetLogic,
            steps: [
              { at: 0, set: { RESET: true } },
              { at: 200, set: { RESET: false } },
              { at: 300, set: { START: true } },
              { at: 500, set: { START: false } },
              { at: 800, fault: { 'break:ESTOP_OK': true }, note: 'wire to %IX0.0 breaks' },
              { at: 1200, set: { RESET: true }, note: 'Reset' },
              { at: 1400, set: { RESET: false } },
            ],
            ask: [
              { key: 'M1', at: 1000, label: 'Agitator at 1.0 s' },
              { key: 'LAMP_RESET', at: 1000, label: 'Reset lamp at 1.0 s' },
              { key: 'MOTOR', at: 1600, label: 'MOTOR after the Reset' },
            ],
            show: ['ESTOP_OK', 'RESET_REQ', 'MOTOR', 'M1', 'LAMP_RESET'],
            explain: 'To the program, a broken wire looks exactly like a pressed E-stop: ESTOP_OK FALSE. The agitator stops, a reset is required, and the reset lamp stays dark because a reset is not possible while the E-stop "is pressed". Reset does nothing. The machine stays down until the wire is repaired: the failure is loud, and on the safe side.',
          },
        },
        {
          type: 'text',
          title: 'Where this course stops, and safety engineering begins',
          body: `Be clear about what you have built. The hardwired E-stop and lid contacts, the closed-circuit wiring and the reset logic are good practice, and they are how many small machines are built. But proper machine safety is an engineering discipline with its own standards, ISO 13849 and IEC 62061, and its own vocabulary: required **performance levels** (PL a to e), **categories**, safety integrity levels.

One idea from that world you can already understand: **redundancy with monitoring**. The mixer's E-stop has two contact blocks, two channels. A **safety relay** wired to both checks continuously that they agree; if one channel opens and the other does not, it is a discrepancy, exactly like MOTOR against AUX in 2.5.1, and the safety relay refuses to reset until the fault is found. One welded contact can no longer hide. A **safety PLC** does the same in software, with two processors that check each other and certified function blocks.

What a standard PLC must never be is the only thing between a person and a hazard. It may read the safety devices, report them, and coordinate the machine around them, as yours now does. Stage 4 comes back to safety relays and two-channel wiring on a real machine project.`,
        },
        {
          type: 'exercise',
          id: 's2.8.2.ex1',
          exercise: {
            task: `A contractor delivered this program for a second mixer. It passed a quick test: Start, Stop, E-stop all seemed to work. It contains **three fail-safe bugs**. Find and fix them, so that:

- nothing can start after **power-up** until **S3 Reset** has been pressed
- lifting the **lid** stops the agitator, and closing it again does **not** restart it
- an **overload** trip stops the agitator, and it does not restart by itself after the overload resets
- everything else behaves as in your 2.8.1 solution: Stop, E-stop and reset, both lamps

Read the comments in the program critically: one of them is the reason for two of the bugs.

Tip: for each bug, write down the sequence of events that exposes it before you change anything.`,
            plant: 'wiredMixer',
            starter: buggy,
            solution: resetLogic,
            hint: 'Bug 1: the first-scan reset requirement is missing (the [/INIT] pattern). Bug 2: [GUARD] is missing from the run rung. B1 23-24 stops K1 in copper, but the program keeps commanding MOTOR, so closing the lid restarts the agitator: the 2.8.1 E-stop trap again. Bug 3: [OL] is missing, and the comment is wrong: the overload contact F2 95-96 only feeds an input; it is not in K1\'s coil circuit.',
            show: ['START', 'ESTOP_OK', 'RESET', 'OL', 'RESET_REQ', 'MOTOR', 'M1'],
            scenarios: [
              {
                name: 'Power-up',
                steps: [
                  { at: 0, set: { START: true } },
                  { at: 200, set: { START: false } },
                  { at: 50, expect: { MOTOR: false, LAMP_RESET: true }, hold: 300, note: 'No start without a reset after power-up' },
                ],
              },
              {
                name: 'Lid lifted while mixing',
                steps: [
                  { at: 0, set: { RESET: true } },
                  { at: 200, set: { RESET: false } },
                  { at: 300, set: { START: true } },
                  { at: 500, set: { START: false } },
                  { at: 600, expect: { M1: true } },
                  { at: 800, set: { B1: false }, note: 'lid lifted' },
                  { at: 900, expect: { M1: false } },
                  { at: 1200, set: { B1: true }, note: 'lid closed' },
                  { at: 1300, expect: { MOTOR: false, M1: false }, hold: 600, note: 'Closing the lid restarts nothing' },
                ],
              },
              {
                name: 'E-stop',
                hidden: true,
                steps: [
                  { at: 0, set: { RESET: true } },
                  { at: 200, set: { RESET: false } },
                  { at: 300, set: { START: true } },
                  { at: 500, set: { START: false } },
                  { at: 800, set: { S0: true } },
                  { at: 1000, set: { RESET: true } },
                  { at: 1200, set: { RESET: false } },
                  { at: 1400, set: { S0: false } },
                  { at: 1500, expect: { MOTOR: false, M1: false, LAMP_RESET: true }, hold: 500 },
                ],
              },
              {
                name: 'Overload',
                steps: [
                  { at: 0, set: { RESET: true } },
                  { at: 200, set: { RESET: false } },
                  { at: 300, set: { START: true } },
                  { at: 500, set: { START: false } },
                  { at: 800, fault: { trip: true } },
                  { at: 900, expect: { MOTOR: false }, note: 'Overload: the agitator stops' },
                  { at: 1200, fault: { trip: false } },
                  { at: 1300, expect: { MOTOR: false }, hold: 500, note: 'No restart after the overload resets' },
                ],
              },
              {
                name: 'Normal operation',
                steps: [
                  { at: 0, set: { RESET: true } },
                  { at: 200, set: { RESET: false } },
                  { at: 300, set: { START: true } },
                  { at: 500, set: { START: false } },
                  { at: 600, expect: { M1: true, LAMP_RUN: true, LAMP_RESET: false } },
                  { at: 800, set: { STOP: true } },
                  { at: 1000, set: { STOP: false } },
                  { at: 1100, expect: { MOTOR: false }, hold: 300 },
                ],
              },
            ],
          },
        },
      ],
    },
  ],
};
