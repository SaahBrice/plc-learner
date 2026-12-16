import {type Unit,lesson,read,machine,sheet,q,fill,order,trace,ld,lab,project,predict,task} from './route'
import {chart} from './charts'
const panel='panel',belt='conveyor',pump='wiredStarter'
const drive='[START] [STOP] (CONV)\n[CONV] +.\n\n'
const prev=(s:string)=>ld(s,[{name:'OLD',type:'BOOL'}])

export const m4: Unit[]=[
// 4A1
lesson('4A1','','One carton, a hundred readings','scan',[
machine(belt,'Look along the three metres of belt. B1 looks across the loading point. B2 looks across the far end. Follow their leads back to the inputs PE_IN and PE_END. A carton in the beam gives a 1.'),
lab(belt,drive+'[PE_IN] (LAMP_RUN)','Choose Add carton with the belt stopped. Step three times. Now run, press START and watch the green lamp as the carton moves away. CONV drives the belt.'),
q('A 30 cm carton passes at 30 cm a second. How many 10 ms scans see roughly the same carton?','100','10','One','The carton takes a whole second to clear the beam. A hundred scans fit in that second.'),
lab(belt,drive+'[PE_IN] (LAMP_RUN)','Change the lamp to show the far eye. Add a carton and start the belt. Open Machine and watch for the lamp about eight seconds into the trip.',true)
]),

// 4A2
lesson('4A2','','Keep yesterday’s reading until you use it','conveyor local',[
read('Two pencil marks','Write the last reading on the left and today’s reading on the right. Only the pair 0, 1 means a carton has just arrived. The next pair will be 1, 1 if the carton stays put.\n\nGive the left column a local bit called OLD. Read it first. At the bottom of the program copy the present input into OLD for the next scan.\n\nIn C you would write **arrival = eye && !old**. In Structured Text that becomes **arrival := eye AND NOT old**. In either language the copy comes second.'),
trace('[PE_IN] [/OLD] (LAMP_RUN)\n\n[PE_IN] (OLD)',[[{PE_IN:false},'The beam is clear. The lower rung leaves a zero for next time.','0, 0'],[{PE_IN:true},'The carton arrives. The top rung can still read yesterday’s zero.','0, 1'],[{PE_IN:true},'Same carton. OLD now blocks the top rung.','1, 1'],[{PE_IN:false},'The beam clears. The last rung prepares for another carton.','1, 0']]),
lab(belt,prev('[PE_IN] (OLD)\n\n[PE_IN] [/OLD] (LAMP_RUN)'),'Add a carton and step. Both readings agree immediately. Find the rung that erased the evidence.'),
lab(belt,prev('[PE_IN] [/OLD] (LAMP_RUN)\n\n[PE_IN] (OLD)'),'Try the corrected order. Add one carton and step twice. The single scan of light stands for one arrival.')
]),

]
