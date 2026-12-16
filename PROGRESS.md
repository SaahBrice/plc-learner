# PLC Learner build progress

Resume: say "continue". Brief and style rules: `CLAUDE.md`. Full plan: `~/.claude/plans/jaunty-baking-lobster-of-0456f10a-79e8-4c55-9028-c69706f6e3da.md`
Repo: https://github.com/SaahBrice/plc-learner (public, branch main). Commit + push after each step.

- [x] 0. Scaffold: git, public repo, npm deps, reusable files copied from `~/Desktop/c learner` (not yet adapted)
- [x] 1. Engine core (engine/): tags + I/O image, scan cycle with virtual clock, stdlib FBs (TON TOF TP CTU CTD CTUD R_TRIG F_TRIG SR RS), scenario runner + vitest
- [x] 2. ST: lexer, parser, interpreter, plain-English errors, Monaco ST language + tests
- [x] 3. Ladder: grid model + evaluator with per-cell power-flow trace + tests
- [x] 4. Ladder grid editor UI (palette + keys, branches, live power flow, ET/CV on boxes)
- [x] 5. Plants (plants/): framework, motorStarter, conveyor, tank (4–20 mA), trafficLight, fault hooks
- [x] 6. Lab page: plant + editor + run/pause/step scan/step phase, tag table, timing diagram
- [x] 7. Lesson engine port: program card, predict quiz, scenario-graded exercises, new animations (scan, ladder/relay, timing, wiring, loop), check-content rework. Verified with the hidden sampler lesson `/lesson/dev.sampler` (every card kind), screenshots of each animation, quiz, program card and both exercises, tsc clean, 82 tests, check-content OK, build OK
- [x] 8. Stage 1 Foundations content (content/stage1/, one file per substage): 14 lessons, 13 graded exercises, 9 predict quizzes. check-content all OK, 83 tests, screenshots of new animations and cards, one lesson completed end to end (stars, retry queue, Review)
  - [x] s1.1 What a PLC is (why PLCs; the scan cycle up close)
  - [x] s1.2 Digital I/O and 24 V (the 24 V world; NC stop and fail-safe; PNP/NPN, sinking/sourcing)
  - [x] s1.3 Relay logic to ladder (series/parallel; hold-in circuit; reading a relay schematic)
  - [x] s1.4 Analog signals (why 4–20 mA; raw counts to engineering units)
  - [x] s1.5 Tags and memory (types and addresses; RETAIN and power cuts)
  - [x] s1.6 Checkpoint: lift station exercise + troubleshooting mission
