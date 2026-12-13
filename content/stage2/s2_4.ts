// Stage 2.4: Edges. A scan sees states, not changes: counting boxes instead of scans, building an edge
// from a memory bit, P and N contacts, the one-button toggle, and anti-tie-down Start logic.
import { ld } from '../helpers';
import type { Src, Substage } from '../types';

/** ladder animations take the bare ladder source */
const anim = (s: Src) => s as Extract<Src, { lang: 'ladder' }>;

const levelCount = ld([{ name: 'COUNT', type: 'INT' }])`
// Belt: Start and Stop
[START]  [STOP]  (CONV)
[CONV]  +.

// Count the boxes passing the entry eye
[PE_IN]  {ADD COUNT 1 -> COUNT}
`;

const edgeCount = ld([{ name: 'COUNT', type: 'INT' }])`
// Belt: Start and Stop
[START]  [STOP]  (CONV)
[CONV]  +.

// Count the boxes: only on the scan the beam gets blocked
[P PE_IN]  {ADD COUNT 1 -> COUNT}
`;

const handEdge = ld([
  { name: 'COUNT', type: 'INT' },
  { name: 'PULSE', type: 'BOOL' },
  { name: 'PE_MEM', type: 'BOOL' },
])`
// Pulse: blocked now, but not in the previous scan
[PE_IN]  [/PE_MEM]  (PULSE)

// Remember this scan's value for the next scan
[PE_IN]  (PE_MEM)

// Count the pulses
[PULSE]  {ADD COUNT 1 -> COUNT}
`;

const runOutStarter = ld([
  { name: 'ON_BELT', type: 'INT' },
  { name: 'ENABLE', type: 'BOOL' },
])`
// Station enabled by Start, disabled by Stop
[START]  [STOP]  (ENABLE)
[ENABLE]  +.

[ENABLE]  (LAMP_RUN)
`;

const srToggle = ld()`
// Press: switch on if off
[PB1]  [/H1]  (S H1)

// Press: switch off if on
[PB1]  [H1]  (R H1)
`;

const toggle = ld([{ name: 'P1', type: 'BOOL' }])`
// One pulse per press
[P PB1]  (P1)

// H1 := H1 XOR P1: flip on a pulse, hold otherwise
[P1]   [/H1]  (H1)
[/P1]  [H1]   +.
`;

const rsStarter = ld([{ name: 'RUN_L', type: 'RS' }])`
// The 2.3.1 starter: RS run latch, Stop and overload dominate
[START]  {RS RUN_L}  (MOTOR)
[/STOP]  .           .
[/OL]    +.

[AUX]  (LAMP_RUN)

[/OL]  (LAMP_FAULT)
`;

const edgeAux = ld()`
// First try: start on the press, hold through the contactor feedback
[P START]  [STOP]  [OL]  (MOTOR)
[AUX]  +.
`;

const antiTieDown = ld()`
// Start only on a fresh press. While the button is still held, MOTOR
// holds itself until the contactor confirms; then AUX holds it
[P START]  ---      [STOP]  [OL]  (MOTOR)
[AUX]      ---      +.
[MOTOR]    [START]  +.

[AUX]  (LAMP_RUN)

[/OL]  (LAMP_FAULT)
`;

const P_START = '"kind":"P","tag":"START"';

