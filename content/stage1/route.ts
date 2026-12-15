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
]
export function route():Substage[]{
const groups=[['field','Power and motion',0,3],['control','Inside the controller',3,9],['logic','From wires to logic',9,13],['code','Structured Text',13,17],['process','The lift station',17,22]] as const
const built=groups.map(([id,title,start,end])=>({id:'s1.'+id,title,desc:field.slice(start,end).map(l=>l.title).join(' · '),lessons:field.slice(start,end)}))
return [...built,...original.map(s=>({...s,lessons:s.lessons.filter(l=>!field.some(f=>f.id===l.id))}))].filter(s=>s.lessons.length)
}
