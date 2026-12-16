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

// 4A3
lesson('4A3','','A camera at the loading point','previousSample',[
read('One photograph is plenty','The loader can leave a carton under B1 for a minute while she straightens the label. The camera takes a picture on every scan that its command is high. Use the green lamp as the camera command and test at stepping speed.'),
task(belt,prev('[PE_IN] (LAMP_RUN)\n\n[PE_IN] (OLD)'),prev('[PE_IN] [/OLD] (LAMP_RUN)\n\n[PE_IN] (OLD)'),'The camera roll shows forty copies of the same label. The belt is parked while you test a carton at the entry.',[
'Leave the lamp dark while the beam is clear.',
'Light LAMP_RUN for the first scan with a carton at PE_IN.',
'Cancel the command on the next scan even if the carton stays there.'
],'Read the stored bit before you replace it.',[{name:'A carton stays under B1',steps:[{at:0,expect:{LAMP_RUN:false}},{at:100,set:{box:true}},{at:110,expect:{LAMP_RUN:true}},{at:120,expect:{LAMP_RUN:false},hold:500}]}]),
q('PE_IN and OLD are both 1 at the top. What has changed?','Nothing since the last sample','A carton arrived','A carton left','A high reading alone tells you only that the beam is blocked.'),
q('Why use an ordinary coil for OLD?','It copies both zeros and ones','It remembers every carton','It ignores zeros','A Set coil alone would never record a clear beam again.'),
q('How long is one camera command at a 10 ms scan time?','10 ms','100 ms','One second','Only the first scan has the pair 0, 1.')
]),

// 4B1
lesson('4B1','','The scan that catches the front edge','previousSample',[
read('A smaller camera rung','Look at the outline of a carton on the belt. Where the front edge cuts the beam, PE_IN rises from 0 to 1. On the input trace that step up is a **rising edge**.\n\nSelect the contact and choose Rising edge, marked **P** for positive. A rising-edge contact keeps its own previous sample. You can take OLD out of the program.'),
trace('[P PE_IN] (LAMP_RUN)',[[{PE_IN:false},'The camera is waiting for a carton.','Beam clear'],[{PE_IN:true},'The front face reaches B1. P passes this scan.','0 → 1'],[{PE_IN:true},'The carton still covers B1. Look at the wire on the right of P.','1 → 1'],[{PE_IN:false},'The beam clears. Now another arrival is possible.','1 → 0']]),
q('A jam leaves PE_IN high for five minutes. How many times does P pass during the jam, including arrival?','Once','Every scan','Twice','A second rise needs a low sample first.'),
lab(belt,'[PE_IN] (LAMP_RUN)','Change the contact to P. Add a carton, then step slowly through the first three scans. Watch the lamp and the input separately.',true)
]),

// 4B2
lesson('4B2','','One inspection per carton','P instance',[
read('The inspector wants a name for the event','Choose R_TRIG in + Block. Give the instance a name you will recognise, such as ARRIVE. Its CLK pin samples the signal on the left every scan. The result on Q lasts one scan when CLK rises.\n\nConnect the eye straight to CLK. Putting the Start button in series would give CLK a new rise whenever you started with a carton already there.'),
chart('R_TRIG',[[3,{},'Read CLK along the top. Each small interval here is one scan.'],[1,{CLK:true},'Find the little step up on Q below the first rise.'],[5,{},'The carton stops. Only CLK stays up.'],[3,{CLK:false},'An empty beam gives the instance a low sample.'],[1,{CLK:true},'The next arrival earns another pulse.'],[2,{},'After one scan Q goes low again.']]),
lab(panel,ld('[PB1] {R_TRIG ARRIVE} (H1)',[{name:'ARRIVE',type:'R_TRIG'}]),'Use PB1 in place of the eye. Step twice with the button down. Release, step and press again. Now try skipping the scan in the middle.'),
task(belt,drive+'[PE_IN] (LAMP_RUN)',ld(drive+'[PE_IN] {R_TRIG ARRIVE} (LAMP_RUN)',[{name:'ARRIVE',type:'R_TRIG'}]),'The inspection desk is losing pictures of cartons loaded during a stop. A carton can be sitting in the beam for several seconds before the drive starts.',[
'Keep the existing Start and Stop controls for CONV.',
'Use LAMP_RUN to send one scan to the camera for each arrival, even when stopped.',
'Keep the camera quiet when the belt starts under a waiting carton.'
],'Give CLK a view of B1 even while CONV is off.',[{name:'Load, wait, start, load again',steps:[{at:50,set:{box:true}},{at:60,expect:{LAMP_RUN:true}},{at:70,expect:{LAMP_RUN:false},hold:2000},{at:500,set:{START:true}},{at:700,set:{START:false}},{at:800,expect:{CONV:true}},{at:2200,set:{box:true}},{at:2210,expect:{LAMP_RUN:true}},{at:2220,expect:{LAMP_RUN:false},hold:400}]}]),
q('What can a PLC observe if a button goes down and up entirely between two input samples?','Two low readings','A guaranteed rise','Two pulses','The program has no sample of the pressed state.'),
q('How many R_TRIG instances would you give two independent eyes?','Two','One','None if both use CLK','Each eye needs its own previous sample.'),
q('Which test should stay true the whole time the carton blocks B1?','An ordinary PE_IN contact','P on PE_IN','Q of ARRIVE','An ordinary contact follows the level.')
]),

