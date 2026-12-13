// Stage 2.2: From the drawing to the PLC. Where the hard-wired logic goes when a PLC arrives, how to
// read a PLC I/O drawing, translating a relay drawing into ladder by method, and one coil per output.
import { ovenDrawing } from '../../plants/wiredOven';
import { starterDrawing } from '../../plants/wiredStarter';
import { fanHeater } from '../diagrams';
import { ld } from '../helpers';
import type { Substage } from '../types';

const sealInWired = ld()`
// Start pulls MOTOR in; MOTOR's own contact holds it
[START]  [STOP]  [OL]  (MOTOR)
[MOTOR]  +.

// The green lamp reports the contactor itself
[AUX]  (LAMP_RUN)

// The red lamp: overload relay tripped
[/OL]  (LAMP_FAULT)
`;

const literalOven = ld()`
// A first attempt: every symbol copied as drawn
[/OL]  [/STOP]  [FAN_START]  (FAN)
.      .       +[FAN]       +.
[FAN]  [HEAT_SEL]  (HEATER)
[HEATER]  (LAMP_HEAT)
`;

const ovenSolution = ld()`
// Fan: stop-dominant seal-in behind the overload
[FAN_START]  [STOP]  [OL]  (FAN)
[FAN]  +.

// Heater: only while the fan runs (the old K1 43-44 permissive)
[FAN]  [HEAT_SEL]  (HEATER)

// Heater-on lamp
[HEATER]  (LAMP_HEAT)
`;

const doubleCoil = ld()`
// Run mode: Start, seal-in, Stop
[START]  [STOP]  [OL]  (MOTOR)
[MOTOR]  +.

// Added later for jogging
[JOG]  [START]  [STOP]  (MOTOR)
`;

const jogRun = ld()`
// Jog breaks the seal-in: in Jog the motor runs only while Start is held
[START]  ---     [STOP]  [OL]  (MOTOR)
[MOTOR]  [/JOG]  +.
`;

const ONE_MOTOR_COIL = '^(?![\\s\\S]*"kind":"normal","tag":"MOTOR"[\\s\\S]*"kind":"normal","tag":"MOTOR")';

