# Stage 2 · Learning ladder at the machine

**Proposal for review · baseline `2083e92`**

The first job is a call lamp at a packing table. Both operators can call for empty trays. A third switch takes the table out of service. If one button still lights the lamp with that switch off, where did the second path join the rung?

That question is the starting point for the editor pilot. A learner can already recognise a branch from Stage 1. Now they need to place it, find the bad join by watching a scan and prove their repair with both operators pressing at once.

## What changes

Keep ten modules. Split them into **40 sub-modules of three short lessons each**. Each row in the outline names the three lessons in order. The third is a working task followed by a short mixed drill. The last task in each module is the project. This gives 120 lessons, 40 practice sets and ten projects, with no extra project lessons added to the total.

Use the existing **substage as a sub-module**. Give each one a module key and render a heading and completion total above each group on the home page. The ring on each sub-module still counts completed lessons. One ordered list continues to drive Next, unlocking and progress. Stage 1 keeps its current map. A learner opening the last exercise from Review lands in the same lesson as on the map.

Three changes to the suggested order matter for prerequisites.

- Teach a block instance before SR and RS in module 3. These are the first stateful boxes the learner will use. Waiting until the timers would leave the latch and edge lessons without that foundation.
- Introduce the conveyor and its two eyes before the first edge or count program. Introduce comparison and arithmetic cells before asking anyone to repair an occupancy count.
- Put the gate warning and star-delta projects after the first interlock lessons. Module 5 teaches the time behaviour on a lamp and oven. Module 7 introduces the hardware the timed sequences will control. Move the mixer fault-memory exercise to the mixer module for the same reason.

## Audit of the current route

The registered course contains **10 substages, 30 lessons and 226 cards**. The handoff listed 27 lessons. The actual lesson counts by substage are 5, 3, 3, 3, 4, 2, 2, 2, 2 and 4. The cards include 88 quizzes and 22 graded exercises. This audit covers all 30 lessons, including worked answers, animation steps and starter programs. Card numbers below are local, zero-based indices as in `?card=3`. Each row groups the gaps that affect that lesson. The last column points to the proposed sub-module where the existing lesson ID will live. Individual cards can move earlier or later.

The boundary is the **registered** Stage 1 ledger in [ledger.ts](../content/stage1/ledger.ts) and [fieldLedger.ts](../content/stage1/fieldLedger.ts). An unused example in a source file does not establish prior teaching. The ledger covers the panel and starter hardware, control and power paths, a scan, basic contacts, branches and coils, Stop priority, jog, sensors, timing charts, ST, types and retention. It does not record editor gestures individually. A familiar word can still need new teaching. A physical coil terminal A1, the device tag -A1 and a block pin named S1 play different roles.