// 4C1
lesson('4C1','','Wait for the back of the carton','P conveyor',[
lab(belt,drive+'[PE_END] (LAMP_RUN)','Start a carton down the belt. Watch the far eye. When the light first comes on, how much of the carton still has to pass B2?'),
read('The label goes on the back','The leading face cuts the beam. A second later the back passes and light reaches the receiver again. PE_END drops from 1 to 0.\n\nThat step down is a falling edge. Choose **N** for negative. A falling-edge contact passes only on the scan that sees the drop. A slashed contact would pass for the entire empty interval.'),
trace('[N PE_END] (LAMP_RUN)',[[{PE_END:false},'Empty belt. There was no carton to leave.','0 → 0'],[{PE_END:true},'The front arrives. Wait.','0 → 1'],[{PE_END:true},'The middle passes the eye.','1 → 1'],[{PE_END:false},'The back clears B2. Send the mark.','1 → 0'],[{PE_END:false},'The beam stays clear. The mark is over.','0 → 0']]),
lab(panel,'[PB1] (H1)','Make H1 flash on release. Use PB1 as the beam and step with it down, then up, then up again. Check the last two scans carefully.',true)
],1),

// 4C2
lesson('4C2','','Leave a receipt for dispatch','N R_TRIG',[
read('The lamp blinked too fast','Ten milliseconds is a short time to catch a light across a room. Give the dispatcher a lamp that stays on until someone clears it.\n\nChoose **F_TRIG**. Its CLK pin takes the eye reading. Q gives you a single scan on the way down. Feed that scan to a Set coil and you can read the receipt at leisure.'),
chart('F_TRIG',[[3,{},'Start empty. A low CLK by itself earns no receipt.'],[6,{CLK:true},'Follow the high line while the carton covers the eye.'],[1,{CLK:false},'The back passes. Find the one high interval on Q.'],[5,{},'The eye stays low. A Set coil downstream could still remember the event.']]),
lab(panel,ld('[PB1] {F_TRIG LEAVE} (S H1)\n\n[PB2] (R H1)',[{name:'LEAVE',type:'F_TRIG'}]),'Run and hold PB1. Release it and inspect H1. Use PB2 to sign for the carton. Check that the empty beam gives no second receipt.'),
task(belt,drive+'[PE_END] (S LAMP_RUN)',ld(drive+'[PE_END] {F_TRIG LEAVE} (S LAMP_RUN)\n\n[/STOP] (R LAMP_RUN)',[{name:'LEAVE',type:'F_TRIG'}]),'A packer takes the next tote when the dispatch lamp comes on. Yesterday the lamp came on while a carton was still passing the eye.',[
'Keep the belt controls working.',
'Set LAMP_RUN when the back of a carton clears PE_END.',
'Keep the receipt lit until Stop clears it.'
],'Use N or F_TRIG on B2. Check which value STOP gives you while pressed.',[{name:'One carton goes through',steps:[{at:0,set:{box:true,START:true}},{at:200,set:{START:false}},{at:300,expect:{LAMP_RUN:false},hold:8500},{at:9300,expect:{LAMP_RUN:true},hold:800},{at:10500,set:{STOP:true}},{at:10600,expect:{LAMP_RUN:false,CONV:false}}]}]),
q('The lens is dirty and PE_END stays high. When will the receipt appear?','Only after a low sample','On the first high sample','On every scan','The detector is still waiting for a fall.'),
q('Which edge occurs when you press the normally closed Stop button?','Falling','Rising','Neither','Pressing opens the circuit and STOP falls to zero.'),
q('What holds the receipt after Q falls?','The Set coil’s stored bit','The empty beam','The previous reading inside LEAVE','The block finished its job after one scan.')
]),

