// Stage 1.2: Digital I/O and 24 V. Field devices, thresholds, NC wiring and fail-safe, PNP/NPN and sinking/sourcing.
import { stage1Starter, stopWiring } from '../diagrams';
import { ramp, st } from '../helpers';
import type { Substage } from '../types';

const starter = st`
  (* Start/stop with overload protection *)
  MOTOR := (START OR MOTOR) AND STOP AND OL;
`;

// 1.2.1 thresholds: a clean 1 and 0, then crosstalk on an open wire, then a burnt contact
const noise = [7, 11, 9, 13, 8, 12, 10, 6, 12, 9, 14, 7, 11, 8, 13, 10, 9, 12, 7, 11];
const uIn: [number, number][] = [[0, 0.4], [100, 24], [250, 0.4], ...noise.map((v, k): [number, number] => [300 + k * 10, v]), [500, 0.4], [600, 18], [760, 0.4]];
const bitIn: [number, boolean][] = [[0, false], [100, true], [250, false], ...noise.map((v, k): [number, boolean] => [300 + k * 10, v >= 12]), [500, false], [600, true], [760, false]];

// 1.2.1 inrush and overload: start at 0.5 s, pump jams at 5 s, overload trips at 9 s
const amps: [number, number][] = [[0, 0], ...ramp(500, 48, 1100, 40, 100), ...ramp(1100, 40, 1500, 8, 100), [5000, 31], [9000, 0]];
const heat: [number, number][] = [[0, 0], ...ramp(500, 0, 1500, 30, 100), ...ramp(1500, 30, 5000, 36, 500), ...ramp(5000, 36, 9000, 100, 250), ...ramp(9000, 100, 12000, 85, 500)];

