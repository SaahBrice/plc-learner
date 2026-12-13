// Stage 2.10: Checkpoint project. The yard gate, done properly: a written specification, the drawing
// read against it, a program structured in sections, built in two graded parts, then commissioned
// against hidden faults.
import { ld, ramp } from '../helpers';
import type { Substage } from '../types';

const BASE_VARS = [
  { name: 'REQ_OP', type: 'BOOL' },
  { name: 'REQ_CL', type: 'BOOL' },
  { name: 'T_REST', type: 'TON' },
  { name: 'T_TRAVEL', type: 'TON' },
  { name: 'FAULT', type: 'BOOL' },
];

/** where 2.7 ended: reversing through a rest pause, travel supervision, a stored fault */
const supervised = ld(BASE_VARS)`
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

const PART1_VARS = [...BASE_VARS, { name: 'T_WARN', type: 'TON' }, { name: 'T_ON', type: 'TON' }, { name: 'T_OFF', type: 'TON' }];

const part1 = ld(PART1_VARS)`
// 1. Faults. Acknowledge first, then set: a cause still present wins
[/STOP]  (R FAULT)

[/OL]         ---  (S FAULT)
[T_TRAVEL.Q]  +.

// 2. Requests: one press is enough, the opposite button reverses
[OPEN]    ---  [STOP]  [/FAULT]  [LS_OPEN]  [/CLOSE]  (REQ_OP)
[REQ_OP]  +.

[CLOSE]   ---  [STOP]  [/FAULT]  [LS_CLOSED]  [/OPEN]  (REQ_CL)
[REQ_CL]  +.