| Existing lesson | Cards | Evidence and teaching gap | ID moves to |
|---|---:|---|---|
| s2.1.1 · Two circuits | 8 | 0–3 repeat much of the bench starter. At 1, introduce direct-on-line and the relationship between the power and control sheets. At 4–6 teach holding a drawing control and picking an element before assessing either. | 2A |
| s2.1.2 · Symbols | 9 | 0 puts the full symbol board and unfamiliar device labels on screen before the tour at 2. Keep the operating examples. Show only the symbol being compared and locate its actual device first. | 2A |
| s2.1.3 · Tags and numbers | 9 | 0 tests the digit rule before 2. Stage 1 covered example pairs. Teach contact position, function digits, extra auxiliaries, the trip pair 97–98 and local tag letters before 4–8. | 2A |
| s2.1.4 · Contact mirror | 8 | 0 introduces paths and the contact list together. 1–2 add the oven and a heater permissive. Trace one remote use on the familiar starter before finding the fan contact in a new cabinet. | 2B |
| s2.1.5 · Tracing | 8 | 1–5 jump from coloured paths to meter readings. Stage 1 taught continuity. Voltage relative to M, voltage across a contact and hidden potentials need their own demonstrations. | 9A |
| s2.2.1 · PLC drawing | 9 | 1–2 ask for a module and terminal interpretation before the guide at 3. The exercise at 8 needs a clear distinction between command, output LED and returned feedback. | 2B |
| s2.2.2 · Translation | 9 | 2–3 present a literal copy before 4 gives a method. Model the fan input and the meaning of its bit first. Keep 8 as a complete oven translation. | 2C |
| s2.2.3 · Double writes | 8 | 0 combines the selector, a broken two-rung program and editor operation. Use the panel to expose a second write before the repair on the wired starter. | 1D |
| s2.3.1 · Set and Reset | 9 | 1 predicts the two coil symbols before 2. At 5–8 the learner must choose SR or RS, name an instance and connect several pins without a block lesson. | 3D |
| s2.3.2 · Supply loss | 9 | 1–4 distinguish a field supply dip from a restart at 5. Separate the two tests and give the learner a trace of command, feedback and restored power. | 3E |
| s2.3.3 · Fault memory | 7 | 1 brings in the mixer before its guard and stop chain are explained. Keep 3–6 after the mixer tour and a demonstration of acknowledge versus cause cleared. | 8B |
| s2.4.1 · Counting scans | 9 | 0–1 use ADD and the entry eye straight away. 4 names two trigger blocks together. 8 requires an exit event, SUB and a count comparison. Teach those operations separately. | 4D |
| s2.4.2 · One button | 7 | 1–4 depend on reading an old value and storing one pulse for two consumers. Give the pulse its own trace before the toggle problem. | 4E |
| s2.4.3 · Fresh Start | 8 | 1–5 combine reset priority, a one-scan pulse and slow physical feedback. Let the learner measure the gap before trying to bridge it. | 4E |
| s2.5.1 · TON | 8 | 0–3 move directly to the box, four pins and a timing prediction. Begin with the dial and timed contact. Teach reset before the discrepancy timer at 5–7. | 5B |
| s2.5.2 · Warning | 8 | 1 already drives a reversing gate. 2–7 add stored requests, permission, a warning and two flashing timers. Separate timer coordination from the gate application. | 7D |
| s2.5.3 · TOF and TP | 7 | 1–2 introduce two blocks on one comparison chart. The delayed drop and a fixed pulse need their own traces, interrupted inputs and repairs before comparison. | 5C |
| s2.5.4 · Star-delta | 7 | 0–2 need a motor terminal-board view and three linked contactors. 3–6 require interlock reasoning currently taught later. Separate hardware states from timed changeover. | 7E |
| s2.6.1 · Batch | 7 | 1–2 cover CTU. At 5–6 the rung also has to remember a finished pallet, count departures and manage a flashing signal. Prove a single count first. | 6D |
| s2.6.2 · Both ways | 6 | 0–2 introduce CTD and CTUD before independent timing charts. 3–5 add initial conditions, coincident events and a multi-row editor layout. | 6C |
| s2.7.1 · Reversal | 8 | 0–3 need the contactor pair and its mechanical link before a conflicting command. At 4–7 give the rest interval its own test. | 7B |
| s2.7.2 · Protection layers | 7 | 0–3 introduce welded contacts and feedback. Distinguish a physical mirror contact from the contact list under a coil. 5–6 move on to travel time. | 7C |
| s2.8.1 · E-stop | 9 | 1–2 ask for a failed-output prediction before 3 explains the independent path. 5–8 also depend on first-scan state and reset logic. Start with the simulated relay. | 8A |
| s2.8.2 · Fail-safe | 6 | 1–3 combine guard polarity, broken wires and the program response. Bring the limits at 4 forward and separate each fault before the inherited program at 5. | 8C |
| s2.9.1 · Voltmeter | 7 | 1–3 require probe placement with colours hidden. Teach choosing a reference and reading the display first. Add a separate isolated continuity test for ambiguous readings. | 9A |
| s2.9.2 · Missions | 7 | 1–4 have useful hidden plant faults. 5–6 switch to a program defect. Teach how to record expected versus measured behaviour and reproduce the first wrong scan. | 9C |
| s2.10.1 · Specification | 8 | 1 gives the whole job at once. 3–5 rely on the gate limits and beam polarity. Map each requirement to a field signal and an observable test before the full cycle. | 10A |
| s2.10.2 · Movement | 3 | 0–2 jump from inherited logic to a large task. Split request arbitration, warning and latched faults into separately tested changes. | 10B |
| s2.10.3 · Automatic close | 4 | 1–3 combine dwell, beam interruption and rung order. Trace the old close request through one beam event before adding automatic requests. | 10B |
| s2.10.4 · Commissioning | 7 | 2–5 give two strong fault cases. 6 signs off in prose. Require a repair, a repeat test and a clean complete cycle before sign-off. | 10C |

## Proposed teaching order