- [x] 9. Polish + verify: automated sweep of all 104 Stage 1 cards (no console errors; the only overflow hits are Monaco's internal clipped layers), tip cards name the lesson, long read-only programs stack above the plant, wiring and loop diagrams redrawn, tsc clean, 83 tests, check-content OK, build OK

## Next
- [ ] Stage 2 Ladder and electrical drawings: approved 2026-12-13, plan and checklist below

## Stage 2 plan (approved 2026-12-13)
User wants MUCH more detail, animation and practice than Stage 1 ("i need lots of details!!!!"), plus the ability to read electrical drawings well. Every ladder pattern is tied to its IEC drawing.

Platform:
- [x] S2-1 Schematic engine (`engine/schematic.ts`): IEC control and power circuits on a grid (current paths), devices (buttons, E-stop, selector, relays, contactors, timer relays, overload), relay solver with pull-in delays, current paths, 3-phase power circuits (DOL, reversing with phase-swap short detection, star-delta with star/delta/short), tests
- [x] S2-2 Schematic renderer: IEC 60617 symbols drawn vertically, path numbers, device tags (-S1, -K1), terminal numbers, contact mirror under coils, live potential colouring and moving current, press/hold buttons on the drawing; new card `schematic`, animation kind `schematic`, quiz kind `pick` (click elements on the drawing)
- [x] S2-2b Wired plants (`plants/wired.ts`): a drawing IS the plant. PLC terminals `plcIn`/`plcOut` (device kind `plc`, tag A1) with status LEDs; the program reads 24 V at input terminals and closes output terminals; contactors, overloads, motors and heaters (`heater3`) follow the schematic solver. Plants: `wiredStarter` (Stop, Start, OL, AUX feedback, Run/Jog selector), `wiredOven` (fan + heater with permissive). MiniLab stacks program over a full-width drawing
- [x] S2-2c 3D cabinet for every wired plant (`three/cabinetScene.ts`), built from the drawing: PSU, CPU, DI/DO cards labelled from the I/O list with live LEDs, breakers, contactors (O/I flag, coil LED), overloads under their contactor, terminals, control station, motors (spin, direction) and heaters (glow), live power cables. Toggle "Drawing / 3D" stored separately (`plc.wiredView`, default the drawing). User asked for it 2026-12-13
- [x] S2-3 New plants: reversing motor (gate with limit switches), star-delta starter, E-stop/guard machine (mixer); all wired from drawings with 3D cabinets and machines. Fault kinds: wire breaks, jumpers bridging interlocks, stuck outputs, contact arcs (15 ms), supply dip. 2D/3D screenshots checked
- [x] S2-4 Drill page (`/drill`, `content/drills.ts`): endless seeded drills in five topics (ladder logic → predict on the panel, TON/TOF/TP timing with Q and ET, CTU/CTD counts, find a tag and terminals on real drawings, voltmeter fault finding with broken wires, tripped overloads and latched E-stops). Answer keys come from the simulators. Missed drills (by id) come back in later sessions until answered right first time; weak topics are drawn more often; daily goal of 20 with a counter; stats in progress.json. Tests: 200 generated drills valid, deterministic, session picking. Screenshots checked
Content (each substage: several lessons, many animations, many graded exercises):
- [x] 2.1 Reading electrical drawings: 5 lessons, 42 cards (two circuits on one drawing; symbols by operating them; device tags and terminal numbers; current paths and the contact mirror; tracing a fault). Swept: no console errors, no overflow
- [x] 2.2 From the drawing to the PLC: 3 lessons, 26 cards (where the logic went: PLC I/O drawing, status LEDs, feedback contact, welded-contactor discrepancy; translating a relay drawing to ladder by method on the oven; one coil one rung: double coil and jog/run). 3 graded exercises on wired plants. Swept: no console errors, no overflow
- [x] 2.3 Latching (3 lessons, 26 cards): Set/Reset coils and rung-order dominance (jammed-Start story), SR/RS blocks, the supply-dip restart trap fixed by sealing with the feedback contact, RETAIN and power cycles, fault memory on the mixer. 3 exercises, 5 predicts; starters fail their scenarios; sweep clean
- [x] 2.4 Edges (3 lessons, 25 cards): counting boxes not scans (level counter → 97), a hand-built edge from one memory bit, P/N contacts, the one-button toggle (two bugs), anti-tie-down Start combined with the feedback seal. Engine fix: edge memories now live in the runtime memory (they leaked between scenarios and restarts), with a test. Conveyor boxes are now placed on the entry eye
- [x] 2.5 Timers (4 lessons, 30 cards): TON as filter and discrepancy supervisor (the blinking lamp fixed), gate pre-warning with request/permission/motion and a two-TON flasher, TOF run-on and TP on the oven (overload cancels the run-on), star-delta drawn (schematic animation incl. bridged-interlock short) then programmed with a pause and software interlocks; hidden bridged-jumper test. Starters fail; sweep clean
- [x] 2.6 Counters (2 lessons, 13 cards): CTU palletising batch (count on the way out, Start clears only a finished batch, flashing pallet-change lamp), CTD rivet magazine, CTUD boxes-on-belt with a full warning, and the power-up edge trap ([/PE_END] counts −1). Trap variants verified to fail; sweep clean
- [x] 2.7 Interlocks (2 lessons, 15 cards): reversing gate. Naive two-seal-in program saved only by the hardwired NC contacts; software interlock; reversing through a 0.5 s rest pause; drawing animations with bridged jumpers (short) and a welded K1 held out by its mirror contact; the three layers (software, electrical, mechanical) and forcing; travel-time supervision with a latched fault. New gate faults: weldK1, blocked (slipping clutch). Hidden bridged-jumper tests; sweep clean
- [x] 2.8 E-stop and fail-safe (2 lessons, 15 cards): stuck output stopped only by the hardwired E-stop, pick the coil-path contacts, the restart-on-release trap when the program ignores ESTOP_OK, reset after E-stop and after power-up (first-scan INIT pattern), closed-circuit principle, wire-break predict, the limits of a standard PLC (two channels, safety relays, ISO 13849), and a three-bug fail-safe hunt. Each bug fails its own scenario; sweep clean
- [x] 2.9 Troubleshooting with the drawing and live ladder: voltmeter mode (probe terminals, readings on the drawing, colours hidden), half-splitting, jumpers; two missions with hidden injected wire breaks on live machines; program bug hunt on the gate (misplaced hold branch)
- [x] 2.10 Checkpoint project (4 lessons, 20 cards): the yard gate from a 9-line functional specification, gaps in specs, reading NC limits and the fail-safe photo-eye, the spec as a timing diagram, a program in six sections; part 1 (pre-warning, flasher, stored overload with set-dominant acknowledge, travel watchdog) and part 2 (photo-eye stop-and-reopen relying on rung order, auto-close restarted by a car) graded on 7+5 scenarios incl. hidden ones; commissioning order and two live missions with hidden faults (broken B2 wire, slipping clutch). Trap variants (steady beacon, overload not stored, swapped request rungs, no beam check) fail; sweep clean
- [x] Ask the user whether Stage 1 should be enriched to the same depth: yes, with the stress on animations (2026-12-14)

## Stage 1 enrichment (branch `stage1-depth`, worktree `../automation course-stage1`, 2026-12-14)
Another agent works on 3D (`improve-3d-visuals`) and sounds (`course-audio`) in the main folder, so this runs in a separate worktree (dev server on ports 3011/5183). Platform additions: animation kinds `scale` (two-point scaling line, wrong line in red, fault bands, operating point) and `register` (bits, two's complement, I/O bytes with captions); timing lanes with fixed range, guides and tall analog lanes; ms tick labels; ScanView grows with the program.
- [x] 1.1 finger-to-motor schematic, rung-order and watchdog scans, pulse-vs-scan timing (3 bottles), q on 6 ms cartons
- [x] 1.2 input thresholds with crosstalk and a burnt contact, contact bounce vs the 3 ms filter, inrush vs overload heating, NO vs NC stop wire break (schematic), overload trip (schematic), PNP on a sourcing card
- [x] 1.3 contact symbol vs NC wiring, start-dominant trap with a jammed Start, power-cut restart (seal-in vs retained), single-float chatter vs the two-float band, 2-out-of-3 voting exercise (all 8 combinations)
- [x] 1.4 the 0–10 V overflow night, NAMUR NE 43 bands, right vs wrong scaling line, INT overflow bits (incl. DINT truncation), temperature scaling fill quiz
- [x] 1.5 INT wrap bits vs DINT, %IB0/%QB0 bit by bit on the motor starter, address fill quiz, power-dip RETAIN timing
- [x] 1.6 lift-station spec as a timing diagram with a storm, call 2 (pump commanded, no flow) revealed
- [x] Checks: tsc clean, check-content OK, 111 tests, sweep of every Stage 1 card (no console errors; worktree-only 403 for Monaco's icon font through the node_modules symlink). Every new animation screenshotted at a late step
- [ ] Merge `stage1-depth` into main (coordinate with `improve-3d-visuals` and `course-audio`; both touch AnimationView/StepPlayer)

## Notes
- Files copied from c learner still reference C concepts (gcc runner, `output` quiz, Playground). They are adapted in steps 6–7; until then `npm run typecheck` is expected to fail in src/.
- Engine semantics (step 1): a scenario check at time t sees the state *before* that step's `set` is applied, so write expectations a little after the action (or use `within`). Scan = READ → EXECUTE → WRITE → plant.step(scanMs) → time += scanMs. FB hidden state fields start with `_` and may be undefined on the first call (use `!!`).
- ST (step 2): `compileST(src, { globals })` in engine/st/compile.ts. Globals = plant I/O tags (dir 'in' cannot be written). Integer literals adapt (ANYINT); widening INT→DINT→REAL is implicit, narrowing needs X_TO_Y. Division by zero and loops > 200k iterations per scan fault the PLC (runtime PlcError with line). `Runtime` opts.globals declares I/O tags when there is no plant (tests, logic-only exercises). Monaco language id `iecst`, theme `plc-dark`, component src/components/st/STEditor.tsx.
- Ladder (step 3): grid model in engine/ladder/model.ts (cells "r,c"; links "r,b" join row r and r+1 at the left edge of column b). Text notation `ladder(vars, text)` for lessons/tests: `[TAG] [/TAG] [P TAG] [LEVEL > 80] (TAG) (/TAG) (S TAG) (R TAG) {TON T1 PT=T#2s ET=>x} {ADD a 1 -> a} --- .` and a leading `+` = link to the row above at that token's left edge. Boxes cover one row per pin; secondary BOOL pins (CTU.R) take power from their own row unless bound (R=TAG). `compileLadder` gives `lastTrace[rung].pre/post[boundary][row]` for animation and `warnings` (double coil). `engine/program.ts` `compileProgram(src, plantDef)` compiles either language.
- UI (steps 4–6, verified with Playwright 2026-12-13: seal-in built by keyboard, run, Start/Stop on the drawing; ST on the tank with a wire-break fault; phase stepping; all five plant drawings). Lab = src/pages/Lab.tsx; sim loop src/lib/sim.ts (online change keeps same-name variables); debounced compile src/lib/useCompiled.ts (keeps last good program, `stale`). IoTable shows `field X` when the wire differs from the input image. Screenshot helper: scratchpad shot.mjs using Playwright from `/tmp/claude-1000/s/947098244327/scratchpad/pw` (PLAYWRIGHT_BROWSERS_PATH=…/pw/browsers); if that is gone, `npm i playwright` in the scratchpad.
- Still C-only and failing typecheck until step 7: src/components/cards/*, animations/AnimationView, scripts/check-content.ts, content/course.ts. App.tsx currently routes only /lab.

### Lesson engine (step 7)
- `content/grade.ts` grades an exercise (compile → `requires` regexes → scenarios); the exercise card and check-content share it, so they can never disagree.
- `content/predict.ts` simulates a predict quiz; the answer key is the simulation. A question at time t sees the state before that instant's `set` (same rule as scenario checks).
- `content/animSim.ts` runs ladder animations (pure, used by check-content too). Relay schematics (`schematic: true`) run 4 scans per step so they settle; plain ladder runs `scans ?? 1`, so a seal-in contact shows the previous scan's power on the first scan. Use `scans: 2` when that would confuse.
- `ramp(t0, v0, t1, v1)` in helpers draws a climbing number lane (timer ET) in timing animations; number lanes are stepped otherwise.
- Hidden stages (`hidden: true`) are off the map and always unlocked; `courseLessons` drives unlocking and "next lesson".
- Screenshots: `node shot.mjs "/lesson/<id>?card=N" out.png script.json` jumps straight to a card.

### Stage 1 content (step 8)
- Scenario and predict steps support `powerCycle: true` (non-RETAIN variables restart; plant keeps running).
- Avoid naming a program variable like a plant probe (the tank has a `level` probe, so programs use `level_pct`).
- Analog checks right after a `set: { level }` must be at the first scan (at: 10): a running pump moves the level by 0.06 % per scan.
- Program cards accept `faults: true` to show the fault switches (used in 1.2.2 and 1.6.2).
- Fill-in answers are matched case-insensitively.
- Testing with Playwright writes to data/progress.json: reset it afterwards (POST /api/progress/reset, freenav off).
- Card sweep: `node sweep.mjs '<json [[lessonId, cardCount], ...]>'` in the scratchpad (toggles free navigation on, then off again).

## Visuals pilot (branch `visuals-3d`, 2026-12-13)
- [x] three.js scene host (`src/components/plant/three/Scene3D.tsx`): gentle orbit (no wheel zoom, so the lesson still scrolls), camera presets, HTML labels, press-and-hold on 3D buttons, renders only while visible, falls back to 2D without WebGL
- [x] Motor starter in 3D: open cabinet (PSU, CPU, DI/DO cards with live channel LEDs, MCB, K1 with O/I contact indicator and coil LED, F2 with trip flag, heat bar and clickable reset), push-button station, pump set with spinning coupling, discharge gauge, power-flow dashes on the motor cable, jam shake, burnt-winding smoke
- [x] 2D/3D toggle in the plant footer (remembered); three.js lazy-loaded as its own chunk
- [x] Labels as callouts: small text in top and bottom bands, spread so none overlaps, hairline arrows to the parts, hidden when the part is off-screen (user feedback: tags were too big and covered parts)
- [x] Verified with screenshots: overview and presets, START press latches a seal-in, STOP, jam → F2 trip, lesson card layout, 2D fallback toggle
- [x] User approved the pilot ("it is beautiful")
- [x] Shared 3D parts (`three/parts3d.ts`): push buttons, pilot lamps, selector switches, beacon, I/O cards, mini PLC, pedestal station, liquid streams; footer actions (buttons, sliders) and toggle ops in the scene host
- [x] Conveyor 3D: belt with scrolling texture and turning drums (slip shows as drum faster than belt), gear motor, photo-eyes with beams that stop at a box, dirty-lens fault, boxes dropping into the bin, Place-a-box and Feeder actions
- [x] Pump station 3D: cut-away tank with see-through water, inlet valve XV1 with stream, process inflow slider, floats LSH/LSL that lift, LT1 with pulses and a live mA display, drain pump P1 with outflow, AUTO/OFF selector, alarm beacon, overflow and dry-run warnings
- [x] Traffic lights 3D: crossroads, four signal heads, walk heads, PED button, NIGHT switch, cars that obey the lights (dark signals hold them), a pedestrian who crosses on WALK, conflict alert
- [x] Training panel 3D: sloped desk with S1–S3, PB1–PB3, H1–H4, wired to a mini PLC with live LEDs; PB3 wire-break shows a cut
- [x] Verified with live runs and screenshots on every plant; tsc, 83 tests, check-content and build all pass
- [x] Merged `visuals-3d` into `main` (2026-12-13)

## Stage 1 pilot on stage1-rebuild

Approved sequence in docs/stage1-rebuild.md. Stop after three lessons for learner review. The earlier merged Stage 1 remains available below the pilot.
- [x] Ordered pilot concept ledger and prerequisite checks, moving contact model, bench grading, animation readability changes.
- [x] Under the green cap (s1.bench.1). Six cards, two quizzes and a working continuity challenge. Checked the challenge and Playwright captures at 1500 and 1280 wide. TypeScript, content checks and 119 tests passed.
- [x] Reading the screws (s1.bench.2). Six cards, two quizzes and crossed-lead repair. Checked moving symbols, 3D lead placement, wrong and corrected results at 1500 and 1280 wide. TypeScript, content checks and 119 tests passed.
- [x] Two buttons, one call (s1.bench.3). Six cards, two quizzes and a four-case series/parallel exercise. Verified both viewport widths, the failing configuration, solution, completion and one-star cap. The checker validates starters and solutions on all three bench jobs. TypeScript, content checks, 120 tests and production build passed. Existing bundle size warning remains.
- [x] Playwright sweep of 34 existing Stage 1 animations at 1500 × 1000 and 1280 × 840, with a second pass over the three register animations after widening I/O captions. Pilot gallery in docs/stage1-pilot/.
- [ ] Wait for learner feedback before any more devices or lessons. Prerequisite enforcement applies to the pilot. Keep the original 14 lessons available while replacing them in later approved work.
- [x] Pilot revision. Mounted front and inside door, enlarged contact cutaway, continuity meter and mute-aware tone, static make/break symbols in both orientations, powered lamp circuits and hold controls. All 18 pilot cards captured at both widths. TypeScript, content checks and 120 tests passed. Approved to continue through the contactor only.
- [x] s1.bench.4 Build a working selector and pilot lamp on the operator panel. Checked six cards at 1280 and 1500 wide and exercised the circuit and solution. TypeScript, content checks and 122 tests passed.
- [x] s1.bench.5 Trace the 24 V return on numbered DIN rail terminals. Checked six cards at 1280 and 1500 wide and exercised the circuit and solution. TypeScript, content checks and 122 tests passed.
- [x] s1.bench.6 Hold a relay call after release and test stop priority. Checked six cards at 1280 and 1500 wide and exercised the circuit and solution. TypeScript, content checks and 122 tests passed.
- [x] s1.bench.7 Separate mushroom release from a fresh start in the lamp simulation. Checked six cards at 1280 and 1500 wide and exercised the circuit and solution. TypeScript, content checks and 122 tests passed.
- [x] s1.bench.8 The clack beside the relay. Verified all six cards at 1280 and 1500 wide. Kept S1 pressed and the carrier blocked while switching indication from command (lit) to the auxiliary contact (dark). Playwright also checked muting the meter and release with Start held. TypeScript, content checks, 122 tests and build passed. Vite still warns about large chunks.
- [ ] Stop here for feedback on the [relay and contactor screenshots](docs/stage1-switching/README.md). No later rebuild lessons started.
- [x] Named jog beside seal-in, removed the contactor lamp, tightened short-screen layouts. TypeScript, content checks and 122 tests passed.
- [x] Lesson 9 · Trace a breaker trip and thermal overload through separate circuits. Checked content, TypeScript, Vitest and browser layouts at 1280 × 840 and 1500 × 1000.
- [x] Lesson 10 · Run a coupled pump and pulse a solenoid inlet. Checked content, TypeScript, Vitest and browser layouts at 1280 × 840 and 1500 × 1000.
- [x] Lesson 11 · Separate the 24 V command from the three phase motor feed. Checked content, TypeScript, Vitest and browser layouts at 1280 × 840 and 1500 × 1000.
- [x] Lesson 12 · Explore the PLC rack and trace the signal through the cabinet. Checked content, TypeScript, Vitest and browser layouts at 1280 × 840 and 1500 × 1000.
- [x] Lesson 13 · Step through input and output copies before programming. Checked content, TypeScript, Vitest and browser layouts at 1280 × 840 and 1500 × 1000.
- [x] Lesson 14 · Teach schematic rails and terminal tracing. Checked content, TypeScript, Vitest and browser layouts at 1280 × 840 and 1500 × 1000.
- [x] Lesson 15 · Read a single trace then measure a delayed lamp. Checked content, TypeScript, Vitest and browser layouts at 1280 × 840 and 1500 × 1000.
- [x] Lesson 16 · Follow the physical channel to its address and test filtering. Checked content, TypeScript, Vitest and browser layouts at 1280 × 840 and 1500 × 1000.
- [x] Lesson 17 · Compare healthy and severed Stop inputs. Checked content, TypeScript, Vitest and browser layouts at 1280 × 840 and 1500 × 1000.
- [x] Lesson 18 · Build ladder contacts and branches and fit the live editor beside its task. Checked content, TypeScript, Vitest and browser layouts at 1280 × 840 and 1500 × 1000.
- [x] Lesson 19 · Build a seal-in and test Stop priority and feedback. Checked content, TypeScript, Vitest and browser layouts at 1280 × 840 and 1500 × 1000.
- [x] Lesson 20 · Operate a limit switch and control a sump with two floats. Checked content, TypeScript, Vitest and browser layouts at 1280 × 840 and 1500 × 1000.
- [x] Lesson 21 · Compare metal and optical detection and match transistor outputs. Checked content, TypeScript, Vitest and browser layouts at 1280 × 840 and 1500 × 1000.
- [x] Lesson 22 · Step through ST tokens beside C and run a two lamp test. Checked content, TypeScript, Vitest and browser layouts at 1280 × 840 and 1500 × 1000.
- [x] Lesson 23 · Use Boolean expressions and IF to repair both starter modes. Checked content, TypeScript, Vitest and browser layouts at 1280 × 840 and 1500 × 1000.
- [x] Lesson 24 · Diagnose missed cartons and verify scan order on the press panel. Checked content, TypeScript, Vitest and browser layouts at 1280 × 840 and 1500 × 1000.
- [x] Lesson 25 · Choose numeric widths and fix a wrapping production count. Checked content, TypeScript, Vitest and browser layouts at 1280 × 840 and 1500 × 1000.
- [x] Lesson 26 · Trace a level transmitter and distinguish live zero from failure. Checked content, TypeScript, Vitest and browser layouts at 1280 × 840 and 1500 × 1000.
- [x] Lesson 27 · Scale raw counts to litres and test float fallback. Checked content, TypeScript, Vitest and browser layouts at 1280 × 840 and 1500 × 1000.
- [x] Lesson 28 · Retain trip history and test the starter after a power cycle. Checked content, TypeScript, Vitest and browser layouts at 1280 × 840 and 1500 × 1000.
- [x] Lesson 29 · Commission the lift station through storm and signal loss. Checked content, TypeScript, Vitest and browser layouts at 1280 × 840 and 1500 × 1000.
- [x] Lesson 30 · Diagnose and restore three faults on the live lift station. Checked content, TypeScript, Vitest and browser layouts at 1280 × 840 and 1500 × 1000.

## Stage 1 completion

- [x] 30 lessons, 200 cards and all 14 original lesson IDs. Lessons 9–30 each have their own commit. The course map and Stage 2 dependency review are in docs/stage1-rebuild.md.
- [x] Tested expanded quiz feedback and stepped through the animations at 1280 × 840. Rechecked the seven paired product and wiring views at 1280 × 840 and 1500 × 1000. Longer code, traces and results scroll inside their panes.
- [x] The full content check, TypeScript, all 125 tests and production build passed. Vite reported large chunks. The lesson-by-lesson checks used the Stage 1 content filter for lessons 10–30 and the final check covered the entire course.

## Stage 2 rebuild · stage2-rebuild

- [x] Started from main at 2083e92. Audited the registered Stage 2 against Stage 1. Verified 30 lesson IDs, 226 cards, 88 quizzes, 22 graded exercises and the pin lists for all ten function blocks. The handoff listed 27 lessons.
- [x] Proposed ten modules with 40 grouped substages and 120 short lessons in [docs/stage2-rebuild.md](docs/stage2-rebuild.md). This is an outline only. Existing course code and progress remain unchanged.
- [x] Outline approved. Grouped substages under a module heading, added the Stage 2 prerequisite checker, guided editor and graphics fallback. Pilot uses 3, 2, 3 and 4 lessons. Rewrite every retained word in the Stage 1 voice. After each lesson run the full checks, inspect Playwright screenshots at 1280×840 and 1500×1000, update here, commit and push.
- [ ] Send pilot screenshots and wait for approval. After approval finish modules 2–10 without further review stops. Check Stage 3 and drills against the final order.
- [x] 1A.1 Teach contact and coil placement on a working panel. TypeScript, full content check and Vitest passed. Reviewed every card at both sizes. Next, add an alternate call button.
- [x] 1A.2 Build a parallel call path with the editor. TypeScript, full content check and Vitest passed. Reviewed every card at both sizes. Next, restore the shared service switch.
- [x] 1A.3 Grade the two-station panel and revisit wired paths. TypeScript, full content check and Vitest passed. Reviewed every card at both sizes. Next, compare field and sampled input values.
- [x] 1B.1 Compare the live terminal with the last input copy. TypeScript, full content check and Vitest passed. Reviewed every card at both sizes. Next, find the call path that skips S3.
- [x] 1B.2 Trace and repair a bypass around the service switch. TypeScript, full content check and Vitest passed. Reviewed every card at both sizes. Next, follow the NC block to the PLC input.
- [x] 1C.1 Follow PB3 from contact block to input LED and stored bit. TypeScript, full content check and Vitest passed. Reviewed every card at both sizes. Next, choose the test from the requested value.
- [x] 1C.2 Choose plain or slashed bars from the required input value. TypeScript, full content check and Vitest passed. Reviewed every card at both sizes. Next, diagnose an open Stop lead.
- [x] 1C.3 Test the maintenance lamp with an open return lead. TypeScript, full content check and Vitest passed. Reviewed every card at both sizes. Next, step through rung order.
- [x] 1D.1 Step through two rungs and correct a late indication. TypeScript, full content check and Vitest passed. Reviewed every card at both sizes. Next, trace two writes within one scan.
- [x] 1D.2 Show both writes and the final lamp value on the same scan. TypeScript, full content check and Vitest passed. Reviewed every card at both sizes. Next, link Run and Jog to K1 feedback.
- [x] 1D.3 See the difference between a pump request and K1 feedback. TypeScript, full content check and Vitest passed. Reviewed every card at both sizes. Next, repair the wash pump in the retained project.
- [x] 1D.4 Rewrote the pump project and mixed drill. Retained s2.2.3, both prior quizzes, the exercise, original prediction times and all five original scenarios. Added two scenarios and one question. Compared the saved ID inventory to bf6beba. All 30 lesson IDs and 110 graded item IDs survive.
- [x] Module 1 contains 12 lessons and 55 cards. Checked all cards in Playwright at 1280×840 and 1500×1000. Tested keyboard branch placement, failure, repair, quiz feedback, hint, solution, project and three WebGL fallback paths. Full content check, TypeScript, 129 tests and production build passed. Vite still warns about large chunks.
- [ ] Review stop. See [pilot screenshots](docs/stage2-pilot/README.md). Wait for the learner’s approval before starting 2A in docs/stage2-rebuild.md. Use content/stage2/pilot.ts and pilotLedger.ts as references. Expand scripts/pilotPrerequisites.ts for each new topic before writing cards. Untouched legacy lessons follow the pilot and must be rewritten as they move.
- [x] Modules 2–10 approved without further stops. Rewrote all four Module 1 challenges with a situation and full-sentence requirements. Verified both sizes, TypeScript, content and Vitest. Next, 2A. Retire the existing map section once all anchors transfer.
- [x] 2A1 · One contactor on two sheets (s2.1.1, 8 cards). TypeScript, content, Vitest and both browser sizes checked. Next, 2A2.
- [x] 2A2 · Three lamps before the first press (s2.1.2, 8 cards). TypeScript, content, Vitest and both browser sizes checked. Next, 2A3.
- [x] 2A3 · A spare pair for the red lamp (s2.1.3, 9 cards). TypeScript, content, Vitest and both browser sizes checked. Next, 2B1.
- [x] 2B1 · Where does 43–44 go? (s2.1.4, 7 cards). TypeScript, content, Vitest and both browser sizes checked. Next, 2B2.
- [x] 2B2 · The coil is off but the pump turns (s2.1.5, 6 cards). TypeScript, content, Vitest and both browser sizes checked. Next, 2B3.
- [x] 2B3 · Follow the wire back to AUX (s2.2.1, 7 cards). TypeScript, content, Vitest and both browser sizes checked. Next, 2C1.
- [x] 2C1 · What happens if you turn the heat on first? (s2.ld.2C1, 5 cards). TypeScript, content, Vitest and both browser sizes checked. Next, 2C2.
- [x] 2C2 · Did the fan contactor answer? (s2.ld.2C2, 5 cards). TypeScript, content, Vitest and both browser sizes checked. Next, 2C3.
- [x] 2C3 · Project · Bring the drying oven back (s2.2.2, 5 cards). TypeScript, content, Vitest and both browser sizes checked. Next, 3A1.
- [x] 3A1 · How does a tap last all morning? (s2.ld.3A1, 3 cards). TypeScript, content, Vitest and both browser sizes checked. Next, 3A2.
- [x] 3A2 · What if K1 is slow to pull in? (s2.ld.3A2, 4 cards). TypeScript, content, Vitest and both browser sizes checked. Next, 3A3.
- [x] 3A3 · A pump that never answered (s2.ld.3A3, 5 cards). TypeScript, content, Vitest and both browser sizes checked. Next, 3B1.
- [x] 3B1 · Keep a rejected part on the screen (s2.ld.3B1, 4 cards). TypeScript, content, Vitest and both browser sizes checked. Next, 3B2.
- [x] 3B2 · The inspector and the packer press together (s2.ld.3B2, 4 cards). TypeScript, content, Vitest and both browser sizes checked. Next, 3B3.
- [x] 3B3 · The reject at shift change (s2.ld.3B3, 5 cards). TypeScript, content, Vitest and both browser sizes checked. Next, 3C1.
- [x] 3C1 · Two calls, one piece of C code (s2.ld.3C1, 4 cards). TypeScript, content, Vitest and both browser sizes checked. Next, 3C2.
- [x] 3C2 · Whose address did we pass? (s2.ld.3C2, 4 cards). TypeScript, content, Vitest and both browser sizes checked. Next, 3C3.
- [x] 3C3 · A call that clears the wrong desk (s2.ld.3C3, 5 cards). TypeScript, content, Vitest and both browser sizes checked. Next, 3D1.
- [x] 3D1 · An alarm that refuses to go away (s2.ld.3D1, 4 cards). TypeScript, content, Vitest and both browser sizes checked. Next, 3D2.
- [x] 3D2 · Give the stop request priority (s2.ld.3D2, 4 cards). TypeScript, content, Vitest and both browser sizes checked. Next, 3D3.
- [x] 3D3 · A stuck Start button (s2.3.1, 6 cards). TypeScript, content, Vitest and both browser sizes checked. Next, 3E1.
- [x] 3E1 · The lights stayed on at the desk (s2.ld.3E1, 4 cards). TypeScript, content, Vitest and both browser sizes checked. Next, 3E2.
- [x] 3E2 · What survived the reboot? (s2.ld.3E2, 4 cards). TypeScript, content, Vitest and both browser sizes checked. Next, 3E3.
- [x] 3E3 · A quiet return at the water plant (s2.3.2, 6 cards). TypeScript, content, Vitest and both browser sizes checked. Next, 4A1.
- [x] 4A1 · One carton, a hundred readings (s2.ld.4A1, 4 cards). TypeScript, content, Vitest and both browser sizes checked. Next, 4A2.
- [x] 4A2 · Keep yesterday’s reading until you use it (s2.ld.4A2, 4 cards). TypeScript, content, Vitest and both browser sizes checked. Next, 4A3.
- [x] 4A3 · A camera at the loading point (s2.ld.4A3, 5 cards). TypeScript, content, Vitest and both browser sizes checked. Next, 4B1.
- [x] 4B1 · The scan that catches the front edge (s2.ld.4B1, 4 cards). TypeScript, content, Vitest and both browser sizes checked. Next, 4B2.
- [x] 4B2 · One inspection per carton (s2.ld.4B2, 7 cards). TypeScript, content, Vitest and both browser sizes checked. Next, 4C1.
- [x] 4C1 · Wait for the back of the carton (s2.ld.4C1, 4 cards). TypeScript, content, Vitest and both browser sizes checked. Next, 4C2.
- [x] 4C2 · Leave a receipt for dispatch (s2.ld.4C2, 7 cards). TypeScript, content, Vitest and both browser sizes checked. Next, 4D1.
- [x] 4D1 · A tally at each end (s2.ld.4D1, 4 cards). TypeScript, content, Vitest and both browser sizes checked. Next, 4D2.
- [x] 4D2 · Room for one more? (s2.ld.4D2, 4 cards). TypeScript, content, Vitest and both browser sizes checked. Next, 4D3.
- [x] 4D3 · Run until the last carton leaves (s2.4.1, 6 cards). TypeScript, content, Vitest and both browser sizes checked. Next, 4E1.
- [x] 4E1 · A second press turns it off (s2.4.2, 7 cards). TypeScript, content, Vitest and both browser sizes checked. Next, 4E2.
- [x] 4E2 · The pulse ends before K1 answers (s2.ld.4E2, 3 cards). TypeScript, content, Vitest and both browser sizes checked. Next, 4E3.
- [x] 4E3 · Make the operator let go (s2.4.3, 6 cards). TypeScript, content, Vitest and both browser sizes checked. Next, 5A1.
- [x] 5A1 · The click comes two seconds late (s2.ld.5A1, 4 cards). TypeScript, content, Vitest and both browser sizes checked. Next, 5A2.
- [x] 5A2 · Ignore a brief wobble (s2.ld.5A2, 5 cards). TypeScript, content, Vitest and both browser sizes checked. Next, 5B1.
- [x] 5B1 · Find the dial on the screen (s2.ld.5B1, 3 cards). TypeScript, content, Vitest and both browser sizes checked. Next, 5B2.
- [x] 5B2 · Give K1 time to answer (s2.5.1, 7 cards). TypeScript, content, Vitest and both browser sizes checked. Next, 5C1.
- [x] 5C1 · The fan you still hear outside (s2.ld.5C1, 3 cards). TypeScript, content, Vitest and both browser sizes checked. Next, 5C2.
- [x] 5C2 · Another tray arrives (s2.ld.5C2, 6 cards). TypeScript, content, Vitest and both browser sizes checked. Next, 5D1.
- [x] 5D1 · One dab of ink (s2.ld.5D1, 3 cards). TypeScript, content, Vitest and both browser sizes checked. Next, 5D2.
- [x] 5D2 · Steam after the last tray (s2.5.3, 5 cards). TypeScript, content, Vitest and both browser sizes checked. Next, 5D3.
- [x] 5D3 · Mark a lid with a handle hole (s2.ld.5D3, 5 cards). TypeScript, content, Vitest and both browser sizes checked. Next, 5E1.
- [x] 5E1 · Start the second clock at the click (s2.ld.5E1, 4 cards). TypeScript, content, Vitest and both browser sizes checked. Next, 5E2.
- [x] 5E2 · Give the pilot lamp a rhythm (s2.ld.5E2, 3 cards). TypeScript, content, Vitest and both browser sizes checked. Next, 5E3.
- [x] 5E3 · A warning before the oven fan starts (s2.ld.5E3, 5 cards). TypeScript, content, Vitest and both browser sizes checked. Next, 6A1.
- [x] 6A1 · Three labels for one order (s2.ld.6A1, 4 cards). TypeScript, content, Vitest and both browser sizes checked. Next, 6A2.
- [x] 6A2 · Sign off the inspection sheet (s2.ld.6A2, 6 cards). TypeScript, content, Vitest and both browser sizes checked. Next, 6B1.
- [x] 6B1 · How many rivets are left? (s2.ld.6B1, 3 cards). TypeScript, content, Vitest and both browser sizes checked. Next, 6B2.
- [x] 6B2 · The refill button sticks (s2.ld.6B2, 6 cards). TypeScript, content, Vitest and both browser sizes checked. Next, 6C1.
- [x] 6C1 · One comes in as another leaves (s2.ld.6C1, 3 cards). TypeScript, content, Vitest and both browser sizes checked. Next, 6C2.
- [x] 6C2 · An empty belt reads minus one (s2.ld.6C2, 3 cards). TypeScript, content, Vitest and both browser sizes checked. Next, 6C3.
- [x] 6C3 · Tell the loader when to wait (s2.6.2, 5 cards). TypeScript, content, Vitest and both browser sizes checked. Next, 6D1.
- [x] 6D1 · Which pallet gets this carton? (s2.ld.6D1, 3 cards). TypeScript, content, Vitest and both browser sizes checked. Next, 6D2.
- [x] 6D2 · Four to a pallet (s2.6.1, 5 cards). TypeScript, content, Vitest and both browser sizes checked. Next, 7A1.
- [x] 7A1 · One motor, two directions (s2.ld.7A1, 4 cards). TypeScript, content, Vitest and both browser sizes checked. Next, 7A2.
- [x] 7A2 · The contact in the other coil’s path (s2.ld.7A2, 7 cards). TypeScript, content, Vitest and both browser sizes checked. Next, 7B1.
- [x] 7B1 · The request arrives before the motor can turn (s2.ld.7B1, 4 cards). TypeScript, content, Vitest and both browser sizes checked. Next, 7B2.
- [x] 7B2 · A change of direction at the yard (s2.7.1, 5 cards). TypeScript, content, Vitest and both browser sizes checked. Next, 7C1.
- [x] 7C1 · The gate has stopped halfway (s2.ld.7C1, 4 cards). TypeScript, content, Vitest and both browser sizes checked. Next, 7C2.
- [x] 7C2 · A motor turns behind a stationary gate (s2.7.2, 5 cards). TypeScript, content, Vitest and both browser sizes checked. Next, 7D1.
- [x] 7D1 · The first flash belongs to the request (s2.ld.7D1, 3 cards). TypeScript, content, Vitest and both browser sizes checked. Next, 7D2.
- [x] 7D2 · A full warning on the second try (s2.5.2, 5 cards). TypeScript, content, Vitest and both browser sizes checked. Next, 7E1.
- [x] 7E1 · Three contactors for one motor (s2.ld.7E1, 5 cards). TypeScript, content, Vitest and both browser sizes checked. Next, 7E2.
- [x] 7E2 · Leave room for the contacts to open (s2.5.4, 7 cards). TypeScript, content, Vitest and both browser sizes checked. Next, 8A1.
- [x] 8A1 · The red mushroom stays down (s2.ld.8A1, 3 cards). TypeScript, content, Vitest and both browser sizes checked. Next, 8A2.
- [x] 8A2 · The motor ignores Stop (s2.ld.8A2, 4 cards). TypeScript, content, Vitest and both browser sizes checked. Next, 8A3.
- [x] 8A3 · Release, reset, then start (s2.8.1, 8 cards). TypeScript, content, Vitest and both browser sizes checked. Next, 8B1.
- [x] 8B1 · The overload cleared before dawn (s2.ld.8B1, 4 cards). TypeScript, content, Vitest and both browser sizes checked. Next, 8B2.
- [x] 8B2 · A note for the morning shift (s2.3.3, 6 cards). TypeScript, content, Vitest and both browser sizes checked. Next, 8C1.
- [x] 8C1 · The lid is closed. The input is dark. (s2.ld.8C1, 4 cards). TypeScript, content, Vitest and both browser sizes checked. Next, 8C2.
- [x] 8C2 · A quick test missed three faults (s2.8.2, 6 cards). TypeScript, content, Vitest and both browser sizes checked. Next, 9A1.
- [x] 9A1 · What is the other probe touching? (s2.ld.9A1, 4 cards). TypeScript, content, Vitest and both browser sizes checked. Next, 9A2.
- [x] 9A2 · The first missing 24 volts (s2.9.1, 7 cards). TypeScript, content, Vitest and both browser sizes checked. Next, 9B1.
- [x] 9B1 · The meter beeps across an open switch (s2.ld.9B1, 4 cards). TypeScript, content, Vitest and both browser sizes checked. Next, 9B2.
- [x] 9B2 · Find the bad link on the spare strip (s2.ld.9B2, 5 cards). TypeScript, content, Vitest and both browser sizes checked. Next, 9C1.
- [x] 9C1 · The lid that looks open (s2.ld.9C1, 4 cards). TypeScript, content, Vitest and both browser sizes checked. Next, 9C2.
- [x] 9C2 · A pump that runs only under your finger (s2.9.2, 8 cards). TypeScript, content, Vitest and both browser sizes checked. Next, 10A1.
- [x] 10A1 · Walk the yard with the night guard (s2.ld.10A1, 4 cards). TypeScript, content, Vitest and both browser sizes checked. Next, 10A2.
- [x] 10A2 · Agree on the nine yard rules (s2.10.1, 8 cards). TypeScript, content, Vitest and both browser sizes checked. Next, 10B1.
- [x] 10B1 · Keep the warning through a reversal (s2.ld.10B1, 3 cards). TypeScript, content, Vitest and both browser sizes checked. Next, 10B2.
- [x] 10B2 · A steady beacon means trouble (s2.10.2, 4 cards). TypeScript, content, Vitest and both browser sizes checked. Next, 10B3.
- [x] 10B3 · A van arrives during closing (s2.10.3, 7 cards). TypeScript, content, Vitest and both browser sizes checked. Next, 10C1.
- [x] 10C1 · A clean trip on the test sheet (s2.ld.10C1, 4 cards). TypeScript, content, Vitest and both browser sizes checked. Next, 10C2.
- [x] 10C2 · Two calls after handover (s2.10.4, 6 cards). TypeScript, content, Vitest and both browser sizes checked. Next, 10C3.
- [x] 10C3 · Return the gate to service in the simulator (s2.ld.10C3, 5 cards). TypeScript, content, Vitest and both browser sizes checked. Next, final-audit.
