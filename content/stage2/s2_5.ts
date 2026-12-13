// Stage 2.5: Timers. TON as a filter and a supervisor, a pre-warning and a two-timer flasher on the gate,
// TOF and TP on the oven, and the star-delta starter drawn, then programmed with a changeover pause.
import { ld, ramp } from '../helpers';
import { starDeltaDrawing } from '../../plants/wiredStarDelta';
import type { Src, Substage } from '../types';

const anim = (s: Src) => s as Extract<Src, { lang: 'ladder' }>;

const tonLamp = ld([{ name: 'T1', type: 'TON' }])`
// H1 lights once PB1 has been held for 1 s
[PB1]  {TON T1 PT=T#1s}  (H1)
.      .
`;

const supervision = ld([{ name: 'T_DISC', type: 'TON' }])`
// MOTOR and AUX disagree...
[MOTOR]   [/AUX]  {TON T_DISC PT=T#300ms}
[/MOTOR]  [AUX]   +.

// ...for longer than any healthy contactor would: fault lamp
[T_DISC.Q]  (LAMP_FAULT)
`;

const pumpSealAux = ld()`
// Run: sealed by the contactor's feedback (2.3.2)
[START]  [STOP]  [OL]  (MOTOR)
[AUX]  +.

[AUX]  (LAMP_RUN)

// Overload tripped, or the contactor in without a command
[/OL]  ---      (LAMP_FAULT)
[AUX]  [/MOTOR] +.
`;

const gateNoWarning = ld([
  { name: 'REQ_OP', type: 'BOOL' },
  { name: 'REQ_CL', type: 'BOOL' },
])`
// Open: until the open limit; a close request blocks it
[OPEN]    ---  [STOP]  [OL]  [LS_OPEN]  [/REQ_CL]  (REQ_OP)
[REQ_OP]  +.

// Close: until the closed limit
[CLOSE]   ---  [STOP]  [OL]  [LS_CLOSED]  [/REQ_OP]  (REQ_CL)
[REQ_CL]  +.

// The gate moves the moment it is asked
[REQ_OP]  (K_OPEN)

[REQ_CL]  (K_CLOSE)
`;

const GATE_VARS = [
  { name: 'REQ_OP', type: 'BOOL' },
  { name: 'REQ_CL', type: 'BOOL' },
  { name: 'T_WARN', type: 'TON' },
];

const gateWarning = ld(GATE_VARS)`
[OPEN]    ---  [STOP]  [OL]  [LS_OPEN]  [/REQ_CL]  (REQ_OP)
[REQ_OP]  +.

[CLOSE]   ---  [STOP]  [OL]  [LS_CLOSED]  [/REQ_OP]  (REQ_CL)
[REQ_CL]  +.

// 3 s of warning for either request
[REQ_OP]  ---  {TON T_WARN PT=T#3s}
[REQ_CL]  +.   .

// Move only once the warning time has passed
[REQ_OP]  [T_WARN.Q]  (K_OPEN)

[REQ_CL]  [T_WARN.Q]  (K_CLOSE)

[REQ_OP]  ---  (BEACON)
[REQ_CL]  +.
`;

const flasher = ld([
  { name: 'T_ON', type: 'TON' },
  { name: 'T_OFF', type: 'TON' },
])`
// Phase 1: lamp on for 0.5 s (T_ON timing)
[ENABLE]  [/T_OFF.Q]  {TON T_ON PT=T#500ms}
.         .           .

// Phase 2: lamp off for 0.5 s (T_OFF timing); its Q restarts phase 1
[T_ON.Q]  {TON T_OFF PT=T#500ms}
.         .

[ENABLE]  [/T_ON.Q]  (LAMP)
`;

const tpLamp = ld([{ name: 'T1', type: 'TP' }])`
// A pulse of exactly 1 s on every press of PB1
[PB1]  {TP T1 PT=T#1s}  (H1)
.      .
`;

const ovenNoRunOn = ld()`
// Fan: Start, Stop, overload
[FAN_START]  [STOP]  [OL]  (FAN)
[FAN]  +.

// Heater: only with the fan
[FAN]  [HEAT_SEL]  (HEATER)

[HEATER]  (LAMP_HEAT)
`;

const sdNoPause = ld([{ name: 'T_STAR', type: 'TON' }])`
[START]  [STOP]  [OL]  (MAIN)
[MAIN]  +.

// Star for 3 s, then delta, changing over in one scan
[MAIN]  {TON T_STAR PT=T#3s}  (DELTA)
.       .

[MAIN]  [/T_STAR.Q]  (STAR)

[MAIN]  (LAMP_RUN)
`;

const sdSolution = ld([
  { name: 'T_STAR', type: 'TON' },
  { name: 'T_PAUSE', type: 'TON' },
])`
// Main contactor: Start, Stop, overload
[START]  [STOP]  [OL]  (MAIN)
[MAIN]  +.

// Star time: 3 s from the start
[MAIN]  {TON T_STAR PT=T#3s}
.       .

// Star while the star time runs, never with delta
[MAIN]  [/T_STAR.Q]  [/DELTA]  (STAR)

// Changeover pause: 100 ms with neither contactor in
[T_STAR.Q]  {TON T_PAUSE PT=T#100ms}
.           .

// Delta after the pause, never with star
[MAIN]  [T_PAUSE.Q]  [/STAR]  (DELTA)

[MAIN]  (LAMP_RUN)
`;

const TON_USED = '"fbType":"TON"';
const TOF_USED = '"fbType":"TOF"';

