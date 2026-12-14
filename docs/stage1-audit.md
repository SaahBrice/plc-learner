# Stage 1 cold read at 301aa49

The reader knows electronics, C and a bench relay. Each row gives the local prerequisites for one card, including the displayed program, animation or solution. **Gap** means at least one prerequisite lacks an earlier explanation. **Ready** means earlier explanations or the reader’s background cover the immediate task. It does not erase gaps upstream. A label or glossary entry alone does not count as teaching.

Card numbers match the zero-based lesson URL. This is a baseline audit. The rebuilt sequence needs its own ledger with exact introduction cards before authoring.

## s1.1.1 Why factories do not run on Arduinos

| Card | Format | Prior teaching | Reader needs and evidence |
|---:|---|---|---|
| 0 | text | Gap | Relay cabinets, contactors, coils, ladder and schematics appear in the opening story. |
| 1 | text | Gap | A C loop is familiar. ST comments, TRUE, WHILE and DO are new. |
| 2 | mcq | Ready | The PLC rationale is covered in cards 0–1. |
| 3 | scan | Gap | The motor example needs Start and healthy Stop, ST assignment and AND before introducing the image. |
| 4 | text | Ready | A GPIO read and the snapshot from card 3 support the explanation. |
| 5 | schematic | Gap | Needs drawing conventions, rails, S0/S1, A1, K1, F2, Q1, M1, H1/H2, terminal pairs and I/O addresses. |
| 6 | program | Gap | Needs jog versus latch, K1 movement, scan controls and ST. |
| 7 | predict | Gap | Needs a time axis, AUX feedback, pull-in delay and a distinction between command and motion. |
| 8 | text | Gap | ST arrives after four uses. Device tags, overload action and healthy polarity still lack a physical reference. |
| 9 | exercise | Gap | Needs contact feedback, overload state, editor controls and a way to interpret scenario traces. |

## s1.1.2 The scan cycle up close

| Card | Format | Prior teaching | Reader needs and evidence |
|---:|---|---|---|
| 0 | predict | Gap | Assignment is now sketched. Predicting the result needs prior-scan state and a time axis. |
| 1 | text | Ready | The preceding prediction and the C statement order support the explanation. |
| 2 | scan | Ready | Card 1 explains why the first line sees the old value. |
| 3 | scan | Gap | The output snapshot is familiar. S1/S2 selectors and H1 lamp labels have no introduction. |
| 4 | mcq | Gap | The final write is covered. The panel names are still unexplained. |
| 5 | text | Gap | The scan is familiar. CPU and operator display (HMI) need a cabinet view. |
| 6 | timing | Gap | Needs a photo-eye, timing lanes, pulse width and sample markers. |
| 7 | mcq | Gap | Needs the difference between a pulse and the gap between samples from the preceding unreadable trace. |
| 8 | scan | Gap | Needs a conveyor eye, WHILE, END_WHILE, IF and conditional execution. |
| 9 | order | Ready | The scan phases and housekeeping have been covered. |
| 10 | program | Gap | Needs selector operation, lamp labels and how Step advances the panel. |
| 11 | text | Gap | Needs a pilot lamp close-up and a failed indication before the lamp-test design. |
| 12 | exercise | Gap | Needs panel mapping, healthy PB3, grouping and a first guided test run. |

## s1.2.1 The 24 V world

| Card | Format | Prior teaching | Reader needs and evidence |
|---:|---|---|---|
| 0 | text | Gap | Names buttons, selectors, proximity sensors, photo-eyes, floats and contactors before showing each one. |
| 1 | text | Gap | Comparator knowledge transfers. The learner needs a terminal, input card and channel light to locate the thresholds. |
| 2 | mcq | Gap | Thresholds are covered. Introduce the drive as the nearby noise source. |
| 3 | timing | Gap | Needs %IX0.0, time lanes, guide lines and the difference between voltage and a bit. |
| 4 | timing | Gap | Needs a moving contact, bounce and a way to read a delayed transition. |
| 5 | text | Gap | Needs coil and armature travel, main versus auxiliary poles and the load path. |
| 6 | program | Gap | Needs starter controls, healthy OL, a time cursor and feedback delay. |
| 7 | predict | Gap | Needs a physical feedback path and the order of sampling versus contact motion. |
| 8 | timing | Gap | Needs F2, the bimetal trip, 95–96 and separate current and heat scales. |

## s1.2.2 Why Stop is wired normally closed