// 3. Permissions: 2 s of warning from standstill, 0.5 s of rest before any start
[REQ_OP]  ---  {TON T_WARN PT=T#2s}
[REQ_CL]  +.   .

[/K_OPEN]  [/K_CLOSE]  {TON T_REST PT=T#500ms}
.          .           .

// 4. Outputs: one rung each, with the software interlock
[REQ_OP]  [T_WARN.Q]  [T_REST.Q]  [/K_CLOSE]  (K_OPEN)
.         .           +[K_OPEN]   +.

[REQ_CL]  [T_WARN.Q]  [T_REST.Q]  [/K_OPEN]  (K_CLOSE)
.         .           +[K_CLOSE]  +.

// 5. Supervision: every movement reaches its limit within 7 s
[K_OPEN]   ---  {TON T_TRAVEL PT=T#7s}
[K_CLOSE]  +.   .

// 6. Indication: a free-running 1 Hz flasher; flashing while a request
//    is active, steady while a fault is stored
[/T_OFF.Q]  {TON T_ON PT=T#500ms}
.           .

[T_ON.Q]  {TON T_OFF PT=T#500ms}
.         .

[REQ_OP]  [/T_ON.Q]  (BEACON)
[REQ_CL]  [/T_ON.Q]  +.
[FAULT]   ---        +.
`;

const part2 = ld([...PART1_VARS, { name: 'T_AUTO', type: 'TON' }])`
// 1. Faults. Acknowledge first, then set: a cause still present wins
[/STOP]  (R FAULT)

[/OL]         ---  (S FAULT)
[T_TRAVEL.Q]  +.

// 2. Requests
// Open: by the button, or a close request that meets a broken beam
// becomes an open request. This rung must stay ABOVE the close rung.
[OPEN]    ---      [STOP]  [/FAULT]  [LS_OPEN]  [/CLOSE]  (REQ_OP)
[REQ_OP]  ---      +.
[REQ_CL]  [/BEAM]  +.

// Auto-close: 10 s fully open with a clear beam; a car restarts the wait
[/LS_OPEN]  [BEAM]  [/FAULT]  {TON T_AUTO PT=T#10s}
.           .       .         .

// Close: by the button or the auto-close timer, never with a broken beam
[CLOSE]     ---  [STOP]  [/FAULT]  [BEAM]  [LS_CLOSED]  [/OPEN]  (REQ_CL)
[T_AUTO.Q]  +.
[REQ_CL]    +.

// 3. Permissions: 2 s of warning from standstill, 0.5 s of rest before any start
[REQ_OP]  ---  {TON T_WARN PT=T#2s}
[REQ_CL]  +.   .

[/K_OPEN]  [/K_CLOSE]  {TON T_REST PT=T#500ms}
.          .           .

// 4. Outputs: one rung each, with the software interlock
[REQ_OP]  [T_WARN.Q]  [T_REST.Q]  [/K_CLOSE]  (K_OPEN)
.         .           +[K_OPEN]   +.

[REQ_CL]  [T_WARN.Q]  [T_REST.Q]  [/K_OPEN]  (K_CLOSE)
.         .           +[K_CLOSE]  +.

// 5. Supervision: every movement reaches its limit within 7 s
[K_OPEN]   ---  {TON T_TRAVEL PT=T#7s}
[K_CLOSE]  +.   .

// 6. Indication: flashing while a request is active, steady on a fault
[/T_OFF.Q]  {TON T_ON PT=T#500ms}
.           .

[T_ON.Q]  {TON T_OFF PT=T#500ms}
.         .

[REQ_OP]  [/T_ON.Q]  (BEACON)
[REQ_CL]  [/T_ON.Q]  +.
[FAULT]   ---        +.
`;

const autoSnippet = ld([{ name: 'T_AUTO', type: 'TON' }])`
// Count while the gate stands fully open and the beam is clear
[/LS_OPEN]  [BEAM]  {TON T_AUTO PT=T#10s}  (BEACON)
.           .       .
`;

const dominance = ld([{ name: 'FAULT', type: 'BOOL' }, { name: 'STOP', type: 'BOOL' }, { name: 'OL', type: 'BOOL' }])`
[/STOP]  (R FAULT)

[/OL]    (S FAULT)
`;

const swapped = ld([{ name: 'REQ_OP', type: 'BOOL' }, { name: 'REQ_CL', type: 'BOOL' }, { name: 'BEAM', type: 'BOOL' }, { name: 'CLOSE', type: 'BOOL' }])`
// The close rung, moved ABOVE the open rung
[CLOSE]   ---  [BEAM]  (REQ_CL)
[REQ_CL]  +.

[REQ_CL]  [/BEAM]  (REQ_OP)
[REQ_OP]  +.
`;

/** a 1 Hz beacon: lit for the first half of every second from t0 to t1 */
function flash(t0: number, t1: number): [number, boolean][] {
  const pts: [number, boolean][] = [];
  for (let t = t0; t < t1; t += 1000) {
    pts.push([t, true]);
    if (t + 500 < t1) pts.push([t + 500, false]);
  }
  pts.push([t1, false]);
  return pts;
}

/** flashing: the beacon is seen both on and off within the window */
const flashing = (at: number, note: string) => [
  { at, expect: { BEACON: true }, within: 1100, note },
  { at, expect: { BEACON: false }, within: 1100 },
];

export const s2_10: Substage = {
  id: 's2.10',
  title: 'Checkpoint: the yard gate, from spec to sign-off',
  desc: 'A real job from start to finish: read a customer\'s specification against the drawing, structure a program in sections, build the gate controller in two graded parts (warning, reversing, faults, then photo-eye and auto-close), and commission it against hidden faults.',
  lessons: [
    {
      id: 's2.10.1',
      title: 'The specification',
      cards: [
        {
          type: 'text',
          title: 'A job, not an exercise',
          body: `Until now every task has been a single idea: a seal-in, a timer, an interlock. Real work never arrives like that. It arrives as a document from a customer who knows exactly what the machine should do and nothing about how, and it ends with you standing next to the machine while somebody signs a form. Between the two lies a sequence that every automation engineer follows, whatever the brand of PLC:

1. **Specification.** What must the machine do, in every situation, including the unpleasant ones?
2. **Drawing.** Which devices give the program its information, and what does each input read in each situation?
3. **Structure.** Before any rung, decide how the program is organised, so that each output is written in exactly one place.
4. **Program and test.** Build it in steps, testing each step against the spec.
5. **Commissioning.** Prove it on the real machine, faults included, and hand it over.

This substage is that sequence, on a machine you already know: the depot's sliding yard gate. You met its reversing drive in 2.7 and found a bug in it in 2.9. Now the depot manager wants the full controller, and has written down what "full" means.`,
        },
        {
          type: 'text',
          title: 'The functional specification',
          body: `This is the **functional specification**, as the depot wrote it. Read it slowly: every line becomes a rung, a contact or a test.

| # | Requirement |
|---|---|
| R1 | **S1** opens the gate and **S2** closes it. A short press is enough; the gate moves until its limit switch. |
| R2 | Pressing the opposite button while the gate moves reverses it, through a **0.5 s** pause with both contactors off. |
| R3 | **S0** Stop stops any movement immediately. |
| R4 | Before the gate starts from standstill, the beacon **H1** flashes for **2 s** of warning. It keeps flashing (0.5 s on, 0.5 s off) for as long as the gate moves. A reversal needs no new warning. |
| R5 | The **photo-eye** B3 protects the opening. While its beam is broken the gate may not start closing. If it is broken while the gate closes, the gate stops at once and reopens fully. |
| R6 | Fully open, the gate closes by itself after **10 s**, warning first as in R4. A car in the beam restarts the 10 s. |
| R7 | An overload trip stops the gate and is stored as a fault. |
| R8 | Each movement must reach its limit switch within **7 s**, otherwise the gate stops and a fault is stored. |
| R9 | While a fault is stored, the gate refuses to move and the beacon is lit steadily. **S0** acknowledges the fault, but only once its cause has gone. |

A full stroke takes 5 s. Every number in this table will turn up again: as a PT, as a scenario time, or as a check in the commissioning list.`,
        },
        {
          type: 'quiz',
          id: 's2.10.1.q1',
          quiz: {
            kind: 'mcq',
            question: 'R5 covers a car breaking the beam while the gate closes. The specification says nothing about a car breaking it while the gate opens. What should the program do?',
            options: [
              'Keep opening: the leaf moves away from the car, so opening is the safe direction. Then write this answer into the specification',
              'Stop the gate, since any broken beam means danger',
              'Reverse and close, to keep the car out',
              'Ignore it, because the specification does not mention it',
            ],
            answer: 0,
            explain: 'An opening gate moves the leaf away from whatever is in the opening, so stopping it would only leave the car stuck half-way. But the real lesson is the last part of the answer. Every specification has gaps, and a program always does *something* in them. Close a gap deliberately: ask the customer, write the answer into the spec, and add a test for it. "The spec did not say" is not a defence after an accident.',
          },
        },
        {
          type: 'quiz',
          id: 's2.10.1.q2',
          quiz: {
            kind: 'fill',
            question: 'Read the drawing (2.7): B1 and B2 are NC limit switches, and B3 gives TRUE while its beam is clear. Fill in TRUE or FALSE for a gate standing fully open with nobody in the opening.',
            template: 'LS_OPEN = ___\nLS_CLOSED = ___\nBEAM = ___',
            answers: ['FALSE|0', 'TRUE|1', 'TRUE|1'],
            explain: 'Fully open, B1 is actuated and its NC contact is open, so LS_OPEN reads FALSE. B2 is at rest and conducts, so LS_CLOSED reads TRUE. A clear beam reads TRUE. Get these three wrong and every rung built on them will be wrong in the same direction, which is why the drawing comes before the program. Note the naming: **LS_OPEN** reads "not yet fully open", and that is exactly how it is used, in series with the open request.',
          },
        },
        {
          type: 'quiz',
          id: 's2.10.1.q3',
          quiz: {
            kind: 'mcq',
            question: 'The photo-eye is connected so that a clear beam gives TRUE and a broken beam gives FALSE. Why not the other way round?',
            options: [
              'A broken wire or a dead sensor then reads "car in the opening": the gate refuses to close instead of closing onto a car',
              'Photo-eyes can only be wired this way',
              'It saves an input',
              'It makes the program shorter',
            ],
            answer: 0,
            explain: 'It is the closed-circuit principle from 2.8. Every failure of the signal path (wire, connector, sensor supply, the sensor itself) makes the input go to 0 V, and 0 V must mean the unsafe situation, here "something is in the opening". The gate then stays open and somebody calls maintenance. With the opposite wiring, a broken wire would mean "all clear, close", for ever.',
          },
        },
        {
          type: 'animation',
          body: 'The specification as a timing diagram: one full cycle, open by button and close by itself. Engineers sketch this before writing a rung, because a timing diagram is unambiguous where words are not.',
          anim: {
            kind: 'timing',
            duration: 26000,
            signals: [
              { name: 'OPEN', points: [[0, false], [500, true], [700, false]] },
              { name: 'REQ_OP', points: [[0, false], [500, true], [7500, false]] },
              { name: 'K_OPEN', points: [[0, false], [2500, true], [7500, false]] },
              { name: 'LS_OPEN', points: [[0, true], [7500, false], [19600, true]] },
              { name: 'T_AUTO.ET', type: 'TIME', points: [[0, 0], ...ramp(7500, 0, 17500, 10000, 250), [19600, 0]] },
              { name: 'REQ_CL', points: [[0, false], [17500, true], [24500, false]] },
              { name: 'K_CLOSE', points: [[0, false], [19500, true], [24500, false]] },
              { name: 'BEACON', points: [[0, false], ...flash(500, 7500), ...flash(17500, 24500)] },
            ],
            steps: [
              { upTo: 500, mark: { at: 500, label: 'S1 Open' }, note: 'S1 Open is pressed at 0.5 s. REQ_OP stores the request, so the button can be released at once (R1). Nothing moves yet.' },
              { upTo: 2500, mark: { at: 2500, label: 'warning over' }, note: 'For 2 s the beacon flashes and both contactors stay off: anyone near the leaf has time to step away (R4). The request is there, but the permission is not yet.', calc: 'K_OPEN = REQ_OP AND warned AND rested AND NOT K_CLOSE' },
              { upTo: 7500, mark: { at: 7500, label: 'fully open' }, note: 'K_OPEN pulls in and the leaf travels for 5 s, the beacon still flashing. At the end B1 is actuated: LS_OPEN goes FALSE (it is an NC switch), which ends REQ_OP and with it K_OPEN and the beacon.', calc: '5 s stroke < 7 s supervision (R8)' },
              { upTo: 17500, mark: { at: 17500, label: '10 s open' }, note: 'Fully open, beam clear: the auto-close timer counts (R6). If a car broke the beam now, ET would fall back to 0 and count again from the start once the car had gone. A TON does that by itself: it resets whenever its input drops.', calc: 'T_AUTO.IN = NOT LS_OPEN AND BEAM AND NOT FAULT' },
              { upTo: 19500, mark: { at: 19500, label: 'warning over' }, note: 'T_AUTO.Q raises a close request, exactly as if somebody had pressed S2, and the same 2 s of warning follows. Leaving the open position resets T_AUTO, so it can only ever fire once per opening.' },
              { upTo: 26000, mark: { at: 24500, label: 'closed' }, note: 'K_CLOSE drives the leaf home in 5 s. B2 is actuated, LS_CLOSED goes FALSE, the request ends and the beacon stops. Every line of R1 to R6 has left a mark on this diagram; R7 to R9 are the cycles that go wrong.' },
            ],
          },
        },
        {
          type: 'text',
          title: 'Structure before rungs',
          body: `Nine requirements, ten I/O and about twenty rungs. Written in the order the ideas come to mind, a program this size becomes a tangle: K_OPEN set here, reset there, a timer feeding the beacon from three places. It works until someone changes it.

Good PLC programs are written in **sections**, always in the same order, like the stages of a firmware main loop you know from embedded work: read and condition, decide, act, report.

1. **Faults**: what is wrong, stored with Set and Reset coils, acknowledged by the operator.
2. **Requests**: what the operator, or an automatic function, wants to happen. Stored, blocked by faults, cancelled by Stop and by the limit switches.
3. **Permissions**: what must be true before a request may become movement: the warning time, the rest pause.
4. **Outputs**: exactly one rung per output, request AND permissions AND interlocks.
5. **Supervision**: the watchdogs on what the outputs should have achieved, feeding back into section 1.
6. **Indication**: lamps and beacons, computed from everything above.

The payoff comes at three in the morning. A maintenance technician who opens the program online and asks "why is K_CLOSE off?" finds one rung, reads its contacts from left to right, and each contact points to one section. And when the customer adds a requirement, as customers do, it has an obvious home.`,
        },
        {
          type: 'quiz',
          id: 's2.10.1.q4',
          quiz: {
            kind: 'order',
            question: 'Put the sections of the gate program in order, from the top of the program to the bottom.',
            lines: [
              'Faults: [/OL] and the travel watchdog set FAULT, Stop resets it',
              'Requests: REQ_OP and REQ_CL, from buttons and automatic functions',
              'Permissions: T_WARN and T_REST',
              'Outputs: one rung each for K_OPEN and K_CLOSE',
              'Supervision: T_TRAVEL on the moving contactors',
              'Indication: the flasher and BEACON',
            ],
            explain: 'Each section uses what the sections above it have just computed in this scan, so a fault blocks a request, and the request switches an output, all in the same scan. Supervision sits after the outputs because it watches them. Its result feeds back into section 1 one scan later, which at 10 ms is immaterial.',
          },
        },
      ],
    },
    {
      id: 's2.10.2',
      title: 'Part 1: moving safely',
      cards: [
        {
          type: 'text',
          title: 'What is already there',
          body: `Part 1 covers R1 to R4 and R7 to R9: everything except the photo-eye and the auto-close. You start from the program you finished in 2.7, and most of what is missing you have built before, on other machines:

- the **pre-warning** comes from 2.5.2: a TON on the requests, and the outputs wait for its Q. A reversal keeps one request or the other active in every scan, so the timer is never interrupted and no second warning happens, which is exactly what R4 asks for;
- the **flasher** is the two-TON astable from the same lesson. Let it run all the time and simply AND the beacon with it;
- the **stored overload** is 2.3.3's fault memory: the trip sets FAULT, and Stop resets it.

The one new decision is the order of the fault rungs. R9 says Stop may only acknowledge once the cause has gone. A tripped overload keeps [/OL] conducting for as long as it is tripped, so if the Reset rung comes **first** and the Set rung after it, a Stop pressed during a trip resets FAULT and the very next rung sets it again, in the same scan. The rung order makes the fault set-dominant, the same rule you met in 2.3, and that is what R9 wants.`,
        },
        {
          type: 'quiz',
          id: 's2.10.2.q1',
          quiz: {
            kind: 'mcq',
            question: 'These two rungs sit at the top of the program. The overload is still tripped, and the operator holds S0 Stop. What is FAULT at the end of each scan?',
            src: dominance,
            options: [
              'TRUE: the Reset rung clears it, but the Set rung below sets it again in the same scan',
              'FALSE: Stop always wins',
              'It alternates between TRUE and FALSE from one scan to the next',
              'TRUE only after Stop is released',
            ],
            answer: 0,
            explain: 'Within one scan the rungs run from top to bottom, and the last coil to write FAULT decides what it holds at the end of the scan, and what the rest of the program sees. With Set below Reset, a cause that is still present always wins, so the gate cannot be restarted into a tripped motor. Swap the two rungs and FAULT would read FALSE for as long as Stop was held. On this gate that happens to be harmless, because Stop also blocks both requests. But the beacon would go dark while the motor was still tripped, and on a machine with a separate Reset button, a request in those same scans could start the machine into the fault.',
          },
        },
        {
          type: 'exercise',
          id: 's2.10.2.ex1',
          exercise: {
            task: `**Part 1 of the gate controller.** Starting from your 2.7 program, implement R1 to R4 and R7 to R9 of the specification:

- **R1, R2, R3:** keep the stored requests, reversing through the 0.5 s rest pause, the software interlock, and Stop
- **R4:** from standstill, the gate starts only after **2 s** of warning. **BEACON** flashes (0.5 s on, 0.5 s off) during the warning and for as long as the gate moves. A reversal needs no new warning
- **R7:** an overload trip stops the gate and is stored in **FAULT**
- **R8:** keep the 7 s travel supervision, which also stores FAULT
- **R9:** while FAULT is stored, Open and Close are refused and BEACON is lit **steadily**. S0 acknowledges, but not while the overload is still tripped

Organise the program in the six sections. Test the faults **Gate jammed** and **Leaf blocked**.`,
            plant: 'wiredGate',
            starter: supervised,
            solution: part1,
            hint: 'Faults first: [/STOP] (R FAULT), then [/OL] in parallel with [T_TRAVEL.Q] driving (S FAULT). In the requests, [/FAULT] can replace [OL]. A TON T_WARN (2 s) fed by REQ_OP OR REQ_CL, and [T_WARN.Q] in series in both output rungs. Flasher: [/T_OFF.Q] feeds TON T_ON (500 ms), [T_ON.Q] feeds TON T_OFF (500 ms). BEACON = (REQ_OP AND NOT T_ON.Q) OR (REQ_CL AND NOT T_ON.Q) OR FAULT.',
            show: ['OPEN', 'CLOSE', 'REQ_OP', 'T_WARN.ET', 'K_OPEN', 'K_CLOSE', 'FAULT', 'BEACON', 'pos'],
            scenarios: [
              {
                name: 'Warning, then opening, then a stop while closing',
                steps: [
                  { at: 0, set: { OPEN: true } },
                  { at: 200, set: { OPEN: false } },
                  { at: 50, expect: { K_OPEN: false, K_CLOSE: false }, hold: 1850, note: 'R4: 2 s of warning, nothing moves' },
                  ...flashing(300, 'R4: the beacon flashes during the warning'),
                  { at: 2000, expect: { K_OPEN: true }, within: 150, note: 'R4: the gate starts after 2 s' },
                  ...flashing(4000, 'R4: the beacon flashes while the gate moves'),
                  { at: 7300, expect: { K_OPEN: false, LS_OPEN: false, BEACON: false }, hold: 500, note: 'R1: fully open, motor and beacon off' },
                  { at: 8000, set: { CLOSE: true } },
                  { at: 8200, set: { CLOSE: false } },
                  { at: 8100, expect: { K_CLOSE: false }, hold: 1800, note: 'R4: warning before closing too' },
                  { at: 10000, expect: { K_CLOSE: true }, within: 150 },
                  { at: 11000, set: { STOP: true } },
                  { at: 11200, set: { STOP: false } },
                  { at: 11100, expect: { K_CLOSE: false, BEACON: false }, hold: 1000, note: 'R3: Stop stops the gate and the beacon' },
                ],
              },
              {
                name: 'Reversing while opening',
                steps: [
                  { at: 0, set: { OPEN: true } },
                  { at: 200, set: { OPEN: false } },
                  { at: 4000, set: { CLOSE: true } },
                  { at: 4200, set: { CLOSE: false } },
                  { at: 4050, expect: { K_OPEN: false, K_CLOSE: false }, hold: 400, note: 'R2: both contactors off for the rest pause' },
                  { at: 4500, expect: { K_CLOSE: true }, within: 2400, note: 'R2: then the gate closes' },
                  { at: 9000, expect: { K_CLOSE: false, LS_CLOSED: false, FAULT: false }, note: 'Closed, no fault' },
                ],
              },
              {
                name: 'Overload trip',
                steps: [
                  { at: 0, set: { OPEN: true } },
                  { at: 200, set: { OPEN: false } },
                  { at: 3500, fault: { trip: true } },
                  { at: 3600, expect: { K_OPEN: false, BEACON: true }, hold: 500, note: 'R7, R9: motor off, beacon steady' },
                  { at: 4200, set: { STOP: true } },
                  { at: 4400, set: { STOP: false } },
                  { at: 4500, expect: { BEACON: true }, hold: 400, note: 'R9: Stop cannot acknowledge while the overload is still tripped' },
                  { at: 5000, fault: { trip: false } },
                  { at: 5200, set: { OPEN: true } },
                  { at: 5400, set: { OPEN: false } },
                  { at: 5300, expect: { K_OPEN: false, BEACON: true }, hold: 200, note: 'R9: requests refused while the fault is stored' },
                  { at: 5700, set: { STOP: true } },
                  { at: 5900, set: { STOP: false } },
                  { at: 6000, expect: { BEACON: false }, note: 'R9: acknowledged once the overload has been reset' },
                  { at: 6200, set: { OPEN: true } },
                  { at: 6400, set: { OPEN: false } },
                  { at: 8200, expect: { K_OPEN: true }, within: 300, note: 'The gate works again, with its warning' },
                ],
              },
              {
                name: 'Leaf blocked',
                steps: [
                  { at: 0, set: { OPEN: true } },
                  { at: 200, set: { OPEN: false } },
                  { at: 3000, fault: { blocked: true } },
                  { at: 8700, expect: { K_OPEN: true }, note: 'R8: still within 7 s of the contactor starting' },
                  { at: 9200, expect: { K_OPEN: false, BEACON: true }, hold: 1000, note: 'R8, R9: travel time exceeded, motor off, beacon steady' },
                  { at: 10500, fault: { blocked: false } },
                  { at: 10600, set: { OPEN: true } },
                  { at: 10800, set: { OPEN: false } },
                  { at: 10700, expect: { K_OPEN: false }, hold: 1500, note: 'R9: refused while the fault is stored' },
                  { at: 12500, set: { STOP: true } },
                  { at: 12700, set: { STOP: false } },
                  { at: 12800, expect: { BEACON: false }, note: 'Acknowledged' },
                ],
              },
              {
                name: 'Interlock contacts bridged',
                hidden: true,
                steps: [
                  { at: 0, set: { OPEN: true }, fault: { jumpers: true } },
                  { at: 200, set: { OPEN: false } },
                  { at: 3000, set: { CLOSE: true } },
                  { at: 3200, set: { CLOSE: false } },
                  { at: 0, expect: { SHORT: false }, hold: 5000 },
                ],
              },
            ],
          },
        },
      ],
    },
    {
      id: 's2.10.3',
      title: 'Part 2: the photo-eye and auto-close',
      cards: [
        {
          type: 'text',
          title: 'Automatic functions are requests too',
          body: `R5 and R6 sound like new machinery, but in a sectioned program they are only two more ways of making, refusing or turning round a **request**. Nothing in sections 3 to 6 needs to change.

**Auto-close (R6)** is a TON whose input is "fully open AND beam clear AND no fault". Its Q goes in parallel with the S2 button in the close request: to the rest of the program, the timer simply presses Close. The "car restarts the 10 s" clause costs nothing, because a TON already forgets its elapsed time the moment its input drops. And once the gate leaves the open position, the input drops and the timer resets, so it can never fire twice.

**The photo-eye (R5)** does two things. Put [BEAM] in series in the close request, after the branches: a broken beam then both prevents a close request and cancels one that is running, and K_CLOSE drops in the same scan. Then the reopening: a close request that meets a broken beam should become an **open** request. That is one more parallel branch in the open request, [REQ_CL] [/BEAM]. It relies on the order of the rungs, and the next two cards are about exactly that.

Real powered gates carry more than this. Gate-safety standards (EN 12453 in Europe) require the closing edge to limit its force, usually with a pressure-sensitive safety edge on the leaf, and photo-eyes alone are not considered enough. The logic you write here is the same in both cases: an input that says "something is in the way", wired fail-safe, that stops and reverses the closing movement.`,
        },
        {
          type: 'quiz',
          id: 's2.10.3.q1',
          quiz: {
            kind: 'predict',
            question: 'Just the auto-close timer, on the gate standing fully open. A car stands in the opening from 4 s to 6 s. Predict.',
            plant: 'wiredGate',
            src: autoSnippet,
            steps: [
              { at: 0, set: { pos: 100 }, note: 'Gate fully open' },
              { at: 4000, set: { CAR: true }, note: 'A car breaks the beam' },
              { at: 6000, set: { CAR: false }, note: 'The car has passed' },
            ],
            ask: [
              { key: 'T_AUTO.ET', at: 3000, label: 'T_AUTO.ET at 3 s, in ms', tol: 30 },
              { key: 'T_AUTO.ET', at: 5000, label: 'T_AUTO.ET at 5 s, in ms', tol: 30 },
              { key: 'BEACON', at: 10500, label: 'BEACON at 10.5 s' },
              { key: 'BEACON', at: 16200, label: 'BEACON at 16.2 s' },
            ],
            show: ['LS_OPEN', 'BEAM', 'T_AUTO.ET', 'BEACON'],
            explain: 'The timer counts from 0 s, and at 3 s ET is about 3000 ms. The car breaks the beam at 4 s, the TON loses its input, and ET drops to 0: it stays 0 while the car is there. When the car leaves at 6 s the count starts again from zero, so at 10.5 s it has only reached 4.5 s and nothing has happened yet. The full 10 s are reached at 16 s. This is what R6 asked for, and it took no extra logic at all.',
          },
        },
        {
          type: 'quiz',
          id: 's2.10.3.q2',
          quiz: {
            kind: 'mcq',
            question: 'A colleague tidies the program and moves the close request rung **above** the open request rung, as below. The gate is closing (REQ_CL is TRUE) when a car breaks the beam. What happens?',
            src: swapped,
            options: [
              'The gate stops, but does not reopen: REQ_CL is already FALSE when the open rung looks at it',
              'The gate reopens, as before',
              'Both requests become TRUE and the contactors short',
              'Nothing changes: the order of rungs never matters',
            ],
            answer: 0,
            explain: 'Rungs run top to bottom. In the scan where the beam breaks, the close rung runs first: [BEAM] is open, so REQ_CL becomes FALSE. Then the open rung looks at [REQ_CL], already FALSE, and REQ_OP stays off. The gate stops and sits there half-closed, failing R5. In the right order the open rung runs first, while REQ_CL still holds its value from the last scan, and REQ_OP latches before the close request is cancelled. When a program depends on rung order like this, say so in a comment above the rung, so the next tidy-up does not break it.',
          },
        },
        {
          type: 'exercise',
          id: 's2.10.3.ex1',
          exercise: {
            task: `**Part 2 of the gate controller.** Your part 1 program is loaded. Add R5 and R6:

- **R5:** while the beam is broken (**BEAM** FALSE), the gate may not start closing, neither by S2 nor automatically. If the beam is broken while the gate closes, **K_CLOSE** drops at once and the gate reopens fully, after the 0.5 s rest pause and with no new warning. A car breaking the beam while the gate opens does not stop it
- **R6:** when the gate has been fully open with a clear beam for **10 s**, a close request is raised automatically. The 2 s warning follows as usual, so the gate starts closing 12 s after reaching the open position. A car in the beam restarts the 10 s. No automatic closing while a fault is stored

Everything from part 1 must keep working. Test with the action **CAR** (a car in the opening) and **pos** (to start with the gate open).`,
            plant: 'wiredGate',
            starter: part1,
            solution: part2,
            hint: 'Auto-close: [/LS_OPEN] [BEAM] [/FAULT] feeding TON T_AUTO (PT=T#10s), and [T_AUTO.Q] in parallel with [CLOSE] in the close request. Put [BEAM] in series in the close request after the branches. Reopening: a third branch [REQ_CL] [/BEAM] in the open request, and keep the open rung above the close rung.',
            show: ['OPEN', 'CLOSE', 'BEAM', 'T_AUTO.ET', 'REQ_OP', 'REQ_CL', 'K_OPEN', 'K_CLOSE', 'BEACON', 'pos'],
            scenarios: [
              {
                name: 'Open and close by button',
                steps: [
                  { at: 0, set: { OPEN: true } },
                  { at: 200, set: { OPEN: false } },
                  { at: 2000, expect: { K_OPEN: true }, within: 150 },
                  { at: 7300, expect: { K_OPEN: false, LS_OPEN: false } },
                  { at: 8000, set: { CLOSE: true } },
                  { at: 8200, set: { CLOSE: false } },
                  { at: 10000, expect: { K_CLOSE: true }, within: 150 },
                  { at: 15300, expect: { K_CLOSE: false, LS_CLOSED: false, FAULT: false }, note: 'Part 1 still works' },
                ],
              },
              {
                name: 'Auto-close',
                steps: [
                  { at: 0, set: { pos: 100 } },
                  { at: 100, expect: { BEACON: false, K_CLOSE: false }, hold: 9800, note: 'R6: 10 s of waiting, no warning yet' },
                  ...flashing(10100, 'R6: then the closing warning'),
                  { at: 10100, expect: { K_CLOSE: false }, hold: 1800 },
                  { at: 12000, expect: { K_CLOSE: true }, within: 200, note: 'R6: the gate starts closing 12 s after being fully open' },
                  { at: 17500, expect: { K_CLOSE: false, LS_CLOSED: false }, note: 'Closed by itself' },
                ],
              },
              {
                name: 'A car waits in the opening',
                steps: [
                  { at: 0, set: { pos: 100 } },
                  { at: 500, set: { CAR: true } },
                  { at: 1000, set: { CLOSE: true } },
                  { at: 1200, set: { CLOSE: false } },
                  { at: 1100, expect: { K_CLOSE: false, BEACON: false }, hold: 4300, note: 'R5: no closing while the beam is broken, not even by S2' },
                  { at: 5500, set: { CAR: false } },
                  { at: 5600, expect: { BEACON: false, K_CLOSE: false }, hold: 9700, note: 'R6: the 10 s start again when the car has gone' },
                  { at: 17500, expect: { K_CLOSE: true }, within: 300 },
                ],
              },
              {
                name: 'A car arrives while the gate closes',
                steps: [
                  { at: 0, set: { pos: 100, CLOSE: true } },
                  { at: 200, set: { CLOSE: false } },
                  { at: 2000, expect: { K_CLOSE: true }, within: 150 },
                  { at: 3500, set: { CAR: true } },
                  { at: 3550, expect: { K_CLOSE: false }, note: 'R5: the closing stops at once' },
                  { at: 4000, expect: { K_OPEN: true }, within: 400, note: 'R5: and reopens after the rest pause' },
                  { at: 4500, set: { CAR: false } },
                  { at: 6000, expect: { K_OPEN: false, LS_OPEN: false }, note: 'R5: fully open again' },
                  { at: 6100, expect: { K_CLOSE: false }, hold: 9000, note: 'R6: a full 10 s of waiting before closing again' },
                  { at: 17500, expect: { K_CLOSE: true }, within: 300 },
                ],
              },
              {
                name: 'A car crosses while the gate opens',
                steps: [
                  { at: 0, set: { OPEN: true } },
                  { at: 200, set: { OPEN: false } },
                  { at: 3000, set: { CAR: true } },
                  { at: 4000, set: { CAR: false } },
                  { at: 3000, expect: { K_OPEN: true }, hold: 2000, note: 'Opening carries on' },
                  { at: 7300, expect: { LS_OPEN: false } },
                ],
              },
              {
                name: 'No auto-close with a stored fault',
                hidden: true,
                steps: [
                  { at: 0, set: { pos: 100 } },
                  { at: 500, fault: { trip: true } },
                  { at: 600, expect: { K_CLOSE: false }, hold: 14000 },
                  { at: 1000, expect: { BEACON: true }, hold: 1000 },
                ],
              },
              {
                name: 'Interlock contacts bridged',
                hidden: true,
                steps: [
                  { at: 0, set: { OPEN: true }, fault: { jumpers: true } },
                  { at: 200, set: { OPEN: false } },
                  { at: 3000, set: { CLOSE: true } },
                  { at: 3200, set: { CLOSE: false } },
                  { at: 0, expect: { SHORT: false }, hold: 5000 },
                ],
              },
            ],
          },
        },
      ],
    },
    {
      id: 's2.10.4',
      title: 'Commissioning',
      cards: [
        {
          type: 'text',
          title: 'Proving it on the machine',
          body: `A program that passes every scenario on a laptop has proved one thing: it does what you think the machine does. **Commissioning** proves it does what the machine actually does. It follows a fixed order, and the order exists for safety.

1. **Dead checks, power off.** Wiring against the drawing, terminal by terminal. Protective earth. No temporary jumpers left.
2. **I/O check, outputs disconnected or the gate uncoupled.** Operate every input by hand and see its LED and its tag change. Then switch every output on, one at a time, and check that the right contactor pulls in. This is where you discover that B1 and B2 were swapped, or that the motor runs backwards, while it cannot hurt anyone.
3. **Function test.** Every line of the specification, one by one, ticked on paper, including the dull ones.
4. **Fault tests.** Pull the photo-eye connector. Trip the overload by hand. Wedge the leaf. Remove a limit switch wire. Every one must end in a safe state and a clear indication.
5. **Handover.** As-built drawings, a program backup, the jumper register empty, the operators trained, and a signature.

Steps 3 and 4 done with the customer at the factory are the **FAT**, the factory acceptance test, and repeated on site, the **SAT**. The next two cards are a commissioning day on the gate: the program is the finished one, and each run hides one fault you have to find.`,
        },
        {
          type: 'quiz',
          id: 's2.10.4.q1',
          quiz: {
            kind: 'order',
            question: 'Put the commissioning steps in order.',
            lines: [
              'Check the wiring against the drawing, power off, and remove temporary jumpers',
              'Operate every input and watch its LED and tag',
              'Switch every output on, one at a time, with the drive uncoupled',
              'Test each requirement of the specification',
              'Provoke each fault: pull sensors, trip the overload, block the leaf',
              'Hand over drawings, backup and training, and sign',
            ],
            explain: 'Each step relies on the one before. An output test on miswired outputs can start the motor in the wrong direction, so the wiring is checked first. A function test on swapped inputs gives nonsense, so the I/O check comes before it. And the fault tests come last, because only a gate that works correctly can show whether it also fails correctly.',
          },
        },
        {
          type: 'program',
          body: '**Commissioning test 1.** The electrician has just rerouted the cable of limit switch B2. The finished program is loaded. Press **S1** Open, let the gate open fully, wait for the auto-close, then try **S2** Close. Watch the I/O LEDs on the drawing, and use the **Voltmeter** if you like.',
          plant: 'wiredGate',
          src: part2,
          show: ['LS_OPEN', 'LS_CLOSED', 'BEAM', 'T_AUTO.ET', 'REQ_CL', 'K_CLOSE', 'pos'],
          inject: { 'break:LS_CLOSED': true },
        },
        {
          type: 'quiz',
          id: 's2.10.4.q2',
          quiz: {
            kind: 'mcq',
            question: 'Commissioning test 1: the gate opens but never closes, neither by itself nor with S2. What is the fault, and is the program\'s reaction right?',
            options: [
              'The wire from B2 to %IX0.4 is broken, so LS_CLOSED reads FALSE ("already closed") and every close request is refused. The reaction is the safe one',
              'The photo-eye is blocked, and the program is right to refuse',
              'The program is wrong: the auto-close timer never runs',
              'K2 is faulty, because K_CLOSE never comes on',
            ],
            answer: 0,
            explain: 'With the gate open, B2 is at rest and should give 24 V, but the LS_CLOSED LED is dark and the input terminal reads 0 V. The program believes the gate is already closed, so [LS_CLOSED] blocks the close request; T_AUTO.ET climbs to 10 s and stays there with Q on, pressing Close as hard as it can, and REQ_CL never comes. The BEAM LED is lit, which rules out the photo-eye, the other way to get the same symptom. Because the limit switch is wired NC, the broken wire made the gate refuse to move rather than drive it into its end stop: annoying, never dangerous. Fault test passed; wire to be repaired.',
          },
        },
        {
          type: 'program',
          body: '**Commissioning test 2.** The fitter has adjusted the slip clutch. Press **S1** Open and watch the gate, the drawing and the beacon for at least ten seconds.',
          plant: 'wiredGate',
          src: part2,
          show: ['REQ_OP', 'T_WARN.ET', 'K_OPEN', 'T_TRAVEL.ET', 'FAULT', 'BEACON', 'pos'],
          inject: { blocked: true },
        },
        {
          type: 'quiz',
          id: 's2.10.4.q3',
          quiz: {
            kind: 'mcq',
            question: 'Commissioning test 2: the beacon flashes, K1 pulls in and the motor runs, but after a few seconds the beacon turns steady and the motor stops. The leaf has not moved. What happened, and what do you do?',
            options: [
              'The clutch slips: the motor turns but the leaf does not move. The 7 s travel watchdog stored a fault. Fix the clutch, then acknowledge with S0',
              'The overload tripped; reset F2',
              'The limit switch B1 is broken',
              'The program has a bug in the travel timer, since the motor was running fine',
            ],
            answer: 0,
            explain: 'Every electrical signal was healthy: the contactor pulled in, the motor drew normal current and F2 never tripped. Only the travel watchdog noticed that 7 s of motor time had produced no limit switch, and it stopped the motor before the clutch could wear itself out. This is the fault R8 was written for, and the reason a stored fault needs a deliberate acknowledgement: the gate must not move again until a person has looked at the leaf. Acknowledging before the clutch is fixed just costs another 7 s and another fault.',
          },
        },
        {
          type: 'text',
          title: 'Signed off',
          body: `Look at what you have just built. A gate that warns before it moves, reverses without ever shorting its supply, stops for a car, closes by itself, notices a slipping clutch, refuses to restart into a fault, and survives a broken wire on any of its sensors. It is backed by three layers of interlock, and by a program that a technician who has never seen it can read at three in the morning. That is not a toy. Gate and door controllers like this run in thousands of depots, car parks and warehouses, and their programs are not much longer than yours.

Along the way, Stage 2 has turned drawings into something you can read and measure, and ladder into something you can design rather than guess. Seal-ins and Set/Reset, edges, timers, counters, interlocks, fail-safe wiring and resets, the voltmeter and the live ladder: every tool in that list was used on this gate.

One thing may have struck you while writing it: the gate is always in one of a handful of situations (closed, warning, opening, open, waiting, closing, reversing, faulted) and most of the logic is about moving between them. That is a **state machine**, written implicitly in bits and timers. Stage 3 makes it explicit, in Structured Text and in Sequential Function Charts, where a program like this one becomes shorter, and its states become visible on the screen.`,
        },
      ],
    },
  ],
};
