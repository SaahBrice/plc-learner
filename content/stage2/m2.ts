import { type Unit, ld, lesson, read, machine, q, pick, fill, order, sheet, lab, task } from './route'
import {dolStarter,symbolBoard,fanHeater} from '../diagrams'
import {starterDrawing} from '../../plants/wiredStarter'
import {ovenDrawing} from '../../plants/wiredOven'
const pump=dolStarter(), board=symbolBoard(), oven=fanHeater()

export const m2: Unit[]=[
// 2A1
lesson('2A1','1.1','One contactor on two sheets','K1 F2 assignment',[
machine('wiredStarter',`Choose **Cabinet** and find the contactor below the PLC. Choose **Contactor** to come closer. Look for the three heavy connections across the top. Then find the little block clipped to the side.

The cabinet is a later version of a pump starter. The fitter still has the old drawing. It shows the same K1 in several places. How many contactors would you order?`),
read('Keep a finger on K1',`The fitter has two sheets. The power sheet shows what carries the 4 kW motor current. The control sheet shows what makes the contactor pull in. On this drawing a dash in front of K1 marks a device tag.

Each numbered column is a **current path**. Start at the top and follow the wire down. Green means a wire is at the positive supply. Moving marks show current in a complete circuit.

The little list below a coil is its **contact mirror**. Think of it as an index to the other places that device appears. We’ll use it shortly.`),
q('The pump is running. What passes through the three heater elements of F2?','The motor current','Only the current for the green lamp','The current from the Start button','Those elements sit between the main contacts and the motor. The small contact on the other sheet reports a trip.','1.1.q1'),
pick(pump,'Find the part of K1 that carries current to the pump. Select it and choose Check.','K1main','The three poles move together. Follow the three lines down to F2 and M1.','1.1.q2'),
sheet(pump,`Hold S1 on the control sheet until K1 pulls in. Let go. Find the route round S1 that keeps the coil on. Press S0 and watch the three poles on the other sheet.`),
pick(pump,'The operator has let go. Which contact now feeds the coil round the open Start button?','K1hold','K1 has closed its own 13–14 contact. Trace the short links above and below S1.','1.1.q3',{state:[{ops:{S1:true}},{ops:{S1:false}}]}),
q('The fitter adds a PLC. Which job can move into the program?','Remembering the call after release','Carrying all three motor currents','Heating the overload elements','The PLC can decide when to ask for K1. The motor still draws current through the main poles.','1.1.q4'),
sheet(pump,'Start the pump again. Click F2 to trip it. Find the lamp that stays on after the motor stops, then click F2 again. Does resetting the overload start the pump?')
]),

// 2A2
lesson('2A2','1.2','Three lamps before the first press','sheets NC',[
sheet(board,`Which lamps are on before you touch the panel? Each of the six paths has just one switch and one lamp.

Try S1 and S2 first. Follow the dashed line from the button to the blade. It shows a mechanical link. No current travels down that line.`),
pick(board,'Find the ordinary push button that takes power away from its lamp when you press it.','S2','Look at 11–12 on S2. Pressing the cap lifts the bridge.','1.2.q1'),
read('Who moved the switch?',`A person turns S3 and leaves it there. A carriage moves the little roller on B1. That’s why you’ll find a B tag next to a position switch on these drawings.

S4 has a mushroom head. On this teaching board one click latches it and a second releases it. The lamp only shows the contact state. The board has no safety function.

At the far end, F2 moves when the overload trips. Click F2 to try it. The paper symbols show each device at rest. The moving drawing lets you try other positions.`),
pick(board,'The carriage has reached the stop at the end of its travel. Which switch would it touch?','B1','Follow the small roller back to the contact above H4.','1.2.q2'),
q('H6 is already lit when you arrive. What do you know about the contact feeding it?','F2 is passing current','F2 has opened','The carriage is at its limit','Trace the last path up from H6. Only 95–96 is in the way.','1.2.q3'),
q('You press S4 and take your hand away. What happens to H5 on this board?','It stays dark','It lights again immediately','It flashes once','The head stays down. A separate release is needed before its contact closes again.','1.2.q4'),
fill('Describe the paper drawing to someone looking at the moving panel.','The paper shows each device at ___. A dashed line from the cap to the blade shows a ___ link.',['rest','mechanical'],'One tells you the starting position. The other tells you what moves the blade.','1.2.q5'),
sheet(board,'Make H3 and H4 light together. Now turn off H5 and H6 without keeping a finger on the screen. Restore the board to its starting state.')
]),

]
