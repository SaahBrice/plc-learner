import {type Unit,lesson,read,machine,sheet,pick,q,fill,order,trace,ld,lab,project,predict,task} from './route'
import {mixerDrawing} from '../../plants/wiredMixer'
import cases from './cases.json'
import type {Src} from '../types'
const mix='wiredMixer',drawing=mixerDrawing()
const inherited=cases['8.1.ex1'].starter as Src

export const m8: Unit[]=[
// 8A1
lesson('8A1','','The red mushroom stays down','interlock',[
machine(mix,'The sauce mixer has two red controls. Find the ordinary Stop button and the larger mushroom on its yellow backing. The mushroom latches. Take your hand away and it stays down.'),
read('Two separate jobs','The emergency stop, or E-stop, can take away permission to run. The ordinary PLC also needs to hear about it so that it can cancel yesterday’s request and tell the operator what happened.\n\nOn the next training bench a yellow safety relay watches two signals called channels. Pressing the mushroom opens both. The relay drops its enabling output. Turning the mushroom back out restores the two signals. The output still waits for Reset.\n\nThis simplified model illustrates the sequence. It leaves out the diagnostics and many other details of physical equipment.'),
{type:'safetyBench',body:'Choose Reset and then Start. Press S0 and look at the two channel lights and OUT. Release S0. Find the point where both channels are back but OUT is still dark. Get K1 in again.'}
]),

// 8A2
lesson('8A2','','The motor ignores Stop','safetyRelay',[
sheet(drawing,'This older training mixer shows the two paths directly. It has no separate yellow relay. Find S0 twice. The pair 11–12 reports ESTOP_OK to the PLC. The pair 21–22 sits between the output and K1.',['io']),
read('What the green lamp can tell you','Imagine the output transistor has failed on. The program can still write zero to MOTOR and turn off its green lamp. Follow the copper from the failed output and you can see why the agitator could still turn.\n\nUse the simulated fault switch on the next card. Compare the command, the physical coil and the motor. They are three different observations.'),
lab(mix,inherited,'Start and release START. In Faults select the failed output. Press STOP and check K1 in Machine. Now press the mushroom using ESTOP_OK in Signals. Find the interruption on the drawing.',false,true),
pick(drawing,'Select the contact that reports the mushroom position to the controller.','S0a','S0 11–12 feeds the input. The second pair belongs to the output path.','',{sheets:['io']})
]),

// 8A3
lesson('8A3','8.1','Release, reset, then start','safetyRelay resetCoil',[
predict('8.1.q1','The mixer runs. At 0.4 seconds the output fails on. The operator presses Stop at 0.5 seconds and the mushroom at 0.8 seconds. Follow the motor.','The first button clears the command. S0 interrupts the separate coil path even with the output stuck.'),
pick(drawing,'Which two contacts can interrupt the coil circuit while the output is stuck on?','S0b B1b','Follow the output terminal down to K1. Both the mushroom and lid have a pair on this path.','8.1.q2',{sheets:['io']}),
predict('8.1.q3','This time the output is healthy. The operator presses the mushroom at half a second and releases it at one second. What did the program forget?','The holding rung never read ESTOP_OK. Its request stayed high and the restored path brought the motor back.'),
read('Make the first scan count','Give the program an ordinary local bit called INIT. It starts at zero. Use that zero to set RESET_REQ, then set INIT on the next rung. On the next scan INIT is already one.\n\nLet loss of ESTOP_OK set the same request. A healthy signal and the blue Reset button can clear it. Leave starting to the green button.'),
project('8.1','The mixer desk has a blue button beside the green one. After the controller boots or the mushroom is used, the operator must acknowledge the stop before asking for another batch.',[
'Require RESET after power-up and every emergency stop. Ignore Reset while S0 is down.',
'Light LAMP_RESET when acknowledgement is due and S0 is released.',
'Start with START only while ESTOP_OK, GUARD and OL are healthy and the reset request is clear.',
'Give Stop priority and keep the mixer off when S0 is released.',
'Show the motor command on LAMP_RUN.'
],'Test INIT before writing it. Put all permissions after the Start and hold branches meet.',['First scan','Release, reset and start','Lid and overload']),
q('Which local bit must start at zero on every reboot?','INIT','A retained production total','The panel input STOP','A retained INIT could skip the first-scan check.'),
q('Which event should the blue button record?','An acknowledgement','A new run request','An overload trip','The green button owns the start request.'),
q('What can a dark LAMP_RUN prove in this program?','MOTOR was written low','The shaft has stopped','K1 has opened','The lamp follows a command. There is no shaft sensor on its rung.')
]),

// 8B1
lesson('8B1','','The overload cleared before dawn','safetyRelay resetCoil',[
lab(mix,cases['3.3.ex1'].starter as Src,'A different mixer has only a trip lamp. Start it, release Start and trip OL. Restore OL. Look at LAMP_RESET. What will the morning crew see?'),
read('Keep a record of the interruption','This desk needs fault memory. Set FAULT on the scan that sees a trip. Leave it set when OL returns. Now the blue lamp can tell the next shift what happened.\n\nOpening the lid to load an idle mixer is routine. Opening it during a run is an interruption. Read MOTOR before the drive rung writes its new value or you will miss the distinction.'),
trace('[/GUARD] [MOTOR] (S FAULT)\n\n[START] [GUARD] (MOTOR)',[[{GUARD:true,START:true},'Hold Start on the teaching trace. The lid is closed and MOTOR becomes one.','GUARD = 1'],[{GUARD:false},'The lid opens. The top rung can still see the previous command.','Set FAULT before dropping MOTOR'],[{START:false,GUARD:true},'The lid closes. The record remains.','FAULT = 1']]),
lab(mix,ld('[/OL] (S FAULT)\n\n[RESET] [OL] (R FAULT)\n\n[FAULT] (LAMP_RESET)',[{name:'FAULT',type:'BOOL'}]),'Trip OL. Tap Reset during the trip and release Reset. Restore OL. Find the lamp still waiting and clear it with a new tap.')
]),

// 8B2
lesson('8B2','3.3','A note for the morning shift','faultMemory',[
q('A reset rung comes after Set. Someone removes the OL test from Reset. What happens to FAULT if Reset stays down during a trip?','It ends each scan clear','It stays high','The PLC refuses the program','The last write clears the record while the cause is still present.','3.3.q1'),
predict('3.3.q2','The mixer trips at 0.5 seconds and OL recovers at one second. Start comes at 1.3, Reset at 1.8 and another Start at 2.3. Which press gets through?','The first Start meets a stored fault. The acknowledgement clears it and the second Start can run.'),
project('3.3','The night shift sometimes loses a batch halfway through stirring. The day crew need the blue light to stay on after the cause disappears. Opening the lid to load a stopped mixer is routine.',[
'Hold a start after release. Let Stop, the mushroom or an open lid interrupt the run.',
'Record every overload and any lid opening during a run.',
'Keep LAMP_RESET lit and block starting while FAULT is stored.',
'Accept RESET only with OL healthy and the lid closed.',
'Show MOTOR on LAMP_RUN.'
],'Evaluate the lid against the previous MOTOR before updating the run command.',['Mix and stop','OL recovers','Lid opens during mixing','Load an idle mixer','Reset during a trip','Mushroom pressed']),
q('Which value separates loading from an interruption?','The previous MOTOR command','The current lid reading alone','The colour of S3','The lid is open in both cases.'),
q('Where does the log go on a power cycle with an ordinary local FAULT?','Back to its initial value','Into the switch','Into the lamp','This exercise remembers across scans. A record across reboots would need separate storage.'),
q('Which block could give an active fault priority in a tie?','SR','RS','TOF','Set wins on SR.')
]),

// 8C1
lesson('8C1','','The lid is closed. The input is dark.','faultMemory',[
sheet(drawing,'Press B1 to represent the closed lid. Follow 13–14 to GUARD. The program expects a high signal for a healthy closed lid. What would it see if the lead came loose?',['io']),
read('What zero means here','The lid switch closes while the lid is shut. A broken lead also leaves GUARD low, just as lifting the lid would. The program cannot tell which occurred from one bit.\n\nThis is the closed-circuit principle in the model. A permission requires a complete circuit. Losing the signal removes permission. A high bit by itself cannot establish that the whole machine is safe.'),
{...lab(mix,cases['8.1.ex1'].solution as Src,'The model starts with the lid shut and a break on the GUARD input lead. Tap RESET and try START. Open Machine. Compare B1 on the coil path with the GUARD input.'),inject:{'break:GUARD':true}} as import('../types').Card,
lab(mix,cases['8.1.ex1'].solution as Src,'Repeat on the healthy model. Open and close GUARD while mixing. Then use Power cycle. Compare what you need to do after each interruption.')
]),

// 8C2
lesson('8C2','8.2','A quick test missed three faults','guard',[
pick(drawing,'The lid is shut and all buttons are released. Select the four input indicators that should be on.','I_ESTOP_OK I_GUARD I_STOP I_OL','The four permission paths are complete. Start and Reset are waiting for a press.','8.2.q1',{sheets:['io'],state:{ops:{B1:true}}}),
predict('8.2.q3','At 0.8 seconds the signal wire for ESTOP_OK breaks. Nobody touches the mushroom. Reset is tried at 1.2 seconds. Follow the stored request.','The lost signal clears the run path and sets RESET_REQ. Acknowledgement needs the signal back.'),
project('8.2','A second mixer passed a quick Start and Stop test. The next shift found three omissions. Replay the first scan, a lid opening and an overload before you edit the program.',[
'Require RESET on power-up and again after the mushroom is used.',
'Accept Reset only with S0 released. Show an outstanding request on LAMP_RESET when S0 is released.',
'Make the lid and overload interrupt the holding path. Restoring either alone must leave the drive off.',
'Let Stop win over START and keep LAMP_RUN with the motor command.'
],'Compare the initial state of RESET_REQ with the state you want. Check every permission after the branch joins.',['Boot','Lift the lid','Emergency stop','Trip and recover','Ordinary batch']),
q('In the corrected simulation, which single open input lead could create a new start request?','None of these input leads','The lead to START','The lead to GUARD','An open lead loses a request or a permission. This test covers a single open lead only.','8.2.q2'),
q('Can one dark GUARD bit tell you the lid is physically open?','No, a lost signal looks the same','Yes, the bit reports position directly','Only during Reset','The contact and the wire share the same input.'),
q('Why read MOTOR before clearing it on a lid fault?','To know whether the mixer had been running','To delay the stop for another second','To keep INIT set','The previous command distinguishes interrupted mixing from ordinary loading.')
]),

]
