// Glossary: terms highlighted in bold green across all lessons, with a hover definition.
// `match` lists the spellings to look for (case-insensitive, whole words). First match per card/note only.
// All-caps entries (PLC, NC) only match in capitals.

export interface GlossaryEntry {
  match: string[];
  def: string;
}

export const glossary: Record<string, GlossaryEntry> = {
  // the controller
  plc: { match: ['PLC', 'PLCs'], def: 'Programmable Logic Controller: a rugged industrial computer that reads sensors, runs a control program in a fixed cycle and switches actuators. Built to run for decades in heat, vibration and electrical noise.' },
  scanCycle: { match: ['scan cycle', 'scan cycles'], def: 'The loop a PLC repeats forever: read every input into memory, run the whole program once, write every output. One pass is one scan, typically 1–20 ms.' },
  scanTime: { match: ['scan time'], def: 'How long one scan takes. Anything shorter than a scan (a very quick pulse) can be missed entirely.' },
  processImage: { match: ['process image', 'input image', 'output image', 'image table'], def: 'The PLC’s memory copy of its I/O. Inputs are copied in at the start of the scan, outputs are copied out at the end, so the program always sees one consistent snapshot.' },
  io: { match: ['I/O'], def: 'Inputs and outputs: the wires between the PLC and the machine. Inputs bring signals in (buttons, sensors); outputs drive things (contactors, valves, lamps).' },
  digitalInput: { match: ['digital input', 'digital inputs'], def: 'An input that is either on or off. On a 24 V card, roughly 15–30 V reads as 1 and below about 5 V reads as 0.' },
  analogInput: { match: ['analog input', 'analog inputs', 'analog card'], def: 'An input that measures a range, typically 4–20 mA or 0–10 V, and converts it into a number of counts with an ADC.' },
  field: { match: ['field device', 'field devices'], def: 'Everything on the machine side of the PLC terminals: buttons, sensors, contactors, valves, motors, and the wiring to them.' },
  firmware: { match: ['firmware'], def: 'The PLC maker’s own software inside the controller: it runs the scan cycle, the communication and the diagnostics, and calls your program.' },
  watchdogPlc: { match: ['watchdog'], def: 'A timer that stops the PLC (outputs off) if a scan takes far too long, so a stuck program cannot leave the machine running blind.' },

  // electrical
  v24: { match: ['24 V DC', '24 VDC'], def: 'The standard control voltage in industry: safe to touch, robust against noise, and high enough to switch reliably over long cables.' },
  contactor: { match: ['contactor', 'contactors'], def: 'A heavy-duty relay that switches a motor’s three-phase power. Its coil is driven at 24 V by the PLC; its main contacts carry tens of amps at 400 V.' },
  relay: { match: ['relay', 'relays'], def: 'An electrically operated switch: current through the coil pulls in an armature that moves one or more contacts.' },
  coil: { match: ['coil'], def: 'In a relay or contactor, the electromagnet that moves the contacts. In ladder, an output element that writes the rung’s result to a tag.' },
  no: { match: ['NO', 'normally open'], def: 'Normally open: the contact is open at rest and closes when the button is pressed (or the relay is energised).' },
  nc: { match: ['NC', 'normally closed'], def: 'Normally closed: the contact is closed at rest and opens when actuated. Used for Stop and safety circuits, so a broken wire acts like pressing Stop.' },
  failSafe: { match: ['fail-safe', 'fail safe'], def: 'Designed so that the likely failures (a broken wire, lost power) put the machine into its safe state rather than a dangerous one.' },
  overload: { match: ['overload relay', 'thermal overload'], def: 'A device in the motor supply that heats up with the motor current and trips its contacts if the current stays too high, before the windings burn.' },
  auxContact: { match: ['auxiliary contact', 'auxiliary contacts'], def: 'A small extra contact on a contactor that moves with the main contacts. Wired to a PLC input, it confirms the contactor really pulled in.' },
  sinking: { match: ['sinking'], def: 'A sinking input takes current in from the sensor and passes it to 0 V. It pairs with PNP (sourcing) sensors, the European standard.' },
  sourcing: { match: ['sourcing'], def: 'A sourcing device pushes current out from +24 V. A PNP sensor is sourcing; a sourcing input card pairs with NPN sensors.' },
  pnp: { match: ['PNP'], def: 'A sensor whose output switches +24 V onto its signal wire when it detects something. Standard in Europe.' },
  npn: { match: ['NPN'], def: 'A sensor whose output switches its signal wire to 0 V when it detects something. Common in Asia and the US.' },
  proximity: { match: ['proximity sensor', 'proximity sensors', 'inductive sensor'], def: 'A sensor that detects an object without touching it. Inductive ones sense metal within a few millimetres; capacitive ones sense almost anything.' },
  photoEye: { match: ['photo-eye', 'photo-eyes', 'photoelectric sensor'], def: 'A light beam and a receiver: the output changes when an object breaks (or reflects) the beam.' },
  floatSwitch: { match: ['float switch', 'float switches'], def: 'A buoyant switch that tips or rises with the liquid and changes its contact at one fixed level.' },
  ma420: { match: ['4–20 mA', '4-20 mA', '4–20mA'], def: 'The classic analog signal: a current from 4 mA (0 %) to 20 mA (100 %). Current is not lost along long cables, and 0 mA means a fault, not a value.' },
  liveZero: { match: ['live zero'], def: 'Starting the range at 4 mA instead of 0 mA, so “zero process value” and “broken wire” look different.' },
  transmitter: { match: ['transmitter', 'transmitters'], def: 'A field instrument that measures a process value (level, pressure, temperature) and sends it as a standard signal such as 4–20 mA.' },
  counts: { match: ['raw counts', 'raw value'], def: 'The integer an analog card’s ADC produces. A common scale: 0–27648 counts for the nominal range.' },
  scaling: { match: ['scaling'], def: 'Converting raw counts into engineering units (%, bar, °C) with a straight-line formula.' },
  adc: { match: ['ADC'], def: 'Analog-to-digital converter: turns a voltage or current into a number.' },
  terminal: { match: ['terminal', 'terminals'], def: 'A screw or spring clamp where a field wire lands on the PLC or in the cabinet.' },
  commonTerm: { match: ['common terminal'], def: 'The shared return terminal of a group of inputs or outputs (often marked M or COM).' },

  // programming
  iec61131: { match: ['IEC 61131-3'], def: 'The international standard for PLC programming languages: Ladder (LD), Structured Text (ST), Function Block Diagram (FBD) and Sequential Function Chart (SFC).' },
  ladder: { match: ['ladder logic', 'ladder diagram', 'ladder diagrams'], def: 'A graphical PLC language drawn like relay schematics: power flows from the left rail through contacts to coils.' },
  rung: { match: ['rung', 'rungs'], def: 'One horizontal line of a ladder diagram: conditions (contacts) on the left, an action (coil) on the right.' },
  powerFlow: { match: ['power flow'], def: 'How a ladder rung is read: an imaginary current from the left rail passes each closed contact; if it reaches a coil, the coil is TRUE.' },
  st: { match: ['Structured Text'], def: 'The text language of IEC 61131-3, similar to Pascal: assignments, IF, CASE, loops, function block calls.' },
  tag: { match: ['tag', 'tags'], def: 'A named variable in the PLC, such as START or MOTOR. A tag can be bound to an I/O address or live only in memory.' },
  address: { match: ['direct address', 'direct addresses'], def: 'An IEC location such as %IX0.3 (input bit 3 of byte 0), %QX0.0 (output bit) or %IW2 (input word 2).' },
  sealIn: { match: ['seal-in', 'self-holding', 'hold-in', 'latching circuit'], def: 'A circuit where an output’s own contact keeps it on after the start signal goes away, until a stop condition breaks it.' },
  retain: { match: ['retentive', 'RETAIN'], def: 'Memory that keeps its value when the PLC loses power, such as a production counter.' },
  edge: { match: ['rising edge', 'falling edge'], def: 'The moment a signal changes from FALSE to TRUE (rising) or TRUE to FALSE (falling). Edge detection gives a one-scan pulse.' },
  forcing: { match: ['force', 'forcing', 'forced'], def: 'Overriding an I/O signal from the programming tool, regardless of the wiring or the program. Powerful for testing, dangerous on a live machine.' },
  interlock: { match: ['interlock', 'interlocks', 'interlocking'], def: 'A condition that prevents an action when it would be unsafe or damaging, e.g. a pump may not run while its tank is empty.' },
  hysteresis: { match: ['hysteresis', 'deadband'], def: 'Using two different thresholds for switching on and off, so a signal near one threshold does not make the output chatter.' },
  optocoupler: { match: ['optocoupler', 'optocouplers', 'opto-isolator'], def: 'An LED and a phototransistor in one package. The input current lights the LED; the CPU side only sees light, so field wiring faults and noise cannot reach the processor.' },
  selector: { match: ['selector switch', 'selector switches'], def: 'A rotary switch on a panel that stays where you turn it, e.g. Off/Auto. Unlike a push button it has no spring return.' },
  pilotLamp: { match: ['pilot lamp', 'pilot lamps'], def: 'A small indicator light on a control panel: green for running, red or amber for fault. It tells the operator what the machine is doing.' },
  jog: { match: ['jog', 'jogging', 'inching'], def: 'Running a motor only while a button is held, for positioning or testing. Release the button and the motor stops.' },
  estop: { match: ['emergency stop', 'E-stop'], def: 'The red mushroom-head button that stops a machine in a hazard. It is wired normally closed and, on real machines, through a safety relay, not only through the PLC.' },
  namur: { match: ['NAMUR NE 43', 'NE 43'], def: 'A process-industry recommendation for 4–20 mA signals: values below about 3.8 mA or above about 20.5 mA mean the measurement is not valid.' },
  dataType: { match: ['data type', 'data types'], def: 'What kind of value a tag holds and how many bits it uses: BOOL (1 bit), INT (16-bit signed), DINT (32-bit signed), REAL (32-bit float), TIME (a duration).' },
  startStop: { match: ['stop-dominant', 'start-dominant'], def: 'What a latching circuit does when Start and Stop are both pressed. In a stop-dominant circuit Stop wins, which is what any machine with people near it needs.' },
  // electrical drawings (Stage 2)
  circuitDiagram: { match: ['circuit diagram', 'circuit diagrams', 'schematic', 'schematics'], def: 'The drawing that shows how devices are connected electrically, in their de-energised rest state, laid out by function rather than by where the parts sit in the cabinet.' },
  powerCircuit: { match: ['power circuit', 'main circuit'], def: 'The part of a drawing that carries the energy to the load: supply, breaker, contactor main contacts, overload heaters, motor. Typically 400 V three-phase.' },
  controlCircuit: { match: ['control circuit'], def: 'The part of a drawing that decides: buttons, auxiliary contacts, coils, lamps, PLC I/O. Typically 24 V DC, separate from the power circuit.' },
  currentPath: { match: ['current path', 'current paths'], def: 'A numbered column of a circuit diagram, read from the top rail to the bottom rail. The numbers let you point at any place in the drawing: "K1 13-14 in path 2".' },
  contactMirror: { match: ['contact mirror', 'cross-reference', 'cross-references'], def: 'The small table printed under a coil listing every contact of that device and the current path where it is drawn. It is how you find all the parts of one relay spread over several pages.' },
  deviceTag: { match: ['device tag', 'device tags', 'reference designation'], def: 'The name of a device in the drawing, like -K1 or -S0: a letter for what the device does (IEC 81346) and a number. The same tag is printed on the real device in the cabinet.' },
  terminalMarking: { match: ['terminal marking', 'terminal markings', 'terminal number', 'terminal numbers'], def: 'The numbers printed at a device’s screw terminals. For auxiliary contacts the second digit gives the function (1-2 NC, 3-4 NO, 5-6 / 7-8 special) and the first digit the position.' },
  singleLine: { match: ['single-line', 'single line'], def: 'Drawing three conductors as one line with three short slashes. It keeps power circuits readable; each device then stands for three identical poles.' },
  restState: { match: ['rest state', 'de-energised', 'de-energized'], def: 'The state every drawing shows: no supply, no button pressed, no coil energised, no sensor actuated. A normally closed contact is therefore drawn closed.' },
  doubleCoil: { match: ['double coil', 'double coils'], def: 'The same output written by two coils in different rungs. Only the last rung solved in the scan decides what reaches the terminal, so the first rung silently does nothing. IDEs warn about it.' },
  feedbackContact: { match: ['feedback contact', 'contactor feedback'], def: 'An auxiliary contact of a contactor wired back to a PLC input, so the program can see what the contactor really did, not just what it was told to do.' },
  statusLed: { match: ['status LED', 'status LEDs', 'channel LED', 'channel LEDs'], def: 'The small LED beside each terminal of a PLC I/O card. On an input it shows that the terminal sees 24 V; on an output, that the PLC is switching it on. The first thing to look at when troubleshooting.' },
  discrepancy: { match: ['discrepancy'], def: 'A mismatch between what the PLC commands and what the machine reports, such as an output off while its contactor feedback says pulled in. Detecting it catches welded contacts, broken wires and stuck valves.' },
  permissive: { match: ['permissive', 'permissives'], def: 'A condition that must be true before something may start, e.g. the heater may only run while the fan runs. Drawn as a contact in series with the thing it permits.' },
};
