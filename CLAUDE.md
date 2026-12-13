# Automation Course: project brief

## The learner
An electronics-engineering MSc graduate who programs but has **no PLC or automation background**. Teach PLC and SCADA from zero, as to a newbie, without being slow: move fast through anything that maps to programming they already know, and go deep on what is specific to automation. They have little time. They have already built and used a sister project, `~/Desktop/c learner`, a C-for-embedded course at https://github.com/SaahBrice/c-learner. Reuse its architecture and lessons learned, not its content.

## Decisions (2026-12-13)
- **Standard:** vendor-neutral **IEC 61131-3** only: LD, ST, FBD, SFC. No Siemens or Allen-Bradley specifics for now; vendor specialisation comes later.
- **Hardware:** simulator only for now. Later, a real board running OpenPLC (Arduino or ESP32) once the learner reaches that level.
- **Format:** same model as c learner, a local web app with lessons as cards, animations, quizzes with retries, graded exercises, saved progress and a review page. The core here is a **simulated plant** the learner's PLC program actually drives.

## Proposed platform (to confirm with the user in plan mode before building)
- An in-browser PLC engine with a visible scan cycle (read inputs, then execute, then write outputs) that can be stepped one scan at a time.
- A ladder editor with live power-flow animation, and a Structured Text editor.
- A virtual plant: conveyor and sensors, tank with pump and valves, traffic light, mixer, motor starter. Grading runs scenario tests (inject inputs over time, check outputs and timing).
- Timing diagrams for timers, counters and edges; fault-injection troubleshooting missions.
- A SCADA/HMI layer over the same plant: tags, screens, alarms, trends, and later real Modbus TCP.
- Proposed roadmap:
  1. Foundations: I/O, 24 V, PNP/NPN, 4–20 mA, relay logic, scan cycle
  2. Ladder: seal-in, set/reset, edges, timers, counters, interlocks, E-stop and fail-safe
  3. ST, SFC, state machines, analog scaling, PID intro
  4. Machine projects
  5. Communication: Modbus, OPC UA, MQTT
  6. SCADA/HMI: ISA-101, ISA-18.2, historians, IEC 62443 basics
  7. Bridge to OpenPLC, CODESYS and FUXA

## Style rules (user's standing preferences; all still apply)
- **Replies:** short, with at most two levels of structure at once. Never stack title, subtitle, sections and bullets.
- **Cards:** a label or title plus its text only. Exercise cards show only a "Challenge" badge and the task, with no extra title.
- **UI:** white and flat, with no shadows or glows anywhere, animations included. Emphasise with borders and colour fills. Only the code editor is dark. Fonts are large: 18 px base, about 20 px for lesson text.
- **Teaching:** teach as "the best teacher ever". No trivial exercises; tasks are real machine and process problems.
  - Explanations run slightly longer where needed and give context and the why.
  - Prose is human and expressive: connected sentences, motivation before mechanism, and analogies to electronics the learner knows. Not punchy one-liners or bullet dumps.
- **Lesson structure:** engineer each lesson for its concept. Vary the openings (a real plant fault, predict-first, run it and see, a broken first attempt) and interleave quizzes. Never a fixed text, animation, text template.
- **Animations:** "top notch explanatory" and looped. Step notes give context and the why, with worked-logic panels.
  - An animation's intro text is the opening of step 1's note, not a caption above the animation.
- **Glossary:** jargon terms appear in bold green with a hover definition, first use per card.
- **Exercises:** "see solution" is always available. Opening it before passing caps the stars. Solutions use only concepts already taught.
- **Continuity:** the user says "continue" to resume. Keep a PROGRESS.md checklist updated after every step, commit and push regularly, and verify with real checks and screenshots before ticking anything.
