import {type Unit,lesson,read,machine,sheet,pick,q,fill,order,trace,ld,lab,project,predict,task} from './route'
import {starterDrawing} from '../../plants/wiredStarter'
import {gateDrawing} from '../../plants/wiredGate'
import cases from './cases.json'
import type {Card,Src} from '../types'
const pump=starterDrawing(),gate=gateDrawing()
const volts=(body:string):Card=>({type:'meterDesk',mode:'volts',body})
import {mixerDrawing} from '../../plants/wiredMixer'

export const m9: Unit[]=[
// 9A1
lesson('9A1','','What is the other probe touching?','paths',[
volts('The simulated voltmeter reads 24 V. Check where both leads go. Black is at M, the return. Move red from L+ to 11 and then 12. Open the Stop contact and try those two readings again.'),
read('One number needs two points','The display gives the red point’s potential minus the black point’s potential. Read 11 against M and you have the supply side. Read 12 against M and you have the input side.\n\nNow put black at 12 and red at 11. You are measuring across the contact. With the path closed both ends sit at 24 V, so the difference is zero. In this model the input takes the far side down to M when the contact opens.'),
q('Red reads 24 V against M. Black also sits at 24 V against M. What is on the display?','0 V','24 V','48 V','Subtract the two readings. A zero difference alone says nothing about either point relative to M.'),
volts('Put red at 11 and black at 12. Open the contact. Swap the probes to get a negative reading. Finally put black back at M and find the first point that has lost voltage.')
]),

// 9A2
lesson('9A2','9.1','The first missing 24 volts','meterProbes',[
read('Take the colours away','The next drawings hide the live colours. The black probe is fixed at M. Select a terminal dot for a reading. The last four readings stay visible. Click a component or wire itself to mark your answer.\n\nOn the starter, the short lead from a contact to an input can fail even while the contact works. Compare the readings at both ends of that lead.'),
pick(pump,'Nobody is pressing Stop, yet the STOP input is dark. Measure from the supply towards the PLC. Select the broken lead.','L_STOP','S0 passes the supply to its lower screw. The voltage is gone by the PLC terminal. The lead between them is open.','9.1.q1',{sheets:['io'],meter:true,state:{brk:{W_STOP:true}}}),
pick(pump,'The MOTOR indicator is on. K1 stays out and AUX is low. Probe the two ends of the output lead and select the fault.','L_MOTOR','The output terminal has voltage. A1 does not. The loss is along the lead.','9.1.q2',{sheets:['io'],meter:true,state:[{brk:{W_MOTOR:true}},{plc:{MOTOR:true}}]}),
q('Eight contacts are in series and the last point is unexpectedly low. Where could one reading cut the search in half?','Just after the fourth contact','At the last point again','At M','With one break and a known supply, the middle reading tells you which half to follow.','9.1.q3'),
read('A link across a contact','On the simulator a jumper is a short link across two terminals. It can leave a path complete even after the contact opens. The next drawing shows the gate after a failed reversal. Look for an extra way around each 21–22 pair.'),
pick(gate,'The model is idle after the reversal fault. Select both extra links that defeat the electrical interlocks.','J1 J2','The links run around K1 and K2. With no command, voltage alone cannot expose the difference. Trace the added lines.','9.1.q4',{sheets:['io'],meter:true,state:{jumper:{J1:true,J2:true},ops:{B2:true}}}),
q('The PLC writes MOTOR high. Which observation tells you K1 actually moved?','AUX rises','The command stays high','The rung is green','The reply comes back from the moving contact.')
]),

// 9B1
lesson('9B1','','The meter beeps across an open switch','meterProbes branch',[
read('A different bench for continuity','The virtual supply is disconnected on this board. Switch to continuity by opening the next card. The meter now supplies its own small test current. A low resistance gives a tone if sound is on. OL on this display means an open path.\n\nThe meter can only tell you that its current found a way between the probes. Look for a second route before deciding which contact carried it.'),
{type:'meterDesk',mode:'parallel',body:'Put the probes at B and C. Open B–C and look at the reading. Trace the upper line with your finger. Remove that parallel path. Now close B–C and listen again.'},
q('Why did the meter still show a low resistance with the contact open?','The upper branch connected the probes','The display was measuring 24 V','The meter proved the contact was closed','The test current could go around the open contact.'),
{type:'meterDesk',mode:'parallel',body:'Make A to D read OL. Restore just the upper branch. Find two different ways to make the tone return.'}
]),

]