// 4D1
lesson('4D1','','A tally at each end','P N local',[
read('Five in, three out','The packer has two cartons left to account for. A Boolean can tell her the belt is busy. For the actual number, choose INT in Local tags. It stores a whole number, including zero and negative values.\n\nSelect a cell and press M for MOVE. This box copies a value to a destination when its path passes. In the box menu choose ADD to add two numbers or SUB to take the second from the first. The arrow points to the destination.\n\nTo put one more on the tally, read TOTAL, add 1 and write back to TOTAL. In C that’s **TOTAL += 1**. In ST it’s **TOTAL := TOTAL + 1**.'),
lab(panel,ld('[P PB1] {ADD TOTAL 1 -> TOTAL}\n\n[P PB2] {SUB TOTAL 1 -> TOTAL}\n\n[/PB3] {MOVE 0 -> TOTAL}',[{name:'TOTAL',type:'INT'}]),'Tap PB1 three times and PB2 once. Read the number at the output of the box. Clear it with PB3. Try a dispatch on an empty belt.',true),
q('How did the tally reach −1?','A dispatch was recorded before any arrival','SUB cannot handle zero','The last press lasted two scans','An integer can go below zero. The machine needs a rule for a dispatch that makes no sense.'),
lab(belt,ld(drive+'[PE_IN] {ADD TOTAL 1 -> TOTAL}',[{name:'TOTAL',type:'INT'}]),'Load one carton with the belt stopped. Step three scans. Fix the runaway tally, then test again with the same carton.',true)
]),

// 4D2
lesson('4D2','','Room for one more?','arithmetic',[
read('The rack holds four trays','A tray leaves the washer and slides onto a rack. At four, a red light tells the loader to wait. If someone squeezes a fifth tray on, the warning should stay lit.\n\nPress K for the **a>b** tool. Read a comparison like a question. Does TOTAL equal 4? Is it greater than 4? Choose **>=** to accept either case. Like a contact, it passes when the answer is yes.'),
lab(panel,ld('[P PB1] {ADD TOTAL 1 -> TOTAL}\n\n[P PB2] [TOTAL > 0] {SUB TOTAL 1 -> TOTAL}\n\n[TOTAL >= 4] (H3)',[{name:'TOTAL',type:'INT'}]),'Try taking a tray off an empty rack. Then load five and remove two. Check the light at three, four and five.',true),
q('Which comparison asks whether at least one tray remains?','TOTAL > 0','TOTAL > 1','TOTAL = 1','One tray is enough. Two trays should also give a yes.'),
lab(panel,ld('[P PB1] {ADD TOTAL 1 -> TOTAL}\n\n[P PB2] {SUB TOTAL 1 -> TOTAL}\n\n[TOTAL = 1] (H1)',[{name:'TOTAL',type:'INT'}]),'Make H1 show that the rack has room. Add a test before SUB to keep the count from going negative. Test both ends of the range.',true)
]),

// 4D3
lesson('4D3','4.1','Run until the last carton leaves','comparison conveyor',[
predict('4.1.q1','One 30 cm carton passes the entry eye at 30 cm a second. The PLC scans every 10 ms. What number does the packer see?','An ordinary contact lets ADD through on every blocked scan. The first carton starts just inside the beam.'),
predict('4.1.q2','Now the loader sets cartons down at 0.1, 1.5 and 3 seconds. What changes with P at the entry?','A clear interval separates the three arrivals. Each rise adds one.'),
project('4.1','An empty conveyor rattles all through lunch. The packer wants to leave the station ready and have the belt move only while it has work.',[
'Let START enable the station and STOP disable it, with Stop winning a tie.',
'Show that the station is enabled on LAMP_RUN.',
'Add one to the integer ON_BELT when a carton arrives at PE_IN.',
'Subtract one when the back clears PE_END.',
'Run CONV only while enabled with at least one carton still counted.'
],'Keep counting even when the drive is off. Put the permission and the number test together on the drive rung.',['One carton','Overlapping trips','Stop and resume']),
q('Light shines through a handle hole for three scans halfway along a carton. How many rises does B1 report for that carton?','Two','One','Three','The eye sees a clear interval and then another obstruction. It cannot tell a hole from a space between cartons.','4.1.q3'),
fill('Complete the arrival test in ST before saving the new sample.','ARRIVAL := PE_IN AND NOT ___\nOLD := ___',['OLD','PE_IN'],'The second line keeps this reading for the next scan.','4.1.q4'),
q('Why use N at the far eye?','The back must clear before the belt stops','N stays high with a blocked eye','N counts both changes','A rise could park the last carton across the beam.')
]),

