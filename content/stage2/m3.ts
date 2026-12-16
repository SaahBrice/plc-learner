import {chart} from './charts'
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

// 3B3
lesson('3B3','','The reject at shift change','set resetCoil',[
q('Both contacts are dark. Which tag can still be true?','A tag written only by S and R coils','The output of a dark ordinary coil','The released NO button itself','Neither memory instruction has been asked to change the value.'),
task(panel,'[PB1] (H3)\n\n[PB2] (H2)','[PB2] (R H3)\n\n[PB1] (S H3)\n\n[H3] [S1] (H2)','The next shift has taken over the packing table. A short press from inspection must still be visible when the packer returns.',[
'Let PB1 set the red lamp H3 until PB2 clears it.',
'Keep H3 on if both buttons are pressed together.',
'Light H2 at the second desk only when S1 is on and H3 is lit.'],'Place the clear request first. Use the finished result for the second desk.',[
{name:'A mark while the desk is empty',steps:[{at:0,set:{PB1:true}},{at:100,set:{PB1:false}},{at:200,expect:{H3:true,H2:false}},{at:300,set:{S1:true}},{at:400,expect:{H2:true}},{at:500,set:{PB2:true}},{at:600,expect:{H3:false,H2:false}}]},
{name:'A fresh mark during acknowledgement',steps:[{at:0,set:{PB1:true,PB2:true,S1:true}},{at:100,expect:{H3:true,H2:true}},{at:200,set:{PB1:false,PB2:false}},{at:300,expect:{H3:true}}]}]),
q('PB2 stays down one scan longer than PB1. What happens on that extra scan?','The red lamp clears','Both lamps stay on forever','The set request wins again','Only the clear rung writes on that scan.'),
q('The second desk always lights one scan late. What would you check first?','The position of its rung','The lamp colour','The number on the push button','An earlier rung may have read yesterday’s value just before it changed.'),
q('Why does REJECT have no terminal address?','It is a local tag','It is wired NC','It is a spare output','It holds something the program knows without another field wire.')
]),

// 3C1
lesson('3C1','','Two calls, one piece of C code','local resetCoil',[
read('The packers want separate lamps',`One lamp used to do for both tables. Now the driver has to know which table called. Would you write the whole program twice?

In C you’d write one update function and give it two structs. Each struct keeps its own waiting bit from one call to the next.

A PLC **function block** packages that behaviour with a description of the memory it needs. Each copy with its own memory is an **instance**. Once a scan, the program calls the block for each station.`),
{type:'records',body:'Click Call 1 and take a Step. Click Call 1 again to release it, then Step. The left record remembers. Find the line in the C function that could make it forget.'},
q('How many copies of the waiting bit do you need to remember both tables independently?','Two','One','One per scan','The function can be shared. Both records have to survive between scans.'),
{type:'records',body:'Leave both tables waiting. Clear only the second one. Look at the first argument of each call and check which address the function received.'}
]),

// 3C2
lesson('3C2','','Whose address did we pass?','instance',[
{type:'records',shared:true,body:'Press Call 2 and step. Look at the record that changed. The two calls have different buttons but the same address. Each argument that carries a signal into the block is an input pin. The value the block gives back is an output pin.'},
q('Why did the left record change when you called from the right?','Both calls received the address of left','Both buttons share a terminal','The update function runs only once','Read the first argument. The second call still points at left.'),
read('Give the records names',`The editor will give each new box an instance name. Look for it above the box. A label beside a pin tells you what that signal does. Connecting a tag to a pin is called binding it.

Suppose the left instance is called DeskA. Reading DeskA.waiting is like reading a member of a C struct. The dot tells you whose value you want.`),
{type:'records',shared:true,body:'Release all buttons. Untick Both calls use left and start from Reset. Set the two calls in turn. Clear the first and check that right.waiting is still 1.'}
]),