Codes such as 1A are map labels. They do not replace stored IDs. Each lesson finishes with something the learner can make work. Each sub-module ends with a graded task and a three-question drill. Lesson counts follow the concept. The drill asks for a prediction, a diagnosis and a transfer to a different case. Two questions revisit earlier sub-modules, starting with Stage 1 in the first set. The review column gives the main recall target. A project replaces the final ordinary practice task of its module.

### 1 · Ladder editor and first rungs · pilot

| Sub-module | Lesson 1 | Lesson 2 | Lesson 3 · practice | Recall |
|---|---|---|---|---|
| 1A · Work the editor | Place a contact and coil, assign tags, run and stop the lamp | Insert a wire and branch, delete a cell and repair the join | Restore a two-station call panel with a common service switch | Stage 1 lamp and parallel paths |
| 1B · Follow a path | Step one scan and read the live colours against the input table | Put a common permission before or after a fork | Find why the second station can still call with service off | 1A joins |
| 1C · What a contact asks | Compare the NC block, its LED and the stored bit | Choose plain or slashed bars from the required behaviour | Correct a maintenance panel that reports a broken Stop wire as healthy | 1A editing and 1B paths |
| 1D · Who writes last | Add and reorder rungs, then catch a stale lamp value | Trace two writers and combine their requests | **Project** Repair Run and Jog on the starter and verify the stop path in both modes | 1B branches and 1C polarity |

The [implemented pilot](stage2-pilot/README.md) has three lessons in 1A, two in 1B, three in 1C and four in 1D. In 1B the second lesson combines the bypass and the repair. In 1D a separate lesson introduces the Run/Jog selector and K1 feedback before the project.

The first editor lesson is guided. Its Run and Step demonstration shows the difference between a true input, a conducting path and an energised coil. The second lesson teaches row creation and both joins before the first independent ladder exercise. In 1D the starter uses the Stage 1 device view, an explicit tag key and a basic panel of controls. The full wired drawing opens in module 2. The pilot review includes screenshots of the editor, a live branch, the NC comparison, a failed test, its repair and the project.

### 2 · From the drawing to ladder

| Sub-module | Lesson 1 | Lesson 2 | Lesson 3 · practice | Recall |
|---|---|---|---|---|
| 2A · Locate the device | Match the starter cabinet to two sheets | Read contact positions, function digits and trip indications | Find the spare contact for a trip lamp and prove the lamp works | 1C polarity |
| 2B · Follow a reference | Read path numbers and the contact list under a coil | Follow a cross-reference to a PLC terminal and back through feedback | Locate a commanded starter whose feedback never arrives | 2A terminal pairs |
| 2C · Translate one path | Meet the oven fan, heater and selector at the cabinet | Translate one fan path, then add its feedback permission | **Project** Port the oven drawing and prove loss of fan permission removes the heat request | 1D ownership and 2B references |

### 3 · Memory

| Sub-module | Lesson 1 | Lesson 2 | Lesson 3 · practice | Recall |
|---|---|---|---|---|
| 3A · Seal-in | Trace the first scan after Start | Compare a command seal with a feedback seal | Keep a pump running after release and test a missing pickup | 2B feedback |
| 3B · Set and Reset coils | Add a local Boolean and set an inspection flag | Reset it and predict simultaneous writes | Store a rejected part until acknowledgement and prove which event wins | 1D write order |
| 3C · Function-block instances | Follow a stateful call as a C struct plus update function | Name two instances, bind pins and watch their separate state | Repair two stations that share one memory by mistake | 3B stored bits |
| 3D · Latch priority | Connect SR and trace both requests together | Rebuild with RS and compare the same scan | Make Stop win on the starter under simultaneous requests | 3B coil order and 3C pins |
| 3E · Loss of power | Cut the simulated field supply while the PLC stays on | Power-cycle the controller and compare retained history | **Project** Restore the water-plant starter without an unintended restart after a dip | 3A seals and 1C Stop |

Before SR appears, the instance lesson uses a familiar stored call implemented twice in a transparent teaching model. The two memory records are visible beside the C update function. The first IEC block gets its own pin lesson and timing chart in 3D.

### 4 · Edges

