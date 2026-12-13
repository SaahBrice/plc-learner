// Stage 2.9: Troubleshooting. Splitting the system at the I/O LEDs, the voltmeter method on the drawing,
// half-splitting, jumpers, live missions with hidden faults, and a fault that lives in the program.
import { gateDrawing } from '../../plants/wiredGate';
import { starterDrawing } from '../../plants/wiredStarter';
import { ld } from '../helpers';
import type { Substage } from '../types';

const mixerProgram = ld([
  { name: 'RESET_REQ', type: 'BOOL' },
  { name: 'INIT', type: 'BOOL' },
])`
[/INIT]  (S RESET_REQ)

[/INIT]  (S INIT)

[/ESTOP_OK]  (S RESET_REQ)

[RESET]  [ESTOP_OK]  (R RESET_REQ)

[START]  [STOP]  [ESTOP_OK]  [GUARD]  [OL]  [/RESET_REQ]  (MOTOR)
[MOTOR]  +.

[MOTOR]  (LAMP_RUN)

[RESET_REQ]  [ESTOP_OK]  (LAMP_RESET)
`;

const pumpProgram = ld([{ name: 'T_DISC', type: 'TON' }])`
// Run: sealed by the contactor's feedback
[START]  [STOP]  [OL]  (MOTOR)
[AUX]  +.

[AUX]  (LAMP_RUN)

// Discrepancy between command and feedback
[MOTOR]   [/AUX]  {TON T_DISC PT=T#300ms}
[/MOTOR]  [AUX]   +.

[/OL]       (LAMP_FAULT)
[T_DISC.Q]  +.
`;

const REV_VARS = [
  { name: 'REQ_OP', type: 'BOOL' },
  { name: 'REQ_CL', type: 'BOOL' },
  { name: 'T_REST', type: 'TON' },
];

const gateBug = ld(REV_VARS)`
// Requests: the opposite button takes over, so a press reverses
[OPEN]    ---  [STOP]  [OL]  [LS_OPEN]  [/CLOSE]  (REQ_OP)
[REQ_OP]  +.

[CLOSE]   ---  [STOP]  [OL]  [LS_CLOSED]  [/OPEN]  (REQ_CL)
[REQ_CL]  +.

// Rest: both contactors have been off for 0.5 s
[/K_OPEN]  [/K_CLOSE]  {TON T_REST PT=T#500ms}
.          .           .

[REQ_OP]  [T_REST.Q]   [/K_CLOSE]  (K_OPEN)
.         +[K_OPEN]    +.

[REQ_CL]   [T_REST.Q]  [/K_OPEN]  (K_CLOSE)
[K_CLOSE]  ---         +.
`;

const gateFixed = ld(REV_VARS)`
// Requests: the opposite button takes over, so a press reverses
[OPEN]    ---  [STOP]  [OL]  [LS_OPEN]  [/CLOSE]  (REQ_OP)
[REQ_OP]  +.

[CLOSE]   ---  [STOP]  [OL]  [LS_CLOSED]  [/OPEN]  (REQ_CL)
[REQ_CL]  +.

// Rest: both contactors have been off for 0.5 s
[/K_OPEN]  [/K_CLOSE]  {TON T_REST PT=T#500ms}
.          .           .

[REQ_OP]  [T_REST.Q]   [/K_CLOSE]  (K_OPEN)
.         +[K_OPEN]    +.

[REQ_CL]  [T_REST.Q]   [/K_OPEN]  (K_CLOSE)
.         +[K_CLOSE]   +.
`;

