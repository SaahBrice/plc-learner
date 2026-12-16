import {type Unit,lesson,read,machine,sheet,pick,q,fill,order,trace,ld,lab,project,predict,task} from './route'
import {gateDrawing} from '../../plants/wiredGate'
import {starDeltaDrawing} from '../../plants/wiredStarDelta'
import cases from './cases.json'
import type {Src} from '../types'
const gate='wiredGate',drawing=gateDrawing(),star=starDeltaDrawing()
const jog='[OPEN] [STOP] [OL] [LS_OPEN] (K_OPEN)'
const reverse=cases['7.1.ex1'].solution as Src

export const m7: Unit[]=[
// 7A1
lesson('7A1','','One motor, two directions','cabinet sheets',[
machine(gate,'Find the sliding leaf, the motor and the two ends of the track. Look in the cabinet for K1 and K2. One drives the leaf open and the other drives it closed. A device that keeps one out while the other is in is called an interlock.'),
{type:'gear',variant:'pair',body:'Watch the orange link between the two armatures. Pull K1 in, then try K2. This enlarged view shows a mechanical interlock. Release both and try from the other side.'},
sheet(drawing,'On the power sheet K2 exchanges two phases. That reverses the motor. Now find B1 and B2 on the input sheet. Each normally closed limit switch opens when the leaf reaches its end.',['pwr','io']),
lab(gate,jog,'Hold OPEN in Signals and run. K_OPEN asks for K1. Watch LS_CLOSED rise as the gate leaves home. Keep holding until LS_OPEN drops and cuts the command. Open Machine to see where the gate stopped.')
]),

// 7A2
lesson('7A2','','The contact in the other coil’s path','interlock gate',[
sheet(drawing,'Start at K_CLOSE and follow the line to K2. Whose 21–22 contact is in the way? K1 opens that contact when it pulls in. This is the electrical interlock. Look for its partner in the K_OPEN path.',['io']),
read('Three places to look','An interlock in the program can prevent a second command. A contact in the wire can interrupt the coil circuit. The mechanical link in the separate cutaway acts on the moving parts.\n\nThe gate simulator models the electrical path and the program. It can show a conflict if both fail. The separate link model shows what a mechanical interlock does.'),
lab(gate,jog+'\n\n[CLOSE] [STOP] [OL] [LS_CLOSED] (K_CLOSE)','On the simulated gate hold OPEN. Halfway along, hold CLOSE too. Compare the output bits with the contactors in Machine. Stop before the end.'),
pick(drawing,'K1 is in. Select the contact that interrupts the path to K2.','K1il','K1 opens its own 21–22 in the other coil’s circuit.','',{sheets:['io']}),
pick(drawing,'Now select the power contacts for the closing direction.','K2main','K2 exchanges two phases on the way to M1.','',{sheets:['pwr']}),
q('The gate is home and fully closed. What does LS_CLOSED read?','Zero','One','The OPEN command','B2 opens at that end of the track.'),
q('Can K_CLOSE be high while the K2 coil has no supply?','Yes, the path can be open downstream','No, the command proves pickup','Only if the processor stops','A program bit is a request. The rest of the circuit still has a say.')
]),

// 7B1
lesson('7B1','','The request arrives before the motor can turn','opposing TON',[
read('The driver changes his mind','Halfway through opening, the driver asks the gate to close. The desk can remember Close immediately. The motor on this model needs half a second with both commands off before it can reverse.\n\nCall the two requests REQ_OP and REQ_CL. Let the opposite button cancel the old request. If both buttons are down, neither request should survive.\n\nOn the output side, time the two low commands together. Once a direction is running, its own contact can carry it past the timer. Keep the opposite output test outside that branch.'),
lab(gate,reverse,'Start from Reset. Tap OPEN, then tap CLOSE halfway along. Pause during the gap. Find the request that stayed on while both commands were off. Check T_REST.'),
q('Why does T_REST.Q fall soon after K_OPEN comes on?','One of the timed conditions is now false','The gate reached B1','PT changed','The timer watches the two off commands. Its own permission disappears when the drive takes it.'),
lab(gate,reverse,'Find the branch around T_REST.Q on the opening rung. Try a run with that holding contact removed. Restore the program and prove a complete journey.',true)
]),

]
