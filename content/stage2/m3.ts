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

// 3A2
lesson('3A2','','What if K1 is slow to pull in?','commandSeal',[
lab(pump,feedback,'Hold START for just one Step and release it. Take another step. Try again, this time holding until AUX shows 1. Why should a few scans make such a difference?'),
read('The contactor gets a vote',`K1 needs time to move. Until the armature comes in, AUX stays at 0. Let go too early and you’ve opened one path before the other was ready.

Here the lower contact reads AUX. We call that a **feedback seal**. If the contactor never pulls in, releasing Start takes the request away. A holding contact that reads MOTOR alone would happily keep asking.`),
q('Which value would you check before letting go on this version?','AUX','The address of START','The last state of STOP','The second path needs the actual reply from K1.'),
lab(pump,command,'Replace the contact below START with AUX. Start the pump and wait for the reply. Prove you can let go and still stop the pump from the same button station.',true)
]),

]
