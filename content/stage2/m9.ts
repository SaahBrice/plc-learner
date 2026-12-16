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

// 9B2
lesson('9B2','','Find the bad link on the spare strip','isolated',[
read('Four screws on a loose strip','The drawing on the test ticket shows three links. The technician can see all three from the front. One has an internal break.\n\nFirst prove that A to D is open. Then move just one probe to narrow the search. Select adjacent screws before replacing a link. Finish by testing the whole strip again.'),
{type:'meterDesk',mode:'repair',body:'This isolated strip should join all four screws. Find the first open section. Use Replace selected link on that pair and check A to D again.'},
q('A to B and C to D both pass. A to D is open. Which link needs attention?','B to C','A to B','C to D','Both outside sections have already passed.'),
q('What could hide the same break on the previous board?','Another branch between the screws','A longer label','A zero supply voltage','The test current would have another way back.'),
q('On the voltage desk, how do you compare a terminal with the supply return?','Black at M and red at the terminal','Both leads at M','Continuity across the powered input','The reference for that reading is M.')
]),

// 9C1
lesson('9C1','','The lid that looks open','meterProbes isolated',[
read('A call from the sauce room','The operator shuts the lid and the blue lamp clears on Reset. The green button still does nothing. Before blaming the motor, compare four things. What did the input see? What did the program ask for? Did the contactor answer? Did anything move?\n\nA hidden break is already set in the simulation. Use Signals for the bits and Machine for the contacts. The drawing lets you compare the two ends of a connection.'),
{...lab('wiredMixer',cases['8.1.ex1'].solution as Src,'Tap RESET and then START. Open and close the lid. Compare GUARD with the lid contact in K1’s circuit. Find the first place the two stories differ.'),inject:{'break:GUARD':true}} as Card,
pick((mixerDrawing()),'With the lid shut, which lead explains a healthy contact at B1 and a zero on the PLC? Probe it before choosing.','L_GUARD','Voltage reaches the lower screw of B1 but fails to reach the input. The output path is a separate pair.','',{sheets:['io'],meter:true,state:{ops:{B1:true},brk:{W_GUARD:true}}}),
lab('wiredMixer',cases['8.1.ex1'].solution as Src,'The lead has been restored in this copy. Reset, start and lift the lid. Close it and check that another start is needed.')
]),

// 9C2
lesson('9C2','9.2','A pump that runs only under your finger','diagnosis',[
q('On the mixer the closed lid passes 24 V at B1. The input screw reads zero. Where does that put the break?','Between B1 and GUARD','At the motor winding','On the Start button','The readings bracket the lead to the input.','9.2.q1'),
{...lab('wiredStarter',cases['5.1.ex1'].solution as Src,'A second call comes from the pump room. Run and hold START for a second. Look at K1 and the motor in Machine. Compare AUX and the red lamp, then release Start.'),inject:{'break:AUX':true}} as Card,
q('K1 pulls in. The motor turns while Start is held, yet AUX stays low. The model has one broken lead. Which one fits?','K1 13–14 to AUX','The feed to K1 A1','The wire from Start to the input','The motor proves pickup in this test. The missing reply prevents the holding branch taking over.','9.2.q2'),
read('The yard calls next','The gate electrician has checked both ends of the home switch lead. LS_CLOSED falls exactly when it should. This time follow the green line in the program, especially where the lower branch begins.'),
project('9.2','The gate opens normally. When it closes, it pushes against the end until the overload trips. The night guard says Stop has no effect during closing either.',[
'Find the single branch error in the closing direction.',
'Make Stop and the home limit drop the closing command.',
'Keep the working opening direction and the half-second rest on reversal.'
],'Compare the left end of each holding branch. Which tests can the closing command bypass?',['Both limits','Reverse during closing','Stop during closing']),
q('Which observation turned the search towards the program?','LS_CLOSED fell but K_CLOSE stayed high','The operator heard a click','The motor turned','The controller received the correct input and still issued the wrong command.'),
q('Which permission can a running direction hold around?','The rest timer’s result','Its whole request','The other direction’s interlock','The timer resets during travel. The request and interlock must remain effective.'),
q('What should you test after the repair?','Both directions, Stop and a reversal','Only the last failed trip','Only the input lights','The repair must preserve the journeys that used to work.')
]),

]
