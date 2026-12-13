// Stage 2.6: Counters. CTU batching on the conveyor (count on the way out, reset only a finished batch),
// CTD for a magazine, CTUD for boxes on the belt, and the power-up edge trap.
import { ld } from '../helpers';
import type { Src, Substage } from '../types';

const anim = (s: Src) => s as Extract<Src, { lang: 'ladder' }>;

const ctuPanel = ld([{ name: 'C1', type: 'CTU' }])`
// PB1 counts, PB2 resets; H1 once the count reaches 3
[PB1]  {CTU C1 PV=3}  (H1)
[PB2]  .
.      .
`;

const ctdPanel = ld([{ name: 'C_MAG', type: 'CTD' }])`
// PB2: magazine refilled (load 3 rivets); PB1: one rivet set
// H3: magazine empty
[PB1]  {CTD C_MAG PV=3}  (H3)
[PB2]  .
.      .
`;

const batchStarter = ld()`
// Belt: Start and Stop
[START]  [STOP]  (CONV)
[CONV]  +.

[CONV]  (LAMP_RUN)
`;

const BATCH_VARS = [
  { name: 'C_BATCH', type: 'CTU' },
  { name: 'T_ON', type: 'TON' },
  { name: 'T_OFF', type: 'TON' },
];

const batchSolution = ld(BATCH_VARS)`
// Boxes counted as they leave the end eye. Start clears the count,
// but only once the batch is complete
[N PE_END]  ---          {CTU C_BATCH PV=4}
[START]     [C_BATCH.Q]  .
.           .            .

// Belt: Start and Stop; stops by itself when the batch is complete
[START]  [STOP]  [/C_BATCH.Q]  (CONV)
[CONV]  +.

// Flasher while waiting for a pallet change
[C_BATCH.Q]  [/T_OFF.Q]  {TON T_ON PT=T#500ms}
.            .           .

[T_ON.Q]  {TON T_OFF PT=T#500ms}
.         .

// Lamp: steady while running, flashing while a pallet change is due
[CONV]       ---        (LAMP_RUN)
[C_BATCH.Q]  [/T_ON.Q]  +.
`;

const ctudAnim = ld([{ name: 'C_BELT', type: 'CTUD' }])`
// Boxes on the belt: up as one arrives, down as one leaves
[PE_IN]     {CTUD C_BELT PV=3}  (FULL)
[N PE_END]  .                   (EMPTY)
.           .
.           .
.           .
`;

const runOutAdd = ld([
  { name: 'ON_BELT', type: 'INT' },
  { name: 'ENABLE', type: 'BOOL' },
])`
// The 2.4.1 solution: ADD and SUB on an INT
[START]  [STOP]  (ENABLE)
[ENABLE]  +.

[P PE_IN]  {ADD ON_BELT 1 -> ON_BELT}

[N PE_END]  {SUB ON_BELT 1 -> ON_BELT}

[ENABLE]  [ON_BELT > 0]  (CONV)

[ENABLE]  (LAMP_RUN)
`;

const CTU_USED = '"fbType":"CTU"';
const CTUD_USED = '"fbType":"CTUD"';

