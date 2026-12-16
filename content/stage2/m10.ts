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

]
