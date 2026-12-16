import {type Unit,lesson,read,machine,sheet,q,fill,order,trace,ld,lab,project,predict,task} from './route'
const pump='wiredStarter'
const command='[START] [STOP] [OL] (MOTOR)\n[MOTOR] +.'
const feedback=command.replace('[MOTOR]','[AUX]')
const panel='panel'

export const m3: Unit[]=[
// 3A1
lesson('3A1','','How does a tap last all morning?','previousValue holding',[
trace(command,[
[{STOP:true,OL:true,START:true},'The pump has been idle since Friday. On the first scan the lower path has nothing to offer. Start alone gets the request through.','MOTOR was 0. This scan writes 1.'],
[{START:false},'Let go. On this visit the MOTOR contact reads the 1 the coil wrote last time. That is a command seal.','The lower path now carries the request.'],
[{STOP:false},'Both paths meet before Stop. Neither can get past it now.','MOTOR becomes 0.'],
[{STOP:true},'Release Stop. Look under the holding contact. Where would a new 1 come from?','Both paths read 0.']
]),
q('What carries the request on the first scan after you let go?','A value saved by the last scan','A second Start input','Current through the physical button','The contact reads MOTOR before the coil writes it again.'),
lab(pump,command,'Press START and take one step. Release START and step again. You can make the request disappear just as quickly. Press STOP for one step, release it and check the next scan.')
]),

]