export const s2_4: Substage = {
  id: 's2.4',
  title: 'Edges: acting on the moment of change',
  desc: 'Why a scan sees states and not changes, how to build an edge from one bit of memory, the P and N contacts, the one-button toggle, and a Start button that must really be pressed.',
  lessons: [
    {
      id: 's2.4.1',
      title: 'Counting boxes, not scans',
      cards: [
        {
          type: 'text',
          title: 'Ninety-seven boxes',
          body: `A packing line has a photo-eye at the entry of its conveyor, and the plant manager wants a box count on the shift report. A young engineer adds one rung: whenever the entry eye **PE_IN** is blocked, add 1 to COUNT.

\`\`\`ladder
[PE_IN]  {ADD COUNT 1 -> COUNT}
\`\`\`

The first shift report says 31,000 boxes. The truck carried 320. Nobody believes the report, and the engineer insists that the rung is correct: "the eye is blocked, so it adds one". Before you read on, run the number yourself.`,
        },
        {
          type: 'quiz',
          id: 's2.4.1.q1',
          quiz: {
            kind: 'predict',
            question: 'The belt runs at 30 cm/s, a box is 30 cm long, and the PLC scans every 10 ms. One single box is placed at the entry and carried past the eye. What is COUNT after it has passed? (Within ±10 counts.)',
            plant: 'conveyor',
            src: levelCount,
            steps: [
              { at: 0, set: { START: true }, note: 'belt started' },
              { at: 100, set: { START: false, box: true }, note: 'one box placed on the entry eye' },
            ],
            ask: [{ key: 'COUNT', at: 3000, label: 'COUNT at 3 s', tol: 10 }],
            show: ['CONV', 'PE_IN', 'COUNT'],
            explain: 'The box blocks the beam for its own length divided by the belt speed: 30 cm / 30 cm/s = 1 s. One second is 100 scans of 10 ms, and in every one of them the rung conducts and adds 1. So one box counts about 100. The program did exactly what the rung says: it counted **scans during which the eye was blocked**, not boxes.',
          },
        },
        {
          type: 'text',
          title: 'A scan sees states, not changes',
          body: `This is one of the deepest differences between a PLC and the code you are used to. Every scan the PLC looks at a frozen snapshot of its inputs, and the question a rung can ask about PE_IN is "is it TRUE **now**?". The event you care about, "a box has just arrived", is not a state: it is a **change** between two snapshots. A single snapshot cannot contain a change.

You have met this in hardware. A transparent latch is **level-triggered**: it follows its input as long as the enable is high. A D flip-flop is **edge-triggered**: it acts once, at the clock's transition. Microcontroller interrupts have the same choice, and you know what happens if you configure a button interrupt as level-triggered: the handler runs again and again for as long as the button is held.

So to detect a change, the program must remember what the input was in the previous scan and compare. That needs exactly one bit of memory per signal:

\`\`\`ladder
[PE_IN]  [/PE_MEM]  (PULSE)

[PE_IN]  (PE_MEM)
\`\`\`

The first rung says "blocked now, and not blocked last scan". The second rung then stores this scan's value for the next scan. The order is essential: the first rung reads PE_MEM **before** the second rung overwrites it, so for that one moment PE_MEM still holds the past. Swap the rungs and PULSE never comes on.`,
        },
        {
          type: 'animation',
          body: 'The hand-built edge detector, scan by scan. Watch PE_MEM: it is always one scan behind PE_IN, and PULSE is TRUE exactly when they disagree in one direction.',
          anim: {
            kind: 'ladder',
            src: anim(handEdge),
            steps: [
              { set: { PE_IN: false }, note: 'No box. PE_IN and PE_MEM are both FALSE, so PULSE is FALSE. COUNT is 0.' },
              { set: { PE_IN: true }, rung: 0, note: 'A box blocks the beam. In this scan PE_IN is TRUE, while PE_MEM still says FALSE from the last scan: the first rung conducts and PULSE is TRUE. The third rung adds 1. Then the second rung stores TRUE in PE_MEM.', calc: 'scan n:\n  rung 1: PE_IN = 1, PE_MEM = 0 → PULSE := 1\n  rung 2: PE_MEM := 1\n  rung 3: PULSE = 1 → COUNT := 0 + 1 = 1' },
              { rung: 0, note: 'The next scan: PE_IN is still TRUE, but now PE_MEM is TRUE too. The [/PE_MEM] contact is open, PULSE is FALSE, and COUNT stays at 1.', calc: 'scan n+1:\n  rung 1: PE_IN = 1, PE_MEM = 1 → PULSE := 0\n  rung 3: no add, COUNT = 1' },
              { scans: 20, note: 'The box takes another 98 scans to pass. Every one of them looks like the last: no pulse, no count.' },
              { set: { PE_IN: false }, note: 'The box clears the beam. PE_IN FALSE, PE_MEM updated to FALSE. Nothing is counted on the way out.' },
              { set: { PE_IN: true }, rung: 0, note: 'The next box: one more pulse, COUNT becomes 2. One box, one count, however long it takes to pass and however fast the PLC scans.' },
            ],
          },
        },
        {
          type: 'text',
          title: 'P and N contacts',
          body: `Because every program needs this, ladder has it built in. A **P contact** [P PE_IN] conducts for exactly one scan when PE_IN goes from FALSE to TRUE, a rising edge. An **N contact** [N PE_IN] conducts for one scan when it goes from TRUE to FALSE, a falling edge: "the box has just left". Each one keeps its own hidden memory bit, exactly like PE_MEM above. In Structured Text and FBD the same thing is the **R_TRIG** and **F_TRIG** function blocks.

The counting rung becomes:

\`\`\`ladder
[P PE_IN]  {ADD COUNT 1 -> COUNT}
\`\`\`

Two facts follow from the hidden memory. First, each edge contact is its own detector: two [P PE_IN] contacts in two rungs both fire in the same scan, independently. Second, an edge is a one-scan event, so anything that must last longer than one scan (a lamp, a motor) must be **latched** by it, with a Set coil or a seal-in, not driven directly by it. A lamp driven by [P PB1] lights for 10 ms, which nobody will ever see.`,
        },
        {
          type: 'quiz',
          id: 's2.4.1.q2',
          quiz: {
            kind: 'predict',
            question: 'The rung now uses a P contact. Three boxes are placed, at 0.1 s, 1.5 s and 3 s. Predict.',
            plant: 'conveyor',
            src: edgeCount,
            steps: [
              { at: 0, set: { START: true }, note: 'belt started' },
              { at: 100, set: { START: false, box: true }, note: 'box 1' },
              { at: 1500, set: { box: true }, note: 'box 2' },
              { at: 3000, set: { box: true }, note: 'box 3' },
            ],
            ask: [
              { key: 'COUNT', at: 1000, label: 'COUNT at 1 s, box 1 still on the eye' },
              { key: 'COUNT', at: 5000, label: 'COUNT at 5 s' },
            ],
            show: ['PE_IN', 'COUNT'],
            explain: 'At 1 s box 1 is still blocking the eye, but it was counted once, on the scan it arrived. Boxes 2 and 3 each add one on their own rising edge: COUNT is 3.',
          },
        },
        {
          type: 'quiz',
          id: 's2.4.1.q3',
          quiz: {
            kind: 'mcq',
            question: 'Some boxes have a hand-hole in the side. As one of them passes, PE_IN reads TRUE for 30 scans, FALSE for 3 scans (the beam shines through the hole), then TRUE for 60 scans. How much does the [P PE_IN] counter add for this box?',
            options: ['2', '1', '90', '0'],
            answer: 0,
            explain: 'An edge detector knows nothing about boxes, only transitions. The beam was blocked twice, so there were two rising edges and two counts. Real sensors chatter like this: a hand-hole, a shiny label, a bouncing contact. The cure is to ignore changes shorter than a few tens of milliseconds, a filter you will build with a timer in 2.5.',
          },
        },
        {
          type: 'quiz',
          id: 's2.4.1.q4',
          quiz: {
            kind: 'fill',
            question: 'The hand-built edge detector, in Structured Text. Complete the two lines, in the right order.',
            template: 'PULSE := PE_IN AND NOT ___;\nPE_MEM := ___;',
            answers: ['PE_MEM', 'PE_IN'],
            explain: 'First compare with the stored past, then overwrite the past with the present. In ST, as in ladder, statements run top to bottom within one scan, so the order of these two lines is the whole trick.',
          },
        },
        {
          type: 'exercise',
          id: 's2.4.1.ex1',
          exercise: {
            task: `The packing line wants to save energy and wear: the conveyor should only run while it carries something. Program the station:

- **START** enables the station and **STOP** disables it, Stop wins; **LAMP_RUN** is lit while the station is enabled
- the program keeps an INT **ON_BELT**: one more when a box **arrives** at the entry eye **PE_IN**, one less when a box **has left** the end eye **PE_END**
- while the station is enabled, the belt **CONV** runs whenever ON_BELT is above 0, and stops by itself when the last box has left the end eye
- boxes placed while the station is disabled are still counted, and are carried off once it is enabled

Declare ON_BELT as an INT in the tag table. Rung order matters here: think about which rung must see the updated count.`,
            plant: 'conveyor',
            starter: runOutStarter,
            solution: ld([
              { name: 'ON_BELT', type: 'INT' },
              { name: 'ENABLE', type: 'BOOL' },
            ])`
              // Station enabled by Start, disabled by Stop
              [START]  [STOP]  (ENABLE)
              [ENABLE]  +.

              // A box arrives at the entry: one more on the belt
              [P PE_IN]  {ADD ON_BELT 1 -> ON_BELT}

              // A box has left the end eye: one less
              [N PE_END]  {SUB ON_BELT 1 -> ON_BELT}

              // The belt runs only while there is something to carry
              [ENABLE]  [ON_BELT > 0]  (CONV)

              [ENABLE]  (LAMP_RUN)
            `,
            hint: 'A box arrives on the rising edge of PE_IN ([P PE_IN]) and has left on the falling edge of PE_END ([N PE_END]). Each drives an ADD or SUB box on ON_BELT. The belt rung is ENABLE in series with a compare contact [ON_BELT > 0], placed after the counting rungs.',
            show: ['ENABLE', 'PE_IN', 'PE_END', 'ON_BELT', 'CONV'],
            scenarios: [
              {
                name: 'One box, carried off, belt stops',
                steps: [
                  { at: 0, set: { START: true } },
                  { at: 100, set: { START: false } },
                  { at: 200, expect: { LAMP_RUN: true, CONV: false }, hold: 200, note: 'Enabled but empty: the belt stands' },
                  { at: 500, set: { box: true } },
                  { at: 700, expect: { CONV: true, ON_BELT: 1 }, note: 'A box: the belt runs' },
                  { at: 11000, expect: { CONV: false, ON_BELT: 0, LAMP_RUN: true }, hold: 1000, note: 'The box has left: the belt stops by itself' },
                ],
              },
              {
                name: 'Two boxes',
                steps: [
                  { at: 0, set: { START: true } },
                  { at: 100, set: { START: false, box: true } },
                  { at: 2500, set: { box: true } },
                  { at: 3000, expect: { ON_BELT: 2, CONV: true } },
                  { at: 10500, expect: { ON_BELT: 1, CONV: true }, note: 'First box gone, the second still on the belt' },
                  { at: 13500, expect: { ON_BELT: 0, CONV: false }, hold: 500, note: 'Both gone: stopped' },
                ],
              },
              {
                name: 'Stop, boxes placed while disabled, start again',
                steps: [
                  { at: 0, set: { START: true } },
                  { at: 100, set: { START: false, box: true } },
                  { at: 2000, set: { STOP: true } },
                  { at: 2100, set: { STOP: false } },
                  { at: 2200, expect: { CONV: false, LAMP_RUN: false, ON_BELT: 1 }, hold: 500, note: 'Stopped with a box on the belt' },
                  { at: 3000, set: { box: true } },
                  { at: 3200, expect: { ON_BELT: 2, CONV: false }, note: 'Counted while disabled' },
                  { at: 4000, set: { START: true } },
                  { at: 4100, set: { START: false } },
                  { at: 4300, expect: { CONV: true } },
                  { at: 16000, expect: { ON_BELT: 0, CONV: false }, note: 'Both carried off' },
                ],
              },
            ],
          },
        },
      ],
    },
    {
      id: 's2.4.2',
      title: 'One button, two jobs',
      cards: [
        {
          type: 'text',
          title: 'A light switch that would not switch',
          body: `A cleanroom has its lighting on a PLC, and the door panel has room for only one illuminated push button per light group: press once for on, press again for off. A **toggle**, like the light switch on a bedside lamp. It sounds like the easiest program in the world. The integrator's first attempt, on the training panel (PB1 is the button, H1 the light):

\`\`\`ladder
[PB1]  [/H1]  (S H1)

[PB1]  [H1]  (R H1)
\`\`\`

"If it is off, switch it on; if it is on, switch it off." Read it as a programmer and it looks fine. Predict it as a PLC.`,
        },
        {
          type: 'quiz',
          id: 's2.4.2.q1',
          quiz: {
            kind: 'predict',
            question: 'H1 is off. PB1 is pressed for 0.2 s and released. Predict.',
            plant: 'panel',
            src: srToggle,
            steps: [
              { at: 0, set: { PB1: true }, note: 'PB1 pressed' },
              { at: 200, set: { PB1: false }, note: 'released' },
            ],
            ask: [
              { key: 'H1', at: 100, label: 'H1 while PB1 is held' },
              { key: 'H1', at: 400, label: 'H1 after the release' },
            ],
            show: ['PB1', 'H1'],
            explain: 'In the first scan, rung 1 sees H1 FALSE and sets it. Rung 2, solved immediately after in the same scan, now sees H1 TRUE and resets it. At the end of the scan H1 is FALSE, and the same happens in every scan while the button is held. The light never comes on. The two rungs read each other\'s writes within one scan.',
          },
        },
        {
          type: 'text',
          title: 'Why it fails twice',
          body: `There are two separate bugs here, and fixing only one gives you a program that works sometimes, which is worse.

The first bug is the one you just predicted: **the second rung sees the first rung's write**. Any "if off then on, if on then off" spread over two rungs undoes itself in the same scan. The fix is to compute the new value in one rung, from the old one: H1 := H1 XOR PRESS. One coil, two parallel paths: "flip it" and "keep it".

\`\`\`ladder
[PB1]   [/H1]  (H1)
[/PB1]  [H1]   +.
\`\`\`

The second bug survives that fix: **a press lasts many scans**. Holding the button for 0.2 s is 20 scans, and the rung above flips H1 in every one of them. The light flickers at 50 Hz while the button is held, and where it ends up depends on whether the press lasted an odd or even number of scans. Exactly the level-triggered interrupt again.

The cure is an edge. A toggle flip-flop in digital logic is a D flip-flop with Q̄ fed back to D, flipping once per **clock edge**. The PLC version flips once per **press edge**. The hold path needs "no pulse this scan", which is the negation of an edge, and there is no such thing as a normally closed edge contact. So the pulse goes into a bit first:

\`\`\`ladder
[P PB1]  (P1)

[P1]   [/H1]  (H1)
[/P1]  [H1]   +.
\`\`\``,
        },
        {
          type: 'animation',
          body: 'The edge toggle, scan by scan. P1 lives for exactly one scan per press; H1 flips on that scan and holds on every other.',
          anim: {
            kind: 'ladder',
            src: anim(toggle),
            steps: [
              { set: { PB1: false }, note: 'Light off, button released. No pulse; the hold path [/P1] [H1] is open because H1 is FALSE. H1 stays FALSE.' },
              { set: { PB1: true }, rung: 1, note: 'Press. On this scan [P PB1] conducts once, P1 is TRUE, and the flip path [P1] [/H1] writes H1 := TRUE.', calc: 'rung 1: rising edge of PB1 → P1 := 1\nrung 2: P1 = 1, H1 = 0 → flip path conducts → H1 := 1' },
              { rung: 1, note: 'Next scan, the button still held. No edge, P1 is FALSE, so the flip path is dead. The hold path [/P1] [H1] conducts: H1 keeps TRUE.', calc: 'rung 1: no edge → P1 := 0\nrung 2: P1 = 0, H1 = 1 → hold path → H1 := 1' },
              { scans: 15, note: 'However long the press lasts, nothing more happens. One press, one change.' },
              { set: { PB1: false }, note: 'Released. The light stays on.' },
              { set: { PB1: true }, rung: 1, note: 'Second press: one pulse, and this time H1 was TRUE, so the flip path is open and the hold path is open too (P1 is TRUE). No path conducts: H1 := FALSE. The light goes off.', calc: 'rung 2: P1 = 1, H1 = 1\n  flip path [P1][/H1]: open\n  hold path [/P1][H1]: open → H1 := 0' },
            ],
          },
        },
        {
          type: 'quiz',
          id: 's2.4.2.q2',
          quiz: {
            kind: 'mcq',
            question: 'Why does the toggle store the edge in P1 instead of writing [P PB1] directly into the flip path and something into the hold path?',
            options: [
              'The hold path needs "no pulse this scan", and that negation only exists if the pulse is in a bit with a normally closed contact',
              'P contacts are not allowed in parallel branches',
              'Because a P contact only works with Set coils',
              'To make the program run faster',
            ],
            answer: 0,
            explain: 'The rung must say: flip when there is a pulse, hold when there is not. An edge contact only offers the first half. Storing the pulse in a bit gives you both [P1] and [/P1]. Storing an edge in a bit is common practice: it also lets several rungs react to the same press, all of them in the same scan.',
          },
        },
        {
          type: 'caution',
          body: `Toggles are for lights, modes and displays. **Never** start and stop a motor with one toggling button. A contact bounce, a double press or a lost scan silently flips the state, and the operator can no longer know what their press will do. Machine-safety standards require Stop to be its own control, which always stops, whatever state the program believes it is in.`,
        },
        {
          type: 'exercise',
          id: 's2.4.2.ex1',
          exercise: {
            task: `Program the cleanroom's door panel on the training panel:

- **PB1** toggles the work lights **H1**: one press on, the next press off
- **PB2** toggles the extraction fan indicator **H2** in the same way
- **PB3** is the "all off" button (wired NC, so **TRUE while not pressed**). Pressing it switches H1 and H2 off, and while it is held, presses on PB1 or PB2 do nothing
- **H4** lights while the lights or the fan are on, so the cleaners can see from the corridor that the room is in use

The toggle must change exactly once per press, however long the press lasts.`,
            plant: 'panel',
            starter: ld()`
              // Work lights: the first attempt
              [PB1]  [/H1]  (S H1)

              [PB1]  [H1]  (R H1)
            `,
            solution: ld([
              { name: 'P1', type: 'BOOL' },
              { name: 'P2', type: 'BOOL' },
            ])`
              // One pulse per press
              [P PB1]  (P1)

              [P PB2]  (P2)

              // Work lights: flip on a pulse, hold otherwise; all-off wins
              [P1]   [/H1]  [PB3]  (H1)
              [/P1]  [H1]   +.

              // Extraction fan: same pattern
              [P2]   [/H2]  [PB3]  (H2)
              [/P2]  [H2]   +.

              // Room in use
              [H1]  (H4)
              [H2]  +.
            `,
            hint: 'Two pulse bits, P1 and P2, each from a P contact. Each light is one rung with a flip path and a hold path in parallel; put [PB3] in series after the parallel pair so that "all off" breaks both paths.',
            show: ['PB1', 'PB2', 'PB3', 'H1', 'H2', 'H4'],
            scenarios: [
              {
                name: 'Toggle the lights',
                steps: [
                  { at: 0, set: { PB1: true } },
                  { at: 300, set: { PB1: false } },
                  { at: 400, expect: { H1: true, H4: true }, note: 'One press: on' },
                  { at: 600, set: { PB1: true } },
                  { at: 610, set: { PB1: false } },
                  { at: 700, expect: { H1: false, H4: false }, note: 'A short press: off' },
                  { at: 900, set: { PB1: true } },
                  { at: 1000, expect: { H1: true }, hold: 600, note: 'A long press: on, and stays on while held' },
                  { at: 1650, set: { PB1: false } },
                ],
              },
              {
                name: 'Lights and fan independently',
                steps: [
                  { at: 0, set: { PB2: true } },
                  { at: 200, set: { PB2: false } },
                  { at: 300, expect: { H2: true, H1: false, H4: true } },
                  { at: 400, set: { PB1: true } },
                  { at: 600, set: { PB1: false } },
                  { at: 700, expect: { H1: true, H2: true } },
                  { at: 800, set: { PB2: true } },
                  { at: 1000, set: { PB2: false } },
                  { at: 1100, expect: { H1: true, H2: false, H4: true }, note: 'Fan off, lights still on' },
                ],
              },
              {
                name: 'All off',
                steps: [
                  { at: 0, set: { PB1: true, PB2: true } },
                  { at: 200, set: { PB1: false, PB2: false } },
                  { at: 300, expect: { H1: true, H2: true } },
                  { at: 400, set: { PB3: true } },
                  { at: 500, expect: { H1: false, H2: false, H4: false }, note: 'All off' },
                  { at: 600, set: { PB1: true } },
                  { at: 800, set: { PB1: false } },
                  { at: 900, expect: { H1: false }, note: 'A press while all-off is held does nothing' },
                  { at: 1000, set: { PB3: false } },
                  { at: 1100, expect: { H1: false, H2: false }, hold: 300, note: 'Released: everything stays off' },
                ],
              },
            ],
          },
        },
      ],
    },
    {
      id: 's2.4.3',
      title: 'A Start that must be pressed',
      cards: [
        {
          type: 'text',
          title: 'The cliffhanger from 2.3',
          body: `In 2.3.1 you wrote a starter with an RS block, and Stop won even while the Start button was jammed. But the task left one question open: what happens when Stop is **released** while Start is still jammed?

It is not a contrived case. Start buttons jam on dirt and paint, and operators who are tired of pressing Start after every short stop have been known to wedge the button down with a coin or a strip of tape, so that "the machine starts again by itself". That is called **tie-down**, and it turns a manual machine into an automatic one without anybody deciding so. Predict it on your own 2.3.1 solution.`,
        },
        {
          type: 'quiz',
          id: 's2.4.3.q1',
          quiz: {
            kind: 'predict',
            question: 'The 2.3.1 RS starter. Start is taped down from the first moment. Stop is pressed at 0.4 s and released at 0.8 s. Predict.',
            plant: 'wiredStarter',
            src: rsStarter,
            steps: [
              { at: 0, set: { START: true }, note: 'Start taped down' },
              { at: 400, set: { STOP: true }, note: 'Stop pressed' },
              { at: 800, set: { STOP: false }, note: 'Stop released' },
            ],
            ask: [
              { key: 'MOTOR', at: 600, label: 'MOTOR while Stop is held' },
              { key: 'M1', at: 1200, label: 'Motor turning at 1.2 s, after Stop is released' },
            ],
            show: ['START', 'STOP', 'MOTOR', 'M1'],
            explain: 'While Stop is held, the reset input dominates and the motor stops. The moment Stop is released, the RS block sees S = TRUE and R1 = FALSE, and sets Q1 again. The motor restarts with nobody pressing anything. The same happens after an overload is reset. A held Start is a level, and a level keeps asking.',
          },
        },
        {
          type: 'text',
          title: 'Start on the press, not on the level',
          body: `Machine-safety rules require a start to come from a **deliberate action**, and a button that has been held for an hour is not one. The program should react to the moment the button goes down, the rising edge, and ignore it from then on. That makes every **tie-down** harmless: after a Stop or an overload, the only way to start again is to release Start and press it again.

The obvious edit is to put [P START] where [START] was. Combined with the feedback seal from 2.3.2, which protects you against supply dips, it looks like this:

\`\`\`ladder
[P START]  [STOP]  [OL]  (MOTOR)
[AUX]  +.
\`\`\`

Before you run it, remember two numbers: a P contact conducts for one scan, 10 ms, and the contactor needs about 30 ms to pull in.`,
        },
        {
          type: 'quiz',
          id: 's2.4.3.q2',
          quiz: {
            kind: 'predict',
            question: 'That rung, a normal press of Start for 0.2 s. Predict.',
            plant: 'wiredStarter',
            src: edgeAux,
            steps: [
              { at: 0, set: { START: true }, note: 'Start pressed' },
              { at: 200, set: { START: false }, note: 'released' },
            ],
            ask: [
              { key: 'MOTOR', at: 100, label: 'MOTOR while Start is held' },
              { key: 'M1', at: 500, label: 'Motor turning at 0.5 s' },
            ],
            show: ['START', 'MOTOR', 'AUX', 'M1'],
            explain: 'MOTOR is TRUE for exactly one scan: the edge passes, and the seal branch AUX is still FALSE because the contactor has only just been told to pull in. In the next scan the edge is gone, AUX is not there yet, and MOTOR drops. 10 ms of coil voltage is not enough to close a contactor, so the motor never starts. The edge and the feedback seal are each right, and together they fail.',
          },
        },
        {
          type: 'text',
          title: 'Bridging the gap',
          body: `The edge is too short for the feedback to arrive, so the rung needs a third path that holds MOTOR **while the start is in progress**, and only then. "In progress" means: we have already commanded the motor, and the operator is still holding Start.

\`\`\`ladder
[P START]  ---      [STOP]  [OL]  (MOTOR)
[AUX]      ---      +.
[MOTOR]    [START]  +.
\`\`\`

Walk through every case, because this is how real control engineers check a rung:

- **Normal press.** The edge sets MOTOR. While the finger stays on the button, [MOTOR] [START] holds it. Within about 40 ms the contactor closes and AUX takes over. Then the finger lifts.
- **Tie-down after a Stop.** Stop drops MOTOR. When Stop is released, there is no edge, AUX is FALSE and MOTOR is FALSE, so no path conducts. It stays off.
- **Overload reset with Start held.** The same: no edge, no restart.
- **Supply dip.** K1 falls out, AUX goes FALSE, nobody is holding Start, so MOTOR drops and stays off.

One corner remains, a supply dip while Start is jammed: the start-in-progress path then holds MOTOR through the dip. In 2.5 you will close it with a timer that watches how long MOTOR and AUX disagree. Real designs are built like this, by enumerating the cases and closing them one by one.`,
        },
        {
          type: 'animation',
          body: 'The anti-tie-down rung through a normal start and a taped-down Start button. AUX is set by hand a few scans after MOTOR, as the contactor would.',
          anim: {
            kind: 'ladder',
            src: { text: '[P START]  ---      [STOP]  [OL]  (MOTOR)\n[AUX]      ---      +.\n[MOTOR]    [START]  +.' },
            steps: [
              { set: { START: false, STOP: true, OL: true, AUX: false }, note: 'At rest. Three paths, all open: no edge, no feedback, no motor command.' },
              { set: { START: true }, note: 'Start pressed. The P contact conducts for this one scan, and MOTOR is written TRUE.' },
              { scans: 2, note: 'The edge has gone, but the third path conducts: MOTOR is TRUE from the last scan and START is still held. The contactor is pulling in.', calc: 'path 1: [P START] → no edge\npath 2: AUX = 0\npath 3: MOTOR = 1 AND START = 1 → conducts\nMOTOR := 1' },
              { set: { AUX: true }, note: 'K1 has closed and AUX arrives. Now two paths hold MOTOR.' },
              { set: { STOP: false }, note: 'Stop pressed, with Start still taped down. Stop is in series after all three paths: MOTOR drops, and a few milliseconds later the contactor drops out.' },
              { set: { AUX: false }, note: 'K1 has opened: AUX is FALSE.' },
              { set: { STOP: true }, scans: 3, note: 'Stop released. Start is still held, but its edge was long ago. AUX is FALSE and MOTOR is FALSE, so the third path is open too. The motor stays off: the tape no longer restarts anything.' },
              { set: { START: false }, note: 'Someone finds the tape and removes it.' },
              { set: { START: true }, note: 'A fresh press is a new edge: the motor starts again, deliberately.' },
            ],
          },
        },
        {
          type: 'quiz',
          id: 's2.4.3.q3',
          quiz: {
            kind: 'mcq',
            question: 'Which of these signals should be used through an edge rather than as a level?',
            options: [
              'The Start button of a conveyor',
              'The Stop button of the same conveyor',
              'The E-stop',
              'A high-level switch that must stop a filling pump',
            ],
            answer: 0,
            explain: 'Start is a request that should happen once, deliberately, so it acts on the press. Stop, the E-stop and the high-level switch are conditions: as long as they are active, the machine must stay stopped. Put any of them through an edge and a held Stop would only stop the machine for one scan, leaving the next Start free to run it while Stop is still pressed.',
          },
        },
        {
          type: 'exercise',
          id: 's2.4.3.ex1',
          exercise: {
            task: `Write the plant's new standard motor starter for the wired starter. It must survive everything you have met so far:

- **S1** starts the motor **only on a fresh press**: a taped-down Start must not restart the motor after a Stop or after an overload reset
- **S0** stops the motor, and Stop wins
- after a **supply dip** at the contactor, the motor stays off until somebody presses Start again
- a normal press of Start (0.1 s or longer) must start the motor
- **LAMP_RUN** follows the feedback contact; **LAMP_FAULT** lights while the overload is tripped`,
            plant: 'wiredStarter',
            starter: rsStarter,
            solution: antiTieDown,
            hint: 'Three parallel paths before [STOP] [OL]: the rising edge of START; the feedback AUX; and the start-in-progress path [MOTOR] [START]. Put wire cells in the first two rows so all three rejoin at the same boundary.',
            show: ['START', 'STOP', 'AUX', 'MOTOR', 'M1', 'LAMP_RUN'],
            requires: [{ pattern: P_START, message: 'Start must act on its rising edge: use a [P START] contact.' }],
            scenarios: [
              {
                name: 'Normal start and stop',
                steps: [
                  { at: 0, set: { START: true } },
                  { at: 100, set: { START: false } },
                  { at: 300, expect: { MOTOR: true, M1: true, LAMP_RUN: true }, note: 'A 0.1 s press starts the motor' },
                  { at: 500, set: { STOP: true } },
                  { at: 600, set: { STOP: false } },
                  { at: 700, expect: { MOTOR: false, M1: false }, hold: 400 },
                ],
              },
              {
                name: 'Taped-down Start',
                steps: [
                  { at: 0, set: { START: true } },
                  { at: 300, expect: { M1: true } },
                  { at: 400, set: { STOP: true } },
                  { at: 600, set: { STOP: false } },
                  { at: 700, expect: { MOTOR: false, M1: false }, hold: 800, note: 'Stop released, Start still held: no restart' },
                  { at: 1600, set: { START: false } },
                  { at: 1800, set: { START: true } },
                  { at: 1950, set: { START: false } },
                  { at: 2100, expect: { M1: true }, note: 'A fresh press starts it' },
                ],
              },
              {
                name: 'Overload reset with Start held',
                steps: [
                  { at: 0, set: { START: true } },
                  { at: 200, set: { START: false } },
                  { at: 400, fault: { trip: true } },
                  { at: 500, set: { START: true } },
                  { at: 600, expect: { MOTOR: false, LAMP_FAULT: true } },
                  { at: 800, fault: { trip: false } },
                  { at: 900, expect: { MOTOR: false, M1: false, LAMP_FAULT: false }, hold: 500, note: 'Overload reset while Start is held: no restart' },
                ],
              },
              {
                name: 'Supply dip',
                steps: [
                  { at: 0, set: { START: true } },
                  { at: 200, set: { START: false } },
                  { at: 400, expect: { M1: true } },
                  { at: 500, fault: { dip: true } },
                  { at: 800, fault: { dip: false } },
                  { at: 900, expect: { MOTOR: false, M1: false }, hold: 500, note: 'Supply back: the motor stays off' },
                ],
              },
            ],
          },
        },
      ],
    },
  ],
};
