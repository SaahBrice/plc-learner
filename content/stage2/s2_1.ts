// Stage 2.1: Reading electrical drawings. Power vs control circuit, symbols, device tags,
// terminal numbers, current paths, the contact mirror, and tracing a circuit to find a fault.
import { dolStarter, fanHeater, symbolBoard } from '../diagrams';
import type { Substage } from '../types';

export const s2_1: Substage = {
  id: 's2.1',
  title: 'Reading electrical drawings',
  desc: 'The power circuit and the control circuit, the symbols, device tags and terminal numbers, current paths and cross-references, and how to trace a circuit to find a fault.',
  lessons: [
    // ------------------------------------------------------------------ 2.1.1
    {
      id: 's2.1.1',
      title: 'Two circuits on one drawing',
      cards: [
        {
          type: 'text',
          title: 'Three in the morning',
          body: `The phone rings at three in the morning: the sump pump at the water plant will not start and the level is rising. You have never seen this machine. In the cabinet there are two hundred wires, a row of grey modules and a dozen contactors that all look the same. What gets you home before the tank overflows is not the PLC program. It is the **circuit diagram**, the folder of drawings hanging inside the cabinet door.

A good electrician reads that drawing the way you read a schematic of an amplifier: they look at a part of it and *see* where current can go, what must be closed for a coil to pull in, and which single open contact explains the symptom. Every ladder program you will write in this stage is a translation of such a drawing, and every fault you will chase ends with a finger on one. So before we write a single rung, we learn to read.

A drawing set usually holds several documents: the **circuit diagram** (how things are connected electrically, the one we study), the terminal diagram (which wire lands on which numbered terminal), the cabinet layout (where each part physically sits) and the parts list. The circuit diagram is drawn by *function*, not by position: two contacts that sit side by side on the same relay may be drawn on different pages, because they do different jobs.`,
        },
        {
          type: 'animation',
          body: 'Here is the smallest real motor circuit, a direct-on-line starter for a 4 kW pump, split into its two halves exactly as a drawing would show it.',
          anim: {
            kind: 'schematic',
            diagram: dolStarter(),
            steps: [
              {
                hl: ['Q1', 'M1'],
                note: 'On the left is the **power circuit**: 400 V three-phase from the supply at the top, through the motor circuit breaker Q1, the main contacts of contactor K1, the heaters of overload relay F2, and into motor M1. This is where the motor current, around 8 A here and over 40 A while starting, actually flows. The three short slashes across the line mean "three conductors": this is the single-line way of drawing L1, L2 and L3 without drawing everything three times.',
              },
              {
                hl: ['K1'],
                note: 'On the right is the **control circuit**: 24 V DC between the L+ rail at the top and the M rail at the bottom. Notice that K1 appears in both. Its main contacts (1-2) sit in the power circuit, its coil (A1-A2) in current path 1 of the control circuit, and two auxiliary contacts in paths 2 and 3. One physical device, drawn in four places, each part drawn where it does its job.',
                calc: 'K1 = one contactor\n  coil A1-A2 → control path 1\n  main contacts 1-2 → power path 1\n  aux 13-14 → control path 2\n  aux 43-44 → control path 3',
              },
              {
                ops: { S1: true },
                hl: ['S1', 'K1'],
                note: 'Press S1. Current now has a complete path in control path 1: from L+ through F2’s contact 95-96, the Stop button S0, the Start button S1, into the coil of K1 and out to M. The coil pulls in its armature (about 30 ms for a contactor this size), the main contacts close, and the motor starts. The green wires are at +24 V; the moving dashes show where current actually flows.',
                calc: 'path 1: L+ → F2 95-96 (closed) → S0 11-12 (closed)\n      → S1 13-14 (pressed) → K1 A1-A2 → M\nall closed ⇒ 24 V across the coil ⇒ K1 pulls in',
              },
              {
                ops: { S1: false },
                hl: ['K1'],
                note: 'Release S1. Its contact opens, but K1’s own contact 13-14 in path 2 is wired in parallel with S1 and is now closed, because K1 has pulled in. Current takes that detour and the coil stays energised. This is the **seal-in**, the oldest memory circuit in industry: the contactor holds itself in.',
                calc: 'S1 open, but K1 13-14 closed (parallel)\n⇒ path 1 still complete ⇒ K1 stays in',
              },
              {
                trip: { F2: true },
                hl: ['F2'],
                note: 'Now the pump jams and the current climbs. F2’s heaters in the power circuit warm up until its bimetal trips. That one event changes two contacts in the control circuit: 95-96 in path 1 opens, so K1 drops out and the motor stops; 97-98 in path 4 closes, so the red fault lamp H2 lights. The power circuit *senses*, the control circuit *decides*.',
                calc: 'F2 tripped:\n  95-96 opens  → path 1 broken → K1 out → motor off\n  97-98 closes → path 4 → H2 on',
              },
              {
                trip: { F2: false },
                hl: ['K1', 'S1'],
                note: 'Reset F2. The fault lamp goes out, but the motor does not restart: when K1 dropped, its seal-in contact opened too, and nothing closes it again until someone presses Start. A machine that restarts by itself after a trip is a machine that hurts the person who is still clearing the jam.',
              },
            ],
          },
        },
        {
          type: 'text',
          title: 'Why two circuits?',
          body: `You already know this pattern from electronics. A microcontroller pin cannot drive a 2 A solenoid, so you put a MOSFET in between: a tiny gate signal on one side, the heavy drain current on the other, and the two only meet inside the transistor. A contactor is the same idea at industrial scale. Its coil takes about 3 W at 24 V; its main contacts switch 400 V at tens of amps, with an arc-quenching chamber that a push button could never contain.

Keeping the circuits apart has three more reasons. **Safety**: everything an operator touches (buttons, selector switches) runs at 24 V, which cannot hurt anyone. **Distance**: the push button may be 50 m away on the machine, and a thin control cable is cheap while a 400 V motor cable is not. **Logic**: the decisions live entirely in the control circuit, so changing *how* the machine behaves never touches the dangerous wiring.

When a PLC arrives, it takes over exactly the logic part of the control circuit: the buttons go to its inputs, the coils hang on its outputs, and the series and parallel contacts become rungs. The power circuit does not change at all. That is why reading the control circuit and writing ladder are, in the end, one skill.`,
        },
        {
          type: 'quiz',
          id: 's2.1.1.q1',
          quiz: {
            kind: 'mcq',
            question: 'Which current flows through the heaters of overload relay F2?',
            options: ['The 24 V current of K1’s coil', 'The motor current, in all three phases', 'Only the current of the fault lamp H2', 'No current: F2 only measures temperature'],
            answer: 1,
            explain: 'F2’s heaters sit in the power circuit, in series with the motor. Too much motor current for too long heats them until the bimetal trips. Only F2’s auxiliary contacts (95-96, 97-98) are in the control circuit.',
          },
        },
        {
          type: 'schematic',
          body: 'Now operate it yourself. **Hold** S1 with the mouse (it is a push button: it only conducts while pressed), let go, then press S0. Click F2’s contact to trip and reset the overload. Try pressing S1 while F2 is tripped, and predict what you will see before you do it. The *welded* checkbox simulates a contactor whose main contacts have welded shut, a real and dangerous failure; try Stop with it ticked.',
          diagram: dolStarter(),
          faults: true,
        },
        {
          type: 'quiz',
          id: 's2.1.1.q2',
          quiz: {
            kind: 'pick',
            question: 'Click the part of K1 that carries the motor current.',
            diagram: dolStarter(),
            answer: ['K1main'],
            explain: 'The main contacts of K1 (1-2, drawn once for three poles) sit in the power circuit, in series with the motor. The coil and the auxiliary contacts only carry small control currents.',
          },
        },
        {
          type: 'quiz',
          id: 's2.1.1.q3',
          quiz: {
            kind: 'pick',
            question: 'The motor runs and S1 has been released. Click the contact that is carrying the coil current *instead of* S1.',
            diagram: dolStarter(),
            sheets: ['ctl'],
            state: [{ ops: { S1: true } }, { ops: { S1: false } }],
            answer: ['K1hold'],
            explain: 'K1 13-14 in path 2 is wired in parallel with S1. Once K1 has pulled in it closes, and when S1 opens the current simply takes this detour: the seal-in. Follow the moving dashes through path 2.',
          },
        },
        {
          type: 'quiz',
          id: 's2.1.1.q4',
          quiz: {
            kind: 'mcq',
            question: 'This starter gets a PLC. Which part of the drawing does the PLC replace?',
            options: [
              'The power circuit: Q1, K1’s main contacts, F2’s heaters',
              'The logic of the control circuit: how S0, S1, F2 95-96 and K1 13-14 combine to drive the coil',
              'Both circuits: a PLC output can drive the motor directly',
              'Neither: a PLC is added beside the relays and changes nothing',
            ],
            answer: 1,
            explain: 'S0, S1 and F2 95-96 become PLC inputs, the K1 coil hangs on a PLC output, and the series/parallel wiring between them becomes a rung. The power circuit stays exactly as drawn: a PLC output switches about 0.5 A at 24 V, never a motor.',
          },
        },
      ],
    },

    // ------------------------------------------------------------------ 2.1.2
    {
      id: 's2.1.2',
      title: 'The symbols, by operating them',
      cards: [
        {
          type: 'schematic',
          body: 'Play before you read. Each current path below holds one kind of switching device and a lamp. **Hold** S1 and S2, **click** S3, B1, S4 and F2 to change them. Watch two things: which lamps are lit before you touch anything, and how each symbol moves when you operate it.',
          diagram: symbolBoard(),
        },
        {
          type: 'text',
          title: 'The rest-state rule',
          body: `Did you notice that H2, H5 and H6 were lit before you touched anything? That is the single most important rule of reading a drawing: **every device is drawn in its rest state**. No supply, no button pressed, no coil energised, no machine part touching a limit switch, no overload tripped.

So a **normally open** contact is drawn open: its blade leans away to the left, a gap above it. A **normally closed** contact is drawn closed: its blade leans right and rests on a small tab. When you see a lamp fed through a closed-looking contact, the drawing is telling you "this conducts until something acts on it".

This is the same convention as a component symbol in a datasheet. A relay symbol in your electronics schematics also shows its contacts unenergised; the drawing describes the *device*, not a moment in time. The moment in time is what you build in your head (or what this app shows in green) as you trace the circuit.`,
        },
        {
          type: 'animation',
          body: 'Now the same board, one actuator at a time, with what each symbol tells you.',
          anim: {
            kind: 'schematic',
            diagram: symbolBoard(),
            steps: [
              {
                hl: ['S1', 'S2'],
                note: 'S1 and S2 are push buttons: the bracket on the left of each contact is the symbol for "operated by pushing", and the dashed line is the **mechanical link** from the actuator to the contact blade. S1 is normally open (13-14), S2 normally closed (11-12). At rest H1 is dark and H2 is lit.',
              },
              {
                ops: { S1: true, S2: true },
                hl: ['S1', 'S2'],
                note: 'Both pressed: S1’s blade swings onto its contact and H1 lights; S2’s blade leaves its tab and H2 goes dark. Release them and both spring back: a push button only holds its new position while your finger is on it.',
                calc: 'S1 (NO): pressed → closed → H1 on\nS2 (NC): pressed → open   → H2 off',
              },
              {
                ops: { S1: false, S2: false, S3: true },
                hl: ['S3'],
                note: 'S3 is a selector switch: the hook-shaped actuator means "operated by turning". Unlike a push button it stays where you leave it, which is why selectors are used for modes (Hand/Off/Auto, Local/Remote) and push buttons for commands (Start, Stop).',
              },
              {
                ops: { B1: true },
                hl: ['B1'],
                note: 'B1 is a position switch (a limit switch): the triangle stands for a roller or plunger that the *machine* presses, for example a door closing or a carriage reaching its end. Same contact, different "who acts on it". The letter B (sensor) instead of S (operator) says it too.',
              },
              {
                ops: { S4: true },
                hl: ['S4'],
                note: 'S4 is the emergency stop: the half-disc is the mushroom head. Pressed, it opens its NC contact and **latches**: it stays pressed when you let go, and only twisting or pulling the head releases it. An E-stop that sprang back would restart the machine the moment the panicked operator took their hand away.',
              },
              {
                trip: { F2: true },
                hl: ['F2'],
                note: 'F2 is the auxiliary contact of a thermal overload relay: the small box with a square wave is the thermal (bimetal) actuator. It opens 95-96 when the motor has drawn too much current for too long. Nothing a person does opens it; the motor’s own current does.',
                calc: 'actuator symbol → who operates the contact\n  ]  push      ⌐  turn      ▷  machine\n  ◖  mushroom (E-stop)      ⊓  thermal',
              },
            ],
          },
        },
        {
          type: 'quiz',
          id: 's2.1.2.q1',
          quiz: {
            kind: 'pick',
            question: 'Click the **normally closed push button**.',
            diagram: symbolBoard(),
            answer: ['S2'],
            explain: 'S2 has the push-button bracket and its blade rests on the NC tab: closed at rest, open while pressed. S4 is also NC and push-operated, but it is an E-stop (mushroom head, latching).',
          },
        },
        {
          type: 'quiz',
          id: 's2.1.2.q2',
          quiz: {
            kind: 'pick',
            question: 'Click the contact that is operated by the **machine itself**, not by a person.',
            diagram: symbolBoard(),
            answer: ['B1'],
            explain: 'B1’s triangle is a roller or plunger: a moving part of the machine presses it. Its tag starts with B (a sensor) rather than S (a manual switch). The thermal contact F2 is also not operated by a person, but by the motor’s current, not by a moving part.',
          },
        },
        {
          type: 'quiz',
          id: 's2.1.2.q3',
          quiz: {
            kind: 'mcq',
            question: 'Nobody touches anything and lamp H6 is lit. What does that tell you about F2’s contact?',
            options: [
              'It is a normally open contact that is stuck closed',
              'It is a normally closed contact in its rest state: closed until the overload trips',
              'The lamp is wired wrongly: lamps should be dark at rest',
              'The overload has tripped',
            ],
            answer: 1,
            explain: 'Drawings show everything at rest. 95-96 is normally closed, so it conducts until F2 trips. A lit lamp at rest is perfectly normal for anything fed through an NC contact.',
          },
        },
        {
          type: 'text',
          title: 'Coils, lamps and the rest',
          body: `The other half of the alphabet is the things that *use* current. A **coil** is a rectangle with its terminals A1 (top) and A2 (bottom); the rectangle belongs to a relay or contactor, and the device tag tells you which one. A timer relay’s coil has an extra box beside it with a cross, meaning "time-delayed". A **lamp** is a circle with a cross, terminals X1 and X2. A **fuse** is a narrow rectangle with the conductor running through it.

In the power circuit you met the three-pole symbols: the circuit breaker (a contact with a cross at its fixed end), the contactor main contacts, the overload heaters (a rectangle with a stepped conductor, the bimetal), and the motor, a circle with M and 3~ for three-phase.

Here is a habit worth building now: whenever you see a symbol, say what operates it and what it operates. "S1: pushed by a person, closes the coil path of K1." "K1 13-14: operated by K1’s coil, closes in parallel with S1." Once that becomes automatic, a drawing stops being a picture and becomes a machine you can run in your head.`,
        },
        {
          type: 'quiz',
          id: 's2.1.2.q4',
          quiz: {
            kind: 'mcq',
            question: 'An operator hits the E-stop S4 and lets go of it. What happens to H5?',
            options: ['It lights again as soon as the button is released', 'It stays dark: the E-stop latches until it is twisted or pulled out', 'It flashes', 'It stays dark only while the button is held'],
            answer: 1,
            explain: 'An emergency stop latches in the pressed position. Releasing it is a deliberate second action, so the circuit cannot come back on by itself.',
          },
        },
        {
          type: 'quiz',
          id: 's2.1.2.q5',
          quiz: {
            kind: 'fill',
            question: 'Complete the two rules.',
            template: 'Drawings show every device in its ___ state. The dashed line between an actuator and a contact blade is a ___ link.',
            answers: ['rest|de-energised|de-energized|unactuated|normal', 'mechanical'],
            explain: 'Rest state: nothing pressed, nothing energised. The dashed line means the actuator moves the blade mechanically: no electrical connection runs along it.',
          },
        },
      ],
    },

    // ------------------------------------------------------------------ 2.1.3
    {
      id: 's2.1.3',
      title: 'Device tags and terminal numbers',
      cards: [
        {
          type: 'quiz',
          id: 's2.1.3.q0',
          quiz: {
            kind: 'mcq',
            question: 'Guess before you read. A contactor has an auxiliary contact whose screw terminals are marked **21** and **22**. What kind of contact is it?',
            options: ['Normally open', 'Normally closed', 'The coil', 'A main power contact'],
            answer: 1,
            explain: 'The second digit gives the function: 1-2 means normally closed, 3-4 normally open. The first digit (2) only says it is the second contact on the device. The next card explains the whole scheme.',
          },
        },
        {
          type: 'text',
          title: 'Device tags: what the letter says',
          body: `Every device has a **device tag**, printed on the drawing *and* on a label on the real part, so you can walk from paper to cabinet. The leading minus sign means "this is a product" (an equals sign would name a plant section, a plus sign a location). The letter says what the device does, following IEC 81346:

- **-S** a manual switch: push buttons, selectors, E-stops
- **-B** a sensor: limit switches, proximity sensors, pressure switches, transmitters
- **-K** a relay or contactor that processes a signal (many drawings still use K for motor contactors too)
- **-Q** something that switches power: circuit breakers, and in newer drawings motor contactors
- **-F** a protective device: fuses, overload relays
- **-M** a motor, **-H** or **-P** a lamp or indicator, **-X** a terminal strip

The number after the letter just counts. On big plants you will also see the page and column in the tag, like -K1 on page 3, path 4. Do not worry if a drawing in the wild uses older letters: the legend page at the front of every drawing set says which convention it follows.`,
        },
        {
          type: 'text',
          title: 'Terminal numbers: two digits that tell you everything',
          body: `The numbers at a contact’s terminals are not arbitrary. For **auxiliary contacts** (the small control contacts) the scheme of EN 50005 / EN 50012 uses two digits:

- the **second digit** is the function: **1-2** normally closed, **3-4** normally open, **5-6** a special normally closed contact (timed, or the overload’s 95-96), **7-8** a special normally open contact (timed, or 97-98)
- the **first digit** is the position on the device: 1 for the first contact, 2 for the second, and so on

So **13-14** is "contact 1, normally open", **21-22** "contact 2, normally closed", **43-44** "contact 4, normally open". The overload relay uses 9 as its position: **95-96** opens on overload, **97-98** closes.

**Main contacts** are numbered by pole: 1-2, 3-4, 5-6, often written 1/L1–2/T1 (line side odd, motor side even). **Coils** are A1 and A2, **lamps** X1 and X2. With this you can stand in front of a contactor you have never seen and know, from the stamped numbers alone, which screws are the NC contact you are looking for.`,
        },
        {
          type: 'animation',
          body: 'Let us read the numbers on the starter drawing, one contact at a time.',
          anim: {
            kind: 'schematic',
            diagram: dolStarter(),
            sheets: ['ctl'],
            steps: [
              { hl: ['S0'], note: 'S0, the Stop button: terminals 11-12. First digit 1 (its first contact), second digit 1-2: normally closed. A Stop button is always NC, so that a broken wire acts like pressing Stop.', calc: '11-12 → position 1, function 1-2 = NC' },
              { hl: ['S1'], note: 'S1, the Start button: 13-14. Position 1, function 3-4: normally open.', calc: '13-14 → position 1, function 3-4 = NO' },
              { hl: ['K1'], note: 'K1 appears three times in this sheet: its coil A1-A2 in path 1, contact 13-14 (the first auxiliary, NO) in path 2 for the seal-in, and 43-44 (the fourth auxiliary, NO) in path 3 for the run lamp. Positions 2 and 3 exist too, probably 21-22 and 31-32 NC contacts that this drawing does not use.', calc: 'A1-A2 → coil\n13-14 → position 1, NO\n43-44 → position 4, NO' },
              { hl: ['F2'], note: 'F2, the overload relay, uses the special digits: 95-96 is its normally closed contact (opens on overload), 97-98 its normally open contact (closes on overload).', calc: '95-96 → special NC\n97-98 → special NO' },
              { hl: ['H1', 'H2'], note: 'The lamps H1 and H2 have terminals X1 and X2. Now every number on the drawing has a meaning, and every one of them is also stamped on the real device.' },
            ],
          },
        },
        {
          type: 'quiz',
          id: 's2.1.3.q1',
          quiz: {
            kind: 'fill',
            question: 'Read the terminal number 31-32.',
            template: 'Contact 31-32 is contact number ___ on its device, and it is normally ___.',
            answers: ['3|three|third', 'closed|nc'],
            explain: 'First digit 3: the third contact. Second digits 1-2: normally closed.',
          },
        },
        {
          type: 'quiz',
          id: 's2.1.3.q2',
          quiz: {
            kind: 'pick',
            question: 'Click the contact numbered **43-44**.',
            diagram: dolStarter(),
            sheets: ['ctl'],
            answer: ['K1run'],
            explain: 'K1 43-44 in path 3: the fourth auxiliary contact of K1, normally open. It switches the run lamp H1.',
          },
        },
        {
          type: 'quiz',
          id: 's2.1.3.q3',
          quiz: {
            kind: 'mcq',
            question: 'You want a red lamp to light when the overload trips. Which terminals of the overload relay do you use?',
            options: ['95-96', '97-98', 'A1-A2', '13-14'],
            answer: 1,
            explain: '97-98 is the overload’s special normally open contact: it closes when F2 trips. 95-96 opens on a trip; it goes in series with the contactor coil to stop the motor.',
          },
        },
        {
          type: 'quiz',
          id: 's2.1.3.q4',
          quiz: {
            kind: 'mcq',
            question: 'On a drawing you find **-B3** wired to a PLC input. What is it most likely to be?',
            options: ['A push button', 'A sensor such as a limit switch or proximity sensor', 'A contactor', 'A fuse'],
            answer: 1,
            explain: 'B is the letter for sensing devices: limit switches, proximity sensors, pressure switches, transmitters. A push button would be -S, a contactor -K or -Q, a fuse -F.',
          },
        },
        {
          type: 'quiz',
          id: 's2.1.3.q5',
          quiz: {
            kind: 'mcq',
            question: 'An electrician needs a spare normally closed contact on K1. The device has contacts 13-14, 21-22, 31-32 and 43-44, and only 13-14 and 43-44 are used. Which can they use?',
            options: ['13-14', '21-22 or 31-32', '43-44', 'None: contactors have no NC contacts'],
            answer: 1,
            explain: 'Function digits 1-2 mean normally closed, so 21-22 and 31-32 are the NC contacts. Both are free.',
          },
        },
      ],
    },

    // ------------------------------------------------------------------ 2.1.4
    {
      id: 's2.1.4',
      title: 'Current paths and the contact mirror',
      cards: [
        {
          type: 'text',
          title: 'Where is the other half of K1?',
          body: `A new technician is asked why the heater of a drying oven will not switch on. They find the heater contactor K2 in the drawing, see a contact labelled K1 in its path, and start searching for "the K1 coil". On a 40-page drawing set, that search can take half an hour.

Two things make it take ten seconds. First, the **current paths** are numbered along the top edge of every sheet, so any point of the drawing has an address: "K1 43-44, path 3". Second, under every coil sits its **contact mirror**, a small cross-reference table listing every contact of that device and the path where it is drawn. Normally open contacts are listed on the left, normally closed on the right. If a contact lives on another sheet, the entry carries the sheet as well (on these drawings "P1" means power circuit, path 1; on real drawings you will see forms like 3.4 or /12.5, meaning page and column).

Read in the other direction it works too: next to a contact, big drawing sets print the path of its coil. With the two together you can jump around a drawing set like following links in a datasheet.`,
        },
        {
          type: 'animation',
          body: 'A drying oven: fan K1 and heater K2. The heater must never run without the fan, or it would overheat. Follow the cross-references.',
          anim: {
            kind: 'schematic',
            diagram: fanHeater(),
            steps: [
              {
                hl: ['K1'],
                note: 'Look under K1’s coil in path 1. Its mirror lists 13-14 in path 2 and 43-44 in path 3, both normally open (left column). So K1 does two jobs besides being the fan contactor: it holds itself in (path 2) and it appears in the heater’s path (path 3).',
                calc: 'mirror under K1:\n  NO 13-14 → path 2 (seal-in)\n  NO 43-44 → path 3 (heater permissive)',
              },
              {
                ops: { S2: true },
                hl: ['S2', 'K1'],
                note: 'Turn the heater selector S2 on. Nothing happens: path 3 is broken at K1 43-44, which is open because the fan is not running. A contact of one device placed in the path of another is called a **permissive**: "the heater may run only if the fan runs".',
              },
              {
                ops: { S1: true },
                hl: ['S1', 'K1'],
                note: 'Press the fan’s Start button S1. K1 pulls in, and three of its contacts change at once: the main contacts start the fan, 13-14 seals it in, and 43-44 closes the heater path. K2 pulls in too.',
              },
              {
                ops: { S1: false },
                hl: ['K2', 'H1'],
                note: 'Under K2’s coil (path 3) the mirror lists 13-14 in path 4: that contact lights the "heater on" lamp H1. Each mirror tells you where to look next.',
                calc: 'mirror under K2:\n  NO 13-14 → path 4 (lamp H1)',
              },
              {
                ops: { S0: true },
                hl: ['S0', 'K1', 'K2'],
                note: 'Press Stop S0. K1 drops, so K1 43-44 opens, so K2 drops and the heater goes off even though S2 is still on. The permissive does its job: the fan can never stop and leave a hot heater behind.',
              },
            ],
          },
        },
        {
          type: 'schematic',
          body: 'Run the oven yourself. Try to make the heater run without the fan; you will not manage it. Then tick *K1 welded* and see what a welded contact does to that protection.',
          diagram: fanHeater(),
          faults: true,
        },
        {
          type: 'quiz',
          id: 's2.1.4.q1',
          quiz: {
            kind: 'pick',
            question: 'K1’s contact mirror lists 43-44 in path 3. Click that contact.',
            diagram: fanHeater(),
            answer: ['K1perm'],
            explain: 'K1 43-44 sits at the top of path 3, in series with the heater selector S2 and K2’s coil.',
          },
        },
        {
          type: 'quiz',
          id: 's2.1.4.q2',
          quiz: {
            kind: 'pick',
            question: 'The heater selector is on, yet the heater is off. Click the open contact that is stopping it.',
            diagram: fanHeater(),
            state: { ops: { S2: true } },
            answer: ['K1perm'],
            explain: 'The fan has not been started, so K1 43-44 is open and path 3 is broken. Start the fan first.',
          },
        },
        {
          type: 'quiz',
          id: 's2.1.4.q3',
          quiz: {
            kind: 'mcq',
            question: 'Why do some contact mirrors list entries on the right-hand side of the line?',
            options: ['Those contacts are on another page', 'Those are the normally closed contacts of the device', 'Those contacts are broken', 'Those are the main contacts'],
            answer: 1,
            explain: 'By convention the left column lists normally open contacts and the right column normally closed ones. In this drawing all of K1’s used contacts are NO, so the right side is empty.',
          },
        },
        {
          type: 'quiz',
          id: 's2.1.4.q4',
          quiz: {
            kind: 'fill',
            question: 'Read a mirror entry.',
            template: 'Under the coil of K2 the mirror says "13-14 4". So contact ___ of K2 is normally open and drawn in current path ___.',
            answers: ['13-14|1314|13 14', '4|four'],
            explain: '13-14 is K2’s first auxiliary contact, normally open, and the 4 is the current path where it is drawn: it switches lamp H1.',
          },
        },
        {
          type: 'quiz',
          id: 's2.1.4.q5',
          quiz: {
            kind: 'mcq',
            question: 'The fan is stopped with S0 while the heater runs. What happens to the heater, and why?',
            options: [
              'It keeps running until S2 is turned off',
              'It stops, because K1 43-44 in its path opens when K1 drops',
              'It stops, because S0 is in series with K2’s coil',
              'It stops after a delay',
            ],
            answer: 1,
            explain: 'S0 is only in path 1. It stops K1, and K1’s contact 43-44, the permissive in path 3, opens and breaks the heater path.',
          },
        },
      ],
    },

    // ------------------------------------------------------------------ 2.1.5
    {
      id: 's2.1.5',
      title: 'Tracing a circuit to find a fault',
      cards: [
        {
          type: 'text',
          title: 'The fault-finder’s method',
          body: `Back to the sump pump at three in the morning. The operator says "I press Start and nothing happens". Here is the method that works on every relay circuit, and later on every PLC input.

**Start from the thing that does not work** (K1 does not pull in) and find its coil on the drawing. **Walk its current path from L+ to M** and write down every element in order: F2 95-96, S0 11-12, S1 13-14, K1 A1-A2. **Ask of each one: should it be closed right now?** With Start pressed, all of them should be. **Measure** to find the one that is not: put the black probe of your meter on M and touch the red probe to each terminal down the path. You read 24 V until you pass the open element, then 0 V. The open element is between the last 24 V and the first 0 V.

This is just a voltage divider in your head: with an open contact in a series chain, the whole supply appears across that contact and every node after it sits at M potential. In this app, the green wires are exactly the nodes where your red probe would read 24 V.`,
        },
        {
          type: 'animation',
          body: 'The starter will not start. Follow the measurements.',
          anim: {
            kind: 'schematic',
            diagram: dolStarter(),
            sheets: ['ctl'],
            steps: [
              {
                trip: { F2: true },
                ops: { S1: true },
                hl: ['S1', 'K1'],
                note: 'The operator holds Start, but K1 stays out. First observation, before touching a meter: the red lamp H2 is lit. Path 4 tells you what that means: F2 97-98 is closed, so the overload has tripped. The drawing already gave the answer; let us still prove it with the meter.',
              },
              {
                hl: ['F2'],
                note: 'Black probe on M. Red probe on F2 terminal 95: 24 V. Red probe on terminal 96: 0 V. The supply stops at F2 95-96, so that contact is open. Everything below it (S0, S1, the coil) is at 0 V no matter what state it is in.',
                calc: 'measured to M:\n  95 → 24 V\n  96 →  0 V\n⇒ F2 95-96 is open',
              },
              {
                trip: { F2: false },
                hl: ['F2', 'K1'],
                note: 'Why did it trip? That is the real question, because resetting an overload without finding the cause just trips it again (or worse, someone bypasses it). Here the pump was jammed by a rag. After clearing it, reset F2: S1 is still held, so K1 pulls in and the motor starts.',
              },
              {
                ops: { S1: false },
                hl: ['K1'],
                note: 'Release Start and the seal-in holds. A full repair report reads like the trace you just did: symptom, path, measurement, cause, fix. "K1 would not pull in; F2 95-96 open (24 V at 95, 0 V at 96); overload tripped by a jammed impeller; cleared, reset, tested."',
              },
            ],
          },
        },
        {
          type: 'quiz',
          id: 's2.1.5.q1',
          quiz: {
            kind: 'pick',
            question: 'Start is held, but K1 stays out. Click the open element in K1’s path.',
            diagram: dolStarter(),
            sheets: ['ctl'],
            state: { ops: { S1: true }, trip: { F2: true } },
            answer: ['F2nc'],
            explain: 'The green (24 V) part of path 1 ends at F2 95-96. The overload has tripped, which H2 confirms through 97-98 in path 4.',
          },
        },
        {
          type: 'quiz',
          id: 's2.1.5.q2',
          quiz: {
            kind: 'pick',
            question: 'The operator holds Stop, yet the motor keeps running. The coil of K1 is not energised. Click the element at fault.',
            diagram: dolStarter(),
            state: { ops: { S0: true }, weld: { K1: true } },
            answer: ['K1main'],
            explain: 'The coil is dead, so the control circuit is doing its job. The motor still runs because K1’s main contacts have welded shut in the power circuit. Only Q1 can now stop the motor; the contactor must be replaced. This is exactly why safety functions do not rely on one contactor alone, which you will meet in 2.8.',
          },
        },
        {
          type: 'quiz',
          id: 's2.1.5.q3',
          quiz: {
            kind: 'order',
            question: 'Put the events in order, from pressing Start to a running, sealed-in motor.',
            lines: ['S1 13-14 closes', 'The coil K1 A1-A2 gets 24 V', 'K1’s armature pulls in (about 30 ms)', 'The main contacts close and the motor starts; 13-14 and 43-44 close too', 'S1 is released, and current now flows through K1 13-14'],
            explain: 'The coil is energised first, the armature needs a few tens of milliseconds to move, and only then do all of K1’s contacts change together. The seal-in can only take over after that.',
          },
        },
        {
          type: 'quiz',
          id: 's2.1.5.q4',
          quiz: {
            kind: 'mcq',
            question: 'Nobody touches S0. With your meter to M you read 24 V on S0 terminal 11 and 0 V on terminal 12. What is wrong?',
            options: ['Nothing: that is normal for a Stop button', 'S0’s contact (or its wiring) is open although it should be closed at rest', 'The coil of K1 is burnt', 'The overload has tripped'],
            answer: 1,
            explain: 'S0 is normally closed, so at rest both terminals should read 24 V. 24 V in and 0 V out means the contact itself is open: a broken contact block, a loose wire, or a button stuck pressed. F2 cannot be the cause, because 24 V arrives at terminal 11 after it.',
          },
        },
        {
          type: 'schematic',
          body: 'Free practice: create faults and trace them. Trip F2, weld K1, hold buttons in odd combinations, and before each click say aloud what you expect the green wires and the lamps to do. When the drawing surprises you, find the contact that explains it.',
          diagram: dolStarter(),
          faults: true,
        },
        {
          type: 'tip',
          body: 'The four reading habits: (1) everything is drawn at rest; (2) say who operates each contact and what it operates; (3) use the contact mirror to jump from a coil to its contacts; (4) to find a fault, walk the dead coil’s path from L+ and look for where the 24 V stops.',
        },
      ],
    },
  ],
};
