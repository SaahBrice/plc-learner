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

]