| Sub-module | Lesson 1 | Lesson 2 | Lesson 3 · practice | Recall |
|---|---|---|---|---|
| 4A · One object, many scans | Move a carton through the entry and exit eyes | Save the previous sample and compare it with the new one | Produce a single arrival indication for a long carton | 1D order and 3B memory |
| 4B · Rising events | Place a P contact and watch its one-scan result | Wire R_TRIG and trace CLK and Q | Trigger one inspection per arriving carton, including a long blockage | 3C instances |
| 4C · Falling events | Follow the trailing edge with an N contact | Wire F_TRIG and trace release through the next scan | Mark a dispatch only when the carton has left the eye | 4B arrival |
| 4D · Occupancy | Add and subtract once with arithmetic boxes | Compare the stored count with zero and a capacity limit | Keep the belt moving until the last carton leaves | 4A eye position and 4C release |
| 4E · One press, one decision | Store a pulse once for a two-state light | Bridge the time between a fresh Start and feedback | **Project** Require release and a fresh press after Stop on the starter | 3A feedback and 4B edges |

### 5 · Timers

| Sub-module | Lesson 1 | Lesson 2 | Lesson 3 · practice | Recall |
|---|---|---|---|---|
| 5A · Timing at the panel | Turn a timer relay dial and watch its contact | Match the dial, timing mark and elapsed interval on a trace | Set a simulated delay that rejects a short disturbance and accepts a sustained signal | 2A terminals and 4B edges |
| 5B · TON | Connect IN and PT, then read ET and Q | Drop the input just before expiry and repair a timer that resets every scan | Supervise delayed feedback without a nuisance alarm during normal pickup | 3C instances and 2B feedback |
| 5C · TOF | Follow a fan after the heat request ends | Reassert the input during run-on | Keep the oven fan running after heat ends and test a cancelled restart | 2C oven and 5B timing |
| 5D · TP | Trigger a pulse and release the button early | Try another edge during the pulse and after expiry | Give a package a single marking pulse despite a gap in its outline | 4B events and 5C drop-out |
| 5E · Coordinating timers | Pass one timer’s result to a second instance | Build a flasher and restart it in a known phase | **Project** Run a warning cycle with a flashing pilot before an oven fan starts, then test cancellation | 3C isolation and 5B reset |

### 6 · Counters

| Sub-module | Lesson 1 | Lesson 2 | Lesson 3 · practice | Recall |
|---|---|---|---|---|
| 6A · CTU | Follow one carton into CU and watch CV | Set PV, observe Q and try reset during an arrival | Count passed inspections and reset between orders | 4B rising edges |
| 6B · CTD | Load a rivet magazine and follow CD | Read the empty output and try load during a feed | Warn when a simulated magazine empties and prove a fresh load | 6A preset and 3C pins |
| 6C · CTUD | Trace simultaneous arrival and departure | Test startup with clear and occupied eyes, then compare load and reset | Replace the belt arithmetic with a two-way counter and verify full and empty indications | 4C falling edges and 4D count |
| 6D · Batch handover | Decide where a carton becomes part of a pallet | Separate a completed batch from a new order | **Project** Complete a pallet of four, flash the change signal and prevent a fifth departure | 5E flasher and 6A reset |

### 7 · Interlocks and motion

| Sub-module | Lesson 1 | Lesson 2 | Lesson 3 · practice | Recall |
|---|---|---|---|---|
| 7A · Opposing directions | Inspect the gate, its limits and the paired contactors | Watch the mechanical link move, then find the opposing electrical contacts | Trace which simulated path refuses the second direction | 2B references and 1C polarity |
| 7B · A reversal request | Separate direction requests from output permissions | Time the interval when both commands are off | Reverse the simulated gate through a rest interval and test conflicting requests | 5B reset and 3A holding |
| 7C · Missing confirmation | Compare an auxiliary and a mirror contact on the physical pair | Compare a slow journey with a missing limit on a timed trace | Detect a stalled trip and store the fault until acknowledgement | 3B fault state and 5B supervision |
| 7D · Warning before motion | Start a warning from a stored request | Cancel during warning and test a change of direction | Give the gate a full visible warning from either end | 5E flasher and 7B permissions |
| 7E · Star-delta | Match the motor terminal board and three contactors to the drawing | Follow main, star, open interval and delta on a time chart | **Project** Commission the simulated changeover and test a conflicting command | 5E cascade and 7A exclusions |

### 8 · E-stop and fail-safe behaviour in simulation

Every page in this group identifies the machine as a teaching simulation. The examples are unsuitable as a safety design or commissioning procedure for real equipment.

