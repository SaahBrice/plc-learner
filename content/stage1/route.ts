import { lab, lesson, read, ask, fill } from './field';
import type { Card, Lesson, Substage } from '../types';
import { s1_1 } from './s1_1';
import { s1_2 } from './s1_2';
import { s1_3 } from './s1_3';
import { s1_4 } from './s1_4';
import { s1_5 } from './s1_5';
import { s1_6 } from './s1_6';
const original = [s1_1, s1_2, s1_3, s1_4, s1_5, s1_6];
const old = (id: string, ...indices: number[]) =>
  indices.map((i) => original.flatMap((s) => s.lessons).find((l) => l.id === 's1.' + id)!.cards[i]);
const trips = 'Normal|Heavy load|Short circuit';
const field: Lesson[] = [
  lesson(9, 's1.field.9', 'Two ways to lose a motor', [
    lab(
      'protection',
      0,
      'Which one moved?',
      `A motor has gone quiet. Look at the blue handle on the left. Try a short circuit in the simulator. The handle drops. That’s a **circuit breaker**. It can interrupt a very large fault current.

Now try a heavy load. The handle stays up. Look at the little dial on the other unit. Its scale is in amps. This **overload relay** watches the current the motor draws over time.`,
      trips,
    ),
    lab(
      'protection',
      1,
      'Why wait?',
      `A motor draws a surge as it starts. You want it to have time to get moving.

Inside this overload, two metals bonded together expand by different amounts. Hold a heavy load long enough and this **bimetal** strip bends against the latch. We’ve sped up the heating here.

A short circuit pulls in the breaker’s magnetic release almost immediately. The breaker also has thermal protection. We’re showing the part that acts first in each example.`,
      trips,
    ),
    ask(
      '9a',
      'The blue handle is still up. Can you rule out a thermal trip?',
      ['Yes, both handles move together.', 'No. The strip can release a different latch.'],
      1,
      'The overload can drop the contactor while the breaker stays closed.',
    ),
    lab(
      'protection',
      2,
      'Follow two thin wires',
      `On this sheet **Q1** identifies the breaker. Three heavy wires pass through the overload, **F2**. The upper sketch follows one of them.

Down below, the two thin wires land on **95 and 96**. That NC contact sits in series with the K2 coil. Trip F2. The coil loses its 24 V and the three main poles spring open.

Try a short instead. This bench has an independent coil supply. Where can you still see current?`,
      trips,
    ),
    ask(
      '9b',
      'Which pair would you trace on the coil drawing after F2 trips?',
      ['13–14', 'A1–A2 on the breaker', '95–96'],
      2,
      'The NC pair opens when the latch trips.',
    ),
    lab(
      'protection',
      2,
      'Reproduce two service calls',
      `The first caller lost the coil while Q1 stayed closed. The next caller still had coil current but lost the main feed.

Reproduce the first fault. Return the simulator to **Normal**, then reproduce the second. Normal starts a fresh test with the simulated fault removed.`,
      trips,
      [1, 0, 2],
      'Heavy load opens 95–96. Select Normal, then Short circuit to open Q1.',
    ),
  ]),
  lesson(10, 's1.field.10', 'Things that move', [
    lab(
      'drive',
      0,
      'Start at the pipe',
      `Follow the pipe down to the round casing on the right. That’s the **pump**. The ribbed body on the left is its motor. Those ribs shed heat.

Read the plate. The little wave means AC. The 3 tells you there are three phases. Each **phase** is a supply waveform, a third of a cycle behind the previous one. Here we have 400 V between phases.`,
      'Inspect',
    ),
    lab(
      'drive',
      1,
      'Watch the centre',
      `Switch on. Three sets of windings round the outside produce a rotating magnetic field. That field induces current in the centre piece. The turning piece is the **rotor**.

The rotor follows the field a little behind its speed. The shaft turns a vaned wheel in the pump called the impeller. Water enters near its centre and leaves at the rim. We’ve slowed the view down.`,
      'Off|Run',
    ),
    ask(
      '10a',
      'The shaft turns. Which part pushes the water?',
      ['The cooling ribs', 'The impeller', 'The fixed windings'],
      1,
      'The vanes carry water out towards the casing.',
    ),
    lab(
      'drive',
      2,
      'Find the joint',
      `The bronze piece joining the shafts is a **coupling**. We’ve removed the guard in the model so you can see it.

Look below. A circle with M and 3~ stands for the motor. The drawing calls this one **M1**. Follow the three leads from the contactor outlets to the circle. Start it, then drop K2.`,
      'Drop K2|Pick up K2',
    ),
    lab(
      'valve',
      0,
      'The other pipe just clicks',
      `The tank fills from a pipe that’s already under pressure. All we need is a way to let water through.

Rotate this brass fitting. The arrow shows the intended flow direction. The black box above it contains a coil. Together they make a **solenoid valve**.`,
      'Inspect',
    ),
    lab(
      'valve',
      1,
      'Look under the plunger',
      `With the coil off, the spring pushes a seal onto the seat. The inlet ends there.

Apply 24 V. Just like the relay armature, the iron plunger moves towards the winding. Now the pressure difference can drive water under the seal.`,
      'Coil off|Apply 24 V',
    ),
    lab(
      'valve',
      2,
      'A rectangle with a slash',
      `That slash identifies a solenoid on this drawing. The coil on this example has pins 1 and 2. A switched 24 V feed reaches 1. Pin 2 returns to 0 V.

Find **Y1**, the tag beside the symbol. Switch off and watch which part seats the seal again.`,
      'Off|On',
    ),
    ask(
      '10b',
      'Y1 has power but both sides of the valve are at the same pressure. What can you promise?',
      ['A healthy plunger lifts.', 'The tank fills at full flow.'],
      0,
      'Opening the valve provides a path. Flow also needs a pressure difference.',
    ),
    lab(
      'valve',
      2,
      'Give the tank two short fills',
      `Water is waiting at the inlet. Y1 is closed with its coil off. Admit water twice, with a definite stop between fills. Leave the inlet shut.`,
      'Off|On',
      [1, 0, 1, 0],
      'Select On, Off, On, Off. Each time current disappears the spring seats the seal.',
    ),
  ]),
  lesson(11, 's1.field.11', 'Two circuits in one cabinet', [
    lab(
      'starter',
      1,
      'Where do the thin wires end?',
      `Press S1. Follow the left path with your finger. You end up back at 0 V. You never reach the motor.

That’s the **control circuit**. Its job ends at the coil. The little dash in front of each name marks a device on this drawing.

Look right. Three poles marked K2 feed M1 from a separate 400 V source through the overload. That’s the **power circuit**. The moving carrier links the two sides mechanically.`,
      'Release|Press S1',
    ),
    ask(
      '11a',
      'What crosses from the 24 V side to the three poles?',
      ['The return wire', 'Motion of the carrier', 'Motor current'],
      1,
      'The coil pulls the carrier across an air gap.',
    ),
    lab(
      'starter',
      1,
      'Hear the clack. Then what?',
      `Close the starter with S1. Now open Q1 while keeping the request on. K2 can still pull in. Its AUX contact can still close.

The motor has lost all three phases. A lamp fed from AUX would tell you the carrier moved. Would it tell you the shaft turned?

Green marks a path carrying current. On the AC side the moving marks just help you follow the route. The real current reverses.`,
      'Release|Press S1|Trip F2|Open Q1',
    ),
    ask(
      '11b',
      'K2 is pulled in and M1 has lost all three phases. Which simulated fault fits?',
      ['Q1 opened', 'F2 opened 95–96'],
      0,
      'With 95–96 open the coil would drop out too.',
    ),
    lab(
      'starter',
      1,
      'Prove where the sound comes from',
      `Start M1. Simulate a fault that stops it but leaves the coil on. Then try the trip that silences the coil as well. Release S1 to end the simulation.

Each fault button starts a separate trial with S1 held.`,
      'Release|Press S1|Trip F2|Open Q1',
      [1, 3, 2, 0],
      'Press S1, open Q1, trip F2, then release. Compare the rectangle on the left with the circle on the right.',
    ),
  ]),
  lesson(12, 's1.1.1', 'The box between Start and K2', [
    lab(
      'rack',
      0,
      'Follow the little green lights',
      `Yesterday the operator wanted jog. Today she wants one tap to keep the pump running. You could move a wire. Or you could put this rack between Start and K2 and change the instructions inside it.

The white supply feeds a **programmable logic controller**, or **PLC**. Find the processor marked **CPU**. PWR means it has power.

Try Start. The **DI** card reads digital inputs. The **DO** card switches digital outputs. Look for an LED on each.`,
      'Release|Start',
    ),
    lab(
      'rack',
      1,
      'Where the copper stops',
      `Inside this input, current lights a tiny emitter. On the other side of a gap a receiver sees the light. That gives the processor electrical **isolation** from the field wire.

The instructions the CPU runs are its **program**. Our program asks an output transistor to switch the coil. Select **Input only**. A lit input LED doesn’t promise an output. The processor gets a say in between.`,
      'Release|Start|Input only',
    ),
    ask(
      '12a',
      'The Start light comes on. Which part decides whether K2 should follow?',
      ['DI', 'CPU', 'The supply'],
      1,
      'DI reports a signal. The CPU runs the rule.',
    ),
    lab(
      'rack',
      2,
      'One screw, one light',
      `A single signal on a card is a **channel**. Our first one is numbered zero. On the drawing, the DI box represents the input card. Start feeds 24 V into In 0. Its common returns to 0 V.

Follow Out 0 to A1 of K2. A2 goes to 0 V. Try Start. The line through the CPU shows information passing between cards. The output draws its coil current from the 24 V supply.`,
      'Release|Start|Input only',
    ),
    lab(
      'cabinet',
      1,
      'Open the cabinet',
      `Click the door. Pick each unit inside. The identification strip on the front matches the name under the drawing.

Find the rail with the processor. Now look one rail down. A change to the instructions leaves all that motor wiring in place.`,
      'Door|Supply|CPU|DI|DO|Q1|K2|F2|Strip',
    ),
    lab(
      'rack',
      2,
      'Prove the output follows',
      `The starter has been changed to jog. First give the input a signal with the output inhibited. Then let the controller pass Start through to K2. Release the button and check both lights go out.`,
      'Release|Start|Input only',
      [2, 1, 0],
      'Choose Input only, Start, then Release. Follow the green path one card at a time.',
    ),
  ]),
  lesson(13, 's1.control.13', 'One trip round the loop', [
    lab(
      'cycle',
      1,
      'Catch the light before the CPU does',
      `Press Start and freeze there. Only the top line changes. Press **Read**. Now the processor has a copy.

One pass round the controller’s loop is a **scan**. In our PLC it reads the inputs, runs your instructions and writes the outputs. The two rows in the middle are its working copies, called the **process image**.

Choose **Run rule**, then **Write**. The rule here simply copies Start. When does the real output change?`,
      'Rest|Press|Read|Run rule|Write',
    ),
    ask(
      '13a',
      'The processor has finished the rule. Which row can still be waiting?',
      ['Input copy', 'Field coil'],
      1,
      'The output copy has changed. The write still has to happen.',
    ),
    lab(
      'cycle',
      1,
      'Lift your finger',
      `Select **Write**. Both copies are on. Now select **Release**.

If you read a switch twice inside a C loop, it might change between reads. Here both instructions look at the same saved input. Follow the next three steps. Count how many rows still say ON after the new read.`,
      'Rest|Press|Read|Run rule|Write|Release|Read again|Run again|Write again',
    ),
    ask(
      '13b',
      'A release comes just after the read. When will the input copy first show it?',
      ['At the next read', 'At the current write'],
      0,
      'Only a read refreshes the input copy in this model.',
    ),
    lab(
      'cycle',
      1,
      'Take the pump through a full jog',
      `The coil follows Start. Press, then carry the signal through one scan. When the coil comes on, release Start and carry that change through a second scan.

The controls are snapshots. Choose them in the order the controller needs.`,
      'Rest|Press|Read|Run rule|Write|Release|Read again|Run again|Write again',
      [1, 2, 3, 4, 5, 6, 7, 8],
      'Press → Read → Run rule → Write. Release → Read again → Run again → Write again.',
    ),
  ]),
  lesson(14, 's1.control.14', 'Reading a cabinet drawing', [
    lab(
      'print',
      1,
      'Find the two long lines',
      `The wire on the door bends round a hinge. Here it runs straight down the page. A **schematic** keeps the connections and leaves out the geography.

Start on the left. The top rail **L+** is our positive 24 V feed. The lower rail **M** is its 0 V return. The M inside the circle belongs to the motor symbol.

Press S1. Trace the route from one rail to the other. The drawing keeps the contacts in their rest positions. Green shows where current flows now.`,
      'Release|Press S1',
    ),
    lab(
      'print',
      1,
      'Two places called -K2',
      `Find the rectangle on the left. Its tag is **-K2**. The same tag beside three contacts on the right tells you which coil moves them.

The smaller marks work like pin numbers on an IC. Start at S1 terminal 14. Your next stop is F2 terminal 95. Continue from 96 to A1.

Try a thermal trip. Which of those numbers sit on opposite sides of the break?`,
      'Release|Press S1|Trip F2',
    ),
    ask(
      '14a',
      'The drawing says -K2 beside three poles. Where is the matching coil?',
      ['At 95–96', 'At A1–A2 of K2', 'At 13–14 of S1'],
      1,
      'The tag ties the two parts together. The terminal labels tell you which part you found.',
    ),
    fill(
      '14b',
      'Trace down through the healthy overload. Which terminal comes next?',
      '95 → 96 → ___ on K2',
      ['A1|a1'],
      'A1 takes the feed. A2 connects to M.',
    ),
    lab(
      'print',
      1,
      'Find the missing return path',
      `S1 is held and the main feed is healthy. Recreate an open contact between 95 and 96. Then replay a healthy press, followed by a release. Look for current all the way to M during the press.`,
      'Release|Press S1|Trip F2|Open Q1',
      [2, 1, 0],
      'Trip F2, select Press S1 for a fresh trial, then Release.',
    ),
  ]),
  lesson(15, 's1.control.15', 'Read the time along the top', [
    lab(
      'time',
      1,
      'When did my finger move?',
      `Read this **timing diagram** like a scope. Time runs left to right in milliseconds. One division is 10 ms.

Follow S1 from the left. Low means released. The vertical step up records a press. The high stretch tells you how long the finger stayed down. Slide the orange line along to the drop.`,
      '0|10|20|30|40|50|60',
    ),
    ask(
      '15a',
      'S1 rises at 10 ms and falls at 50 ms. How long was the press?',
      ['10 ms', '40 ms', '50 ms'],
      1,
      'Subtract the two readings, just as you would with scope cursors.',
    ),
    lab(
      'time',
      2,
      'Read straight down',
      `We wired the lamp directly through S1. Put the line at 20 ms. Read the button first, then the lamp underneath it.

Both traces are high. Move to 60 ms. What do the two low lines mean now?`,
      '0|10|20|30|40|50|60',
    ),
    lab(
      'time',
      3,
      'Now the lamp waits',
      `Start at 10 ms again. The button goes high. The lamp takes until 30 ms to join it.

The gap between those rising edges is the **delay**. Follow the falling edges as well. This circuit switches off immediately.`,
      '0|10|20|30|40|50|60',
    ),
    fill(
      '15b',
      'A different lamp rises at 40 ms after a press at 10 ms. How long did it wait?',
      '___ ms',
      ['30'],
      'Read the two rising edges against the same scale.',
    ),
    lab(
      'time',
      4,
      'Match the recorded lamp',
      `S1 goes high at 10 ms. The customer wants H1 to light at exactly 30 ms and go dark at 50 ms.

First run a direct connection as a reference. Then set the delay that matches the request. Check the falling edges line up.`,
      'Direct|10 ms|20 ms|30 ms',
      [0, 2],
      'Choose Direct, then 20 ms. A rise at 10 plus 20 lands at 30.',
    ),
  ]),
  lesson(16, 's1.2.1', 'From screw to bit', [
    lab(
      'input',
      1,
      'Three places to look',
      `Press Start. Follow the wire to the screw, then look just above it. The LED tells you this input sees voltage.

After the read you can see the same signal as a **memory bit**. A one means the input is on. Release the button and follow the zero back to the screw. Here we show settled readings.`,
      'Release|Press',
    ),
    lab(
      'input',
      2,
      'Give that bit an address',
      `Look under the drawing. **%IX0.0** is the address of the bit you just watched.

% introduces a direct address. I means input. X picks a single bit. The first zero is byte zero. The last zero picks bit zero in that byte.

For an output, change I to Q. Our first coil command lives at **%QX0.0**. In the program we give those locations names so you can read Start instead of counting dots.`,
      'Release|Press',
    ),
    fill(
      '16a',
      'Point to bit 3 of input byte 1.',
      '%___',
      ['IX1.3|ix1.3'],
      'I for input, X for a bit, then byte 1 and bit 3.',
    ),
    lab(
      'input',
      3,
      'The LED can flicker',
      `Imagine the cable passes a noisy motor drive. Our example input guarantees low at 0 to 5 V and high at 15 to 30 V. Between those bands, check the card data.

Try the spike. The detector sees 24 V for 2 ms. A **filter** waits for 5 ms of steady voltage before accepting a change. Try a longer press. We’re showing a detector LED ahead of that filter.`,
      'Rest|Spike|Clear|Long press',
    ),
    ...old('2.1', 2),
    ask(
      '16b',
      'What else will that filter remove?',
      ['A genuine 2 ms press', 'A steady signal lasting a second'],
      0,
      'The filter only sees duration. It has no way to ask where the pulse came from.',
    ),
    lab(
      'input',
      3,
      'Prove the filter earns its keep',
      `The input has a 5 ms filter. Inject a 2 ms spike, let the line settle back at zero, then try a 10 ms press. Get a one into memory only on the real press.`,
      'Rest|Spike|Clear|Long press',
      [1, 2, 3],
      'Select Spike, Clear, then Long press. Compare the LED with the number on the right.',
    ),
  ]),
  lesson(17, 's1.2.2', 'The stop button nobody pressed', [
    lab(
      'stopWire',
      1,
      'A pump stops at lunch',
      `Nobody touched Stop. The operator points at the dark LED. “The PLC thinks I pressed it.”

Select **NC healthy**. Current passes through the released button. The controller allows the pump to run while it sees a one.

Compare **NC pressed** with **NC break**. Can you tell those two events apart by looking at the bit?`,
      'NC healthy|NC pressed|NC break',
    ),
    ask(
      '17a',
      'The bit reads zero. What do you know for sure?',
      ['Somebody pressed Stop.', 'The controller has lost permission to run.', 'A wire broke.'],
      1,
      'Both the button and a broken conductor can take the signal away.',
    ),
    lab(
      'stopWire',
      1,
      'Swap the contact and the rule',
      `Select **NO healthy**. Now the controller expects a one when somebody asks it to stop. Pressing the button works.

Break the wire. The idle signal and the broken wire look identical. That’s why the ordinary Stop on our trainer carries current when healthy.

This single input cannot detect every fault. The exercise simulates a process stop. Machine safety needs separate engineering.`,
      'NC healthy|NC pressed|NC break|NO healthy|NO pressed|NO break',
    ),
    ask(
      '17b',
      'Which case can hide a request to stop?',
      ['A broken NC circuit', 'A broken NO circuit with one meaning stop'],
      1,
      'With the NO wire open the request can never reach the input.',
    ),
    lab(
      'stopWire',
      1,
      'Test a replacement Stop',
      `Choose the circuit that withdraws permission if a wire breaks. Prove it works when healthy, press the button, and then simulate the broken wire. Finish with the circuit restored and the button released.`,
      'NC healthy|NC pressed|NC break|NO healthy|NO pressed|NO break',
      [0, 1, 2, 0],
      'NC healthy → NC pressed → NC break → NC healthy. A one permits running. Starting is a separate request.',
    ),
  ]),
  lesson(18, 's1.3.1', 'Turn the drawing sideways', [
    lab(
      'rungs',
      1,
      'Two rails and a wire',
      `Take the two supply rails from our schematic. Turn the page until the positive rail stands on the left. Add another line between the rails and the picture starts to look like a **ladder**.

Each horizontal line is a **rung**. In the controller we can try a bare wire. Green shows a logical path from left to right. There’s no physical current here.`,
      'Trace',
    ),
    lab(
      'rungs',
      2,
      'Put a question in the wire',
      `The two short bars ask whether S1 is on. Press S1. Green reaches the other side. The PLC calls a one **TRUE** and a zero **FALSE**.

That’s a normally open ladder contact. It tests a stored bit. The metal contact out on the door could be either kind.`,
      'Released|Press S1',
    ),
    lab(
      'rungs',
      3,
      'Now add a slash',
      `Try the same press. The slash reverses the question. This normally closed test passes when the bit is zero.

Think of a healthy NC Stop. Its bit is one. To let the path through while Stop is healthy you’d use the plain bars.`,
      'Released|Press S1',
    ),
    lab(
      'rungs',
      4,
      'Give the path a job',
      `The curved brackets are a ladder coil. Each scan writes the state arriving at the brackets into H1, the lamp command. Try both positions.

You’ve just run a one-rung **program**. When the path goes grey the coil writes zero.`,
      'Released|Press S1',
    ),
    lab(
      'rungs',
      5,
      'Add a second route',
      `You once ran a wire around Start so K1 could keep itself on. Here a **parallel branch** gives a second switch the same chance to light H1.

Either route works. In series you would need both. On the next panel H2, H3 and H4 are more lamps. PB1, PB2 and PB3 are its momentary push buttons and S1 to S3 are maintained switches.`,
      'Neither|S1|S2|Both',
    ),
    ask(
      '18a',
      'A closed Stop circuit puts a one in memory. Which test passes it?',
      ['Bars with a slash', 'Plain bars'],
      1,
      'The plain test passes a one, regardless of the construction of the button.',
    ),
    read(
      'Before you edit',
      `Click a cell. Press **C** for plain bars, **/** for a slashed pair, **W** for wire or **O** for a coil. Type the name above the rung. Delete clears the cell.

For a second path, add a row with **+ Row**. **E** joins its right edge to the row above. **B** joins the left edge. Run starts repeated scans. Step does one.`,
    ),
    {
      ...(old('3.1', 5)[0] as Extract<Card, { type: 'program' }>),
      body: 'Run this series circuit. Try both switches. Then move S2 onto a branch below S1 and check whether either switch can light H1 alone.',
    },
    ...old('3.1', 7),
  ]),
  lesson(19, 's1.3.2', 'Holding after release', [
    read(
      'Put the relay back on the bench',
      `Remember the click when K1 picked up? Its own contact carried the current after you let go. We can make a branch in the PLC do the same job.

On this starter **OL** is the overload permission. OL and STOP both read one when healthy. MOTOR is our command to the contactor. AUX comes back from the moving carrier.

First run the jog version. Which instruction loses its path when your finger comes off?`,
    ),
    ...old('3.2', 0, 2, 3, 5, 10),
  ]),
  lesson(20, 's1.3.3', 'A roller and a float', [
    lab(
      'switches',
      0,
      'Take your finger away',
      `Look at the roller on the left. A moving machine part can push it as easily as you pressed Start. It tells us when the part reaches a particular position. That’s a **limit switch**.

The orange ring on the right rides up a stem as the water rises. That’s a **float switch**. Both are **sensors**. They let the controller know something happened outside the cabinet.`,
      'Rest|Move both',
    ),
    lab(
      'switches',
      1,
      'Two ways to close a gap',
      `Watch the cam roll past the lever. Inside the head, the pivot pushes a spring contact over.

Our float has a magnet inside the ring. As it reaches the two thin metal reeds sealed in the stem, the reeds pull together. The water never reaches the contact.`,
      'Rest|Move both',
    ),
    ask(
      '20a',
      'Which part moves with the water?',
      ['The stem', 'The sealed wires', 'The ring carrying the magnet'],
      2,
      'The stem stays put. The ring carries its magnet past the reeds.',
    ),
    lab(
      'switches',
      2,
      'One drawing for either switch',
      `On this trainer both devices give you an NO pair brought out to terminals 13 and 14. Feed 13 with 24 V. Follow 14 to an input. Where does its current return?

We’ve fitted two floats in a drainage pit. The drawing calls the upper input **LS_HIGH** and the lower one **LS_LOW**. Each reads one when covered.`,
      'Rest|Move both',
    ),
    read(
      'The pump starts six times in a minute',
      `One float at the top would start the pump. A centimetre later it would stop it. A small wave would start it again.

Use the upper float like Start. Put the lower float in series with the entire holding path. The motor can now run right down to the lower float. Different switching levels on the way up and down give you **hysteresis**.

AUTO is the selector position that hands the job to the PLC. ALARM drives a red warning lamp called a beacon.`,
    ),
    ...old('3.3', 5, 6, 7),
  ]),
  lesson(21, 's1.2.3', 'A target without a touch', [
    lab(
      'eyes',
      0,
      'Find the face that looks at the work',
      `The threaded barrel on the left has two nuts. They let you set the gap between its blue end and a passing steel tooth. It’s an **inductive** sensor.

Now turn the blue housing towards you. Those red windows belong to a **photoelectric** sensor. This head sends and receives light. Other versions split those jobs across the conveyor.`,
      'Inspect',
    ),
    lab(
      'eyes',
      1,
      'Try a cardboard box',
      `The barrel has a coil driven by an oscillator. Steel near the face takes energy out of the field. The electronics detect the drop in oscillation and turn a transistor on.

On the right we’ve separated the light source and receiver. This pair switches on when something blocks the beam. Try steel, then cardboard. Which sensor would count parcels?`,
      'Clear|Steel|Cardboard',
    ),
    ask(
      '21a',
      'Which would you use to pick up just the steel tooth beside a cardboard carton?',
      ['Inductive', 'Beam interruption'],
      0,
      'Both objects can block light. Only the metal tooth loads the coil appreciably.',
    ),
    lab(
      'eyes',
      2,
      'Follow the black wire',
      `On this three-wire unit, brown on pin 1 brings 24 V. Blue on 3 returns to zero. Black on 4 goes to **I0**, input zero.

A **PNP** output switches black up to 24 V. It supplies current. Pair it with a **sinking** card whose common (COM) returns to zero.

An **NPN** output pulls black down to zero. It needs a **sourcing** input that supplies current from a positive common. Try the four combinations. The target stays put.`,
      'PNP + sink|PNP + source|NPN + sink|NPN + source',
    ),
    ...old('2.3', 2, 7),
    {
      ...(old('2.3', 4)[0] as Extract<Card, { type: 'animation' }>),
      body: 'Keep the sinking card. Fit an NPN sensor. Follow the path from the common to the black wire.',
    },
    {
      ...(old('2.3', 5)[0] as Extract<Card, { type: 'animation' }>),
      body: 'Now pair the NPN sensor with a sourcing input designed for a positive common.',
    },
    ...old('2.3', 6, 8),
    lab(
      'eyes',
      2,
      'Test the spare from stores',
      `The existing input has a zero-volt common. A technician brings an NPN spare. Reproduce the mismatch with a target present. Then keep the card and choose a sensor that lights the channel LED.`,
      'PNP + sink|PNP + source|NPN + sink|NPN + source',
      [2, 0],
      'NPN + sink leaves both ends low. PNP + sink gives the input a complete path.',
    ),
  ]),
  lesson(22, 's1.code.22', 'Your first lines of Structured Text', [
    lab(
      'syntax',
      1,
      'Where is main?',
      `A colleague hands you a starter program that looks almost like C. This language is **Structured Text**, usually shortened to **ST**.

Play the two lines. PROGRAM gives the block a name. END_PROGRAM closes it. Imagine the PLC calling this function once per scan.

Our editor supplies that outer pair for you. Type only what goes inside.`,
      'Open|Close',
      undefined,
      undefined,
      [
        ['PROGRAM Call', 'void Call(void) {', 'PROGRAM', 'No locals yet', 'Name the block'],
        ['END_PROGRAM', '}', 'END_PROGRAM', 'No locals yet', 'Return to the controller'],
      ],
    ),
    fill(
      '22a',
      'Close the block in a printed listing.',
      'PROGRAM Call\n___',
      ['END_PROGRAM|end_program'],
      'The course editor supplies both lines.',
    ),
    lab(
      'syntax',
      1,
      'Reserve one place',
      `VAR starts the declarations. Write the name first, follow it with a colon, then the type. End that declaration with a semicolon. END_VAR closes the list.

**BOOL** holds TRUE or FALSE. Our local variable starts FALSE and keeps its value between scans. Think of a static local in C. The panel names S1 and H1 are already declared.`,
      'Begin|Name|Type|End line|Close',
      undefined,
      undefined,
      [
        ['VAR', '/* locals */', 'VAR', '—', 'Begin declarations'],
        ['lit : BOOL;', 'static bool lit;', 'lit', '—', 'Choose a name'],
        ['lit : BOOL;', 'static bool lit;', 'BOOL', 'lit · FALSE', 'Choose a Boolean'],
        ['lit : BOOL;', 'static bool lit;', ';', 'lit · FALSE', 'Finish this declaration'],
        ['END_VAR', '/* body */', 'END_VAR', 'lit · FALSE', 'Begin instructions'],
      ],
    ),
    fill(
      '22b',
      'Repair the declaration. Supply the punctuation.',
      'lit ___ BOOL___',
      [':', ';'],
      'The colon separates name and type. The semicolon finishes the line.',
    ),
    lab(
      'syntax',
      1,
      'Follow a one into the lamp',
      `Read the right side first. The pair **:=** writes that value into the name on the left. In C you’d use a single equals sign.

Watch the values change at each semicolon. Text between (* and *) is a comment. The controller skips it.`,
      'Comment|Read|Assign|Write|Output',
      undefined,
      undefined,
      [
        ['(* call *)', '/* call */', '(* call *)', 'S1 1   lit 0   H1 0', 'Comment only'],
        ['lit := S1;', 'lit = S1;', 'S1', 'S1 1   lit 0   H1 0', 'Read the switch'],
        ['lit := S1;', 'lit = S1;', ':=', 'S1 1   lit 0   H1 0', 'Write towards the left'],
        ['lit := S1;', 'lit = S1;', ';', 'S1 1   lit 1   H1 0', 'Store the result'],
        ['H1 := lit;', 'H1 = lit;', 'H1', 'S1 1   lit 1   H1 1', 'Next line sees the new value'],
      ],
    ),
    fill('22c', 'Write the switch value into the lamp command.', 'H1 ___ S1;', [':='], 'Use the assignment pair.'),
    lab(
      'syntax',
      1,
      'One equals sign asks a question',
      `In ST a single **=** compares two values. In C you’d write **==**. The comparison produces a Boolean that you can store.

Here we want the lamp on when the switch is off. Start with S1 off, then play the next scan.`,
      'Compare|Write|Read again|Write again',
      undefined,
      undefined,
      [
        ['lit := S1 = FALSE;', 'lit = S1 == false;', '= FALSE', 'S1 0   lit 0', 'Does zero equal FALSE?'],
        ['lit := S1 = FALSE;', 'lit = S1 == false;', ':=', 'S1 0   lit 1', 'Store TRUE'],
        ['lit := S1 = FALSE;', 'lit = S1 == false;', 'S1', 'S1 1   lit 1', 'Next scan reads one'],
        ['lit := S1 = FALSE;', 'lit = S1 == false;', ':=', 'S1 1   lit 0', 'Store FALSE'],
      ],
    ),
    fill(
      '22d',
      'Compare first and store the answer in lit.',
      'lit ___ S1 ___ FALSE;',
      [':=', '='],
      'The single equals sign compares. The colon and equals sign store.',
    ),
    {
      type: 'exercise',
      id: 's1.code.22.ex1',
      exercise: {
        plant: 'panel',
        task: 'Wire the desk call in ST. H1 must follow switch S1. Light H2 only when S1 is off. Run both positions before you submit.',
        starter: { lang: 'st', code: 'H1 := S1;' },
        solution: { lang: 'st', code: 'H1 := S1;\nH2 := S1 = FALSE;' },
        hint: 'Compare S1 with FALSE and send the answer to H2.',
        scenarios: [
          {
            name: 'Off, on and off again',
            steps: [
              { at: 0, set: { S1: false } },
              { at: 40, expect: { H1: false, H2: true } },
              { at: 100, set: { S1: true } },
              { at: 150, expect: { H1: true, H2: false } },
              { at: 200, set: { S1: false } },
              { at: 250, expect: { H1: false, H2: true } },
            ],
          },
        ],
      },
    },
  ]),
  lesson(23, 's1.code.23', 'Choosing a path', [
    lab(
      'syntax',
      1,
      'Read the copper in words',
      `Two contacts in series become **AND**. A parallel route becomes **OR**. A slashed contact becomes **NOT**.

Use parentheses around a branch before you put it in series with Stop. For a holding circuit the branch is (START OR MOTOR). Here MOTOR on the right still holds the value from the previous scan.`,
      'Series|Parallel|Slash',
      undefined,
      undefined,
      [
        ['H1 := S1 AND S2;', 'H1 = S1 && S2;', 'AND', 'S1 1   S2 0   H1 0', 'Both must pass'],
        ['H1 := S1 OR S2;', 'H1 = S1 || S2;', 'OR', 'S1 1   S2 0   H1 1', 'Either can pass'],
        ['H1 := NOT S2;', 'H1 = !S2;', 'NOT', 'S1 1   S2 0   H1 1', 'Invert S2'],
      ],
    ),
    fill(
      '23a',
      'Either button can call. S3 must be off.',
      'H1 := (S1 ___ S2) ___ ___ S3;',
      ['OR|or', 'AND|and', 'NOT|not'],
      'Join the buttons in parallel, then put the inverted test in series.',
    ),
    lab(
      'syntax',
      1,
      'What if you need a whole line?',
      `**IF** asks a question. **THEN** starts the instructions for a yes. **ELSE** starts the alternative. Close the choice with **END_IF** and a semicolon.

Step through two scans. The controller reads down the page and skips the unused arm. Without an ELSE, a skipped assignment leaves the old value in place.`,
      'Test|Yes|Close|Retest|Else|No|End',
      undefined,
      undefined,
      [
        ['IF S1 THEN', 'if (S1) {', 'IF', 'S1 1   H1 0', 'Test the switch'],
        ['H1 := TRUE;', 'H1 = true;', 'TRUE', 'S1 1   H1 1', 'Take the first arm'],
        ['END_IF;', '}', 'END_IF', 'S1 1   H1 1', 'Skip the alternative'],
        ['IF S1 THEN', 'if (S1) {', 'THEN', 'S1 0   H1 1', 'Next scan reads zero'],
        ['ELSE', '} else {', 'ELSE', 'S1 0   H1 1', 'Take the second arm'],
        ['H1 := FALSE;', 'H1 = false;', 'FALSE', 'S1 0   H1 0', 'Clear the lamp'],
        ['END_IF;', '}', ';', 'S1 0   H1 0', 'Finish this statement'],
      ],
    ),
    fill(
      '23b',
      'Repair the missing words and punctuation.',
      'IF S1 ___ H1 := TRUE; ___ H1 := FALSE; ___;',
      ['THEN|then', 'ELSE|else', 'END_IF|end_if'],
      'THEN begins the yes arm. ELSE begins the other one. END_IF closes both.',
    ),
    read(
      'Two jobs for the same starter',
      `On this sheet the motor contactor is K1. The starter’s STOP and OL permissions both read TRUE when healthy. The output MOTOR drives the coil. AUX reports the carrier position.

First make the lamps tell the truth during jog. Then give the pump a holding path and try a broken Stop wire. In each version read the assignments from top to bottom before you press Run.`,
    ),
    ...old('1.1', 9),
    ...old('2.2', 9),
  ]),
  lesson(24, 's1.1.2', 'The carton between two reads', [
    ...old('1.2', 0, 2, 4),
    read(
      'Six milliseconds of cardboard',
      `A carton cuts the light beam at 2 ms and clears it at 8 ms. You sample at 0 and 10 ms. Both readings say clear. Moving a line of code won’t bring that carton back.

For a short pulse, use hardware that counts changes between scans. Check the input filter too. A pulse has to reach the counter in the first place.

A slow scan costs time. A stalled scan costs you control. A **watchdog** is a timer the controller expects to service regularly. A timeout can stop the task and raise a fault. Check the configured output behaviour for the particular controller.`,
    ),
    ...old('1.2', 6, 7, 10, 12),
  ]),
  lesson(25, 's1.5.1', 'The shift that made a negative count', [
    lab(
      'syntax',
      1,
      'One more than 32 767',
      `At lunch the counter shows 32 767. One carton later the display goes negative. Open the declaration.

**INT** is a signed 16-bit integer. In our simulator the next increment wraps. Use **DINT**, the signed 32-bit type, for a longer shift. Check the target controller’s overflow behaviour before relying on it.

The register view groups binary digits with underscores. A 2# prefix means base two. The assignment inside a declaration sets the starting value. It doesn’t run every scan.`,
      'Narrow|Add one|Wider',
      undefined,
      undefined,
      [
        ['n : INT := 32767;', 'int16_t n = 32767;', 'INT', 'n   32767', 'Largest signed 16-bit value'],
        ['n := n + 1;', 'n = n + 1;', '+ 1', 'n  −32768', 'Simulator wraps at 16 bits'],
        ['n : DINT := 32767;', 'int32_t n = 32767;', 'DINT', 'n   32767', 'Restart with a wider counter'],
      ],
    ),
    ...old('5.1', 1),
    lab(
      'syntax',
      1,
      'A fraction and a duration',
      `Use **REAL** for a 32-bit floating point measurement. Use **TIME** for a duration. T#2s means two seconds. In the C column we’ve chosen to count milliseconds.

`,
      'Fraction|Duration',
      undefined,
      undefined,
      [
        ['level : REAL;', 'float level;', 'REAL', 'level  0.0', 'Keep the fractional part'],
        ['t : TIME := T#2s;', 'int32_t ms = 2000;', 'T#2s', 't  2000 ms', 'Store a duration'],
      ],
    ),
    ...old('5.1', 7),
    lab(
      'syntax',
      1,
      'Keep half a litre',
      `Divide two integers and the fraction disappears before the result reaches a REAL. Convert first. **INT_TO_REAL** turns the count into a floating point value. **REAL_TO_INT** takes you back to a rounded integer.

In the next exercises, > and < work as in C. Add an equals sign to include the endpoint.`,
      'Divide|Convert|Round',
      undefined,
      undefined,
      [
        ['x := n / 2;', 'x = n / 2;', '/', 'n  7    x  3.0', 'Integer division'],
        ['x := INT_TO_REAL(n);', 'x = (float)n;', 'INT_TO_REAL', 'n  7    x  7.0', 'Now divide x by 2.0 to get 3.5'],
        ['n := REAL_TO_INT(x);', 'n = lrintf(x);', 'REAL_TO_INT', 'x  3.5    n  4', 'Round to an integer'],
      ],
    ),
    fill(
      '25a',
      'Keep the fraction in a division by 10.',
      'x := ___(n) / 10.0;',
      ['INT_TO_REAL|int_to_real'],
      'Convert the numerator before the division.',
    ),
    {
      type: 'exercise',
      id: 's1.code.25.ex1',
      exercise: {
        plant: 'panel',
        task: 'This bench adds one carton per scan starting at 32766. Keep the count rising past 32767. Light H1 once the count reaches 32768 and leave it lit as counting continues.',
        starter: { lang: 'st', code: 'VAR n : INT := 32766; END_VAR\nn := n + 1;\nH1 := n >= 32768;' },
        solution: { lang: 'st', code: 'VAR n : DINT := 32766; END_VAR\nn := n + 1;\nH1 := n >= 32768;' },
        hint: 'Check the width of n.',
        scenarios: [
          {
            name: 'Across the boundary',
            steps: [
              { at: 10, expect: { n: 32767, H1: false } },
              { at: 20, expect: { n: 32768, H1: true } },
              { at: 100, expect: { n: 32776, H1: true } },
            ],
          },
        ],
      },
    },
  ]),
  lesson(26, 's1.4.1', 'An empty tank still draws current', [
    lab(
      'level',
      0,
      'How much room is left?',
      `Both floats on the pit can be dry. Is there room for another tanker?

Look at the threaded fitting under the round head. It sits near the bottom of an open tank. The weight of the water above it creates pressure. This **level transmitter** turns that pressure into a current. The module beside it measures milliamps.`,
      'Inspect',
    ),
    lab(
      'level',
      1,
      'Watch the thin wall',
      `Fill the tank. Pressure bends a thin diaphragm. Its movement is tiny, so we’ve exaggerated it. The electronics measure the deflection and adjust the current.

Empty the tank. The reading stops at 4 mA. That gives us a live zero. A cable break would take us all the way to zero current.`,
      'Empty|Half|Full',
    ),
    lab(
      'level',
      2,
      'Only two wires',
      `The circle is our transmitter **LT1**. Supply positive goes to +. The − terminal feeds the analog input **AI**, which returns to zero. The same current powers the head and carries its reading around this **4–20 mA loop**.

The card turns current into a whole number of **raw counts**. Our 0–20 mA card uses 0 to 27648. Empty gives 5530. We call that input LEVEL_RAW. Its address %IW0 means input word zero, a 16-bit value.`,
      'Empty|Half|Full|Break',
    ),
    ...old('4.1', 3, 5),
    read(
      'What does a reading of 21 mA mean?',
      `You can set some transmitters to announce a fault by driving the current high. Others drive it low. **NAMUR NE 43** reserves signals at or below 3.6 mA and at or above 21 mA for failure.

Our training logic accepts the measurement band from 3.8 to 20.5 mA. The small gaps at either end are outside that band too. The simulated tank injects low failures only. Its exercises check the lower limit.

On the next plot read current across the bottom and level up the side. The slope tells you how many percent you gain per milliamp.`,
    ),
    ...old('4.1', 7, 8),
    lab(
      'level',
      2,
      'Separate an empty pit from a broken cable',
      `Show a healthy empty tank first. Then simulate a broken loop with water still in the tank. Restore a half-full reading. Leave the input at 12 mA.`,
      'Empty|Half|Full|Break|High fault',
      [0, 3, 1],
      'Empty → Break → Half. Only the broken wire gives zero current.',
    ),
  ]),
  lesson(27, 's1.4.2', 'How many litres are really in there?', [
    read(
      'The tank is empty. The screen says 20%.',
      `Someone divided the reading by 27648. Try it with an empty tank. You get 5530 divided by 27648. There’s the missing fifth.

Put the zero back where it belongs. Subtract 5530 from each reading. Full scale is now 27648 minus 5530, or 22118 counts.

For percent, use **INT_TO_REAL(LEVEL_RAW - 5530) * 100.0 / 22118.0**. That gives you a fraction even when the tank is barely wet.`,
    ),
    ...old('4.2', 2, 4, 6, 7),
    ...old('5.1', 8),
    ...old('4.2', 9),
  ]),
  lesson(28, 's1.5.2', 'What survives the power cut?', [
    lab(
      'syntax',
      1,
      'Ask the night shift',
      `The red lamp was on at midnight. By six the pump is running and nobody remembers a trip. What would you like the controller to remember for you?

A normal local keeps its value between scans. In this simulator it goes back to its initial value after a power cycle. Put **RETAIN** after VAR to keep a value through that restart. Think of saving a flag in nonvolatile memory on your board. C has no portable keyword for this.

Try a trip followed by a restart. Watch the command drop away.`,
      'Declare|Trip|Restart',
      undefined,
      undefined,
      [
        ['VAR RETAIN', '/* nonvolatile */', 'RETAIN', 'seen 0   run 1', 'Declare seen as retained'],
        ['seen := TRUE;', 'seen = true;', 'TRUE', 'seen 1   run 0', 'Record the trip'],
        ['VAR RETAIN', '/* restored */', 'RETAIN', 'seen 1   run 0', 'Keep the record across a restart'],
      ],
    ),
    ...old('5.2', 1, 2),
    read(
      'Keep the evidence',
      `A start count is useful after a power dip. So is an alarm that nobody has acknowledged. Keep those.

Leave the run command in ordinary memory on our starter. When power returns, it waits for Start. A maintained request or a stuck Start can still be present, so clearing memory alone cannot guarantee a safe restart.

In the next task STOP reads zero during a press. OL reads zero during a trip. Acknowledging a trip should only clear the memory after OL has come back.`,
    ),
    ...old('5.2', 4, 6),
  ]),
  lesson(29, 's1.6.1', 'Commission the lift station', [
    read(
      'Rain is due at four',
      `Your sump is now collecting water from a whole building. The pump lifts it to a drain above the pit. That makes this a **lift station**.

The inlet valve controls the usual feed. Rain can still enter with the valve shut. Set the normal start level at 70% so the pump gets a head start on the storm. Stop at 15%.

The upper float sits at 90%. The lower one sits at 10%. If the transmitter cable breaks, those two switches are all you have left. What should the lamp tell the operator?`,
    ),
    ...old('6.1', 1, 2, 3),
  ]),
  lesson(30, 's1.6.2', 'Three calls from the pit', [
    read(
      'The electrician has your number',
      `A month later the operator calls. Before changing the program, write down what the controller sees and what it asks for. Then check what the water actually does.

On the next card run the station in AUTO. Try each fault separately. A broken transmitter loop drives LEVEL_RAW to zero. A failed pump leaves the command intact. Watch the water for a second after each change.`,
    ),
    ...old('6.2', 1, 2, 3, 4, 5),
    {
      ...lab(
        'repair',
        1,
        'Restore the station',
        `You have three simulated service calls. Each trial runs the same lift-station program for one second from the stated starting level. AUTO is on. The inlet adds 4% per second while open. A working pump takes out 6%.

Choose the repair that fits the evidence. Check the new readings. The last call has two faults. A working high float can keep the alarm on until the water drops below 90%.`,
        'Restore level loop|Restore pump|Restore low float',
        [0, 1, 2, 0],
        'First restore the level loop. On the second call restore the pump. On the third, repair both the low float and the level loop.',
      ),
    },
  ]),
];
export function route(): Substage[] {
  const groups = [
    ['field', 'Power and motion', 0, 3],
    ['control', 'Inside the controller', 3, 9],
    ['logic', 'From wires to logic', 9, 13],
    ['code', 'Structured Text', 13, 17],
    ['process', 'The lift station', 17, 22],
  ] as const;
  const built = groups.map(([id, title, start, end]) => ({
    id: 's1.' + id,
    title,
    desc: field
      .slice(start, end)
      .map((l) => l.title)
      .join(' · '),
    lessons: field.slice(start, end),
  }));
  return built;
}
