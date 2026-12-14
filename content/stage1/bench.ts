import type { Lesson, Substage } from '../types';
import { ledger } from './ledger';

const underCap: Lesson = {
  id: 's1.bench.1',
  title: 'Under the green cap',
  concepts: ledger['s1.bench.1'],
  cards: [
    {
      type: 'bench',
      view: 'outside',
      title: 'What’s behind the green cap?',
      body: `Stand in front of the machine and all you see is the green cap and the black rim around it. That’s the bit of the **push button** that sticks through the door.

Open the door and you’ll find four screws on the back of that one button. Drag the model round for a closer look. Two screws belong to the upper block and two to the lower one. Each block contains a switch.

Now press the cap. One finger operates both switches. Would you expect them to do the same thing?`,
    },
    {
      type: 'bench',
      view: 'inside',
      title: 'Follow the copper',
      body: `Watch the short strip of copper in the upper block. It moves to the right and touches two silver tips. Current can now cross from one tip to the other. That strip is the **bridge**.

Look just below it. The lower bridge moves the same way, but the tips are on its left. Pressing pulls it away from them.

Pause the motion. Press and release once yourself. The little springs push the bridges back when you let go.`,
    },
    {
      type: 'quiz',
      id: 's1.bench.1.q1',
      quiz: {
        kind: 'mcq',
        question: 'Both bridges move to the right. Why does only the upper one make a connection as you press?',
        options: [
          'The lower spring holds its bridge still.',
          'The fixed tips sit on opposite sides of the two bridges.',
          'The green cap only reaches the upper block.',
        ],
        answer: 1,
        explain: 'The lower bridge moves too. Its tips are behind it as it moves to the right, so a gap opens.',
      },
    },
    {
      type: 'bench',
      view: 'test',
      title: 'A quick check on the bench',
      body: `You can find out which switch you’ve got without taking it apart. On this loose button, the test puts one probe on each screw of the selected block.

A complete path between the probes is called **continuity**. A gap gives you an open circuit.

Press the cap and leave it down. Switch the test from the upper block to the lower one. Which reading changes when you let go?`,
    },
    {
      type: 'quiz',
      id: 's1.bench.1.q2',
      quiz: {
        kind: 'mcq',
        question: 'You release the cap. What happens to the two readings?',
        options: [
          'Both paths open.',
          'Only the lower reading changes.',
          'The upper path opens and the lower path closes.',
        ],
        answer: 2,
        explain:
          'Both change. The springs bring the upper bridge away from its tips and the lower one back against its tips.',
      },
    },
    {
      type: 'bench',
      view: 'test',
      job: 'rest',
      body: `A colleague wants a connection that lasts until someone presses the button. Choose the block for the test leads.

Make sure you get continuity with your hand off, lose it on a press and get it back on release.`,
    },
  ],
};

const screws: Lesson = {
  id: 's1.bench.2',
  title: 'Reading the screws',
  concepts: ledger['s1.bench.2'],
  cards: [
    {
      type: 'bench',
      view: 'symbol',
      title: 'Four screws, two paths',
      body: `Look beside the screws. Each place you can connect a wire is a **terminal**. On this button the upper pair is stamped 13 and 14. The lower pair is 21 and 22.

The little drawing below each pair of numbers is its switch **symbol**. The sloping line leaves a gap. A line touching both circles means the path is closed.

Press once. The drawings move to show what’s happening inside. On paper you’d usually see them with your hand off.`,
    },
    {
      type: 'quiz',
      id: 's1.bench.2.q1',
      quiz: {
        kind: 'mcq',
        question: 'The button is loose on the bench. Which pair should give you continuity before you touch the cap?',
        options: ['13 and 21', '13 and 14', '21 and 22'],
        answer: 2,
        explain: 'At rest the lower bridge joins 21 to 22. Terminals 13 and 21 belong to separate blocks.',
      },
    },
    {
      type: 'bench',
      view: 'wire',
      title: 'Move one lead',
      body: `Follow the wiring round the drawing. The red lead (A) goes to 13. The black one (B) comes back from 14. Press and you’ll get a complete path.

Keep the cap down. Move B to 22. You’ve taken the return lead to a different block. Can you get continuity now, even if you release the cap?

Try moving A to 21 as well.`,
    },
    {
      type: 'bench',
      view: 'named',
      title: 'What does “normal” mean?',
      body: `Take your hand off. That’s the position the word “normal” refers to.

The gap between 13 and 14 makes this pair **normally open** (NO). The path from 21 to 22 makes that pair **normally closed** (NC).

We’ll call the whole button **S1**. That’s its name on this drawing. If someone asks you to check “S1, 21 to 22”, you know both which button to find and where to put the leads.`,
    },
    {
      type: 'quiz',
      id: 's1.bench.2.q2',
      quiz: {
        kind: 'fill',
        question: 'You need to record what you found on S1. Use NO or NC for each pair.',
        template: '13–14 is ___. 21–22 is ___.',
        answers: ['NO', 'NC'],
        explain: 'Read the pairs at rest. The first is open, the second is closed.',
      },
    },
    {
      type: 'bench',
      view: 'named',
      job: 'call',
      body: `Someone replaced S1 during the night. The two leads now go to different blocks, so a press never completes the path.

Repair the connection. The path must close when you press and open when you let go.`,
    },
  ],
};

