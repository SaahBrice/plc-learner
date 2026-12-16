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

// 3A3
lesson('3A3','','A pump that never answered','feedbackSeal',[
read('The shift note says “runs”',`The operator heard a click at the desk. Across the room the green lamp stayed dark. One scan is long enough to write the request, but the reply can take several.

Use the lamp to show what K1 actually did. Test a tap that ends before the reply, then a press that lasts long enough to get one.`),
task(pump,command+'\n\n[MOTOR] (LAMP_RUN)',feedback+'\n\n[AUX] (LAMP_RUN)','A loose coil lead left the wash pump silent all morning. The operator saw a green lamp anyway.',[
'Let START ask for the pump while STOP and OL are healthy.',
'Keep the pump on after release only if AUX has closed.',
'Use AUX to light LAMP_RUN.',
'Make STOP cancel the request.'],'Check the two places where a request has been mistaken for a reply.',[
{name:'A full press',steps:[{at:0,set:{START:true}},{at:250,set:{START:false}},{at:350,expect:{MOTOR:true,LAMP_RUN:true}},{at:400,set:{STOP:true}},{at:600,expect:{MOTOR:false,LAMP_RUN:false}}]},
{name:'No pickup',steps:[{at:0,fault:{dip:true},set:{START:true}},{at:100,expect:{MOTOR:true,LAMP_RUN:false}},{at:200,set:{START:false}},{at:300,expect:{MOTOR:false}}]}]),
q('The operator lets go before AUX closes. What does the next scan write?','A zero','A one','A second Start pulse','There is no longer a path to the coil.'),
q('Where should the two paths meet?','Before STOP','After OL','At the right rail','A shared permission must see both requests.'),
q('Which contact on the pump drawing supplied that reply?','K1 13–14','F2 95–96','S0 11–12','Trace the auxiliary pair back to the AUX input.')
]),

// 3B1
lesson('3B1','','Keep a rejected part on the screen','commandSeal',[
read('The mark has gone past',`An inspector taps PB1 as a scratched lid passes. By the time the packer looks up, the finger is off. You need somewhere to keep the news.

Open **Local tags** in the editor. Enter REJECT, leave the type at BOOL and choose **Add tag**. It lives inside this program. There’s no screw marked REJECT on the cabinet.

A **Set coil** writes a 1 when the path reaches it. When the path goes dark it leaves the value alone. In C you’d write \`if (pb1) reject = true;\` and leave out the else.`),
trace('[PB1] (S H3)',[
[{PB1:false},'At the start the red lamp is off. Find the S inside the coil.','H3 starts at 0.'],
[{PB1:true},'A scratch goes past. This scan puts a 1 in H3.','PB1 = 1 → write 1'],
[{PB1:false},'The button springs out. Watch the line go grey while the lamp stays on.','PB1 = 0 → no write']
]),
q('What does an ordinary coil do in that last scan?','It writes zero','It holds the last value','It waits for a new press','An ordinary coil writes on every scan, even with no green line reaching it.'),
lab(panel,'[PB1] (H3)','Add the local tag REJECT. Replace the coil with S and give it that name. Add a rung that reads REJECT and lights H3. Run it and let go of PB1. Use Reset to clear the whole simulation.',true)
]),

// 3B2
lesson('3B2','','The inspector and the packer press together','set',[
read('Who can clear the lamp?',`The packer taps PB2 after removing a bad lid. Put a **Reset coil** on that path with R. A live path writes zero. With the path dark it leaves the value alone.

The Reset button below the editor restarts the simulation. The R in a rung only changes the tag you give it. Try the two coils together before trusting that distinction to memory.`),
lab(panel,'[PB1] (S H3)\n\n[PB2] (R H3)','Leave both buttons pressed and take one Step. Move the lower rung up and try the same press again. Watch the final value at H3.',true),
q('A new scratch must stay visible even if the packer is still pressing clear. Which rung belongs last?','The Set rung','The Reset rung','An ordinary H3 coil','When both paths pass, the last write decides. Put the request you need to keep last.'),
lab(panel,'[PB1] (S H3)\n\n[PB2] (R H3)','Arrange the rungs so a fresh mark wins. Try both buttons together. Release both before the next Step and make sure the indication survives.',true)
]),

]
