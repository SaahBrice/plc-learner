// Stage 1.6: Checkpoint. A complete lift-station program, then a troubleshooting mission on it.
import { ramp, st } from '../helpers';
import type { Substage } from '../types';

export const liftStation = st`
  VAR
    level_pct : REAL;
    signal_ok : BOOL;
  END_VAR

  (* analog level: 4 mA = 5530 counts = 0 %, 20 mA = 27648 counts = 100 % *)
  level_pct := INT_TO_REAL(LEVEL_RAW - 5530) * 100.0 / 22118.0;
  signal_ok := LEVEL_RAW >= 5254;   (* 3.8 mA, NAMUR NE 43 *)

  IF signal_ok THEN
    PUMP := AUTO AND (level_pct > 70.0 OR PUMP) AND level_pct > 15.0;
  ELSE
    (* transmitter lost: fall back to the floats *)
    PUMP := AUTO AND (LS_HIGH OR PUMP) AND LS_LOW;
  END_IF;

  VALVE_IN := AUTO AND NOT LS_HIGH;
  ALARM := NOT signal_ok OR LS_HIGH;
`;

// 1.6.1 a normal cycle, then a storm that brings the backup float into play
const cycle: [number, number][] = [...ramp(0, 40, 10000, 70, 500), ...ramp(10000, 70, 32000, 15, 500), ...ramp(32000, 15, 40000, 70, 500), ...ramp(40000, 70, 48000, 90, 500), ...ramp(48000, 90, 49600, 86, 400), ...ramp(49600, 86, 60000, 62, 500)];
// 1.6.2 call 2: the pump is commanded but delivers nothing
const call2: [number, number][] = [...ramp(0, 60, 5000, 70, 500), ...ramp(5000, 70, 15000, 90, 500), ...ramp(15000, 90, 40000, 101, 1000)];

