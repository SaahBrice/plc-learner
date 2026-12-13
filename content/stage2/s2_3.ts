// Stage 2.3: Latching. Set and Reset coils and the dominance hidden in rung order, the SR and RS blocks,
// the supply-dip trap (memory that outlives the contactor), RETAIN, and fault memory with a deliberate reset.
import { ld } from '../helpers';
import type { Substage } from '../types';

const jammedSR = ld()`
// Stop
[/STOP]  (R MOTOR)

// Start
[START]  (S MOTOR)
`;

const goodSR = ld()`
// Start sets the run memory
[START]  (S MOTOR)

// Stop or the overload resets it. Solved last, so it wins
[/STOP]  (R MOTOR)
[/OL]    +.
`;

const rsStarter = ld([{ name: 'RUN_L', type: 'RS' }])`
// Run latch: an RS block, so the reset input dominates
[START]  {RS RUN_L}  (MOTOR)
[/STOP]  .           .
[/OL]    +.

// The green lamp reports the contactor itself
[AUX]  (LAMP_RUN)

// The red lamp: overload tripped
[/OL]  (LAMP_FAULT)
`;

const sealMotor = ld()`
// The PLC version of the seal-in, sealed by its own output bit
[START]  [STOP]  [OL]  (MOTOR)
[MOTOR]  +.

[AUX]  (LAMP_RUN)

[/OL]  (LAMP_FAULT)
`;

const sealAux = ld()`
// Sealed by the contactor's feedback: the memory dies with the contactor
[START]  [STOP]  [OL]  (MOTOR)
[AUX]  +.
`;

const retainRun = ld([{ name: 'RUN', type: 'BOOL', retain: true }])`
// RUN was declared RETAIN, "so the line remembers where it was"
[START]  (S RUN)

[/STOP]  (R RUN)
[/OL]    +.

[RUN]  (MOTOR)
`;

const mixerNoMemory = ld()`
// Run: Start, Stop, E-stop, lid and overload, with a seal-in
[START]  [STOP]  [ESTOP_OK]  [GUARD]  [OL]  (MOTOR)
[MOTOR]  +.

[MOTOR]  (LAMP_RUN)

// "Reset required" lamp: lit while the overload is tripped
[/OL]  (LAMP_RESET)
`;

const faultMemory = ld([{ name: 'FAULT', type: 'BOOL' }])`
// Fault memory: the overload sets it
[/OL]  (S FAULT)

// Reset clears it, but only once the cause is gone
[RESET]  [OL]  (R FAULT)

// Run: blocked while a fault is stored
[START]  [STOP]  [/FAULT]  (MOTOR)
[MOTOR]  +.

[FAULT]  (LAMP_RESET)
`;

const RS_BLOCK = '"fbType":"RS"';