export const s2_9: Substage = {
  id: 's2.9',
  title: 'Troubleshooting: measure, do not guess',
  desc: 'Splitting a fault at the PLC\'s status LEDs, the voltmeter method on the drawing, half-splitting a long path, forgotten jumpers, live missions with hidden faults, and the day the fault is in the program.',
  lessons: [
    {
      id: 's2.9.1',
      title: 'The voltmeter method',
      cards: [
        {
          type: 'text',
          title: 'Three in the morning',
          body: `The phone rings: "the motor won't start". You arrive at a cabinet full of wires, with an operator who has already pressed every button twice. Good troubleshooters are not the ones who know the most; they are the ones who **narrow the fault down fastest**, by asking questions whose answers cut the possibilities in half.

The PLC gives you the first cut for free: its **status LEDs**. Every input LED shows whether 24 V arrives at the terminal; every output LED shows whether the program is switching the output on. So look at the machine and the LEDs together. Press Start and watch: if the START LED does not light, the fault is in the field wiring on the input side, and the program is innocent. If the LED lights but the output stays dark, look at the program: which condition in the rung is missing? If the output LED lights but the contactor does not pull in, the fault is on the output side, between the terminal and M.

Within one side you need the second tool, the **voltmeter**. On a 24 V control circuit, clip the black probe to **M** and keep it there. Then walk the red probe along the faulty path from L+. Every point before the break reads 24 V; every point after it reads 0 V. **The fault is between the last 24 V and the first 0 V.** If you have ever chased a dead trace on a board with a multimeter, you already know the method.`,
        },
        {
          type: 'animation',
          body: 'X-ray vision first: the starter drawing with its colours, as the meter would see it. A wire to the STOP input breaks.',
          anim: {
            kind: 'schematic',
            diagram: starterDrawing(),
            sheets: ['io'],
            steps: [
              { hl: ['S0'], note: 'Healthy and at rest. L+ reaches %IX0.0 through S0 11-12: every point of that path is at 24 V, and the STOP LED is lit.', calc: 'L+ → 24 V\nS0 terminal 12 → 24 V\n%IX0.0 → 24 V (LED on)' },
              { brk: { W_STOP: true }, hl: ['S0'], note: 'The wire between S0 and the PLC terminal breaks, perhaps chafed through where the cable enters the push-button box. The green now stops at the break. The terminal floats, reads 0 V, and the LED goes out: to the PLC this is exactly "Stop pressed", the fail-safe result.', calc: 'L+ → 24 V\nS0 terminal 12 → 24 V\n%IX0.0 → 0 V  ⇒ break between S0 12 and %IX0.0' },
              { brk: { W_STOP: false }, note: 'Repaired. On a real panel you will never see the colours. You will see the dark LED, and the meter will show you the rest. Try it on the next cards.' },
            ],
          },
        },
        {
          type: 'quiz',
          id: 's2.9.1.q1',
          quiz: {
            kind: 'pick',
            question: 'The starter refuses to start, and the STOP LED is dark although nobody is pressing S0. Measure along the Stop path with the voltmeter (click the small terminal circles), then click the faulty part: a device, or a stretch of wire.',
            diagram: starterDrawing(),
            sheets: ['io'],
            meter: true,
            state: { brk: { W_STOP: true } },
            answer: ['L_STOP'],
            explain: 'L+ and terminal 12 of S0 read 24 V, so S0 is closed and healthy. The terminal %IX0.0 reads 0 V. The fault is between them: the wire from S0 12 to the input. Note what you did not need: replacing S0, swapping the input card, or reading a single rung of the program.',
          },
        },
        {
          type: 'quiz',
          id: 's2.9.1.q2',
          quiz: {
            kind: 'pick',
            question: 'Another day. The program commands MOTOR: the output LED of %QX0.0 is lit. But K1 does not pull in, and AUX stays dark. Measure on the output path, then click the faulty part.',
            diagram: starterDrawing(),
            sheets: ['io'],
            meter: true,
            state: [{ brk: { W_MOTOR: true } }, { plc: { MOTOR: true } }],
            answer: ['L_MOTOR'],
            explain: 'The output terminal %QX0.0 reads 24 V: the PLC and its output are fine. The coil terminal A1 of K1 reads 0 V. So the break is in the wire between them. If A1 had read 24 V and K1 still did not pull in, the coil itself would be burnt out (A2 reaching M can be checked the same way). Outputs are measured exactly like inputs: from the source, towards M.',
          },
        },
        {
          type: 'quiz',
          id: 's2.9.1.q3',
          quiz: {
            kind: 'mcq',
            question: 'A safety chain has eight contacts in series, all of them far apart on a long machine, and the voltage is missing at its end. You have one meter and a lot of walking to do. Where do you measure first?',
            options: [
              'In the middle of the chain, after the fourth contact',
              'At the first contact, then the second, and so on',
              'At the last contact, then work backwards',
              'At whichever contact looks oldest',
            ],
            answer: 0,
            explain: 'Measure in the middle: 24 V there means the fault is in the second half, 0 V means it is in the first. Each measurement halves what is left, so eight contacts take at most three measurements instead of eight. It is a binary search, done with a meter, and it is called **half-splitting**. Walking the chain in order is correct but slow; on a 200 m conveyor the difference is an hour.',
          },
        },
        {
          type: 'text',
          title: 'What the meter cannot see',
          body: `The voltmeter finds things that **interrupt** a path: broken wires, open contacts, loose terminals, burnt coils, blown fuses. Some faults do the opposite and **add** a path that should not exist. A meter at a single point will happily read 24 V where 24 V is expected, and tell you nothing about the extra connection.

The classic is the **jumper**: a short wire somebody fitted across a contact while troubleshooting, to make the machine run "just for now", and then forgot. It turns an interlock into a straight wire. You find jumpers with your eyes, by comparing the cabinet with the drawing, terminal by terminal, and with the meter switched to resistance with the power **off**: across an open contact you should read an open circuit, not zero ohms.

Every good maintenance department keeps a jumper register, and every commissioning checklist ends with "all temporary jumpers removed and signed off". You saw in 2.7 what one forgotten jumper does to a reversing drive.`,
        },
        {
          type: 'quiz',
          id: 's2.9.1.q4',
          quiz: {
            kind: 'pick',
            question: 'After a night of repairs, the yard gate\'s breaker -Q1 tripped the first time somebody reversed it. Nothing is commanded now. Compare the drawing with what is actually in the cabinet and click everything that does not belong there.',
            diagram: gateDrawing(),
            sheets: ['io'],
            meter: true,
            state: { jumper: { J1: true, J2: true }, ops: { B2: true } },
            answer: ['J1', 'J2'],
            explain: 'Two jumpers, red and dashed, bridge K2 21-22 and K1 21-22, the hardwired interlock between the two directions. The meter cannot reveal them: every point reads what it would read with the contacts closed. Only the eye, and the drawing, can. Remove them, record it, and then find out why somebody needed them.',
          },
        },
      ],
    },
    {
      id: 's2.9.2',
      title: 'Missions on live machines',
      cards: [
        {
          type: 'text',
          title: 'A procedure that always works',
          body: `On a live machine you have more tools than on a drawing, and the danger is using them in a random order. Use the same sequence every time:

1. **Observe.** What exactly does the machine do, and not do? When did it start? What changed? Operators know more than they think.
2. **Split at the I/O LEDs.** Input side, program, or output side?
3. **On the program side, go online.** The live ladder shows power flow rung by rung: find the contact that is open when you expect it closed, and look at the tag behind it.
4. **On the field side, measure.** Black probe on M, red probe walking from L+, half-splitting long paths.
5. **Fix, test the whole function, and write it down.** A fault that is fixed but not recorded will cost the next person the same night.

The two machines below each have one hidden fault. The fault panel is hidden, as it would be in real life. Use the drawing's status LEDs, the live ladder, and the **Voltmeter** button under the drawing, then answer the question that follows each one.`,
        },
        {
          type: 'program',
          body: '**Mission 1: the sauce mixer.** The night shift writes: "mixer will not start, even after pressing Reset; E-stop is released, lid is closed, overload not tripped". Run the program, press **S3** Reset and **S1** Start, and find out why.',
          plant: 'wiredMixer',
          src: mixerProgram,
          show: ['ESTOP_OK', 'GUARD', 'START', 'RESET', 'RESET_REQ', 'MOTOR'],
          inject: { 'break:GUARD': true },
        },
        {
          type: 'quiz',
          id: 's2.9.2.q1',
          quiz: {
            kind: 'mcq',
            question: 'Mission 1: what is wrong with the mixer?',
            options: [
              'The wire from the lid switch B1 (13-14) to input %IX0.1 is broken',
              'The lid switch B1 is faulty and does not close',
              'The program is wrong: it should use [/GUARD]',
              'The Reset button S3 is broken',
            ],
            answer: 0,
            explain: 'In the live ladder the run rung is blocked at [GUARD]: the program sees the lid open. The GUARD LED agrees: no 24 V at %IX0.1. With the meter, terminal 14 of B1 reads 24 V, so the switch is closed and working, and the input terminal reads 0 V: the wire between them is broken. Reset worked fine (LAMP_RESET went out); it was never the problem. Notice that B1\'s second contact, 23-24 in the coil circuit, is healthy, so only the PLC\'s view of the lid is missing. Fail-safe wiring made this fault annoying, not dangerous.',
          },
        },
        {
          type: 'program',
          body: '**Mission 2: the slurry pump.** The operators report: "the pump only runs while you hold the Start button, and the red lamp comes on". It has the 2.5.1 program with discrepancy monitoring. Run it, hold **S1** for a second, release it, and find the fault.',
          plant: 'wiredStarter',
          src: pumpProgram,
          show: ['START', 'MOTOR', 'AUX', 'T_DISC.ET', 'LAMP_FAULT', 'M1'],
          inject: { 'break:AUX': true },
        },
        {
          type: 'quiz',
          id: 's2.9.2.q2',
          quiz: {
            kind: 'mcq',
            question: 'Mission 2: what is wrong with the pump?',
            options: [
              'The wire from K1\'s auxiliary contact 13-14 to input %IX0.3 (AUX) is broken: the contactor pulls in, but the PLC never sees it',
              'The K1 coil is burnt out',
              'The Start button is jammed',
              'The overload relay has tripped',
            ],
            answer: 0,
            explain: 'While Start is held the motor runs, so the output, the coil and the power circuit all work. But AUX never lights, so the seal through the feedback contact never closes, and the program drops MOTOR as soon as Start is released. After 300 ms of MOTOR without AUX, the discrepancy timer lights the red lamp: the supervision you wrote in 2.5.1 pointed straight at the feedback path. With the meter, terminal 14 of K1 13-14 reads 24 V while K1 is in, and %IX0.3 reads 0 V.',
          },
        },
        {
          type: 'text',
          title: 'When the wiring is innocent',
          body: `Sometimes every LED tells the truth, every voltage is where it should be, and the machine still misbehaves. Then the fault is in the program, and the live ladder is your meter.

The method is the same. Watch the rung of the output that misbehaves, at the moment it misbehaves, and ask of every contact: is it conducting, and **should** it be? A contact on the wrong tag, an NC where an NO belongs, a rung in the wrong order, or a branch that rejoins in the wrong place all show up as a contact that conducts when the machine says it should not.

The yard gate has such a fault. The complaint: "every evening the gate closes, and a few seconds later the overload trips". The gate does reach its closed position. Everything electrical checks out. It is your turn.`,
        },
        {
          type: 'exercise',
          id: 's2.9.2.ex1',
          exercise: {
            task: `The yard gate's program has **one** bug. Symptoms, from the maintenance log:

- opening works perfectly and stops at the open limit
- closing starts normally, the gate reaches the closed position, and then the motor keeps driving it into the end stop until the overload trips
- the night guard adds: "pressing Stop while it closes does nothing either"
- the electrical checks are all fine: limit switch B2 opens when the gate is closed, and LS_CLOSED reads FALSE

Run the program, watch the close rungs while the gate closes, find the bug and fix it. Do not rewrite the program: a real fix changes as little as possible.`,
            plant: 'wiredGate',
            starter: gateBug,
            solution: gateFixed,
            hint: 'Watch the close rungs in the live ladder when the gate reaches the closed position. REQ_CL drops, as it should. Does K_CLOSE follow? Compare its hold branch with the one in the K_OPEN rung: where does it rejoin?',
            show: ['CLOSE', 'LS_OPEN', 'LS_CLOSED', 'REQ_CL', 'K_CLOSE', 'OL', 'pos'],
            scenarios: [
              {
                name: 'Open and close',
                steps: [
                  { at: 0, set: { OPEN: true } },
                  { at: 200, set: { OPEN: false } },
                  { at: 6500, expect: { K_OPEN: false, LS_OPEN: false } },
                  { at: 7000, set: { CLOSE: true } },
                  { at: 7200, set: { CLOSE: false } },
                  { at: 8000, expect: { K_CLOSE: true } },
                  { at: 13200, expect: { K_CLOSE: false, LS_CLOSED: false, OL: true }, hold: 2000, note: 'Closed: the motor stops, no overload trip' },
                ],
              },
              {
                name: 'Reverse while closing',
                steps: [
                  { at: 0, set: { OPEN: true } },
                  { at: 200, set: { OPEN: false } },
                  { at: 7000, set: { CLOSE: true } },
                  { at: 7200, set: { CLOSE: false } },
                  { at: 9000, set: { OPEN: true } },
                  { at: 9200, set: { OPEN: false } },
                  { at: 9100, expect: { K_CLOSE: false, K_OPEN: false }, hold: 300 },
                  { at: 9600, expect: { K_OPEN: true } },
                ],
              },
              {
                name: 'Stop while closing',
                steps: [
                  { at: 0, set: { OPEN: true } },
                  { at: 200, set: { OPEN: false } },
                  { at: 7000, set: { CLOSE: true } },
                  { at: 7200, set: { CLOSE: false } },
                  { at: 9000, set: { STOP: true } },
                  { at: 9200, set: { STOP: false } },
                  { at: 9100, expect: { K_CLOSE: false }, hold: 1000, note: 'Stop stops the closing movement' },
                ],
              },
            ],
          },
        },
      ],
    },
  ],
};
