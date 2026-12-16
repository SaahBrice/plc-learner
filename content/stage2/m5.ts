import {type Unit,lesson,read,machine,sheet,q,fill,order,trace,ld,lab,project,predict,task} from './route'
import {chart} from './charts'
import type {Card} from '../types'
const bench=(body:string):Card=>({type:'timerBench',body})
const panel='panel',oven='wiredOven',pump='wiredStarter'
const timed=(type:string,pt:string,tag='PB1')=>ld('['+tag+'] {'+type+' T1 PT=T#'+pt+'} (H1)\n. .',[{name:'T1',type}])

export const m5: Unit[]=[
// 5A1
lesson('5A1','','The click comes two seconds late','paths',[
bench('Find the dial on KT1. This is a timer relay. The coil takes 24 V across A1 and A2. Set the dial to two seconds and energise it. Listen for the click and watch H1.'),
read('Two different moments','A1 gets power straight away. The contact from 15 to 18 waits. This behaviour is called an **on-delay**.\n\nOn the drawing the timing mark sits inside the top of the coil rectangle. The dashed line leads to the contact that belongs to KT1. The contact symbol stays in its resting position on paper. Watch the colour for its live state.'),
q('You see 24 V across A1 and A2 after half a second. H1 is dark. What should you check first?','The dial setting','The count on the conveyor','The order of two PLC rungs','At a two-second setting the relay is still waiting.'),
bench('Turn the dial to three seconds. Release KT1 after two and energise it again straight away. Does the first attempt buy you any time on the second?')
]),

// 5A2
lesson('5A2','','Ignore a brief wobble','timerRelay',[
read('The float bobs on every wave','A wash tank sloshes as a basket goes in. The float closes for up to 1.2 seconds on a wave. A real high level keeps it closed. The operator wants a lamp within two seconds of a steady high level.\n\nThe dial gives you a duration. In the PLC a duration has type TIME. Write **T#2s** for two seconds or **T#1500ms** for one and a half. The letters after the number tell the editor which units you mean.'),
bench('Use the switch as the float. Choose the shortest half-second setting that ignores 1.2 seconds. Try a short closure and then hold the switch until H1 lights. Compare elapsed time with the dial.'),
q('Which setting gives the earliest warning here without reacting to a 1.2 second wave?','T#1500ms','T#1s','T#3s','At one and a half seconds a wave has already passed. Three seconds would miss the deadline.'),
q('What happens to the elapsed interval on release?','It returns to zero','It pauses','The contact closes','The next attempt needs a full interval.'),
q('Would a single scan from a P contact hold this coil long enough?','No, it gives only 10 ms here','Yes, P stays on','Yes, the delay remembers the pulse','The coil must stay powered throughout the wait.')
]),

// 5B1
lesson('5B1','','Find the dial on the screen','duration pins',[
read('The box has four pins','The on-delay block is called **TON**. Follow the wire into IN. That is the signal you used to put on A1. The dial setting goes into PT, the preset time.\n\nRead across the box. Q gives the decision that used to come from terminals 15 and 18. ET shows elapsed time. You can watch it climb during the wait.\n\nPlace TON with T or + Block. Leave room for two rows. Type T#1s into PT. For a timer called T1 a contact named **T1.Q** reads the result on a later rung.'),
chart('TON',[[3,{PT:1000},'The dial is already set. PT reads 1000 ms even with IN low.'],[5,{IN:true},'The first high sample starts the clock at zero. Watch ET climb.'],[5,{},'Look just short of one second. Q is still low.'],[4,{},'At one second Q rises and ET stops at PT.'],[3,{IN:false},'Let go. Q and ET return to zero together.']],100),
lab(panel,timed('TON','1s'),'Run and hold PB1 until H1 lights. Read ET on the box. Release PB1. Set PT to T#3s and try again.',true)
]),

]