const twoButtons: Lesson = {
  id: 's1.bench.3',
  title: 'Two buttons, one call',
  concepts: ledger['s1.bench.3'],
  cards: [
    {
      type: 'bench',
      view: 'series',
      title: 'Why won’t the call go through?',
      body: `Two packing tables share a call for empty trays. The packer at the first table presses S1. Nothing. Try it.

The second table has an identical button called **S2**. Leave S1 down and press S2 as well. There’s the connection.

Follow the line. It goes through one button and then the other. That’s a **series** connection. With these two NO pairs, the two presses have to overlap.`,
    },
    {
      type: 'quiz',
      id: 's1.bench.3.q1',
      quiz: {
        kind: 'mcq',
        question:
          'The first packer holds S1 down. The second taps S2 twice. Both pairs are NO and wired in series. What gets through?',
        options: [
          'Two short calls',
          'One continuous call until S1 is released',
          'Nothing unless both presses start together',
        ],
        answer: 0,
        explain:
          'S1 has already closed its gap. Each time S2 closes, the path is complete for as long as both are down.',
      },
    },
    {
      type: 'bench',
      view: 'parallel',
      title: 'Give each table its own path',
      body: `Start at the solid dot on the left. The wire splits there. You can reach the dot on the right through either button. Those two routes are **parallel**.

Press S1, then S2. Now release S1. The second packer still needs trays, and the call stays on.

Try the same sequence in series. At which step do the two circuits first behave differently?`,
    },
    {
      type: 'quiz',
      id: 's1.bench.3.q2',
      quiz: {
        kind: 'mcq',
        question: 'Both NO buttons start released. You press S1 alone. Which circuit makes the call?',
        options: ['Only series', 'Only parallel', 'Both circuits'],
        answer: 1,
        explain:
          'They differ on the very first press. In parallel there’s already a complete route through S1. In series the gap at S2 still matters.',
      },
    },
    {
      type: 'bench',
      view: 'parallel',
      title: 'A call nobody made',
      body: `Put both buttons up. Change S2 to 21–22, the NC pair. Imagine arriving for the morning shift to find the call already on.

Press S2 to clear it. Keep S2 down and press S1. The call comes back through the other route.

Can S2 ever silence a call through S1 if the packer keeps S1 down? Trace the path before you change the wiring.`,
    },
    {
      type: 'bench',
      view: 'parallel',
      job: 'inhibit',
      body: `The second table has moved. S1 now calls for trays. At the dispatch desk, someone needs to silence the call by holding S2 down.

Make the call work only while S1 is pressed and S2 is released. If S1 is still down when dispatch lets go, the call must come back.

Choose a pair for each button and connect the paths. Try all four positions.`,
    },
  ],
};

export const bench: Substage = {
  id: 's1.bench',
  title: 'At the workbench',
  desc: 'Take a push button apart, follow the copper and build a circuit.',
  lessons: [underCap, screws, twoButtons],
};
