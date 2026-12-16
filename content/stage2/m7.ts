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

]
