import type { Scenario } from '../../engine/scenario';
import type { Card, Lesson, Substage, Src } from '../types';
import { pilotRows, type Palette } from './pilotLedger';

const ld = (text: string, palette: Palette): Src => ({ lang: 'ladder', text, palette });
const read = (title: string, body: string): Card => ({ type: 'text', title, body });
const lab = (palette: Palette, text: string, signals: string, body: string, plant = 'panel', broken = false): Card => ({
  type: 'program',
  plant,
  editable: true,
  show: signals.split(' '),
  src: ld(text, palette),
  body,
  broken,
});
function quiz(question: string, options: string[], answer: number, explain: string): Card {
  return { type: 'quiz', id: '', quiz: { kind: 'mcq', question, options, answer, explain } };
}
function lesson(n: number, title: string, cards: Card[]): Lesson {
  const id = n === 12 ? 's2.2.3' : 's2.edit.' + n;
  let q = 0;
  for (const c of cards) {
    if (c.type === 'quiz') c.id = id + '.q' + ++q;
    if (c.type === 'exercise') c.id = id + '.ex1';
  }
  return { id, title, concepts: pilotRows(n), cards };
}
const ONE_MOTOR_COIL = '^(?![\\s\\S]*"kind":"normal","tag":"MOTOR"[\\s\\S]*"kind":"normal","tag":"MOTOR")';

