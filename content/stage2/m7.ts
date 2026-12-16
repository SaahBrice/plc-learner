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

// 7B2
lesson('7B2','7.1','A change of direction at the yard','reverse',[
predict('7.1.q1','Open is pressed at the start. One second later the driver asks for Close. At 1.3 seconds compare the commands with the physical direction.','The first holding branch is still complete. The second can also hold, but K1 has interrupted the wire to K2.'),
project('7.1','A delivery driver notices the wrong bay number as the yard gate opens. He presses Close. The gate needs a moment at rest before it can turn back.',[
'Remember OPEN or CLOSE until its limit, Stop or an overload.',
'Let the opposite button reverse the request. Cancel both if pressed together.',
'Wait for both outputs to be off for 0.5 seconds before starting either direction, including at startup.',
'Keep the running direction on after the rest timer resets.',
'Test the opposite output on each rung so both commands can never be on together.'
],'Store the requests separately. Put the holding contact around the time permission alone.',['First journey','Change direction','Both buttons','Stop halfway','Electrical interlock unavailable']),
q('Why time the output bits instead of the two requests?','A request can be present throughout the rest','Requests always drop too soon','A timer accepts only output addresses','The new request is exactly what you want to keep while waiting.','7.1.q2'),
q('Which value lets a close request continue towards home?','LS_CLOSED = 1','LS_CLOSED = 0','LS_OPEN = 0 only','The home switch stays closed until the leaf reaches it.'),
q('What drops a running direction even with its holding contact closed?','Loss of its request','The rest timer resetting','An open Start button','The request remains in series with the whole branch.')
]),

// 7C1
lesson('7C1','','The gate has stopped halfway','reverse weld',[
read('The command went away','K1 has lost its coil supply. Can you tell from the output bit whether all the main poles have opened?\n\nOn the gate drawing, 21–22 is modelled as a **mirror contact**. If a main pole stays welded shut, this normally closed contact cannot close. The reverse coil loses its path even if the PLC requests it.\n\nAn ordinary auxiliary contact drawing alone cannot tell you that the device has that property. Here it is part of the simulator’s device model.'),
sheet(drawing,'Find the two 21–22 pairs. K1 gives K2 permission to pull in only after K1 opens. Now look for an input that actually tells the PLC where the leaf is.',['io']),
{type:'animation',speedMs:5600,anim:{kind:'timing',duration:8500,signals:[
{name:'K_OPEN',type:'BOOL',points:[[0,false],[500,true],[7500,false]]},
{name:'LS_OPEN · normal',type:'BOOL',points:[[0,true],[5500,false]]},
{name:'LS_OPEN · blocked',type:'BOOL',points:[[0,true]]},
{name:'FAULT · blocked',type:'BOOL',points:[[0,false],[7500,true]]}
],steps:[{upTo:500,mark:{at:500,label:'Open'},note:'Follow K_OPEN for the blocked gate. The travel clock starts after the rest interval.'},{upTo:5600,mark:{at:5500,label:'Normal arrival'},note:'At 20 percent of travel per second a healthy journey takes about five seconds. The normal switch trace falls here.'},{upTo:8500,mark:{at:7500,label:'Seven seconds'},note:'The blocked leaf still has no arrival. Seven seconds after the command, cut it and remember the missed deadline.'}]}},
lab(gate,reverse,'In Faults select Leaf blocked, clutch slipping. Start an opening trip. Compare LS_OPEN and K_OPEN after seven seconds. Stop the model. This version has no travel clock yet.',false,true)
]),

// 7C2
lesson('7C2','7.2','A motor turns behind a stationary gate','mirrorContact set',[
pick(drawing,'K1 has welded in the simulation. The desk now asks for Close. Which contact keeps the K2 coil out?','K1il','K1’s mirror contact stays open. Trace the break below the closing output.','7.2.q1',{sheets:['io'],state:[{plc:{K_OPEN:true}},{weld:{K1:true},plc:{K_OPEN:false}},{plc:{K_CLOSE:true}}]}),
project('7.2','A stone has wedged the gate. The clutch slips and the motor keeps turning. The guard wants the desk to remember the failed trip even after the motor stops.',[
'Keep the limits, Stop, overload, opposite output tests and half-second rest on reversal.',
'Allow seven seconds from each drive command to reach its limit.',
'If time runs out, drop the drive and store FAULT.',
'Refuse both requests until Stop acknowledges the fault.',
'Light BEACON during travel and while FAULT is stored.'
],'Feed the two commands in parallel into one travel timer. The rest interval resets it. Set the fault before the next scan can erase the evidence.',['A return journey','The leaf sticks','New direction, fresh clock','Independent output check']),
q('A simulated override holds K_CLOSE high while K1 is in. Which part can still keep the K2 coil out?','K1’s contact in the output circuit','The overwritten output rung','The desk lamp','The override changes a bit. The separate contact still interrupts the path.','7.2.q2'),
q('Where does the travel timer start?','At the drive command','At the first button press','When the destination switch opens','The rest interval belongs to the wait before travel.'),
q('Why store the missed deadline?','Stopping the drive clears the timer input','A timer cannot measure seven seconds','A limit switch always stays open','The operator needs the evidence after the clock resets.')
]),

