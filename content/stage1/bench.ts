import type { Lesson, Substage } from '../types';
import { ledger } from './ledger';

const underCap: Lesson = {
  id: 's1.bench.1',
  title: 'Under the green cap',
  concepts: ledger['s1.bench.1'],
  cards: [
    {
      type: 'bench', view: 'outside', title: 'What’s behind the green cap?',
      body: `Stand in front of the machine and all you see is the green cap and the black rim around it. That’s the bit of the **push button** that sticks through the door.

Open the door and you’ll find four screws on the back of that one button. Drag the model round for a closer look. Two screws belong to the upper block and two to the lower one. Each block contains a switch.

Now press the cap. One finger operates both switches. Would you expect them to do the same thing?`,
    },
    {
      type: 'bench', view: 'inside', title: 'Follow the copper',
      body: `Watch the short strip of copper in the upper block. It moves to the right and touches two silver tips. Current can now cross from one tip to the other. That strip is the **bridge**.

Look just below it. The lower bridge moves the same way, but the tips are on its left. Pressing pulls it away from them.

Pause the motion. Press and release once yourself. The little springs push the bridges back when you let go.`,
    },
    {
      type: 'quiz', id: 's1.bench.1.q1',
      quiz: {
        kind: 'mcq', question: 'Both bridges move to the right. Why does only the upper one make a connection as you press?',
        options: ['The lower spring holds its bridge still.', 'The fixed tips sit on opposite sides of the two bridges.', 'The green cap only reaches the upper block.'],
        answer: 1, explain: 'The lower bridge moves too. Its tips are behind it as it moves to the right, so a gap opens.',
      },
    },
    {
      type: 'bench', view: 'test', title: 'A quick check on the bench',
      body: `You can find out which switch you’ve got without taking it apart. On this loose button, the test puts one probe on each screw of the selected block.

A complete path between the probes is called **continuity**. A gap gives you an open circuit.

Press the cap and leave it down. Switch the test from the upper block to the lower one. Which reading changes when you let go?`,
    },
    {
      type: 'quiz', id: 's1.bench.1.q2',
      quiz: {
        kind: 'mcq', question: 'You release the cap. What happens to the two readings?',
        options: ['Both paths open.', 'Only the lower reading changes.', 'The upper path opens and the lower path closes.'],
        answer: 2, explain: 'Both change. The springs bring the upper bridge away from its tips and the lower one back against its tips.',
      },
    },
    {
      type: 'bench', view: 'test', job: 'rest',
      body: `A colleague wants a connection that lasts until someone presses the button. Choose the block for the test leads.

Make sure you get continuity with your hand off, lose it on a press and get it back on release.`,
    },
  ],
};

export const bench: Substage = {
  id: 's1.bench', title: 'At the workbench',
  desc: 'Take a push button apart, follow the copper and build a circuit.',
  lessons: [underCap],
};
