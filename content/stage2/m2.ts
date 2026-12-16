import { project,predict } from './route'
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

// 2A3
lesson('2A3','1.3','A spare pair for the red lamp','symbolBoard OL',[
q('You see 21 and 22 stamped beside two screws. With the coil off, what would you expect?','A closed path','An open path','The main motor supply','That’s the pair you met behind the Stop button. The last digits are useful on a contactor too.','1.3.q0'),
read('There are two clues in 31',`Look at the first digit of 31–32. It tells you which contact you have on this device. The 3 means the third one. The last digits tell you its job. A pair ending in 1 and 2 is closed at rest. A pair ending in 3 and 4 is open.

Look separately at the overload. On this model 95–96 opens on a trip and 97–98 closes. You can put a red lamp on that spare pair and still use 95–96 to drop the coil.`),
fill('Read the next spare pair.','The pair 31–32 is contact number ___. At rest the path is ___.',['3|three|third','closed|nc'],'Keep the first digit for the position and the last two digits for the function.','1.3.q1'),
pick(pump,'The running lamp is on a different pair from the holding contact. Find 43–44.','K1run','The fourth pair is above H1. The first pair, 13–14, goes round Start.','1.3.q2'),
sheet(pump,'Find H2. Trace its wire back to F2 and trip the overload. Watch both pairs on F2 change together. On the PLC version we have just the healthy input OL. Can the program give us the same warning?'),
task('wiredStarter',{...ld('[OL] (LAMP_FAULT)'),palette:'rungs'},{...ld('[/OL] (LAMP_FAULT)'),palette:'rungs'}, 'The old pump panel lit a red lamp through 97–98. The new panel only brings 95–96 into the PLC as OL. The fitter needs the same indication.',[
'Keep LAMP_FAULT dark while OL is healthy.',
'Click OL to trip it and check that the lamp lights.',
'Restore OL and check that the lamp goes out.'],'Which bit do you get when 95–96 opens?',[
{name:'Trip and restore',steps:[{at:50,expect:{LAMP_FAULT:false}},{at:100,fault:{trip:true}},{at:200,expect:{LAMP_FAULT:true}},{at:300,fault:{trip:false}},{at:400,expect:{LAMP_FAULT:false}}]}]),
q('Which spare pair on the overload would light a wired lamp only during a trip?','97–98','95–96','A1–A2','On a trip, 97–98 closes as 95–96 opens.','1.3.q3'),
q('You’re looking for -B3 on this set of drawings. Where would you start?','At a sensor on the machine','At a push button on the door','At the motor terminals','B1 was the roller switch. This drawing uses B for sensing devices.','1.3.q4'),
q('K1 has 13–14, 21–22, 31–32 and 43–44. Both open pairs are busy. Which pair could you use for a closed path at rest?','Either 21–22 or 31–32','Only 43–44','Only 13–14','The second and third pairs both end in 1 and 2. Neither is in use.','1.3.q5')
],1),

// 2B1
lesson('2B1','1.4','Where does 43–44 go?','paths mirror',[
read('The last number is an address',`The oven fitter has written “43–44 3” under K1. Try finding a terminal marked 3 on that auxiliary block. You could be there a while.

43 and 44 are the screws. The 3 sends you to current path 3. That last number is a **cross-reference**. On this drawing a letter before it points to another sheet. P1 takes you to the first path on the power sheet.

In the contact mirror, read the open pairs on the left of the line and the closed ones on the right. Always read them with the coil at rest.`),
pick(oven,'Start below the fan coil K1. Where does its entry for 43–44 send you?','K1perm','Look up from the heater coil K2 in path 3. K1 has a say in whether K2 can pull in.','1.4.q1'),
q('A pair appears to the right of the dividing line in this contact mirror. How would you expect to find it with the coil off?','Closed','Open','Carrying motor current','The two sides sort the pairs by their resting position. You still need the path number to find the load.','1.4.q3'),
fill('Try the smaller list under K2.','The entry “13–14 4” sends you to terminals ___ in path ___.',['13-14|13–14|13 14','4|four'],'Find the white lamp at the foot of that column.','1.4.q4'),
pick(oven,'The operator has turned S2 on. Which open contact is keeping the heater off?','K1perm','The selector is only half the story. The fan contactor must pull in before 43–44 closes.','1.4.q2',{state:{ops:{S2:true}}}),
q('The fan and heater are on. Someone presses S0. What happens to K2?','K2 drops when K1 opens 43–44','K2 holds through its lamp','K2 stays on until S2 turns off','S0 opens the fan path. The heater loses its feed through K1 even though S2 is still on.','1.4.q5'),
sheet(oven,'Turn S2 on before starting the fan. Hold S1 until the lamp comes on. Let go, then press Stop. Find the first place the green line disappears in path 3.')
]),

