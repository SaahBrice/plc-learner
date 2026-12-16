import {type Unit,lesson,read,machine,sheet,pick,q,fill,order,trace,ld,lab,project,predict,task} from './route'
import {gateDrawing} from '../../plants/wiredGate'
import cases from './cases.json'
import type {Card,Src} from '../types'
const gate='wiredGate',drawing=gateDrawing()
const finished=cases['10.3.ex1'].solution as Src

export const m10: Unit[]=[
// 10A1
lesson('10A1','','Walk the yard with the night guard','diagnosis warning',[
machine(gate,'Stand where the guard can see the track. Find B1 at the open end, B2 at home and B3 across the opening. The guard wants to see H1 before the leaf moves. The rest of the job is agreeing exactly what to expect.'),
read('Turn “wait a bit” into a test','The guard says the gate should wait a bit before closing. Start a stopwatch when the gate is fully open and the beam is clear. At ten seconds expect the first flash. At twelve expect the first movement.\n\nThis is an acceptance test. Name the starting condition, the action and what you expect to see. Put a time beside anything that can be late.'),
sheet(drawing,'Find the three inputs on the drawing. The end switches open on arrival. B3 gives a one for a clear beam. Write down what you expect at the open end before trying the input test.',['io']),
lab(gate,'[/LS_OPEN] [BEAM] (BEACON)','Use Place fully open in Signals while paused. Step twice. This test lamp means fully open and clear. Choose Add car, then step again. Remove the car and prove that the lamp returns.')
]),

// 10A2
lesson('10A2','10.1','Agree on the nine yard rules','acceptance',[
read('R1 to R4 · A normal journey','R1. Remember Open or Close until the matching end. An opposite request reverses the journey.\n\nR2. Leave half a second with both drives off before changing direction. Never command both together.\n\nR3. Stop cancels either trip.\n\nR4. From rest, flash for two seconds before moving. Continue flashing during travel. A reversal gets the rest interval without a new warning.'),
read('R5 and R6 · A car in the opening','R5. A broken beam prevents closing. If a car enters during closing, drop Close immediately and reopen after the rest interval. Keep opening if the driver crosses on the way out.\n\nR6. After ten continuous seconds fully open and clear, request Close. Run the usual two-second warning. Start the ten seconds again if the beam is interrupted.'),
read('R7 to R9 · A trip that never finishes','R7. Stop and remember an overload.\n\nR8. Stop and remember a journey that takes more than seven seconds of drive time.\n\nR9. A remembered fault gives a steady beacon and blocks requests. Stop acknowledges it only once the overload is healthy.\n\nUse six sections on the worksheet. Deal with faults, requests and permissions before writing outputs. Then time the journey and finish with the beacon.'),
task(gate,'[/LS_OPEN] (BEACON)',ld('[/LS_OPEN] [BEAM] {TON T_AUTO PT=T#10s} (BEACON)\n. . .',[{name:'T_AUTO',type:'TON'}]),'The night guard wants to check the waiting time before the motor is involved. On this test panel the beacon stands in for the automatic close request.',[
'Keep both drives off.',
'Light BEACON after ten seconds fully open with a clear beam.',
'Clear the lamp and restart the wait if a car interrupts the beam.'
],'Use the open limit and the clear signal together before an on-delay.',[{name:'Interrupt the wait',steps:[{at:0,set:{pos:100}},{at:100,expect:{BEACON:false,K_OPEN:false,K_CLOSE:false},hold:15800},{at:4000,set:{CAR:true}},{at:6000,set:{CAR:false}},{at:16100,expect:{BEACON:true}},{at:16500,set:{CAR:true}},{at:16600,expect:{BEACON:false}}]}]),
q('A car crosses while the leaf is opening. What does the agreed rule say?','Continue opening','Begin closing','Stop until Reset','The opening journey continues on this model. Record that case explicitly.','10.1.q1'),
fill('At the open end with a clear driveway, enter 0 or 1 for each input.','LS_OPEN ___\nLS_CLOSED ___\nBEAM ___',['0|FALSE','1|TRUE','1|TRUE'],'Only the open limit is actuated. The beam is clear.','10.1.q2'),
q('What happens to closing if the beam input wire goes open?','The program refuses to close','The gate closes at once','The waiting time halves','A zero removes permission just as an obstruction would.','10.1.q3'),
order('Put the six sections in the agreed scan order.',['Update the stored fault.','Work out the two requests.','Check warning and rest time.','Write the motor commands.','Measure the journey.','Drive the beacon.'],'The lamp can use decisions already made above it. The next scan reads the travel result.','10.1.q4')
]),

// 10B1
lesson('10B1','','Keep the warning through a reversal','acceptance reverse',[
read('The driver sees one continuous trip','A guard taps Close halfway through opening. The gate must rest for half a second, but the guard has already watched the two-second warning. How can the controller remember that?\n\nFeed the warning timer from either stored request. On a reversal, one goes away and the other arrives in the same scan. Put the timer below both decisions. It sees an unbroken request.\n\nThe rest timer watches the actual commands. It sees a gap. Those two clocks need different views of the same journey.'),
trace('[REQ_OP] (BEACON)\n[REQ_CL] +.',[[{REQ_OP:false,REQ_CL:false},'For this trace the lamp shows what reaches the warning timer.','No trip'],[{REQ_OP:true},'The opening request begins the wait.','One request'],[{REQ_OP:false,REQ_CL:true},'The requests swap in one scan. The result never falls.','Still one request'],[{REQ_CL:false},'At home the last request ends. Only now should the warning reset.','Idle']]),
lab(gate,cases['10.2.ex1'].solution as Src,'Tap OPEN. During travel tap CLOSE and pause. Compare T_WARN.Q with T_REST.Q in the gap. Resume and check that the new direction starts without a second two-second warning.')
]),

// 10B2
lesson('10B2','10.2','A steady beacon means trouble','gateSequence',[
read('The night guard’s second question','How does the guard tell a normal stop from a stone under the leaf? During a trip the beacon flashes. If the trip fails it stays on. Give the fault a path to the lamp that goes around the flasher.\n\nAt the top, let Stop reset FAULT. On the very next rung set it on an overload or a finished travel timer. Follow both writes if someone holds Stop during an overload.'),
q('Stop is held and OL is still low. Reset runs first and Set runs second. What is left in FAULT?','One','Zero','The previous value','The active trip writes last. Stop can only clear the record once the cause has gone.','10.2.q1'),
project('10.2','The guard is ready to test the two desk buttons. Leave automatic closing for the next trial. Make the lamp tell her whether a normal trip or a fault is in progress.',[
'Hold each request to its limit. Stop must cancel it.',
'Wait two seconds before leaving rest. Flash BEACON half a second on and half a second off through warning and travel.',
'Reverse through half a second with both drives off, without repeating the warning. Keep the output interlocks.',
'Drop the drive and store FAULT on an overload or seven seconds of travel without arrival.',
'Block requests and light BEACON steadily during a fault. Accept Stop as acknowledgement only with OL healthy.'
],'Read the previous travel result at the top. Below the requests, time their combined state and time the two off commands separately.',['Warning and Stop','Reverse without another warning','Trip and acknowledge','Leaf fails to arrive','Output exclusion']),
lab(gate,cases['10.2.ex1'].solution as Src,'Select Leaf blocked in Faults and try Open. Wait for steady light. Remove the fault, tap Stop and prove the desk can request a new journey.',false,true)
]),

// 10B3
lesson('10B3','10.3','A van arrives during closing','gateSequence',[
predict('10.3.q1','Start fully open. A van blocks B3 from four to six seconds. This trial lamp shows the ten-second timer alone. When can it light?','The van cancels the first four seconds. The new ten finish at sixteen. The full controller still owes two seconds of warning.'),
read('Save the reason to reopen','When B3 goes low, you need to know whether the gate was closing. At the top of the scan REQ_CL still tells you. Put that old request in series with a slashed BEAM test on a new branch of the Open rung.\n\nNow clear the Close request. Keep BEAM in the common path after all the sources of a Close, including the automatic timer.'),
q('A colleague moves Close above Open. A van arrives mid-close. What does the lower Open rung see?','REQ_CL is already clear, so the gate stops without reopening','The old close request survives','A completed ten-second wait','The evidence was overwritten before Open could read it.','10.3.q2'),
project('10.3','A van noses into the opening just as the gate begins to close. The guard wants the gate to back out. She also wants it to close by itself once the driveway stays clear.',[
'Keep the existing warning, rest interval, interlocks, limits and fault handling.',
'Block every close request with BEAM low. Leave an opening journey alone.',
'If the beam breaks while closing, drop K_CLOSE immediately and reopen fully after the half-second rest without a new warning.',
'After ten uninterrupted seconds fully open and clear, request Close and give the usual two-second warning.',
'Restart the wait on any obstruction and prevent automatic closing during a fault.'
],'Evaluate reopening before clearing REQ_CL. Time the open limit, clear beam and absence of FAULT together.',['Desk buttons','Twelve seconds to movement','Van waits','Van enters during closing','Van crosses during opening','Fault at the open end','Output exclusion']),
q('Fully open, clear for nine seconds, then blocked for one. When can motion begin at the earliest?','At 22 seconds from arrival','At 12 seconds','At 20 seconds','The beam clears at ten. Add ten for the new wait and two for the warning.'),
q('What protects the half-second rest during automatic reopening?','The timer watching both commands','The beam alone','The ten-second timer','The command gap is measured for every reversal.'),
q('What distinguishes a fault from a three-second glance at a normal trip?','Steady light throughout','Flashing light','No light','The fault path bypasses both flash timers.')
]),

// 10C1
lesson('10C1','','A clean trip on the test sheet','gateSequence',[
read('The last page in the job folder','Commissioning here means showing that this simulated installation does what the yard agreed. Keep a test sheet with four columns. Write the starting state, what you changed, what you expected and what actually happened.\n\nFor the first run put the leaf at home and leave the opening clear. Ask for Open. Expect light at once, drive after two seconds and arrival about five seconds later. Start a new stopwatch at arrival.'),
lab(gate,finished,'Run the clean trip. Record when LS_OPEN drops and when K_CLOSE rises. The difference should be about twelve seconds. Use Stop to end the trial.'),
q('The first flash comes ten seconds after arrival. What still needs checking?','The next two seconds before movement','Nothing, the gate has closed','The motor must already be on','A lamp test alone cannot prove that the drive waits.'),
lab(gate,finished,'Reset and choose Place fully open. Run. After four seconds choose Add car. Wait two seconds and remove it. Compare the next closing time with your first record.')
]),

// 10C2
lesson('10C2','10.4','Two calls after handover','commissioning',[
read('Read the evidence in order','On the virtual installation, compare the drawing with the simulated connections. Check the input indications first, then the output responses. Run the normal requirements before introducing faults. Keep the results with the handover sheet.\n\nThe next two copies have different hidden faults. The controller is the same in both. Start each trial from home.'),
order('Put the checks on the virtual handover sheet in order.',['Compare the connections with the drawing.','Check each input reading.','Compare the outputs with the model responses.','Run the normal journeys.','Replay the fault cases.','Save the results for the next shift.'],'A normal trip gives you a reference when a fault changes the machine’s behaviour.','10.4.q1'),
{...lab(gate,structuredClone(finished),'First call. Open the gate and let it reach the far end. Wait for automatic closing and try CLOSE yourself. Compare the two limit bits with the position of the leaf.'),inject:{'break:LS_CLOSED':true}} as Card,
q('B2 is free, yet LS_CLOSED reads zero. Neither a button nor the automatic request can close the gate. Which fault fits?','The return from B2 to the input is open','B3 is blocked but both limits work','K1 has a slow pickup','The controller reads the lost signal as arrival at home. It refuses to drive further that way.','10.4.q2'),
{...lab(gate,structuredClone(finished),'Second call. Tap OPEN. Watch the command, the position and the beacon until the flashing ends. Which expected change never arrives?'),inject:{blocked:true}} as Card,
q('The motor turns but the leaf stands still. Seven seconds into the drive the light goes steady. What fits all three observations?','The clutch slips and travel time runs out','The opening button never reached the PLC','The normal automatic wait has started','The drive started. The open limit never arrived. The travel clock left a fault for the guard.','10.4.q3')
]),

// 10C3
lesson('10C3','','Return the gate to service in the simulator','commissioning',[
read('One final repeat','The model now has a working limit return and the leaf can travel again. The saved program on the desk is an earlier revision. It has lost the branch that asks for Open when a car interrupts closing.\n\nRestore that branch. Then repeat the normal cycle and the fault tests. A repair is much easier to trust when you can say which test failed before it and passed afterwards.'),
task(gate,ld(cases['10.3.ex1'].solution.text.replace('\n[REQ_CL] [/BEAM] +.',''),structuredClone(cases['10.3.ex1'].solution.vars) as import('../../engine/types').VarDecl[]),structuredClone(finished),'The gate is back on the simulator after two repairs. It closes normally on an empty drive. With a van in the way it stops halfway and fails to reopen.',[
'Restore reopening on a broken beam during closing. Drop Close immediately and wait half a second before reversing.',
'Keep the ten-second clear wait and two-second flashing warning before automatic closing.',
'Keep the limits and Stop effective. Never request both directions.',
'Store an overload or a seven-second travel timeout and show steady light until a valid acknowledgement.'
],'Use the old closing request while it still exists. Put the extra branch on the opening request before the close rung.',[
{name:'A clear drive from home',steps:[{at:0,set:{OPEN:true}},{at:200,set:{OPEN:false}},{at:1000,expect:{K_OPEN:false}},{at:2300,expect:{K_OPEN:true}},{at:7400,expect:{LS_OPEN:false,K_OPEN:false}},{at:18500,expect:{K_CLOSE:false}},{at:19500,expect:{K_CLOSE:true}},{at:24600,expect:{LS_CLOSED:false,K_CLOSE:false}}]},
{name:'A van enters on the return',steps:[{at:0,set:{pos:100}},{at:13000,expect:{K_CLOSE:true}},{at:13500,set:{CAR:true}},{at:13550,expect:{K_CLOSE:false,K_OPEN:false},hold:400},{at:14100,expect:{K_OPEN:true}},{at:16100,expect:{LS_OPEN:false,K_OPEN:false}}]},
{name:'Trip and acknowledge',steps:[{at:0,set:{OPEN:true}},{at:200,set:{OPEN:false}},{at:3000,set:{OL:true}},{at:3100,set:{STOP:true}},{at:3300,expect:{FAULT:true,BEACON:true,K_OPEN:false}},{at:3500,set:{STOP:false,OL:false}},{at:3800,expect:{FAULT:true}},{at:4000,set:{STOP:true}},{at:4100,expect:{FAULT:false}}]},
{name:'A blocked journey',steps:[{at:0,fault:{blocked:true},set:{OPEN:true}},{at:200,set:{OPEN:false}},{at:3200,expect:{K_OPEN:true}},{at:9200,expect:{FAULT:true,K_OPEN:false,BEACON:true},hold:1200}]}
]),
q('What evidence shows a successful reversal?','A gap with both commands off followed by opening','Both commands high together','The closing command alone goes low','Stopping is only the first part of the test.'),
q('Why run the clear journey after the repair?','To catch a change to normal closing','To clear the saved test sheet','To shorten the timer','A new branch could interfere with a journey that used to work.'),
q('What should go beside a failed test on the handover sheet?','The observed signal and time alongside the expected result','Only the final star rating','Only the last button pressed','The next person can reproduce the difference and check the repair.')
]),

]
