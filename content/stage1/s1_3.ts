// Stage 1.3: Relay logic to ladder. Series/parallel, the hold-in circuit, reading a relay schematic.
import { ld } from '../helpers';
import type { Substage } from '../types';

const sealIn = ld()`
// Start pulls the motor in; its own contact holds it in
[START]  [STOP]  [OL]  (MOTOR)
[MOTOR] +.
`;

const sumpPump = ld()`
// Pump: starts at the high float, holds until the low float uncovers
[AUTO]  [LS_HIGH]  [LS_LOW]  (PUMP)
.      +[PUMP]    +.
`;

export const s1_3: Substage = {
  id: 's1.3',
  title: 'Relay logic to ladder',
  desc: 'Contacts and coils, the hold-in circuit that gives a machine memory, and how to read an old relay schematic.',
  lessons: [
    {
      id: 's1.3.1',
      title: 'Contacts in series and parallel',
      cards: [
        {
          type: 'animation',
          body: 'Before PLCs, the logic of a machine was wired in copper. Here are two switches and two lamps drawn the way an electrician drew them: **+24 V** on the left rail, **0 V** on the right, and each horizontal line a path that current can take.',
          anim: {
            kind: 'ladder',
            schematic: true,
            src: { text: '[S1]  [S2]  (H1)\n\n[S1]  (H2)\n[S2] +.' },
            io: [
              { name: 'S1', dir: 'in' },
              { name: 'S2', dir: 'in' },
              { name: 'H1', dir: 'out' },
              { name: 'H2', dir: 'out' },
            ],
            steps: [
              { set: { S1: false, S2: false }, note: 'In the top line S1 and S2 are in series with lamp H1. In the bottom pair they are in parallel, both feeding lamp H2. Both switches are open, so no current flows anywhere.' },
              { set: { S1: true }, note: 'Close S1. In the bottom circuit current now flows through S1 and H2 lights. The top circuit is still broken at S2.' },
              { set: { S2: true }, note: 'Close S2 as well. The top path is complete and H1 lights: two contacts in series conduct only when both are closed. Series is AND.' },
              { set: { S1: false }, note: 'Open S1 again. H1 goes dark, but H2 stays lit through S2: parallel contacts conduct when either is closed. Parallel is OR.' },
            ],
          },
        },
        {
          type: 'text',
          title: 'From copper to ladder',
          body: `A **ladder diagram** is that schematic, kept almost unchanged so that the electricians of 1968 could read it on day one. The two rails stand for the supply, each horizontal line is a **rung**, and power is imagined flowing from the left rail to the right.

The difference is what the symbols mean. A ladder contact is not a piece of metal in a circuit: it is a **question asked of a bit in the process image**. A normally open contact \`┤ ├\` passes power when its bit is TRUE. A normally closed contact \`┤/├\` passes power when its bit is FALSE. A coil \`( )\` at the end of the rung writes the result: TRUE if power reached it, FALSE if not.

\`\`\`ladder
[S1]  [/S2]  (H1)
\`\`\`

This rung reads "H1 is on when S1 is on and S2 is off", which in Structured Text is \`H1 := S1 AND NOT S2;\`. Series is AND, parallel is OR, a normally closed contact is NOT. And everything you learnt about the scan still holds: rungs are solved one at a time, top to bottom, and each rung left to right.`,
        },
        {
          type: 'caution',
          body: `The most common beginner mistake in ladder is to confuse the **contact symbol** with the **wiring of the device**. The stop button is wired normally closed, so its bit is TRUE while all is well. To ask "is Stop OK?" you therefore use a normally **open** contact, \`[STOP]\`. Drawing \`[/STOP]\` because "Stop is NC" asks "is Stop FALSE?", which is the ladder version of \`NOT STOP\`, and the motor never starts. The contact symbol only ever asks a question about the bit.`,
        },
        {
          type: 'quiz',
          id: 's1.3.1.q1',
          quiz: {
            kind: 'mcq',
            question: 'When is lamp H1 on?',
            src: ld()`
              [S1]   [/S2]  (H1)
              [PB1]  ---   +.
            `,
            options: ['When S1 is on and S2 is off, or whenever PB1 is pressed', 'Only when S1, S2 and PB1 are all on', 'When S1 is on, or when S2 is off', 'When PB1 is pressed and S2 is off'],
            answer: 0,
            explain: 'The upper path is S1 AND NOT S2. PB1 sits on a branch that rejoins just before the coil, in parallel with that whole series pair, so it can light H1 on its own: (S1 AND NOT S2) OR PB1.',
          },
        },
        {
          type: 'program',
          body: `Your turn with the ladder editor, on the training panel. Click a cell to select it, then press a key: **C** places a normally open contact, **/** a normally closed one, **O** a coil and **W** a plain wire. Type the tag name in the box that appears above the rung. To build a parallel branch, add a row with **+ Row**, put a contact in the new row, and press **E** to link its right edge up to the row above (**B** links the left edge). Arrow keys move the selection and **Del** clears a cell.

Try turning this AND into an OR by moving S2 to a branch below S1. Run it and flip the switches as you go: the program recompiles as you edit.`,
          plant: 'panel',
          src: ld()`[S1]  [S2]  (H1)`,
          editable: true,
          show: ['S1', 'S2', 'H1'],
        },
        {
          type: 'quiz',
          id: 's1.3.1.q2',
          quiz: {
            kind: 'predict',
            question: 'This rung runs on the training panel. Follow the switches and predict H1.',
            plant: 'panel',
            src: ld()`
              [S1]   [/S2]  (H1)
              [PB1]  ---   +.
            `,
            steps: [
              { at: 0, set: { S1: true }, note: 'S1 switched on' },
              { at: 500, set: { S2: true }, note: 'S2 switched on' },
              { at: 1000, set: { PB1: true }, note: 'PB1 pressed' },
              { at: 1300, set: { PB1: false }, note: 'PB1 released' },
            ],
            ask: [
              { key: 'H1', at: 300, label: 'H1 at 0.3 s' },
              { key: 'H1', at: 800, label: 'H1 at 0.8 s' },
              { key: 'H1', at: 1200, label: 'H1 at 1.2 s' },
              { key: 'H1', at: 1500, label: 'H1 at 1.5 s' },
            ],
            show: ['S1', 'S2', 'PB1', 'H1'],
            explain: 'S1 on with S2 off lights H1. Switching S2 on breaks the upper path at the normally closed contact. PB1 bypasses the whole upper path while it is held, and the lamp goes dark again when it is released.',
          },
        },
        {
          type: 'exercise',
          id: 's1.3.1.ex1',
          exercise: {
            task: `A long cable tunnel has a light switch at each entrance, **S1** and **S2**, both controlling the tunnel lighting **H1**. Whoever enters flips the switch beside them, and the light must change state, whichever entrance they use and whatever position the switches happen to be in.

Build it in ladder, with contacts only.`,
            plant: 'panel',
            starter: ld()`[S1]  (H1)`,
            solution: ld()`
              // The light is on when the two switches disagree
              [S1]   [/S2]  (H1)
              [/S1]  [S2]  +.
            `,
            hint: 'Write down the four combinations of S1 and S2 and the state the light must have for each, starting with both off and the light off. Each row of the table where the light is on becomes one series path.',
            show: ['S1', 'S2', 'H1'],
            scenarios: [
              {
                name: 'Walk through the tunnel and back',
                steps: [
                  { at: 100, expect: { H1: false }, note: 'Both switches off: light off' },
                  { at: 200, set: { S1: true } },
                  { at: 300, expect: { H1: true }, note: 'Someone flips S1: light on' },
                  { at: 400, set: { S2: true } },
                  { at: 500, expect: { H1: false }, note: 'They leave by the other end and flip S2: light off' },
                  { at: 600, set: { S1: false } },
                  { at: 700, expect: { H1: true }, note: 'Someone enters at S1 again: light on' },
                  { at: 800, set: { S2: false } },
                  { at: 900, expect: { H1: false }, note: 'They flip S2 on the way out: light off' },
                ],
              },
            ],
          },
        },
      ],
    },
    {
      id: 's1.3.2',
      title: 'The hold-in circuit',
      cards: [
        {
          type: 'program',
          body: `Here is a first attempt at the motor starter in ladder: Start, Stop and the overload contact in series with the motor coil. Run it, press **START** and then let go.`,
          plant: 'motorStarter',
          src: ld()`[START]  [STOP]  [OL]  (MOTOR)`,
          show: ['START', 'MOTOR', 'AUX'],
        },
        {
          type: 'text',
          title: 'A push button has no memory',
          body: `The motor stopped the moment you let go. A push button springs back, so a rung built only from inputs can only ever describe the present: "the motor runs while Start is held". That is a jog. A pump that should run for an hour needs the circuit to **remember** that Start was pressed.

Relay engineers solved this a century ago with one extra contact, and the trick is worth admiring, because it is the same idea as the SR latch you built from two cross-coupled NOR gates: feed the output back to the input.`,
        },
        {
          type: 'animation',
          body: 'Here it is in relays. Start (normally open) and Stop (which conducts while not pressed) are in series with the coil of relay K1, and in parallel with Start sits a contact of **K1 itself**.',
          anim: {
            kind: 'ladder',
            schematic: true,
            src: { text: '[START]  [STOP]  (K1)\n[K1]  +.' },
            io: [
              { name: 'START', dir: 'in' },
              { name: 'STOP', dir: 'in' },
              { name: 'K1', dir: 'out' },
            ],
            steps: [
              { set: { STOP: true, START: false }, note: 'At rest Start is open, so no current reaches the coil, and K1’s own contact is open too.' },
              { set: { START: true }, note: 'Press Start. Current reaches K1’s coil and the relay pulls in, closing its own contact in parallel with Start.' },
              { set: { START: false }, note: 'Release Start. The current now flows through K1’s own contact instead: the relay holds itself in. This is the hold-in, or seal-in, circuit: memory made of copper.' },
              { set: { STOP: false }, note: 'Press Stop. The only path to the coil is broken, K1 drops out, and its own contact opens with it.' },
              { set: { STOP: true }, note: 'Release Stop. Nothing comes back: both paths are open. The circuit has forgotten, and only Start can bring it back.' },
              { set: { START: true, STOP: false }, note: 'Press both at once. Stop is in series with everything, so it wins. This circuit is stop-dominant, exactly what you want near people.' },
            ],
          },
        },
        {
          type: 'animation',
          body: 'The PLC version is the same drawing, with one subtlety you can only see in slow motion. Watch the branch under START over two scans.',
          anim: {
            kind: 'ladder',
            src: { text: '[START]  [STOP]  [OL]  (MOTOR)\n[MOTOR] +.' },
            steps: [
              { set: { STOP: true, OL: true, START: false }, note: 'STOP and OL read TRUE because both are wired normally closed, so they get ordinary normally open contacts. The motor is off.' },
              { set: { START: true }, note: 'Scan 1 after Start is pressed. Power flows through START, STOP and OL, and the coil writes MOTOR = TRUE. But the MOTOR contact on the lower branch was solved before the coil, left to right, and at that moment it still read FALSE: the branch is dark even though the label already shows TRUE.' },
              { scans: 1, note: 'Scan 2. Now the MOTOR contact reads TRUE and the lower branch carries power too. The circuit has latched.' },
              { set: { START: false }, note: 'Release Start. The rung stays powered through its own MOTOR contact. Sealed in.' },
              { set: { STOP: false }, note: 'Press Stop. STOP reads FALSE, the rung loses power, MOTOR is written FALSE, and from the next scan on the seal-in contact is open too.' },
              { set: { STOP: true }, note: 'Release Stop. Nothing comes back until Start is pressed again.' },
            ],
          },
        },
        {
          type: 'text',
          title: 'Where Stop goes decides who wins',
          body: `In the circuit above, Stop is in series **after** the branch, so nothing can bypass it: if Stop and Start are pressed together, the motor stays off. That is called **stop-dominant**. Move Stop into the lower branch only, and you get a different machine:

\`\`\`ladder
[START]  ---     (MOTOR)
[MOTOR]  [STOP] +.
\`\`\`

Here Start sits on its own path straight to the coil, and Stop only interrupts the hold. While someone leans on Start, Stop does nothing at all. This **start-dominant** form has rare legitimate uses, but on anything near people it is a trap, and it looks almost the same on screen. When you read someone else’s ladder, always ask: is there any path to the coil that does not pass through Stop?`,
        },
        {
          type: 'quiz',
          id: 's1.3.2.q1',
          quiz: {
            kind: 'mcq',
            question: 'An operator jams the Start button with a screwdriver and then presses Stop. With this rung, what does the motor do?',
            src: ld()`
              [START]  ---     (MOTOR)
              [MOTOR]  [STOP] +.
            `,
            options: ['It stops, because Stop is pressed', 'It keeps running, because Start has its own path to the coil', 'It stops, then restarts on the next scan', 'The PLC faults because of the conflict'],
            answer: 1,
            explain: 'Start has a path to the coil that never passes through Stop, so while Start is held the motor runs whatever Stop does. A stop-dominant rung puts Stop in series with everything.',
          },
        },
        {
          type: 'caution',
          body: `Why not simply latch the motor with a set coil, or keep its state in retentive memory so that it survives a power cut? Because then the pump **restarts by itself** when the power comes back, perhaps hours later, perhaps while a fitter has their hands in it. Machinery standards (EN 60204-1, for example) forbid automatic restart after a supply interruption. The seal-in circuit gets this right for free: when the power fails, the coil drops out, the hold is lost, and the machine waits for a deliberate press of Start.`,
        },
        {
          type: 'quiz',
          id: 's1.3.2.q2',
          quiz: {
            kind: 'fill',
            question: 'The same stop-dominant seal-in, written in Structured Text.',
            template: 'MOTOR := (START OR ___) AND STOP AND OL;',
            answers: ['MOTOR'],
            explain: 'The output feeds back through the OR, which is the parallel branch, and STOP and OL stay outside the parentheses, in series with everything.',
          },
        },
        {
          type: 'exercise',
          id: 's1.3.2.ex1',
          exercise: {
            task: `Build the complete pump starter in ladder:

- **Start** starts the motor and it keeps running when released; **Stop** stops it, and Stop wins if both are pressed
- an overload trip stops the motor, and after the overload relay is reset the motor must **not** restart by itself
- **LAMP_RUN** shows the contactor’s real state (\`AUX\`), and **LAMP_FAULT** lights while the overload relay is tripped`,
            plant: 'motorStarter',
            starter: ld()`[START]  [STOP]  [OL]  (MOTOR)`,
            solution: ld()`
              // Stop-dominant seal-in with overload protection
              [START]  [STOP]  [OL]  (MOTOR)
              [MOTOR] +.

              // The green lamp reports the contactor itself
              [AUX]  (LAMP_RUN)

              // The red lamp: overload relay tripped
              [/OL]  (LAMP_FAULT)
            `,
            hint: 'Add a row under the first rung, put a MOTOR contact in it and link its right edge up (E) so that it bypasses only START. Then add two more rungs with + Rung for the lamps.',
            show: ['START', 'STOP', 'OL', 'MOTOR', 'AUX', 'LAMP_RUN', 'LAMP_FAULT'],
            scenarios: [
              {
                name: 'Start, release, stop',
                steps: [
                  { at: 0, set: { START: true } },
                  { at: 200, set: { START: false } },
                  { at: 400, expect: { MOTOR: true, LAMP_RUN: true }, note: 'Start released: the motor keeps running' },
                  { at: 600, set: { STOP: true } },
                  { at: 800, set: { STOP: false } },
                  { at: 900, expect: { MOTOR: false }, hold: 400, note: 'Stop pressed and released: the motor stays off' },
                ],
              },
              {
                name: 'Stop wins',
                steps: [
                  { at: 0, set: { START: true, STOP: true } },
                  { at: 50, expect: { MOTOR: false }, hold: 300, note: 'Start and Stop pressed together: the motor must not run' },
                ],
              },
              {
                name: 'Overload trip, reset, no restart',
                steps: [
                  { at: 0, fault: { jam: true }, set: { START: true } },
                  { at: 200, set: { START: false } },
                  { at: 2400, within: 800, expect: { MOTOR: false, LAMP_FAULT: true }, note: 'Overload tripped: motor off, red lamp on' },
                  { at: 3000, fault: { jam: false } },
                  { at: 5600, set: { OL_RESET: true } },
                  { at: 5800, expect: { LAMP_FAULT: false, MOTOR: false }, hold: 600, note: 'Overload reset: red lamp off, and the motor must not restart by itself' },
                  { at: 6600, set: { START: true } },
                  { at: 6800, set: { START: false } },
                  { at: 7000, expect: { MOTOR: true }, note: 'A deliberate Start runs it again' },
                ],
              },
              {
                name: 'Stop wire breaks',
                hidden: true,
                steps: [
                  { at: 0, set: { START: true } },
                  { at: 200, set: { START: false } },
                  { at: 1000, fault: { stopWireBreak: true } },
                  { at: 1100, expect: { MOTOR: false } },
                  { at: 1300, set: { START: true } },
                  { at: 1500, expect: { MOTOR: false } },
                ],
              },
            ],
          },
        },
      ],
    },
    {
      id: 's1.3.3',
      title: 'Reading a relay schematic',
      cards: [
        {
          type: 'text',
          title: 'An inherited panel',
          body: `Your first real job: the sump pit of a pumping station still runs on a relay panel from the 1980s. Groundwater seeps into the pit, and a pump empties it. The panel works, but spares for its relays no longer exist, and you are asked to move its logic into the new PLC. The documentation is one yellowed schematic.

The pit has two **float switches**: a high one, **LS_HIGH**, that closes when the water reaches 90 %, and a low one, **LS_LOW**, that stays closed as long as the water covers it, down to 10 %. A **selector switch** chooses between Off and Auto. Read the schematic below as the water level rises and falls, and work out what the circuit is really doing before you translate it.`,
        },
        {
          type: 'animation',
          body: 'The schematic: AUTO, LS_HIGH and LS_LOW in series with the pump contactor K1, and a K1 contact wired around LS_HIGH only.',
          anim: {
            kind: 'ladder',
            schematic: true,
            src: { text: '[AUTO]  [LS_HIGH]  [LS_LOW]  (K1)\n.      +[K1]      +.' },
            io: [
              { name: 'AUTO', dir: 'in' },
              { name: 'LS_HIGH', dir: 'in' },
              { name: 'LS_LOW', dir: 'in' },
              { name: 'K1', dir: 'out' },
            ],
            steps: [
              { set: { AUTO: true, LS_HIGH: false, LS_LOW: false }, note: 'The pit is almost empty and the selector is on Auto. Both floats hang open, and the pump is off.' },
              { set: { LS_LOW: true }, note: 'Water rises past the low float, which closes. Still no pump: the path is open at LS_HIGH, and K1’s own contact is open.' },
              { set: { LS_HIGH: true }, note: 'The water reaches the high float. The path completes, K1 pulls in and the pump starts. K1’s contact closes around LS_HIGH.' },
              { set: { LS_HIGH: false }, note: 'The pump draws the level below the high float, which opens again. K1 keeps itself in through its own contact and the still-covered low float.' },
              { set: { LS_LOW: false }, note: 'The level drops below the low float. The hold path breaks, K1 drops out, and the pump stops with the pit nearly empty, ready to fill again.' },
              { set: { AUTO: false, LS_LOW: true, LS_HIGH: true }, note: 'With the selector on Off, nothing can start the pump, however high the water: AUTO is in series with everything.' },
            ],
          },
        },
        {
          type: 'text',
          title: 'Two floats make a Schmitt trigger',
          body: `This is the hold-in circuit again, with the high float playing Start and the low float playing Stop. Why go to the trouble of two floats? Try the obvious design with one: "run the pump while the high float is covered". The pump starts, the level drops a centimetre, the float opens, the pump stops, the level rises a centimetre, and the pump starts again. Waves on the surface make it worse. The pump **chatters**, and electric motors are rated for only a limited number of starts per hour, because every start heats the windings with that big starting current you saw.

You have met the cure in electronics: a comparator with positive feedback, the Schmitt trigger, switches on at one threshold and off at another. Here K1’s own contact is the positive feedback, and the two floats are the two thresholds. The band between them is called **hysteresis**, and it appears everywhere in process control, from tank levels to thermostats.`,
        },
        {
          type: 'quiz',
          id: 's1.3.3.q1',
          quiz: {
            kind: 'mcq',
            question: 'A colleague "simplifies" the PLC program to a single rung: `[AUTO] [LS_HIGH] (PUMP)`. What will happen once water comes in?',
            options: ['The pump empties the pit completely each time', 'The pump starts and stops rapidly around the high float level', 'The pump never stops', 'The pump never starts'],
            answer: 1,
            explain: 'With only the high float, the pump runs exactly while the float is covered, which is a few millimetres of water. It chatters around that level, wearing out the contactor and overheating the motor. The low float and the hold path give it a band to work in.',
          },
        },
        {
          type: 'quiz',
          id: 's1.3.3.q2',
          quiz: {
            kind: 'predict',
            question: 'Here is the schematic translated to ladder and running on the sump tank. The pump lowers the level by 6 % per second. Starting with the pit at 95 %, predict.',
            plant: 'tank',
            src: sumpPump,
            steps: [{ at: 0, set: { level: 95 }, note: 'The pit is at 95 %, above the high float' }],
            ask: [
              { key: 'PUMP', at: 200, label: 'PUMP at 0.2 s' },
              { key: 'LS_HIGH', at: 5000, label: 'LS_HIGH at 5 s (level about 65 %)' },
              { key: 'PUMP', at: 5000, label: 'PUMP at 5 s' },
              { key: 'PUMP', at: 16000, label: 'PUMP at 16 s' },
            ],
            show: ['LS_HIGH', 'LS_LOW', 'PUMP', 'level'],
            explain: 'The high float starts the pump at once. By 5 s the level is below the high float, but the PUMP contact holds the rung through the still-covered low float. Around 14 s the level passes 10 %, the low float uncovers, and the pump stops.',
          },
        },
        {
          type: 'exercise',
          id: 's1.3.3.ex1',
          exercise: {
            task: `Move the sump pit into the PLC, in ladder, and add what the old panel lacked:

- in **AUTO**, the pump starts at the high float and keeps running until the low float uncovers
- the inlet valve **VALVE_IN** is open in AUTO, except while the high float is covered (letting more in would only make things worse)
- the red **ALARM** beacon lights when the high float is covered while the selector is **not** in AUTO: someone left the pit unattended and it is about to overflow
- with the selector off, the pump and the valve are off`,
            plant: 'tank',
            starter: ld()`[AUTO]  [LS_HIGH]  (PUMP)`,
            solution: ld()`
              // Pump: starts at the high float, holds until the low float uncovers
              [AUTO]  [LS_HIGH]  [LS_LOW]  (PUMP)
              .      +[PUMP]    +.

              // Inlet open in AUTO unless the high float is covered
              [AUTO]  [/LS_HIGH]  (VALVE_IN)

              // High level while nobody is in charge
              [LS_HIGH]  [/AUTO]  (ALARM)
            `,
            hint: 'The pump rung is the schematic you just read: the hold contact wraps around LS_HIGH only. The valve and the alarm are one series pair each, with one normally closed contact.',
            show: ['AUTO', 'LS_HIGH', 'LS_LOW', 'PUMP', 'VALVE_IN', 'ALARM', 'level'],
            scenarios: [
              {
                name: 'Pump down from the high float',
                steps: [
                  { at: 0, set: { level: 95 } },
                  { at: 200, expect: { PUMP: true, VALVE_IN: false, ALARM: false }, note: 'High float covered: pump on, inlet closed' },
                  { at: 3000, expect: { PUMP: true, VALVE_IN: true }, note: 'Below the high float: the pump keeps going and the inlet reopens' },
                  { at: 4000, set: { level: 12 } },
                  { at: 4500, within: 1500, expect: { PUMP: false }, note: 'Low float uncovered: the pump stops' },
                  { at: 6500, expect: { VALVE_IN: true, PUMP: false }, note: 'Filling again with the pump off' },
                ],
              },
              {
                name: 'Selector off with a full pit',
                steps: [
                  { at: 0, set: { AUTO: false, level: 95 } },
                  { at: 200, expect: { PUMP: false, VALVE_IN: false, ALARM: true }, note: 'Selector off and pit full: everything off, alarm on' },
                ],
              },
              {
                name: 'Starts between the floats',
                hidden: true,
                steps: [
                  { at: 0, set: { level: 50 } },
                  { at: 100, expect: { PUMP: false }, hold: 1000 },
                ],
              },
            ],
          },
        },
      ],
    },
  ],
};
