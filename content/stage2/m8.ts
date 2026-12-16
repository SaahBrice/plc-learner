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

]