export const s2_3: Substage = {
  id: 's2.3',
  title: 'Latching: memory in the program',
  desc: 'Set and Reset coils and why rung order decides who wins, the SR and RS blocks, the supply-dip trap that restarts motors, retentive memory, and fault memory that waits for a deliberate reset.',
  lessons: [
    {
      id: 's2.3.1',
      title: 'Set, Reset and who wins',
      cards: [
        {
          type: 'text',
          title: 'A Stop button that did nothing',
          body: `A packaging line, a night shift. A piece of cardboard wedges itself behind the Start button of a carton conveyor, so the button stays pressed. Nobody notices, because the conveyor was supposed to be running anyway. An hour later a carton jams, the operator hits Stop, and the conveyor keeps running. He hits it again. It keeps running. Someone finally opens the main switch.

The program had been "tidied up" a few weeks earlier. The old seal-in rung was replaced by two neat rungs with **Set coil** and **Reset coil** instructions, which many people find easier to read:

\`\`\`ladder
[/STOP]  (R MOTOR)

[START]  (S MOTOR)
\`\`\`

The first rung resets MOTOR while Stop is pressed, the second sets it while Start is pressed. Each rung on its own is correct. Before reading on, predict what this program does with a jammed Start button.`,
        },
        {
          type: 'quiz',
          id: 's2.3.1.q1',
          quiz: {
            kind: 'predict',
            question: 'Start is jammed from the first moment. At 0.3 s the operator presses Stop and keeps it pressed. Predict.',
            plant: 'wiredStarter',
            src: jammedSR,
            steps: [
              { at: 0, set: { START: true }, note: 'Start jammed' },
              { at: 300, set: { STOP: true }, note: 'Stop pressed and held' },
            ],
            ask: [
              { key: 'MOTOR', at: 200, label: 'MOTOR at 0.2 s' },
              { key: 'MOTOR', at: 600, label: 'MOTOR at 0.6 s, Stop held' },
              { key: 'M1', at: 600, label: 'Motor M1 turning at 0.6 s' },
            ],
            show: ['START', 'STOP', 'MOTOR', 'M1'],
            explain: 'Every scan, the first rung writes MOTOR := FALSE because Stop is pressed, and then the second rung writes MOTOR := TRUE because Start is still pressed. Only the value at the end of the scan reaches the output terminal, so the terminal sees TRUE, scan after scan. The FALSE never leaves the PLC. Stop has lost.',
          },
        },
        {
          type: 'text',
          title: 'How Set and Reset coils work',
          body: `A normal coil writes its rung's result every scan: TRUE when the rung conducts, FALSE when it does not. A **Set coil** is lazier. When its rung conducts it writes TRUE, and when its rung does not conduct **it writes nothing at all**: the bit keeps whatever value it had. A **Reset coil** is its mirror image and writes FALSE only when its rung conducts. So between them the bit remembers, from scan to scan, without any seal-in contact. That is what "latching" means in a PLC.

You know this circuit from digital electronics: two cross-coupled NOR gates, an SR latch. Its datasheet has a forbidden row, S = R = 1, because the hardware then does something you cannot rely on. A PLC has no forbidden row, because it does not solve rungs at the same time. It solves them **one after the other**, top to bottom, and each write overwrites the last one. When Set and Reset are both true in the same scan, the bit briefly takes both values in memory, and the **last rung solved** decides what is left at the end of the scan, when the output image is copied to the terminals.

That is the whole rule: **with Set and Reset coils, dominance is rung order**. In the seal-in rung you could see dominance in the geometry, Stop in series after the parallel branch. With Set and Reset coils it is invisible, and lives in which rung happens to sit lower in the program. Put the Reset rungs after the Set rungs and Stop wins. Swap them during a "tidy-up" and nothing looks wrong.`,
        },
        {
          type: 'animation',
          body: 'Here is the repaired version, Reset solved last, scan by scan. The calc panel shows what happens inside one scan, write by write.',
          anim: {
            kind: 'ladder',
            src: goodSR as { text: string },
            steps: [
              { set: { START: false, STOP: true, OL: true }, note: 'At rest nothing conducts. STOP and OL are TRUE because they are wired normally closed, so the contacts [/STOP] and [/OL] are open. MOTOR is FALSE, and nobody writes it.' },
              { set: { START: true }, rung: 0, note: 'Start pressed. The first rung conducts and the Set coil writes TRUE. The reset rung does not conduct, so it writes nothing.', calc: 'rung 1: START = TRUE → MOTOR := TRUE\nrung 2: [/STOP] open, [/OL] open → no write\nend of scan: MOTOR = TRUE → terminal %QX0.0 on' },
              { set: { START: false }, note: 'Start released. Now neither rung conducts, so neither writes, and MOTOR keeps the TRUE it already had. No seal-in contact is needed: memory is what a Set coil leaves behind.', calc: 'rung 1: no write\nrung 2: no write\nMOTOR stays TRUE' },
              { set: { START: true }, note: 'Start jams again, as in the packaging plant. MOTOR is set every scan. Harmless so far.' },
              { set: { STOP: false }, rung: 1, note: 'Stop is pressed while Start is jammed. In every scan MOTOR is first set, then reset. The reset comes last, so FALSE is what reaches the terminal. Stop wins, and the motor stops.', calc: 'rung 1: START = TRUE → MOTOR := TRUE\nrung 2: STOP = FALSE → [/STOP] closed → MOTOR := FALSE\nend of scan: MOTOR = FALSE → output off' },
              { set: { STOP: true, START: false, OL: true }, note: 'Everything released. MOTOR stays FALSE, because nothing sets it.' },
              { set: { START: true }, scans: 2, note: 'Started again.' },
              { set: { START: false, OL: false }, rung: 1, note: 'The overload trips: OL goes FALSE, the [/OL] branch conducts, and the Reset coil clears MOTOR. When the overload is reset, OL comes back but nothing sets MOTOR, so the motor stays off: no restart by itself, exactly like the seal-in.' },
            ],
          },
        },
        {
          type: 'quiz',
          id: 's2.3.1.q2',
          quiz: {
            kind: 'mcq',
            question: 'MOTOR is TRUE. The only rung that writes it with a Set coil stops conducting, and no Reset rung conducts. What does MOTOR do?',
            options: [
              'It stays TRUE: a Set coil whose rung does not conduct writes nothing',
              'It goes FALSE at the end of the scan',
              'It goes FALSE after one more scan',
              'It depends on whether MOTOR is an output or an internal bit',
            ],
            answer: 0,
            explain: 'A Set coil only ever writes TRUE, and only when its rung conducts. The rest of the time it leaves the bit alone, so the bit keeps its value until some Reset coil writes FALSE. Output or internal bit makes no difference: both are just memory in the image.',
          },
        },
        {
          type: 'text',
          title: 'SR and RS: the winner is in the name',
          body: `Hiding dominance in rung order bothered the people who wrote IEC 61131-3, so the standard library has two latch blocks that say it out loud. The **SR block** has inputs **S1** and **R** and output **Q1**; the **RS block** has inputs **S** and **R1** and the same Q1. The **1** marks the dominant input:

| Block | What it computes | Both inputs TRUE |
|---|---|---|
| SR, set-dominant | Q1 := S1 OR (NOT R AND Q1) | Q1 = TRUE |
| RS, reset-dominant | Q1 := NOT R1 AND (S OR Q1) | Q1 = FALSE |

In ladder the block sits on the rung like a timer: the rung's power drives the first input, a second row of contacts drives the second, and Q1 powers the coil behind it:

\`\`\`ladder
[START]  {RS RUN_L}  (MOTOR)
[/STOP]  .           .
[/OL]    +.
\`\`\`

RUN_L is an instance of RS in the tag table, just as T1 is an instance of TON. Now dominance no longer depends on where somebody pastes a rung. For a motor, a valve or anything that moves near people, use **RS**: Stop wins. **SR** has its own honest use, which you will meet in lesson 3: a fault memory, where a fault that is still present must win over somebody leaning on the Reset button.`,
        },
        {
          type: 'quiz',
          id: 's2.3.1.q3',
          quiz: {
            kind: 'fill',
            question: 'Choose the block for each latch.',
            template: 'Run latch of a mixer motor: ___ block.\nAlarm memory that a held Reset must not clear while the alarm persists: ___ block.',
            answers: ['RS', 'SR'],
            explain: 'The run latch must lose to Stop, so its reset dominates: RS. The alarm memory must win over Reset while the cause is still there, so its set dominates: SR. Choose by asking "which input is the safe one?", and make that one dominant.',
          },
        },
        {
          type: 'caution',
          body: `Set and Reset coils are powerful and easy to abuse. In a large program, whoever has to find out why a bit is on must search for **every** Set and every Reset of it, possibly hundreds of rungs apart. Keep each latch's Set and Reset rungs next to each other, Reset last, with a comment that says why. And never mix styles on one bit: a normal coil on a tag that also has Set or Reset coils overwrites them every scan.`,
        },
        {
          type: 'exercise',
          id: 's2.3.1.ex1',
          exercise: {
            task: `After the packaging-line incident, the plant standard says: run latches are written with the library blocks, so that dominance is in the name, not in the rung order. Rewrite the wired starter's program to the standard:

- **S1** starts the motor and it keeps running; **S0** stops it, and Stop wins **even while Start is jammed**
- an overload trip stops the motor, and it does not restart by itself after the reset
- the run latch is an **RS** block
- **LAMP_RUN** shows the contactor's real state, from its feedback contact **AUX**; **LAMP_FAULT** lights while the overload is tripped

(What happens when Stop is *released* while Start is still jammed is a problem of its own. Lesson 2.4 solves it.)`,
            plant: 'wiredStarter',
            starter: jammedSR,
            solution: rsStarter,
            hint: 'Declare an RS instance, say RUN_L, in the tag table. START drives the top row of the box (S). The second row drives R1: a [/STOP] contact, with a [/OL] contact in parallel under it. The box output Q1 drives the MOTOR coil.',
            show: ['START', 'STOP', 'OL', 'MOTOR', 'AUX', 'LAMP_RUN', 'LAMP_FAULT'],
            requires: [{ pattern: RS_BLOCK, message: 'Use an RS block for the run latch (declare an RS instance in the tag table).' }],
            scenarios: [
              {
                name: 'Start and stop',
                steps: [
                  { at: 0, set: { START: true } },
                  { at: 200, set: { START: false } },
                  { at: 400, expect: { MOTOR: true, LAMP_RUN: true, LAMP_FAULT: false }, note: 'Running, the green lamp from the feedback contact' },
                  { at: 600, set: { STOP: true } },
                  { at: 800, set: { STOP: false } },
                  { at: 900, expect: { MOTOR: false, LAMP_RUN: false }, hold: 400, note: 'Stopped and stays stopped' },
                ],
              },
              {
                name: 'Jammed Start, Stop pressed',
                steps: [
                  { at: 0, set: { START: true } },
                  { at: 300, expect: { MOTOR: true } },
                  { at: 400, set: { STOP: true } },
                  { at: 450, expect: { MOTOR: false, M1: false }, hold: 500, note: 'Stop wins while it is held, Start still jammed' },
                ],
              },
              {
                name: 'Overload trip, reset, no restart',
                steps: [
                  { at: 0, set: { START: true } },
                  { at: 200, set: { START: false } },
                  { at: 500, fault: { trip: true } },
                  { at: 700, expect: { MOTOR: false, LAMP_FAULT: true }, note: 'Tripped: motor off, red lamp' },
                  { at: 1000, fault: { trip: false } },
                  { at: 1200, expect: { MOTOR: false, LAMP_FAULT: false }, hold: 500, note: 'Reset: no restart' },
                ],
              },
            ],
          },
        },
      ],
    },
    {
      id: 's2.3.2',
      title: 'When the power blinks',
      cards: [
        {
          type: 'text',
          title: 'Twenty minutes without power',
          body: `A Monday morning at a water treatment plant. A storm takes out one of the incoming feeders, and the **motor control centre**, the cabinet full of contactors, goes dark. The PLC does not: like most control systems it sits on a small UPS, because nobody wants a controller that reboots with every flicker of the grid.

For twenty minutes the pumps stand still. A fitter, seeing everything stopped, starts loosening a coupling guard on pump 2. Then the feeder comes back, the contactors get their supply, and pump 2 starts by itself, with the guard half off and his hands a few centimetres away.

The program was the one you have been writing all along: a correct seal-in, Start, Stop, overload. Run it below and find out how that is possible. Start the motor, then tick **Supply dip at K1** in the fault list, wait a moment, and untick it.`,
        },
        {
          type: 'program',
          body: 'The starter with its usual seal-in. Watch the MOTOR output LED and the motor while the supply to K1 is gone, then switch to **3D** and do it again: the contactor flag falls to O while the PLC output stays lit.',
          plant: 'wiredStarter',
          src: sealMotor,
          show: ['START', 'STOP', 'AUX', 'MOTOR', 'M1'],
          faults: true,
        },
        {
          type: 'quiz',
          id: 's2.3.2.q1',
          quiz: {
            kind: 'predict',
            question: 'The same program. The motor is started, then the supply to the contactor circuit drops out from 0.5 s to 1.5 s. The PLC keeps running throughout. Predict.',
            plant: 'wiredStarter',
            src: sealMotor,
            steps: [
              { at: 0, set: { START: true }, note: 'Start' },
              { at: 200, set: { START: false }, note: 'released' },
              { at: 500, fault: { dip: true }, note: 'supply to K1 lost' },
              { at: 1500, fault: { dip: false }, note: 'supply back' },
            ],
            ask: [
              { key: 'M1', at: 1000, label: 'Motor turning at 1 s, during the dip' },
              { key: 'MOTOR', at: 1000, label: 'PLC output MOTOR at 1 s' },
              { key: 'M1', at: 2000, label: 'Motor turning at 2 s, after the dip' },
            ],
            show: ['START', 'AUX', 'MOTOR', 'M1'],
            explain: 'During the dip the contactor coil has no supply, so K1 drops out and the motor stops. But the PLC never saw anything that should stop it: Start, Stop and OL did not change, so the rung keeps holding MOTOR through its own MOTOR contact. The output stays TRUE the whole time, and the moment the supply returns, K1 pulls in again. The motor restarts with nobody pressing anything.',
          },
        },
        {
          type: 'text',
          title: 'Why the relay panel never did this',
          body: `Go back to the hard-wired starter of 2.1. Its memory was the contact K1 13-14, a contact of the contactor itself. When the coil lost its supply, the armature fell, 13-14 opened, and the memory was erased **by the same event that stopped the motor**. When the supply came back, the circuit stood open, waiting for a deliberate press on Start. The protection was free, built into the physics.

The PLC version moved the memory into a bit, and a bit lives on a different supply from the contactor. In electronics terms, you kept a state register on an always-on rail while the load it controls sits on a rail that browns out. The register has no idea the load ever lost power. This is a **supply dip** problem in the short form, a few hundred milliseconds when a big motor starts somewhere, and a power-restoration problem in the long form. Machine-safety rules (EN 60204-1, section 7.5) are blunt about it: after a supply interruption, a machine must not restart by itself. An **unexpected restart** is one of the classic ways people get hurt.

The cure follows from the diagnosis. **Make the memory depend on the real contactor again.** The feedback contact AUX is K1 13-14, wired to an input, so seal the rung with [AUX] instead of [MOTOR]:

\`\`\`ladder
[START]  [STOP]  [OL]  (MOTOR)
[AUX]  +.
\`\`\`

Now when K1 drops out for any reason, AUX goes FALSE, the seal opens, MOTOR is written FALSE, and the program has forgotten. One honest consequence: Start must now be held until K1 has pulled in and AUX has been read, about 30 ms of contactor plus one scan. A human press lasts ten times longer, so operators never notice.`,
        },
        {
          type: 'animation',
          body: 'The rung sealed by the feedback contact, through a supply dip. In this animation you play the contactor: AUX is set by hand, a scan after MOTOR, as K1 would do it.',
          anim: {
            kind: 'ladder',
            src: sealAux as { text: string },
            steps: [
              { set: { START: false, STOP: true, OL: true, AUX: false }, note: 'At rest. The seal branch is the AUX contact now, the contactor telling the PLC that it is really pulled in.' },
              { set: { START: true }, note: 'Start pressed. MOTOR is written TRUE and the output switches the K1 coil on. AUX is still FALSE: the contactor needs about 30 ms to close.', calc: 'scan n: START = TRUE → MOTOR := TRUE\nK1 coil energised, armature moving (≈ 30 ms)\nAUX still FALSE' },
              { set: { AUX: true }, note: 'K1 has pulled in, its 13-14 contact closes, and the next scan reads AUX = TRUE. Both branches now conduct.' },
              { set: { START: false }, note: 'Start released. The rung holds through AUX, so through the contactor itself, just like the relay panel.' },
              { set: { AUX: false }, rung: 0, note: 'The supply to the contactor circuit dips. K1 falls out, AUX goes FALSE, and in the same scan the rung loses its seal: MOTOR is written FALSE. The program has forgotten, together with the contactor.', calc: 'dip → K1 coil unpowered → armature falls\n13-14 opens → AUX = FALSE\nrung: START FALSE, AUX FALSE → MOTOR := FALSE' },
              { scans: 3, note: 'The supply returns. Nothing happens: MOTOR is FALSE, so the K1 coil gets no voltage even though its supply is back. The motor waits for a deliberate Start, as the safety rules require.' },
            ],
          },
        },
        {
          type: 'text',
          title: 'And when the PLC itself loses power?',
          body: `The opposite case is just as common: the whole cabinet, PLC included, loses power. When it comes back, the PLC boots, and its memory starts from zero: every bit FALSE, every number 0, every timer idle. A run latch is gone, and the motor stays off until somebody presses Start. That is the safe default, and it is why your seal-in rungs and Set coils have survived every power cut so far without causing trouble.

There is one exception, and it is deliberate. A variable declared **RETAIN** is kept in battery-backed or flash memory and comes back with its old value after a power cut. That is exactly right for some data: the number of bottles filled this shift, the total running hours of a pump that decide its next service, the recipe the operator chose. Losing those to a power cut would be a nuisance or worse.

A colleague liked the idea and declared the run latch itself RETAIN, "so the line comes back where it was". Predict what that does.`,
        },
        {
          type: 'quiz',
          id: 's2.3.2.q2',
          quiz: {
            kind: 'predict',
            question: 'RUN is declared RETAIN. The motor is started, and at 1 s the PLC loses power and reboots (the contactor and the motor lose their supply at the same moment). Predict after the reboot.',
            plant: 'wiredStarter',
            src: retainRun,
            steps: [
              { at: 0, set: { START: true }, note: 'Start' },
              { at: 200, set: { START: false }, note: 'released' },
              { at: 1000, powerCycle: true, note: 'power cut, PLC reboots' },
            ],
            ask: [
              { key: 'RUN', at: 1200, label: 'RUN after the reboot' },
              { key: 'MOTOR', at: 1200, label: 'MOTOR after the reboot' },
              { key: 'M1', at: 1500, label: 'Motor turning at 1.5 s' },
            ],
            show: ['START', 'RUN', 'MOTOR', 'M1'],
            explain: 'RUN is retentive, so it comes back TRUE after the reboot. The first scan copies it to MOTOR, the output switches on, and the motor starts as soon as there is power: an automatic restart, exactly what the water plant suffered, now caused deliberately. Keep counters, hours and recipes retentive. Never a run command.',
          },
        },
        {
          type: 'quiz',
          id: 's2.3.2.q3',
          quiz: {
            kind: 'mcq',
            question: 'Which of these variables should be declared RETAIN?',
            options: [
              'The number of batches mixed since the last cleaning',
              'The run latch of a pump',
              'The memory of a rising-edge detector on a Start button',
              'The output that opens a fill valve',
            ],
            answer: 0,
            explain: 'The batch count is information the process needs after a power cut: the cleaning interval depends on it. The run latch and the fill valve are commands, and a command must never survive a power cut by itself, or the machine restarts on its own. An edge detector memory is scan-to-scan bookkeeping with no meaning after a reboot.',
          },
        },
        {
          type: 'exercise',
          id: 's2.3.2.ex1',
          exercise: {
            task: `Fix the water plant's starter for good. It has a Run/Jog selector, and both modes must keep working:

- in **Run** (JOG off), **S1** starts the pump and it keeps running; **S0** stops it, and Stop wins
- in **Jog** (JOG on), the pump runs only while **S1** is held
- after a **supply dip** at the contactor, the pump stays off when the supply returns, until somebody presses Start again
- an overload trip stops the pump without a restart after the reset
- **LAMP_RUN** follows the feedback contact; **LAMP_FAULT** lights while the overload is tripped

You built the jog rung in 2.2.3. Keep its lesson in mind: where a parallel branch rejoins decides what it bypasses.`,
            plant: 'wiredStarter',
            starter: sealMotor,
            solution: ld()`
              // Sealed by the contactor's feedback, and not in Jog
              [START]  ---     [STOP]  [OL]  (MOTOR)
              [AUX]    [/JOG]  +.

              [AUX]  (LAMP_RUN)

              [/OL]  (LAMP_FAULT)
            `,
            hint: 'Start from the 2.2.3 jog rung and replace the MOTOR seal contact with the feedback contact AUX. The branch has two contacts, so put a wire after START to make it rejoin before STOP.',
            show: ['START', 'STOP', 'JOG', 'AUX', 'MOTOR', 'M1', 'LAMP_RUN'],
            scenarios: [
              {
                name: 'Run, stop',
                steps: [
                  { at: 0, set: { START: true } },
                  { at: 200, set: { START: false } },
                  { at: 400, expect: { MOTOR: true, M1: true, LAMP_RUN: true }, note: 'Running on the seal' },
                  { at: 600, set: { STOP: true } },
                  { at: 800, set: { STOP: false } },
                  { at: 900, expect: { MOTOR: false, M1: false }, hold: 400, note: 'Stopped' },
                ],
              },
              {
                name: 'Supply dip',
                steps: [
                  { at: 0, set: { START: true } },
                  { at: 200, set: { START: false } },
                  { at: 400, expect: { M1: true } },
                  { at: 500, fault: { dip: true } },
                  { at: 700, expect: { M1: false, MOTOR: false }, note: 'Contactor out, and the PLC has forgotten too' },
                  { at: 1200, fault: { dip: false } },
                  { at: 1300, expect: { MOTOR: false, M1: false }, hold: 700, note: 'Supply back: the pump stays off' },
                  { at: 2200, set: { START: true } },
                  { at: 2400, set: { START: false } },
                  { at: 2600, expect: { M1: true }, note: 'A deliberate Start works again' },
                ],
              },
              {
                name: 'Jog',
                steps: [
                  { at: 0, set: { JOG: true } },
                  { at: 100, set: { START: true } },
                  { at: 300, expect: { M1: true }, note: 'Jogging while Start is held' },
                  { at: 400, set: { START: false } },
                  { at: 500, expect: { MOTOR: false, M1: false }, hold: 400, note: 'Released: it stops' },
                ],
              },
              {
                name: 'Overload, no restart',
                steps: [
                  { at: 0, set: { START: true } },
                  { at: 200, set: { START: false } },
                  { at: 500, fault: { trip: true } },
                  { at: 700, expect: { MOTOR: false, LAMP_FAULT: true } },
                  { at: 1000, fault: { trip: false } },
                  { at: 1200, expect: { MOTOR: false, LAMP_FAULT: false }, hold: 500 },
                ],
              },
              {
                name: 'Stop wins in Jog',
                hidden: true,
                steps: [
                  { at: 0, set: { JOG: true, START: true, STOP: true } },
                  { at: 50, expect: { MOTOR: false }, hold: 300 },
                ],
              },
            ],
          },
        },
      ],
    },
    {
      id: 's2.3.3',
      title: 'Faults that leave a trace',
      cards: [
        {
          type: 'text',
          title: '"It just stops sometimes"',
          body: `A food plant mixes sauce in a stirred vessel. The night shift keeps writing the same note in the logbook: "mixer stopped by itself, restarted it, fine". The day shift never sees it happen, and the blue **Reset required** lamp is always dark when the maintenance team comes in.

The overload relay F2 of the agitator is set to **automatic reset**: once its bimetal strips cool down, a few minutes after a trip, it closes again by itself. The program does what it was told: the run rung contains [OL], so the motor stops on a trip, and the blue lamp is driven by [/OL]. So the lamp shines exactly as long as the bimetal is hot, and goes out by itself before anybody arrives. A thick batch overloads the motor every night, and the machine leaves no trace of it.

Try it below. Start the mixer, trip the overload, then untrip it, as the bimetal would by itself.`,
        },
        {
          type: 'program',
          body: 'The mixer as the night shift knows it. Trip **Motor overloaded**, then clear it. Where would a technician arriving in the morning see that anything happened?',
          plant: 'wiredMixer',
          src: mixerNoMemory,
          show: ['START', 'STOP', 'OL', 'RESET', 'MOTOR', 'LAMP_RESET'],
          faults: true,
        },
        {
          type: 'text',
          title: 'Fault memory',
          body: `The fix is a **fault memory**: a bit that the fault sets and that only a person clears, deliberately, once the cause is gone. You have just learned the tools:

\`\`\`ladder
[/OL]  (S FAULT)

[RESET]  [OL]  (R FAULT)

[START]  [STOP]  [/FAULT]  (MOTOR)
[MOTOR]  +.

[FAULT]  (LAMP_RESET)
\`\`\`

If you have written firmware, you have used this pattern a hundred times: it is an interrupt flag. The hardware sets the flag when the event happens, the flag stays set however briefly the event lasted, and software clears it on purpose. Three details make this one industrial-grade.

**The reset is conditional.** Pressing Reset while the overload is still tripped must not clear the memory, otherwise the lamp goes dark and lies. The [OL] contact in the reset rung means "only once the cause is gone". (An SR block, set-dominant, would give the same guarantee by its name.)

**The run rung is blocked by the memory**, [/FAULT], not just by the live signal. After a trip the mixer cannot be started until someone has pressed Reset, so somebody must at least walk to the panel and see the blue lamp.

**The fault rungs come before the run rung.** In the scan in which OL falls, the first rung sets FAULT, and the run rung, solved later in the same scan, already sees it. Put the run rung first and it acts one scan later on stale information. Rung order is part of the design, not a matter of taste.`,
        },
        {
          type: 'animation',
          body: 'The fault memory in action, through a trip, an automatic reset of the overload relay, an impatient operator, and a proper reset.',
          anim: {
            kind: 'ladder',
            src: faultMemory as { text: string },
            steps: [
              { set: { START: false, STOP: true, OL: true, RESET: false }, note: 'At rest, healthy. FAULT is FALSE, so [/FAULT] conducts in the run rung and Start would work.' },
              { set: { START: true }, scans: 2, note: 'Start pressed: the motor runs on its seal-in.' },
              { set: { START: false }, note: 'Released. Mixing.' },
              { set: { OL: false }, rung: 0, note: 'A thick batch overloads the motor and F2 trips: OL goes FALSE. The first rung sets FAULT, and in the same scan the run rung sees [/FAULT] open and drops MOTOR. The blue lamp lights.', calc: 'rung 1: OL = FALSE → FAULT := TRUE\nrung 2: RESET = FALSE → no write\nrung 3: [/FAULT] open → MOTOR := FALSE\nrung 4: LAMP_RESET := TRUE' },
              { set: { RESET: true }, rung: 1, note: 'An impatient operator presses Reset while F2 is still hot. The reset rung does not conduct, because [OL] is open: the cause is still there. FAULT stays set.', calc: 'rung 2: RESET = TRUE, OL = FALSE → no write\nFAULT stays TRUE' },
              { set: { RESET: false, OL: true }, note: 'Minutes later the bimetal cools and F2 closes by itself: OL is TRUE again. In the old program the lamp went out now. Here FAULT is still set, and the blue lamp still says "reset required".' },
              { set: { START: true }, rung: 2, note: 'Someone presses Start without reading the lamp. The run rung is blocked by [/FAULT]. Nothing happens, and they look at the panel.' },
              { set: { START: false, RESET: true }, rung: 1, note: 'Reset, with the cause gone. The reset rung conducts and FAULT is cleared. The lamp goes out. The fault has been seen, by a person, on purpose.', calc: 'rung 2: RESET = TRUE, OL = TRUE → FAULT := FALSE' },
              { set: { RESET: false, START: true }, scans: 2, note: 'Now Start works again.' },
            ],
          },
        },
        {
          type: 'quiz',
          id: 's2.3.3.q1',
          quiz: {
            kind: 'mcq',
            question: 'A colleague writes the reset rung as just [RESET] (R FAULT), without the [OL] contact, and places it after the set rung. The overload is still tripped and the operator holds Reset. What does the blue lamp do?',
            options: [
              'It goes dark while Reset is held, although the fault is still present',
              'It stays lit, because the Set rung is solved first',
              'It flashes at the scan rate',
              'It stays lit, because the overload input is FALSE',
            ],
            answer: 0,
            explain: 'Each scan the set rung writes TRUE and then the reset rung, solved later, writes FALSE. Only the end-of-scan value reaches the lamp, so it shows FALSE while Reset is held, and lights again on release. A lamp that lies while you are looking at it is worse than no lamp. Either condition the reset on the cause being gone, or make the set dominant (Set rung last, or an SR block).',
          },
        },
        {
          type: 'quiz',
          id: 's2.3.3.q2',
          quiz: {
            kind: 'predict',
            question: 'The fault-memory program on the mixer. The motor runs, the overload trips at 0.5 s and resets by itself at 1 s. At 1.3 s someone presses Start; at 1.8 s Reset; at 2.3 s Start. Predict.',
            plant: 'wiredMixer',
            src: faultMemory,
            steps: [
              { at: 0, set: { START: true } },
              { at: 200, set: { START: false } },
              { at: 500, fault: { trip: true }, note: 'overload trips' },
              { at: 1000, fault: { trip: false }, note: 'resets by itself' },
              { at: 1300, set: { START: true } },
              { at: 1500, set: { START: false } },
              { at: 1800, set: { RESET: true } },
              { at: 2000, set: { RESET: false } },
              { at: 2300, set: { START: true } },
              { at: 2500, set: { START: false } },
            ],
            ask: [
              { key: 'LAMP_RESET', at: 1200, label: 'Blue lamp at 1.2 s' },
              { key: 'MOTOR', at: 1400, label: 'MOTOR at 1.4 s, Start held' },
              { key: 'LAMP_RESET', at: 2100, label: 'Blue lamp at 2.1 s' },
              { key: 'MOTOR', at: 2700, label: 'MOTOR at 2.7 s' },
            ],
            show: ['START', 'RESET', 'OL', 'FAULT', 'MOTOR', 'LAMP_RESET'],
            explain: 'The trip sets FAULT, and it stays set after the relay resets itself, so the blue lamp is still lit at 1.2 s and the first Start is refused. Reset at 1.8 s finds OL healthy and clears FAULT. The second Start works.',
          },
        },
        {
          type: 'exercise',
          id: 's2.3.3.ex1',
          exercise: {
            task: `Give the sauce mixer a proper fault memory. The night shift must find the blue lamp lit in the morning, and the mixer must refuse to start until somebody has reset it:

- **S1** starts the agitator and it keeps running; **S2** stops it, Stop wins
- the agitator only runs while the E-stop is released (**ESTOP_OK**) and the lid is closed (**GUARD**). These two are also wired in copper in the contactor's coil circuit; the program must still respect them, so that nothing restarts when they are restored
- **two events are remembered** as a fault: an overload trip, and **the lid being opened while the agitator is running**. Opening the lid of a stopped mixer is normal and is not a fault
- while a fault is remembered, **LAMP_RESET** is lit and Start is refused
- **S3 Reset** clears the memory, but only when the overload is healthy and the lid is closed
- **LAMP_RUN** is lit while the agitator is commanded on`,
            plant: 'wiredMixer',
            starter: mixerNoMemory,
            solution: ld([{ name: 'FAULT', type: 'BOOL' }])`
              // Fault memory: an overload trip, or the lid opened while mixing
              [/OL]     ---      (S FAULT)
              [/GUARD]  [MOTOR]  +.

              // Reset only once every cause is gone
              [RESET]  [OL]  [GUARD]  (R FAULT)

              // Run: Stop, E-stop, lid, and no stored fault
              [START]  [STOP]  [ESTOP_OK]  [GUARD]  [/FAULT]  (MOTOR)
              [MOTOR]  +.

              [MOTOR]  (LAMP_RUN)

              [FAULT]  (LAMP_RESET)
            `,
            hint: 'Declare a BOOL FAULT. Its Set rung has two parallel paths: [/OL], and [/GUARD] in series with [MOTOR]. Put it above the run rung: in the scan in which the lid opens, MOTOR still holds the value of the previous scan, which is exactly the "was running" you need.',
            show: ['START', 'STOP', 'RESET', 'OL', 'GUARD', 'MOTOR', 'LAMP_RUN', 'LAMP_RESET'],
            scenarios: [
              {
                name: 'Normal start and stop',
                steps: [
                  { at: 0, set: { START: true } },
                  { at: 200, set: { START: false } },
                  { at: 400, expect: { MOTOR: true, M1: true, LAMP_RUN: true, LAMP_RESET: false } },
                  { at: 600, set: { STOP: true } },
                  { at: 800, set: { STOP: false } },
                  { at: 900, expect: { MOTOR: false, LAMP_RESET: false }, hold: 300, note: 'A normal stop is not a fault' },
                ],
              },
              {
                name: 'Overload that resets itself',
                steps: [
                  { at: 0, set: { START: true } },
                  { at: 200, set: { START: false } },
                  { at: 500, fault: { trip: true } },
                  { at: 700, expect: { MOTOR: false, LAMP_RESET: true }, note: 'Tripped: blue lamp' },
                  { at: 900, fault: { trip: false } },
                  { at: 1000, expect: { LAMP_RESET: true }, hold: 300, note: 'F2 reset itself: the memory stays' },
                  { at: 1400, set: { START: true } },
                  { at: 1500, expect: { MOTOR: false }, hold: 300, note: 'Start refused while the fault is stored' },
                  { at: 1600, set: { START: false } },
                  { at: 1900, set: { RESET: true } },
                  { at: 2100, set: { RESET: false } },
                  { at: 2200, expect: { LAMP_RESET: false }, note: 'Reset with the cause gone' },
                  { at: 2400, set: { START: true } },
                  { at: 2600, set: { START: false } },
                  { at: 2800, expect: { MOTOR: true }, note: 'Start works again' },
                ],
              },
              {
                name: 'Lid opened while mixing',
                steps: [
                  { at: 0, set: { START: true } },
                  { at: 200, set: { START: false } },
                  { at: 400, expect: { M1: true } },
                  { at: 500, set: { B1: false }, note: 'lid opened' },
                  { at: 600, expect: { MOTOR: false, M1: false, LAMP_RESET: true } },
                  { at: 900, set: { B1: true }, note: 'lid closed again' },
                  { at: 1000, expect: { MOTOR: false, LAMP_RESET: true }, hold: 400, note: 'No restart, fault remembered' },
                  { at: 1500, set: { RESET: true } },
                  { at: 1700, set: { RESET: false } },
                  { at: 1800, expect: { LAMP_RESET: false, MOTOR: false }, note: 'Reset clears the lamp and starts nothing' },
                ],
              },
              {
                name: 'Lid opened while stopped',
                steps: [
                  { at: 100, set: { B1: false } },
                  { at: 200, expect: { LAMP_RESET: false }, hold: 600, note: 'Opening a stopped mixer is normal' },
                  { at: 400, set: { B1: true } },
                  { at: 900, set: { START: true } },
                  { at: 1100, set: { START: false } },
                  { at: 1200, expect: { MOTOR: true } },
                ],
              },
              {
                name: 'Reset while still tripped',
                hidden: true,
                steps: [
                  { at: 0, fault: { trip: true } },
                  { at: 100, set: { RESET: true } },
                  { at: 200, expect: { LAMP_RESET: true }, hold: 300 },
                  { at: 600, set: { RESET: false } },
                ],
              },
              {
                name: 'E-stop while mixing',
                hidden: true,
                steps: [
                  { at: 0, set: { START: true } },
                  { at: 200, set: { START: false } },
                  { at: 400, set: { S0: true } },
                  { at: 500, expect: { MOTOR: false, M1: false } },
                  { at: 700, set: { S0: false } },
                  { at: 800, expect: { MOTOR: false, M1: false }, hold: 400 },
                ],
              },
            ],
          },
        },
      ],
    },
  ],
};
