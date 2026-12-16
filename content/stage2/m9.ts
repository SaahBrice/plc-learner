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

]
