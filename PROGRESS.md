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
- [ ] 7. Lesson engine port: program card, predict quiz, scenario-graded exercises, new animations (scan, relay, ladderFlow, timing, wiring, loop), check-content rework
- [ ] 8. Stage 1 Foundations content (content/stage1/, one file per substage)
  - [ ] s1.1 What a PLC is
  - [ ] s1.2 Digital I/O and 24 V
  - [ ] s1.3 Relay logic to ladder
  - [ ] s1.4 Analog signals
  - [ ] s1.5 Tags and memory
  - [ ] s1.6 Checkpoint: pump-station panel
- [ ] 9. Polish + verify (Playwright screenshots against the style rules)

## Notes
- Files copied from c learner still reference C concepts (gcc runner, `output` quiz, Playground). They are adapted in steps 6–7; until then `npm run typecheck` is expected to fail in src/.
- Engine semantics (step 1): a scenario check at time t sees the state *before* that step's `set` is applied, so write expectations a little after the action (or use `within`). Scan = READ → EXECUTE → WRITE → plant.step(scanMs) → time += scanMs. FB hidden state fields start with `_` and may be undefined on the first call (use `!!`).
- ST (step 2): `compileST(src, { globals })` in engine/st/compile.ts. Globals = plant I/O tags (dir 'in' cannot be written). Integer literals adapt (ANYINT); widening INT→DINT→REAL is implicit, narrowing needs X_TO_Y. Division by zero and loops > 200k iterations per scan fault the PLC (runtime PlcError with line). `Runtime` opts.globals declares I/O tags when there is no plant (tests, logic-only exercises). Monaco language id `iecst`, theme `plc-dark`, component src/components/st/STEditor.tsx.
- Ladder (step 3): grid model in engine/ladder/model.ts (cells "r,c"; links "r,b" join row r and r+1 at the left edge of column b). Text notation `ladder(vars, text)` for lessons/tests: `[TAG] [/TAG] [P TAG] [LEVEL > 80] (TAG) (/TAG) (S TAG) (R TAG) {TON T1 PT=T#2s ET=>x} {ADD a 1 -> a} --- .` and a leading `+` = link to the row above at that token's left edge. Boxes cover one row per pin; secondary BOOL pins (CTU.R) take power from their own row unless bound (R=TAG). `compileLadder` gives `lastTrace[rung].pre/post[boundary][row]` for animation and `warnings` (double coil). `engine/program.ts` `compileProgram(src, plantDef)` compiles either language.
- UI (steps 4–6, verified with Playwright 2026-12-13: seal-in built by keyboard, run, Start/Stop on the drawing; ST on the tank with a wire-break fault; phase stepping; all five plant drawings). Lab = src/pages/Lab.tsx; sim loop src/lib/sim.ts (online change keeps same-name variables); debounced compile src/lib/useCompiled.ts (keeps last good program, `stale`). IoTable shows `field X` when the wire differs from the input image. Screenshot helper: scratchpad shot.mjs using Playwright from `/tmp/claude-1000/s/947098244327/scratchpad/pw` (PLAYWRIGHT_BROWSERS_PATH=…/pw/browsers); if that is gone, `npm i playwright` in the scratchpad.
- Still C-only and failing typecheck until step 7: src/components/cards/*, animations/AnimationView, scripts/check-content.ts, content/course.ts. App.tsx currently routes only /lab.
