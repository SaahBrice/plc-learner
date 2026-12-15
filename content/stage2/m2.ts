import { type Unit, lesson, read, machine, q, pick, fill, order, sheet, lab, task } from './route'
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

]