export const s2_6: Substage = {
  id: 's2.6',
  title: 'Counters: CTU, CTD and CTUD',
  desc: 'The library counters and what they package for you: batching on the conveyor, a magazine that counts down, an up/down count of boxes on the belt, and the power-up trap of the built-in edge.',
  lessons: [
    {
      id: 's2.6.1',
      title: 'Counting to a batch',
      cards: [
        {
          type: 'text',
          title: 'Five boxes on a pallet for four',
          body: `At the end of the packing line, cartons drop from the conveyor onto a pallet. A pallet takes four layers' worth, and in this course a "layer" is one box, so: **four boxes, then the belt must stop** until a fork-lift driver has swapped the pallet and pressed Start. A fifth box lands on the floor, or worse, on the driver.

In 2.4.1 you counted with an ADD box behind an edge contact, and you could build this from that: compare the count with 4, reset it somewhere, think about overflow. Every PLC programmer in the world needs the same thing every week, so IEC 61131-3 packages it as a function block: the up counter **CTU**.`,
        },
        {
          type: 'text',
          title: 'The CTU block',
          body: `A CTU has three inputs and two outputs:

- **CU**, count up: CV increases by 1 on every **rising edge** of CU. The edge detector is built in, so CU can be fed with a plain contact.
- **R**, reset: while R is TRUE, CV is held at 0. Reset wins over counting.
- **PV**, the preset: the number you are counting towards.
- **CV**, the current value, an INT. It keeps counting past PV, and stops at 32767 rather than wrapping round.
- **Q**: TRUE while CV ≥ PV.

You have met this chip. A 74HC161 is a synchronous counter whose clock input counts edges and whose clear input wins over everything; put a magnitude comparator on its outputs and you have a CTU. In ladder the box is three rows tall, one per input: the rung's power is CU, a second row of contacts drives R, and PV is written on the box.

\`\`\`ladder
[PB1]  {CTU C1 PV=3}  (H1)
[PB2]  .
.      .
\`\`\``,
        },
        {
          type: 'animation',
          body: 'A CTU with PV = 3, through four counts and a reset.',
          anim: {
            kind: 'timing',
            duration: 4000,
            signals: [
              { name: 'CU', points: [[0, false], [200, true], [400, false], [800, true], [1000, false], [1400, true], [1600, false], [2000, true], [2200, false], [3200, true], [3400, false]] },
              { name: 'R', points: [[0, false], [2600, true], [2900, false]] },
              { name: 'CV', type: 'INT', points: [[0, 0], [200, 1], [800, 2], [1400, 3], [2000, 4], [2600, 0], [3200, 1]] },
              { name: 'Q', points: [[0, false], [1400, true], [2600, false]] },
            ],
            steps: [
              { upTo: 400, mark: { at: 200, label: 'edge' }, note: 'A rising edge on CU: CV goes from 0 to 1. Holding CU high adds nothing: the counter acts on edges, not on levels.' },
              { upTo: 1600, mark: { at: 1400, label: 'CV = PV' }, note: 'Second and third edges. At the third, CV = 3 = PV and Q turns on.', calc: 'Q := CV >= PV → 3 >= 3 → TRUE' },
              { upTo: 2400, note: 'A fourth edge: CV becomes 4. The counter does not stop at PV; Q simply stays TRUE. Whether a fourth box is acceptable is your program\'s business.' },
              { upTo: 3000, mark: { at: 2600, label: 'R' }, note: 'R goes TRUE: CV is forced to 0 and Q drops. While R stays TRUE, edges on CU would be ignored.' },
              { upTo: 4000, note: 'R released, and the next edge counts again from 0.' },
            ],
          },
        },
        {
          type: 'quiz',
          id: 's2.6.1.q1',
          quiz: {
            kind: 'predict',
            question: 'PB1 is pressed four times (at 0, 0.4, 0.8 and 1.2 s, each for 0.2 s), then PB2 is pressed at 1.6 s. Predict.',
            plant: 'panel',
            src: ctuPanel,
            steps: [
              { at: 0, set: { PB1: true } },
              { at: 200, set: { PB1: false } },
              { at: 400, set: { PB1: true } },
              { at: 600, set: { PB1: false } },
              { at: 800, set: { PB1: true } },
              { at: 1000, set: { PB1: false } },
              { at: 1200, set: { PB1: true } },
              { at: 1400, set: { PB1: false } },
              { at: 1600, set: { PB2: true }, note: 'reset' },
              { at: 1800, set: { PB2: false } },
            ],
            ask: [
              { key: 'H1', at: 700, label: 'H1 at 0.7 s' },
              { key: 'C1.CV', at: 1500, label: 'C1.CV at 1.5 s' },
              { key: 'H1', at: 1500, label: 'H1 at 1.5 s' },
              { key: 'C1.CV', at: 2000, label: 'C1.CV at 2.0 s' },
            ],
            show: ['PB1', 'PB2', 'C1.CV', 'H1'],
            explain: 'At 0.7 s two presses have been counted, CV = 2 < 3: H1 off. By 1.5 s there have been four rising edges: CV = 4, still ≥ 3, so H1 is on. The reset at 1.6 s clears CV to 0.',
          },
        },
        {
          type: 'quiz',
          id: 's2.6.1.q2',
          quiz: {
            kind: 'mcq',
            question: 'In the same scan, CU has a rising edge and R is TRUE. What is CV after the scan?',
            options: ['0: reset wins', '1', 'It keeps its old value', 'It depends on the rung order'],
            answer: 0,
            explain: 'Inside the block, R is checked first, and while it is TRUE nothing is counted. That is the safe choice: a reset button held down must give a clean zero, not a zero that a sensor edge immediately turns into a one.',
          },
        },
        {
          type: 'text',
          title: 'Designing the batch',
          body: `Three decisions turn a counter into a batch controller, and each one is a small trap.

**Where to count.** The box should count once it has really gone, so count the falling edge of the end eye, [N PE_END]: the box has **left** the beam. Count the rising edge instead and the belt stops with the fourth box still on the belt, blocking the eye.

**What Start resets.** "Start resets the counter" sounds right, until an operator presses Stop halfway through a pallet to clear a jam and then Start: the count goes back to 0 and the pallet gets six boxes. Start should only clear a **finished** batch: R gets [START] in series with [C_BATCH.Q]. A CTU box needs one more column for that, so the second row has room for two contacts.

**Rung order.** The counter rung comes before the belt rung. In the scan in which the fourth box leaves, the counter sets Q, and the belt rung below already sees it and stops the belt in the same scan. In the scan in which Start clears a finished batch, the belt rung already sees Q FALSE and starts.

Finally, tell the fork-lift driver what is going on: the lamp is steady while the belt runs and flashes while a pallet change is due. That is your flasher from 2.5.2, enabled by C_BATCH.Q.`,
        },
        {
          type: 'exercise',
          id: 's2.6.1.ex1',
          exercise: {
            task: `Program the palletising conveyor. The automatic feeder puts a box on the belt every 2.5 s:

- **START** starts the belt and **STOP** stops it, Stop wins
- a box counts once it has **left** the end eye **PE_END**. After **4** boxes the belt stops by itself
- **START** after a finished batch starts a new one from 0. **START** after a Stop in the middle of a batch **continues** that batch: the count is kept
- **LAMP_RUN** is steady while the belt runs, and flashes (0.5 s on, 0.5 s off) while a finished batch waits for its pallet change

Use a **CTU** for the count.`,
            plant: 'conveyor',
            starter: batchStarter,
            solution: batchSolution,
            hint: 'CU: [N PE_END]. R: [START] in series with [C_BATCH.Q], so only a finished batch is cleared; put a wire after the N contact so the box sits in the third column. The belt rung gets [/C_BATCH.Q]. The lamp is [CONV] in parallel with the flasher\'s [C_BATCH.Q] [/T_ON.Q].',
            show: ['START', 'STOP', 'PE_END', 'C_BATCH.CV', 'CONV', 'LAMP_RUN'],
            requires: [{ pattern: CTU_USED, message: 'Use a CTU block for the batch count.' }],
            scenarios: [
              {
                name: 'A full batch, then the next',
                steps: [
                  { at: 0, set: { START: true, feeder: true } },
                  { at: 200, set: { START: false } },
                  { at: 15000, expect: { CONV: true }, hold: 1300, note: 'Three boxes gone, the fourth on its way' },
                  { at: 16700, expect: { CONV: false, 'C_BATCH.CV': 4 }, hold: 1000, note: 'The fourth box has left: the belt stops' },
                  { at: 16600, expect: { LAMP_RUN: true }, hold: 300, note: 'The lamp flashes: on...' },
                  { at: 17100, expect: { LAMP_RUN: false }, hold: 300, note: '...off...' },
                  { at: 17600, expect: { LAMP_RUN: true }, hold: 300, note: '...on' },
                  { at: 18000, set: { START: true } },
                  { at: 18200, set: { START: false } },
                  { at: 18300, expect: { CONV: true, LAMP_RUN: true, 'C_BATCH.CV': 0 }, hold: 1000, note: 'A new batch from 0' },
                ],
              },
              {
                name: 'Stop in the middle of a batch',
                steps: [
                  { at: 0, set: { START: true, feeder: true } },
                  { at: 200, set: { START: false } },
                  { at: 12000, set: { STOP: true } },
                  { at: 12200, set: { STOP: false } },
                  { at: 12300, expect: { CONV: false, 'C_BATCH.CV': 2 }, hold: 1500, note: 'Stopped after two boxes' },
                  { at: 14000, set: { START: true } },
                  { at: 14200, set: { START: false } },
                  { at: 14300, expect: { CONV: true, 'C_BATCH.CV': 2 }, note: 'Start continues the batch: the count is kept' },
                  { at: 18700, expect: { CONV: false, 'C_BATCH.CV': 4 }, hold: 500, note: 'Two more boxes, and the batch is complete' },
                ],
              },
            ],
          },
        },
      ],
    },
    {
      id: 's2.6.2',
      title: 'Counting down and both ways',
      cards: [
        {
          type: 'text',
          title: 'A magazine and a belt',
          body: `Counting up to a target is one shape of problem. Two others are just as common, and the library has a block for each.

A riveting station holds a **magazine** of rivets. When a fresh magazine is loaded, the machine knows how many it holds; each rivet set takes one away; at zero the machine must stop and ask for a refill, before it tries to set a rivet that is not there. That is counting **down** from a loaded value: the **CTD**. Its inputs are **CD** (count down on each rising edge), **LD** (load: CV := PV) and **PV**; its Q is TRUE while CV ≤ 0. Note the default: at power-up CV is 0 and Q is TRUE, so the machine believes the magazine is **empty** until somebody loads it. Safe by default.

And in 2.4.1 you counted boxes **on** the belt: one more at the entry, one less at the exit. That is counting both ways, the **CTUD**: CU counts up, CD counts down, R clears, LD loads PV. It has two Q outputs: **QU** (CV ≥ PV, "full") and **QD** (CV ≤ 0, "empty"). In ladder it is the tallest box you will meet, five rows, one per input. The first output, QU, powers the coil in its own row, and QD the coil in the second row.`,
        },
        {
          type: 'quiz',
          id: 's2.6.2.q1',
          quiz: {
            kind: 'predict',
            question: 'The rivet magazine on the training panel: PB2 loads it with PV = 3, PB1 is one rivet set, H3 means "magazine empty". PB2 is pressed at 0 s, then PB1 three times (0.4, 0.8 and 1.2 s). Predict.',
            plant: 'panel',
            src: ctdPanel,
            steps: [
              { at: 0, set: { PB2: true }, note: 'magazine loaded' },
              { at: 200, set: { PB2: false } },
              { at: 400, set: { PB1: true } },
              { at: 600, set: { PB1: false } },
              { at: 800, set: { PB1: true } },
              { at: 1000, set: { PB1: false } },
              { at: 1200, set: { PB1: true } },
              { at: 1400, set: { PB1: false } },
            ],
            ask: [
              { key: 'H3', at: 300, label: 'H3 after loading' },
              { key: 'C_MAG.CV', at: 1100, label: 'C_MAG.CV at 1.1 s' },
              { key: 'H3', at: 1500, label: 'H3 at 1.5 s' },
            ],
            show: ['PB1', 'PB2', 'C_MAG.CV', 'H3'],
            explain: 'Loading sets CV to 3, so Q (CV ≤ 0) is FALSE and the empty lamp goes out. Two rivets later CV is 1. The third brings it to 0: Q turns TRUE and H3 lights, before the machine tries to set a fourth rivet that does not exist.',
          },
        },
        {
          type: 'animation',
          body: 'A CTUD counting boxes on the belt, PV = 3. FULL is QU and EMPTY is QD.',
          anim: {
            kind: 'ladder',
            src: anim(ctudAnim),
            steps: [
              { set: { PE_IN: false, PE_END: false }, note: 'An empty belt. CV = 0, so QD, EMPTY, is TRUE. Starting at zero with "empty" true is the right default for a belt nobody has loaded yet.' },
              { set: { PE_IN: true }, note: 'A box blocks the entry eye: a rising edge on CU. CV becomes 1 and EMPTY drops.', calc: 'CU edge → CV := 0 + 1 = 1\nQD := CV <= 0 → FALSE' },
              { set: { PE_IN: false }, note: 'It moves on. CU falls; nothing changes.' },
              { set: { PE_IN: true }, note: 'Second box.' },
              { set: { PE_IN: false }, note: 'CV is 2. Neither empty nor full: both coils are dark.' },
              { set: { PE_IN: true }, note: 'Third box: CV = 3 = PV, and QU, FULL, turns on.', calc: 'QU := CV >= PV → 3 >= 3 → TRUE' },
              { set: { PE_IN: false, PE_END: true }, note: 'The first box reaches the end eye. Nothing yet: CD is fed by [N PE_END], which waits for the box to leave.' },
              { set: { PE_END: false }, note: 'The box leaves the end eye: the N contact gives one pulse, CD sees a rising edge, CV drops to 2, and FULL goes out.' },
            ],
          },
        },
        {
          type: 'text',
          title: 'The edge that fires at power-up',
          body: `Why feed CD with [N PE_END], when the counter already detects edges on its own? Wouldn't [/PE_END] be simpler: its rising edge is the falling edge of PE_END?

Try it in your head on the very first scan after power-up. The belt is empty, so PE_END is FALSE and [/PE_END] conducts: CD is TRUE. The counter's internal edge memory starts at FALSE, like every memory at power-up. FALSE last scan, TRUE now: that is a rising edge. The CTUD counts one box **down** that never existed, and CV starts at **−1**. From then on the belt runs one box short of what is on it, and the last box of every run stays on the belt.

The [N PE_END] contact has its own memory, also FALSE at power-up, and it only conducts when PE_END goes from TRUE to FALSE, which cannot happen on the first scan. The general lesson is worth writing on your wall: **any edge detector fed with a signal that is already TRUE at power-up fires once, in the first scan**. A normally closed sensor, an inverted contact, a selector already switched on: check them all.`,
        },
        {
          type: 'quiz',
          id: 's2.6.2.q2',
          quiz: {
            kind: 'mcq',
            question: 'In one scan a box arrives at the entry eye (an edge on CU) and another leaves the end eye (an edge on CD). What does the CTUD do?',
            options: [
              'Nothing: one in and one out cancel, CV is unchanged',
              'It counts up, because CU is checked first',
              'It counts down, because CD is checked last',
              'It counts up and down, so CV changes by 2',
            ],
            answer: 0,
            explain: 'IEC 61131-3 says that simultaneous up and down edges cancel. That is exactly right for a belt: one box in and one box out leaves the same number on it. With an ADD rung and a SUB rung you would get the same result by luck of arithmetic; the CTUD states it as a rule.',
          },
        },
        {
          type: 'exercise',
          id: 's2.6.2.ex1',
          exercise: {
            task: `Rewrite the energy-saving conveyor of 2.4.1 with a library counter, and add a warning for the operator who loads it:

- **START** enables the station and **STOP** disables it, Stop wins
- a **CTUD** counts the boxes on the belt: up as a box **arrives** at **PE_IN**, down as a box **has left** **PE_END**
- while enabled, the belt runs whenever the belt is not empty, and stops when the last box has left the end eye
- the belt is **full** at 3 boxes. While it holds 3 or more, **LAMP_RUN flashes** (0.5 s on, 0.5 s off) to tell the operator to stop loading. Otherwise LAMP_RUN is steady while the station is enabled, and dark when it is disabled
- the count must be right from the very first scan after power-up`,
            plant: 'conveyor',
            starter: runOutAdd,
            solution: ld([
              { name: 'ENABLE', type: 'BOOL' },
              { name: 'C_BELT', type: 'CTUD' },
              { name: 'T_ON', type: 'TON' },
              { name: 'T_OFF', type: 'TON' },
            ])`
              // Station enabled by Start, disabled by Stop
              [START]  [STOP]  (ENABLE)
              [ENABLE]  +.

              // Boxes on the belt: up on arrival, down once one has left
              [PE_IN]     {CTUD C_BELT PV=3}
              [N PE_END]  .
              .           .
              .           .
              .           .

              // Belt: enabled and not empty
              [ENABLE]  [/C_BELT.QD]  (CONV)

              // Flasher while the belt is full
              [C_BELT.QU]  [/T_OFF.Q]  {TON T_ON PT=T#500ms}
              .            .           .

              [T_ON.Q]  {TON T_OFF PT=T#500ms}
              .         .

              // Lamp: steady while enabled and not full; flashing while full
              [ENABLE]     [/C_BELT.QU]  (LAMP_RUN)
              [C_BELT.QU]  [/T_ON.Q]     +.
            `,
            hint: 'The CTUD box is five rows tall: CU in the first row, CD in the second ([N PE_END], not [/PE_END]), and three empty rows for R, LD and PV. The belt is [ENABLE] [/C_BELT.QD]. The lamp has two paths: enabled and not full, or full and in the first half of the flasher.',
            show: ['PE_IN', 'PE_END', 'C_BELT.CV', 'CONV', 'LAMP_RUN'],
            requires: [{ pattern: CTUD_USED, message: 'Use a CTUD block to count the boxes on the belt.' }],
            scenarios: [
              {
                name: 'First scan: empty belt',
                steps: [
                  { at: 50, expect: { 'C_BELT.CV': 0, CONV: false, LAMP_RUN: false }, hold: 300, note: 'Power-up with an empty belt: count 0' },
                ],
              },
              {
                name: 'One box carried off',
                steps: [
                  { at: 0, set: { START: true } },
                  { at: 100, set: { START: false } },
                  { at: 200, expect: { LAMP_RUN: true, CONV: false }, hold: 200 },
                  { at: 500, set: { box: true } },
                  { at: 700, expect: { CONV: true, 'C_BELT.CV': 1 } },
                  { at: 11000, expect: { CONV: false, 'C_BELT.CV': 0, LAMP_RUN: true }, hold: 1000, note: 'Empty again: the belt stops' },
                ],
              },
              {
                name: 'Full belt warning',
                steps: [
                  { at: 0, set: { START: true, feeder: true } },
                  { at: 200, set: { START: false } },
                  { at: 5200, expect: { 'C_BELT.CV': 3 }, note: 'Three boxes on the belt' },
                  { at: 5100, expect: { LAMP_RUN: true }, hold: 300, note: 'Full: the lamp flashes, on...' },
                  { at: 5600, expect: { LAMP_RUN: false }, hold: 300, note: '...off' },
                  { at: 8000, expect: { 'C_BELT.CV': 4 }, note: 'A fourth box: still full' },
                  { at: 9500, expect: { 'C_BELT.CV': 3 }, note: 'The first box has left' },
                ],
              },
              {
                name: 'Disabled',
                hidden: true,
                steps: [
                  { at: 0, set: { START: true, box: true } },
                  { at: 200, set: { START: false } },
                  { at: 1000, set: { STOP: true } },
                  { at: 1200, set: { STOP: false } },
                  { at: 1100, expect: { CONV: false, LAMP_RUN: false, 'C_BELT.CV': 1 }, hold: 1000 },
                ],
              },
            ],
          },
        },
      ],
    },
  ],
};
