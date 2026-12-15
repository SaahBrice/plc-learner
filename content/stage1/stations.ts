import type { Lesson, Card } from '../types';
import type { Device, StationCard } from '../station';
import { ledger } from './ledger';

function lesson(
  n: 4 | 5 | 6 | 7 | 8,
  title: string,
  device: Device,
  parts: [string, string][],
  quizzes: [string, string[], number, string][],
  task: string,
): Lesson {
  const id = `s1.bench.${n}` as const;
  function view(i: number, page: StationCard['page']): Card {
    return { type: 'station', device, page, title: parts[i][0], body: parts[i][1] };
  }
  function quiz(i: number): Card {
    const [question, options, answer, explain] = quizzes[i];
    return { type: 'quiz', id: id + '.q' + (i + 1), quiz: { kind: 'mcq', question, options, answer, explain } };
  }
  return {
    id,
    title,
    concepts: ledger[id],
    cards: [
      view(0, 'product'),
      view(1, 'section'),
      quiz(0),
      view(2, 'drawing'),
      quiz(1),
      { type: 'station', page: 'challenge', device, body: task },
    ],
  };
}
export const stations: Lesson[] = [
  lesson(
    4,
    'A call that stays on',
    'panel',
    [
      [
        'Leave the handle where you want it',
        `The packer is carrying a stack of trays. It’s awkward to keep a finger on a button until someone answers. Try the black handle on the left instead.

Turn it to 1 and take your hand away. It stays there. That’s a **selector switch**. The little amber light beside it is a **pilot lamp**.

Turn back to 0. What could you tell about the circuit just by watching that lamp?`,
      ],
      [
        'A high spot on the shaft',
        `The handle turns an off-centre piece called a **cam**. Watch its long side come round. It pushes the white rod far enough to close the contact.

A small catch holds the handle in position. While the contact stays closed, the lamp’s LED has a path for current. The amber lens spreads its light across the face.`,
      ],
      [
        'Keep the old button too',
        `Find S3 on the drawing. That’s the selector. H1 is the lamp. X1 and X2 are the two connections on its back.

With S3 at 0, press S1. Follow the moving marks past the open selector. Turn S3 to 1, then release S1.

Try the series connection. What job does S3 do now?`,
      ],
    ],
    [
      [
        'What keeps the lamp lit when you let go of the handle?',
        [
          'The handle stays turned and the cam holds the contact closed.',
          'The lamp remembers the last press.',
          'The contact springs open.',
        ],
        0,
        'The handle holds its position mechanically. The lamp follows the current.',
      ],
      [
        'S3 is at 0. S1 can still light H1. Which route did you just prove works?',
        ['A route through both switches in series', 'A route through S1 that bypasses S3', 'Only the route through S3'],
        1,
        'The open selector rules out any route that must pass through it.',
      ],
    ],
    `A packer needs a short call from push button S1 and a steady call from selector S3. Connect the 24 V pilot lamp H1 so either control can light it independently. With both off it must go dark.`,
  ),
  lesson(
    5,
    'Where the return wire went',
    'rail',
    [
      [
        'A light that went out after a door change',
        `Yesterday the call lamp worked. Today there’s a new door on the desk, and the lamp is dark. You can see the new wires land on the little grey and blue blocks.

Rotate the assembly. The metal channel under everything is a **DIN rail**. It holds the parts in place. The row of connection blocks is a **terminal strip**.

The vented box beside it is our supply. It converts alternating current into the 24 V DC we used at the bench.`,
      ],
      [
        'What joins two wires?',
        `Look into one of the grey blocks. The two screws sit over opposite ends of one piece of metal.

Seat the clamps. Each clamp presses a wire against that link. A wire from the door can now meet a wire from the supply without a long cable running all the way through the desk.

The next block along has its own link. You can’t jump from one to the next through the rail on this strip.`,
      ],
      [
        'Match the sleeves',
        `A wire number is like a label at both ends of a cable. Here 101 carries the switched feed to the lamp through block 1. The little circle on the line marks that connection.

Follow wire 102 back from the lamp through blue block 2 to 0 V. Move its return to spare block 3. Now press S1.

Try the feed instead. Both sides of the lamp are at the same potential. How much voltage is left across it?`,
      ],
    ],
    [
      [
        'A spare block clips onto the same rail. What connects it to the next block on this strip?',
        ['The steel underneath', 'The pair of screws', 'Nothing unless a separate connection is added'],
        2,
        'The rail supports the blocks. Each of these links stays inside its own block.',
      ],
      [
        'The lamp has 24 V on each side relative to the return. What voltage is across the lamp?',
        ['48 V', '0 V', '24 V'],
        1,
        'Subtract one reading from the other. The difference is zero.',
      ],
    ],
    `The new door carries a 24 V call lamp. Wire 101 brings the switched feed through block 1. Wire 102 came loose. Block 2 goes to 0 V and block 3 is spare.

Choose where 102 lands. Make the lamp follow push button S1.`,
  ),
  lesson(
    6,
    'One tap, a lasting call',
    'relay',
    [
      [
        'Listen for two clicks',
        `Dispatch has a new request. The packer wants to tap the button once and walk away. The call lamp should stay on until somebody at the desk answers.

Look through the clear cover. That little switch plugs into a base on the rail. Hold the button and watch the metal strip above the copper winding. Let go. Did you catch it moving back?

You’ve probably used a **relay** on a breadboard. This one comes out of its socket without disturbing the wires.`,
      ],
      [
        'What moves the switch?',
        `Current in the copper winding makes a magnet. That winding is the **coil**. The piece of iron it attracts is the **armature**.

Follow the armature as it moves up. It takes the bridge with it and closes the gap. Cut the current and a spring pulls it back.

We still haven’t kept the call on. So far we’ve just traded a finger for a magnet.`,
      ],
      [
        'Give the coil a second way home',
        `The rectangle is the coil. Its ends are A1 and A2. Look for K1 beside it and again beside the NO pair 13–14. Both belong to this relay.

Select **No holding path**. Hold Start (S1). Imagine the lamp is a motor. It runs only while your finger is down. That’s **jog**.

Put 13–14 **across Start** and repeat. When your finger lifts, the relay’s own contact feeds the coil. Electricians call that a **holding circuit**, or seal-in.

Press Stop (S2). Both routes lose their feed. Watch what happens to 13–14 before you let go.`,
      ],
    ],
    [
      [
        'The coil loses current. What takes the bridge back?',
        ['The metal strip stays where it was.', 'The return spring', 'The lamp sends current backwards.'],
        1,
        'The magnetic pull falls away. The spring can move the armature back.',
      ],
      [
        'K1 is holding. You press Stop and release it with Start untouched. Why does the lamp stay dark?',
        [
          'Stop stays open forever.',
          'The coil has burned out.',
          'The relay opened its own 13–14 path when it dropped out.',
        ],
        2,
        'Stop closes again. Both Start and the holding contact are now open.',
      ],
    ],
    `A packer taps Start (S1) to call for trays. At dispatch, Stop (S2) clears the call lamp. Wire the NO pair on K1 so the lamp stays on after Start is released.

Stop must interrupt a call even if Start is still pressed. Test that case too.`,
  ),
  lesson(
    7,
    'Twist to release',
    'stop',
    [
      [
        'Why is the red head still in?',
        `Press the wide red button, then take your finger away. If you’re expecting it to spring straight back, you’ll be waiting a while.

That broad head gives the **mushroom** button its name. Here the red head on yellow identifies an emergency stop. Follow the arrows and twist to release it.

We’ll use a call lamp to explore what release means. It’s a bench demonstration. A real machine needs a safety system designed for its hazards.`,
      ],
      [
        'Catch the stem',
        `Watch the yellow catch. When the red head travels far enough, the catch drops behind the stem. That little **latch** holds the mechanism down.

The NC contact opens and stays open. A twist lifts the catch. Now the spring can return the head and the contact can close again.

What about the relay that dropped out while the gap was open?`,
      ],
      [
        'Release and restart are separate actions',
        `S0 is the mushroom contact in this lamp demonstration. Here a fresh press of S1 makes a request. Keeping S1 down can’t send a second one. Tap S1, release it and press the mushroom. Follow K1 as it drops out.

Twist to release S0. Current can reach the top of the branch again, but both paths below it are open. Make a fresh press on S1.

The other choices simulate faults. On a machine, releasing an emergency stop must never initiate a restart. This drawing leaves out the machinery safety system.`,
      ],
    ],
    [
      [
        'What holds the mushroom down when the supply is off?',
        ['A magnet', 'The mechanical latch', 'Current in the lamp'],
        1,
        'The catch still grips the stem with the supply off.',
      ],
      [
        'The lamp goes out when S0 is pressed and comes back the moment you twist it free. What failed the test?',
        [
          'The call came back without a fresh request.',
          'The lamp should stay dark even after a new press.',
          'The head should spring back immediately.',
        ],
        0,
        'Releasing the catch only prepares the bench for another request. A fresh action is needed.',
      ],
    ],
    `A test desk has a call lamp, a Start button S1 and a latching mushroom S0. Choose the behaviour that clears the lamp on a stop and keeps it dark after release.

Prove that a fresh press of S1 can light it again.`,
  ),
  lesson(
    8,
    'The clack beside the relay',
    'contactor',
    [
      [
        'Look at the size of those screws',
        `Press once and watch the little window in the middle. Now release. You can usually hear this switch from farther away than the relay we used for the call lamp.

Set aside the coil terminals A1 and A2. Look at the other three screws across the top of the main body. Each has a partner below it. A switch built to carry a heavier load through those paths is called a **contactor**.

There’s a much narrower block clipped to the right. Watch the orange tab on that block as you press again.`,
      ],
      [
        'One pull moves four bridges',
        `The coil pulls an armature just as it did in the relay. The armature moves a bar called the **carrier**. It brings three bridges up together. Each separate switched path is a **pole**.

The small switch at the right rides with the carrier. It’s an **auxiliary contact**. We can use it to light a lamp when the mechanism pulls in.

If you put that lamp straight across the coil, would it tell you the same thing?`,
      ],
      [
        'Which lamp would you trust?',
        `Find K2. Its coil is still A1–A2. On the first big pole, 1/L1 goes in and 2/T1 comes out. Follow the next two pairs. All three feed separate 24 V test lamps here.

AUX is short for auxiliary. The little NO pair 13–14 feeds a fourth lamp on the right.

Press S1. Block the carrier in the simulation. The coil still has voltage. Compare **Lamp from command** with **Lamp from 13–14**. Keep S1 pressed as you switch between them. Which lamp tells you the carrier actually moved?`,
      ],
    ],
    [
      [
        'All three big bridges move together. What makes that happen?',
        [
          'One carrier moves all three.',
          'Current flows through each pole in turn.',
          'The small contact powers all three.',
        ],
        0,
        'The link is mechanical. Each pole can carry a separate circuit.',
      ],
      [
        'The AUX lamp is on. How much does that tell you about the three main circuits?',
        [
          'All three must be carrying current.',
          'Only the coil has voltage.',
          'The auxiliary path closed. Each main path could still have a fault.',
        ],
        2,
        'One damaged main contact could leave a test lamp dark even with the carrier pulled in.',
      ],
    ],
    `A test desk has a 24 V contactor K2 and three test lamps on its main poles. A fourth lamp should show when the mechanism pulls in.

Connect that fourth lamp. Test a normal press, then block the carrier and press S1 again. A command alone must leave the fourth lamp dark.`,
  ),
];
