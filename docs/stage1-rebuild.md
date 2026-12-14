# Stage 1 proposal for approval

[Audit of all 126 cards](stage1-audit.md) · 83 have at least one gap for a reader who knows C and electronics. The other 43 can use prior explanations. This is a teaching judgement, not a simulator test.

Follow one pump from a finger on a button to water moving in a pit. Revisit the same equipment from the same camera angle. First hide technical overlays, then let the learner switch between the outside, the mechanism and the drawing without losing the machine state. A later fault leaves the command light on while the flow stops. The learner can check exactly where the evidence runs out.

## Proposed running order

Numbers indicate teaching order only. Existing IDs in parentheses stay attached to their surviving topics. Split lessons retain exercise and quiz IDs where the task survives. Check resume positions and unlocks against a copy of saved progress, including a learner midway through the old sequence.

1. **One shift at the pump** — Follow a rising water level through detection, a decision and visible flow in 3D.
2. **Under the button** — Press two button blocks and compare their resting and pressed states.
3. **The red mushroom** — Compare a spring return with a latched stop and distinguish release from restart.
4. **The operator panel** — Turn a selector and diagnose a dark pilot lamp.
5. **Behind the door** — Trace a numbered wire from a rail-mounted supply through a terminal block.
6. **A switch moved by a magnet** — Follow a relay from coil through armature to both contact pairs.
7. **The clack before the motor turns** — Compare the contactor’s three power poles with its small feedback contact.
8. **Two ways to interrupt power** — Compare a heating overload strip with a breaker trip.
9. **From rotation to flow** — Follow three phases to a turning motor, coupling and pump.
10. **Opening the inlet** — Follow coil movement through the valve to the water path.
11. **Reached the end** — Move a roller lever and lift a float to find their switching points.
12. **Seeing without touching** — Compare a metal target with a box passing through a beam.
13. **Two circuits in one cabinet** — Follow separate 24 V control and 400 V power paths with the door open.
14. **A lamp wired two ways** — Build series, parallel and inverted behaviour on real terminals.
15. **Holding after release** — Compare jog and seal-in, then test both buttons together.
16. **Replace the wiring decision** (s1.1.1) — Inspect the PLC modules and rebuild the starter through their lights.
17. **Cabinet walk-through** — Open the door, locate each component and trace a missing indication.
18. **One pass through the controller** — Step through field values and input and output copies using plain language.
19. **Reading a schematic** — Introduce rails, paths, tags and terminal pairs individually on the familiar lamp circuit.
20. **Reading time** — Draw one button trace, align a lamp below it and measure a delay before trying a numeric lane.
21. **From screw to bit** — Follow a terminal via its LED to a bit, then decode input and output addresses.
22. **What counts as on** (s1.2.1) — Compare noise, thresholds and filtering against the sampled bit.
23. **A broken Stop wire** (s1.2.2) — Compare the two contact blocks on a drawing and predict the input after a break.
24. **From copper to ladder** — Reveal rails, wires, each contact test, coil and parallel branch one at a time.
25. **First ladder program** (s1.3.1) — Run the starter while held, then practise combinations on the panel.
26. **Keeping the motor running** (s1.3.2) — Build a holding branch and challenge it with a stuck button.
27. **Two floats in a pit** (s1.3.3) — Translate the drawing into ladder and prevent rapid switching.
28. **Structured Text beside C** — Step through the program wrapper, declarations, BOOL, comments and punctuation.
29. **Writing the starter** — Compare assignment with equality, then combine AND, OR and NOT to drive the starter.
30. **Choosing a path** — Step through IF, THEN, ELSE and END_IF and watch the variable table on consecutive scans.
31. **When a scan misses a box** (s1.1.2) — Test line order, repeated writes, short pulses and a stalled scan.
32. **Replacing a sensor** (s1.2.3) — Trace all four PNP/NPN and sinking/sourcing pairings.
33. **Choosing room for a number** (s1.5.1) — Compare INT, DINT, REAL and TIME, conversions, wrap and word addresses.
34. **Measuring the tank** (s1.4.1) — Compare voltage and 4–20 mA, then separate a valid empty reading from a broken loop.
35. **From counts to litres** (s1.4.2) — Scale between endpoints, catch integer errors and practise float fallback.
36. **After a power cut** (s1.5.2) — Compare retained trip history with a fresh motor command.
37. **Lift station commissioning** (s1.6.1) — Implement and test normal operation, storm inflow and fallback.
38. **Three calls from site** (s1.6.2) — Isolate a lost reading, missing flow and a second failure during fallback.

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