// 2B2
lesson('2B2','1.5','The coil is off but the pump turns','crossReference',[
read('Listen for the clunk',`You press Stop. The flag on K1 drops back, yet the pump keeps turning. Where would you look on the drawing?

In this simulator a **welded** contact stays together when the mechanism lets go. A dark coil tells you the request has gone away. The path through the main poles tells you whether the motor still has power.

Try the opposite fault first. If you ask for a start and the coil stays dark, follow the control path from the supply until the green line stops.`),
pick(pump,'Start is down. Which open device has taken away the feed to K1?','F2nc','The supply reaches 95. It stops before 96. Follow the same F2 tag across to the motor current path.','1.5.q1',{state:{ops:{S1:true},trip:{F2:true}}}),
pick(pump,'Stop is down and K1 has lost its coil supply. Where is current still getting through to the motor?','K1main','The three main poles have stayed together in the simulation. The fault is on the power sheet.','1.5.q2',{state:{ops:{S0:true},weld:{K1:true}}}),
order('Put this successful start in order.',['The operator presses S1.','The coil gets its supply.','The armature closes the main and auxiliary contacts.','The operator lets go and 13–14 carries the call.'],'The auxiliary pair must close before the operator lets go.','1.5.q3'),
q('S0 is released. Terminal 11 is at 24 V relative to M and 12 is at 0 V. What do the two readings suggest?','The path through S0 is open','S0 is passing current','There is no control supply','A closed pair would put the two terminals at almost the same potential.','1.5.q4'),
sheet(pump,'Start the simulated pump, then tick K1 welded. Press Stop. Compare the coil with the motor current. Clear the fault and repeat the stop test.',undefined,true)
]),

// 2B3
lesson('2B3','2.1','Follow the wire back to AUX','weld crossReference feedbackLamp',[
read('The wire ends at a blue box',`Start at S1 on the new pump drawing. You reach START at %IX0.1. That’s as far as the copper goes. The letter I means input. On the other side, Q marks an output. Find MOTOR at %QX0.0 and follow it down to K1.

Look back at the inputs. K1 has a pair of its own feeding AUX. That return trip tells the PLC whether the contactor moved.

In the editor, **Signals** puts the tags beside their terminal addresses. Click a button there once to hold it and again to let go. **Machine** opens the drawing and cabinet. **Faults** lets you try a broken part.`),
pick(starterDrawing(),'Nobody is pressing a button. Select both input boxes that should already be lit.','I_STOP I_OL','Stop and the overload both have a closed path at rest. The other three inputs have to wait.','2.1.q1',{sheets:['io']}),
{type:'animation',speedMs:5100,anim:{kind:'schematic',diagram:starterDrawing(),sheets:['io'],steps:[
{hl:['S1','A1'],ops:{S1:true},note:'Hold Start. Follow the first change down to the input. The output has its own supply path.'},
{plc:{MOTOR:true},hl:['A1','K1'],note:'The program asks for K1. Now look for the other K1 marking above the AUX input.'},
{ops:{S1:false},hl:['K1','A1'],note:'The operator lets go. The program keeps MOTOR on and K1 holds 13–14 closed.'},
{plc:{MOTOR:false},ops:{S0:true},hl:['K1'],note:'Stop cancels the command. Give the contactor time to drop. The reply should disappear too.'}
]}},
project('2.1','The slurry pump once kept turning after the operator pressed Stop. The electrician wants a red light if K1 stays in after the PLC lets go.',[
'Keep the tap-to-start circuit and give STOP priority.',
'A trip must stop the pump until a new start.',
'Drive LAMP_RUN from AUX.',
'Light LAMP_FAULT on a trip or while AUX is on with MOTOR off.'
],'Keep the overload test. Add a path under it that needs AUX and the absence of the MOTOR command.',['Fill and stop','K1 sticks','Trip and restore','Both buttons down']),
q('START lights when you press the button. MOTOR stays dark. What should you check next?','The other tests feeding MOTOR','The pump bearings','The rating on the lamp','Start reached the PLC. Check STOP and OL before looking past the output.','2.1.q2'),
q('MOTOR is on. After a second K1 is still out and AUX reads 0. Where would you trace next?','From the output through the coil and back to M','From S1 to START','From AUX to the lamp','The output light shows the request. The coil still needs a complete path.','2.1.q3'),
pick(starterDrawing(),'The simulated contactor has stuck. Find the field contact that tells the PLC it has stayed in.','K1aux','In this model the auxiliary moves with the armature. It keeps feeding AUX after MOTOR goes off.','2.1.q4',{sheets:['io'],state:[{ops:{S1:true},plc:{MOTOR:true}},{ops:{S1:false},weld:{K1:true}},{ops:{S0:true},plc:{MOTOR:false}}]})
]),