export const s2_2: Substage = {
  id: 's2.2',
  title: 'From the drawing to the PLC',
  desc: 'Where the copper logic goes when a PLC arrives, how to read a PLC I/O drawing, translating relay drawings into ladder by method, and why every output gets exactly one coil.',
  lessons: [
    {
      id: 's2.2.1',
      title: 'Where the logic went',
      cards: [
        {
          type: 'text',
          title: 'The same motor, wired twice',
          body: `In 2.1 you traced the hard-wired starter: Stop, Start and the seal-in contact K1 13-14 were connected in copper, and that copper **was** the program. Change the behaviour, and an electrician came with a screwdriver and a new drawing.

When a PLC arrives, the drawing changes character completely. Every field device gets its own short, dumb path: from L+, through the button or sensor contact, to one terminal of a **digital input** card. Every load gets its own path too: from a terminal of an output card, through the contactor coil or the lamp, to M. Nothing connects a button to a coil any more. The logic between them has moved into the program.

You have seen this happen in electronics. A board of 74HC gates becomes a microcontroller: the pins stay where they were, the gates disappear, and the logic becomes firmware. The consequence is the same here and it matters on the shop floor: **the drawing now tells you only how things are connected, and the program tells you how they behave**. To troubleshoot a PLC machine you need both, and this lesson teaches you to read the first one.`,
        },
        {
          type: 'quiz',
          id: 's2.2.1.q1',
          quiz: {
            kind: 'pick',
            question: 'Here is the PLC version of the starter. The PLC is powered, nobody touches anything, and the program has not switched any output on. Predict before you look closely: click every input terminal whose status LED is lit.',
            diagram: starterDrawing(),
            sheets: ['io'],
            answer: ['I_STOP', 'I_OL'],
            explain: 'S0 and F2 95-96 are normally closed contacts, so at rest they conduct and put 24 V on %IX0.0 and %IX0.2: STOP and OL read TRUE. Start is open, the K1 auxiliary contact is open because K1 is not pulled in, and the Jog selector is on Run. A healthy machine at rest always shows its NC inputs lit. If STOP is dark at rest, someone is pressing it or the wire is broken, and either way the machine must not start.',
          },
        },
        {
          type: 'animation',
          body: 'Now follow one start and one stop through the drawing. The program is not shown here: when an output switches on, that is the program deciding, in the few milliseconds of one scan.',
          anim: {
            kind: 'schematic',
            diagram: starterDrawing(),
            steps: [
              {
                hl: ['S0', 'F2'],
                note: 'At rest the status LEDs of STOP and OL are lit, because their contacts are normally closed. That is the fail-safe wiring of Stage 1, seen on the drawing: if a wire to S0 breaks, %IX0.0 loses its 24 V and the PLC reads it as Stop pressed.',
                calc: 'path 1: L+ → S0 11-12 (closed) → %IX0.0 → M  ⇒ STOP = TRUE\npath 2: L+ → S1 13-14 (open)              ⇒ START = FALSE\npath 3: L+ → F2 95-96 (closed) → %IX0.2  ⇒ OL = TRUE',
              },
              {
                ops: { S1: true },
                hl: ['S1'],
                note: 'The operator presses S1. 24 V reaches %IX0.1 and its LED lights. And nothing else happens. There is no copper from S1 to K1 any more: an input is only information, and the PLC will read it at the start of its next scan.',
              },
              {
                plc: { MOTOR: true, LAMP_RUN: true },
                hl: ['K1'],
                note: 'Within one scan the program solves its rung and writes MOTOR. The output terminal %QX0.0 switches 24 V to the K1 coil, the main contacts close in the power circuit, and the motor runs. K1 also closes its auxiliary contact 13-14, so the AUX input lights: the contactor is reporting back.',
                calc: 'press S1 → START read: ≤ 1 scan (10 ms)\nrung solved, MOTOR written: same scan\nK1 coil energised → contacts closed: ≈ 30 ms\nK1 13-14 → AUX = TRUE: read at the next scan',
              },
              {
                ops: { S1: false },
                note: 'The operator lets go. START goes dark, but MOTOR stays on. Look for the seal-in contact on the drawing: it is not there. The memory now lives in the program, as a MOTOR contact in parallel with START, and nothing on the drawing can tell you why the motor keeps running.',
              },
              {
                ops: { S0: true },
                hl: ['S0'],
                note: 'Press Stop. S0 opens, %IX0.0 loses its 24 V, and the STOP LED goes dark. The PLC sees STOP = FALSE.',
              },
              {
                plc: { MOTOR: false, LAMP_RUN: false },
                note: 'In the next scan the rung loses power and MOTOR is written FALSE. The output drops, K1 falls out, the motor coasts down, and AUX goes dark a few milliseconds later. Every link in the chain has its own LED or indicator, and that is exactly how you will troubleshoot it.',
              },
            ],
          },
        },
        {
          type: 'text',
          title: 'Reading a PLC I/O drawing',
          body: `Read each path of an I/O drawing as one sentence, top to bottom. For an input: "from L+, through **S0** contact 11-12, to terminal **%IX0.0** of PLC **-A1**". For an output: "from terminal **%QX0.0**, through the coil **A1-A2** of K1, to M". The address printed at the terminal is the link between the drawing and the program: it is the name under which the program sees that wire.

Two habits make you fast. First, look at the contact symbol of each input: an NC device means its input is **TRUE at rest**, and the program will use a normally open contact to ask "is it healthy?". Second, check what each **status LED** tells you. The LED on an input card shows the voltage at the terminal, measured before the program sees it. An LED that matches the field device but a program that disagrees points into the PLC. An LED that disagrees with the device points into the wiring.

Finally, notice the fourth input. The K1 auxiliary contact 13-14 is wired back to %IX0.3 as **AUX**. This is a **feedback contact**, and it exists because the output only says what the PLC *commanded*; AUX says what the contactor *did*. It is the same reason you read back a GPIO pin after writing its register on a microcontroller: a driver can fail, a coil can burn out, and contacts can weld.`,
        },
        {
          type: 'quiz',
          id: 's2.2.1.q2',
          quiz: {
            kind: 'mcq',
            question: 'An operator reports that Start does nothing. You open the cabinet and press S1 while watching the PLC. The START LED lights, but the MOTOR output LED stays dark. Where do you look next?',
            options: [
              'At the program: the input arrives, but the logic does not switch MOTOR on, for example because STOP or OL reads FALSE',
              'At the wire from S1 to %IX0.1',
              'At the K1 coil and its wiring to M',
              'At the main contacts of K1 in the power circuit',
            ],
            answer: 0,
            explain: 'The START LED proves that the button and its wire work: 24 V reaches the terminal. The MOTOR LED being dark means the PLC never switched the output on, so the fault is in the decision, not in the wiring. Check the other conditions of the rung first: a broken Stop wire or a tripped overload makes STOP or OL FALSE and blocks the rung, exactly as intended.',
          },
        },
        {
          type: 'quiz',
          id: 's2.2.1.q3',
          quiz: {
            kind: 'mcq',
            question: 'Another day: the MOTOR output LED is lit, but K1 does not pull in and the AUX LED stays dark. Which part do you suspect?',
            options: [
              'The output path: the wire from %QX0.0 to A1, the K1 coil itself, or its return from A2 to M',
              'The program',
              'The Start button',
              'The overload relay F2',
            ],
            answer: 0,
            explain: 'The output LED shows that the PLC is commanding the output, so the program and every input before it are fine. Between the terminal and M there are only a wire, the coil and the return wire. Measure 24 V at A1-A2: present means a burnt coil, absent means a broken wire. This is what the feedback contact is for: a program can compare MOTOR with AUX and raise an alarm by itself.',
          },
        },
        {
          type: 'program',
          body: `Here is the starter's program running on the drawing. Press and hold **S1** on the drawing, release it, then press **S0**. Then switch the view to **3D** in the corner of the plant: the same machine as built, with the DI and DO cards, the contact indicator of -K1 (O or I), and the motor shaft. Every device carries the tag of the drawing. Finally, tick **K1 contacts welded** while the motor runs and press Stop: look at MOTOR and at AUX.`,
          plant: 'wiredStarter',
          src: sealInWired,
          show: ['START', 'STOP', 'OL', 'AUX', 'MOTOR'],
          faults: true,
        },
        {
          type: 'quiz',
          id: 's2.2.1.q4',
          quiz: {
            kind: 'pick',
            question: 'K1 has welded. Click the one field contact that lets the program notice it.',
            diagram: starterDrawing(),
            sheets: ['io'],
            state: [{ ops: { S1: true }, plc: { MOTOR: true } }, { ops: { S1: false }, weld: { K1: true } }, { ops: { S0: true }, plc: { MOTOR: false } }],
            answer: ['K1aux'],
            explain: 'The welded armature holds every contact of K1 in its pulled-in position, auxiliary ones included, so K1 13-14 stays closed and AUX stays TRUE while MOTOR is FALSE. That disagreement, a **discrepancy**, is impossible on a healthy starter. A program that watches for it can light an alarm and, on a real machine, trip an upstream breaker.',
          },
        },
        {
          type: 'exercise',
          id: 's2.2.1.ex1',
          exercise: {
            task: `A slurry pump once ran dry for a whole weekend because its contactor had welded: the PLC had switched MOTOR off on Friday evening, and nobody noticed that the pump kept turning. Write the starter program so that this cannot go unnoticed again:

- **S1** starts the pump and it keeps running; **S0** stops it, and Stop wins if both are pressed
- an overload trip stops the pump, and it must not restart by itself after the reset
- **LAMP_RUN** shows the contactor's real state, from its **feedback contact**
- **LAMP_FAULT** lights while the overload is tripped, **or** while the contactor is pulled in although the PLC is not commanding it

One honest detail: on every normal stop the contactor needs about 30 ms to drop out, so for three scans your fault lamp will see AUX still TRUE with MOTOR already FALSE, and it will blink. In 2.5 a timer will filter that out.`,
            plant: 'wiredStarter',
            starter: sealInWired,
            solution: ld()`
              // Stop-dominant seal-in behind the overload
              [START]  [STOP]  [OL]  (MOTOR)
              [MOTOR]  +.

              // The green lamp reports the contactor itself
              [AUX]  (LAMP_RUN)

              // Red lamp: overload tripped, or the contactor is in although not commanded
              [/OL]  ---      (LAMP_FAULT)
              [AUX]  [/MOTOR] +.
            `,
            hint: 'The fault lamp has two reasons to light, so it is one rung with two parallel paths. The second path is a series pair: AUX is TRUE while MOTOR is FALSE.',
            show: ['START', 'STOP', 'MOTOR', 'AUX', 'LAMP_RUN', 'LAMP_FAULT'],
            scenarios: [
              {
                name: 'Normal start and stop',
                steps: [
                  { at: 0, set: { START: true } },
                  { at: 200, set: { START: false } },
                  { at: 400, expect: { MOTOR: true, LAMP_RUN: true, LAMP_FAULT: false }, note: 'Running: green lamp on, no fault' },
                  { at: 600, set: { STOP: true } },
                  { at: 800, set: { STOP: false } },
                  { at: 900, expect: { MOTOR: false, LAMP_RUN: false, LAMP_FAULT: false }, hold: 400, note: 'Stopped normally: both lamps off' },
                ],
              },
              {
                name: 'Welded contactor',
                steps: [
                  { at: 0, set: { START: true } },
                  { at: 200, set: { START: false } },
                  { at: 500, fault: { weldK1: true } },
                  { at: 600, set: { STOP: true } },
                  { at: 800, set: { STOP: false } },
                  { at: 900, expect: { MOTOR: false, AUX: true, LAMP_FAULT: true }, hold: 400, note: 'MOTOR is off but K1 is still in: the red lamp must light' },
                ],
              },
              {
                name: 'Overload trip, reset, no restart',
                steps: [
                  { at: 0, set: { START: true } },
                  { at: 200, set: { START: false } },
                  { at: 500, fault: { trip: true } },
                  { at: 700, expect: { MOTOR: false, LAMP_FAULT: true }, note: 'Tripped: pump off, red lamp on' },
                  { at: 1000, fault: { trip: false } },
                  { at: 1200, expect: { MOTOR: false, LAMP_FAULT: false }, hold: 500, note: 'Reset: the lamp goes out and the pump stays off' },
                ],
              },
              {
                name: 'Stop wins',
                hidden: true,
                steps: [
                  { at: 0, set: { START: true, STOP: true } },
                  { at: 50, expect: { MOTOR: false }, hold: 300 },
                ],
              },
            ],
          },
        },
      ],
    },
    {
      id: 's2.2.2',
      title: 'Translating a drawing into ladder',
      cards: [
        {
          type: 'text',
          title: 'A panel to replace',
          body: `A drying oven in a ceramics plant still runs on relays. A circulation fan, contactor K1, blows hot air over the product; a heater bank, contactor K2, heats it. The one rule that matters is that the heater must **never** run without the fan: still air around a 9 kW element overheats it within a minute and scorches whatever is on the racks. The relay panel enforces this with a **permissive**, K1 43-44 in the heater's path, which you met in 2.1.

The relays are worn and the plant wants the oven on the PLC network. Your job: move the logic into the PLC, keeping exactly the behaviour the operators know. Operate the old drawing below until you could explain every path out loud. Start the fan, switch the heater on, stop, trip the overload.`,
        },
        {
          type: 'schematic',
          body: 'The old relay drawing of the oven. Hold S1, click the selector S2, press S0, click F2 to trip it.',
          diagram: fanHeater(),
        },
        {
          type: 'text',
          title: 'A first attempt',
          body: `A colleague did the translation in ten minutes, copying every symbol exactly as drawn: the overload contact F2 95-96 and the Stop button are drawn normally closed, so they became normally closed contacts in the ladder.

\`\`\`ladder
[/OL]  [/STOP]  [FAN_START]  (FAN)
.      .       +[FAN]       +.
[FAN]  [HEAT_SEL]  (HEATER)
[HEATER]  (LAMP_HEAT)
\`\`\`

It looks like a faithful copy of the drawing. Before you run it, predict what happens.`,
        },
        {
          type: 'quiz',
          id: 's2.2.2.q1',
          quiz: {
            kind: 'predict',
            question: 'The literal copy runs on the new PLC wiring of the oven. The operator holds Fan start for half a second, then switches the heater selector on. Predict.',
            plant: 'wiredOven',
            src: literalOven,
            steps: [
              { at: 0, set: { FAN_START: true }, note: 'Fan start pressed' },
              { at: 500, set: { FAN_START: false, HEAT_SEL: true }, note: 'released; heater selector on' },
            ],
            ask: [
              { key: 'STOP', at: 200, label: 'STOP input at 0.2 s' },
              { key: 'FAN', at: 200, label: 'FAN at 0.2 s' },
              { key: 'HEATER', at: 1000, label: 'HEATER at 1 s' },
            ],
            show: ['FAN_START', 'STOP', 'OL', 'FAN', 'HEATER'],
            explain: 'S0 is wired normally closed, so STOP is TRUE at rest, and the contact [/STOP] asks "is STOP FALSE?". It never is unless someone presses Stop, so the fan never starts and the heater never gets its permissive. The same goes for [/OL]. The drawing shows how a device is wired; the ladder asks a question about a bit. Copying symbols mixes up the two.',
          },
        },
        {
          type: 'text',
          title: 'The method',
          body: `Translate by meaning, not by shape. Four steps, every time:

1. **List the field devices and their inputs.** Each button, selector, limit switch and overload contact becomes one input. Write down its value *at rest*: a device wired NC reads TRUE at rest.
2. **One rung per coil.** Every coil on the drawing that stays (here K1 and K2) becomes one output and one rung. Coils that existed only to do logic (helper relays) become internal bits.
3. **For each contact, ask when it conducts.** In the drawing, S0 11-12 conducts while Stop is *not* pressed. In the PLC, STOP is TRUE while Stop is not pressed. So the ladder contact that conducts in the same situation is the normally **open** contact [STOP].
4. **Contacts of coils become contacts of output bits.** The seal-in K1 13-14 becomes [FAN] in parallel with Start. The permissive K1 43-44 becomes [FAN] in the heater rung. A lamp fed by a contactor contact becomes a rung driven by that output, or better, by its feedback input.

| On the drawing | Wired to the PLC | Input at rest | Ladder contact |
|---|---|---|---|
| Stop S0, NC 11-12 | its NC contact | TRUE | [STOP] |
| Start S1, NO 13-14 | its NO contact | FALSE | [FAN_START] |
| Overload F2 95-96, NC | its NC contact | TRUE | [OL] |
| Seal-in K1 13-14 | not wired: logic | n/a | [FAN] |
| Permissive K1 43-44 | not wired: logic | n/a | [FAN] |

The rule underneath: **an NC device wired to an input already did the inverting for you**, in copper. Invert it again in ladder and you have undone your own safety.`,
        },
        {
          type: 'animation',
          body: 'Here is the correct translation solving, scan by scan. Watch the heater rung: its first contact is the fan output, the PLC version of the K1 43-44 permissive.',
          anim: {
            kind: 'ladder',
            src: { text: '[FAN_START]  [STOP]  [OL]  (FAN)\n[FAN]  +.\n\n[FAN]  [HEAT_SEL]  (HEATER)\n\n[HEATER]  (LAMP_HEAT)' },
            steps: [
              { set: { STOP: true, OL: true, FAN_START: false, HEAT_SEL: false }, note: 'At rest STOP and OL read TRUE, so their normally open contacts conduct, shaded green. The fan rung is broken only at FAN_START.' },
              { set: { HEAT_SEL: true }, note: 'Someone switches the heater selector on first. HEAT_SEL conducts, but the heater rung starts with FAN, which is FALSE: no heater without the fan. The permissive works in this order too.' },
              { set: { FAN_START: true }, note: 'Fan start. The fan rung conducts and FAN is written TRUE. The heater rung was solved after the fan rung in the same scan, so it already sees FAN = TRUE: the heater comes on in the same scan.' },
              { set: { FAN_START: false }, note: 'Release. FAN holds itself through its own contact, and the heater stays on.' },
              { set: { OL: false }, note: 'The fan motor overloads: OL goes FALSE. FAN drops, and the heater rung loses its permissive in the same scan. The oven stops heating the moment the air stops, exactly like the relay panel.' },
            ],
          },
        },
        {
          type: 'quiz',
          id: 's2.2.2.q2',
          quiz: {
            kind: 'order',
            question: 'Put the translation method in order.',
            lines: [
              'List the field devices, their inputs and their value at rest',
              'Give every remaining coil one output and one rung',
              'Choose each contact by when it conducts, not by how it is drawn',
              'Replace contacts of coils with contacts of the output bits',
              'Run every scenario the operators know, including faults',
            ],
            explain: "Inputs first, because their rest values decide every contact. Then the rungs, then the contacts, then the internal relay contacts. And the last step is the one people skip: test the translated program against the old panel's behaviour, faults included.",
          },
        },
        {
          type: 'quiz',
          id: 's2.2.2.q3',
          quiz: {
            kind: 'fill',
            question: 'The heater rung in Structured Text. The relay permissive becomes one word.',
            template: 'HEATER := ___ AND HEAT_SEL;',
            answers: ['FAN'],
            explain: 'K1 43-44 conducted while the fan contactor was pulled in; in the PLC that is the FAN bit. A stricter designer would use a feedback input of K1, or better an air-flow switch, because FAN only says the PLC asked for the fan.',
          },
        },
        {
          type: 'exercise',
          id: 's2.2.2.ex1',
          exercise: {
            task: `Translate the oven's relay drawing into ladder for the new PLC wiring. The operators must notice no difference:

- **S1** starts the fan and it keeps running; **S0** stops everything, and Stop wins
- the fan overload stops the fan, and it must not restart by itself after the reset
- the heater runs only while the selector **S2** is on **and** the fan is running. Switching the selector on first and the fan later must also work, as on the old panel
- **LAMP_HEAT** shows that the heater is on`,
            plant: 'wiredOven',
            starter: literalOven,
            solution: ovenSolution,
            hint: "Apply the table: STOP and OL are wired NC, so they are TRUE at rest and take normally open contacts. The fan's seal-in branch and the heater's permissive both become contacts on FAN.",
            show: ['FAN_START', 'STOP', 'HEAT_SEL', 'OL', 'FAN', 'HEATER', 'LAMP_HEAT'],
            scenarios: [
              {
                name: 'Fan, then heater, then stop',
                steps: [
                  { at: 0, set: { FAN_START: true } },
                  { at: 200, set: { FAN_START: false } },
                  { at: 400, expect: { FAN: true, M1: true, HEATER: false }, note: 'Fan running, heater still off' },
                  { at: 500, set: { HEAT_SEL: true } },
                  { at: 700, expect: { HEATER: true, E1: true, LAMP_HEAT: true }, note: 'Selector on with the fan running: heating' },
                  { at: 900, set: { STOP: true } },
                  { at: 1000, set: { STOP: false } },
                  { at: 1100, expect: { FAN: false, HEATER: false, LAMP_HEAT: false }, hold: 400, note: 'Stop: everything off and stays off' },
                ],
              },
              {
                name: 'Selector first, fan later',
                steps: [
                  { at: 0, set: { HEAT_SEL: true } },
                  { at: 100, expect: { HEATER: false }, hold: 300, note: 'Selector on, fan off: no heater' },
                  { at: 500, set: { FAN_START: true } },
                  { at: 700, set: { FAN_START: false } },
                  { at: 800, expect: { FAN: true, HEATER: true }, note: 'Fan started: the heater follows' },
                ],
              },
              {
                name: 'Fan overload',
                steps: [
                  { at: 0, set: { FAN_START: true, HEAT_SEL: true } },
                  { at: 200, set: { FAN_START: false } },
                  { at: 500, fault: { trip: true } },
                  { at: 600, expect: { FAN: false, HEATER: false, E1: false }, note: 'Fan tripped: the heater must stop with it' },
                  { at: 900, fault: { trip: false } },
                  { at: 1000, expect: { FAN: false, HEATER: false }, hold: 400, note: 'Reset: no automatic restart' },
                ],
              },
              {
                name: 'Stop wins',
                hidden: true,
                steps: [
                  { at: 0, set: { FAN_START: true, STOP: true, HEAT_SEL: true } },
                  { at: 50, expect: { FAN: false, HEATER: false }, hold: 300 },
                ],
              },
            ],
          },
        },
      ],
    },
    {
      id: 's2.2.3',
      title: 'One coil, one rung',
      cards: [
        {
          type: 'program',
          body: `A fitter asked for a **jog** function on the pump starter, so that he can turn the pump a little at a time while aligning the coupling. A colleague added it with the Run/Jog selector S2 and one extra rung, tested jogging, and went home. The next morning the operators complained that the pump would not run any more.

Run the program and try it: with the selector on **Run** (S2 open), press Start. Then click S2 to switch to **Jog** and hold Start.`,
          plant: 'wiredStarter',
          src: doubleCoil,
          show: ['START', 'JOG', 'MOTOR'],
          broken: true,
        },
        {
          type: 'text',
          title: 'Two rungs, one variable',
          body: `In Run mode, the first rung does its job: Start conducts, the rung is powered, and MOTOR is written TRUE. But the scan is not finished. The second rung is solved next, JOG is FALSE, its rung is dead, and it writes MOTOR **FALSE**. Only at the end of the scan is the output image copied to the terminals, and by then the last word was FALSE. The first rung did its work for nothing.

This is the **double coil**, and in C you would spot it at once:

\`\`\`c
motor = (start || motor) && stop && ol;
motor = jog && start && stop;   // overwrites the line above, every pass
\`\`\`

A coil is an assignment, not a wire to a terminal. Write the same output in two places and the one solved last always wins. In jog mode the bug hides because the last rung happens to give the right answer, which is why the colleague's test passed. Most programming tools warn about double coils; the reliable habit is simpler: **every output is written in exactly one rung**, and that rung contains every reason for the output to be on.`,
        },
        {
          type: 'animation',
          body: 'Watch the double coil solve in slow motion, in Run mode, with Start held.',
          anim: {
            kind: 'ladder',
            src: { text: '[START]  [STOP]  [OL]  (MOTOR)\n[MOTOR]  +.\n\n[JOG]  [START]  [STOP]  (MOTOR)' },
            steps: [
              { set: { STOP: true, OL: true, START: false, JOG: false }, note: 'Run mode, Start not pressed. Both rungs are dead and MOTOR is FALSE.' },
              { set: { START: true }, note: 'Start held. Rung 1 conducts all the way to its coil: it writes MOTOR := TRUE. Rung 2 is solved next and breaks at JOG: it writes MOTOR := FALSE. Look at the value under the coil of rung 1: it already shows FALSE, the value MOTOR has at the end of the scan.' },
              { scans: 3, note: 'Three more scans with Start held: the same fight every scan, and rung 2 always wins. The output card never sees a TRUE.' },
              { set: { JOG: true }, note: 'Jog mode. Now rung 2 conducts while Start is held, so the final word is TRUE and the motor runs. The test passed, but only because the last rung happened to agree.' },
            ],
          },
        },
        {
          type: 'quiz',
          id: 's2.2.3.q1',
          quiz: {
            kind: 'mcq',
            question: 'A program writes the coil (VALVE) in rung 3 and again in rung 12. In one scan rung 3 is powered and rung 12 is not. What does the valve do?',
            options: ['It stays closed: rung 12 is solved last and writes FALSE', 'It opens: any powered coil switches the output', 'It flickers between open and closed every scan', 'The PLC stops with an error'],
            answer: 0,
            explain: 'Coils write to the output image, and the image goes to the terminals once, at the end of the scan. Rung 12 overwrites rung 3, so the terminal only ever sees rung 12. It does not flicker, because the intermediate TRUE never leaves the PLC. That makes the bug quiet and hard to find.',
          },
        },
        {
          type: 'text',
          title: 'The fix relay engineers used',
          body: `Put every reason for the motor into one rung, then ask what Jog really changes. In Run mode, Start starts the motor and the seal-in keeps it running. In Jog mode the motor runs **only while Start is held**: there is no seal-in. So Jog doesn't need its own path to the coil at all. It only needs to **break the seal-in branch**:

\`\`\`ladder
[START]  ---     [STOP]  [OL]  (MOTOR)
[MOTOR]  [/JOG]  +.
\`\`\`

This is the classic relay jog circuit: a contact of the selector in series with the hold contact. Look at the plain wire after START: the branch now holds two contacts, so the main line needs two cells before Stop for the branch to rejoin **before** Stop. Rejoin after Stop and the hold path would bypass it, the start-dominant trap from Stage 1, hidden by one cell. Stop and the overload stay in series with everything, so they keep priority in both modes. One coil, one rung, and the rung reads as a sentence: *the motor runs while Start is pressed, or while it is already running and we are not in Jog, provided Stop and the overload allow it.*`,
        },
        {
          type: 'quiz',
          id: 's2.2.3.q2',
          quiz: {
            kind: 'predict',
            question: 'The fixed rung runs on the starter. First in Jog, then in Run. Predict the motor.',
            plant: 'wiredStarter',
            src: jogRun,
            steps: [
              { at: 0, set: { JOG: true }, note: 'selector on Jog' },
              { at: 200, set: { START: true }, note: 'Start pressed' },
              { at: 700, set: { START: false }, note: 'Start released' },
              { at: 1200, set: { JOG: false }, note: 'selector on Run' },
              { at: 1400, set: { START: true }, note: 'Start pressed' },
              { at: 1600, set: { START: false }, note: 'Start released' },
            ],
            ask: [
              { key: 'MOTOR', at: 500, label: 'MOTOR at 0.5 s (Jog, Start held)' },
              { key: 'MOTOR', at: 1000, label: 'MOTOR at 1 s (Jog, released)' },
              { key: 'MOTOR', at: 2000, label: 'MOTOR at 2 s (Run, released)' },
            ],
            show: ['JOG', 'START', 'MOTOR', 'AUX'],
            explain: 'In Jog the [/JOG] contact is open, so the hold branch is dead and MOTOR follows Start: on while held, off when released. In Run the [/JOG] contact conducts again, the seal-in works, and the motor keeps running after the release.',
          },
        },
        {
          type: 'caution',
          body: `What happens if someone turns the selector to Jog while the pump runs in Run mode? The hold branch opens and the motor stops at once. That is the right failure: a mode change never makes a machine start or keep running unexpectedly. Ask this question of every selector you program: "what does the machine do if this is switched mid-cycle?" The answer must always be the safe one.`,
        },
        {
          type: 'exercise',
          id: 's2.2.3.ex1',
          exercise: {
            task: `Repair the pump starter. The fitter keeps his jog function and the operators get their pump back:

- in **Run** (S2 open): **S1** starts the pump and it keeps running; **S0** stops it, Stop wins
- in **Jog** (S2 closed): the pump runs only while S1 is held
- switching to Jog while the pump runs stops it
- the overload stops the pump in both modes; no automatic restart after the reset
- **LAMP_RUN** from the contactor feedback, **LAMP_FAULT** for a tripped overload
- MOTOR is written by **one** coil only`,
            plant: 'wiredStarter',
            starter: doubleCoil,
            solution: ld()`
              // Jog breaks the seal-in: in Jog the motor runs only while Start is held
              [START]  ---     [STOP]  [OL]  (MOTOR)
              [MOTOR]  [/JOG]  +.

              [AUX]  (LAMP_RUN)
              [/OL]  (LAMP_FAULT)
            `,
            hint: 'Delete the second MOTOR rung. In Jog the only difference is that the motor must not hold itself, so put a contact that opens in Jog in series with the MOTOR seal-in contact.',
            show: ['START', 'STOP', 'JOG', 'MOTOR', 'AUX', 'LAMP_RUN', 'LAMP_FAULT'],
            requires: [{ pattern: ONE_MOTOR_COIL, message: 'MOTOR is written by more than one coil. Put every reason for the motor into one rung.' }],
            scenarios: [
              {
                name: 'Run mode',
                steps: [
                  { at: 0, set: { START: true } },
                  { at: 200, set: { START: false } },
                  { at: 400, expect: { MOTOR: true, LAMP_RUN: true }, note: 'Run: started and holding' },
                  { at: 600, set: { STOP: true } },
                  { at: 700, set: { STOP: false } },
                  { at: 800, expect: { MOTOR: false }, hold: 300, note: 'Stopped' },
                ],
              },
              {
                name: 'Jog mode',
                steps: [
                  { at: 0, set: { JOG: true } },
                  { at: 100, set: { START: true } },
                  { at: 300, expect: { MOTOR: true }, note: 'Jog: runs while Start is held' },
                  { at: 500, set: { START: false } },
                  { at: 600, expect: { MOTOR: false }, hold: 300, note: 'Jog: stops on release' },
                ],
              },
              {
                name: 'Switch to Jog while running',
                steps: [
                  { at: 0, set: { START: true } },
                  { at: 200, set: { START: false } },
                  { at: 400, set: { JOG: true } },
                  { at: 500, expect: { MOTOR: false }, hold: 300, note: 'Selector moved to Jog: the pump stops' },
                ],
              },
              {
                name: 'Overload',
                steps: [
                  { at: 0, set: { START: true } },
                  { at: 200, set: { START: false } },
                  { at: 400, fault: { trip: true } },
                  { at: 500, expect: { MOTOR: false, LAMP_FAULT: true }, note: 'Tripped' },
                  { at: 700, fault: { trip: false } },
                  { at: 800, expect: { MOTOR: false, LAMP_FAULT: false }, hold: 300, note: 'Reset without restart' },
                ],
              },
              {
                name: 'Stop wins in Jog',
                hidden: true,
                steps: [
                  { at: 0, set: { JOG: true, START: true, STOP: true } },
                  { at: 50, expect: { MOTOR: false }, hold: 300 },
                ],
              },
            ],
          },
        },
      ],
    },
  ],
};