// 7D1
lesson('7D1','','The first flash belongs to the request','reverse cascade',[
machine(gate,'Find H1 above the gate. The driver at the far end of the yard can see this amber beacon long before she can tell whether the leaf is moving.'),
read('Three seconds to notice','Give each request a three-second warning before any movement. Start the beacon from the stored request. If you wait for a motor output, the driver gets her first flash just as the leaf moves.\n\nThis version finishes one trip at a time. While an opening request is active the Close button has no effect. Stop cancels the request and all its time.'),
lab(gate,cases['5.2.q1'].src as Src,'Tap OPEN. Press Stop during the warning, release it and ask again. Watch T_WARN start from zero. This trial times the drive. The flashing lamp is your job next.')
]),

// 7D2
lesson('7D2','5.2','A full warning on the second try','warning',[
predict('5.2.q1','Open at zero, Stop at one second, then Open again at two seconds. When can the gate begin to move?','The first second was lost with the first request. The next three seconds finish at five.'),
project('5.2','The yard has a blind corner. Drivers need to see the amber light before the gate moves, including after somebody cancels a trip and asks again.',[
'Remember OPEN or CLOSE until the matching limit, Stop or overload.',
'Ignore the opposite button during a trip and ignore a request for the present end.',
'Wait three full seconds before moving in either direction.',
'Flash BEACON immediately for half a second on and half a second off throughout the warning and travel.',
'Leave the lamp dark when idle.'
],'Share one warning clock between the two requests. Start the bright half of the flash with the request.',['First flash','Both journeys','Stop before travel','Already home','Opposite request']),
q('A flasher runs continuously behind a contact that hides it while idle. What might a driver see on pressing Open?','A dark interval before the first flash','A longer travel time','Two contactors in at once','The request could arrive halfway through a dark interval.','5.2.q2'),
q('Which signal ends an opening trip?','LS_OPEN falling','LS_CLOSED rising','A second flash','Leaving home releases B2. Arrival opens B1.'),
q('Why time the two requests in parallel?','Either direction needs the same warning','Both must be active','The timer needs two instances','The requests exclude each other and use the same delay.')
]),

// 7E1
lesson('7E1','','Three contactors for one motor','interlock cascade',[
machine('wiredStarDelta','The next cabinet has a third contactor. Find K1, K2 and K3. This motor has six winding ends. Its star-delta starter changes how those ends are connected as the motor gets up to speed.'),
{type:'gear',variant:'changeover',body:'Read the terminal board in two rows. U1 and U2 are the ends of one winding. V and W are the others. Choose Star, then Open interval, then Delta. Follow the flags. Which contactor stays in?'},
read('Why make the change?','K1 supplies the motor. In star, K2 brings the three far ends together. Each winding sees less voltage and the starting current is lower. The motor also has less turning effort.\n\nK2 then opens. After a short gap K3 joins the windings end to start in a triangle, called delta. K1 stays in. This model represents a motor intended to run in delta on its supply.\n\nLook again at the six studs. Separate leads go back to the starter. The contactors make the changing connections.'),
sheet(star,'On the power drawing follow U2, V2 and W2 to the common point. Now find the other path through K3. The pair that must exclude each other here is K2 and K3.',['pwr']),
pick(star,'Select the contacts that stay closed throughout a normal change from star to delta.','K1main','K1 remains in while the other two exchange duties.','',{sheets:['pwr']})
]),

// 7E2
lesson('7E2','5.4','Leave room for the contacts to open','starDelta',[
pick(star,'The motor is starting. Select the three contacts that join the winding ends at one point.','K2main','K2 makes the star point. K3 must be out at this stage.','5.4.q1',{sheets:['pwr']}),
{type:'animation',speedMs:5600,anim:{kind:'timing',duration:3800,signals:[
{name:'MAIN',type:'BOOL',points:[[0,true]]},{name:'STAR',type:'BOOL',points:[[0,true],[3000,false]]},{name:'DELTA',type:'BOOL',points:[[0,false],[3100,true]]}
],steps:[{upTo:2900,note:'MAIN and STAR start together. Keep an eye on the bottom trace.'},{upTo:3099,mark:{at:3000,label:'Release'},note:'At three seconds STAR drops. Keep both lower traces low for 100 ms while the mechanism releases.'},{upTo:3800,mark:{at:3100,label:'Delta'},note:'Only after the gap can DELTA rise. MAIN has stayed high throughout.'}]}},
predict('5.4.q2','The model has lost its electrical interlock. This program drops STAR and requests DELTA in the same scan. What does the motor circuit do?','The old contacts take time to separate. The model records an overlap as SHORT and trips the breaker.'),
project('5.4','A workshop motor starts quietly and trips at the changeover. On the trace the two commands exchange places in one scan. The simulated mechanism takes longer to move.',[
'Start on START and give STOP and the overload priority. Wait for a new start after a trip.',
'Run MAIN with STAR for three seconds.',
'Drop STAR and wait 100 ms with MAIN alone before bringing in DELTA.',
'Test the opposite command on both STAR and DELTA rungs so they cannot overlap.',
'Show MAIN on LAMP_RUN.'
],'Start the second timer when the first finishes. Check that the permissive for STAR does not return on a stop.',['Three phases of the start','Stop and start again','Trip and restore','Electrical interlock unavailable']),
q('How many 10 ms scans fit in the changeover gap?','Ten','One','A hundred','The second timer measures a tenth of a second.'),
q('Which command can stay high throughout this gap?','MAIN','STAR','DELTA','Only the winding connections are changing.'),
q('Why keep a separate timer for the gap?','It starts when the star interval finishes','It shares the first timer’s elapsed value','It keeps the motor running through Stop','Each interval starts from its own event.')
]),

]