// 3C3
lesson('3C3','','A call that clears the wrong desk','pins',[
read('A test you can run before the driver arrives',`A packer at the left desk can make the right lamp come on. The labels on the panel are correct. Both requests are writing the same record.

Give each desk a separate bit first. Test with two calls waiting. If you only try one desk at a time you can miss a shared address.`),
task(panel,'[PB1] (S H1)\n\n[PB2] (S H1)\n\n[S1] (R H1)\n\n[S2] (R H2)','[PB1] (S H1)\n\n[PB2] (S H2)\n\n[S1] (R H1)\n\n[S2] (R H2)','The driver has two lamps, one above each loading bay. A call from the right still appears on the left.',[
'Let PB1 leave H1 on until S1 clears it.',
'Let PB2 leave H2 on until S2 clears it.',
'Clearing one desk must leave the other call alone.',
'Give each clear switch priority over its own button.'
],'Find both S coils. Read their tags before you change the buttons.',[
{name:'Two calls',steps:[{at:0,set:{PB1:true,PB2:true}},{at:100,set:{PB1:false,PB2:false}},{at:200,expect:{H1:true,H2:true}},{at:300,set:{S1:true}},{at:400,expect:{H1:false,H2:true}},{at:500,set:{S2:true,PB2:true}},{at:600,expect:{H2:false}}]},
{name:'Right desk alone',steps:[{at:0,set:{PB2:true}},{at:100,expect:{H1:false,H2:true}},{at:200,set:{S1:true,PB1:true,S2:true}},{at:300,expect:{H1:false,H2:false}}]}]),
q('Both desks call. How many records change?','Two','One','None until release','Each call sets its own waiting bit.'),
q('A clear switch stays on. What happens to a call made at that desk?','The last rung clears it again','It stays on','The other desk clears','The clear request wins every scan that it remains true.'),
q('What makes the two calls independent in the C example?','Separate structs','Two copies of the function','Two scans per press','The first argument selects the memory to update.')
]),

// 3D1
lesson('3D1','','An alarm that refuses to go away','instance pins resetCoil',[
read('The packer is leaning on Clear',`A new reject arrives while Clear is down. You want the warning to survive. Choose a block called **SR**. The first letter tells you that Set wins when both requests arrive together.

S1 on the left of the box is the set input. Here it’s a pin name, even if you connect PB1 to it. R asks to clear the record. The result on the right is Q1.

The editor names the instance for you. Select a free cell and choose **+ Block**, then SR. Feed the top pin from the left. For the second pin you can draw a path on the row below or type a tag in the R box. The first output feeds the next cell.`),
chart('SR',[[5,{},'Read down one slice of the chart. The two requests and the stored result are all zero.'],[5,{S1:true},'A new lid is marked. S1 takes Q1 high.'],[5,{S1:false},'The lid is gone. Follow the flat part of Q1.'],[5,{S1:true,R:true},'Both requests arrive. With SR the mark wins.'],[5,{S1:false},'Only Clear remains. Now Q1 falls.']]),
q('When both pins read zero, which value appears at Q1?','The last stored result','Always zero','Always one','A quiet scan makes no change to the record.'),
lab(panel,ld('[PB1] {SR MARK R=PB2} (H3)\n. . .',[{name:'MARK',type:'SR'}]),'Press PB1 and PB2 together. Step, release both and step again. Now clear the lamp with PB2 alone. Click MARK and find the binding for R.',true)
]),

// 3D2
lesson('3D2','','Give the stop request priority','SR',[
read('Same buttons, different decision',`At the next desk the lamp stands for a request to run. This time the person pressing Stop must win. The **RS** block puts Reset first in the name.

The top input is still the set request. Its label is S. The lower one is R1. A 1 at R1 clears Q1 even if S is also 1. The position of a pin tells you where to connect it. The block name tells you how a tie ends.`),
chart('RS',[[5,{},'Start from a quiet panel. Watch the bottom trace.'],[5,{S:true},'The request arrives and Q1 goes high.'],[5,{R1:true},'Stop arrives before Start is released. Q1 drops on this scan.'],[5,{R1:false},'Start is still down. As soon as Stop clears, the old press can ask again.'],[5,{S:false,R1:true},'Let go of Start and press Stop to finish.']]),
q('A jammed Start keeps S high. What happens when R1 falls?','The request comes back','Reset stays in charge forever','The block waits for a new press','Reset wins only while the reset input is high. A fresh press needs another test.'),
lab(panel,ld('[PB1] {RS REQUEST R1=PB2} (H1)\n. . .',[{name:'REQUEST',type:'RS'}]),'Use PB2 as Stop. Try the same two-button test as before. Delete the box and build it again using + Block. Set R1 to PB2 and repeat the test.',true)
]),