// 2C1
lesson('2C1','','What happens if you turn the heat on first?','crossReference ioDrawing',[
machine('wiredOven',`There are two contactors behind this door. Find K1 and K2 in **Contactors**. One carries the current for a 2.2 kW fan. The other supplies a 9 kW heater.

A new operator has turned the heat selector before starting the fan. Look at the two flags. Should either have moved yet?`),
sheet(oven,'Here’s the relay version. Turn S2 on first. Now tap S1. Follow the first path down to K1, then find the contact that lets K2 pull in. Leave S2 on and press S0.'),
q('Which part of that drawing tells you the heater depends on the fan?','K1 above S2','The wattage of the heater','K2 above the white lamp','Look at 43–44. The heater has no route to its supply while K1 is out.'),
read('Give each wire a name',`S1 now lands on FAN_START. S2 lands on HEAT_SEL. The program sends FAN to K1 and HEATER to K2. The white lamp has a separate output called LAMP_HEAT.

Look at S0 and F2 before copying the drawing. The two closed paths bring a 1 to STOP and OL. You already know which bars ask for a 1.`),
lab('wiredOven','[FAN_START] [STOP] [OL] (FAN)\n[FAN] +.','Run this first rung. Tap FAN_START and let go. Turn HEAT_SEL on. The heater stays off because nobody has written HEATER yet. Now stop the fan.')
]),

// 2C2
lesson('2C2','','Did the fan contactor answer?','oven',[
read('An extra wire from K1',`Imagine the feed to K1 has come loose. The FAN bit can sit at 1 all afternoon. What happens to the oven if that bit alone gives the heater permission?

Look along the input sheet for FAN_AUX. We’ve brought 43–44 back to the PLC. That bit confirms the contactor moved. A broken fan belt could still leave you with no air.`),
pick(ovenDrawing(),'Find the field contact that feeds FAN_AUX. Start at the input and follow its wire up.','K1aux','It’s the same contact that used to feed the selector. Now the PLC can read it separately.', '',{sheets:['io']}),
lab('wiredOven','[FAN_START] [STOP] [OL] (FAN)\n[FAN] +.\n\n[FAN] [HEAT_SEL] (HEATER)','Start the fan and select heat. In Faults choose K1 loses supply. Return to Signals. Compare FAN, FAN_AUX and HEATER. Which value tells you the feed has gone?',false,true),
q('Why keep a test of FAN even if you have FAN_AUX?','Stop can remove the request before K1 has dropped','FAN is a second air sensor','FAN_AUX only changes on a trip','The PLC can withdraw the request on this scan. The auxiliary pair has a little mechanical travel left.'),
lab('wiredOven','[FAN_START] [STOP] [OL] (FAN)\n[FAN] +.\n\n[FAN] --- [HEAT_SEL] (HEATER)','Replace the wire in the second rung with a test of FAN_AUX. Run the same failure again. This time the heater must drop even though FAN still reads 1.',true,true)
]),

// 2C3
lesson('2C3','2.2','Project · Bring the drying oven back','fanFeedback',[
predict('2.2.q1','Someone copied the two closed symbols straight off the paper. What happens when the operator tries the fan and then selects heat?','With healthy wiring both STOP and OL read 1. Each slash asks for zero, so neither lets the start through.'),
project('2.2','A bakery has moved the drying oven onto a PLC. The fan refuses to start and the trays are still wet. Repair the copied program.',[
'A tap on FAN_START should keep the fan running.',
'STOP must win even during a start.',
'An overload must stop the fan until a new start.',
'Let HEAT_SEL turn on HEATER only while FAN and FAN_AUX are both on.',
'Make LAMP_HEAT follow HEATER.'
],'Start with the input values at rest. Build the holding path round FAN_START alone. Then check what K1 actually did.',['Dry a tray','Select heat first','Trip the fan','Stop during Start'],e=>{
 e.solution=ld('[FAN_START] [STOP] [OL] (FAN)\n[FAN] +.\n\n[FAN] [FAN_AUX] [HEAT_SEL] (HEATER)\n\n[HEATER] (LAMP_HEAT)')
 e.show?.push('FAN_AUX')
 e.scenarios.push({name:'The fan coil loses power',steps:[{at:0,set:{FAN_START:true,HEAT_SEL:true}},{at:250,set:{FAN_START:false}},{at:350,expect:{HEATER:true}},{at:400,fault:{fanDrop:true}},{at:600,expect:{HEATER:false,LAMP_HEAT:false}}]})
}),
order('A second oven arrives. How would you turn its relay circuit into a program?',['Find the loads and the contacts that feed them.','Match the field wires to the PLC terminals.','Decide which input value passes each test.','Build the rungs and try the awkward cases.'],'The value a contact should test only makes sense once you know how that input is wired.','2.2.q2'),
fill('Write the first draft in ST using just the fan command.','HEATER := ___ AND HEAT_SEL;',['FAN'],'That first draft still needs AND FAN_AUX to catch the missing pickup.','2.2.q3'),
q('With the oven stopped the operator selects heat. Which signal should turn on straight away?','HEAT_SEL alone','HEATER','FAN_AUX','The selector tells you what someone wants. The two fan tests still have to pass.')
]),

]
