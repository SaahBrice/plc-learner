// Stage 1.5: Tags and memory. Data types, IEC addresses, internal variables, RETAIN and power cycles.
import { st } from '../helpers';
import type { Substage } from '../types';

export const s1_5: Substage = {
  id: 's1.5',
  title: 'Tags and memory',
  desc: 'Data types and their limits, what %IX0.0 means, and which memory survives a power cut.',
  lessons: [
    {
      id: 's1.5.1',
      title: 'Tags, addresses and data types',
      cards: [
        {
          type: 'quiz',
          id: 's1.5.1.q1',
          quiz: {
            kind: 'predict',
            question: 'A quick one to start. `count` is an `INT` that starts at 32760, and the program adds 1 every scan (every 10 ms). Predict its value.',
            plant: 'panel',
            src: st`
              VAR count : INT := 32760; END_VAR
              count := count + 1;
            `,
            steps: [{ at: 0, note: 'The PLC starts running' }],
            ask: [
              { key: 'count', at: 50, label: 'count after 5 scans' },
              { key: 'count', at: 70, label: 'count after 7 scans' },
              { key: 'count', at: 80, label: 'count after 8 scans' },
            ],
            show: ['count'],
            explain: 'An INT is a 16-bit signed integer, int16_t in C, so its largest value is 32767. One more wraps around to −32768. In C, signed overflow is undefined behaviour; PLCs simply wrap, silently. A counter of bottles or running hours must use a wider type.',
          },
        },
        {
          type: 'animation',
          body: 'Here is what happened inside, bit by bit. The top row is the INT from the quiz; below it, the same count in a DINT.',
          anim: {
            kind: 'register',
            regs: [
              { name: 'count : INT', bits: 16, signed: true },
              { name: 'DINT', bits: 32, signed: true },
            ],
            steps: [
              { values: { 'count : INT': 32765, DINT: 32765 }, hl: { 'count : INT': [15] }, note: 'count is 32765. Bit 15, the top bit, is the sign: 0 means positive. The other fifteen bits hold the value, so the largest positive INT is fifteen ones.', calc: '32765 = 2#0111_1111_1111_1101' },
              { values: { 'count : INT': 32767, DINT: 32767 }, hl: { 'count : INT': [0, 1] }, note: 'Two scans later: 32767. Every value bit is now 1. There is nowhere left to count.', calc: '32767 = 16#7FFF, the largest INT' },
              { values: { 'count : INT': 32768, DINT: 32768 }, hl: { 'count : INT': [15], DINT: [15] }, note: 'Add 1. The carry ripples through all fifteen ones, clears them, and lands in bit 15, the sign. The INT now reads −32768, the most negative value it can hold. The DINT simply sets its bit 15, which in 32 bits is an ordinary value bit: 32768.', calc: 'INT:  16#8000 = −32768\nDINT: 16#0000_8000 = 32768' },
              { values: { 'count : INT': 32770, DINT: 32770 }, note: 'And the INT keeps counting from there: −32767, −32766, … No fault, no warning. A totaliser that wraps like this produces a production report full of negative bottles. The DINT will not wrap until 2 147 483 647, which at one bottle a second is 68 years away.', calc: 'INT −32766   DINT 32770' },
            ],
          },
        },
        {
          type: 'text',
          title: 'Every tag has a data type',
          body: `Every variable in a PLC has a fixed **data type**, and you will recognise them, because IEC 61131-3 is close to \`stdint.h\`:

- \`BOOL\`: one bit, TRUE or FALSE
- \`INT\`: 16-bit signed, −32768 to 32767 (\`int16_t\`); the native size of an analog raw value
- \`DINT\`: 32-bit signed (\`int32_t\`), for counters and totals that can pass 32767
- \`REAL\`: 32-bit floating point (\`float\`), for engineering values such as levels, flows and temperatures
- \`TIME\`: a duration, written as a literal like \`T#2s\` or \`T#1m30s\`; the timers of Stage 2 run on it

Choosing the type is an engineering decision, not a formality. A filling line that counts 40 000 bottles a shift in an \`INT\` wraps to a negative count by mid-afternoon, and nobody notices until the production report is nonsense. And because the standard forbids implicit narrowing, moving a value from a \`REAL\` into an \`INT\` always needs an explicit conversion such as \`REAL_TO_INT(...)\`, so that you decide how it is rounded.`,
        },
        {
          type: 'text',
          title: 'What %IX0.0 means',
          body: `Under every tag name is an address. IEC 61131-3 writes direct addresses with a \`%\`, a letter for the area, a letter for the size and a position:

- \`%IX0.0\`: **I**nput, bit (**X**), byte 0, bit 0. The Start button on the motor starter.
- \`%QX0.2\`: output (**Q**), bit, byte 0, bit 2. The red fault lamp.
- \`%IW0\`: input **W**ord 0, sixteen bits. The level transmitter’s raw value.
- \`%MW10\`: **M**emory word 10, internal storage with no wire attached.

It is memory-mapped I/O, the same idea as the peripheral registers of your microcontroller, and tags are the readable names you give those registers, as a header file does. The declaration ties them together:

\`\`\`st
VAR_GLOBAL
  START     AT %IX0.0 : BOOL;   (* push button S1 *)
  LEVEL_RAW AT %IW0   : INT;    (* 4-20 mA level transmitter *)
  MOTOR     AT %QX0.0 : BOOL;   (* contactor K1 coil *)
END_VAR
\`\`\`

Good programs use tag names everywhere and addresses in exactly one place, the declaration, so that moving a sensor to another terminal is a one-line change. Each plant in this course lists its tags and addresses in its I/O table.`,
        },
        {
          type: 'animation',
          body: 'Here are the motor starter’s first input byte and first output byte, as the CPU sees them. Each box is one terminal; under it, the address and the tag.',
          anim: {
            kind: 'register',
            regs: [
              { name: '%IB0', bits: 8, labels: ['%IX0.0\nSTART', '%IX0.1\nSTOP', '%IX0.2\nOL', '%IX0.3\nAUX', '%IX0.4', '%IX0.5', '%IX0.6', '%IX0.7'] },
              { name: '%QB0', bits: 8, labels: ['%QX0.0\nMOTOR', '%QX0.1\nLAMP_RUN', '%QX0.2\nLAMP_FAULT', '%QX0.3', '%QX0.4', '%QX0.5', '%QX0.6', '%QX0.7'] },
            ],
            steps: [
              { values: { '%IB0': 6, '%QB0': 0 }, hl: { '%IB0': [1, 2] }, note: 'At rest. Bits 1 and 2 are set: STOP and OL, wired normally closed, carry current while all is well. Read as a whole byte, %IB0 is 6. The same memory can be read as eight bits, %IX0.0 to %IX0.7, or as one byte; it is your choice of view, like a union in C.', calc: '%IB0 = 2#0000_0110 = 6' },
              { values: { '%IB0': 7, '%QB0': 0 }, hl: { '%IB0': [0] }, note: 'Start is pressed and the next READ sets bit 0. The output byte has not changed yet: the program has not run.', calc: '%IB0 = 2#0000_0111 = 7' },
              { values: { '%IB0': 7, '%QB0': 1 }, hl: { '%QB0': [0] }, note: 'The program runs and WRITE sets %QX0.0: 24 V on the coil of K1.' },
              { values: { '%IB0': 14, '%QB0': 3 }, hl: { '%IB0': [0, 3], '%QB0': [1] }, note: 'A few scans later Start has been released, bit 0 is clear again, and K1’s auxiliary contact has set bit 3, AUX. The program turns on LAMP_RUN, bit 1 of the output byte.', calc: '%IB0 = 2#0000_1110 = 14\n%QB0 = 2#0000_0011 = 3' },
              { values: { '%IB0': 10, '%QB0': 4 }, hl: { '%IB0': [2, 3], '%QB0': [0, 1, 2] }, note: 'The overload trips and bit 2 drops. The program clears MOTOR, K1 drops out so AUX clears too, and LAMP_FAULT lights. A technician reading 16#0A on the input byte could tell you all of that without a tag list, but you never need to: good programs use the names.', calc: '%IB0 = 2#0000_1010 = 16#0A\n%QB0 = 2#0000_0100 = 16#04' },
            ],
          },
        },
        {
          type: 'quiz',
          id: 's1.5.1.q4',
          quiz: {
            kind: 'fill',
            question: 'Write the direct addresses.',
            template: 'Input byte 1, bit 3: ___ · output byte 0, bit 5: ___ · memory word 20: ___',
            answers: ['%IX1.3|IX1.3|%ix1.3', '%QX0.5|QX0.5|%qx0.5', '%MW20|MW20|%mw20'],
            explain: 'Area letter first (I, Q or M), then the size (X for a bit, B for a byte, W for a word), then the position. Bits are numbered byte.bit with bit 0 to 7; words are numbered by their own index.',
          },
        },
        {
          type: 'quiz',
          id: 's1.5.1.q2',
          quiz: {
            kind: 'mcq',
            question: 'What is `%QX1.3`?',
            options: ['Input bit 3 of byte 1', 'Output bit 3 of byte 1', 'Output word 13', 'Memory bit 1.3'],
            answer: 1,
            explain: 'Q is the output area, X a single bit, then byte 1, bit 3. Inputs are I, internal memory is M, and words are W.',
          },
        },
        {
          type: 'quiz',
          id: 's1.5.1.q3',
          quiz: {
            kind: 'mcq',
            question: 'A bottling line fills up to 100 000 bottles in a shift. Which type should hold the shift counter?',
            options: ['INT', 'DINT', 'REAL', 'BOOL'],
            answer: 1,
            explain: 'INT stops at 32767. DINT reaches past two billion. REAL could store the number, but floats lose whole units once they get large, so counts belong in integers.',
          },
        },
        {
          type: 'exercise',
          id: 's1.5.1.ex1',
          exercise: {
            task: `The operators of the sump pit want to see the water in **millimetres** and **litres**, not just percent. The pit is a square concrete box, **1.5 m × 1.5 m**, and the transmitter spans its full **2000 mm** depth.

Compute, every scan:
- **level_pct** (REAL): the level in percent, scaled from \`LEVEL_RAW\` with 5530 counts empty and 27648 full
- **height_mm** (INT): the water depth in millimetres, 0–2000
- **volume_l** (REAL): the volume of water in litres

and light the **ALARM** beacon when the volume exceeds **4000 litres**. The starter program has a bug that a C programmer will recognise.`,
            plant: 'tank',
            starter: st`
              VAR
                height_mm : INT;
                volume_l : REAL;
              END_VAR

              height_mm := (LEVEL_RAW - 5530) / 22118 * 2000;
            `,
            solution: st`
              VAR
                level_pct : REAL;
                height_mm : INT;
                volume_l : REAL;
              END_VAR

              level_pct := INT_TO_REAL(LEVEL_RAW - 5530) * 100.0 / 22118.0;
              height_mm := REAL_TO_INT(level_pct * 20.0);        (* 100 % = 2000 mm *)
              (* 1.5 m x 1.5 m x 1 mm of water = 2.25 litres *)
              volume_l := 1.5 * 1.5 * INT_TO_REAL(height_mm);
              ALARM := volume_l > 4000.0;
            `,
            hint: 'Integer division truncates: work in REAL and convert at the end with REAL_TO_INT. For the volume, one millimetre of water over 1.5 m × 1.5 m is 2.25 litres.',
            show: ['LEVEL_RAW', 'level_pct', 'height_mm', 'volume_l', 'ALARM', 'level'],
            scenarios: [
              {
                name: 'Half full',
                steps: [
                  { at: 0, set: { level: 50 } },
                  { at: 100, expect: { level_pct: { min: 49.5, max: 50.5 }, height_mm: { min: 995, max: 1005 }, volume_l: { min: 2235, max: 2265 }, ALARM: false }, note: '50 %: 1000 mm and 2250 litres' },
                ],
              },
              {
                name: 'Nearly full: alarm',
                steps: [
                  { at: 0, set: { level: 92 } },
                  { at: 100, expect: { height_mm: { min: 1835, max: 1845 }, ALARM: true }, note: '92 %: 1840 mm, 4140 litres, over the limit' },
                ],
              },
              {
                name: 'Just under the limit',
                steps: [
                  { at: 0, set: { level: 85 } },
                  { at: 100, expect: { volume_l: { min: 3810, max: 3840 }, ALARM: false }, note: '85 %: about 3825 litres, no alarm' },
                ],
              },
            ],
          },
        },
      ],
    },
    {
      id: 's1.5.2',
      title: 'Memory that survives a power cut',
      cards: [
        {
          type: 'text',
          title: 'Monday morning after a power dip',
          body: `At 2 a.m. on Sunday the grid dips for half a second, and every PLC in the plant reboots. On Monday morning the shift leader finds three things. The pump that was running when the power dipped is off, and stays off until someone presses Start: good. The "pump starts this week" counter on the operator screen reads zero: annoying. And the red lamp that would have told them the pump’s overload had tripped on Saturday is dark, because that memory went with the power: dangerous, because nobody will look for the cause.

Whether a value survives a restart is a choice you make for every variable. By default PLC variables live in ordinary RAM and restart from their initial values, outputs are switched off, and the program starts from a clean slate, which is exactly right for anything that commands motion. Variables you declare **RETAIN** live in memory that survives: battery-backed RAM or non-volatile storage, the PLC equivalent of keeping something in EEPROM instead of a static variable.`,
        },
        {
          type: 'quiz',
          id: 's1.5.2.q1',
          quiz: {
            kind: 'predict',
            question: 'Two alarm memories on the sump tank, one RETAIN and one not. Each latches TRUE once the high float has been covered. The pit fills to 95 %, is pumped down, and then the power dips.',
            plant: 'tank',
            src: st`
              VAR RETAIN high_seen : BOOL; END_VAR
              VAR high_now : BOOL; END_VAR

              high_seen := high_seen OR LS_HIGH;
              high_now := high_now OR LS_HIGH;
              ALARM := high_seen;
            `,
            steps: [
              { at: 0, set: { level: 95 }, note: 'The pit reaches 95 %' },
              { at: 500, set: { level: 50 }, note: 'The pit is pumped down to 50 %' },
              { at: 1000, powerCycle: true, note: 'A power dip restarts the PLC' },
            ],
            ask: [
              { key: 'high_now', at: 800, label: 'high_now before the power dip' },
              { key: 'high_now', at: 1500, label: 'high_now after the power dip' },
              { key: 'high_seen', at: 1500, label: 'high_seen (RETAIN) after the power dip' },
            ],
            show: ['LS_HIGH', 'high_now', 'high_seen'],
            explain: 'Both memories latch while the float is covered and hold after it uncovers. The restart wipes the ordinary variable back to FALSE, while the RETAIN one keeps its TRUE. The expression `x := x OR condition` is the ST form of a seal-in without a reset, a pure memory.',
          },
        },
        {
          type: 'animation',
          body: 'Here is Sunday night from the story, with the pump’s seal-in, the two alarm memories and a RETAIN start counter on one diagram.',
          anim: {
            kind: 'timing',
            duration: 10000,
            signals: [
              { name: 'supply', type: 'BOOL', points: [[0, true], [6000, false], [6500, true]] },
              { name: 'MOTOR', type: 'BOOL', points: [[0, false], [1000, true], [6000, false]] },
              { name: 'LS_HIGH', type: 'BOOL', points: [[0, false], [2500, true], [3800, false]] },
              { name: 'high_now', type: 'BOOL', points: [[0, false], [2500, true], [6000, false]] },
              { name: 'high_seen RETAIN', type: 'BOOL', points: [[0, false], [2500, true]] },
              { name: 'starts RETAIN', type: 'INT', points: [[0, 41], [1000, 42]] },
            ],
            steps: [
              { upTo: 5500, mark: { at: 2500, label: 'high float' }, note: 'Saturday evening. The pump is started (start number 42 this week), the pit briefly reaches the high float, and both alarm memories latch TRUE and stay TRUE after the float uncovers.' },
              { upTo: 6500, mark: { at: 6000, label: 'power dip' }, note: 'Half a second without power. The CPU stops, the outputs drop, and ordinary RAM loses its contents.' },
              { upTo: 10000, mark: { at: 6500, label: 'restart' }, note: 'The PLC restarts. MOTOR comes back FALSE and waits for a person: right for a command. high_now comes back FALSE too, so the evidence of the high level is gone. high_seen and the start counter were RETAIN, and come back exactly as they were.', calc: 'RETAIN:   high_seen = 1, starts = 42\nordinary: high_now = 0, MOTOR = 0' },
            ],
          },
        },
        {
          type: 'text',
          title: 'What deserves to be retained',
          body: `The rule of thumb splits cleanly along the line between **information** and **commands**.

Retain information that would be expensive or dangerous to lose: production totals and running hours, calibration values, recipe settings, and alarm memories that tell the next shift what happened while nobody was watching.

Never retain anything that makes the machine move. You saw why in the hold-in lesson: a motor that remembers it was running restarts by itself when the power returns, and machinery safety standards forbid exactly that. Commands should come back as FALSE after a restart and wait for a person. Outputs cannot be retained at all for that reason.`,
        },
        {
          type: 'quiz',
          id: 's1.5.2.q2',
          quiz: {
            kind: 'mcq',
            question: 'Which of these belongs in RETAIN memory?',
            options: ['The run command of the conveyor motor', 'The total litres pumped since commissioning', 'The state of the Start push button', 'A helper bit that is recalculated every scan'],
            answer: 1,
            explain: 'A lifetime total is information that cannot be recovered once lost. The motor command must reset on restart. A push button and a recalculated helper are rebuilt from the inputs on the very first scan, so retaining them achieves nothing.',
          },
        },
        {
          type: 'tip',
          body: `Remember the seal-in from 1.3: \`MOTOR := (START OR MOTOR) AND STOP\`. The same shape builds any memory with a reset: \`mem := set_condition OR (mem AND NOT reset_condition)\`. Here the reset wins only while the set condition is absent, which is what you want for an alarm that must not be cleared while its cause is still there.`,
          from: 's1.3.2',
        },
        {
          type: 'exercise',
          id: 's1.5.2.ex1',
          exercise: {
            task: `On the pump starter, an overload trip at night is easily hidden: the night shift resets the overload relay, restarts the pump, and the day shift never learns that the pump is struggling.

Make the red **LAMP_FAULT** a **trip memory**:
- it lights when the overload relay trips
- it stays lit after the relay is reset, and through PLC power cuts
- the operator acknowledges it by pressing **Stop**, but only once the relay has been reset; while the relay is still tripped, Stop must not clear it

The motor must keep its usual start/stop behaviour, and must not restart by itself after a power cut.`,
            plant: 'motorStarter',
            starter: st`
              MOTOR := (START OR MOTOR) AND STOP AND OL;
              LAMP_RUN := AUX;
              LAMP_FAULT := NOT OL;
            `,
            solution: st`
              VAR RETAIN
                trip_memory : BOOL;   (* survives power cuts *)
              END_VAR

              MOTOR := (START OR MOTOR) AND STOP AND OL;
              LAMP_RUN := AUX;

              (* set by a trip; cleared by Stop, but never while the relay is still tripped *)
              trip_memory := NOT OL OR (trip_memory AND STOP);
              LAMP_FAULT := trip_memory;
            `,
            hint: 'Use the memory pattern from the tip card with a RETAIN variable. The set condition is "overload tripped" (NOT OL); the memory is held while Stop is not pressed (STOP is TRUE).',
            show: ['START', 'STOP', 'OL', 'MOTOR', 'LAMP_FAULT', 'trip_memory'],
            scenarios: [
              {
                name: 'Trip, reset, power cut, acknowledge',
                steps: [
                  { at: 0, fault: { jam: true }, set: { START: true } },
                  { at: 200, set: { START: false } },
                  { at: 2400, within: 800, expect: { LAMP_FAULT: true, MOTOR: false }, note: 'Overload tripped: red lamp on' },
                  { at: 3000, fault: { jam: false } },
                  { at: 5600, set: { OL_RESET: true } },
                  { at: 6000, expect: { LAMP_FAULT: true }, note: 'The relay is reset, but the lamp must remember the trip' },
                  { at: 6500, powerCycle: true },
                  { at: 7000, expect: { LAMP_FAULT: true, MOTOR: false }, note: 'After a power cut the lamp still remembers, and the motor stays off' },
                  { at: 7500, set: { STOP: true } },
                  { at: 7700, set: { STOP: false } },
                  { at: 8000, expect: { LAMP_FAULT: false }, note: 'Acknowledged with Stop: the lamp goes out' },
                  { at: 8500, set: { START: true } },
                  { at: 8700, set: { START: false } },
                  { at: 9000, expect: { MOTOR: true }, note: 'The pump can be started again' },
                ],
              },
              {
                name: 'Stop cannot hide an active trip',
                steps: [
                  { at: 0, fault: { jam: true }, set: { START: true } },
                  { at: 200, set: { START: false } },
                  { at: 2400, within: 800, expect: { LAMP_FAULT: true } },
                  { at: 3400, set: { STOP: true } },
                  { at: 3600, set: { STOP: false } },
                  { at: 3800, expect: { LAMP_FAULT: true }, note: 'The relay is still tripped: Stop must not clear the lamp' },
                ],
              },
              {
                name: 'Normal running: no fault',
                hidden: true,
                steps: [
                  { at: 0, set: { START: true } },
                  { at: 200, set: { START: false } },
                  { at: 300, expect: { LAMP_FAULT: false, MOTOR: true }, hold: 2000 },
                ],
              },
            ],
          },
        },
      ],
    },
  ],
};
