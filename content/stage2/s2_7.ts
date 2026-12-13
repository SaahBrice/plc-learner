// Stage 2.7: Interlocks. The reversing drive of the gate: software and hardwired interlocks, reversing
// through a rest pause, welded contacts and mirror contacts, the layers of protection, and travel supervision.
import { gateDrawing } from '../../plants/wiredGate';
import { ld } from '../helpers';
import type { Substage } from '../types';

const naiveGate = ld()`
// Open: seal-in until the open limit
[OPEN]  ---  [STOP]  [OL]  [LS_OPEN]  (K_OPEN)
[K_OPEN]  +.

// Close: seal-in until the closed limit
[CLOSE]  ---  [STOP]  [OL]  [LS_CLOSED]  (K_CLOSE)
[K_CLOSE]  +.
`;

const REV_VARS = [
  { name: 'REQ_OP', type: 'BOOL' },
  { name: 'REQ_CL', type: 'BOOL' },
  { name: 'T_REST', type: 'TON' },
];

const reversing = ld(REV_VARS)`
// Requests: the opposite button takes over, so a press reverses
[OPEN]    ---  [STOP]  [OL]  [LS_OPEN]  [/CLOSE]  (REQ_OP)
[REQ_OP]  +.

[CLOSE]   ---  [STOP]  [OL]  [LS_CLOSED]  [/OPEN]  (REQ_CL)
[REQ_CL]  +.

// Rest: both contactors have been off for 0.5 s
[/K_OPEN]  [/K_CLOSE]  {TON T_REST PT=T#500ms}
.          .           .

// Start only after the rest; then hold through the own output.
// Software interlock: never with the other direction
[REQ_OP]  [T_REST.Q]   [/K_CLOSE]  (K_OPEN)
.         +[K_OPEN]    +.

[REQ_CL]  [T_REST.Q]   [/K_OPEN]  (K_CLOSE)
.         +[K_CLOSE]   +.
`;

const supervised = ld([...REV_VARS, { name: 'T_TRAVEL', type: 'TON' }, { name: 'FAULT', type: 'BOOL' }])`
// Requests, blocked while a fault is stored
[OPEN]    ---  [STOP]  [OL]  [/FAULT]  [LS_OPEN]  [/CLOSE]  (REQ_OP)
[REQ_OP]  +.

[CLOSE]   ---  [STOP]  [OL]  [/FAULT]  [LS_CLOSED]  [/OPEN]  (REQ_CL)
[REQ_CL]  +.

// Rest pause before any start
[/K_OPEN]  [/K_CLOSE]  {TON T_REST PT=T#500ms}
.          .           .

[REQ_OP]  [T_REST.Q]   [/K_CLOSE]  (K_OPEN)
.         +[K_OPEN]    +.

[REQ_CL]  [T_REST.Q]   [/K_OPEN]  (K_CLOSE)
.         +[K_CLOSE]   +.

// Travel supervision: a movement must reach its limit within 7 s
[K_OPEN]   ---  {TON T_TRAVEL PT=T#7s}  (S FAULT)
[K_CLOSE]  +.   .

// Stop acknowledges the fault
[/STOP]  (R FAULT)

// Beacon: moving, or a fault stored
[K_OPEN]   (BEACON)
[K_CLOSE]  +.
[FAULT]    +.
`;

