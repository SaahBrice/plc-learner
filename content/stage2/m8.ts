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

]