| Card | Format | Prior teaching | Reader needs and evidence |
|---:|---|---|---|
| 0 | text | Gap | Needs the push-button block at rest and pressed before the wire-break story. |
| 1 | text | Gap | Needs the normally closed block, healthy current and overload trip contact. |
| 2 | schematic | Gap | Needs schematic rails, switch tags, PLC channels and address notation. |
| 3 | program | Gap | Needs seal-in, feedback from the previous scan and the shared Stop path. |
| 4 | predict | Gap | Needs the seal-in circuit, fault switch and prediction timeline. |
| 5 | mcq | Gap | Needs the float orientation and inlet valve action. |
| 6 | fill | Ready | Card 1 explains the healthy and pressed values. |
| 7 | schematic | Gap | Needs the starter drawing, coil terminals, F2 contacts and motor supply path. |
| 8 | caution | Gap | Needs a latching mushroom, deliberate release and a separate safety circuit. |
| 9 | exercise | Gap | Needs the hold branch, real feedback, wire breaks and fault reset. |

## s1.2.3 PNP, NPN, sinking and sourcing

| Card | Format | Prior teaching | Reader needs and evidence |
|---:|---|---|---|
| 0 | mcq | Gap | Asks for PNP versus NPN before the sensor output stage or input common is shown. |
| 1 | text | Gap | Transistor knowledge transfers. Show the sensor body and connector first. |
| 2 | wiring | Gap | Needs input common M, I0, the card return path and the meaning of sinking. |
| 3 | text | Ready | The transistor path and return in cards 1–2 motivate the two names. |
| 4 | wiring | Ready | The mismatch follows from the sinking path and NPN switch. |
| 5 | wiring | Ready | The sourcing example follows from the two common connections. Clarify hardware compatibility. |
| 6 | wiring | Ready | Both transistor paths and both card types have now appeared. |
| 7 | mcq | Ready | The common voltage and return path determine the answer. |
| 8 | mcq | Ready | The previous mismatches separate a local light from the PLC reading. |
| 9 | fill | Ready | The current direction rule is established. |

## s1.3.1 Contacts in series and parallel

| Card | Format | Prior teaching | Reader needs and evidence |
|---:|---|---|---|
| 0 | ladder | Gap | Needs rails, switch symbols, coils, lamp labels, wires and the branch junction before tracing two circuits. |
| 1 | text | Gap | Introduces a whole rung at once. The reader needs each symbol and its link to copper. |
| 2 | caution | Ready | Card 1 gives the logical tests and the Stop lesson gives the healthy polarity. |
| 3 | ladder | Ready | The preceding caution distinguishes a physical contact from a bit test. |
| 4 | mcq | Gap | Needs explicit branch endpoints and the PB1 panel mapping. |
| 5 | program | Gap | Needs editor selection, link placement and a first run with the panel already identified. |
| 6 | predict | Gap | Needs PB1 and the prediction time scale alongside the branch. |
| 7 | exercise | Ready | Series, inversion and parallel paths now suffice for the two-switch truth table. |
| 8 | exercise | Gap | Needs a pressure switch and burner trip context or a familiar equivalent for voting. |

## s1.3.2 The hold-in circuit

| Card | Format | Prior teaching | Reader needs and evidence |
|---:|---|---|---|
| 0 | program | Gap | The rung is readable but the starter hardware and momentary action still need a walk-through. |
| 1 | text | Ready | The failed run and familiar digital memory motivate holding. |
| 2 | ladder | Gap | Needs the physical K1 coil and its linked auxiliary pair drawn together. |
| 3 | ladder | Ready | The last output value and the holding path are explained by the scan and card 2. |
| 4 | text | Ready | Both routes through the branch are visible in card 3. |
| 5 | mcq | Ready | Card 4 supports the jammed-button prediction. |
| 6 | ladder | Ready | The comparison follows the preceding prediction and earlier Boolean expressions. |
| 7 | caution | Gap | Set coils and retention are named before either is taught. |
| 8 | timing | Gap | Needs timing literacy, power-up initial values and retained memory. |
| 9 | fill | Ready | Assignment and the holding condition have both been explained. |
| 10 | exercise | Gap | Needs OL_RESET, feedback versus motion and the fault test sequence. |

## s1.3.3 Reading a relay schematic

| Card | Format | Prior teaching | Reader needs and evidence |
|---:|---|---|---|
| 0 | text | Gap | Needs a tank tour, selector and float orientation before interpreting LS_HIGH and LS_LOW. |
| 1 | ladder | Gap | Needs a physical mapping from both floats to the contactor and pump. |
| 2 | text | Ready | The two thresholds and the familiar Schmitt trigger support hysteresis. |
| 3 | timing | Gap | Needs a zoomed numeric time lane and a digital trace. |
| 4 | timing | Gap | Needs shared time, different vertical ranges and threshold guides. |
| 5 | mcq | Gap | The logic is familiar. Inline bracket notation for ladder has no key. |
| 6 | predict | Gap | Needs the timeline, actuator rate and a clear sampling instant. |
| 7 | exercise | Gap | Needs the inlet valve, alarm beacon and their output states. |

## s1.4.1 Why 4–20 mA

