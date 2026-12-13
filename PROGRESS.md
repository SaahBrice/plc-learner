# PLC Learner build progress

Resume: say "continue". Brief and style rules: `CLAUDE.md`. Full plan: `~/.claude/plans/jaunty-baking-lobster-of-0456f10a-79e8-4c55-9028-c69706f6e3da.md`
Repo: https://github.com/SaahBrice/plc-learner (public, branch main). Commit + push after each step.

- [x] 0. Scaffold: git, public repo, npm deps, reusable files copied from `~/Desktop/c learner` (not yet adapted)
- [x] 1. Engine core (engine/): tags + I/O image, scan cycle with virtual clock, stdlib FBs (TON TOF TP CTU CTD CTUD R_TRIG F_TRIG SR RS), scenario runner + vitest
- [x] 2. ST: lexer, parser, interpreter, plain-English errors, Monaco ST language + tests
- [ ] 3. Ladder: grid model + evaluator with per-cell power-flow trace + tests
- [ ] 4. Ladder grid editor UI (palette + keys, branches, live power flow, ET/CV on boxes)
- [ ] 5. Plants (plants/): framework, motorStarter, conveyor, tank (4–20 mA), trafficLight, fault hooks
- [ ] 6. Lab page: plant + editor + run/pause/step scan/step phase, tag table, timing diagram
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
