// Stage 1.4: Analog signals. 0–10 V versus 4–20 mA, live zero, raw counts to engineering units.
import { ramp, st } from '../helpers';
import type { Substage } from '../types';

export const s1_4: Substage = {
  id: 's1.4',
  title: 'Analog signals',
  desc: 'Why industry measures with 4–20 mA current loops, how a broken wire announces itself, and how raw counts become a level in percent.',
  lessons: [
    {
      id: 's1.4.1',
      title: 'Why 4–20 mA',
      cards: [
        {
          type: 'text',
          title: 'The tank that read empty while it overflowed',
          body: `A chemical plant measured the level of a storage tank with a transmitter that put out 0 to 10 V: 0 V for empty, 10 V for full. It worked for years. One night a forklift crushed the cable. The voltage at the PLC dropped to 0 V, and the PLC read the tank as **empty**. Its program did exactly what it should for an empty tank: it opened the fill valve wide. By morning the tank had overflowed into its concrete bund.

Nothing in the PLC was faulty, and nothing in the program was wrong. The trouble is that **0 V is a perfectly legal value** in a 0–10 V signal. A dead cable and an empty tank look identical, so the PLC had no way to know that it had gone blind.

The process industry’s answer is the 4–20 mA current loop, and the key is in the first number. Zero is not 0 mA; zero is 4 mA. A healthy loop never carries less than about 4 mA, so 0 mA cannot mean "empty". It can only mean "broken". That offset is called a **live zero**.`,
        },
        {
          type: 'animation',
          body: 'Here is that night on a scope, with time squeezed from hours into seconds. The fill logic is simple: open the valve when the level reads below 20 %, close it above 80 %.',
          anim: {
            kind: 'timing',
            duration: 20000,
            signals: [
              { name: 'true level (%)', type: 'REAL', points: [[0, 70], ...ramp(4000, 70, 14000, 100, 500)], range: [0, 115], guides: [{ v: 100, label: 'brim' }], tall: true },
              { name: 'signal (V)', type: 'REAL', points: [[0, 7], [4000, 0]], range: [0, 10] },
              { name: 'PLC level (%)', type: 'REAL', points: [[0, 70], [4000, 0]], range: [0, 100] },
              { name: 'FILL_VALVE', type: 'BOOL', points: [[0, false], [4000, true]] },
            ],
            steps: [
              { upTo: 3800, note: 'Evening. The tank is 70 % full, the transmitter puts out 7 V, and the PLC reads 70 %. Between 20 and 80 % the fill valve stays as it is: closed.', calc: '7 V × 10 %/V = 70 %' },
              { upTo: 6000, mark: { at: 4000, label: 'cable crushed' }, note: 'The forklift crushes the cable. The voltage at the card falls to 0 V, and 0 V is a perfectly legal reading: it means empty. The PLC reads 0 %, which is below 20 %, so it opens the fill valve, exactly as programmed.', calc: '0 V → 0 % → below 20 % → FILL_VALVE := TRUE' },
              { upTo: 20000, mark: { at: 14000, label: 'overflow' }, note: 'The real level climbs while the PLC goes on reading a steady, plausible 0 %. Nothing in the data looks wrong. At the brim the tank overflows, and it goes on overflowing: the program is still waiting for the level to pass 80 %.' },
            ],
          },
        },
        {
          type: 'text',
          title: 'Why a current and not a voltage',
          body: `In a loop the transmitter does not produce a voltage: it controls the **current** flowing around a series circuit made of the 24 V supply, the cable, the transmitter and the input resistor in the PLC card. You know what Kirchhoff says about a series circuit: the current is the same everywhere. So the resistance of 300 metres of thin cable, a corroded terminal or a long run through a cable tray changes the voltages around the loop, but not the current that the card measures, as long as the supply has enough voltage in hand.

Noise is the second reason. The card’s input resistance is low, typically 250 Ω or less, so a stray voltage induced along the cable drives almost no current into it, whereas a high-impedance 0–10 V input picks up everything.

And the 4 mA floor has a practical side too. Most field **transmitters** are two-wire devices powered by the loop itself: their electronics live on the small current that always flows. At 0 % they still need a few milliamps to run, so the signal starts at 4.`,
        },
        {
          type: 'animation',
          body: 'Here is a level loop on the sump tank: a 24 V supply, a two-wire level transmitter LT, a meter in series and the PLC’s **analog input** card. Watch the loop current, the card’s **raw counts** and the level the program computes from them.',
          anim: {
            kind: 'loop',
            steps: [
              { level: 0, note: 'Empty tank. The transmitter lets 4 mA flow, the live zero. The card converts the current to a number: 5530 counts, which the program scales to 0 %.', calc: 'I = 4 mA + 16 mA × 0.00 = 4.00 mA' },
              { level: 25, note: 'A quarter full: 8 mA. The relationship is a straight line from 4 mA to 20 mA.', calc: 'I = 4 mA + 16 mA × 0.25 = 8.00 mA' },
              { level: 50, note: 'Half full: 12 mA. Not 10 mA: half of the 16 mA span sits on top of the 4 mA zero.', calc: 'I = 4 mA + 16 mA × 0.50 = 12.00 mA' },
              { level: 100, note: 'Full: 20 mA, and 27648 counts on this card.', calc: 'I = 4 mA + 16 mA × 1.00 = 20.00 mA' },
              { level: 'break', note: 'Now a forklift cuts the cable. The current drops to 0 mA, far below the live zero. The raw value collapses and the scaled level becomes −25 %: no real tank can be −25 % full, so the program knows the measurement is gone.', calc: 'I = 0 mA < 3.8 mA → not a level, a fault' },
            ],
          },
        },
        {
          type: 'quiz',
          id: 's1.4.1.q1',
          quiz: {
            kind: 'mcq',
            question: 'A level transmitter is moved to a tank 300 m away, adding 15 Ω of cable resistance to its 4–20 mA loop. The supply has plenty of voltage in hand. How does the reading change?',
            options: ['It reads lower, because the cable drops some of the signal', 'It reads higher, because the card sees more resistance', 'It does not change: the current is the same everywhere in a series loop', 'It becomes noisy and unusable'],
            answer: 2,
            explain: 'The transmitter regulates the loop current, and a series loop has one current. Extra cable resistance only uses up a little more of the supply voltage. This immunity to wiring is exactly why current loops took over the process industry.',
          },
        },
        {
          type: 'quiz',
          id: 's1.4.1.q2',
          quiz: {
            kind: 'fill',
            question: 'A level transmitter is ranged 0–100 % over 4–20 mA. The tank is 75 % full.',
            template: 'The loop current is ___ mA.',
            answers: ['16|16.0|16.00'],
            explain: '4 mA plus 75 % of the 16 mA span: 4 + 12 = 16 mA.',
          },
        },
        {
          type: 'text',
          title: 'When is a current not a measurement?',
          body: `Between 4 and 20 mA, the current is a level. Outside that band, it is a message. The process industry’s recommendation **NAMUR NE 43** draws the lines most plants use: anything below about **3.8 mA** or above about **20.5 mA** is not a valid measurement. Many transmitters even use this deliberately: when their own electronics detect an internal fault, they drive the loop to 3.6 mA or to 21 mA, so that the PLC knows not to trust them.

So a program that reads an analog signal has two jobs, and the first is the one beginners forget. Before converting the number into a level, check that it **is** a level. If it is not, raise an alarm and fall back to something safe: a backup float switch, a fixed safe output, a controlled stop. Never quietly use the value.`,
        },
        {
          type: 'animation',
          body: 'Here is the whole current range on one graph: loop current across, the level it means up the side. The shaded strips are the NAMUR NE 43 fault bands.',
          anim: {
            kind: 'scale',
            x: { label: 'loop current', min: 0, max: 22, unit: 'mA', ticks: [0, 4, 8, 12, 16, 20] },
            y: { label: 'level', min: -30, max: 115, unit: '%', ticks: [-25, 0, 25, 50, 75, 100] },
            lines: [{ id: 'lvl', label: 'level = (I − 4) × 100 / 16', from: [4, 0], to: [20, 100] }],
            bands: [
              { from: 0, to: 3.8, label: 'fault' },
              { from: 20.5, to: 22, label: 'fault' },
            ],
            steps: [
              { x: 4, note: 'The empty tank: 4 mA, the live zero, gives 0 %. The line runs straight from (4 mA, 0 %) to (20 mA, 100 %).', calc: '(4 − 4) × 100 / 16 = 0 %' },
              { x: 12, note: 'Half full: 12 mA. Half of the 16 mA span, sitting on top of the 4 mA zero.', calc: '(12 − 4) × 100 / 16 = 50 %' },
              { x: 20.3, note: 'A little over the top: 20.3 mA, or 101.9 %. Transmitters may go slightly past 20 mA when the level passes the top calibration point, and this is still a measurement, so it stays outside the fault band.', calc: '(20.3 − 4) × 100 / 16 = 101.9 %' },
              { x: 3.6, note: 'Now the transmitter’s own self-test finds a fault and deliberately drives the loop to 3.6 mA. Put that through the formula and you get −2.5 %: a number that looks almost like a nearly empty tank. Only the band check can tell it apart.', calc: '3.6 mA < 3.8 mA → fault, whatever the formula says' },
              { x: 0, note: 'The cable is cut: 0 mA. The formula gives −25 %, which is impossible. Unlike the 0–10 V tank, this failure can never be mistaken for a level.', calc: '(0 − 4) × 100 / 16 = −25 % → fault' },
              { x: 21, note: 'Some transmitters signal failure upwards instead, at 21 mA or more. Treat that as a full tank and you might stop a pump that was needed. The program checks the band first, and converts only what is a measurement.', calc: '21 mA > 20.5 mA → fault' },
            ],
          },
        },
        {
          type: 'quiz',
          id: 's1.4.1.q3',
          quiz: {
            kind: 'mcq',
            question: 'The level loop of a tank suddenly reads 2.1 mA. What should the program do?',
            options: [
              'Treat the tank as empty and open the fill valve',
              'Treat the value as a fault: raise an alarm and switch to a safe fallback',
              'Keep using the last value forever',
              'Nothing: 2.1 mA is close enough to 4 mA',
            ],
            answer: 1,
            explain: '2.1 mA is below the live zero, so it is not a measurement: the loop is broken, the transmitter has lost power or it is signalling its own failure. Treating it as "empty" is exactly the accident at the start of this lesson.',
          },
        },
      ],
    },
    {
      id: 's1.4.2',
      title: 'Raw counts to engineering units',
      cards: [
        {
          type: 'program',
          body: `A colleague wrote this to show the tank level in percent on the operator screen. The tank is filled to 40 %; run the program and look at **level_pct** in the timing diagram, next to the true **level**. Something is off.`,
          plant: 'tank',
          src: st`
            VAR level_pct : REAL; END_VAR

            (* first try: full raw range = 0..100 % *)
            level_pct := INT_TO_REAL(LEVEL_RAW) / 27648.0 * 100.0;
          `,
          show: ['LEVEL_RAW', 'level_pct', 'level'],
        },
        {
          type: 'text',
          title: 'Two points define the line',
          body: `The analog card does not know about levels. Its ADC turns the loop current into an integer, the **raw value**, and this card, like many, maps 0–20 mA onto 0–27648 counts. (The numbers vary between makers; the card’s manual always has them.) So 20 mA is 27648 counts, but 4 mA is not 0: it is 4/20 of 27648, which is **5530**. Your colleague mapped 0 counts to 0 %, ignoring the live zero, and every reading came out too high.

The cure is the **scaling** you have done for every sensor you ever calibrated: a straight line through two known points. Here the points are (5530 counts, 0 %) and (27648 counts, 100 %):

\`\`\`st
(* level = (raw − raw_at_0%) × 100 / (raw_at_100% − raw_at_0%) *)
level_pct := INT_TO_REAL(LEVEL_RAW - 5530) * 100.0 / 22118.0;
\`\`\`

With the tank at 40 % the loop carries 10.4 mA, the card reads 14377 counts, and (14377 − 5530) × 100 / 22118 gives back exactly 40.0 %.`,
        },
        {
          type: 'animation',
          body: 'Here are both lines on one graph: the colleague’s, through 0 counts, and the right one, through 5530 counts. The strips at either end are the raw values outside 3.8–20.5 mA.',
          anim: {
            kind: 'scale',
            x: { label: 'raw counts', min: 0, max: 30000, ticks: [0, 5530, 13824, 22118, 27648] },
            y: { label: 'level', min: -30, max: 130, unit: '%', ticks: [-25, 0, 25, 50, 75, 100, 125] },
            lines: [
              { id: 'bad', label: '0 counts = 0 %', from: [0, 0], to: [27648, 100], tone: 'bad' },
              { id: 'ok', label: '5530 counts = 0 %', from: [5530, 0], to: [27648, 100] },
            ],
            bands: [
              { from: 0, to: 5253, label: 'fault' },
              { from: 28339, to: 30000, label: '' },
            ],
            steps: [
              { x: 14377, lines: ['bad'], note: 'The tank holds 40 %, so the card reads 14377 counts. The colleague’s line, through (0 counts, 0 %), turns that into 52 %. That is the number on the operator screen.', calc: '14377 × 100 / 27648 = 52.0 %' },
              { x: 14377, note: 'The right line starts at 5530 counts, the live zero. The same 14377 counts give 40.0 %, the true level.', calc: '(14377 − 5530) × 100 / 22118 = 40.0 %' },
              { x: 5530, note: 'An empty tank: 4 mA, 5530 counts. The wrong line says 20 %. The error is biggest at the bottom of the range, exactly where a dry-running pump or an empty tank matters most.', calc: 'wrong: 20.0 %   right: 0.0 %' },
              { x: 27648, note: 'A full tank: the two lines meet at 100 %. If the commissioning test only checked the top of the range, the bug passed it. Always check scaling at two points, and at least one should be near the bottom.', calc: 'wrong: 100.0 %   right: 100.0 %' },
              { x: 0, lines: ['ok'], note: 'And the cut cable: 0 counts lands at −25 %, deep in the fault strip. Check that the value is a measurement before you trust it, as in lesson 1.4.1.', calc: '(0 − 5530) × 100 / 22118 = −25.0 %' },
            ],
          },
        },
        {
          type: 'quiz',
          id: 's1.4.2.q3',
          quiz: {
            kind: 'fill',
            question: 'Two points define every line, whatever the units. A temperature transmitter is ranged −50 to 150 °C over 4–20 mA.',
            template: 'At 12 mA it reads ___ °C, and at 8 mA it reads ___ °C.',
            answers: ['50|50.0', '0|0.0'],
            explain: 'The span is 200 °C over 16 mA, so 12.5 °C per mA, starting from −50 °C at 4 mA. 12 mA is 8 mA above the zero: −50 + 8 × 12.5 = 50 °C. 8 mA is 4 mA above it: −50 + 50 = 0 °C. Half the current span is half the temperature span, not half of 150.',
          },
        },
        {
          type: 'quiz',
          id: 's1.4.2.q1',
          quiz: {
            kind: 'fill',
            question: 'On this card 0–20 mA maps to 0–27648 counts.',
            template: 'A loop current of 12 mA reads ___ counts.',
            answers: ['16589|16588|16588.8'],
            explain: '12/20 of 27648 is 16588.8, which the ADC rounds to 16589. Scaled: (16589 − 5530) × 100 / 22118 = 50 %.',
          },
        },
        {
          type: 'text',
          title: 'Integers bite here too',
          body: `\`LEVEL_RAW\` is an \`INT\`, a 16-bit signed integer, and integer arithmetic in Structured Text behaves exactly as it does in C. Division truncates, so \`(LEVEL_RAW - 5530) / 22118\` is 0 for every level below 100 %. Reordering to multiply first, \`(LEVEL_RAW - 5530) * 100 / 22118\`, avoids that, but multiplying a large raw value by a big factor overflows 16 bits.

The safe habit is to convert to \`REAL\` first with \`INT_TO_REAL(...)\` and do the arithmetic in floating point, with real literals like \`100.0\`. IEC 61131-3 is strict about types: it never silently narrows a \`REAL\` into an \`INT\`, and the compiler tells you when a conversion is missing. Variables of your own are declared at the top of the program, much like C declarations:

\`\`\`st
VAR
  level_pct : REAL;     (* 0..100 % *)
  signal_ok : BOOL;
END_VAR
\`\`\``,
        },
        {
          type: 'quiz',
          id: 's1.4.2.q2',
          quiz: {
            kind: 'mcq',
            question: 'With the tank at 60 %, what does `pct` hold?',
            src: st`
              VAR pct : INT; END_VAR
              pct := (LEVEL_RAW - 5530) / 22118 * 100;
            `,
            options: ['60', '0', '100', '59'],
            answer: 1,
            explain: 'All of it is INT arithmetic. (LEVEL_RAW − 5530) is about 13271, and 13271 / 22118 truncates to 0 before the multiplication by 100 ever happens.',
          },
        },
        {
          type: 'animation',
          body: 'Multiplying first fixes the truncation and walks straight into the other trap. Here are the bits of `(LEVEL_RAW - 5530) * 100` computed in an `INT`, with the tank at 60 %.',
          anim: {
            kind: 'register',
            regs: [
              { name: 'diff', bits: 16, signed: true },
              { name: 'INT × 100', bits: 16, signed: true },
              { name: 'DINT × 100', bits: 32, signed: true },
            ],
            steps: [
              { values: { 'diff': 13271, 'INT × 100': 0, 'DINT × 100': 0 }, hl: { 'diff': [15] }, note: 'At 60 % the card reads 18801 counts, and the difference from the live zero is 13271. It fits in an INT comfortably: 16 bits, bit 15 for the sign, a range of −32768 to 32767.', calc: '18801 − 5530 = 13271' },
              { values: { 'diff': 13271, 'INT × 100': 1327100, 'DINT × 100': 0 }, hl: { 'INT × 100': [15, 14, 13] }, note: 'Times 100 is 1 327 100, which needs 21 bits. An INT keeps only the lowest 16, and the five above them are lost. What is left is 16380. Divided by 22118 that gives 0 %, with the tank at 60 %.', calc: '1 327 100 = 20 × 65536 + 16380\n16380 / 22118 = 0  → "0 %"' },
              { values: { 'diff': 17694, 'INT × 100': 1769400, 'DINT × 100': 0 }, hl: { 'INT × 100': [15] }, note: 'At 80 % it is worse. 1 769 400 wraps to a pattern with bit 15 set, and bit 15 is the sign: the INT now holds −72. An 80 % tank multiplied by a positive number has come out negative. This is the same two’s complement wrap you know from C, and IEC 61131-3 does not trap it either.', calc: '1 769 400 = 27 × 65536 − 72  → −72' },
              { values: { 'diff': 17694, 'INT × 100': 1769400, 'DINT × 100': 1769400 }, hl: { 'DINT × 100': [20] }, note: 'In a DINT, 32 bits, the product fits with room to spare. The integer division still truncates, though: 1 769 400 / 22118 is 79.998, and it comes out as 79. The safe habit stays the one from the text: convert to REAL first, and neither trap can bite.', calc: 'DINT: 1 769 400 / 22118 = 79   (truncated)\nREAL: 17694.0 * 100.0 / 22118.0 = 80.0' },
            ],
          },
        },
        {
          type: 'text',
          title: 'IF, for decisions with two branches',
          body: `The challenge below needs one more construct, and it is the one you expect. Structured Text has an \`IF\` statement, with \`ELSIF\` and \`ELSE\`, closed by \`END_IF\`:

\`\`\`st
IF signal_ok THEN
  PUMP := level_pct > 80.0;
ELSE
  PUMP := FALSE;
END_IF;
\`\`\`

Comparisons are \`>\`, \`<\`, \`>=\`, \`<=\`, \`=\` and \`<>\` (not equal). Note that \`=\` compares and \`:=\` assigns, so the classic C slip of assigning inside a condition cannot happen.`,
        },
        {
          type: 'exercise',
          id: 's1.4.2.ex1',
          exercise: {
            task: `Upgrade the sump pit to analog control. The floats stay fitted as a backup.

- scale \`LEVEL_RAW\` into **level_pct** (REAL, 0–100 %)
- treat the signal as valid only from 3.8 mA upward (5254 counts); while it is not valid, light the **ALARM** beacon
- in **AUTO**, with a valid signal: start the pump above **80 %** and keep it running until the level falls to **20 %**
- in AUTO, with the signal lost: fall back to the float switches (start at the high float, run until the low float uncovers)
- with the selector off, the pump is off`,
            plant: 'tank',
            starter: st`
              VAR
                level_pct : REAL;   (* 0..100 % *)
                signal_ok : BOOL;
              END_VAR

              level_pct := INT_TO_REAL(LEVEL_RAW) / 27648.0 * 100.0;
              PUMP := AUTO AND (LS_HIGH OR PUMP) AND LS_LOW;
            `,
            solution: st`
              VAR
                level_pct : REAL;   (* 0..100 % *)
                signal_ok : BOOL;
              END_VAR

              (* 4 mA = 5530 counts, 20 mA = 27648 counts *)
              level_pct := INT_TO_REAL(LEVEL_RAW - 5530) * 100.0 / 22118.0;
              (* below 3.8 mA the loop is broken or the transmitter has failed *)
              signal_ok := LEVEL_RAW >= 5254;
              ALARM := NOT signal_ok;

              IF signal_ok THEN
                PUMP := AUTO AND (level_pct > 80.0 OR PUMP) AND level_pct > 20.0;
              ELSE
                (* fall back to the float switches *)
                PUMP := AUTO AND (LS_HIGH OR PUMP) AND LS_LOW;
              END_IF;
            `,
            hint: 'The pump with analog thresholds is the same seal-in as with floats: "start condition OR PUMP" AND "keep-running condition". Put that version and the float version in the two branches of an IF on signal_ok.',
            show: ['LEVEL_RAW', 'level_pct', 'signal_ok', 'AUTO', 'LS_HIGH', 'LS_LOW', 'PUMP', 'ALARM', 'level'],
            scenarios: [
              {
                name: 'Pump down on the transmitter',
                steps: [
                  { at: 0, set: { level: 85 } },
                  { at: 10, expect: { level_pct: { min: 84.5, max: 85.5 }, ALARM: false }, note: 'level_pct must match the real level' },
                  { at: 100, within: 100, expect: { PUMP: true }, note: 'Above 80 %: the pump starts' },
                  { at: 5000, expect: { PUMP: true }, note: 'Between 20 % and 80 %: the pump keeps running' },
                  { at: 10300, within: 1200, expect: { PUMP: false }, note: 'Down to 20 %: the pump stops' },
                ],
              },
              {
                name: 'Half full: no start',
                steps: [
                  { at: 0, set: { level: 50 } },
                  { at: 100, expect: { level_pct: { min: 49.5, max: 50.5 }, PUMP: false }, hold: 1000, note: 'At 50 % the pump stays off' },
                ],
              },
              {
                name: 'Transmitter cable cut',
                steps: [
                  { at: 0, set: { level: 95 }, fault: { transmitterWireBreak: true } },
                  { at: 100, within: 100, expect: { ALARM: true, PUMP: true }, note: 'Signal lost: alarm on, and the high float starts the pump' },
                  { at: 8000, expect: { PUMP: true }, note: 'Still pumping on the floats' },
                  { at: 13500, within: 2000, expect: { PUMP: false }, note: 'The low float uncovers: the pump stops' },
                ],
              },
              {
                name: 'Selector off',
                hidden: true,
                steps: [
                  { at: 0, set: { AUTO: false, level: 95 } },
                  { at: 100, expect: { PUMP: false }, hold: 500 },
                ],
              },
            ],
          },
        },
      ],
    },
  ],
};