| Card | Format | Prior teaching | Reader needs and evidence |
|---:|---|---|---|
| 0 | text | Gap | Needs a level transmitter and the difference between a continuous measurement and a float. |
| 1 | timing | Gap | Needs a numeric trace, real versus reported level and valve action. |
| 2 | text | Ready | The voltage failure and familiar series current motivate the loop. |
| 3 | loop | Gap | Needs LT, the analog input module, conversion to counts and the scaling display. |
| 4 | mcq | Ready | Loop current and Ohm’s law support the cable-drop calculation. |
| 5 | fill | Ready | The two endpoints and the loop example support interpolation. |
| 6 | text | Ready | Live zero and the measurement range motivate the fault convention. Separate the bands visually. |
| 7 | scale | Gap | Needs axes, slope and a key for measurement, saturation and fault zones. |
| 8 | mcq | Ready | The low fault band is explained in card 6. |

## s1.4.2 Raw counts to engineering units

| Card | Format | Prior teaching | Reader needs and evidence |
|---:|---|---|---|
| 0 | program | Gap | Uses VAR, REAL, END_VAR and INT_TO_REAL before declarations and conversions. |
| 1 | text | Gap | The ADC analogy works. Conversion syntax still needs a worked introduction. |
| 2 | scale | Ready | The two endpoints and offset from card 1 support the slope comparison. |
| 3 | fill | Ready | The preceding straight line generalises to a temperature range. |
| 4 | fill | Ready | The card range and endpoints have been worked through. |
| 5 | text | Gap | Needs typed operands and a conversion example before the truncation warning. |
| 6 | mcq | Gap | Integer division is covered. VAR and declaration punctuation are still missing. |
| 7 | register | Gap | Needs signed register layout, DINT width, wrap and integer division. |
| 8 | text | Gap | Needs comparison operators and the syntax of a multiline ST block. |
| 9 | exercise | Gap | Needs declarations, conversion, conditionals, alarm mapping and the backup float circuit. |

## s1.5.1 Tags, addresses and data types

| Card | Format | Prior teaching | Reader needs and evidence |
|---:|---|---|---|
| 0 | predict | Gap | Uses a typed initialiser and signed wrap before teaching initialisation. |
| 1 | register | Gap | Needs a bit-position key, sign bit and the width of DINT. |
| 2 | text | Gap | Introduces BOOL, INT, DINT, REAL and TIME after several uses. Conversion calls need their own example. |
| 3 | text | Gap | Needs a physical terminal, LED, bit, byte and word map before %, I/Q/M, X/W and AT. |
| 4 | register | Gap | Needs byte addressing B, bit order and the physical mapping of AUX and OL. |
| 5 | fill | Ready | The preceding address breakdown supports the bit and memory word blanks. |
| 6 | mcq | Ready | The output bit notation is covered in card 3. |
| 7 | mcq | Ready | The signed ranges support the choice of counter. |
| 8 | exercise | Gap | Needs local declarations and a worked REAL_TO_INT rounding example. |

## s1.5.2 Memory that survives a power cut

| Card | Format | Prior teaching | Reader needs and evidence |
|---:|---|---|---|
| 0 | text | Ready | Familiar RAM and nonvolatile storage motivate survival through a restart. |
| 1 | predict | Gap | Needs VAR RETAIN block syntax and the exact simulation restart instant. |
| 2 | timing | Gap | Needs power-cycle markers, mixed lanes and initial versus retained values. |
| 3 | text | Ready | The restart examples support choosing what to preserve. |
| 4 | mcq | Ready | Card 3 supplies the information versus command distinction. |
| 5 | tip | Ready | The earlier seal-in gives the memory pattern. Update the lesson reference if moved. |
| 6 | exercise | Gap | Needs retained declaration syntax, acknowledgement, OL_RESET and priority during a trip. |

## s1.6.1 The lift station

| Card | Format | Prior teaching | Reader needs and evidence |
|---:|---|---|---|
| 0 | text | Gap | Needs the complete station layout, pump, inlet, alarm and low float in one view. |
| 1 | mcq | Ready | The specification and the float backup exercise support the threshold choice. |
| 2 | timing | Gap | Needs shared time, analog guides and a key for storm inflow versus commanded outputs. |
| 3 | exercise | Gap | Needs typed ST, conversion, valid-signal comparisons, hysteresis, backup and trace reading. |

## s1.6.2 Troubleshooting mission

| Card | Format | Prior teaching | Reader needs and evidence |
|---:|---|---|---|
| 0 | text | Ready | The preceding project establishes the plant and the intended behaviour. |
| 1 | program | Gap | Needs a guided fault panel, sensor and actuator mapping and a way to restore baseline. |
| 2 | mcq | Ready | The loop offset and wire-break examples explain the negative indication. |
| 3 | mcq | Ready | Command versus feedback and the station specification support the diagnosis. |
| 4 | timing | Gap | Needs aligned lanes and a distinction between simulated flow and measured signals. |
| 5 | predict | Gap | Needs healthy low-float polarity, simultaneous fault timing and prediction sampling order. |
| 6 | text | Ready | The recap relies on the preceding project and three calls. Check the claimed skills against actual practice. |
