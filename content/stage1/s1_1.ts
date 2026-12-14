// Stage 1.1: What a PLC is. From relay panels and microcontrollers to the scan cycle.
import { stage1Starter } from '../diagrams';
import { st } from '../helpers';
import type { Substage } from '../types';

const jog = st`
  (* Jog: the motor runs only while Start is held *)
  MOTOR := START AND STOP;
`;

export const s1_1: Substage = {
  id: 's1.1',
  title: 'What a PLC is',
  desc: 'Why industry runs on PLCs, the scan cycle, and your first program on a real motor starter.',
  lessons: [
    {
      id: 's1.1.1',
      title: 'Why factories do not run on Arduinos',
      cards: [
        {
          type: 'text',
          title: 'A model change in 1968',
          body: `Picture the General Motors gearbox plant in 1968. Every machine on the line is controlled by cabinets full of relays, hundreds of them, wired coil to contact by hand. The logic of the whole factory lives in that copper. Then the new model year arrives, the sequence of operations changes, and electricians spend weeks pulling out wires and laying new ones, tracing faults with a test lamp at night, while the line stands still.

GM wrote a specification for something better: a box that does what the relay cabinet does, survives the same factory floor, and can be **reprogrammed instead of rewired**. A small firm answered with the Modicon 084, and the **PLC**, the Programmable Logic Controller, was born.

That origin explains almost everything strange you will meet in this course. Ladder diagrams look like relay schematics because they were drawn for electricians who read relay schematics. Inputs and outputs run at 24 volts because that is what the push buttons and contactors already used. And the controller repeats the same simple loop forever, because a relay panel does not "run a program": it is always on, always answering the question "given these switches, which coils are energised?"`,
        },
        {
          type: 'text',
          title: 'You have already built one',
          body: `As an embedded engineer you have written this loop many times:

\`\`\`st
(* the superloop, in spirit *)
WHILE TRUE DO
  read_inputs();
  compute();
  write_outputs();
END_WHILE;
\`\`\`

A PLC is that superloop, hardened and standardised. The manufacturer's **firmware** owns the loop: you only write \`compute()\`, and the firmware reads every input before your code runs and writes every output after it. Around that core it adds what a factory pays for. The inputs and outputs are isolated 24 V circuits built to survive miswiring, long cables and welding sets next door. A **watchdog** switches every output off if your code ever hangs. The program can be watched live, signal by signal, and even changed while the machine runs. And the hardware is made to be swapped by a technician at 3 a.m. and to keep running for twenty years.

So the reason factories do not run on Arduinos is not processing power. Your phone outruns most PLCs. It is that a PLC is a **maintainable, predictable, rugged** piece of plant equipment, and it speaks the language of the electricians who keep the plant alive.`,
        },
        {
          type: 'quiz',
          id: 's1.1.1.q1',
          quiz: {
            kind: 'mcq',
            question: 'A bottling plant runs around the clock. Which is the strongest reason to control its filler with a PLC rather than a custom microcontroller board?',
            options: [
              'A PLC has a faster processor than a microcontroller',
              'A PLC is cheaper than a microcontroller board',
              'The night-shift technician can watch the live program, find the fault and swap the hardware without the original developer',
              'A PLC does not need a power supply',
            ],
            answer: 2,
            explain: 'PLCs are rarely faster or cheaper. What the plant buys is maintainability: standard hardware, live online monitoring in a language technicians read, and spares on the shelf. When the line stops at night, the person standing in front of it must be able to fix it.',
          },
        },
        {
          type: 'animation',
          body: 'Here is that loop on a real machine, slowed down by a factor of a thousand. The PLC drives a pump motor: hold **Start** and the motor runs, let go and it stops. On the left are the real input terminals, in the middle the PLC’s memory copy of them, the **process image**, and on the right the output terminals.',
          anim: {
            kind: 'scan',
            inputs: ['START', 'STOP'],
            outputs: ['MOTOR'],
            steps: [
              {
                phase: 'idle',
                field: { START: false, STOP: true, MOTOR: false },
                image: { START: false, STOP: true, MOTOR: false },
                program: 'MOTOR := START AND STOP;',
                note: 'Nothing is pressed. STOP reads 1 because the stop button is wired so that it carries current while nobody touches it; lesson 1.2 explains why that matters so much.',
              },
              {
                phase: 'idle',
                field: { START: true, STOP: true, MOTOR: false },
                image: { START: false, STOP: true, MOTOR: false },
                program: 'MOTOR := START AND STOP;',
                hl: ['START'],
                note: 'The operator presses Start. The terminal jumps to 24 V at once, but the program cannot see it yet: the input image still holds the old 0, drawn in amber because it no longer matches the wire.',
              },
              {
                phase: 'read',
                field: { START: true, STOP: true, MOTOR: false },
                image: { START: true, STOP: true, MOTOR: false },
                program: 'MOTOR := START AND STOP;',
                hl: ['START'],
                note: 'READ. At the start of the scan the firmware copies every input terminal into the input image in one go. From now until the next scan, the program works on this snapshot, whatever the wires do.',
              },
              {
                phase: 'execute',
                field: { START: true, STOP: true, MOTOR: false },
                image: { START: true, STOP: true, MOTOR: true },
                program: 'MOTOR := START AND STOP;',
                hl: ['MOTOR'],
                note: 'EXECUTE. Your program runs once, top to bottom, reading the image and writing results into the output image. The contactor coil has no idea yet: only memory has changed.',
                calc: 'MOTOR := START AND STOP\n      := 1 AND 1\n      := 1',
              },
              {
                phase: 'write',
                field: { START: true, STOP: true, MOTOR: true },
                image: { START: true, STOP: true, MOTOR: true },
                program: 'MOTOR := START AND STOP;',
                hl: ['MOTOR'],
                note: 'WRITE. The output image is copied to the output terminals. The contactor coil gets its 24 V, the contactor pulls in, and the pump motor starts.',
              },
              {
                phase: 'idle',
                field: { START: false, STOP: true, MOTOR: true },
                image: { START: true, STOP: true, MOTOR: true },
                program: 'MOTOR := START AND STOP;',
                hl: ['START'],
                note: 'The operator lets go. Again the wire changes first and the image lags behind until the next read.',
              },
              {
                phase: 'read',
                field: { START: false, STOP: true, MOTOR: true },
                image: { START: false, STOP: true, MOTOR: true },
                program: 'MOTOR := START AND STOP;',
                hl: ['START'],
                note: 'Next scan, READ: the image catches up with the wire.',
              },
              {
                phase: 'execute',
                field: { START: false, STOP: true, MOTOR: true },
                image: { START: false, STOP: true, MOTOR: false },
                program: 'MOTOR := START AND STOP;',
                hl: ['MOTOR'],
                note: 'EXECUTE: the same line, new answer.',
                calc: 'MOTOR := 0 AND 1\n      := 0',
              },
              {
                phase: 'write',
                field: { START: false, STOP: true, MOTOR: false },
                image: { START: false, STOP: true, MOTOR: false },
                program: 'MOTOR := START AND STOP;',
                hl: ['MOTOR'],
                note: 'WRITE: the coil loses its 24 V and the motor coasts down. In a real PLC this whole read, execute, write cycle takes a few milliseconds, so it runs hundreds of times while a finger rests on the button.',
              },
            ],
          },
        },
        {
          type: 'text',
          title: 'Why copy the inputs first?',
          body: `Why not let the program read the terminals directly, the way your C code reads a GPIO register? Because a machine changes while you think about it.

Imagine a program of two hundred lines in which line 3 and line 180 both look at the same photo-eye. If they read the live wire, a box can arrive between the two reads, and half the program believes there is a box while the other half believes there is none. The outputs that come out are a mixture of two different worlds.

You already know the cure from digital design: you **register** asynchronous inputs on a clock edge, so that the combinational logic behind the flip-flops always sees one stable, consistent set of values. The **scan cycle** is exactly that, done in software. READ is the clock edge, the **input image** is the register, and your program is the combinational logic between it and the **output image**. Every decision in one scan is made from the same snapshot, and the outputs change together, once, at the end.

The price is a delay of up to one scan, typically a few milliseconds. On a machine with contactors that need 30 ms to pull in, nobody notices.`,
        },
        {
          type: 'animation',
          body: 'The scan lives inside a chain of real hardware, and it is worth following once from the finger to the motor. This is the pump starter drawn the way an electrician draws it: on top, the PLC inputs (the buttons, the overload contact, the contactor feedback) and outputs (the contactor coil and two lamps), each a vertical path from the 24 V rail **L+** down to **M**; below, the 400 V power circuit of the motor.',
          anim: {
            kind: 'schematic',
            diagram: stage1Starter(),
            steps: [
              { note: 'At rest. Look at the small LEDs on the PLC terminals: STOP and OL are lit, because the stop button and the overload contact are wired so that they carry current while all is well. START and AUX are dark. No output is on, so the coil of contactor K1 has no voltage and the motor stands still.', hl: ['S0', 'F2'] },
              { ops: { S1: true }, hl: ['S1'], note: 'The operator presses the green Start button S1. Its contact 13-14 closes, 24 V reaches terminal %IX0.0 and the START LED lights. This is the field changing; the program will only notice at its next READ, at most one scan later.' },
              { ops: { S1: true }, plc: { MOTOR: true }, wait: 10, hl: ['K1'], note: 'The program has run: MOTOR := START AND STOP gives 1, and at WRITE the output %QX0.0 switches 24 V onto the coil A1-A2 of K1. But a contactor is a mechanical thing: 10 ms later its armature is still travelling, and the main contacts in the power circuit are still open.', calc: 'MOTOR := START AND STOP\n      := 1 AND 1 = 1  → %QX0.0 on' },
              { ops: { S1: true }, plc: { MOTOR: true }, wait: 60, hl: ['K1', 'M1'], note: 'About 30 ms after the coil was energised, K1 has pulled in. Its three main contacts connect the motor to the 400 V supply and it starts. Its auxiliary contact 13-14 closed at the same moment: the AUX LED lights, and the PLC can now see that the contactor really did what it was told.' },
              { ops: { S1: false }, plc: { MOTOR: true }, wait: 10, hl: ['S1'], note: 'The operator lets go. The START LED goes dark at once, but for up to one scan the output still holds its old value: the program has not seen the change yet.' },
              { ops: { S1: false }, plc: { MOTOR: false }, wait: 60, hl: ['K1', 'M1'], note: 'Next scan: MOTOR := 0. The output drops, the coil loses its voltage, the springs open K1, and the motor coasts to a stop. Every PLC system, however big, is this chain: field device, input terminal, scan, output terminal, actuator.' },
            ],
          },
        },
        {
          type: 'program',
          body: `Now drive the real thing. This is the **jog** program from the animation, running on a simulated motor starter: a pump motor switched by contactor K1. Press **Run**, then press and hold **START** on the control station. Watch the contactor pull in, the motor spin up and the current settle, and look at the timing diagram below the plant. Then try **Step**, which runs exactly one scan each time you press it.`,
          plant: 'motorStarter',
          src: jog,
          show: ['START', 'STOP', 'MOTOR', 'AUX', 'OL'],
        },
        {
          type: 'quiz',
          id: 's1.1.1.q2',
          quiz: {
            kind: 'predict',
            question: 'The jog program runs on the motor starter. The operator holds Start for 0.3 s. **AUX** is the contactor’s auxiliary contact, which closes when K1 has actually pulled in. Predict each signal.',
            plant: 'motorStarter',
            src: jog,
            steps: [
              { at: 0, set: { START: true }, note: 'Start pressed' },
              { at: 300, set: { START: false }, note: 'Start released' },
            ],
            ask: [
              { key: 'MOTOR', at: 200, label: 'MOTOR (the coil command) at 0.2 s' },
              { key: 'AUX', at: 200, label: 'AUX (the contactor really closed) at 0.2 s' },
              { key: 'MOTOR', at: 500, label: 'MOTOR at 0.5 s' },
            ],
            show: ['START', 'MOTOR', 'AUX'],
            explain: 'While Start is held, MOTOR is TRUE, and about 30 ms later the contactor has pulled in, so AUX is TRUE too. Once Start is released the next scan computes FALSE and the coil drops. Jog means exactly that: no memory, the motor runs only while you hold the button.',
          },
        },
        {
          type: 'text',
          title: 'Structured Text in two minutes',
          body: `The programs so far are written in **Structured Text**, one of the four languages of **IEC 61131-3**, the standard every PLC maker follows. It will feel familiar:

\`\`\`st
(* comments look like this *)
MOTOR := START AND STOP AND OL;   (* := assigns, ; ends a statement *)
LAMP_FAULT := NOT OL;              (* AND, OR, NOT are C's &&, ||, ! *)
\`\`\`

The names are **tags**: named signals that the plant wiring gives you. \`START\`, \`STOP\`, \`OL\` and \`AUX\` are inputs, \`MOTOR\`, \`LAMP_RUN\` and \`LAMP_FAULT\` are outputs; the plant’s description lists every one. Two inputs on this starter read TRUE while everything is healthy and FALSE when something is wrong: \`STOP\` (FALSE while pressed) and \`OL\`, the **overload relay** that trips when the motor draws too much current for too long. Treat them as "OK" signals for now; the next lesson explains why they are wired that way.`,
        },
        {
          type: 'exercise',
          id: 's1.1.1.ex1',
          exercise: {
            task: `The previous engineer drove the green **LAMP_RUN** from the PLC’s own command, so it lights whenever the PLC *asks* for the motor. Last month K1’s contacts welded shut: the pump kept running with the lamp off, and a fitter opened the pump believing it was stopped.

Rework the program. The green lamp must show what the contactor **really** does (use its auxiliary contact \`AUX\`). The red **LAMP_FAULT** must light while the overload relay has tripped (\`OL\` FALSE), and the motor must not be commanded while it is tripped. Keep the jog behaviour.`,
            plant: 'motorStarter',
            starter: st`
              (* Jog: the motor runs only while Start is held *)
              MOTOR := START AND STOP;
              LAMP_RUN := MOTOR;
            `,
            solution: st`
              (* Jog: the motor runs only while Start is held and the overload is healthy *)
              MOTOR := START AND STOP AND OL;
              (* the lamp reports the contactor, not our command *)
              LAMP_RUN := AUX;
              LAMP_FAULT := NOT OL;
            `,
            hint: 'Three assignments: the motor command gains one more condition, the green lamp copies the contactor feedback, and the red lamp is the overload signal inverted.',
            show: ['START', 'OL', 'MOTOR', 'AUX', 'LAMP_RUN', 'LAMP_FAULT'],
            scenarios: [
              {
                name: 'Jog: lamp follows the contactor',
                steps: [
                  { at: 0, set: { START: true } },
                  { at: 200, expect: { MOTOR: true, LAMP_RUN: true, LAMP_FAULT: false }, note: 'Start held: motor and green lamp on' },
                  { at: 500, set: { START: false } },
                  { at: 700, expect: { MOTOR: false, LAMP_RUN: false }, note: 'Start released: motor and lamp off' },
                ],
              },
              {
                name: 'Welded contactor: the lamp tells the truth',
                steps: [
                  { at: 0, fault: { contactorWelded: true }, set: { START: true } },
                  { at: 300, set: { START: false } },
                  { at: 600, expect: { MOTOR: false, LAMP_RUN: true }, note: 'K1 is welded and the motor still runs: the green lamp must stay on' },
                ],
              },
              {
                name: 'Jammed pump trips the overload',
                steps: [
                  { at: 0, fault: { jam: true }, set: { START: true } },
                  { at: 2400, within: 800, expect: { LAMP_FAULT: true, MOTOR: false }, note: 'Overload tripped: red lamp on and the motor command dropped' },
                  { at: 3800, set: { START: false } },
                ],
              },
            ],
          },
        },
      ],
    },
    {
      id: 's1.1.2',
      title: 'The scan cycle up close',
      cards: [
        {
          type: 'quiz',
          id: 's1.1.2.q1',
          quiz: {
            kind: 'predict',
            question: 'Before any explanation, a puzzle. This program has its two lines in an unusual order. The simulated PLC scans every **10 ms**, and Start is pressed at 0 s. Predict what the outputs hold after the first and second scans.',
            plant: 'motorStarter',
            src: st`
              LAMP_RUN := MOTOR;
              MOTOR := START AND STOP;
            `,
            steps: [{ at: 0, set: { START: true }, note: 'Start pressed' }],
            ask: [
              { key: 'MOTOR', at: 10, label: 'MOTOR after the 1st scan (10 ms)' },
              { key: 'LAMP_RUN', at: 10, label: 'LAMP_RUN after the 1st scan (10 ms)' },
              { key: 'LAMP_RUN', at: 20, label: 'LAMP_RUN after the 2nd scan (20 ms)' },
            ],
            show: ['START', 'MOTOR', 'LAMP_RUN'],
            explain: 'In the first scan, line 1 copies MOTOR while it still holds last scan’s FALSE, and only then does line 2 set MOTOR. The lamp catches up one scan later. The program is not a set of equations that all hold at once: it is a sequence of statements run top to bottom, once per scan.',
          },
        },
        {
          type: 'text',
          title: 'A program is a loop body, not a set of equations',
          body: `If you got the lamp wrong, you were in good company: ladder diagrams in particular look like circuits, and a circuit has no "order". A PLC program does. Each scan executes your statements from the first to the last, exactly like the body of a \`while (1)\` loop, and every variable keeps its value from one scan to the next, like a \`static\` in C.

So a line that reads \`MOTOR\` before the line that writes it sees **last scan’s** value. Here that costs one scan, 10 ms in this simulator, and nobody will ever see a pilot lamp light 10 ms late. But the same effect matters when a later rung depends on an earlier one in a chain: three rungs written in reverse order take three scans to settle. Experienced programmers write the program in the order the signals flow, inputs first and outputs last, so that every scan finishes in a consistent state.`,
        },
        {
          type: 'animation',
          body: 'Here is the puzzle from the start of the lesson in slow motion: the lamp line comes first, the motor line second. Start has just been pressed, and the PLC is between two scans.',
          anim: {
            kind: 'scan',
            inputs: ['START', 'STOP'],
            outputs: ['MOTOR', 'LAMP_RUN'],
            steps: [
              { phase: 'idle', field: { START: true, STOP: true, MOTOR: false, LAMP_RUN: false }, image: { START: false, STOP: true, MOTOR: false, LAMP_RUN: false }, program: 'LAMP_RUN := MOTOR;\nMOTOR := START AND STOP;', hl: ['START'], note: 'The wire already shows Start pressed; the image still holds the old 0.' },
              { phase: 'read', field: { START: true, STOP: true, MOTOR: false, LAMP_RUN: false }, image: { START: true, STOP: true, MOTOR: false, LAMP_RUN: false }, program: 'LAMP_RUN := MOTOR;\nMOTOR := START AND STOP;', hl: ['START'], note: 'Scan 1, READ: START = 1 enters the image.' },
              { phase: 'execute', field: { START: true, STOP: true, MOTOR: false, LAMP_RUN: false }, image: { START: true, STOP: true, MOTOR: false, LAMP_RUN: false }, program: 'LAMP_RUN := MOTOR;  ◀\nMOTOR := START AND STOP;', hl: ['LAMP_RUN'], note: 'Line 1 copies MOTOR into LAMP_RUN. MOTOR has not been computed yet in this scan, so it still holds the value left over from the previous scan: 0.', calc: 'LAMP_RUN := MOTOR = 0   (last scan’s value)' },
              { phase: 'execute', field: { START: true, STOP: true, MOTOR: false, LAMP_RUN: false }, image: { START: true, STOP: true, MOTOR: true, LAMP_RUN: false }, program: 'LAMP_RUN := MOTOR;\nMOTOR := START AND STOP;  ◀', hl: ['MOTOR'], note: 'Line 2 sets MOTOR to 1. Too late for line 1, which has already run.', calc: 'MOTOR := 1 AND 1 = 1' },
              { phase: 'write', field: { START: true, STOP: true, MOTOR: true, LAMP_RUN: false }, image: { START: true, STOP: true, MOTOR: true, LAMP_RUN: false }, program: 'LAMP_RUN := MOTOR;\nMOTOR := START AND STOP;', hl: ['MOTOR', 'LAMP_RUN'], note: 'WRITE after scan 1: the contactor gets its command, the lamp does not. For the next 10 ms the panel shows a running motor with a dark lamp.' },
              { phase: 'execute', field: { START: true, STOP: true, MOTOR: true, LAMP_RUN: false }, image: { START: true, STOP: true, MOTOR: true, LAMP_RUN: true }, program: 'LAMP_RUN := MOTOR;  ◀\nMOTOR := START AND STOP;', hl: ['LAMP_RUN'], note: 'Scan 2: now line 1 finds MOTOR = 1, left in memory by line 2 of the previous scan, and the lamp follows.', calc: 'LAMP_RUN := MOTOR = 1' },
              { phase: 'write', field: { START: true, STOP: true, MOTOR: true, LAMP_RUN: true }, image: { START: true, STOP: true, MOTOR: true, LAMP_RUN: true }, program: 'LAMP_RUN := MOTOR;\nMOTOR := START AND STOP;', hl: ['LAMP_RUN'], note: 'WRITE after scan 2: both outputs agree. A value written below the line that reads it always arrives one scan late. Swap the two lines and the lamp lights in the very first scan.' },
            ],
          },
        },
        {
          type: 'animation',
          body: 'There is a second consequence of the image, and it is a gift. Watch what the output terminals see when a program writes the same output twice in one scan.',
          anim: {
            kind: 'scan',
            inputs: ['S1', 'S2'],
            outputs: ['H1'],
            steps: [
              {
                phase: 'read',
                field: { S1: true, S2: false, H1: false },
                image: { S1: true, S2: false, H1: false },
                program: 'H1 := S1;\nH1 := S2;',
                note: 'Switch S1 is on and S2 is off. READ copies both into the image.',
              },
              {
                phase: 'execute',
                field: { S1: true, S2: false, H1: false },
                image: { S1: true, S2: false, H1: true },
                program: 'H1 := S1;  ◀\nH1 := S2;',
                hl: ['H1'],
                note: 'The first line sets H1 in the output image to 1.',
                calc: 'H1 := S1 = 1',
              },
              {
                phase: 'execute',
                field: { S1: true, S2: false, H1: false },
                image: { S1: true, S2: false, H1: false },
                program: 'H1 := S1;\nH1 := S2;  ◀',
                hl: ['H1'],
                note: 'The second line overwrites it with 0. The lamp terminal has not moved: so far everything happened in memory.',
                calc: 'H1 := S2 = 0',
              },
              {
                phase: 'write',
                field: { S1: true, S2: false, H1: false },
                image: { S1: true, S2: false, H1: false },
                program: 'H1 := S1;\nH1 := S2;',
                hl: ['H1'],
                note: 'WRITE copies only the final value. The lamp never flickers: the brief 1 never left the PLC. Only the last write in a scan reaches the terminal.',
              },
            ],
          },
        },
        {
          type: 'quiz',
          id: 's1.1.2.q2',
          quiz: {
            kind: 'mcq',
            question: 'On a training panel, what does lamp H1 do with this program?',
            src: st`
              H1 := S1;
              H1 := S2;
            `,
            options: ['It flickers whenever S1 and S2 differ', 'It follows S2 only', 'It lights when S1 or S2 is on', 'It follows S1 only'],
            answer: 1,
            explain: 'Both lines write H1 in the output image, and only the last value of the scan is copied to the terminal. The first line is dead code. In ladder this mistake is called a double coil, and the editor warns you about it, because it is almost always a bug.',
          },
        },
        {
          type: 'text',
          title: 'Scan time, fast signals and the watchdog',
          body: `After WRITE the firmware does its housekeeping (communication with the programming laptop and the HMI, diagnostics, resetting the **watchdog**) and starts the next scan. One full turn is the **scan time**, usually 1 to 20 ms depending on the CPU and the size of your program.

Two engineering consequences follow. First, **anything shorter than a scan can be missed**. A photo-eye that sees a small bottle flash past for 3 ms may fall entirely between two READs, so the program never knows the bottle existed. That is why PLCs offer hardware high-speed counter inputs, the way your microcontroller offers timer capture pins.

Second, a program must always finish. In C, a \`while\` loop waiting for a pin is a normal idiom; in a PLC it is a disaster, because the outputs are only written after your code returns. The watchdog catches it: if a scan runs far too long, the PLC stops and switches every output off. You never wait inside a scan. You check a condition, and if it is not there yet, you check again next scan.`,
        },
        {
          type: 'animation',
          body: 'A photo-eye on a fast bottling line, a PLC that reads its inputs every 10 ms, and three bottles of different sizes. The READ lane marks the instants at which the firmware samples the terminals.',
          anim: {
            kind: 'timing',
            duration: 100,
            signals: [
              { name: 'READ', points: [0, 10, 20, 30, 40, 50, 60, 70, 80, 90].flatMap((t) => [[t, true], [t + 1, false]] as [number, boolean][]) },
              { name: 'PE wire', points: [[0, false], [13, true], [17, false], [36, true], [45, false], [61, true], [69, false]] },
              { name: 'PE image', points: [[0, false], [40, true], [50, false]] },
            ],
            steps: [
              { upTo: 11, mark: { at: 10, label: 'READ' }, note: 'Each READ copies the terminal into the image, and between two READs the image does not move, whatever the wire does.' },
              { upTo: 30, mark: { at: 13, label: 'bottle 1' }, note: 'Bottle 1 is small and fast: the beam is broken for only 4 ms, from 13 to 17 ms. Both edges fall between the READs at 10 and 20 ms. The program never sees it. No error, no warning: as far as the PLC knows, that bottle does not exist.', calc: 'pulse 4 ms < scan 10 ms → can fall between two READs' },
              { upTo: 50, mark: { at: 40, label: 'READ sees bottle 2' }, note: 'Bottle 2 breaks the beam for 9 ms, from 36 to 45 ms, and the READ at 40 ms lands inside it. The image goes TRUE and stays TRUE until the next READ, at 50 ms.' },
              { upTo: 72, mark: { at: 61, label: 'bottle 3' }, note: 'Bottle 3 breaks the beam for 8 ms, almost a whole scan, from 61 to 69 ms, and still slips between the READs at 60 and 70 ms. Whether a pulse shorter than the scan is seen depends only on luck: on where it happens to fall.' },
              { upTo: 100, mark: { at: 70, label: 'READ' }, note: 'The rule: a pulse is only certain to be seen if it lasts longer than the longest scan. Anything shorter is a lottery. For short pulses, PLCs have hardware high-speed counter inputs that count edges outside the scan, like the capture unit of a microcontroller timer.', calc: 'certain capture:  pulse > longest scan time' },
            ],
          },
        },
        {
          type: 'quiz',
          id: 's1.1.2.q4',
          quiz: {
            kind: 'mcq',
            question: 'A PLC with a scan time between 8 and 12 ms (it varies with what the program is doing) must count cartons that break a photo-eye beam for 6 ms each. What do you do?',
            options: [
              'Nothing: 6 ms is well below a second',
              'Use a high-speed counter input, or slow the cartons so that each pulse lasts well over 12 ms',
              'Read the input twice in the program',
              'Make the program shorter so that the scan time drops to 6 ms',
            ],
            answer: 1,
            explain: 'A 6 ms pulse can slip between two READs that are up to 12 ms apart, so ordinary inputs will miss some cartons, at random. Reading twice inside the program changes nothing: the image only updates at READ. Either the hardware counts the edges for you, or the pulse must be comfortably longer than the slowest scan.',
          },
        },
        {
          type: 'animation',
          body: 'And here is what happens when a C habit meets the scan. The programmer wants the conveyor to stop when a box reaches the photo-eye, and writes the obvious loop: wait until PE, then stop.',
          anim: {
            kind: 'scan',
            inputs: ['PE'],
            outputs: ['CONVEYOR'],
            steps: [
              { phase: 'read', field: { PE: false, CONVEYOR: true }, image: { PE: false, CONVEYOR: true }, program: 'WHILE NOT PE DO\n  ; (* wait *)\nEND_WHILE;\nCONVEYOR := FALSE;', note: 'The conveyor runs. READ copies PE = 0 into the image, as in every scan.' },
              { phase: 'execute', field: { PE: false, CONVEYOR: true }, image: { PE: false, CONVEYOR: true }, program: 'WHILE NOT PE DO  ◀\n  ; (* wait *)\nEND_WHILE;\nCONVEYOR := FALSE;', hl: ['PE'], note: 'The program enters the loop and tests PE, which means the image bit. It is 0, so it loops, and tests again.' },
              { phase: 'execute', field: { PE: true, CONVEYOR: true }, image: { PE: false, CONVEYOR: true }, program: 'WHILE NOT PE DO  ◀\n  ; (* wait *)\nEND_WHILE;\nCONVEYOR := FALSE;', hl: ['PE'], note: 'A box arrives and the terminal goes to 24 V. But the image is only refreshed at READ, and READ comes after this scan ends. The scan cannot end until the image changes. The loop can never finish.', calc: 'exit needs a new image  ← needs READ  ← needs this scan to end' },
              { phase: 'execute', field: { PE: true, CONVEYOR: true }, image: { PE: false, CONVEYOR: true }, program: 'WHILE NOT PE DO  ◀\n  ; (* wait *)\nEND_WHILE;\nCONVEYOR := FALSE;', hl: ['CONVEYOR'], note: 'Meanwhile nothing is written to the outputs: the conveyor keeps running with the box falling off its end, and every other machine this PLC controls is frozen in its last state.' },
              { phase: 'idle', field: { PE: true, CONVEYOR: false }, image: { PE: false, CONVEYOR: false }, program: 'WATCHDOG TIMEOUT: CPU STOPPED', hl: ['CONVEYOR'], note: 'After a set time, often 100 to 500 ms, the watchdog expires. The CPU goes to STOP and switches every output off: a crude but safe end. The correct program never waits; it asks once per scan: IF PE THEN CONVEYOR := FALSE; END_IF;', calc: 'WHILE ... END_WHILE  → waits inside the scan  ✗\nIF PE THEN ...       → asks again next scan  ✓' },
            ],
          },
        },
        {
          type: 'quiz',
          id: 's1.1.2.q3',
          quiz: {
            kind: 'order',
            question: 'Put one full scan in order, starting at the beginning.',
            lines: [
              'Copy every input terminal into the input image',
              'Run the program from the first statement to the last',
              'Copy the output image to the output terminals',
              'Housekeeping: communication, diagnostics, reset the watchdog',
            ],
            explain: 'Read, execute, write, then housekeeping, and around again. The program only ever sees the image, and the terminals only ever see the final output image.',
          },
        },
        {
          type: 'program',
          body: `Here is the double write on a training panel with selector switches S1 to S3 and lamps H1 to H4. Run it and flip S1 and S2. Then edit the program: swap the two lines, or combine them into \`H1 := S1 OR S2;\`, and watch the lamp change its mind. Use **Step** to run single scans.`,
          plant: 'panel',
          src: st`
            H1 := S1;
            H1 := S2;
          `,
          editable: true,
          show: ['S1', 'S2', 'H1'],
        },
        {
          type: 'text',
          title: 'Lamps that lie',
          body: `Before your next challenge, one small piece of plant wisdom. A **pilot lamp** that is off can mean two things: the machine is not running, or the bulb is dead. An operator cannot tell them apart, and on a panel with a dozen lamps one of them is always dying.

That is why serious control panels have a **lamp test** button. While it is held, every lamp lights, whatever the machine is doing, and the operator sees at a glance which bulb needs replacing. It is a few characters of code, and it is exactly the kind of detail that separates a panel built by someone who has stood in front of one from a panel built by someone who has not.`,
        },
        {
          type: 'exercise',
          id: 's1.1.2.ex1',
          exercise: {
            task: `Program the **machine-ready** lamps of a hydraulic press panel. The inputs are on the training panel:

- \`S1\`: guard door closed switch (TRUE when the door is closed)
- \`S2\`: air pressure switch (TRUE when the pressure is high enough)
- \`PB3\`: the emergency stop, wired normally closed, so TRUE while it is *not* pressed and the wiring is intact

Green **H1** lights when the press is ready: door closed, pressure OK and emergency stop healthy. Red **H3** lights whenever it is *not* ready. **PB1** is the lamp test: while it is held, all four lamps H1 to H4 light.`,
            plant: 'panel',
            starter: st`
              H1 := S1 AND S2 AND PB3;
            `,
            solution: st`
              H1 := (S1 AND S2 AND PB3) OR PB1;
              H3 := NOT (S1 AND S2 AND PB3) OR PB1;
              H2 := PB1;
              H4 := PB1;
            `,
            hint: 'Write the "ready" condition once, then OR the lamp test into every lamp. Red is simply NOT ready.',
            show: ['S1', 'S2', 'PB3', 'PB1', 'H1', 'H2', 'H3', 'H4'],
            scenarios: [
              {
                name: 'Door closed, pressure OK: ready',
                steps: [
                  { at: 0, set: { S1: true, S2: true } },
                  { at: 100, expect: { H1: true, H3: false, H2: false, H4: false }, note: 'Everything OK: green on, red off' },
                ],
              },
              {
                name: 'Door open: not ready',
                steps: [
                  { at: 0, set: { S2: true } },
                  { at: 100, expect: { H1: false, H3: true }, note: 'Guard door open: red on' },
                ],
              },
              {
                name: 'Emergency stop pressed',
                steps: [
                  { at: 0, set: { S1: true, S2: true } },
                  { at: 200, set: { PB3: true } },
                  { at: 300, expect: { H1: false, H3: true }, note: 'Emergency stop pressed: not ready' },
                ],
              },
              {
                name: 'Lamp test',
                steps: [
                  { at: 0, set: { PB1: true } },
                  { at: 100, expect: { H1: true, H2: true, H3: true, H4: true }, note: 'Lamp test held: all four lamps on' },
                  { at: 200, set: { PB1: false, S1: true, S2: true } },
                  { at: 300, expect: { H1: true, H2: false, H3: false, H4: false }, note: 'Lamp test released: back to the real state' },
                ],
              },
              {
                name: 'Emergency stop wire broken',
                hidden: true,
                steps: [
                  { at: 0, set: { S1: true, S2: true }, fault: { pb3WireBreak: true } },
                  { at: 100, expect: { H1: false, H3: true } },
                ],
              },
            ],
          },
        },
      ],
    },
  ],
};