export const s1_2: Substage = {
  id: 's1.2',
  title: 'Digital I/O and 24 V',
  desc: 'Field devices, what a 1 looks like on a wire, why Stop is wired normally closed, and PNP versus NPN sensors.',
  lessons: [
    {
      id: 's1.2.1',
      title: 'The 24 V world',
      cards: [
        {
          type: 'text',
          title: 'On the other side of the terminals',
          body: `Everything beyond the PLC’s terminals is called the field, and it is far less tidy than a breadboard. On the input side there are **push buttons** with spring return, **selector switches** that stay where you turn them, mechanical limit switches that a moving part bumps into, **proximity sensors** that notice metal a few millimetres away, **photo-eyes** that notice anything breaking a light beam, and **float switches** riding on the liquid in a tank. On the output side there are **contactors** that switch motors, solenoid valves that move air or oil, and **pilot lamps** on the panel door.

Almost all of them talk to the PLC at **24 V DC**. The voltage is a compromise you can appreciate as an electronics engineer: low enough to be safe to touch, high enough that a few volts of noise picked up along a 50 metre cable, or a volt lost across a dirty contact, cannot flip a 0 into a 1. A 5 V logic level would be hopeless out there.`,
        },
        {
          type: 'text',
          title: 'What counts as a 1',
          body: `A 24 V **digital input** is a comparator with a forbidden zone, just like a CMOS input with its V_IL and V_IH thresholds. The standard for PLC hardware (IEC 61131-2) defines it for the common "type 1" input roughly like this: **15 to 30 V reads as 1, below 5 V reads as 0**, and anything in between is undefined. A healthy signal is nowhere near the edges.

Inside the card, each channel is a series resistor and the LED of an **optocoupler**. The field current, a few milliamps, lights the LED; a phototransistor on the other side tells the CPU. There is no copper between your sensors and the processor, so a miswired 230 V or a lightning surge on a field cable destroys an input channel instead of the whole controller. Most cards also filter the signal for a few milliseconds, which debounces mechanical contacts in hardware, at the price of a little delay.`,
        },
        {
          type: 'quiz',
          id: 's1.2.1.q1',
          quiz: {
            kind: 'mcq',
            question: 'An input that should be off sits on a long cable next to a variable-speed drive, and a meter shows 9 V on the terminal. What does the PLC read?',
            options: ['A reliable 0, because 9 V is less than half of 24 V', 'A reliable 1, because 9 V is well above 5 V', 'Nothing defined: 9 V is between the 0 and 1 thresholds, so it may read either, and may flicker', 'The input card shuts down to protect itself'],
            answer: 2,
            explain: 'Between about 5 V and 15 V a type 1 input is not guaranteed to read anything in particular, exactly like a CMOS gate between VIL and VIH. A signal there is a wiring fault to fix (screening, cable routing, a loose 0 V), not a value to program around.',
          },
        },
        {
          type: 'animation',
          body: 'Here is that input on a scope. The tall lane is the voltage on terminal %IX0.0, with the two thresholds drawn in; below it, the bit the PLC reads every scan.',
          anim: {
            kind: 'timing',
            duration: 800,
            signals: [
              { name: 'U at %IX0.0', type: 'REAL', points: uIn, range: [0, 30], guides: [{ v: 15, label: '15 V: a 1 above' }, { v: 5, label: '5 V: a 0 below' }], tall: true },
              { name: '%IX0.0', type: 'BOOL', points: bitIn },
            ],
            steps: [
              { upTo: 260, mark: { at: 100, label: 'switch closes' }, note: 'A healthy contact closes at 100 ms and puts 24 V on the terminal, nine volts clear of the 15 V threshold. It opens at 250 ms and the terminal falls to a few tenths of a volt, nearly five volts clear of the 5 V threshold. Margin on both sides is what makes a digital input digital.', calc: '24 V  ≥ 15 V → 1\n0.4 V ≤  5 V → 0' },
              { upTo: 520, mark: { at: 300, label: 'crosstalk' }, note: 'The switch stays open. But its cable runs for 40 m in the same tray as the output cable of a variable-speed drive, and capacitive coupling puts 6 to 14 V of rubbish on the open wire. That is the forbidden zone. Somewhere inside it, around 12 V on this particular card, sits the real switching point, and it differs from card to card and with temperature. The bit flickers: to the program, someone is pressing the button six times in 0.2 s.', calc: '5 V < U < 15 V → not defined\nmay read 0, may read 1, may flicker' },
              { upTo: 800, mark: { at: 600, label: 'burnt contact' }, note: 'Last, a worn contact with burnt silver drops 6 V across itself, and only 18 V reaches the terminal. The PLC still reads a perfect 1; it has no idea anything is wrong. An electrician who measures 18 V on a closed contact does, long before the margin is gone.', calc: 'margin to 15 V: 24 V → 9 V,  18 V → 3 V' },
              { upTo: 800, note: 'Both faults are wiring faults, and both are fixed with wiring: a screened cable or a separate tray for the crosstalk, a new contact for the burn. A filter in the program would only hide the symptom until the day it is not enough.' },
            ],
          },
        },
        {
          type: 'animation',
          body: 'The input filter has a second job. A mechanical contact does not close once: its silver tips hit, spring apart and hit again, like a dropped ball, for a millisecond or two.',
          anim: {
            kind: 'timing',
            duration: 100,
            signals: [
              { name: 'contact', type: 'BOOL', points: [[0, false], [20, true], [21, false], [22, true], [22.5, false], [23.5, true], [70, false], [71, true], [71.5, false]] },
              { name: 'filtered 3 ms', type: 'BOOL', points: [[0, false], [26.5, true], [74.5, false]] },
              { name: 'edges, raw', type: 'INT', points: [[0, 0], [20, 1], [22, 2], [23.5, 3], [71, 4]] },
              { name: 'edges, filtered', type: 'INT', points: [[0, 0], [26.5, 1]] },
            ],
            steps: [
              { upTo: 25, mark: { at: 20, label: 'press' }, note: 'One press of a button at 20 ms. The contact closes, bounces open, closes, bounces again, and only settles at 23.5 ms. Anything fast enough to watch the raw contact, a high-speed counter or an interrupt input, sees three presses.', calc: 'one press → 3 rising edges in 3.5 ms' },
              { upTo: 50, mark: { at: 26.5, label: 'filter passes it' }, note: 'The card’s filter only lets a new level through once it has been stable for 3 ms. The last bounce ended at 23.5 ms, so the clean edge comes out at 26.5 ms: exactly one edge, bought with 3 ms of delay.', calc: '23.5 ms + 3 ms = 26.5 ms' },
              { upTo: 100, mark: { at: 71, label: 'release bounces too' }, note: 'Releasing bounces as well, and the raw count reaches four for a single press. The filtered signal drops once, 3 ms after the contact has settled open.', calc: 'raw: 4 edges · filtered: 1 edge' },
              { upTo: 100, note: 'That is why the filter time is a setting, usually about 3 ms by default and adjustable on many cards: long for buttons and limit switches, very short for a fast encoder or the photo-eye from lesson 1.1, whose pulses the filter would otherwise swallow.' },
            ],
          },
        },
        {
          type: 'text',
          title: 'Outputs drive coils, not motors',
          body: `A PLC output is small. A typical transistor output switches 24 V at half an amp, a relay output a couple of amps. That is plenty for a lamp or a solenoid valve, and far too little for a 4 kW pump motor that draws 8 A at 400 V and five times that while it starts.

So the PLC drives the **coil** of a **contactor**, a heavy-duty relay whose main contacts switch the three phases of the motor. You know what an inductive load does when a transistor switches it off, and so do PLC makers: outputs have built-in clamping, and contactor coils often carry their own suppressor.

The contactor also has small **auxiliary contacts** that move with the main ones. Wired back to a PLC input, one of them tells the program what the contactor has really done, which, as you saw with the welded contactor, is not always what the program asked for. A contactor is a mechanical thing with mass and springs: it needs a few tens of milliseconds to pull in.`,
        },
        {
          type: 'program',
          body: `Watch both effects on the motor starter. Run the program and hold **START** for a second or so. In the timing diagram, **AUX** follows **MOTOR** a few scans late, the time the contactor needs to pull in. And look at **current**: the motor draws several times its running current while it accelerates, then settles. That starting current is why motor circuits need overload relays that tolerate a short surge but trip on a long one.`,
          plant: 'motorStarter',
          src: st`
            (* Jog with overload protection *)
            MOTOR := START AND STOP AND OL;
            LAMP_RUN := AUX;
          `,
          show: ['START', 'MOTOR', 'AUX', 'current', 'speed'],
        },
        {
          type: 'quiz',
          id: 's1.2.1.q2',
          quiz: {
            kind: 'predict',
            question: 'The same jog program, with the PLC scanning every 10 ms. Start is pressed at 0 s and held. The contactor needs about 30 ms to pull in after its coil is energised. Predict.',
            plant: 'motorStarter',
            src: st`
              MOTOR := START AND STOP AND OL;
              LAMP_RUN := AUX;
            `,
            steps: [{ at: 0, set: { START: true }, note: 'Start pressed and held' }],
            ask: [
              { key: 'MOTOR', at: 20, label: 'MOTOR at 20 ms' },
              { key: 'AUX', at: 20, label: 'AUX at 20 ms' },
              { key: 'LAMP_RUN', at: 100, label: 'LAMP_RUN at 100 ms' },
            ],
            show: ['START', 'MOTOR', 'AUX', 'LAMP_RUN'],
            explain: 'MOTOR is TRUE from the very first scan, but at 20 ms the contactor is still pulling in, so AUX is FALSE. By 100 ms it has closed and the lamp follows. Code that compares a command with its feedback must allow for this delay, or it raises false alarms on every start; timers in Stage 2 handle that.',
          },
        },
        {
          type: 'animation',
          body: 'One more thing the motor starter protects: the motor itself. The overload relay F2 sits in the power circuit and carries the full motor current through small heaters wrapped around bimetal strips. When the strips are hot enough they bend far enough to open F2’s normally closed contact, the one wired to the PLC input OL.',
          anim: {
            kind: 'timing',
            duration: 12000,
            signals: [
              { name: 'MOTOR', type: 'BOOL', points: [[0, false], [500, true], [9000, false]] },
              { name: 'current (A)', type: 'REAL', points: amps, range: [0, 50], guides: [{ v: 8, label: 'rated 8 A' }], tall: true },
              { name: 'F2 heat (%)', type: 'REAL', points: heat, range: [0, 130], guides: [{ v: 100, label: 'trip' }], tall: true },
              { name: 'OL', type: 'BOOL', points: [[0, true], [9000, false]] },
            ],
            steps: [
              { upTo: 1600, mark: { at: 500, label: 'start' }, note: 'The pump starts at 0.5 s. A motor at standstill is close to a short circuit, so for about a second it draws 48 A, six times its rated current, until it has run up to speed. The bimetal warms by about a third: a big current, but for too short a time to trip.', calc: 'heating ∝ I² × t\n48 A for about 1 s → 30 %' },
              { upTo: 5000, note: 'Running at its rated 8 A, the motor heats the strips only slowly, and they settle well below the trip point. A healthy motor could run like this for years.' },
              { upTo: 9100, mark: { at: 5000, label: 'pump jams' }, note: 'At 5 s a rag wraps round the impeller and the pump jams. The current jumps to 31 A and stays there. No fuse would blow at 31 A, but the windings are heating up four times faster than they can cool, and in a minute or so the insulation would be cooked. The bimetal climbs steadily towards the trip point.', calc: '(31 A / 8 A)² ≈ 15 × the normal heating' },
              { upTo: 12000, mark: { at: 9000, label: 'F2 trips' }, note: 'At 9 s the strips bend far enough: F2 opens its contact and OL drops to FALSE. The program, MOTOR := ... AND OL, drops the output on the next scan, K1 opens and the current stops. The strips cool slowly, and F2 cannot be reset until they have. The relay judges current and time together, which is exactly what tells a start from a jam.' },
            ],
          },
        },
      ],
    },
    {
      id: 's1.2.2',
      title: 'Why Stop is wired normally closed',
      cards: [
        {
          type: 'text',
          title: 'The stop button that did nothing',
          body: `A conveyor in a packing hall has a stop button wired the way your instinct says: **normally open**. Press it, the contact closes, 24 V reaches the input, the program sees TRUE and stops the belt. It passes every commissioning test.

Months later, vibration works one screw loose in a terminal box, and the wire to the stop button slips out. Nothing happens. The belt runs, the button looks fine, and the input reads FALSE, which is exactly what it reads every day. Then a sleeve gets caught in the belt, someone slams the stop button, and the PLC sees... FALSE. Nothing has changed, so nothing stops.

The design was not wrong in logic. It was wrong in how it fails. A broken wire, a loose terminal, a blown fuse and a dead power supply all produce the same thing on a digital input: no current, a 0. If 0 means "everything is fine", every one of those failures is silent.`,
        },
        {
          type: 'text',
          title: 'Fail-safe: let the healthy state carry current',
          body: `The cure is to turn the logic around. Wire the stop button with a **normally closed** contact: while nobody touches it, current flows and the input reads **TRUE**; pressing it opens the contact and the input drops to FALSE. Now every failure mode, the broken wire, the loose screw, the blown fuse, looks exactly like someone pressing Stop. The machine stops, and it refuses to start until the fault is fixed.

That principle is called **fail-safe**, and it runs through the whole discipline: anything that stops a machine or protects people is wired so that the loss of the signal means "stop". The overload relay on the motor starter works the same way: its contact is closed while the motor is healthy, so its input \`OL\` reads TRUE until it trips. Float switches that prevent an overflow, guard door switches, pressure switches for safety: all of them are wired normally closed.

In the program this means the tag is TRUE when things are **OK**. Many plants make that explicit in the name, \`STOP_OK\` or \`ESTOP_HEALTHY\`, so that nobody writes \`NOT STOP\` by reflex.`,
        },
        {
          type: 'animation',
          body: 'Here are both designs side by side on one input card: S3, wired normally open as in the packing hall, and S0, wired normally closed. Watch the small LEDs on the PLC terminals; they are all the PLC knows.',
          anim: {
            kind: 'schematic',
            diagram: stopWiring(),
            steps: [
              { hl: ['S3', 'S0'], note: 'At rest. S3’s contact is open, so STOP_NO is dark. S0’s contact is closed and carries current, so STOP_NC is lit. Two inputs, two opposite resting values.', calc: 'STOP_NO = 0 means OK\nSTOP_NC = 1 means OK' },
              { ops: { S3: true }, hl: ['S3'], note: 'Press S3: its contact closes and STOP_NO lights. A 1 means "stop".' },
              { ops: { S3: false, S0: true }, hl: ['S0'], note: 'Release S3 and press S0: its contact opens and STOP_NC goes dark. A 0 means "stop". While every wire is whole, both designs work equally well.' },
              { ops: { S0: false }, brk: { W_STOP_NO: true }, hl: ['S3'], note: 'Now vibration loosens the terminal on S3’s wire. Look at the LED: nothing changes. STOP_NO was dark before and it is dark now. No alarm, no symptom, nothing for anyone to notice.' },
              { ops: { S3: true }, hl: ['S3'], note: 'The day someone needs it, S3 is pressed. The contact closes, but the current cannot reach the terminal past the break. STOP_NO stays dark and the belt keeps running.', calc: 'pressed + broken wire → 0 = "all OK"' },
              { ops: { S3: false }, brk: { W_STOP_NO: false, W_STOP_NC: true }, hl: ['S0'], note: 'The same break on S0’s wire. STOP_NC goes dark at once, exactly as if S0 had been pressed. The machine stops, refuses to start, and someone goes looking for the fault. A loud failure is the safe one.', calc: 'broken wire → 0 = "stop"' },
            ],
          },
        },
        {
          type: 'program',
          body: `This is the classic start/stop program. \`MOTOR\` appears on both sides of the assignment: once it is TRUE it keeps itself TRUE, until \`STOP\` or \`OL\` breaks the chain. You will build it from relays in lesson 1.3; for now, run it, start the motor, and then break the stop wire with the fault switch below the plant. Try to start the motor again.`,
          plant: 'motorStarter',
          src: starter,
          show: ['START', 'STOP', 'MOTOR', 'AUX'],
          faults: true,
        },
        {
          type: 'quiz',
          id: 's1.2.2.q1',
          quiz: {
            kind: 'predict',
            question: 'The start/stop program is running. The motor is started, and a second later the stop button’s wire breaks. Then the operator tries Start again.',
            plant: 'motorStarter',
            src: starter,
            steps: [
              { at: 0, set: { START: true }, note: 'Start pressed' },
              { at: 200, set: { START: false }, note: 'Start released' },
              { at: 1000, fault: { stopWireBreak: true }, note: 'The wire to the stop button breaks' },
              { at: 2000, set: { START: true }, note: 'The operator presses Start again' },
              { at: 2300, set: { START: false }, note: 'Start released' },
            ],
            ask: [
              { key: 'MOTOR', at: 500, label: 'MOTOR at 0.5 s' },
              { key: 'MOTOR', at: 1200, label: 'MOTOR at 1.2 s, after the wire broke' },
              { key: 'MOTOR', at: 2200, label: 'MOTOR at 2.2 s, while Start is held' },
            ],
            show: ['START', 'STOP', 'MOTOR'],
            explain: 'The broken wire makes STOP read FALSE, exactly as if the button were pressed, so the motor stops at once and cannot be restarted. That is the whole point: the fault is loud, and the machine stays in its safe state until an electrician fixes it.',
          },
        },
        {
          type: 'quiz',
          id: 's1.2.2.q2',
          quiz: {
            kind: 'mcq',
            question: 'A tank has a high-level float switch whose job is to close the inlet valve before the tank overflows. How should it be wired?',
            options: [
              'Normally open, closing at high level: it is the cheapest',
              'Normally closed, opening at high level, so that a broken wire also closes the inlet',
              'Normally open, because then the PLC reads TRUE at high level, which is easier to program',
              'It does not matter with a PLC, the program can invert it',
            ],
            answer: 1,
            explain: 'The float protects against an overflow, so losing its signal must mean "high level": with a normally closed contact a cut cable closes the inlet. The program can invert any signal, but it cannot tell a healthy 0 from a broken wire. Only the wiring can make failures safe.',
          },
        },
        {
          type: 'quiz',
          id: 's1.2.2.q3',
          quiz: {
            kind: 'fill',
            question: 'Complete the sentence about a normally closed stop button.',
            template: 'It reads ___ while nobody touches it, and ___ when it is pressed or its wire breaks.',
            answers: ['TRUE|1|true|on|ON', 'FALSE|0|false|off|OFF'],
            explain: 'The healthy state carries current, so it reads TRUE. Pressing the button and losing the wire both interrupt the current and read FALSE, which is the safe state.',
          },
        },
        {
          type: 'animation',
          body: 'The overload contact is wired the same way, and for the same reason. Here is the pump starter running.',
          anim: {
            kind: 'schematic',
            diagram: stage1Starter(),
            steps: [
              { plc: { MOTOR: true, LAMP_RUN: true }, hl: ['F2'], note: 'K1 is pulled in and the motor runs. On the input side, F2’s contact 95-96 is closed, so OL is lit: TRUE means the motor is healthy.' },
              { trip: { F2: true }, wait: 5, hl: ['F2'], note: 'The pump jams and F2 trips. In the power circuit nothing has opened yet: an overload relay has no main contacts of its own. It only opens 95-96, and the OL LED goes dark.' },
              { plc: { MOTOR: false, LAMP_RUN: false, LAMP_FAULT: true }, hl: ['K1', 'M1', 'H2'], note: 'At the next scan the program sees OL = FALSE. MOTOR goes to 0, K1 drops out and opens the motor circuit, and the red fault lamp H2 lights.', calc: 'MOTOR := (START OR MOTOR) AND STOP AND OL\n      := (0 OR 1) AND 1 AND 0 = 0' },
              { ops: { S1: true }, hl: ['S1'], note: 'The operator presses Start. START lights, but OL is still FALSE, so the result is still 0 and the motor stays off. If the wire from F2 broke instead of the relay tripping, the PLC would see the very same dark LED and do the very same thing.' },
            ],
          },
        },
        {
          type: 'caution',
          body: `A real **emergency stop** is not only a PLC input. Standards such as ISO 13850 and ISO 13849 require it to cut the hazardous energy through hardware: a safety relay or a certified safety PLC that removes power from the contactors even if the ordinary PLC has crashed or been programmed badly. The normal PLC also reads the E-stop, so that it knows what happened and can stop its sequence cleanly, but it is never the only thing between a person and a moving machine.`,
        },
        {
          type: 'exercise',
          id: 's1.2.2.ex1',
          exercise: {
            task: `You have inherited this pump starter. The previous programmer treated \`STOP\` and \`OL\` as if they were normally open, and the motor will not even start. Fix the program so that:

- Start starts the motor, it keeps running after Start is released, and Stop stops it
- a broken stop wire stops the motor and prevents a restart
- an overload trip stops the motor, and the red **LAMP_FAULT** lights while the overload relay is tripped
- the green **LAMP_RUN** shows the contactor’s real state`,
            plant: 'motorStarter',
            starter: st`
              (* Inherited: treats Stop and the overload relay as normally open *)
              MOTOR := (START OR MOTOR) AND NOT STOP AND NOT OL;
              LAMP_RUN := AUX;
              LAMP_FAULT := OL;
            `,
            solution: st`
              (* STOP and OL are wired normally closed: TRUE means OK *)
              MOTOR := (START OR MOTOR) AND STOP AND OL;
              LAMP_RUN := AUX;
              LAMP_FAULT := NOT OL;
            `,
            hint: 'Both STOP and OL are TRUE while everything is healthy. Which NOTs should disappear, and which one should appear?',
            show: ['START', 'STOP', 'OL', 'MOTOR', 'AUX', 'LAMP_RUN', 'LAMP_FAULT'],
            scenarios: [
              {
                name: 'Start, release, stop',
                steps: [
                  { at: 0, set: { START: true } },
                  { at: 200, set: { START: false } },
                  { at: 400, expect: { MOTOR: true, LAMP_RUN: true, LAMP_FAULT: false }, note: 'Start released: the motor keeps running' },
                  { at: 600, set: { STOP: true } },
                  { at: 800, set: { STOP: false } },
                  { at: 900, expect: { MOTOR: false }, hold: 400, note: 'Stop pressed and released: the motor stays off' },
                ],
              },
              {
                name: 'Stop wire breaks while running',
                steps: [
                  { at: 0, set: { START: true } },
                  { at: 200, set: { START: false } },
                  { at: 1000, fault: { stopWireBreak: true } },
                  { at: 1100, expect: { MOTOR: false }, note: 'Wire broken: the motor must stop' },
                  { at: 1500, set: { START: true } },
                  { at: 1700, expect: { MOTOR: false }, note: 'Wire still broken: Start must not restart the motor' },
                  { at: 1800, set: { START: false } },
                ],
              },
              {
                name: 'Jammed pump trips the overload',
                steps: [
                  { at: 0, fault: { jam: true }, set: { START: true } },
                  { at: 200, set: { START: false } },
                  { at: 2400, within: 800, expect: { MOTOR: false, LAMP_FAULT: true }, note: 'Overload tripped: motor off, red lamp on' },
                ],
              },
            ],
          },
        },
      ],
    },
    {
      id: 's1.2.3',
      title: 'PNP, NPN, sinking and sourcing',
      cards: [
        {
          type: 'quiz',
          id: 's1.2.3.q1',
          quiz: {
            kind: 'mcq',
            question: 'A proximity sensor on a press has failed. From the stores you take one with the same size, thread and range, but its label says **NPN** where the old one said **PNP**. The PLC input card is a sinking card. You fit it and present a metal target. What happens?',
            options: ['It works exactly like the old one', 'The sensor’s own LED lights, but the PLC input never turns on', 'The PLC input card is damaged', 'The PLC input is permanently on'],
            answer: 1,
            explain: 'Hold on to your answer: the next cards show the current path, and why this sensor switches perfectly well and still cannot make the input read 1.',
          },
        },
        {
          type: 'text',
          title: 'Three wires and a transistor',
          body: `Most industrial sensors have three wires with standard colours: **brown** to +24 V and **blue** to 0 V, which simply power the sensor’s electronics, and **black**, the switched output. Inside, the output is a single transistor, and you already know both ways to build that switch.

A **PNP** sensor uses a high-side switch: when it detects, it connects the black wire to +24 V and pushes current out into the load. An **NPN** sensor uses a low-side switch, the open-collector output you have used on microcontroller boards: when it detects, it connects the black wire to 0 V and pulls current in. Neither output drives the other rail; when the sensor is off, the black wire just floats.

A switch on its own does nothing. Current needs a complete loop: from the supply, through the sensor’s switch, through the PLC input, and back to the supply. Which side of the input card goes where decides whether that loop can close.`,
        },
        {
          type: 'animation',
          body: 'Here is the European standard pairing: a PNP sensor on a **sinking** input card, whose common terminal M is tied to 0 V.',
          anim: {
            kind: 'wiring',
            sensor: 'PNP',
            card: 'sinking',
            steps: [
              { on: false, hl: 'none', note: 'No target in front of the sensor. Brown and blue power its electronics, but the output transistor is off: the black wire floats and no current flows into I0.' },
              { on: true, hl: 'path', note: 'A metal target arrives. The PNP transistor connects black to +24 V. Current flows out of the sensor, into terminal I0, through the input’s resistor and optocoupler LED, out of the common M and back to 0 V.', calc: 'I ≈ (24 V − 1.2 V LED) / 4.7 kΩ ≈ 4.9 mA' },
              { on: true, hl: 'led', note: 'That few milliamps lights the optocoupler inside the card and the channel LED on its front: the PLC reads 1. The sensor sources the current, the card sinks it to 0 V.' },
              { on: true, hl: 'common', note: 'Notice the common terminal M. It is the return path for every input on the card. If it is not connected to 0 V, nothing on the card can ever read 1, however well the sensors switch.' },
            ],
          },
        },
        {
          type: 'text',
          title: 'The words sinking and sourcing',
          body: `The names describe what the **card** does with the current, and they confuse everybody the first time. A **sinking** input sinks current to 0 V: its common goes to 0 V, so the input needs something that pushes current into it. That something is a PNP sensor, which is why the pairing is "PNP with sinking".

A **sourcing** input is the mirror image: its common goes to +24 V, current flows out of the input terminal, and it needs something that pulls current to 0 V. That is an NPN sensor.

The rule is easier to remember as a loop than as words: one side of the input must push, the other must pull. PNP pushes, so the card must pull to 0 V; NPN pulls, so the card must push from +24 V. Europe standardised on PNP with sinking inputs; NPN with sourcing inputs is common on Asian machines, and many modern cards let you choose by wiring the common either way.`,
        },
        {
          type: 'animation',
          body: 'Now the replacement from the opening question: an NPN sensor on the same sinking card.',
          anim: {
            kind: 'wiring',
            sensor: 'NPN',
            card: 'sinking',
            steps: [
              { on: false, hl: 'none', note: 'Same card, common M on 0 V. The new sensor is NPN: its transistor sits between black and 0 V.' },
              { on: true, hl: 'path', note: 'A target arrives and the sensor switches black to 0 V. But the other end of the input, the common, is also at 0 V. With 0 V on both sides there is no voltage across the input, no current and no 1. The sensor’s own LED lights perfectly, which is what makes this fault so baffling on site.' },
            ],
          },
        },
        {
          type: 'animation',
          body: 'Move the card’s common to +24 V and it becomes a **sourcing** card.',
          anim: {
            kind: 'wiring',
            sensor: 'NPN',
            card: 'sourcing',
            steps: [
              { on: false, hl: 'none', note: 'The common now sits on +24 V. With the NPN output off, black floats and nothing flows.' },
              { on: true, hl: 'path', note: 'The sensor switches black to 0 V. Current now flows from +24 V into the common, through the input LED, out of I0, through the sensor’s transistor and down to 0 V. The loop is closed and the input reads 1.' },
              { on: true, hl: 'led', note: 'An NPN sensor pulls, so the card must push: NPN needs a sourcing card.' },
            ],
          },
        },
        {
          type: 'animation',
          body: 'The fourth combination completes the set: a PNP sensor on that sourcing card.',
          anim: {
            kind: 'wiring',
            sensor: 'PNP',
            card: 'sourcing',
            steps: [
              { on: false, hl: 'none', note: 'The common is on +24 V, and the sensor is PNP: its transistor sits between +24 V and black.' },
              { on: true, hl: 'path', note: 'The sensor detects and switches black to +24 V. Now both ends of the input sit at +24 V. Two pushers and no puller: no voltage across the input, no current, no 1.' },
              { on: true, hl: 'common', note: 'The cure is never in the program. Move the card’s common to 0 V, if the card allows it, or fit a sensor of the other type. Check the label before you order a spare.', calc: 'PNP + sinking ✓   NPN + sourcing ✓\nPNP + sourcing ✗   NPN + sinking ✗' },
            ],
          },
        },
        {
          type: 'quiz',
          id: 's1.2.3.q2',
          quiz: {
            kind: 'mcq',
            question: 'An input card’s common terminal is wired to +24 V. Which three-wire sensor works with it?',
            options: ['PNP', 'NPN', 'Either: the PLC detects the type', 'Neither: the common must always go to 0 V'],
            answer: 1,
            explain: 'A common on +24 V makes a sourcing card: current flows out of the input terminal, so the sensor must pull the black wire to 0 V. That is an NPN output.',
          },
        },
        {
          type: 'quiz',
          id: 's1.2.3.q3',
          quiz: {
            kind: 'mcq',
            question: 'Commissioning a new machine: a PNP sensor’s LED lights when a target is present, and a meter shows 24 V between its black wire and 0 V, but the PLC input stays FALSE. The card is sinking. It is the same for every sensor on that card. What is the most likely fault?',
            options: ['All the sensors are faulty', 'The card’s common M is not connected to 0 V', 'The sensors should be NPN', 'A bug in the PLC program'],
            answer: 1,
            explain: 'The sensor is clearly switching: 24 V appears on black. The current has no way back, and since every input on the card is affected, the shared return path is the suspect. A missing common is one of the most common commissioning faults.',
          },
        },
        {
          type: 'quiz',
          id: 's1.2.3.q4',
          quiz: {
            kind: 'fill',
            question: 'Complete the rule.',
            template: 'A PNP sensor switches its black wire to ___ and needs a ___ input card.',
            answers: ['+24 V|24 V|+24V|24V|+24|24', 'sinking'],
            explain: 'PNP pushes current out at +24 V, so the card must sink it to 0 V.',
          },
        },
      ],
    },
  ],
};