export const s2_7: Substage = {
  id: 's2.7',
  title: 'Interlocks: never both at once',
  desc: 'The reversing drive of the yard gate: why two contactors must never close together, software and hardwired interlocks, reversing through a rest pause, welded contacts, the layers of protection, and supervising the travel time.',
  lessons: [
    {
      id: 's2.7.1',
      title: 'Two directions, one motor',
      cards: [
        {
          type: 'text',
          title: 'Swapping two phases',
          body: `A three-phase motor turns the way its rotating field turns, and the field turns in the order L1, L2, L3 reach the windings. Swap any two of them and the motor runs the other way. That is all a reversing drive is: two contactors, **K1** feeding the motor L1-L2-L3 and **K2** feeding it L2-L1-L3. Look at the power circuit of the yard gate on the next card: K2 sits beside K1, with its first two poles crossed.

Now picture both contactors closed at once. K1 connects L1 to the motor's first terminal; K2 connects L2 to the same terminal. L1 and L2 are connected directly through two sets of contacts: a phase-to-phase short circuit of the 400 V supply. The breaker trips within milliseconds, but not before the contacts have been hit by thousands of amps. Often they weld.

So the one rule of a reversing drive is absolute: **K1 and K2 must never conduct at the same time**. The mechanisms that enforce it are called **interlocks**. An apprentice wrote the first program for the gate as two independent seal-in rungs, one per direction. Predict what happens when somebody presses Close while the gate is opening.`,
        },
        {
          type: 'quiz',
          id: 's2.7.1.q1',
          quiz: {
            kind: 'predict',
            question: 'The two-seal-in program. Open is pressed at 0 s; while the gate is opening, Close is pressed at 1 s. Predict at 1.3 s.',
            plant: 'wiredGate',
            src: naiveGate,
            steps: [
              { at: 0, set: { OPEN: true }, note: 'Open' },
              { at: 200, set: { OPEN: false } },
              { at: 1000, set: { CLOSE: true }, note: 'Close, while opening' },
              { at: 1200, set: { CLOSE: false } },
            ],
            ask: [
              { key: 'K_OPEN', at: 1300, label: 'PLC output K_OPEN' },
              { key: 'K_CLOSE', at: 1300, label: 'PLC output K_CLOSE' },
              { key: 'K2', at: 1300, label: 'Contactor K2 pulled in' },
              { key: 'SHORT', at: 1300, label: 'Short circuit' },
            ],
            show: ['OPEN', 'CLOSE', 'K_OPEN', 'K_CLOSE', 'K1', 'K2', 'SHORT'],
            explain: 'Nothing in the program stops the second rung, so both outputs are TRUE: the PLC is commanding a short circuit. It does not happen, because K2\'s coil is wired through the normally closed contact 21-22 of K1, and that contact is open while K1 is pulled in. K2 never gets voltage. The gate keeps opening, and the program believes it is closing. The copper saved a program that was wrong.',
          },
        },
        {
          type: 'text',
          title: 'The hardwired interlock',
          body: `Look at the output paths of the gate's I/O drawing. %QX0.0 does not go straight to K1's coil: it goes through **K2 21-22**, a normally closed auxiliary contact of the other contactor. And %QX0.1 goes through **K1 21-22** before reaching K2's coil. Each contactor, once pulled in, opens the coil circuit of the other. This is the **hardwired interlock**, and it works whatever the program does, because it is made of the contactors themselves.

That is not a reason to leave it to the copper. The program should never command both directions, for three reasons. A program that commands an impossible state has lost track of the machine: the gate above believes it is closing while it opens. An HMI showing "closing" is now lying to the operator. And the day somebody bridges the interlock contacts to troubleshoot, the program is the only protection left.

So the program gets its own **software interlock**: [/K_CLOSE] in series in the K_OPEN rung, and [/K_OPEN] in the K_CLOSE rung. And the requests are designed so that pressing one direction cancels the other: [/CLOSE] in the open request, [/OPEN] in the close request. Pressing Close while opening then means **reverse**.`,
        },
        {
          type: 'animation',
          body: 'The gate drawing, operated by the PLC outputs. Watch the coil path of K2 while K1 is in, and then what happens to the same direction change when the interlock contacts are bridged.',
          anim: {
            kind: 'schematic',
            diagram: gateDrawing(),
            steps: [
              { plc: { K_OPEN: true, BEACON: true }, wait: 200, hl: ['K1'], note: 'The PLC switches K_OPEN. K1 pulls in: the gate opens. In the I/O sheet, K1 21-22 in the K2 coil path is now open.' },
              { plc: { K_OPEN: true, K_CLOSE: true, BEACON: true }, wait: 200, hl: ['K1', 'K2'], note: 'A faulty program also switches K_CLOSE. The output LED lights, but the path stops at the open K1 21-22: K2\'s coil gets no voltage. The hardwired interlock holds.' },
              { plc: { K_OPEN: false, K_CLOSE: true, BEACON: true }, wait: 200, hl: ['K1', 'K2'], note: 'Now the program drops K_OPEN and keeps K_CLOSE, in one scan. K1 opens; as its armature falls, 21-22 closes and K2\'s coil gets voltage. K2 needs about 30 ms to close, and K1\'s arc has died by then: the motor reverses with no short, but at full speed, which slams the gearbox.', calc: 'K1 opens → 21-22 closes → K2 coil energised\nK1 arc ≈ 15 ms  <  K2 pull-in ≈ 30 ms ⇒ no overlap' },
              { plc: { K_OPEN: false, K_CLOSE: false }, wait: 300, note: 'Stop. A technician troubleshooting a "contactor that does not pull in" bridges both interlock contacts with jumpers, and forgets them.' },
              { jumper: { J1: true, J2: true }, plc: { K_OPEN: true, BEACON: true }, wait: 200, hl: ['J1', 'J2', 'K1'], note: 'The jumpers, red and dashed. Opening looks completely normal.' },
              { plc: { K_OPEN: true, K_CLOSE: true, BEACON: true }, wait: 100, hl: ['K1', 'K2', 'Q1'], note: 'The faulty program switches K_CLOSE as well. Nothing in the copper stands in the way any more: K2 pulls in with K1 still closed, L1 meets L2, and the motor breaker -Q1 trips. Without the interlock contacts, the program is the only thing between the supply and a short circuit.' },
            ],
          },
        },
        {
          type: 'text',
          title: 'Reversing through a pause',
          body: `Even with both interlocks, switching straight from one direction to the other is bad practice, for two reasons you have met separately.

The first is electrical. Switching K1 off and K2 on in the same scan leaves only the contactors' own timing between an arc and the next contact closing, the race you saw in the star-delta changeover. The hardwired interlock wins that race by a few milliseconds; with the contacts bridged it loses.

The second is mechanical. Reversing a motor that is still turning at full speed, called **plugging**, makes it draw more than its starting current while the load, a gearbox and half a tonne of steel leaf, is wrenched from one direction to the other. Gate operators specify a pause for exactly this reason.

So the program waits until **both outputs have been off for 0.5 s** before it allows either to start:

\`\`\`ladder
[/K_OPEN]  [/K_CLOSE]  {TON T_REST PT=T#500ms}
.          .           .

[REQ_OP]  [T_REST.Q]   [/K_CLOSE]  (K_OPEN)
.         +[K_OPEN]    +.
\`\`\`

The rest timer resets the moment either contactor is on, so K_OPEN needs its own contact in parallel with T_REST.Q to hold itself once started: [T_REST.Q] says "may start", [K_OPEN] says "already running". The +[K_OPEN] notation puts a contact under T_REST.Q, linked to the row above on both sides.`,
        },
        {
          type: 'animation',
          body: 'A reversal on a time line: opening, Close pressed at 2 s, the pause, then closing.',
          anim: {
            kind: 'timing',
            duration: 3500,
            signals: [
              { name: 'CLOSE', points: [[0, false], [2000, true], [2200, false]] },
              { name: 'REQ_OP', points: [[0, true], [2000, false]] },
              { name: 'REQ_CL', points: [[0, false], [2000, true]] },
              { name: 'K_OPEN', points: [[0, true], [2000, false]] },
              { name: 'T_REST.Q', points: [[0, false], [2510, true], [2520, false]] },
              { name: 'K_CLOSE', points: [[0, false], [2520, true]] },
            ],
            steps: [
              { upTo: 2000, note: 'The gate is opening: REQ_OP and K_OPEN are TRUE. The rest timer is reset, because K_OPEN is on.' },
              { upTo: 2200, mark: { at: 2000, label: 'Close' }, note: 'Close is pressed. In the same scan [/CLOSE] breaks the open request and the close request latches. K_OPEN drops with its request.' },
              { upTo: 2510, mark: { at: 2510, label: 'rest done' }, note: 'Both outputs are off, so T_REST times. K_CLOSE waits: its request is there but T_REST.Q is not. The leaf coasts to a halt.', calc: 'K_OPEN off at 2.00 s\nrest 0.50 s (+1 scan)\n⇒ K_CLOSE at ≈ 2.51 s' },
              { upTo: 3500, note: 'T_REST.Q comes on and K_CLOSE starts; from then on it holds itself through its own contact. The rest timer resets at once, since K_CLOSE is now on: T_REST.Q was a one-scan permission.' },
            ],
          },
        },
        {
          type: 'quiz',
          id: 's2.7.1.q2',
          quiz: {
            kind: 'mcq',
            question: 'Why does the rest timer watch the outputs K_OPEN and K_CLOSE rather than the requests REQ_OP and REQ_CL?',
            options: [
              'The pause must start when the last contactor was switched off; a request can change from one direction to the other in a single scan without the two ever being off together',
              'Because outputs are faster than internal bits',
              'Because TON blocks cannot read internal bits',
              'It makes no difference',
            ],
            answer: 0,
            explain: 'During a reversal the close request takes over from the open request in the same scan, so "no request" never happens and a timer on the requests would never run. What has to rest is the motor, and the outputs are the closest thing the program has to the motor. With contactor feedback inputs, you would watch those instead.',
          },
        },
        {
          type: 'exercise',
          id: 's2.7.1.ex1',
          exercise: {
            task: `Rewrite the yard gate's program as a proper reversing drive:

- **S1** requests opening and **S2** closing; a request lasts until its limit switch, **S0**, or the overload. Pressing the opposite button during a movement **reverses** the gate; pressing both at once does nothing
- **K_OPEN** and **K_CLOSE** are never TRUE in the same scan: each rung has a software interlock on the other output
- no contactor starts until **both** outputs have been off for **0.5 s**. This also gives a 0.5 s delay before the first movement
- a running contactor stays in after the rest timer has reset

A hidden test runs your program with the hardwired interlock contacts bridged.`,
            plant: 'wiredGate',
            starter: naiveGate,
            solution: reversing,
            hint: 'Two request bits with [/CLOSE] and [/OPEN] in series. A TON fed by [/K_OPEN] [/K_CLOSE]. Each output rung: request, then T_REST.Q in parallel with its own output contact (use +[K_OPEN] on the row below with +. after it), then the other output\'s NC contact.',
            show: ['OPEN', 'CLOSE', 'K_OPEN', 'K_CLOSE', 'T_REST.Q', 'pos', 'SHORT'],
            scenarios: [
              {
                name: 'Open after the rest delay',
                steps: [
                  { at: 0, set: { OPEN: true } },
                  { at: 200, set: { OPEN: false } },
                  { at: 0, expect: { K_OPEN: false }, hold: 400, note: 'No start before 0.5 s of rest' },
                  { at: 600, expect: { K_OPEN: true, K_CLOSE: false }, note: 'Opening' },
                  { at: 6500, expect: { K_OPEN: false, LS_OPEN: false, OL: true }, hold: 500, note: 'Open, stopped by the limit' },
                ],
              },
              {
                name: 'Reverse while opening',
                steps: [
                  { at: 0, set: { OPEN: true } },
                  { at: 200, set: { OPEN: false } },
                  { at: 2000, set: { CLOSE: true } },
                  { at: 2050, expect: { K_OPEN: false, K_CLOSE: false }, hold: 400, note: 'Both off: the pause' },
                  { at: 2200, set: { CLOSE: false } },
                  { at: 2600, expect: { K_CLOSE: true, K_OPEN: false }, note: 'Then closing' },
                  { at: 7000, expect: { K_CLOSE: false, LS_CLOSED: false, OL: true }, note: 'Closed again' },
                ],
              },
              {
                name: 'Both buttons together',
                steps: [
                  { at: 0, set: { OPEN: true, CLOSE: true } },
                  { at: 300, set: { OPEN: false, CLOSE: false } },
                  { at: 50, expect: { K_OPEN: false, K_CLOSE: false }, hold: 1500, note: 'Contradictory command: nothing moves' },
                ],
              },
              {
                name: 'Stop',
                steps: [
                  { at: 0, set: { OPEN: true } },
                  { at: 200, set: { OPEN: false } },
                  { at: 1500, set: { STOP: true } },
                  { at: 1700, set: { STOP: false } },
                  { at: 1600, expect: { K_OPEN: false, K_CLOSE: false }, hold: 1500 },
                ],
              },
              {
                name: 'Interlock contacts bridged',
                hidden: true,
                steps: [
                  { at: 0, set: { OPEN: true }, fault: { jumpers: true } },
                  { at: 200, set: { OPEN: false } },
                  { at: 2000, set: { CLOSE: true } },
                  { at: 2200, set: { CLOSE: false } },
                  { at: 3500, set: { OPEN: true } },
                  { at: 3700, set: { OPEN: false } },
                  { at: 0, expect: { SHORT: false }, hold: 6000 },
                ],
              },
            ],
          },
        },
      ],
    },
    {
      id: 's2.7.2',
      title: 'Layers of protection',
      cards: [
        {
          type: 'text',
          title: 'When the contactor itself fails',
          body: `Your reversing program is now correct: it never commands both directions. Is the hardwired interlock still needed? Consider the failure you met in 2.2.1: **welded contacts**. K1 has opened and closed a hundred thousand times; one day, as the gate stops, its main contacts weld. The program drops K_OPEN, sees a stopped gate, and when somebody presses Close it commands K_CLOSE, as it should. Its software interlock is satisfied: K_OPEN is FALSE. But K1 is still conducting.

What stops K2 now is a property of the contactor itself that you met in 2.1.4: **mirror contacts**. On a contactor built to IEC 60947-4-1 Annex F, the normally closed auxiliary contacts are mechanically linked to the main contacts and cannot close while a main contact is welded. K1 21-22 stays open, and K2's coil cannot get voltage. The program cannot see the weld; the copper can.`,
        },
        {
          type: 'animation',
          body: 'K1 welds, and the program asks for the other direction. First with the interlock contacts in place, then with them bridged.',
          anim: {
            kind: 'schematic',
            diagram: gateDrawing(),
            steps: [
              { plc: { K_OPEN: true, BEACON: true }, wait: 200, hl: ['K1'], note: 'Opening. K1 is pulled in.' },
              { weld: { K1: true }, plc: { K_OPEN: false }, wait: 200, hl: ['K1'], note: 'K1 welds as the PLC drops K_OPEN. The output LED goes dark, the coil loses its voltage, and the main contacts stay closed. So does the mirror contact: K1 21-22 stays open.' },
              { plc: { K_CLOSE: true, BEACON: true }, wait: 200, hl: ['K1', 'K2'], note: 'Close is pressed. The program, correctly, commands K_CLOSE. The path stops at K1 21-22: K2 stays out. No short circuit. The gate does keep moving in the open direction, a fault the maintenance team will have to find, but nobody is hurt and nothing burns.' },
              { plc: { K_CLOSE: false }, weld: { K1: false }, wait: 200, note: 'Repaired. Now the same sequence with the jumpers in place.' },
              { jumper: { J1: true, J2: true }, plc: { K_OPEN: true, BEACON: true }, wait: 200, hl: ['J1', 'J2'], note: 'Opening, interlock contacts bridged.' },
              { weld: { K1: true }, plc: { K_OPEN: false }, wait: 200, note: 'K1 welds again.' },
              { plc: { K_CLOSE: true, BEACON: true }, wait: 100, hl: ['K1', 'K2', 'Q1'], note: 'K_CLOSE: this time K2 pulls in against a welded K1, and -Q1 trips on the short. A perfectly correct program, and a short circuit: software cannot protect against a failure it cannot see.' },
            ],
          },
        },
        {
          type: 'quiz',
          id: 's2.7.2.q1',
          quiz: {
            kind: 'pick',
            question: 'K1 has welded and the PLC is commanding K_CLOSE. Click the one contact that keeps K2 out.',
            diagram: gateDrawing(),
            sheets: ['io'],
            state: [{ plc: { K_OPEN: true } }, { weld: { K1: true }, plc: { K_OPEN: false } }, { plc: { K_CLOSE: true } }],
            answer: ['K1il'],
            explain: 'K1 21-22, in the K_CLOSE output path. It is a mirror contact: it cannot close while K1\'s main contacts are welded, so it holds K2\'s coil circuit open. This is the reason the hardwired interlock uses an NC auxiliary of the other contactor, and not just any relay contact.',
          },
        },
        {
          type: 'text',
          title: 'Three layers, three kinds of failure',
          body: `A reversing drive on a serious machine carries three interlocks, and each catches failures the others cannot see.

| Layer | Made of | Catches |
|---|---|---|
| Software | [/K_CLOSE] in the K_OPEN rung, and the reverse | program logic errors, wrong sequences, HMI commands at the wrong moment |
| Electrical | NC mirror contact of each contactor in the other's coil path | welded contacts, a forced output, a program bug, a faulty output card |
| Mechanical | a lever bolted between the two contactors | a contactor pushed in by hand, a mechanical defect, a coil energised by a wiring fault |

The software interlock is the most flexible and the least trustworthy: anyone with a laptop can change it, and **forcing** an output during commissioning bypasses it completely. The electrical interlock survives every program and most failures of the contactor itself. The mechanical one survives even the electrical circuit.

There is a fourth thing in the table that is not a layer at all: **jumpers**. Bridging an interlock to "test something quickly" removes a layer without leaving a trace on any drawing. Real plants handle this with a written permit and a tag hanging on the cabinet door, and every commissioning checklist includes the line "all temporary jumpers removed".`,
        },
        {
          type: 'quiz',
          id: 's2.7.2.q2',
          quiz: {
            kind: 'mcq',
            question: 'During commissioning, a programmer forces %QX0.1 (K_CLOSE) TRUE from the laptop while the gate is opening, to test the close contactor. Which layer prevents the short?',
            options: [
              'The electrical interlock: K1 21-22 in K2\'s coil path is open while K1 is in',
              'The software interlock [/K_OPEN] in the K_CLOSE rung',
              'The rest timer',
              'None: forcing always causes a short',
            ],
            answer: 0,
            explain: 'Forcing writes the output terminal directly, after the program has run, so no rung can stop it: the software interlock and the rest timer are simply bypassed. The contact in the coil path is outside the PLC and does not care how the output was switched on. This is the strongest argument for never removing the hardwired interlock "because the program already does it".',
          },
        },
        {
          type: 'text',
          title: 'Watching the travel time',
          body: `There is one more failure the gate cannot detect yet. The leaf runs on rollers and is driven through a slip clutch, so that a stone wedged under it makes the clutch slip rather than break the gearbox. With the clutch slipping, the motor turns, the current stays normal, the overload never trips, and the leaf does not move. The contactor would stay in for ever, waiting for a limit switch that never comes. A broken limit switch does the same, and the gate then drives into its end stop.

You already know the cure from 2.5.1: **supervise the feedback with a timer**. A full stroke takes 5 s, so give every movement 7 s to reach its limit switch. If the timer runs out, something is wrong: stop the motor, store a fault, and keep the beacon on until somebody acknowledges it. Store it with a Set coil, as in 2.3.3, so that it survives the motor stopping. Block new requests while it is stored, so the gate cannot be driven again into whatever is blocking it.

Supervision timers like this, often called **watchdogs** or travel-time monitors, sit on almost every movement in a well-programmed machine: cylinders, valves, lifts, gates. Choose the time from the normal travel plus a margin, and keep in mind that a gate that has been reversed halfway starts a fresh movement and a fresh timer.`,
        },
        {
          type: 'exercise',
          id: 's2.7.2.ex1',
          exercise: {
            task: `Add travel-time supervision to your reversing gate:

- keep everything from 2.7.1: requests, reversing through the 0.5 s rest pause, the software interlock
- every movement must reach its limit switch within **7 s** of its contactor switching on. If it does not, the motor stops and a **FAULT** is stored
- while the fault is stored, new Open and Close requests are refused
- pressing **S0** acknowledges and clears the fault
- **BEACON** is lit while the gate moves, and stays lit while a fault is stored

Test it with the fault **Leaf blocked, clutch slipping**.`,
            plant: 'wiredGate',
            starter: reversing,
            solution: supervised,
            hint: 'A TON T_TRAVEL fed by [K_OPEN] in parallel with [K_CLOSE], PT = T#7s, driving (S FAULT). Reset FAULT with [/STOP]. Put [/FAULT] in series in both request rungs. The beacon is K_OPEN or K_CLOSE or FAULT.',
            show: ['OPEN', 'CLOSE', 'K_OPEN', 'K_CLOSE', 'T_TRAVEL.ET', 'FAULT', 'BEACON', 'pos'],
            scenarios: [
              {
                name: 'Normal open and close',
                steps: [
                  { at: 0, set: { OPEN: true } },
                  { at: 200, set: { OPEN: false } },
                  { at: 1000, expect: { K_OPEN: true, BEACON: true } },
                  { at: 6500, expect: { K_OPEN: false, LS_OPEN: false, BEACON: false, FAULT: false } },
                  { at: 7000, set: { CLOSE: true } },
                  { at: 7200, set: { CLOSE: false } },
                  { at: 13000, expect: { K_CLOSE: false, LS_CLOSED: false, BEACON: false, FAULT: false }, note: 'Two full strokes, no fault' },
                ],
              },
              {
                name: 'Leaf blocked',
                steps: [
                  { at: 0, set: { OPEN: true } },
                  { at: 200, set: { OPEN: false } },
                  { at: 1000, fault: { blocked: true } },
                  { at: 7300, expect: { K_OPEN: true }, note: 'Still within the 7 s' },
                  { at: 7700, expect: { K_OPEN: false, BEACON: true }, hold: 1000, note: 'Travel time exceeded: motor off, beacon on' },
                  { at: 9000, fault: { blocked: false } },
                  { at: 9200, set: { OPEN: true } },
                  { at: 9400, set: { OPEN: false } },
                  { at: 9500, expect: { K_OPEN: false }, hold: 1000, note: 'Requests refused while the fault is stored' },
                  { at: 11000, set: { STOP: true } },
                  { at: 11200, set: { STOP: false } },
                  { at: 11300, expect: { BEACON: false }, note: 'Acknowledged' },
                  { at: 11500, set: { OPEN: true } },
                  { at: 11700, set: { OPEN: false } },
                  { at: 12200, expect: { K_OPEN: true }, note: 'The gate moves again' },
                ],
              },
              {
                name: 'Reversal restarts the travel time',
                steps: [
                  { at: 0, set: { OPEN: true } },
                  { at: 200, set: { OPEN: false } },
                  { at: 5000, set: { CLOSE: true } },
                  { at: 5200, set: { CLOSE: false } },
                  { at: 11000, expect: { BEACON: false, LS_CLOSED: false }, note: 'Two movements of 4.5 s each, 9 s in total: no fault' },
                ],
              },
              {
                name: 'Interlock contacts bridged',
                hidden: true,
                steps: [
                  { at: 0, set: { OPEN: true }, fault: { jumpers: true } },
                  { at: 200, set: { OPEN: false } },
                  { at: 2000, set: { CLOSE: true } },
                  { at: 2200, set: { CLOSE: false } },
                  { at: 0, expect: { SHORT: false }, hold: 4000 },
                ],
              },
            ],
          },
        },
      ],
    },
  ],
};