// 3D3
lesson('3D3','3.1','A stuck Start button','SR RS',[
predict('3.1.q1','Start is jammed down. At 300 ms someone holds Stop. Which of the two writes gets the last word?','Look at the order. The clear request runs first and the jammed button puts a 1 straight back.'),
read('Two ways to ask for a stop',`In the editor, leave R1 empty to feed it from the second row. A slashed STOP contact on that row passes a request when the button opens. OL can ask for the same thing.

Place the overload test on a third row and join its right edge to the Stop path. Both requests now reach R1. Try them one at a time.`),
project('3.1','A packaging line kept running while the operator held Stop. The Start button had jammed. The shift lead wants the priority to be clear from the block name.',[
'Use one RS instance to remember the run request.',
'Make STOP and an overload clear it even with START held.',
'With START released, resetting OL must leave the motor off.',
'Let AUX drive LAMP_RUN and show a trip on LAMP_FAULT.'
],'Give R1 two paths. Either a zero on STOP or a zero on OL should reach it.',['Tap and stop','The button sticks','Trip and restore']),
q('A Set coil wrote a 1 last scan. Neither Set nor Reset gets a request now. What is left?','A 1','A 0','An unknown value','There has been no new write.','3.1.q2'),
fill('Choose the block for each desk.','For a run request where Stop wins use ___. For a new alarm that must beat Clear use ___.',['RS','SR'],'Read the first letter to see which request wins a tie.','3.1.q3'),
q('Why use a slashed test of STOP here?','A pressed button gives the reset path a zero to test','The block expects a low reset request','The physical button is open at rest','The wire goes low. The slash turns that reading into a true request at R1.')
]),

// 3E1
lesson('3E1','','The lights stayed on at the desk','feedbackSeal',[
read('Two supplies in the pump room','The controller kept scanning through the outage. K1 lost its supply for one second. Electricians call that brief loss a **dip**.\n\nThe pump fell silent. Then the supply came back and the pump started on its own. Had somebody pressed Start? Look for the bit that stayed high while K1 was out.'),
lab(pump,command,'Run the pump and release Start. In Faults, cut the supply to K1. Compare MOTOR with AUX before restoring the supply.',false,true),
q('Which wire told the PLC that K1 dropped out?','AUX','START','MOTOR','The output still had a request. The auxiliary contact opened.'),
lab(pump,feedback,'Repeat the dip with Start released. Restore the supply and find the open contact that keeps the pump quiet. Give it a new Start.',true,true)
]),

// 3E2
lesson('3E2','','What survived the reboot?','dip local resetCoil',[
read('The inspector’s chalk mark','The inspector marked a chipped tray before lunch. When she got back, the panel had rebooted and the lamp was dark.\n\nOpen Local tags. **RETAIN** asks the controller to keep a value through a power cycle. In this simulator an ordinary local starts again at its initial value. A retained one gets its saved value back.\n\nFor this desk the mark belongs to the tray. Would you make the same choice for permission to move it?'),
lab(panel,ld('[PB1] (S MARK)\n\n[PB1] (S RUN)\n\n[MARK] (H1)\n\n[RUN] (H2)',[{name:'MARK',type:'BOOL',retain:true},{name:'RUN',type:'BOOL'}]),'Set both bits with PB1. Release it and use Power cycle in Signals. Step once to let the two coils read their bits. Which lamp returns?',true),
q('Why release the button before the test?','A held button could write both bits again','The simulator cannot reboot with a button down','Set only works on release','You want to see the saved value before another request arrives.'),
lab(panel,ld('[PB1] (S MARK)\n\n[PB2] (R MARK)\n\n[MARK] (H1)',[{name:'MARK',type:'BOOL'}]),'Make MARK survive lunch. Test a power cycle after marking a tray and another after clearing it with PB2.',true)
]),

// 3E3
lesson('3E3','3.2','A quiet return at the water plant','dip retain',[
predict('3.2.q1','Start has been released. K1 loses power from 0.5 to 1.5 seconds while the PLC keeps scanning. What will the pump do?','MOTOR feeds its own holding path. The PLC never saw a reason to clear that request.'),
predict('3.2.q2','RUN is marked RETAIN. A second outage reboots the controller at one second. What happens when it scans again?','The saved run request is still there. With Stop and the overload healthy, the output gets a new command.'),
project('3.2','The water plant has two ways to use its pump. The operator runs it continuously to fill the tank and nudges it in Jog to check the flow.',[
'In Run, let START keep the pump running after release.',
'In Jog, run only while START is down.',
'Give Stop and the overload priority in both modes.',
'With Start released, keep the pump off after a supply dip or an overload reset until the next start.',
'Show AUX on LAMP_RUN and an overload trip on LAMP_FAULT.'
],'Follow the lower branch when K1 drops. Which two contacts must both pass for that branch to hold?',['Fill the tank','K1 loses power','Check the flow','Trip the overload','Change modes']),
q('Which record would you keep through a reboot?','The number of trays packed this shift','The last request to run the pump','The last reading of the Stop button','The packed trays are still on the pallet. Read the buttons again and ask for a new run request.','3.2.q3'),
q('Where does the Jog test belong?','In the holding branch','After the join','In series with the run lamp','Start must still have a path when Jog is selected.'),
q('Which block clears its result when both requests arrive?','RS','SR','A Set coil on its own','The first letter names the winning request.')
]),

]
