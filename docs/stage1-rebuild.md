# Stage 1 approved pilot and revised outline

[Audit of all 126 cards](stage1-audit.md) · 83 have at least one gap for a reader who knows C and electronics. The other 43 can use prior explanations. This is a teaching judgement, not a simulator test.

Start at a bench with one industrial push button. The first lessons start at the operator door, then use a continuity meter and powered call lamp. The next review is after lesson 8. See the [relay and contactor screenshots](stage1-switching/README.md). The pilot ledger lives in `content/stage1/ledger.ts` with zero-based introduction and prerequisite lists. The existing lessons stay available with their saved IDs during review. Extend the ledger before authoring each subsequent group.

## Proposed running order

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
24. Missed boxes (s1.1.2) — Correct line order and capture a short signal.
25. Number types (s1.5.1) — Choose widths and conversions to prevent a count wrapping.
26. Measuring the tank (s1.4.1) — Distinguish an empty tank from a lost signal.
27. Scaling (s1.4.2) — Convert raw counts to litres and fall back to floats.
28. Power cuts (s1.5.2) — Preserve alarm history through a restart.
29. Lift station (s1.6.1) — Commission the station and test a storm.
30. Three calls (s1.6.2) — Restore operation after hidden faults.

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

## Implementation and review after approval

- Freeze a concept ledger before writing cards. Give every device, marking, diagram convention, language token and simulator control a first teaching card and dependencies. Validate declarations and actual uses in order, including notes, code, diagrams, options, solutions and implicit UI. Test failures by moving a use earlier.
- Build the device viewer and prerequisite checker first. Reuse the simulator state and remembered audio preference. Offer silent visual cues, pause, replay and a single-step view. Avoid early code and trace panels in physical exercises.
- Give every ST construct a C comparison, highlighted token, live values and a gap or repair quiz. Teach any additional syntax before keeping examples that use it. Explain the editor’s implicit wrapper. Vary openings and give every lesson a practical task with a solution.
- Verify timing labels at 15 px or larger, event tags outside taller lanes, isolated guide labels, registers in 16-bit rows, formatted step notes and larger drawing text. Inspect each animation at 1500 × 1000 and 1280 wide.
- After each lesson run TypeScript, content checks and Vitest, inspect Playwright screenshots of every card, read aloud, update PROGRESS.md, commit and push on this branch. Finish with a Stage 2 dependency review and fixes.