export const s2_5: Substage = {
  id: 's2.5',
  title: 'Timers: TON, TOF and TP',
  desc: 'The on-delay as a filter and as a supervisor, a pre-warning and a two-timer flasher on the gate, the off-delay and the pulse on the oven, and the star-delta starter drawn, then programmed.',
  lessons: [
    {
      id: 's2.5.1',
      title: 'TON: only if it lasts',
      cards: [
        {
          type: 'text',
          title: 'The lamp everybody ignores',
          body: `Remember the slurry pump from 2.2.1. You gave it a red lamp that lights when the contactor is pulled in although the PLC is not commanding it, the signature of welded contacts. And you were warned: on every **normal** stop the contactor needs about 30 ms to drop out, so for three scans the lamp sees AUX still TRUE with MOTOR already FALSE, and blinks.

A 30 ms blink sounds harmless. It is not. After a month every operator has seen the red lamp flicker at every stop, and they have learned the most dangerous lesson in a control room: **the red lamp means nothing**. The day the contactor really welds, nobody looks.

The counting problem of 2.4.1 had the same shape: a box with a hand-hole made the photo-eye blink, and a single box was counted twice. Both times the program reacted to something real but too short to matter. What the program needs is the question an experienced technician asks by instinct: **has this lasted long enough to be real?** That question has a name in IEC 61131-3. It is the on-delay timer, **TON**.`,
        },
        {
          type: 'text',
          title: 'The TON block',
          body: `A TON has two inputs and two outputs. **IN** is the condition you are watching; **PT**, the preset time, is how long it must last, written as a time literal such as T#300ms, T#2s or T#1m30s. **Q** turns TRUE once IN has been TRUE for PT without interruption. **ET**, the elapsed time, shows how far it has got.

The rule that makes it a filter is what happens when IN drops: **everything resets at once**. ET goes back to 0 and Q goes FALSE. A TON never adds up separate pulses. A condition that lasts 290 ms, disappears for one scan and returns starts again from zero.

If you have built a delay from an RC network and a comparator, with a diode that dumps the capacitor the instant the input falls, you have built a TON: the voltage has to climb to the threshold uninterrupted. Internally a PLC does it digitally. When IN rises, the timer notes the PLC's clock; every scan it computes ET = now − start and compares it with PT. So a timer is only as precise as the scan: a 10 ms scan gives you a TON that is late by up to 10 ms, which is fine for contactors and hopeless for anything faster.

In ladder the box sits in the rung. The power arriving at its top-left is IN, PT is written on the box, and Q powers whatever follows. The box is two rows tall, one per input. Elsewhere in the program you can use **T1.Q** as a contact, or compare **T1.ET** against a value:

\`\`\`ladder
[PB1]  {TON T1 PT=T#1s}  (H1)
.      .
\`\`\``,
        },
        {
          type: 'animation',
          body: 'A TON with PT = 0.5 s, fed with a short pulse and then a long one.',
          anim: {
            kind: 'timing',
            duration: 3000,
            signals: [
              { name: 'IN', points: [[0, false], [300, true], [600, false], [1000, true], [2200, false]] },
              { name: 'ET', type: 'TIME', points: [[0, 0], ...ramp(300, 0, 590, 290), [600, 0], ...ramp(1000, 0, 1500, 500), [2200, 0]] },
              { name: 'Q', points: [[0, false], [1500, true], [2200, false]] },
            ],
            steps: [
              { upTo: 300, mark: { at: 300, label: 'IN rises' }, note: 'IN goes TRUE at 0.3 s and the timer starts: ET begins to climb from 0, one scan at a time.' },
              { upTo: 600, mark: { at: 600, label: 'IN falls early' }, note: 'IN drops after 0.3 s, before PT. ET is thrown away, back to 0, and Q never came on. Whatever was this short has been ignored completely: this is the filter.', calc: 'IN lasted 300 ms < PT = 500 ms\n⇒ Q stays FALSE, ET := 0' },
              { upTo: 1500, mark: { at: 1500, label: 'ET = PT' }, note: 'IN rises again at 1.0 s and stays. ET climbs from zero, not from where it stopped, and reaches PT at 1.5 s: Q turns TRUE.', calc: 'Q rises at 1000 ms + 500 ms = 1500 ms' },
              { upTo: 2200, note: 'While IN stays TRUE, Q stays TRUE and ET stops at PT.' },
              { upTo: 3000, mark: { at: 2200, label: 'IN falls' }, note: 'IN falls at 2.2 s: Q drops in the same scan, with no delay at all. A TON only delays the rising edge of its input.' },
            ],
          },
        },
        {
          type: 'quiz',
          id: 's2.5.1.q1',
          quiz: {
            kind: 'predict',
            question: 'On the training panel: PB1 is held from 0 to 0.6 s, released, then held again from 1.0 s to 2.5 s. Predict.',
            plant: 'panel',
            src: tonLamp,
            steps: [
              { at: 0, set: { PB1: true }, note: 'PB1 pressed' },
              { at: 600, set: { PB1: false }, note: 'released' },
              { at: 1000, set: { PB1: true }, note: 'pressed again' },
              { at: 2500, set: { PB1: false }, note: 'released' },
            ],
            ask: [
              { key: 'H1', at: 900, label: 'H1 at 0.9 s' },
              { key: 'T1.ET', at: 1500, label: 'T1.ET at 1.5 s, in ms', tol: 20 },
              { key: 'H1', at: 2200, label: 'H1 at 2.2 s' },
              { key: 'H1', at: 2700, label: 'H1 at 2.7 s' },
            ],
            show: ['PB1', 'T1.ET', 'H1'],
            explain: 'The first press lasts 0.6 s, short of PT, so H1 never lights and ET resets on release. The second press starts from zero at 1.0 s: at 1.5 s ET is 500 ms, and at 2.0 s Q turns on, so H1 is lit at 2.2 s. On release at 2.5 s everything resets at once: H1 is off at 2.7 s.',
          },
        },
        {
          type: 'quiz',
          id: 's2.5.1.q2',
          quiz: {
            kind: 'mcq',
            question: 'A TON has PT = T#2s. Its IN is TRUE for 1.5 s, FALSE for one scan, then TRUE for another 1.5 s. Does Q come on?',
            options: [
              'No: the one-scan gap reset ET, and neither stretch reached 2 s',
              'Yes, after 2 s in total',
              'Yes, at the end of the second stretch, because 3 s > 2 s',
              'It depends on the scan time',
            ],
            answer: 0,
            explain: 'A TON measures uninterrupted time. Any FALSE on IN, even for one scan, resets ET to zero. That is what makes it a filter, and also why a sensor that chatters can keep a TON from ever finishing. If you need to add up separate stretches, for example a motor\'s running hours, you need a retentive timer or a counter, not a TON.',
          },
        },
        {
          type: 'text',
          title: 'A timer that watches the contactor',
          body: `Now the red lamp. On a healthy starter, MOTOR and AUX disagree for a few tens of milliseconds at every start and every stop, while the armature travels. On a sick one they disagree for as long as the fault lasts: forever, if the contacts are welded or the coil is burnt out. So feed the disagreement into a TON with a preset far above the normal travel time and far below the time it takes for damage to happen:

\`\`\`ladder
[MOTOR]   [/AUX]  {TON T_DISC PT=T#300ms}
[/MOTOR]  [AUX]   +.

[T_DISC.Q]  (LAMP_FAULT)
\`\`\`

The two parallel paths are "commanded but not in" and "in but not commanded", an exclusive OR of MOTOR and AUX built from contacts. Their result is the IN of the timer. Notice the layout: the second row of a TON box is its PT input, already bound to T#300ms, so the branch rejoins through a link at the box's left edge.

This pattern is called **discrepancy** monitoring, and you will find it on every serious machine: valves that should have reached their end position, cylinders that should have extended, fans whose airflow switch should have closed. The command goes out, a feedback should follow within a known time, and a TON watches the gap. Choosing PT is engineering: 300 ms here, because a contactor takes 30 to 50 ms, so even a sluggish one passes with room to spare.`,
        },
        {
          type: 'animation',
          body: 'The supervision rungs through a normal start, a normal stop and welded contacts. AUX is set by hand, as the contactor would.',
          anim: {
            kind: 'ladder',
            src: anim(supervision),
            steps: [
              { set: { MOTOR: false, AUX: false }, note: 'At rest MOTOR and AUX agree: both FALSE. Neither path conducts and the timer is idle.' },
              { set: { MOTOR: true }, scans: 3, rung: 0, note: 'The program switches MOTOR on. For the next few scans the contactor is still travelling: "commanded but not in" conducts and T_DISC starts timing.', calc: 'MOTOR = 1, AUX = 0 → IN = 1\nET = 30 ms, PT = 300 ms → Q = 0' },
              { set: { AUX: true }, note: 'The contactor closes after about 40 ms and AUX arrives. MOTOR and AUX agree again, IN drops, and ET resets to 0. The lamp never noticed.' },
              { set: { MOTOR: false }, scans: 3, note: 'A normal stop: MOTOR off, AUX still on for a few scans while the armature falls. "In but not commanded" conducts and the timer runs again...' },
              { set: { AUX: false }, note: '...and resets as soon as AUX goes. No blink: the 2.2.1 problem is gone.' },
              { set: { MOTOR: true }, scans: 2, note: 'Start again.' },
              { set: { AUX: true }, note: 'Running.' },
              { set: { MOTOR: false }, scans: 31, rung: 0, note: 'The program stops the motor, but this time the contacts have welded and AUX stays TRUE. The disagreement lasts. After 300 ms ET reaches PT and Q turns on.', calc: 'MOTOR = 0, AUX = 1 for 310 ms\nET = 300 ms = PT → Q = 1 → LAMP_FAULT on' },
            ],
          },
        },
        {
          type: 'exercise',
          id: 's2.5.1.ex1',
          exercise: {
            task: `Finish the slurry pump properly. Keep everything from 2.3.2 and give it a red lamp that operators can trust:

- **S1** starts the pump, **S0** stops it, Stop wins; the run memory is sealed by the feedback contact **AUX**, so a supply dip does not restart it
- **LAMP_RUN** follows AUX
- **LAMP_FAULT** lights while the overload is tripped, **or** while MOTOR and AUX have disagreed for more than **300 ms**, in either direction
- on a normal start and a normal stop the red lamp must **not** flicker, not even for one scan`,
            plant: 'wiredStarter',
            starter: pumpSealAux,
            solution: ld([{ name: 'T_DISC', type: 'TON' }])`
              // Run: sealed by the contactor's feedback
              [START]  [STOP]  [OL]  (MOTOR)
              [AUX]  +.

              [AUX]  (LAMP_RUN)

              // Discrepancy: MOTOR and AUX disagree for 300 ms
              [MOTOR]   [/AUX]  {TON T_DISC PT=T#300ms}
              [/MOTOR]  [AUX]   +.

              // Red lamp: overload, or a lasting discrepancy
              [/OL]       (LAMP_FAULT)
              [T_DISC.Q]  +.
            `,
            hint: 'Declare a TON, T_DISC. Its IN is the exclusive OR of MOTOR and AUX: two parallel paths, [MOTOR] [/AUX] and [/MOTOR] [AUX], rejoined by a link at the left edge of the box. The red lamp is [/OL] in parallel with [T_DISC.Q].',
            show: ['START', 'STOP', 'MOTOR', 'AUX', 'T_DISC.ET', 'LAMP_FAULT'],
            requires: [{ pattern: TON_USED, message: 'Use a TON to decide whether the disagreement has lasted.' }],
            scenarios: [
              {
                name: 'Normal start and stop: no flicker',
                steps: [
                  { at: 0, set: { START: true } },
                  { at: 10, expect: { LAMP_FAULT: false }, hold: 1500, note: 'Not one scan of red during a start and a stop' },
                  { at: 200, set: { START: false } },
                  { at: 400, expect: { MOTOR: true, LAMP_RUN: true } },
                  { at: 600, set: { STOP: true } },
                  { at: 800, set: { STOP: false } },
                ],
              },
              {
                name: 'Welded contacts',
                steps: [
                  { at: 0, set: { START: true } },
                  { at: 200, set: { START: false } },
                  { at: 500, fault: { weldK1: true } },
                  { at: 600, set: { STOP: true } },
                  { at: 700, expect: { MOTOR: false, AUX: true, LAMP_FAULT: false }, note: 'Only 100 ms of disagreement so far' },
                  { at: 1000, expect: { LAMP_FAULT: true }, hold: 500, note: 'Lasting disagreement: red lamp' },
                ],
              },
              {
                name: 'Contactor that does not pull in',
                steps: [
                  { at: 0, fault: { dip: true } },
                  { at: 100, set: { START: true } },
                  { at: 300, expect: { MOTOR: true, AUX: false, LAMP_FAULT: false } },
                  { at: 500, expect: { LAMP_FAULT: true }, note: 'Start held 0.4 s with no feedback: red lamp' },
                ],
              },
              {
                name: 'Overload',
                steps: [
                  { at: 0, set: { START: true } },
                  { at: 200, set: { START: false } },
                  { at: 500, fault: { trip: true } },
                  { at: 600, expect: { MOTOR: false, LAMP_FAULT: true } },
                  { at: 1000, fault: { trip: false } },
                  { at: 1100, expect: { MOTOR: false, LAMP_FAULT: false }, hold: 400 },
                ],
              },
              {
                name: 'Supply dip: no restart',
                hidden: true,
                steps: [
                  { at: 0, set: { START: true } },
                  { at: 200, set: { START: false } },
                  { at: 500, fault: { dip: true } },
                  { at: 800, fault: { dip: false } },
                  { at: 900, expect: { MOTOR: false, M1: false }, hold: 500 },
                ],
              },
            ],
          },
        },
      ],
    },
    {
      id: 's2.5.2',
      title: 'Warning before moving',
      cards: [
        {
          type: 'text',
          title: 'A gate that starts without warning',
          body: `Motorised gates are among the machines that injure the public most often, because the public does not know they are machines. A child leans on the leaf, a cyclist rides through as it starts to close, a delivery driver steps back to check a parcel label. The standards for powered gates insist on several layers of protection, and the first one is the simplest: **before the gate moves, it warns**. A flashing beacon starts, and only after a few seconds does the motor follow.

The yard gate you will program has a reversing motor drive: contactor **K1** drives it open, **K2** drives it closed, limit switches **B1** and **B2** report the end positions (wired NC, so LS_OPEN is TRUE while the gate is *not* fully open), and a beacon **H1** sits on the post. Here is the current program, which moves the instant a button is pressed. Run it: press **S1** to open and watch the leaf in 3D. Then press **S2** to close.`,
        },
        {
          type: 'program',
          body: 'The yard gate without any warning. Open it, close it, and press Stop halfway. Notice that the beacon never lights.',
          plant: 'wiredGate',
          src: gateNoWarning,
          show: ['OPEN', 'CLOSE', 'LS_OPEN', 'LS_CLOSED', 'K_OPEN', 'K_CLOSE', 'pos'],
          faults: true,
        },
        {
          type: 'text',
          title: 'Request, then permission, then motion',
          body: `The program already does something you should copy into every machine you write: it separates **what was asked** from **what moves**. REQ_OP is a request: latched by the Open button, ended by Stop, the overload, the open limit switch or a close request. Until now K_OPEN simply copied it. That separation is what lets you add conditions between the request and the motion without touching how requests are made.

The warning is one of those conditions. The request starts a TON, and the contactor only follows once the timer is done:

\`\`\`ladder
[REQ_OP]  ---  {TON T_WARN PT=T#3s}
[REQ_CL]  +.   .

[REQ_OP]  [T_WARN.Q]  (K_OPEN)

[REQ_CL]  [T_WARN.Q]  (K_CLOSE)
\`\`\`

One TON serves both directions, because only one request can be active at a time. And the reset rule of the TON is exactly the behaviour you want: if Stop cancels the request during the warning, the timer resets, and the next request warns for the full 3 s again.`,
        },
        {
          type: 'quiz',
          id: 's2.5.2.q1',
          quiz: {
            kind: 'predict',
            question: 'The gate with the warning timer. Open is pressed at 0 s; at 1 s somebody presses Stop; at 2 s Open is pressed again. Predict.',
            plant: 'wiredGate',
            src: gateWarning,
            steps: [
              { at: 0, set: { OPEN: true }, note: 'Open' },
              { at: 200, set: { OPEN: false } },
              { at: 1000, set: { STOP: true }, note: 'Stop' },
              { at: 1200, set: { STOP: false } },
              { at: 2000, set: { OPEN: true }, note: 'Open again' },
              { at: 2200, set: { OPEN: false } },
            ],
            ask: [
              { key: 'K_OPEN', at: 3500, label: 'K_OPEN at 3.5 s' },
              { key: 'T_WARN.ET', at: 3500, label: 'T_WARN.ET at 3.5 s, in ms', tol: 30 },
              { key: 'K_OPEN', at: 5500, label: 'K_OPEN at 5.5 s' },
            ],
            show: ['OPEN', 'STOP', 'REQ_OP', 'T_WARN.ET', 'BEACON', 'K_OPEN'],
            explain: 'Stop at 1 s ended the first request and reset the timer. The second request starts at 2 s from zero, so at 3.5 s ET is 1.5 s and the gate still waits. At 5 s the warning is complete and K1 pulls in: at 5.5 s the gate is opening.',
          },
        },
        {
          type: 'text',
          title: 'A flasher from two timers',
          body: `A steady beacon is easy to miss in daylight. A flashing one is not, so the beacon should blink at about 1 Hz. PLC libraries have no flasher block, and you do not need one: you build an oscillator from two TONs that hand over to each other.

\`\`\`ladder
[ENABLE]  [/T_OFF.Q]  {TON T_ON PT=T#500ms}
.         .           .

[T_ON.Q]  {TON T_OFF PT=T#500ms}
.         .

[ENABLE]  [/T_ON.Q]  (LAMP)
\`\`\`

T_ON times while T_OFF has not finished. When T_ON finishes, its Q starts T_OFF. When T_OFF finishes, its Q breaks the IN of T_ON, which resets, whose Q drops, which resets T_OFF, which lets T_ON start again. Two timing elements, each triggering the other: this is the astable multivibrator you have built with two transistors and two capacitors, or with a 555 charging and discharging between its two thresholds.

Two details are worth your attention. The lamp is driven by **NOT T_ON.Q**, so it lights in the first half of each period, and the first flash comes the moment ENABLE rises. An operator who presses Open and sees the beacon instantly knows the request was accepted. And each half lasts PT plus one scan, the scan in which the handover happens, so a 500 ms flasher has a period of about 1.02 s. For a beacon, nobody cares. For anything that must keep time, you would not build a clock this way.`,
        },
        {
          type: 'animation',
          body: 'Two TONs handing over to each other, both with PT = 0.5 s.',
          anim: {
            kind: 'timing',
            duration: 3000,
            signals: [
              { name: 'ENABLE', points: [[0, false], [200, true]] },
              { name: 'T_ON.Q', points: [[0, false], [700, true], [1200, false], [1710, true], [2210, false], [2720, true]] },
              { name: 'T_OFF.Q', points: [[0, false], [1200, true], [1220, false], [2210, true], [2230, false]] },
              { name: 'LAMP', points: [[0, false], [200, true], [700, false], [1200, true], [1710, false], [2210, true], [2720, false]] },
            ],
            steps: [
              { upTo: 200, mark: { at: 200, label: 'ENABLE' }, note: 'ENABLE rises at 0.2 s. T_OFF.Q is FALSE, so T_ON starts timing, and the lamp, driven by NOT T_ON.Q, lights at once.' },
              { upTo: 700, mark: { at: 700, label: 'T_ON done' }, note: 'After 0.5 s T_ON.Q turns on: the lamp goes dark, and T_OFF starts timing.' },
              { upTo: 1250, mark: { at: 1200, label: 'T_OFF done' }, note: 'After another 0.5 s T_OFF.Q turns on. In the same scan T_ON\'s IN is broken, so T_ON resets, its Q drops, and the lamp lights again. In the next scan T_OFF loses its IN too and resets: T_OFF.Q was TRUE for a single scan.', calc: 'scan k:   T_OFF.Q = 1 → T_ON.IN = 0 → T_ON.Q = 0 → LAMP = 1\nscan k+1: T_ON.Q = 0 → T_OFF.IN = 0 → T_OFF.Q = 0\nscan k+2: T_ON.IN = 1 → T_ON starts again' },
              { upTo: 3000, note: 'And so on, for as long as ENABLE stays TRUE. Each half lasts PT plus the scan of the handover, so the period is a little over 1 s.', calc: 'period ≈ 2 × (500 ms + 1 scan) ≈ 1.02 s' },
            ],
          },
        },
        {
          type: 'quiz',
          id: 's2.5.2.q2',
          quiz: {
            kind: 'mcq',
            question: 'A colleague makes the flasher run freely from power-up and drives the beacon with [REQ_OP] [T_ON.Q]. What will operators sometimes notice?',
            options: [
              'After pressing Open, the beacon can stay dark for up to half a second, as if the press had not been accepted',
              'The beacon flashes twice as fast',
              'The beacon never flashes during the warning',
              'Nothing; the behaviour is the same',
            ],
            answer: 0,
            explain: 'A free-running flasher is at a random point of its cycle when the request arrives. If it happens to be in the dark half, the beacon stays off for up to 0.5 s. Enabling the flasher with the request, and lighting the lamp in the first half, gives immediate feedback on every press. Small details like this decide whether operators trust a machine.',
          },
        },
        {
          type: 'exercise',
          id: 's2.5.2.ex1',
          exercise: {
            task: `Give the yard gate its warning, for both directions:

- **S1** requests opening and **S2** requests closing. A request lasts until the gate reaches the matching limit switch, until **S0** is pressed, or until the overload trips. While one request is active, the other button is ignored
- every movement is preceded by **3 s** of warning: the request starts the warning, and the contactor follows only after it
- **BEACON** flashes at about 1 Hz (0.5 s on, 0.5 s off) for as long as a request is active, warning and movement included. It lights **at once** when the request is made and is dark when nothing is requested
- a request for a position the gate is already at does nothing: no warning, no movement`,
            plant: 'wiredGate',
            starter: gateNoWarning,
            solution: ld([...GATE_VARS, { name: 'T_ON', type: 'TON' }, { name: 'T_OFF', type: 'TON' }])`
              // Requests: latched by the buttons, ended by Stop, overload or the limit
              [OPEN]    ---  [STOP]  [OL]  [LS_OPEN]  [/REQ_CL]  (REQ_OP)
              [REQ_OP]  +.

              [CLOSE]   ---  [STOP]  [OL]  [LS_CLOSED]  [/REQ_OP]  (REQ_CL)
              [REQ_CL]  +.

              // 3 s warning before any movement
              [REQ_OP]  ---  {TON T_WARN PT=T#3s}
              [REQ_CL]  +.   .

              [REQ_OP]  [T_WARN.Q]  (K_OPEN)

              [REQ_CL]  [T_WARN.Q]  (K_CLOSE)

              // Flasher, enabled by any request
              [REQ_OP]  ---  [/T_OFF.Q]  {TON T_ON PT=T#500ms}
              [REQ_CL]  +.   .           .

              [T_ON.Q]  {TON T_OFF PT=T#500ms}
              .         .

              // Beacon: first half of each period
              [REQ_OP]  ---  [/T_ON.Q]  (BEACON)
              [REQ_CL]  +.
            `,
            hint: 'Keep the request rungs. Add one TON for the warning, started by either request, and put its Q in series in both contactor rungs. For the beacon, build the two-timer flasher enabled by either request, and light the beacon with NOT T_ON.Q so it starts with a flash.',
            show: ['OPEN', 'CLOSE', 'REQ_OP', 'REQ_CL', 'BEACON', 'K_OPEN', 'K_CLOSE', 'pos'],
            requires: [{ pattern: TON_USED, message: 'Use TON timers for the warning and the flasher.' }],
            scenarios: [
              {
                name: 'Open with warning',
                steps: [
                  { at: 0, set: { OPEN: true } },
                  { at: 30, expect: { BEACON: true }, hold: 400, note: 'The beacon lights at once...' },
                  { at: 200, set: { OPEN: false } },
                  { at: 560, expect: { BEACON: false }, hold: 400, note: '...goes dark for half a second...' },
                  { at: 1070, expect: { BEACON: true }, hold: 400, note: '...and lights again' },
                  { at: 100, expect: { K_OPEN: false }, hold: 2850, note: 'No movement during the 3 s warning' },
                  { at: 3100, expect: { K_OPEN: true, K_CLOSE: false }, note: 'Then the gate opens' },
                  { at: 8500, expect: { K_OPEN: false, LS_OPEN: false, BEACON: false, OL: true }, hold: 500, note: 'Fully open: motor off, beacon dark' },
                ],
              },
              {
                name: 'Open, then close',
                steps: [
                  { at: 0, set: { OPEN: true } },
                  { at: 200, set: { OPEN: false } },
                  { at: 9000, set: { CLOSE: true } },
                  { at: 9200, set: { CLOSE: false } },
                  { at: 9100, expect: { BEACON: true, K_CLOSE: false } },
                  { at: 12100, expect: { K_CLOSE: true } },
                  { at: 17500, expect: { K_CLOSE: false, LS_CLOSED: false, BEACON: false, OL: true }, note: 'Closed and quiet' },
                ],
              },
              {
                name: 'Stop during the warning',
                steps: [
                  { at: 0, set: { OPEN: true } },
                  { at: 200, set: { OPEN: false } },
                  { at: 1000, set: { STOP: true } },
                  { at: 1200, set: { STOP: false } },
                  { at: 1100, expect: { BEACON: false, K_OPEN: false }, hold: 3000, note: 'Cancelled: no flash, no movement' },
                ],
              },
              {
                name: 'Already closed',
                steps: [
                  { at: 0, set: { CLOSE: true } },
                  { at: 200, set: { CLOSE: false } },
                  { at: 50, expect: { BEACON: false, K_CLOSE: false }, hold: 4000, note: 'Close requested while closed: nothing happens' },
                ],
              },
              {
                name: 'Other button ignored',
                hidden: true,
                steps: [
                  { at: 0, set: { OPEN: true } },
                  { at: 200, set: { OPEN: false } },
                  { at: 1000, set: { CLOSE: true } },
                  { at: 1200, set: { CLOSE: false } },
                  { at: 3100, expect: { K_OPEN: true, K_CLOSE: false } },
                  { at: 3200, expect: { K_CLOSE: false }, hold: 4000 },
                ],
              },
            ],
          },
        },
      ],
    },
    {
      id: 's2.5.3',
      title: 'Off-delay and pulse: TOF and TP',
      cards: [
        {
          type: 'text',
          title: 'Heaters that burn out on Fridays',
          body: `The drying oven you moved onto the PLC in 2.2 has a new problem. Its heater elements, rated for years, now burn out every few weeks, and always after a shift ends. The maintenance team finally catches it with a thermal camera: when the operator presses Stop, the heater **and** the fan switch off together. The elements are at 600 °C, the air around them stops moving, and their own stored heat cooks them, and the sheet-metal around them, for minutes.

The old relay panel did not do this. It had a pneumatic **off-delay** relay that kept the fan contactor in for five minutes after the heater dropped out. When the panel was translated, nobody understood what that odd timer was for, and it was left out. It is one of the most instructive mistakes you can make: every device on an old drawing was put there by somebody for a reason, and the reason is often a failure that happened once.`,
        },
        {
          type: 'text',
          title: 'Two more timers',
          body: `IEC 61131-3 has three standard timers, and you have one so far.

The **TOF**, off-delay timer, is the TON's mirror image. Q turns TRUE **at once** when IN rises, and stays TRUE for PT **after IN falls**. If IN rises again before PT is up, the countdown is cancelled and starts over at the next fall. It is a staircase light: the button lights it immediately, and it goes out a while after the last press. In electronics it is a retriggerable monostable, a 74123, or a capacitor that charges instantly through a diode and drains slowly through a resistor.

The **TP**, pulse timer, gives a pulse of **exactly PT** on each rising edge of IN, whatever IN does in the meantime: a short tap and a long hold both give the same pulse, and further edges during the pulse are ignored. It is a non-retriggerable monostable, the 74121. You use it where a duration must not depend on a person's finger: a lubrication shot, a horn, a 2 s pulse to a gate opener.

| Timer | Q rises | Q falls | Typical use |
|---|---|---|---|
| TON | PT after IN rises | with IN | filters, delays before acting |
| TOF | with IN | PT after IN falls | run-on, bridging short gaps |
| TP | with an edge of IN | PT after it rose | fixed pulses |`,
        },
        {
          type: 'animation',
          body: 'The same input into the three timers, each with PT = 1 s. Read the three Q lines column by column.',
          anim: {
            kind: 'timing',
            duration: 4000,
            signals: [
              { name: 'IN', points: [[0, false], [200, true], [500, false], [900, true], [2600, false]] },
              { name: 'TON.Q', points: [[0, false], [1900, true], [2600, false]] },
              { name: 'TOF.Q', points: [[0, false], [200, true], [3600, false]] },
              { name: 'TP.Q', points: [[0, false], [200, true], [1200, false]] },
            ],
            steps: [
              { upTo: 200, mark: { at: 200, label: 'IN rises' }, note: 'IN rises at 0.2 s. TOF and TP turn on at once. TON starts timing and stays off.' },
              { upTo: 900, mark: { at: 500, label: 'IN falls' }, note: 'IN falls after only 0.3 s. TON was nowhere near PT and resets: nothing came out of it. TOF starts counting down its 1 s run-on. TP ignores IN completely: its pulse runs to the end.' },
              { upTo: 1250, mark: { at: 900, label: 'IN rises again' }, note: 'IN returns at 0.9 s, before TOF\'s run-on is over, so TOF never went off: the gap has been bridged. TP is still in its first pulse, so this edge is ignored, and the pulse ends at 1.2 s, exactly 1 s after it started.', calc: 'TP: started 200 ms, ends 200 + 1000 = 1200 ms\nedge at 900 ms falls inside the pulse → ignored' },
              { upTo: 2600, mark: { at: 1900, label: 'TON done' }, note: 'IN has now been TRUE for 1 s without a break: TON\'s Q turns on at 1.9 s.' },
              { upTo: 4000, mark: { at: 3600, label: 'TOF done' }, note: 'IN falls at 2.6 s: TON drops at once, TOF runs on for 1 s and drops at 3.6 s. TP stays off: IN did not rise again.' },
            ],
          },
        },
        {
          type: 'quiz',
          id: 's2.5.3.q1',
          quiz: {
            kind: 'mcq',
            question: 'Back to the boxes with a hand-hole: the photo-eye reads blocked, then clear for about 30 ms through the hole, then blocked again. Which filter on PE_IN gives exactly one rising edge per box?',
            options: [
              'A TOF with PT = T#100ms: it bridges gaps shorter than 100 ms',
              'A TON with PT = T#100ms',
              'A TP with PT = T#100ms',
              'An N contact instead of a P contact',
            ],
            answer: 0,
            explain: 'The glitch is a short FALSE inside a long TRUE, and only an off-delay bridges a short FALSE: TOF.Q stays TRUE through the hole. A TON filters the opposite glitch, a short TRUE inside a FALSE, such as an insect crossing the beam; through a hand-hole it resets and gives a second rising edge 100 ms later. Choose the timer by asking which way the glitch points.',
          },
        },
        {
          type: 'quiz',
          id: 's2.5.3.q2',
          quiz: {
            kind: 'predict',
            question: 'A TP with PT = 1 s drives H1. PB1 is tapped from 0 to 0.2 s, then held from 2 s to 4 s. Predict.',
            plant: 'panel',
            src: tpLamp,
            steps: [
              { at: 0, set: { PB1: true }, note: 'tap' },
              { at: 200, set: { PB1: false } },
              { at: 2000, set: { PB1: true }, note: 'long hold' },
              { at: 4000, set: { PB1: false } },
            ],
            ask: [
              { key: 'H1', at: 800, label: 'H1 at 0.8 s, after the tap' },
              { key: 'H1', at: 2500, label: 'H1 at 2.5 s' },
              { key: 'H1', at: 3500, label: 'H1 at 3.5 s, PB1 still held' },
            ],
            show: ['PB1', 'H1'],
            explain: 'A TP pulse lasts PT whatever the input does: the 0.2 s tap still gives a full 1 s pulse, so H1 is on at 0.8 s. The long hold gives a pulse from 2.0 s to 3.0 s and no more: at 3.5 s H1 is off although PB1 is still held.',
          },
        },
        {
          type: 'text',
          title: 'Designing the run-on',
          body: `Where you feed the TOF decides what the run-on means, so think before you place it.

Fed with the **heater** output, the TOF answers the right question: "was the heater on recently?". After a stop that follows heating, the fan runs on; after a stop with the heater never switched on, the elements are cold and the fan can stop at once. Fed with the fan's own request instead, every stop would trigger a run-on, which wastes energy and confuses operators.

The fan's output is then an OR: requested by the operator, **or** running on.

\`\`\`ladder
[HEATER]  {TOF T_RUNON PT=T#5s}
.         .

[FAN_REQ]    ---  [OL]  (FAN)
[T_RUNON.Q]  +.
\`\`\`

Notice where [OL] went: after the OR, so a tripped overload stops the fan **even during the run-on**. A fan motor that has just overheated must not be forced to keep going, and that case wins over protecting the elements. Some designs add a high-temperature switch to raise an alarm in that case.

One question remains, and the exercise will ask it: the overload relay is reset a minute later, while the TOF is still counting down. What does the fan do? Real ovens run on for minutes; in the exercise you use 5 s so the scenarios stay short.`,
        },
        {
          type: 'exercise',
          id: 's2.5.3.ex1',
          exercise: {
            task: `Put the forgotten off-delay back into the drying oven:

- **S1** (FAN_START) starts the fan, **S0** (STOP) stops the process, Stop wins
- the heater runs only while the fan is requested **and** the selector **HEAT_SEL** is on
- after the heater has been on, the fan keeps running for **5 s** after the heater switches off, whatever switched it off (Stop, the selector)
- if the heater was never on, Stop stops the fan at once
- a fan overload stops the fan at once, run-on or not, and the fan must **not** restart by itself when the overload relay is reset, not even to finish a run-on
- **LAMP_HEAT** shows that the heater is on`,
            plant: 'wiredOven',
            starter: ovenNoRunOn,
            solution: ld([
              { name: 'FAN_REQ', type: 'BOOL' },
              { name: 'RUNON_OK', type: 'BOOL' },
              { name: 'T_RUNON', type: 'TOF' },
            ])`
              // Fan request: Start, Stop, overload
              [FAN_START]  [STOP]  [OL]  (FAN_REQ)
              [FAN_REQ]    +.

              // Heater: fan requested and selector on
              [FAN_REQ]  [HEAT_SEL]  (HEATER)

              // Run-on: 5 s after the heater switches off
              [HEATER]  {TOF T_RUNON PT=T#5s}
              .         .

              // The run-on may only happen if no overload has occurred since
              // the heater was last on: heating arms it, an overload cancels it
              [HEATER]  (S RUNON_OK)

              [/OL]  (R RUNON_OK)

              // Fan: requested, or running on, never with a tripped overload
              [FAN_REQ]    ---           [OL]  (FAN)
              [T_RUNON.Q]  [RUNON_OK]    +.

              [HEATER]  (LAMP_HEAT)
            `,
            hint: 'Split the fan into a request bit FAN_REQ (the old seal-in) and the output FAN. Feed a TOF with HEATER. FAN is FAN_REQ or the TOF\'s Q, followed by [OL] in series. Then the trap: after an overload reset the TOF may still be running. Add a bit that the heater sets and the overload resets, and put it in series with the TOF\'s Q.',
            show: ['FAN_START', 'STOP', 'HEAT_SEL', 'HEATER', 'T_RUNON.ET', 'FAN', 'M1'],
            requires: [{ pattern: TOF_USED, message: 'Use a TOF for the run-on.' }],
            scenarios: [
              {
                name: 'Heating, then Stop: run-on',
                steps: [
                  { at: 0, set: { FAN_START: true, HEAT_SEL: true } },
                  { at: 200, set: { FAN_START: false } },
                  { at: 400, expect: { FAN: true, HEATER: true, LAMP_HEAT: true } },
                  { at: 1000, set: { STOP: true } },
                  { at: 1100, expect: { HEATER: false, LAMP_HEAT: false, FAN: true, M1: true }, hold: 4800, note: 'Heater off at once, fan running on' },
                  { at: 1200, set: { STOP: false } },
                  { at: 6100, expect: { FAN: false }, hold: 500, note: 'Run-on over: fan off' },
                ],
              },
              {
                name: 'Selector off while running',
                steps: [
                  { at: 0, set: { FAN_START: true, HEAT_SEL: true } },
                  { at: 200, set: { FAN_START: false } },
                  { at: 1000, set: { HEAT_SEL: false } },
                  { at: 1100, expect: { HEATER: false, FAN: true } },
                  { at: 3000, set: { STOP: true } },
                  { at: 3200, set: { STOP: false } },
                  { at: 3100, expect: { FAN: true }, hold: 2800, note: 'Stopped within the run-on: the fan finishes it' },
                  { at: 6200, expect: { FAN: false } },
                ],
              },
              {
                name: 'No heating, no run-on',
                steps: [
                  { at: 0, set: { FAN_START: true } },
                  { at: 200, set: { FAN_START: false } },
                  { at: 1000, set: { STOP: true } },
                  { at: 1200, set: { STOP: false } },
                  { at: 1100, expect: { FAN: false }, hold: 1000, note: 'Cold elements: the fan stops at once' },
                ],
              },
              {
                name: 'Overload during the run-on',
                steps: [
                  { at: 0, set: { FAN_START: true, HEAT_SEL: true } },
                  { at: 200, set: { FAN_START: false } },
                  { at: 1000, set: { STOP: true } },
                  { at: 1200, set: { STOP: false } },
                  { at: 2000, fault: { trip: true } },
                  { at: 2100, expect: { FAN: false }, note: 'Overload wins over the run-on' },
                  { at: 3000, fault: { trip: false } },
                  { at: 3100, expect: { FAN: false, HEATER: false }, hold: 3000, note: 'No restart after the reset' },
                ],
              },
            ],
          },
        },
      ],
    },
    {
      id: 's2.5.4',
      title: 'Star-delta: drawn, then programmed',
      cards: [
        {
          type: 'text',
          title: 'Why start a motor twice',
          body: `A 30 kW pump motor switched straight onto the network draws six to eight times its rated current while it runs up: several hundred amps for a few seconds. You already know what that does to everything else on the same supply: in 2.3.2 it was a **supply dip** that dropped other contactors out. Electricity suppliers and plant engineers limit direct-on-line starting for that reason.

The classic cure is the **star-delta starter**. The motor's three windings are brought out to six terminals, U1-U2, V1-V2 and W1-W2. For the start they are connected in **star**: each winding sits between one phase and a common star point, and sees 400 V / √3 ≈ 230 V. In star the starting current and torque drop to about a third. Once the motor is near speed, the windings are reconnected in **delta**: each one between two phases, at the full 400 V, which is what the motor is rated for.

Three contactors do this: **K1** (main) feeds the U1, V1, W1 ends; **K2** (star) shorts the U2, V2, W2 ends together; **K3** (delta) connects the U2, V2, W2 ends to the next phase around. The dangerous moment is the changeover. If K3 closes while K2 still conducts, the two contactors together connect phases directly to each other: a short circuit of the 400 V supply.`,
        },
        {
          type: 'animation',
          body: 'The star-delta drawing, operated by a PLC whose outputs you see switching. First a correct start, then the same changeover with the interlock contacts bridged.',
          anim: {
            kind: 'schematic',
            diagram: starDeltaDrawing(),
            steps: [
              { hl: ['K1', 'K2', 'K3'], note: 'At rest. In the power circuit, K1 feeds the U1-V1-W1 end of the windings, and the motor symbol shows all six terminals. K2 sits below the motor and makes the star point; K3 links the far ends back to the supply. In the I/O sheet, look at the STAR and DELTA output paths: each coil is fed through an NC contact of the other contactor, the hardwired interlock.' },
              { plc: { MAIN: true, STAR: true }, wait: 200, hl: ['K1', 'K2'], note: 'Start: the PLC switches MAIN and STAR. K1 and K2 pull in, the windings are in star, and the motor runs up on a third of the direct-on-line current.', calc: 'star: each winding at 400 V / √3 ≈ 230 V\ncurrent and torque ≈ 1/3 of direct-on-line' },
              { plc: { MAIN: true, STAR: false }, wait: 100, hl: ['K2'], note: 'After the star time the PLC drops STAR and waits. K2 opens. The current it was carrying does not stop at once: an arc burns across its opening contacts for a few milliseconds. During this pause the motor coasts with no winding connected at the far end.' },
              { plc: { MAIN: true, DELTA: true }, wait: 200, hl: ['K3'], note: 'Then DELTA. K3 pulls in and each winding now sits between two phases at 400 V. The motor runs at full power.', calc: 'delta: each winding at 400 V\nchangeover gap = pause + K3 pull-in time' },
              { plc: { MAIN: false, DELTA: false }, wait: 200, note: 'Stop. Now somebody, troubleshooting, bridges both interlock contacts with jumpers, and the PLC is programmed to change over in a single scan, with no pause.' },
              { jumper: { J1: true, J2: true }, plc: { MAIN: true, STAR: true }, wait: 200, hl: ['J1', 'J2'], note: 'The jumpers, red and dashed, short out K3 21-22 and K2 21-22. A start in star looks completely normal.' },
              { plc: { MAIN: true, STAR: false, DELTA: true }, wait: 100, hl: ['K2', 'K3', 'Q1'], note: 'The changeover in one scan. K2 is still arcing as K3 closes, and the two of them connect phases together. The short-circuit current trips the motor breaker -Q1 within milliseconds. With the interlock contacts in place, K3 could not have been energised until K2 had physically opened; with the jumpers, only the program stands between the supply and a short.' },
            ],
          },
        },
        {
          type: 'quiz',
          id: 's2.5.4.q1',
          quiz: {
            kind: 'pick',
            question: 'On the power circuit, click the contactor contacts that make the star point.',
            diagram: starDeltaDrawing(),
            sheets: ['pwr'],
            answer: ['K2main'],
            explain: 'K2\'s three poles short the U2, V2 and W2 ends of the windings together: that junction is the star point. K1 feeds the other ends from the supply, and K3 replaces the star point with connections to the next phase, which is delta.',
          },
        },
        {
          type: 'text',
          title: 'Programming the sequence',
          body: `The program is a small sequence in time, and timers are exactly what it needs:

1. **Start**: MAIN and STAR together. MAIN is the familiar seal-in.
2. **Star time**: a TON started by MAIN. While it runs, STAR stays on. Real motors need 3 to 10 s here, set by measuring how long the pump takes to reach speed.
3. **Pause**: when the star time is over, STAR drops, and a second TON gives the arc time to die, typically 50 to 100 ms.
4. **Delta**: once the pause is over, DELTA.

Each contactor rung also gets a software interlock, [/DELTA] in the STAR rung and [/STAR] in the DELTA rung, so that even a mistake elsewhere in the program can never command both at once. That makes **three** independent protections: the software interlock, the pause, and the hardwired NC contacts on the drawing. Professionals keep all three, because each one fails in a different way. Software can be edited online by somebody in a hurry, timers can be shortened by an optimist, and jumpers get left in cabinets. In 2.7 you will meet the same three layers on the gate's reversing drive.`,
        },
        {
          type: 'animation',
          body: 'The intended sequence on a time line: star for 3 s, a 100 ms pause, then delta.',
          anim: {
            kind: 'timing',
            duration: 4000,
            signals: [
              { name: 'START', points: [[0, false], [200, true], [400, false]] },
              { name: 'MAIN', points: [[0, false], [200, true]] },
              { name: 'STAR', points: [[0, false], [200, true], [3200, false]] },
              { name: 'DELTA', points: [[0, false], [3300, true]] },
            ],
            steps: [
              { upTo: 400, mark: { at: 200, label: 'Start' }, note: 'Start pressed: MAIN and STAR switch on in the same scan, and T_STAR begins to time.' },
              { upTo: 3200, mark: { at: 3200, label: 'T_STAR done' }, note: 'For 3 s the motor runs up in star. At 3.2 s T_STAR.Q turns on, which drops STAR and starts T_PAUSE.' },
              { upTo: 3300, mark: { at: 3300, label: 'pause over' }, note: 'For 100 ms neither STAR nor DELTA is commanded. K2 opens and its arc dies.', calc: 'K2 opening + arc ≈ 10 + 15 ms\npause 100 ms ⇒ 75 ms margin' },
              { upTo: 4000, note: 'T_PAUSE.Q turns on and DELTA follows. K3 still needs about 30 ms to pull in, so the windings are in delta a little after 3.33 s.' },
            ],
          },
        },
        {
          type: 'quiz',
          id: 's2.5.4.q2',
          quiz: {
            kind: 'predict',
            question: 'The program changes over in one scan: STAR := MAIN AND NOT T_STAR.Q, DELTA := T_STAR.Q. Somebody has left the jumpers bridging the interlock contacts. Predict.',
            plant: 'wiredStarDelta',
            src: sdNoPause,
            steps: [
              { at: 0, set: { START: true }, fault: { jumpers: true }, note: 'Start (interlocks bridged)' },
              { at: 200, set: { START: false } },
            ],
            ask: [
              { key: 'M1.star', at: 1000, label: 'Motor running in star at 1 s' },
              { key: 'SHORT', at: 3500, label: 'Short circuit at 3.5 s' },
              { key: 'M1', at: 4000, label: 'Motor running at 4 s' },
            ],
            show: ['MAIN', 'STAR', 'DELTA', 'SHORT', 'M1'],
            explain: 'The start in star is normal. At 3 s the program drops STAR and raises DELTA in the same scan. K3 needs about 30 ms to close, K2 opens in a few milliseconds, but its arc keeps conducting for another 15 ms: in the sim the two overlap, the phases are shorted through K2 and K3, and Q1 trips. The motor stops. With the interlock contacts intact the same program would have got away with it, which is exactly why a missing pause can survive commissioning and fail years later.',
          },
        },
        {
          type: 'exercise',
          id: 's2.5.4.ex1',
          exercise: {
            task: `Program the star-delta starter so that it is safe even with the hardwired interlocks bridged:

- **S1** starts the motor; **S0** stops it, Stop wins; the overload stops it, with no restart after the reset
- the motor starts in **star** (MAIN and STAR), stays in star for **3 s**, then changes over to **delta** (MAIN and DELTA)
- between STAR dropping and DELTA rising there is a pause of **100 ms** with neither commanded
- STAR and DELTA are never commanded in the same scan, even if a timer is changed later: put a software interlock in both rungs
- **LAMP_RUN** is lit while MAIN is on

A hidden test runs your program with the interlock contacts bridged.`,
            plant: 'wiredStarDelta',
            starter: sdNoPause,
            solution: sdSolution,
            hint: 'Two TONs: T_STAR started by MAIN, and T_PAUSE started by T_STAR.Q. STAR is MAIN AND NOT T_STAR.Q; DELTA is MAIN AND T_PAUSE.Q. Add [/DELTA] in the STAR rung and [/STAR] in the DELTA rung.',
            show: ['START', 'STOP', 'MAIN', 'STAR', 'DELTA', 'SHORT'],
            requires: [{ pattern: TON_USED, message: 'Use TON timers for the star time and the pause.' }],
            scenarios: [
              {
                name: 'Star, pause, delta',
                steps: [
                  { at: 0, set: { START: true } },
                  { at: 200, set: { START: false } },
                  { at: 500, expect: { MAIN: true, STAR: true, DELTA: false, 'M1.star': true, LAMP_RUN: true }, note: 'Running up in star' },
                  { at: 2900, expect: { STAR: true, DELTA: false } },
                  { at: 3030, expect: { STAR: false, DELTA: false }, hold: 60, note: 'The changeover pause' },
                  { at: 3300, expect: { STAR: false, DELTA: true, 'M1.delta': true }, note: 'Running in delta' },
                ],
              },
              {
                name: 'Stop and restart',
                steps: [
                  { at: 0, set: { START: true } },
                  { at: 200, set: { START: false } },
                  { at: 4000, set: { STOP: true } },
                  { at: 4200, set: { STOP: false } },
                  { at: 4300, expect: { MAIN: false, STAR: false, DELTA: false, M1: false }, hold: 500, note: 'Stopped' },
                  { at: 5000, set: { START: true } },
                  { at: 5200, set: { START: false } },
                  { at: 5500, expect: { STAR: true, DELTA: false }, note: 'A new start begins in star again' },
                  { at: 8400, expect: { DELTA: true } },
                ],
              },
              {
                name: 'Overload',
                steps: [
                  { at: 0, set: { START: true } },
                  { at: 200, set: { START: false } },
                  { at: 1000, fault: { trip: true } },
                  { at: 1100, expect: { MAIN: false, STAR: false, DELTA: false } },
                  { at: 1500, fault: { trip: false } },
                  { at: 1600, expect: { MAIN: false }, hold: 3000, note: 'No restart after the reset' },
                ],
              },
              {
                name: 'Interlock contacts bridged',
                hidden: true,
                steps: [
                  { at: 0, set: { START: true }, fault: { jumpers: true } },
                  { at: 200, set: { START: false } },
                  { at: 0, expect: { SHORT: false }, hold: 5000 },
                  { at: 5000, expect: { 'M1.delta': true } },
                ],
              },
            ],
          },
        },
      ],
    },
  ],
};