| Sub-module | Lesson 1 | Lesson 2 | Lesson 3 · practice | Recall |
|---|---|---|---|---|
| 8A · Independent stop path | Inspect the mixer, mushroom, guard and safety relay | Follow the separate status and output paths with a simulated stuck output | Prove release, reset and start are separate events | 7C feedback and 1C polarity |
| 8B · Fault acknowledgement | Reproduce an intermittent overload | Keep the fault visible after the cause clears | Give the mixer a fault record that refuses acknowledgement during an active trip | 3B memory and 3E retention |
| 8C · Healthy signals | Compare the guard signal with a broken conductor | Follow initial state and reset after simulated power returns | **Project** Correct the inherited mixer logic and replay every stop and restart case | 4E fresh Start and 8A reset |

### 9 · Troubleshooting

| Sub-module | Lesson 1 | Lesson 2 | Lesson 3 · practice | Recall |
|---|---|---|---|---|
| 9A · Voltage | Put two probes on the simulated bench and identify the reference | Compare terminal potentials with the voltage across a contact | Find the first unexpected reading on a starter with colours hidden | 2A terminal pairs and 2B paths |
| 9B · Continuity | Select continuity on the isolated virtual bench | Compare a broken lead with a parallel return path | Locate a hidden interruption and prove the simulated repair | Stage 1 meter and 1B branches |
| 9C · Wiring or program | Compare input, command, feedback and movement on a hidden mixer fault | Find the first wrong scan when all the wiring checks pass | **Project** Diagnose the slurry pump, repair the gate program and repeat the failing tests | 5B supervision and 7C travel |

### 10 · Yard gate checkpoint

| Sub-module | Lesson 1 | Lesson 2 | Lesson 3 · practice | Recall |
|---|---|---|---|---|
| 10A · Specification | Walk the gate, beam, limits and warning beacon | Map each numbered requirement to an observation and acceptance test | Build a test sequence that catches a reversed limit and a missing warning | 7A hardware and 7D timing |
| 10B · Controller | Integrate movement, warning and fault handling | Add automatic close and trace an interrupted closing request | Pass the beam, dwell, reversal and timeout scenarios together | 1D order and 7B reversal |
| 10C · Commissioning | Run the nominal cycle and record the evidence | Reproduce two hidden commissioning faults and isolate each cause | **Project** Restore the simulated gate and pass a fresh full cycle plus fault retests | 8C restart and 9C diagnosis |

## Device views and animations

Start at the machine. Give the learner one thing to operate, zoom into what moves, then place the device beside the symbol and terminal markings. Use the same state to drive the physical view, drawing, program and sound. Keep the existing mute preference and give each audible event a visible equivalent. All new field work takes place in simulation.

| First use | Device view | Movement and connection to the lesson |
|---|---|---|
| 1A–1D | Reuse the two-station panel, button section, indicator and starter | Link one finger press to contact, LED, input copy, live rung and lamp. Freeze at a bad branch join. Show both writes to one output during a single scan. |
| 2A–2C | Reuse the cabinet and wired oven. Add a close view of the auxiliary stack, fan and heater | Select a physical marking to find its drawing location. Follow the coil’s reference to a remote contact. Show a missing return signal alongside a valid command. |
| 3A–3E | Starter supply and contactor flag beside a memory table | Compare loss of field voltage with controller restart. Animate two instance records, including which one changes when a pin is pulsed. |
| 4A and 6A–6D | Reuse the conveyor, add close-ups of both eyes, carton edges, pallet and magazine | Pause with a carton across the beam. Step several scans, then move the trailing edge past the receiver. Link one physical crossing to one event, count and pallet position. |
| 5A | Rotatable DIN-rail timer relay with range selector, dial and marked changeover terminals | Turn the dial, follow elapsed time, observe delayed transfer and match the moving contact to its timed symbol. Use the markings of the depicted relay. |
| 7A–7D | Gate drive, paired reversing contactors, mechanical interlock and feedback close-up | Reveal carrier movement and the mechanical link. Compare requested direction, actual pickup and the limit reached. Highlight the matching symbol on the gate sheet. |
| 7E | Three-contactor starter and motor terminal board | Identify each contactor on the model, drawing and trace. Pause in each state and make the all-open changeover interval for the two changeover contactors visible. |
| 8A | Mixer with guard, mushroom and dedicated safety-relay model | Show the simulated relay state, feedback, reset indication and separate PLC observation. Keep release and restart visibly distinct. |
| 9A–9B | Extend the bench meter with a voltage selector, two movable probes and a separate isolated continuity fixture | Keep the contacts and display in view together. Reveal the expected readings only after the learner commits to a measurement. |
| 10A–10C | Reuse the yard gate with close views of the beam, end stops, limits, drive and beacon | Replay a vehicle arrival, interrupted closure and failed journey. Synchronise the field view, request bits, measured time and requirement under test. |

