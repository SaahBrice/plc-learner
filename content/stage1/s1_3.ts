// Stage 1.3: Relay logic to ladder. Series/parallel, the hold-in circuit, reading a relay schematic.
import { ld, ramp } from '../helpers';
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

// 1.3.3 two floats: fills at 3 %/s, the pump empties at 3 %/s net; on at 90 %, off at 10 %
const band: [number, number][] = [...ramp(0, 40, 16700, 90, 500), ...ramp(16700, 90, 43300, 10, 500), ...ramp(43300, 10, 60000, 60, 500)];
// 1.3.3 one float: the pump switches at 90 % ± a few millimetres, every third of a second
const sawT: number[] = [];
for (let t = 3000; t <= 20000; t += 333) sawT.push(t);
const saw: [number, number][] = [...ramp(0, 81, 3000, 90, 250), ...sawT.flatMap((t, k): [number, number][] => [[t, k % 2 ? 89.5 : 90.5], [t + 166, 90]])];
const chatter: [number, boolean][] = sawT.map((t, k) => [t, k % 2 === 0]);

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
          type: 'animation',
          body: 'Here is that mistake next to the right answer. Both rungs use the same Start button and the same Stop button, wired normally closed. The top rung asks `[STOP]`, the bottom one `[/STOP]`.',
          anim: {
            kind: 'ladder',
            src: { text: '// Right: is the STOP bit TRUE, meaning the button is not pressed?\n[START]  [STOP]  (M_RIGHT)\n\n// Wrong: drawn as NC because the button is NC\n[START]  [/STOP]  (M_WRONG)' },
            steps: [
              { set: { START: false, STOP: true }, note: 'Nobody touches anything. The stop button’s contact is closed, current flows, and the STOP bit is TRUE. In the top rung the normally open contact asks "is STOP TRUE?" and passes power. In the bottom rung the normally closed contact asks "is STOP FALSE?" and blocks. Both coils are still off, waiting for Start.', calc: 'STOP bit = 1 (healthy)\n[STOP]  → passes\n[/STOP] → blocks' },
              { set: { START: true }, note: 'Press Start. The top rung completes and M_RIGHT comes on. The bottom rung stays dark: its author drew the stop button "as it is wired", and the motor will not start.' },
              { set: { STOP: false }, rung: 1, note: 'Now someone presses Stop while Start is still held. STOP reads FALSE. The top rung breaks: correct. And the bottom rung suddenly completes. The wrong rung runs the motor only while someone is pressing Stop, the exact opposite of what everyone believed.', calc: 'STOP bit = 0 (pressed)\n[STOP]  → blocks  → M_RIGHT = 0\n[/STOP] → passes  → M_WRONG = 1' },
              { set: { START: false, STOP: true }, note: 'The rule that prevents all of this: the wiring decides what TRUE means; the contact symbol asks whether the bit is TRUE. Stop is TRUE when healthy, so "Stop is healthy" is `[STOP]`.' },
            ],
          },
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
        {
          type: 'exercise',
          id: 's1.3.1.ex2',
          exercise: {
            task: `A steam boiler has three pressure switches on the same drum, **S1**, **S2** and **S3**. Each is wired normally closed, so it reads TRUE while the pressure is safe and FALSE when it sees overpressure or when its wire breaks.

One switch on its own cannot be trusted: if it fails stuck, it never trips, and if its wire breaks, it trips a healthy boiler. So the plant **votes**: the red lamp **H3**, which cuts the burner, must light when at least **two of the three** switches read FALSE. The yellow lamp **H2** must light whenever the three switches **disagree**, so that maintenance can find the faulty one before a second fails.

Build both in ladder, with contacts only.`,
            plant: 'panel',
            starter: ld()`
              // Burner trip: two of three switches see overpressure
              [/S1]  (H3)
            `,
            solution: ld()`
              // Burner trip: any two of three read FALSE
              [/S1]  [/S2]  (H3)
              [/S1]  [/S3] +.
              [/S2]  [/S3] +.

              // Disagreement: somewhere around the ring, one is TRUE and the next is FALSE
              [S1]  [/S2]  (H2)
              [S2]  [/S3] +.
              [S3]  [/S1] +.
            `,
            hint: 'For H3, list the pairs of switches that could vote together: there are three, and each pair is a series path. For H2, the switches disagree when they are not all the same. Go round the ring S1 → S2 → S3 → S1: if they are not all equal, somewhere one of them is TRUE and the next one is FALSE.',
            show: ['S1', 'S2', 'S3', 'H2', 'H3'],
            scenarios: [
              {
                name: 'Every combination of the three switches',
                steps: [
                  { at: 0, set: { S1: true, S2: true, S3: true } },
                  { at: 100, expect: { H3: false, H2: false }, note: 'All three healthy' },
                  { at: 200, set: { S1: false } },
                  { at: 300, expect: { H3: false, H2: true }, note: 'S1 alone trips: no trip, disagreement' },
                  { at: 400, set: { S1: true, S2: false } },
                  { at: 500, expect: { H3: false, H2: true }, note: 'S2 alone trips' },
                  { at: 600, set: { S2: true, S3: false } },
                  { at: 700, expect: { H3: false, H2: true }, note: 'S3 alone trips' },
                  { at: 800, set: { S1: false } },
                  { at: 900, expect: { H3: true, H2: true }, note: 'S1 and S3 trip: burner off, still disagreement' },
                  { at: 1000, set: { S3: true, S2: false } },
                  { at: 1100, expect: { H3: true, H2: true }, note: 'S1 and S2 trip' },
                  { at: 1200, set: { S1: true, S3: false } },
                  { at: 1300, expect: { H3: true, H2: true }, note: 'S2 and S3 trip' },
                  { at: 1400, set: { S1: false } },
                  { at: 1500, expect: { H3: true, H2: false }, note: 'All three trip: burner off, they agree' },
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
              { set: { START: true }, note: 'Scan 1 after Start is pressed. Power flows through START, STOP and OL, and the coil writes TRUE into MOTOR. But the MOTOR contact on the lower branch was solved before the coil, left to right, and at that moment it still read FALSE: the branch is dark even though the label already shows TRUE.' },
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
          type: 'animation',
          body: 'Here is the start-dominant rung in slow motion, first used normally, then with the screwdriver.',
          anim: {
            kind: 'ladder',
            src: { text: '[START]  ---     (MOTOR)\n[MOTOR]  [STOP] +.' },
            steps: [
              { set: { START: false, STOP: true }, scans: 2, note: 'At rest. STOP reads TRUE, because the button is wired normally closed, and the motor is off.' },
              { set: { START: true }, scans: 2, note: 'Press Start. The top path powers the coil, and on the next scan the MOTOR contact closes the lower path as well.' },
              { set: { START: false }, scans: 2, note: 'Release Start. The motor holds itself in through the lower path, which runs through STOP. So far it behaves exactly like the stop-dominant version.' },
              { set: { STOP: false }, scans: 2, note: 'Press Stop. The lower path breaks, the motor drops out. Commissioning tests pass, and everyone goes home.' },
              { set: { STOP: true, START: true }, scans: 2, note: 'Months later an operator wedges a screwdriver behind the Start button to save pressing it. The motor runs through the top path.' },
              { set: { STOP: false }, scans: 2, note: 'Someone sees a problem and presses Stop. The lower path breaks, but the top path never went through STOP at all. The motor runs on.', calc: 'MOTOR := START OR (MOTOR AND STOP)\n      := 1 OR (1 AND 0) = 1' },
              { set: { STOP: true, START: false }, scans: 2, note: 'Compare the ST: in the stop-dominant form, MOTOR := (START OR MOTOR) AND STOP, the AND STOP sits outside the parentheses, so nothing can bypass it.' },
            ],
          },
        },
        {
          type: 'caution',
          body: `Why not simply latch the motor with a set coil, or keep its state in retentive memory so that it survives a power cut? Because then the pump **restarts by itself** when the power comes back, perhaps hours later, perhaps while a fitter has their hands in it. Machinery standards (EN 60204-1, for example) forbid automatic restart after a supply interruption. The seal-in circuit gets this right for free: when the power fails, the coil drops out, the hold is lost, and the machine waits for a deliberate press of Start.`,
        },
        {
          type: 'animation',
          body: 'Here is the power cut from that warning, on two versions of the same pump. One is the seal-in rung; the other latches MOTOR with a set coil into retentive memory, which survives a power loss.',
          anim: {
            kind: 'timing',
            duration: 12000,
            signals: [
              { name: 'supply', type: 'BOOL', points: [[0, true], [5000, false], [8000, true]] },
              { name: 'START', type: 'BOOL', points: [[0, false], [1000, true], [1500, false]] },
              { name: 'seal-in MOTOR', type: 'BOOL', points: [[0, false], [1000, true], [5000, false]] },
              { name: 'retained MOTOR', type: 'BOOL', points: [[0, false], [1000, true], [5000, false], [8300, true]] },
            ],
            steps: [
              { upTo: 4500, mark: { at: 1000, label: 'Start' }, note: 'Start is pressed at 1 s. Both versions start the pump and keep it running after Start is released.' },
              { upTo: 7900, mark: { at: 5000, label: 'power cut' }, note: 'At 5 s the supply fails. Everything stops, the PLC included. A fitter, seeing the pump stopped, opens the inspection cover to clear a blockage they have been waiting to get at.' },
              { upTo: 12000, mark: { at: 8300, label: 'restart by itself' }, note: 'The power returns at 8 s. The PLC boots in a fraction of a second. The seal-in version starts with MOTOR cleared and waits. The retained version still remembers MOTOR = TRUE, and the pump starts under the fitter’s hands. No one pressed anything.', calc: 'seal-in:  MOTOR lost at power-off → waits for Start\nretained: MOTOR kept → restarts alone ✗' },
            ],
          },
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
          type: 'animation',
          body: 'First the obvious design, one float, on a scope. The level lane is zoomed in on the top of the pit: 80 to 100 %.',
          anim: {
            kind: 'timing',
            duration: 20000,
            signals: [
              { name: 'level (%)', type: 'REAL', points: saw, range: [80, 100], guides: [{ v: 90, label: 'float LS_HIGH' }], tall: true },
              { name: 'LS_HIGH = PUMP', type: 'BOOL', points: [[0, false], ...chatter] },
            ],
            steps: [
              { upTo: 3200, mark: { at: 3000, label: 'float covered' }, note: 'Water seeps in at 3 % per second. At 90 % the float lifts and the pump starts.' },
              { upTo: 6000, note: 'The pump takes the level down half a centimetre, the float drops, and the pump stops. The water comes back up, and it starts again. Each cycle lasts a third of a second.', calc: 'one start every 0.67 s ≈ 90 starts a minute' },
              { upTo: 20000, note: 'In twenty seconds the pump has started about thirty times. A pump motor this size is typically allowed something like ten to twenty starts an hour, because every start heats its windings with the inrush current you saw in lesson 1.2. This one would burn out its contactor and its motor within days.', calc: '≈ 5400 starts an hour  vs  ≈ 15 allowed' },
            ],
          },
        },
        {
          type: 'animation',
          body: 'Now the two-float circuit from the schematic, over a full minute. The level lane shows the whole pit, with both floats drawn in.',
          anim: {
            kind: 'timing',
            duration: 60000,
            signals: [
              { name: 'level (%)', type: 'REAL', points: band, range: [0, 115], guides: [{ v: 90, label: 'LS_HIGH' }, { v: 10, label: 'LS_LOW' }], tall: true },
              { name: 'LS_HIGH', type: 'BOOL', points: [[0, false], [16700, true], [17300, false]] },
              { name: 'LS_LOW', type: 'BOOL', points: [[0, true], [43300, false], [43800, true]] },
              { name: 'PUMP', type: 'BOOL', points: [[0, false], [16700, true], [43300, false]] },
            ],
            steps: [
              { upTo: 16000, note: 'The pit fills from 40 %. The low float has been covered all along, the high float not yet, so the pump is off.' },
              { upTo: 20000, mark: { at: 16700, label: 'high float' }, note: 'At 90 % the high float closes and the pump starts. Within half a second the level has dropped and the high float opens again, but now K1’s own contact holds the pump in.', calc: 'PUMP := AUTO AND (LS_HIGH OR PUMP) AND LS_LOW\n     := 1 AND (0 OR 1) AND 1 = 1' },
              { upTo: 46000, mark: { at: 43300, label: 'low float' }, note: 'The pump runs all the way down to 10 %, where the low float drops and breaks the hold. One start has emptied 80 % of the pit.', calc: '1 start per 80 % of the pit' },
              { upTo: 60000, note: 'The pit refills from the bottom of the band. The gap between the two floats sets how often the pump starts: widen it and the pump starts less often but runs longer each time. Exactly like the hysteresis of a Schmitt trigger, which sets how much noise it can ignore.' },
            ],
          },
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