const faulty = '[START] [STOP] [OL] (MOTOR)\n[MOTOR] +.\n\n[JOG] [START] [STOP] (MOTOR)';
const repaired = '[START] --- [STOP] [OL] (MOTOR)\n[MOTOR] [/JOG] +.';
const starterSignals = 'START STOP JOG OL AUX MOTOR LAMP_RUN LAMP_FAULT';
const lessons: Lesson[] = [
  lesson(1, 'Put a switch in charge of a lamp', [
    read(
      'The label says S1',
      `There’s a green lamp above the packing table. When the packer turns S1, the driver at the far end of the aisle should see H1 come on.

On the door, you’d look for the little label under the switch. In the program that name is called a **tag**. Get one digit wrong and you’ll spend the afternoon turning the wrong switch.

Each space on the rung is a **cell**. Click the left cell and press **C** to place a contact. Type S1 in the tag box above the rung. In the next cell, press **O** to place a coil and give it the tag H1.

The letters on the toolbar work like the keys. To remove a part, click its cell and press **Delete**.`,
    ),
    lab(
      'cells',
      '[S1] (H1)',
      'S1 H1',
      `Try the finished rung. Choose **Run** and turn S1 on. Follow the green line to H1. Green shows where the test passed on the last scan.

Choose **Pause** and turn S1 off. The lamp stays on until you click **Step** for one scan. **Reset** puts both the panel and the PLC back at the start. Your edits stay.`,
    ),
    quiz(
      'You turn S1 and nothing happens. S2 lights the right lamp. Which tag would you check first?',
      ['The coil’s tag', 'The contact’s tag', 'The name under H1'],
      1,
      'H1 can already light. The clue is which switch makes it light. Click the contact and see whether it reads S2.',
    ),
    lab(
      'cells',
      '[S2] (H1)',
      'S1 S2 H1',
      `The packer is still reaching for S2. Click the contact, delete it and put S1 in its place. Try both switches with the program running.

Now replace the coil yourself. Can you get H1 to follow S1 again?`,
    ),
  ]),
  lesson(2, 'Give the second table a button', [
    read(
      'Would a gap pass the call?',
      `A second table has arrived. Both packers need to call the driver, and you’ll want some space on the rung to try out their buttons.

**+ Col** adds a column at the right. **− Col** takes the last one off again once it’s empty. If you leave a blank cell between the switch and the lamp, you’ve left a gap.

Select the gap and press **W**. That short piece of wire carries the result across the cell. It asks nothing of the packer. Once the button arrives, you can put a contact there instead.`,
    ),
    lab(
      'paths',
      '[S3] [PB1] (H1)',
      'S3 PB1 PB2 H1',
      `Click PB1 and choose **+ Row**. In the cell below PB1, put a contact called PB2. Click its cell again to leave the tag box. Press **B** to join its left edge to the row above. Press **E** to join the right edge. Press either key again to remove that join. **− Row** removes an empty row.

Turn S3 on and run it. Click the PB2 label below the panel to keep the button down. Click again to let go.`,
    ),
    quiz(
      'PB2 has a line up to PB1 on its left. Its right side ends in space. Which key connects that side to the lamp path?',
      ['B', 'W', 'E'],
      2,
      'With PB2 selected, E takes the result back up to the wire feeding H1. W would replace the button with wire.',
    ),
    lab(
      'paths',
      '[S3] --- (H1)',
      'S3 PB1 PB2 H1',
      `Turn S3 on. The driver sees a call before either packer has touched a button. Can you see why?

Replace the wire with PB1. Build the lower path for PB2 and try each button alone. With S3 on and both fingers off, H1 should be dark.`,
    ),
  ]),

  lesson(3, 'A call from either end of the aisle', [
    read(
      'The driver has gone home',
      `At six the supervisor turns off S3, the **service switch**. The driver has finished for the day. If someone leans on a button after six, the lamp should stay dark.

Try it the other way round, too. Hold a call and turn S3 off. You’ll sometimes catch a mistake that never shows up when you test the buttons one by one.`,
    ),
    task(
      'paths',
      '[S3] [PB1] (H1)',
      '[S3] [PB1] (H1)\n. +[PB2] +.',
      'S3 PB1 PB2 H1',
      `Two packers share a driver. Each has a button, but only PB1 can light the driver’s lamp H1.

- Make either PB1 or PB2 light H1 while held with service switch S3 on.
- Make the lamp go out when both packers let go.
- Turning S3 off must cancel every call.

**Submit** runs a few trials. Each **scenario** tries one sequence of actions. Read the first failed check and try again.

**Start over** restores the original rung. **Hint** appears after two misses. Opening **Solution** before you pass limits this attempt to one star.`,
      'Look at the part both packers need. Where should the paths separate so that both go through S3?',
      calls('S3', 'PB1', 'PB2'),
    ),
    quiz(
      'Both packers are calling. S3 is on. One packer lets go. What does the driver see?',
      ['H1 goes out', 'H1 stays on', 'H1 goes out for one scan'],
      1,
      'The other button still has a route to H1. Nothing has interrupted that route, even for one scan.',
    ),
    quiz(
      'The panel is running. PB1 is down, but the green line stops at S3. Where would you look first?',
      ['At the bulb', 'At PB2', 'At the position of S3'],
      2,
      'Follow the line from the left. With S3 off, the call never gets as far as the fork.',
    ),
    quiz(
      'On a wired panel, the driver has to wait for both packers to press together. How might the two NO blocks have been connected?',
      ['In series', 'In parallel', 'One block left out'],
      0,
      'In series the current has to cross both gaps. One finger closes only one of them.',
    ),
  ]),

  lesson(4, 'Two readings of the same switch', [
    lab(
      'sample',
      '[S1] (H1)',
      'S1 H1',
      `Click **Step** once. Now turn S1 on and leave the PLC paused. How can the two numbers beside S1 disagree?

The **Field column** tells you what’s at the input now. The **Copy column** holds the reading the program took at the start of its last scan. A dash means it hasn’t taken one yet. Click Step again and watch H1.`,
    ),
    quiz(
      'You leave the PLC paused with both readings at 0. Someone presses and releases PB1 before you take the next step. What will that scan read?',
      ['1, because someone called', '0, because the finger is already off', 'It will read both values'],
      1,
      'The input changed twice between readings. By the time the PLC looks, the button is back where it started.',
    ),
    trace('[S3] [PB1] (H1)', [
      [
        { S3: true, PB1: false },
        'The driver is here. Follow the green line through S3. It stops at PB1 because the packer hasn’t called yet.',
        'S3 = 1, PB1 = 0',
      ],
      [
        { PB1: true },
        'This time the finger is still down when the PLC takes its copy. Both tests pass and the driver sees the lamp.',
        'H1 = 1 AND 1 = 1',
      ],
      [
        { S3: false },
        'The packer is still calling. Look under PB1. Its value is true, but there’s nothing coming from the left to pass along.',
        'H1 = 0 AND 1 = 0',
      ],
    ]),
    lab(
      'sample',
      '[S3] [PB1] (H1)',
      'S3 PB1 H1',
      `Turn on service switch S3 and take one step. Press and release PB1 between steps, then take another step. Did the driver see a call?

Try again. This time leave PB1 down until you’ve taken the step. Find the first place the green line changes when you switch S3 off and step again.`,
    ),
  ]),

  lesson(5, 'The call that got through after six', [
    trace('[PB1] [S3] (H1)\n[PB2] --- +.', [
      [
        { PB1: true, S3: false },
        'It’s 6:10. The driver has switched S3 off. PB1 can’t call. Will the same be true at the far table?',
        'PB1 = 1, S3 = 0',
      ],
      [
        { PB1: false, PB2: true },
        'There’s the call. Freeze here and follow the lower wire. It joins after S3. Only the first packer needs permission from the service switch.',
        'PB2 = 1, H1 = 1',
      ],
      [
        { PB2: false },
        'Let go and there’s no sign anything was wrong. That’s why you need to try each table with the desk closed.',
        'PB1 = PB2 = 0',
      ],
    ]),
    read(
      'Stand at the fork',
      `Put a fingertip on S3 and cover it up. Can you still trace a route from the left rail to the lamp? If you can, someone can call without permission.

You can put S3 before the paths split. You can also put it after they meet. On this panel the shorter repair is to bring the lower path back up one cell sooner. A contact in the first column already touches the left rail.`,
    ),
    task(
      'sample',
      '[PB1] [S3] (H1)\n[PB2] --- +.',
      '[PB1] [S3] (H1)\n[PB2] +.',
      'PB1 PB2 S3 H1',
      `The driver has switched S3 off and gone home. Someone at the second table can still light H1.

- Repair the lower path so both PB1 and PB2 need S3.
- With the desk open, either button should light H1 while held.
- Close the desk with both buttons down and check that H1 goes dark.`,
      'Select the lower wire. Use E to remove its right join, then delete the wire. Where should PB2 meet the top row?',
      calls('S3', 'PB1', 'PB2'),
    ),
    quiz(
      'PB2 shows 1 in Field and 0 in Copy. The PLC is paused. What will Step do if the finger stays down?',
      ['Copy changes to 1', 'Field falls to 0', 'Both stay as they are'],
      0,
      'The new scan starts by reading the input. This time the finger is there when the reading happens.',
    ),
    quiz(
      'You deleted a wire but the short upright line on its right stayed behind. How can you take that line out?',
      ['Delete the empty cell again', 'Select that cell and press E', 'Press W twice'],
      1,
      'The join belongs to the boundary between cells. E switches the right join on or off.',
    ),
    quiz(
      'You move S3 from just before the fork to just after the paths meet. What changes for the packers?',
      ['Only PB1 can call', 'Both must press together', 'Neither notices a change'],
      2,
      'Both paths still pass through S3. With the desk open, either button works.',
    ),
  ]),

  lesson(6, 'Why the input is on with nobody there', [
    {
      type: 'bench',
      view: 'symbol',
      title: 'Which pair would you wire to Stop?',
      body: `Turn the button round and find 21 and 22. Leave your finger off the cap. There’s already a way through that lower block.

Press the cap. The same movement that closes 13–14 opens 21–22. On the training panel it’s the lower pair we’ve wired to the red button, PB3. Let’s see what arrives at the PLC.`,
    },
    lab(
      'sample',
      '[PB3] (H1)',
      'PB3 H1',
      `Look at the little input LED beside PB3. With the button released, 24 V reaches the input. That 1 is our **healthy signal**. It tells us the Stop path is closed.

Click Step. The two plain bars ask whether PB3 reads 1, so H1 lights. Press PB3 once below the panel and look at the LED before you step again.`,
    ),
    quiz(
      'The operator has just pushed Stop. The LED is dark but Copy still reads 1. What could explain both readings?',
      ['The button has two NC blocks', 'The PLC hasn’t sampled the change yet', 'The wire has put 24 V on the input'],
      1,
      'The LED follows the terminal. The program still has the reading it took before the operator pressed Stop.',
    ),
    lab(
      'sample',
      '[S1] [PB1] (H1)',
      'S1 PB1 PB3 H1',
      `S1 requests the green ready lamp. It should light only if the Stop path is closed. Someone has given the second contact the tag of the green push button.

Correct the tag. Try S1 with both buttons released, then press the red one. Check the LED and H1 together.`,
    ),
  ]),

  lesson(7, 'A lamp for the open path', [
    read(
      'Which colour would you choose?',
      `The green lamp has been useful at the cabinet. Across the room the packer wants a red light that comes on when the Stop path opens. You’ve still got the very same wire from PB3.

When the wire brings in a 1, the green lamp belongs on. When it brings in a 0, the red lamp belongs on. That second question is what the **slash tool** gives you.

Select the contact and press **/**. Give it the tag PB3 again. Those slashed bars pass a 0 test. You’ll see the editor call them “Normally closed”. The slash tells you which value the program wants.`,
    ),
    trace('[/PB3] (H3)', [
      [
        { PB3: true },
        'The button is out. The TRUE underneath the contact comes from the closed block. The test asks for zero, so the line stops here.',
        'PB3 = 1, H3 = 0',
      ],
      [
        { PB3: false },
        'Press the button. The metal opens and PB3 falls to zero. Follow the green line all the way through the slash.',
        'PB3 = 0, H3 = 1',
      ],
      [
        { PB3: true },
        'Let go. The wire brings back a 1 and the red lamp goes out. The drawing on the rung stays the same throughout.',
        'PB3 = 1, H3 = 0',
      ],
    ]),
    quiz(
      'A spare green lamp should come on while 24 V reaches PB3. Which contact belongs on its rung?',
      ['Slashed bars, because the block is NC', 'Plain bars, because the input reads 1', 'A wire in place of the test'],
      1,
      'Start with the input value you want. The green lamp needs a 1. The letters on the plastic block tell you when that 1 arrives.',
    ),
    lab(
      'inverse',
      '[PB3] (H3)',
      'PB3 H3',
      `H3 is red. At the moment it shines when the operator’s hand is off Stop. Change the test so it warns of an open path.

Run it and press PB3. Can you get the red lamp to come on just as the little input LED goes dark?`,
    ),
  ]),

  lesson(8, 'The red lamp nobody asked for', [
    lab(
      'break',
      '[/PB3] (H3)',
      'PB3 H3',
      `Run the panel. Keep your hands off the red button and choose **Break wire**. See the gap just beyond 22? We’ve disconnected the return lead in the simulation. The button is still out, yet H3 is on.

Choose **Repair wire**. Now press PB3. Compare the two readings with the ones you saw when the lead was loose.`,
    ),
    quiz(
      'The maintenance desk gets only the PB3 bit. It reads 0. What could you honestly put on the display?',
      ['Stop was pressed', 'The cable is broken', 'Stop path open'],
      2,
      'One bit gives you two readings. Both faults in the path and an ordinary press give you the same zero. A more specific message would send someone looking for a cause you haven’t proved.',
    ),
    task(
      'break',
      '[S1] [/PB3] (H1)',
      '[S1] [PB3] (H1)',
      'S1 PB3 H1',
      `The green lamp H1 tells the fitter the Stop path is closed. Yesterday it came on when the return lead came loose. PB3 is the red button on that lead.

- With the desk switch S1 on, light H1 only when the Stop path is closed.
- Check that pressing PB3 or breaking the wire puts the lamp out.
- Leave H1 dark whenever S1 is off.`,
      'Leave S1 on. Which value reaches the input with the button out and a good lead? Choose the test that passes that value.',
      [
        {
          name: 'Press and release',
          steps: [
            { at: 0, set: { S1: true } },
            { at: 100, expect: { H1: true }, note: 'A closed path should light H1.' },
            { at: 200, set: { PB3: true } },
            { at: 300, expect: { H1: false }, note: 'Pressing Stop opens the path.' },
            { at: 400, set: { PB3: false } },
            { at: 500, expect: { H1: true }, note: 'The path closes again.' },
          ],
        },
        {
          name: 'Loose return lead',
          steps: [
            { at: 0, set: { S1: true }, fault: { pb3WireBreak: true } },
            { at: 100, expect: { H1: false }, note: 'The lead is off terminal 22.' },
            { at: 200, fault: { pb3WireBreak: false } },
            { at: 300, expect: { H1: true }, note: 'The lead is back.' },
            { at: 400, set: { S1: false } },
            { at: 500, expect: { H1: false }, note: 'The desk is off.' },
          ],
        },
      ],
    ),
    quiz(
      'The lead is still off. Someone lets go of Stop. What reaches the input?',
      ['0', '1', 'A brief 1, then 0'],
      0,
      'The metal bridge is back in place, but the gap further along the wire is still there.',
    ),
    quiz(
      'With the PLC paused, you repair the wire and the LED lights. Copy is still 0. How do you get exactly one fresh reading?',
      ['Reset', 'Step', 'Run for a second'],
      1,
      'Step takes one scan. It samples the repaired path and uses that sample on the rung.',
    ),
    quiz(
      'Two tables share one service switch. A call gets through with service off. Which change could explain it?',
      [
        'Both buttons were released',
        'The switch was moved ahead of the fork',
        'One path was joined after the switch, bypassing it',
      ],
      2,
      'Cover the switch on the drawing. If you can still trace a route to the lamp, that route can call with service off.',
    ),
  ]),

  lesson(9, 'One scan behind', [
    read(
      'A second lamp for the driver',
      `H1 is above the table. The driver would like a white lamp, H4, round the corner. You can give it a rung of its own.

Click a cell and use **+ Rung** to add a rung below it. **− Rung** removes the selected rung. The space beside each number is for a **comment**. Write where the lamp is. It’ll save the next person a walk.

Use the **Move rung** arrows to swap their order. The curved arrows **Undo** and **Redo** let you take back a change to the grid and put it back again. Try the two orders and see whether the driver gets the same result.`,
    ),
    lab(
      'rungs',
      '[H1] (H4)\n\n[S1] (H1)',
      'S1 H1 H4',
      `Turn S1 on and click Step just once. H1 lights. Why is H4 still dark?

The top rung read the **previous value** of H1. By the time the lower rung wrote a 1, the PLC had already passed H4. Step once more. Then move the lower rung up and try the same test from Reset.`,
    ),
    quiz(
      'The H4 rung is first again. Both lamps are on. You switch S1 off and take one step. Which lamp stays on for that scan?',
      ['H1', 'H4', 'Neither'],
      1,
      'H4 still gets the old 1 from H1. The next rung writes zero to H1. One scan later H4 catches up.',
    ),
    lab(
      'rungs',
      '[S1] (H1)',
      'S1 H1 H4',
      `Build the driver’s repeater from scratch. Add a rung that reads H1 and writes H4. Leave a comment saying where H4 is mounted.

Turn S1 on and take one step. Both lamps should light together. Check that they go out together too.`,
    ),
  ]),

  lesson(10, 'The call that disappears', [
    lab(
      'rungs',
      '[PB1] (H1)\n\n[PB2] (H1)',
      'PB1 PB2 H1',
      `A packer at each table has a rung. Run this version and try PB2 first. Now release it and try PB1 on its own. Look at the green line reaching the top coil. Why is the lamp still dark?

The editor has spotted a **double write**. Each rung writes to H1, even when its button is up.`,
      'panel',
      true,
    ),
    trace('[PB1] (H1)\n\n[PB2] (H1)', [
      [
        { PB1: false, PB2: false },
        'Read the two writes in order. With both buttons released each rung puts a zero in the same place.',
        'H1 gets 0, then 0',
      ],
      [
        { PB1: true },
        'Follow the first call. The top rung writes 1. The bottom rung has no call, so it writes 0. Only that last value leaves the PLC.',
        'H1 gets 1, then 0. The lamp stays dark.',
      ],
      [
        { PB1: false, PB2: true },
        'The other packer calls. This time the last write is a 1. Testing only this button would make the panel look fine.',
        'H1 gets 0, then 1. The lamp lights.',
      ],
    ]),
    quiz(
      'Would swapping the two rungs fix both buttons?',
      ['Yes, PB1 would go first', 'Yes, the PLC would keep either 1', 'No, PB2 would lose its call instead'],
      2,
      'Changing the order changes who gets the last word. Even a rung with no call writes a value.',
    ),
    lab(
      'rungs',
      '[PB1] (H1)\n\n[PB2] (H1)',
      'PB1 PB2 H1',
      `Repair the two-table panel. Remove the second rung and bring the PB2 path into the first one. Give H1 just one coil.

Try a handover. Hold PB1, add PB2, then release PB1. The light should stay on until the last packer lets go.`,
      'panel',
      true,
    ),
  ]),

  lesson(11, 'One pump, two ways to start it', [
    read(
      'How far should one press take you?',
      `At the wash tank you tap **START**, let go and walk away while the pump fills it. On the test stand you want the pump to turn only while your finger is down. The little selector chooses between those jobs. Its tag is **JOG**. It reads 0 in Run and 1 in Jog.

**MOTOR** asks contactor K1 to pull in. Its own contact in the program can carry that request after you let go. Where would you put a test of JOG to take away just that holding path?

**STOP** and the overload contact **OL** both read 1 while closed. Either can take the request away.

Look for K1’s flag. When K1 pulls in, its auxiliary contact **AUX** closes. We’ll use that reply to light **LAMP_RUN**. The red **LAMP_FAULT** tells us OL has opened.`,
    ),
    lab(
      'rungs',
      '[START] --- [STOP] [OL] (MOTOR)\n[MOTOR] [/JOG] +.\n\n[AUX] (LAMP_RUN)',
      'START STOP JOG OL AUX MOTOR LAMP_RUN',
      `Run the simulation. Click START once to press and again to release. Watch K1’s flag and the reading beside AUX. Now click JOG. Which path did you just take away?

Try START again in Jog. Click OL to trip the overload while START is down. Release START before you restore OL.`,
      'wiredStarter',
    ),
    quiz(
      'K1 hasn’t pulled in yet. MOTOR reads 1 but AUX still reads 0. What should the green lamp say?',
      ['On, because START was pressed', 'Off, until K1 replies', 'On, because OL is closed'],
      1,
      'MOTOR tells you what the PLC asked for. AUX tells you the contactor moved. Even that doesn’t prove water is flowing.',
    ),
    lab(
      'rungs',
      '[START] --- [STOP] [OL] (MOTOR)\n[MOTOR] [JOG] +.\n\n[MOTOR] (LAMP_RUN)',
      'START STOP JOG OL AUX MOTOR LAMP_RUN',
      `The pump holds in the wrong mode. Correct the lower test so a tap works in Run and a release stops it in Jog.

The lamp also comes from the request. Change its contact so the driver sees the reply from K1. Take single steps after pressing START to catch the difference.`,
      'wiredStarter',
    ),
  ]),

  lesson(12, 'Project · Get the wash pump back', [
    lab(
      'rungs',
      faulty,
      starterSignals,
      `“It worked when I tried it last night.” The fitter gave the pump a short turn in Jog. This morning the operator can’t fill the wash tank.

Run the simulation. Press START in Run and look at K1. Now switch to Jog with START still down. What did last night’s test miss?`,
      'wiredStarter',
      true,
    ),
    {
      type: 'animation',
      speedMs: 5600,
      anim: {
        kind: 'ladder',
        src: { text: faulty },
        steps: [
          {
            set: { STOP: true, OL: true, START: false, JOG: false },
            note: 'K1 is out. Both rungs write zero. Watch the two numbers on the right as the operator presses Start.',
            calc: 'Run selected. Both hands off.',
          },
          {
            set: { START: true },
            rung: 0,
            note: 'The first rung gets all the way through Stop and the overload. It writes 1. Why does it say FALSE under that very coil?',
            calc: 'First write → 1',
          },
          {
            scans: 3,
            rung: 1,
            note: 'The lower rung puts zero back before the PLC sends anything to K1. Hold Start for three more scans and it happens three more times.',
            calc: 'Last write → 0. K1 stays out.',
          },
          {
            set: { JOG: true },
            note: 'Turn the selector. The last rung now agrees with the first. That’s the only case the fitter tried.',
            calc: 'Last write → 1. K1 pulls in.',
          },
        ],
      },
    },
    {
      type: 'exercise',
      id: '',
      exercise: {
        plant: 'wiredStarter',
        starter: ld(faulty, 'rungs'),
        solution: ld(repaired + '\n\n[AUX] (LAMP_RUN)\n\n[/OL] (LAMP_FAULT)', 'rungs'),
        show: starterSignals.split(' '),
        task: `The wash tank is empty. The fitter can turn the pump in Jog, but the operator can’t start a fill in Run.

- Use one MOTOR coil for both jobs.
- In Run, a tap on START should keep the pump running.
- In Jog, the pump should run only while START is down.
- Let go of START during a fill and switch to Jog. The pump should stop.
- STOP or an overload trip must stop the pump in either mode.
- Release START and reset the overload. The pump should stay off.
- Light LAMP_RUN when K1 closes its auxiliary contact AUX.
- Light LAMP_FAULT when the overload contact OL opens.`,
        hint: `Take out the second MOTOR rung. Which part of the first one keeps the pump going after release? Put the selector test there. Add a wire above it so the two paths meet before STOP.`,
        requires: [
          {
            pattern: ONE_MOTOR_COIL,
            message: 'Find both MOTOR coils. Bring the two requests together before a single coil.',
          },
        ],
        scenarios: [
          {
            name: 'A tap at the wash tank',
            steps: [
              { at: 0, set: { START: true } },
              { at: 200, set: { START: false } },
              {
                at: 400,
                expect: { MOTOR: true, LAMP_RUN: true },
                note: 'The operator let go. K1 should still be pulled in.',
              },
              { at: 600, set: { STOP: true } },
              { at: 700, set: { STOP: false } },
              { at: 800, expect: { MOTOR: false }, hold: 300, note: 'Check that releasing Stop leaves the pump off.' },
            ],
          },
          {
            name: 'A short turn on the test stand',
            steps: [
              { at: 0, set: { JOG: true } },
              { at: 100, set: { START: true } },
              { at: 300, expect: { MOTOR: true }, note: 'The fitter still has a finger on Start.' },
              { at: 500, set: { START: false } },
              { at: 600, expect: { MOTOR: false }, hold: 300, note: 'The finger is off. The pump should stop.' },
            ],
          },
          {
            name: 'Turn the selector with both hands off the buttons',
            steps: [
              { at: 0, set: { START: true } },
              { at: 200, set: { START: false } },
              { at: 400, set: { JOG: true } },
              { at: 500, expect: { MOTOR: false }, hold: 300, note: 'Jog should have opened the holding path.' },
            ],
          },
          {
            name: 'Trip the overload during a fill',
            steps: [
              { at: 0, set: { START: true } },
              { at: 200, set: { START: false } },
              { at: 400, fault: { trip: true } },
              {
                at: 500,
                expect: { MOTOR: false, LAMP_FAULT: true },
                note: 'The pump should stop and the red lamp should light.',
              },
              { at: 700, fault: { trip: false } },
              {
                at: 800,
                expect: { MOTOR: false, LAMP_FAULT: false },
                hold: 300,
                note: 'After the reset the lamp goes out. The pump stays off.',
              },
            ],
          },
          {
            name: 'Press both buttons in Run',
            hidden: true,
            steps: [
              { at: 0, set: { START: true, STOP: true } },
              { at: 50, expect: { MOTOR: false }, hold: 300 },
            ],
          },
          {
            name: 'Trip the overload during a jog',
            hidden: true,
            steps: [
              { at: 0, set: { JOG: true, START: true } },
              { at: 150, fault: { trip: true } },
              { at: 250, expect: { MOTOR: false, LAMP_FAULT: true } },
              { at: 350, set: { START: false } },
              { at: 400, fault: { trip: false } },
              { at: 500, expect: { MOTOR: false, LAMP_FAULT: false } },
            ],
          },
          {
            name: 'Press both buttons in Jog',
            hidden: true,
            steps: [
              { at: 0, set: { JOG: true, START: true, STOP: true } },
              { at: 50, expect: { MOTOR: false }, hold: 300 },
            ],
          },
        ],
      },
    },
    quiz(
      'A filling valve opens when its coil is on. Rung 3 writes a 1 to it. Rung 12 writes a 0. What reaches the valve at the end of this scan?',
      ['A steady 0', 'A steady 1', 'A short pulse', 'The PLC refuses to run'],
      0,
      'Both writes happened inside the PLC. Only the zero was left when it was time to update the terminals, so the valve never got an opening pulse.',
    ),
    {
      type: 'quiz',
      id: '',
      quiz: {
        kind: 'predict',
        question: 'The fitter tries Jog first. Then the operator tries Run. When does the pump keep going?',
        plant: 'wiredStarter',
        src: ld(repaired, 'rungs'),
        steps: [
          { at: 0, set: { JOG: true }, note: 'Choose Jog' },
          { at: 200, set: { START: true }, note: 'Hold Start down' },
          { at: 700, set: { START: false }, note: 'Lift your finger' },
          { at: 1200, set: { JOG: false }, note: 'Turn back to Run' },
          { at: 1400, set: { START: true }, note: 'Begin a short tap' },
          { at: 1600, set: { START: false }, note: 'Let go again' },
        ],
        ask: [
          { key: 'MOTOR', at: 500, label: 'Half a second in, finger down' },
          { key: 'MOTOR', at: 1000, label: 'At 1 s, finger off' },
          { key: 'MOTOR', at: 2000, label: 'At 2 s, after the tap' },
        ],
        show: ['JOG', 'START', 'MOTOR', 'AUX'],
        explain:
          'In Jog the slash asks for a zero and gets a one. Let go and there’s no way round START. In Run the lower path passes, so the tap is enough.',
      },
    },
    quiz(
      'A lamp rung reads MOTOR just before the pump rung changes it from 0 to 1. When can that lamp rung first see the new request?',
      ['At the end of the same scan', 'On the next scan', 'Only after a second press'],
      1,
      'The PLC has already visited the lamp. Next time round, the 1 from the pump rung will be there. For an indication that K1 moved, use AUX.',
    ),
  ]),
];
export const pilot: Substage[] = [
  ['1A', 'Work the editor', 'Give two packers a way to call the same driver.', 0, 3],
  ['1B', 'Follow a path', 'Watch the PLC take a reading and follow both ways to the lamp.', 3, 5],
  ['1C', 'What a contact asks', 'Find out what the panel can tell you about a broken lead.', 5, 8],
  ['1D', 'Who writes last', 'Trace a scan through several rungs and repair a pump starter.', 8, 12],
]
  .map(([label, title, desc, start, end]) => ({
    id: 's2.edit' + label,
    module: 'Module 1 · Ladder editor and first rungs',
    label: String(label),
    title: String(title),
    desc: String(desc),
    lessons: lessons.slice(Number(start), Number(end)),
  }))
  .filter((s) => s.lessons.length);