### Timing charts and the block editor

Each of the ten blocks in [the simulator library](../engine/stdlib.ts) gets a separate stepped timing diagram. Start with one changing input. Reveal the second input or preset, then the stored value and output. Let the learner pause, replay and step one scan. Show output pin names in the context of their instance. Keep the trace and the actual block call in agreement.

| Block | Inputs → outputs | Event to freeze |
|---|---|---|
| SR | S1, R → Q1 | Set and reset both present |
| RS | S, R1 → Q1 | Same requests, different winner |
| R_TRIG | CLK → Q | First high sample and the next held sample |
| F_TRIG | CLK → Q | First low sample following a high |
| TON | IN, PT → Q, ET | Drop just before the preset |
| TOF | IN, PT → Q, ET | Input returns partway through run-on |
| TP | IN, PT → Q, ET | Second request during the pulse |
| CTU | CU, R, PV → Q, CV | Count and reset on one scan |
| CTD | CD, LD, PV → Q, CV | Load coincides with a decrement |
| CTUD | CU, CD, R, LD, PV → QU, QD, CV | Both edges together, then a restart |

## Implementation after approval

1. **Ledger first.** Give every Stage 2 card an ordered list of prerequisites and introductions before writing its prose. Start from the completed Stage 1 set. Scope pins by block type and tags by drawing. Treat a coil, a Set coil, an output pin and an editor tool as separate concepts. Include terminal groups, reference marks, colour legends and actions such as selecting a cell, adding a row, joining left or right, binding a pin and inspecting a trace.
2. **Check the rendered task.** Extend [prerequisites.ts](../scripts/prerequisites.ts) and [check-content.ts](../scripts/check-content.ts) so omitting a Stage 2 declaration fails. Check the entire ordered route even for a filtered run. Inspect editor cells, visible diagram elements, captions, step notes, quiz options, answers, hints and solution programs. Hide tools and labels that would introduce future material. Add negative tests for early pins, an undeclared action, a missing chart and an advanced construct in a solution.
3. **Protect progress.** Preserve all 30 lesson IDs at their anchor lessons and keep surviving quiz and exercise IDs even when cards move. Maintain a before/after ID inventory including the existing 88 quizzes and 22 exercises. Map any necessary change before loading progress or missed items. A completed anchor stays accessible while new lessons remain available to learn. Keep scenario grading, retries, Review, drills and the early-solution star cap. The three-question sets draw only on concepts available at that point.
4. **Build the pilot.** Implement module 1 and the grouped home map. Add the WebGL notice to the plant and button fallbacks. Give the equipment viewer a useful flat illustration below the same notice. Suggested copy is “3D could not start in this browser. Turn on graphics acceleration or try another browser.” Keep intentional 2D mode free of the warning. Test both successful and deliberately unavailable WebGL.
5. **Verify each lesson.** Run `npx tsc --noEmit -p .`, `npm run check-content` and `npx vitest run`. Capture every card at 1500 × 1000 and 1280 × 840. Check normal, answer, retry, solution and result states with labels at least 15 px. Keep controls, the active view and navigation on screen. Use switchable views for longer drawings and traces. Read each card from the perspective of someone who knows only the preceding lessons. Update `PROGRESS.md`, commit and push after every lesson.
6. **Review points.** Approve this outline first. Review the completed twelve-lesson pilot with screenshots next. Once the pilot is accepted, finish modules 2–10 without further review stops. Check the Stage 3 entry point and drill generator against the final ledger and lesson order.


## Pilot progress inventory

The baseline at bf6beba has 30 lesson IDs and 110 graded item IDs. All survive once each. The pilot adds 11 lessons, 19 quizzes and three exercises. The existing path follows the pilot while modules 2–10 await the next phase.

| Location | Saved IDs |
|---|---|
| 1A | s2.edit.1 through s2.edit.3 |
| 1B | s2.edit.4 and s2.edit.5 |
| 1C | s2.edit.6 through s2.edit.8 |
| 1D | s2.edit.9 through s2.edit.11 and the existing s2.2.3 |
| Pump project | s2.2.3.ex1, s2.2.3.q1 and s2.2.3.q2 retained, s2.2.3.q3 added |

All five original project scenarios and the prediction times are unchanged. Extra checks cover simultaneous Start and Stop in Run and an overload during Jog. The exercise assumes Start is released before resetting the overload. This simulation does not establish restart prevention with Start held.
