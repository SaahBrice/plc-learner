import {lab,lesson,read,ask,fill} from './field'
import type {Card,Lesson,Substage} from '../types'
import {s1_1} from './s1_1'
import {s1_2} from './s1_2'
import {s1_3} from './s1_3'
import {s1_4} from './s1_4'
import {s1_5} from './s1_5'
import {s1_6} from './s1_6'
const original=[s1_1,s1_2,s1_3,s1_4,s1_5,s1_6]
const old=(id:string,...indices:number[])=>indices.map(i=>original.flatMap(s=>s.lessons).find(l=>l.id==='s1.'+id)!.cards[i])
const trips='Normal|Heavy load|Short circuit'
const field:Lesson[]=[
lesson(9,'s1.field.9','Two ways to lose a motor',[
lab('protection',0,'Which one moved?',`A motor has gone quiet. Look at the blue handle on the left. Try a short circuit in the simulator. The handle drops. That’s a **circuit breaker**. It can interrupt a very large fault current.

Now try a heavy load. The handle stays up. Look at the little dial on the other unit. Its scale is in amps. This **overload relay** watches the current the motor draws over time.`,trips),
lab('protection',1,'Why wait?',`A motor draws a surge as it starts. You want it to have time to get moving.

Inside this overload, two metals bonded together expand by different amounts. Hold a heavy load long enough and this **bimetal** strip bends against the latch. We’ve sped up the heating here.

A short circuit pulls in the breaker’s magnetic release almost immediately. The breaker also has thermal protection. We’re showing the part that acts first in each example.`,trips),
ask('9a','The blue handle is still up. Can you rule out a thermal trip?',['Yes, both handles move together.','No. The strip can release a different latch.'],1,'The overload can drop the contactor while the breaker stays closed.'),
lab('protection',2,'Follow two thin wires',`On this sheet **Q1** identifies the breaker. Three heavy wires pass through the overload, **F2**. The upper sketch follows one of them.

Down below, the two thin wires land on **95 and 96**. That NC contact sits in series with the K2 coil. Trip F2. The coil loses its 24 V and the three main poles spring open.

Try a short instead. This bench has an independent coil supply. Where can you still see current?`,trips),
ask('9b','Which pair would you trace on the coil drawing after F2 trips?',['13–14','A1–A2 on the breaker','95–96'],2,'The NC pair opens when the latch trips.'),
lab('protection',2,'Reproduce two service calls',`The first caller lost the coil while Q1 stayed closed. The next caller still had coil current but lost the main feed.

Reproduce the first fault. Return the simulator to **Normal**, then reproduce the second. Normal starts a fresh test with the simulated fault removed.`,trips,[1,0,2],'Heavy load opens 95–96. Select Normal, then Short circuit to open Q1.')
]),
lesson(10,'s1.field.10','Things that move',[
lab('drive',0,'Start at the pipe',`Follow the pipe down to the round casing on the right. That’s the **pump**. The ribbed body on the left is its motor. Those ribs shed heat.

Read the plate. The little wave means AC. The 3 tells you there are three phases. Each **phase** is a supply waveform, a third of a cycle behind the previous one. Here we have 400 V between phases.`,'Inspect'),
lab('drive',1,'Watch the centre',`Switch on. Three sets of windings round the outside produce a rotating magnetic field. That field induces current in the centre piece. The turning piece is the **rotor**.

The rotor follows the field a little behind its speed. The shaft turns a vaned wheel in the pump called the impeller. Water enters near its centre and leaves at the rim. We’ve slowed the view down.`,'Off|Run'),
ask('10a','The shaft turns. Which part pushes the water?',['The cooling ribs','The impeller','The fixed windings'],1,'The vanes carry water out towards the casing.'),
lab('drive',2,'Find the joint',`The bronze piece joining the shafts is a **coupling**. We’ve removed the guard in the model so you can see it.

Look below. A circle with M and 3~ stands for the motor. The drawing calls this one **M1**. Follow the three leads from the contactor outlets to the circle. Start it, then drop K2.`,'Drop K2|Pick up K2'),
lab('valve',0,'The other pipe just clicks',`The tank fills from a pipe that’s already under pressure. All we need is a way to let water through.

Rotate this brass fitting. The arrow shows the intended flow direction. The black box above it contains a coil. Together they make a **solenoid valve**.`,'Inspect'),
lab('valve',1,'Look under the plunger',`With the coil off, the spring pushes a seal onto the seat. The inlet ends there.

Apply 24 V. Just like the relay armature, the iron plunger moves towards the winding. Now the pressure difference can drive water under the seal.`,'Coil off|Apply 24 V'),
lab('valve',2,'A rectangle with a slash',`That slash identifies a solenoid on this drawing. The coil on this example has pins 1 and 2. A switched 24 V feed reaches 1. Pin 2 returns to 0 V.

Find **Y1**, the tag beside the symbol. Switch off and watch which part seats the seal again.`,'Off|On'),
ask('10b','Y1 has power but both sides of the valve are at the same pressure. What can you promise?',['A healthy plunger lifts.','The tank fills at full flow.'],0,'Opening the valve provides a path. Flow also needs a pressure difference.'),
lab('valve',2,'Give the tank two short fills',`Water is waiting at the inlet. Y1 is closed with its coil off. Admit water twice, with a definite stop between fills. Leave the inlet shut.`,'Off|On',[1,0,1,0],'Select On, Off, On, Off. Each time current disappears the spring seats the seal.')
]),
lesson(11,'s1.field.11','Two circuits in one cabinet',[
lab('starter',1,'Where do the thin wires end?',`Press S1. Follow the left path with your finger. You end up back at 0 V. You never reach the motor.

That’s the **control circuit**. Its job ends at the coil. The little dash in front of each name marks a device on this drawing.

Look right. Three poles marked K2 feed M1 from a separate 400 V source through the overload. That’s the **power circuit**. The moving carrier links the two sides mechanically.`,'Release|Press S1'),
ask('11a','What crosses from the 24 V side to the three poles?',['The return wire','Motion of the carrier','Motor current'],1,'The coil pulls the carrier across an air gap.'),
lab('starter',1,'Hear the clack. Then what?',`Close the starter with S1. Now open Q1 while keeping the request on. K2 can still pull in. Its AUX contact can still close.

The motor has lost all three phases. A lamp fed from AUX would tell you the carrier moved. Would it tell you the shaft turned?

Green marks a path carrying current. On the AC side the moving marks just help you follow the route. The real current reverses.`,'Release|Press S1|Trip F2|Open Q1'),
ask('11b','K2 is pulled in and M1 has lost all three phases. Which simulated fault fits?',['Q1 opened','F2 opened 95–96'],0,'With 95–96 open the coil would drop out too.'),
lab('starter',1,'Prove where the sound comes from',`Start M1. Simulate a fault that stops it but leaves the coil on. Then try the trip that silences the coil as well. Release S1 to end the simulation.

Each fault button starts a separate trial with S1 held.`,'Release|Press S1|Trip F2|Open Q1',[1,3,2,0],'Press S1, open Q1, trip F2, then release. Compare the rectangle on the left with the circle on the right.')
]),
]
export function route():Substage[]{
const groups=[['field','Power and motion',0,3],['control','Inside the controller',3,9],['logic','From wires to logic',9,13],['code','Structured Text',13,17],['process','The lift station',17,22]] as const
const built=groups.map(([id,title,start,end])=>({id:'s1.'+id,title,desc:field.slice(start,end).map(l=>l.title).join(' · '),lessons:field.slice(start,end)}))
return [...built,...original.map(s=>({...s,lessons:s.lessons.filter(l=>!field.some(f=>f.id===l.id))}))].filter(s=>s.lessons.length)
}