function task(
  palette: Palette,
  start: string,
  end: string,
  signals: string,
  task: string,
  hint: string,
  scenarios: Scenario[],
): Card {
  return {
    type: 'exercise',
    id: '',
    exercise: {
      plant: 'panel',
      starter: ld(start, palette),
      solution: ld(end, palette),
      show: signals.split(' '),
      task,
      hint,
      scenarios,
    },
  };
}
function calls(enable: string, a: string, b: string): Scenario[] {
  return [[a], [b], [a, b]].map((buttons) => ({
    name: buttons.join(' and '),
    steps: [
      { at: 0, set: Object.fromEntries(buttons.map((name) => [name, true])) },
      { at: 100, expect: { H1: false }, note: 'The desk is closed.' },
      { at: 200, set: { [enable]: true } },
      { at: 300, expect: { H1: true }, note: 'The driver should see the call.' },
      { at: 400, set: { [enable]: false } },
      { at: 500, expect: { H1: false }, note: 'Close the desk during the call.' },
      { at: 600, set: { [enable]: true, [a]: false, [b]: false } },
      { at: 700, expect: { H1: false }, note: 'Nobody is calling.' },
    ],
  }));
}
function trace(text: string, steps: [Record<string, boolean>, string, string][]): Card {
  return {
    type: 'animation',
    speedMs: 5600,
    anim: { kind: 'ladder', src: { text }, steps: steps.map(([set, note, calc]) => ({ set, note, calc })) },
  };
}
