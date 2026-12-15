# Stage 1 · Foundations

[Audit of all 126 cards](stage1-audit.md) · 83 have at least one gap for a reader who knows C and electronics. The other 43 can use prior explanations. This is a teaching judgement, not a simulator test.

The rebuilt stage contains 30 lessons and 200 cards. The first eight lessons use the bench and station viewers. The remaining lessons use the field viewer and the simulator. The [relay and contactor screenshots](stage1-switching/README.md) show the transition from a holding circuit to a three-pole starter.

## Course map and progress

The route lives in `content/stage1/index.ts` and `content/stage1/route.ts`. The latter selects existing simulator cards from the original lesson files. The saved IDs of all 14 original lessons remain valid. The litres exercise follows the level transmitter. The jog and broken Stop wire exercises now follow the Structured Text teaching cards.

The first ledger is in `content/stage1/ledger.ts`. The next one is in `content/stage1/fieldLedger.ts`. Each row represents one card. Terms before `>` must have been explained by a previous card. Terms after it are introduced on that card. Run `npm run check-content` after editing the route. The checker reads the cards in teaching order, including explanations, solutions and labels supplied by the viewers. It checks declared vocabulary. A human review is still needed for new terms and for how well the text explains them.

## Running order

Each line ends in a working task. Numbers give the order, independent of stored IDs.

1. Under the green cap — Test the two blocks and get a path that opens on a press.
2. Reading the screws — Match the symbols to the real pairs and repair a crossed connection.
3. Two buttons — Build a request circuit that a second button can interrupt.
4. Operator panel — Add a selector and pilot lamp and make the lamp work from two positions.
5. Behind the door — Trace a numbered wire from a rail-mounted supply and restore a dark panel.
6. Relay — Move an armature and use its contacts to hold a request after release.
7. Mushroom stop — Compare spring return and latching, then demonstrate a separate restart.
8. Contactor — Link three main poles to a feedback indication.
9. Breaker and overload — Trigger each simulated trip and trace which path opened.
10. Things that move — Run a motor and pump and open a solenoid inlet valve.
11. Two circuits in one cabinet — Operate the 24 V control and follow the 400 V motor path.
12. Controller and cabinet tour (s1.1.1) — Locate each module and rebuild the starter through its LEDs.
13. One scan — Step the input and output copies through a change in the field.
14. Reading schematics — Assemble the familiar starter drawing and trace an open circuit.
15. Reading time — Align button and lamp traces, add a delay and measure it.
16. From screw to bit (s1.2.1) — Identify a channel address and test noise filtering.
17. Wire breaks (s1.2.2) — Compare two Stop circuits and restore the healthy signal.
18. From copper to ladder (s1.3.1) — Reveal each symbol in turn and run a starter while held.
19. Holding after release (s1.3.2) — Build a branch and test a stuck button.
20. Roller and float (s1.3.3) — Operate a limit switch and pump between two levels.
21. Contactless sensing (s1.2.3) — Compare inductive and photoelectric detection and match transistor outputs to inputs.
22. Structured Text beside C — Declare a Boolean and run a first assignment.
23. Choosing a path — Use comparisons, logic and IF to run the same starter.
24. Missed boxes (s1.1.2) — Find a missed pulse and run the ready lamps.
25. Number types (s1.5.1) — Choose widths and conversions to prevent a count wrapping.
26. Measuring the tank (s1.4.1) — Distinguish an empty tank from a lost signal.
27. Scaling (s1.4.2) — Convert raw counts to litres and fall back to floats.
28. Power cuts (s1.5.2) — Preserve alarm history through a restart.
29. Lift station (s1.6.1) — Commission the station and test a storm.
30. Three calls (s1.6.2) — Restore a measurement, pump delivery and two failed signals.

## Realistic views and moving parts

Every device follows the same reveal. Rotate a labelled product view, cut it open, match it to a symbol and numbered terminals, follow its wiring, then reveal the short name and tag. Teach each mark locally before assembling a full drawing. Use the actual markings of the simulated example. Keep the introductory views free of unexplained panel labels and code.

| Close-up | What moves or changes |
|---|---|
| Green and red push buttons, rear blocks | Plunger, spring and moving bridge on normally open and closed pairs |
| Mushroom stop | Catch, opening contacts, twist release and separate restart |
| Selector, pilot lamp and beacon | Detent cam, switched block, lamp current and failed light |
| Supply, DIN rail, terminals and ferrules | Clip engagement, internal conversion path, terminal bridge and matching wire numbers |
| Plug-in relay | Coil A1/A2, armature, return spring, 13–14 and 21–22 |
| Contactor | Moving carrier, three poles and auxiliary contact together, with a timed clunk |
| Thermal overload and breaker | Bimetal deflection, trip latch, 95–96 and breaker release |
| Motor, coupling and pump | Rotating field, rotor, shaft, impeller and discharge flow with motor pitch |
| Solenoid valve | Plunger, seat, spring and water path |
| Limit switch and float | Cam, lever, pivot and switching threshold |
| Inductive and photoelectric sensors | Oscillator response to metal, beam interruption and output transistor |
| PLC rack | Supply, CPU cycle, input isolation, channel LEDs, stored bits and output switch |
| Level transmitter and analog card | Pressure response, loop current, conversion and displayed count |
| Complete cabinet | Hinged door, clickable devices, wire route and corresponding drawing highlighted together |

## Stage 2 handoff

The first drawing lesson in Stage 2 revisits control and power paths. Lessons 9–14 introduce those paths, their component tags and their terminals. The Stage 2 starter uses local references on its own sheet. K1 is the starter contactor on that sheet. The earlier training bench used K1 for a relay and K2 for a contactor.

Stage 2 uses healthy Stop and overload inputs, including the wire-break case, and calls a bypass around Stop start-dominant. Lessons 17–19 cover those cases before the learner reaches Stage 2. The jog selector exercise builds on the comparison in lesson 6. The controller loop, number types and retained memory are in lessons 13, 24, 25 and 28.

## Simulation limits

The labelled products are generic training models. The sectional drawings exaggerate motion. The cabinet tour is a clickable illustration with a separate rotatable rack. The simulated tank injects failures at the low end of the current range. The transmitter demonstration also shows a high fault. The project examples use the tank model’s lower threshold and are unsuitable as general-purpose fault detection for real process instruments.