export const s1_6: Substage = {
  id: 's1.6',
  title: 'Checkpoint: a pumping station',
  desc: 'Put Stage 1 together on one machine, then diagnose it when it goes wrong.',
  lessons: [
    {
      id: 's1.6.1',
      title: 'The lift station',
      cards: [
        {
          type: 'text',
          title: 'Your first complete machine',
          body: `Time to put the stage together. The sump tank is now the collection pit of a small **lift station**: an inlet valve lets process water in, the pump lifts it out, and the pit must never overflow and never run the pump dry.

Everything you need has come up already: the fail-safe meaning of the floats, scaling a 4–20 mA signal, checking it before trusting it, a seal-in with two thresholds for hysteresis, IF for the fallback, and outputs that are FALSE unless something deliberately makes them TRUE. Read the specification slowly, the way you would read a customer’s, and test your program on the plant before you submit it: fill the pit with the inflow slider, break the transmitter cable, switch the selector off.`,
        },
        {
          type: 'quiz',
          id: 's1.6.1.q1',
          quiz: {
            kind: 'mcq',
            question: 'Before you write a line, a design question. The specification starts the pump at 70 % on the transmitter, although the high float sits at 90 %. Why not simply start at 90 %?',
            options: [
              'It makes no difference which level starts the pump',
              'So that normal control acts well before the float: the float stays an independent backup, and a covered float really means something has gone wrong',
              'Because level transmitters are inaccurate above 70 %',
              'So that the pump runs as long as possible on every cycle',
            ],
            answer: 1,
            explain: 'Layers of protection only work if they are separated. The analog control does the everyday work with margin to spare; the high float should never trip in normal operation, so when it does, closing the inlet and raising the alarm are justified. If both acted at the same level, the backup would be part of the normal cycle and its alarm would be noise.',
          },
        },
        {
          type: 'animation',
          body: 'Here is the specification as a timing diagram: one normal cycle, then a storm. The level lane carries the three levels that matter: the pump’s start and stop points, and the high float above them.',
          anim: {
            kind: 'timing',
            duration: 60000,
            signals: [
              { name: 'level (%)', type: 'REAL', points: cycle, range: [0, 115], guides: [{ v: 90, label: 'high float' }, { v: 70, label: 'pump start' }, { v: 15, label: 'pump stop' }], tall: true },
              { name: 'PUMP', type: 'BOOL', points: [[0, false], [10000, true], [32000, false], [40000, true]] },
              { name: 'VALVE_IN', type: 'BOOL', points: [[0, true], [48000, false], [49600, true]] },
              { name: 'LS_HIGH', type: 'BOOL', points: [[0, false], [48000, true], [49600, false]] },
              { name: 'ALARM', type: 'BOOL', points: [[0, false], [48000, true], [49600, false]] },
            ],
            steps: [
              { upTo: 11000, mark: { at: 10000, label: 'pump starts' }, note: 'In AUTO with a valid signal, the inlet is open and the pit fills from 40 %. At 70 % on the transmitter the pump starts.', calc: 'level_pct > 70.0 → PUMP seals in' },
              { upTo: 33000, mark: { at: 32000, label: 'pump stops' }, note: 'The pump outruns the inflow and takes the pit all the way down to 15 %, where the seal-in breaks. Each start empties more than half the pit, so the motor starts only a few times an hour. The high float was never touched.', calc: 'hysteresis band: 70 % − 15 % = 55 %' },
              { upTo: 47000, mark: { at: 32000, label: 'storm' }, note: 'A storm arrives just as the pump stops. The pit refills in seconds, the pump starts at 70 % again, but the inflow is now bigger than the pump can handle, and the level keeps rising.' },
              { upTo: 60000, mark: { at: 48000, label: 'high float' }, note: 'At 90 % the backup layer acts: the high float closes the inlet and raises the alarm, whatever the transmitter says. With the inlet shut the pump wins, the float uncovers, the inlet reopens and the alarm clears. In normal operation this layer never acts, so when it does, the alarm means something.', calc: 'VALVE_IN := AUTO AND NOT LS_HIGH\nALARM := NOT signal_ok OR LS_HIGH' },
            ],
          },
        },
        {
          type: 'exercise',
          id: 's1.6.1.ex1',
          exercise: {
            task: `Program the lift station in Structured Text.

- **Level**: scale \`LEVEL_RAW\` to **level_pct** (0–100 %). The signal is valid from 3.8 mA (5254 counts) upward.
- **Pump**, in AUTO with a valid signal: start above **70 %**, run until the level falls to **15 %**.
- **Pump**, in AUTO with the signal lost: fall back to the floats (start at the high float, run until the low float uncovers).
- **Inlet valve** \`VALVE_IN\`: open in AUTO, but closed while the high float is covered.
- **ALARM**: on while the level signal is invalid, and on while the high float is covered, whatever the selector says: either means the pit is out of control.
- With the selector off, the pump and the inlet valve are off.`,
            plant: 'tank',
            starter: st`
              VAR
                level_pct : REAL;
                signal_ok : BOOL;
              END_VAR

              (* your program here *)
            `,
            solution: liftStation,
            hint: 'Build it in the order of the specification: scale and validate the level, then the pump (an IF with one seal-in per branch), then the valve and the alarm, each a single line.',
            show: ['AUTO', 'level_pct', 'LS_HIGH', 'LS_LOW', 'PUMP', 'VALVE_IN', 'ALARM', 'level'],
            scenarios: [
              {
                name: 'A normal fill and pump-down cycle',
                steps: [
                  { at: 100, expect: { VALVE_IN: true, PUMP: false, ALARM: false }, note: 'At 40 % in AUTO: inlet open, pump off' },
                  { at: 7300, within: 900, expect: { PUMP: true }, note: 'Above 70 %: the pump starts' },
                  { at: 20000, expect: { PUMP: true, VALVE_IN: true, ALARM: false }, note: 'Pumping down while the inlet keeps flowing' },
                  { at: 34000, within: 2500, expect: { PUMP: false }, note: 'Down to 15 %: the pump stops' },
                ],
              },
              {
                name: 'Transmitter fails with the pit nearly full',
                steps: [
                  { at: 0, set: { level: 92 }, fault: { transmitterWireBreak: true } },
                  { at: 100, within: 100, expect: { ALARM: true, PUMP: true, VALVE_IN: false }, note: 'Signal lost and high float covered: alarm, pump on the floats, inlet closed' },
                  { at: 3000, set: { level: 12 } },
                  { at: 3500, within: 1500, expect: { PUMP: false }, note: 'The low float uncovers: the pump stops' },
                ],
              },
              {
                name: 'Selector off',
                steps: [
                  { at: 0, set: { AUTO: false } },
                  { at: 100, expect: { PUMP: false, VALVE_IN: false }, hold: 500, note: 'Selector off: pump and inlet off' },
                ],
              },
              {
                name: 'Storm inflow overwhelms the pump',
                hidden: true,
                steps: [
                  { at: 0, set: { level: 85, inflow: 8 } },
                  { at: 1500, within: 1500, expect: { ALARM: true, VALVE_IN: false } },
                ],
              },
            ],
          },
        },
      ],
    },
    {
      id: 's1.6.2',
      title: 'Troubleshooting mission',
      cards: [
        {
          type: 'text',
          title: 'Three phone calls',
          body: `Your lift station has been running for a month. This week the phone rang three times. Troubleshooting a PLC system is mostly detective work with the I/O table: what does the program see, what does it command, and what does the plant actually do? A fault almost always lives in the gap between those three.

Below is your program on the plant, with the fault switches available. Use it as your test bench: reproduce each symptom, and watch the inputs and outputs. Then answer the calls.`,
        },
        {
          type: 'program',
          body: `The lift station, with faults. Try each fault switch on its own, with the pit at different levels, and watch which signals change.`,
          plant: 'tank',
          src: liftStation,
          show: ['level_pct', 'LS_HIGH', 'LS_LOW', 'PUMP', 'VALVE_IN', 'ALARM', 'level'],
          faults: true,
        },
        {
          type: 'quiz',
          id: 's1.6.2.q1',
          quiz: {
            kind: 'mcq',
            question: 'Call 1: "The alarm beacon is on and the screen says the level is −25 %. I can see the pit is about half full, and the pump is running." What has failed?',
            options: ['The low float switch', 'The level transmitter’s loop: the cable is cut or the transmitter is dead', 'The pump', 'The PLC’s analog card has the wrong scaling'],
            answer: 1,
            explain: '−25 % is what 0 mA scales to: (0 − 5530) × 100 / 22118. The loop carries no current at all, so the cable, a terminal or the transmitter itself has failed. The program saw it, raised the alarm and switched to the floats, which is why the pump still runs sensibly.',
          },
        },
        {
          type: 'quiz',
          id: 's1.6.2.q2',
          quiz: {
            kind: 'mcq',
            question: 'Call 2: "The pit overflowed. The level reading was right the whole time, the screen showed PUMP = TRUE from 70 % upward, and the level just kept rising." What is the most likely fault?',
            options: ['The transmitter', 'The high float switch is stuck', 'The pump: it was commanded on, but something on the field side (motor, impeller or its contactor) did not deliver', 'The program’s thresholds are wrong'],
            answer: 2,
            explain: 'The program saw the level correctly and commanded the pump correctly. The fault sits between the output terminal and the water. Notice that the program could not know: nothing reports back that the pump is really pumping. A contactor auxiliary contact or a flow switch would, combined with a timer that allows for start-up. Supervising commands against feedback is a Stage 2 skill.',
          },
        },
        {
          type: 'animation',
          body: 'Here is call 2 the way the PLC lived it. The top lanes are everything the program could see; the last lane is what was really happening at the pump.',
          anim: {
            kind: 'timing',
            duration: 40000,
            signals: [
              { name: 'level (%)', type: 'REAL', points: call2, range: [50, 110], guides: [{ v: 90, label: 'high float' }, { v: 70, label: 'pump start' }], tall: true },
              { name: 'PUMP', type: 'BOOL', points: [[0, false], [5000, true]] },
              { name: 'VALVE_IN', type: 'BOOL', points: [[0, true], [15000, false]] },
              { name: 'ALARM', type: 'BOOL', points: [[0, false], [15000, true]] },
              { name: 'real flow (m³/h)', type: 'REAL', points: [[0, 0]], range: [0, 40] },
            ],
            steps: [
              { upTo: 6000, mark: { at: 5000, label: 'PUMP := TRUE' }, note: 'At 70 % the program commands the pump, exactly as specified. Somewhere between the output terminal and the water, something fails: a blown motor fuse, a contactor coil gone open, an impeller sheared off its shaft. The flow stays at zero.' },
              { upTo: 15000, note: 'The level goes on rising as if the pump were off. The program sees a perfectly healthy level reading and its own PUMP bit TRUE. It has no input that could tell it the two disagree.', calc: 'PUMP = TRUE  and  level rising → nobody compares them' },
              { upTo: 40000, mark: { at: 15000, label: 'high float' }, note: 'The backup layer acts: the inlet closes and the alarm sounds. But groundwater keeps seeping in, and without a working pump the pit fills to the brim anyway. The alarm came 10 seconds after the failure, and only because the level got dangerous.' },
              { upTo: 40000, note: 'With a feedback input, a contactor auxiliary contact or a flow switch, and a timer that allows a few seconds for start-up, the program would have raised a specific alarm, "pump failed to start", within seconds of 5 s, while there was still 20 % of the pit to spare. That timer is the first thing Stage 2 teaches.' },
            ],
          },
        },
        {
          type: 'quiz',
          id: 's1.6.2.q3',
          quiz: {
            kind: 'predict',
            question: 'Call 3 is a nasty one: during a transmitter failure, the low float’s cable is also cut. Low float wiring is fail-safe in the "dry pit" sense: a cut wire reads FALSE, like an uncovered float. The pit is at 95 %. Predict.',
            plant: 'tank',
            src: liftStation,
            steps: [{ at: 0, set: { level: 95 }, fault: { transmitterWireBreak: true, lowFloatWireBreak: true }, note: 'Transmitter cable and low float cable both cut, pit at 95 %' }],
            ask: [
              { key: 'ALARM', at: 200, label: 'ALARM at 0.2 s' },
              { key: 'PUMP', at: 200, label: 'PUMP at 0.2 s' },
              { key: 'VALVE_IN', at: 200, label: 'VALVE_IN at 0.2 s' },
            ],
            show: ['LS_HIGH', 'LS_LOW', 'PUMP', 'VALVE_IN', 'ALARM'],
            explain: 'In fallback mode the pump needs LS_LOW, and a cut low-float wire reads as "pit dry". The pump refuses to run, which protects it from running dry, and the pit fills. Only the alarm and the closed inlet limit the damage. Fail-safe always means safe against a particular hazard: here the low float’s wiring protects the pump, at the cost of the pit. Real stations add a second, independent high-level switch that starts the pump directly.',
          },
        },
        {
          type: 'text',
          title: 'What you can do now',
          body: `Look back at where you started this stage. You know why a PLC copies its inputs before it thinks, and why its outputs change only at the end of a scan. You can look at a stop button, a float or a transmitter and ask the question that matters most in this trade: what happens when its wire breaks? You can read a relay schematic and turn it into ladder or Structured Text, give a machine memory with a seal-in and know when it must forget, scale a 4–20 mA signal and refuse to trust it when it lies.

What your programs cannot do yet is **wait**. Every decision so far was made from the present inputs alone, which is why call 2 had no answer and why your pump cannot tell a slow contactor from a dead one. Stage 2 adds time: edges, timers, counters and interlocks, and with them the first programs that supervise a machine instead of merely switching it.`,
        },
      ],
    },
  ],
};