// 4E1
lesson('4E1','4.2','A second press turns it off','P set resetCoil',[
predict('4.2.q1','H1 starts dark. The cleaner presses PB1 for a fifth of a second. Can the two rungs leave the light on?','The first rung turns H1 on. By the time the second tests H1, there is already a 1 to clear.'),
read('Give the press one job','A **toggle** changes state once per press. Store the pulse in P1 at the top. Then ask two questions in parallel on a single H1 rung.\n\nDid a press arrive while the lamp was off? Turn it on. Was the lamp on with no new press? Keep it on. Both paths fail on the press that turns the lamp off.'),
lab(panel,ld('[P PB1] (P1)\n\n[P1] [/H1] (H1)\n[/P1] [H1] +.',[{name:'P1',type:'BOOL'}]),'Step with PB1 down. Release and step before you press a second time. Find the path that held H1 between presses.'),
project('4.2','At the cleanroom door the cleaner can switch the work lights and the extractor separately. On the way out she wants one button that turns everything off.',[
'Make each press of PB1 reverse the state of H1.',
'Do the same for the extractor indicator H2 with PB2.',
'Use the normally closed PB3 to clear both and ignore presses while it is down.',
'Light H4 whenever either service is on.'
],'Store each press once. Put PB3 after the two paths meet on each lamp rung.',['Work lights','Extractor','Leave the room']),
q('Why keep a pulse in P1?','Both paths can consult the same decision','It stretches the pulse for a second','It keeps the light on during a reboot','One path needs the pulse and the other needs its opposite.','4.2.q2'),
q('PB3 is down. Which value reaches its input?','Zero','One','The old value of H1','The physical contact has opened.'),
q('Which connection lets either lamp light H4?','Two parallel tests','Two tests in series','Two coils writing H4','The paths share one output.')
],1),

// 4E2
lesson('4E2','','The pulse ends before K1 answers','P feedbackSeal',[
lab(pump,'[P START] [STOP] [OL] (MOTOR)\n[AUX] +.','Press Start and step twice. On the second scan look for a path from the left rail to MOTOR. What is K1 still waiting for?'),
read('A short bridge','A press earns one scan. The contactor needs longer. For the next few scans allow the old MOTOR command to hold while the finger stays on START.\n\nOnce AUX closes it can take over. When Stop clears MOTOR and K1 drops, a stuck finger alone has no way across the bridge.'),
lab(pump,'[P START] --- [STOP] [OL] (MOTOR)\n[AUX] --- +.\n[MOTOR] [START] +.','Step with Start down. Find the scan where AUX takes over. Release Start and stop. Try the test again keeping Start held through Stop.',true)
]),

// 4E3
lesson('4E3','4.3','Make the operator let go','toggle dip',[
predict('4.3.q1','Start is taped down. The operator holds Stop from 0.4 to 0.8 seconds. What happens when she lets go of Stop?','Once reset disappears the RS block accepts the high level again.'),
predict('4.3.q2','Try a rising edge with only AUX underneath it. Will a 200 ms press get the motor running?','Only the first scan gets through. AUX has no time to close before the command disappears.'),
project('4.3','A torn rubber cover has trapped the Start button on a pump. The operator stops the pump and lets go of Stop. She wants it to stay quiet.',[
'Accept a fresh press of START lasting at least 0.1 seconds.',
'Let Stop win and require a new press after Stop or an overload reset.',
'After a supply dip with Start released, wait for a new press.',
'Show AUX on LAMP_RUN and an overload trip on LAMP_FAULT.'
],'Give the start pulse a temporary bridge through MOTOR and START. Let AUX take over for the rest of the run.',['A normal press','Start sticks','Reset with Start down','K1 loses power']),
q('Which job calls for an edge?','Record one request per press','Check that the overload stays healthy','Show that a carton covers B2','A request happens once. The other jobs depend on the present level.','4.3.q3'),
q('Why keep STOP outside the three branches?','It must interrupt all of them','It should only cancel a fresh press','It needs a private memory','The bridge must also disappear on Stop.'),
q('AUX opens with Start released. What still carries the command?','Nothing','The temporary bridge','The old pulse','The finger is gone and the feedback path just opened.')
]),

]
