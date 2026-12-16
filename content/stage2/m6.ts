import {type Unit,lesson,read,machine,sheet,q,fill,order,trace,ld,lab,project,predict,task} from './route'
import {chart} from './charts'
const panel='panel',belt='conveyor'
const count=(type:string,pv:number)=>ld('[PB1] {'+type+' C1 PV='+pv+'} (H3)\n[PB2] .\n. .',[{name:'C1',type}])

export const m6: Unit[]=[
// 6A1
lesson('6A1','','Three labels for one order','conveyor P pins',[
machine(belt,'Look back at the loading point. B1 stays covered for about a second. The packer wants a lamp after the third carton arrives. What would save you drawing a P contact, an addition and a comparison?'),
read('One box keeps the tally','Choose **CTU** from + Block or press U. The last letter means up. Leave three rows. Connect the eye to CU, the count-up input. Each rise adds one. A long high level earns one count.\n\nCV gives the current value. Type the target into PV, the preset value. Q comes on when CV reaches or passes PV. Feed the second row, R, from the button that resets the tally to zero.'),
chart('CTU',[[3,{PV:2},'For a small order, set the target to two. Read CV at the bottom.'],[6,{CU:true},'One carton stays under the eye. Find the single step in CV.'],[3,{CU:false},'The gap changes no numbers.'],[3,{CU:true},'The second rise brings CV level with PV. Q turns on.'],[3,{CU:false},'The lamp stays on after the carton leaves.'],[3,{CU:true,R:true},'Reset and a new arrival coincide. Reset wins.'],[3,{R:false},'The same carton is still there. There is no fresh rise.']]),
lab(belt,ld('[START] [STOP] (CONV)\n[CONV] +.\n\n[PE_IN] {CTU LABELS PV=3} (LAMP_RUN)\n[/STOP] .\n. .',[{name:'LABELS',type:'CTU'}]),'Start the belt. Add three cartons about two seconds apart and check the lamp. Add a fourth. Read LABELS.CV, then press Stop to reset.')
],1),

// 6A2
lesson('6A2','','Sign off the inspection sheet','CTU',[
lab(panel,count('CTU',3),'PB1 signs off a tray. PB2 starts a clean sheet. Try four trays, then press both buttons together. Let PB2 go first. Read CV before you release PB1.'),
read('A count and a decision','The fourth signature still goes on the sheet. PV gives you the point where the lamp comes on. If the machine must refuse a fourth tray, you need to use the result to stop it.'),
task(panel,count('CTU',1),count('CTU',3),'The inspector checks trays in groups of three. She sometimes holds the button while looking for the next tray.',[
'Record one inspection per press of PB1.',
'Light H3 from the third inspection onwards.',
'Use PB2 to clear the order, even during a new press.'
],'Check the value on PV and the path to R.',[{name:'Three trays and a fresh sheet',steps:[{at:0,set:{PB1:true}},{at:10,expect:{H3:false},hold:880},{at:500,set:{PB1:false}},{at:600,set:{PB1:true}},{at:750,set:{PB1:false}},{at:900,set:{PB1:true}},{at:950,expect:{H3:true},hold:400},{at:1100,set:{PB1:false}},{at:1400,set:{PB2:true,PB1:true}},{at:1500,set:{PB2:false}},{at:1600,expect:{H3:false}}]}]),
q('Does CU need a P contact to count a held button once?','No, CU already looks for a rise','Yes, on every button','Only when PV is three','The instance remembers the last reading.'),
q('Where do you read the actual tally?','CV','PV','Q','PV is the target and Q answers whether it has been reached.'),
q('Two inspection tables share a target. Can they share one instance?','No, each needs its own tally','Yes, the same target means the same memory','Yes, if they use different lamps','Each sheet belongs to one table.')
]),

// 6B1
lesson('6B1','','How many rivets are left?','CTU',[
read('The light means empty','The operator snaps in a strip of three rivets. Each stroke uses one. A red light should come on when she has used the last one.\n\nChoose **CTD**, the down counter. A high LD input loads the strip size from PV into CV. Release LD before feeding. Each rise on CD takes one from CV. Here Q asks whether there are zero or fewer left.'),
chart('CTD',[[3,{PV:3},'Before loading, the count is zero. Q already calls for a strip.'],[3,{LD:true},'The operator loads three. The empty light goes out.'],[3,{LD:false,CD:true},'One stroke leaves two.'],[3,{CD:false},'The tool comes back up.'],[3,{CD:true},'A second stroke leaves one.'],[3,{CD:false},'Watch for the next rise.'],[3,{CD:true},'The last rivet goes in and Q asks for a refill.'],[3,{CD:false},'The operator brings another strip.'],[3,{CD:true,LD:true},'A stroke and a load arrive together. Load wins and CV reads three.']]),
lab(panel,count('CTD',3),'Load with PB2. Release it and use PB1 three times. Try a fourth stroke while empty. What does the program know about the actual tool?')
]),

// 6B2
lesson('6B2','','The refill button sticks','CTD',[
lab(panel,count('CTD',3),'Leave PB2 down and tap PB1 twice. Compare the number on the box with the single rivet you would expect to have left.'),
read('Load just once','LD copies PV on every high scan. A stuck refill switch can make a magazine look permanently full. Put P on the refill signal and even a long press will give LD just one scan.\n\nCD already counts changes. Leave the stroke button on an ordinary contact.'),
task(panel,count('CTD',3),ld('[PB1] {CTD C1 PV=3} (H3)\n[P PB2] .\n. .',[{name:'C1',type:'CTD'}]),'The fitter has found a sticky refill switch on the bench. She wants to finish testing a strip even when the switch stays down.',[
'Load three rivets once per press of PB2.',
'Use one rivet per press of PB1, even while PB2 stays down.',
'Light H3 when empty and clear it on the next load.'
],'Change the contact feeding LD. Watch CV while the refill switch stays high.',[{name:'Use a strip with Load stuck',steps:[{at:10,expect:{H3:true}},{at:100,set:{PB2:true}},{at:120,expect:{H3:false},hold:560},{at:300,set:{PB1:true}},{at:400,set:{PB1:false}},{at:500,set:{PB1:true}},{at:600,set:{PB1:false}},{at:700,set:{PB1:true}},{at:720,expect:{H3:true},hold:300},{at:900,set:{PB2:false,PB1:false}},{at:1100,set:{PB2:true}},{at:1200,expect:{H3:false}}]}]),
q('LD and a new stroke arrive together. What does CV show?','Three','Two','Zero','The load takes priority over that stroke.'),
q('Which pin on CTU starts a fresh tally at zero?','R','LD','CD','An up counter needs a reset. The magazine needs a load.'),
q('What makes the P contact ready for a second strip?','A low sample of PB2','Another stroke','An empty magazine','The detector only knows the refill signal.')
]),

// 6C1
lesson('6C1','','One comes in as another leaves','CTU CTD N',[
read('The loader and packer share a number','A carton arrives at B1 just as another clears B2. The belt held two before the scan and still holds two afterwards.\n\nChoose **CTUD** and allow five rows. CU and CD take rises for arrivals and departures. R clears the count. LD loads PV. If both are high, reset comes first.\n\nCV gives the number on the belt. The upper output QU asks whether CV has reached or passed PV. The lower limit output QD asks whether CV is zero or below. Read either with a contact named after the instance, for example STOCK.QD.'),
chart('CTUD',[[3,{PV:2},'Start empty. Find QD high and QU low.'],[3,{CU:true},'One arrives. Neither limit is true.'],[3,{CU:false},'Leave a gap before the next carton.'],[3,{CU:true,CD:true},'One in and one out in the same scan. CV holds at one.'],[3,{CU:false,CD:false,LD:true},'Load the target value. QU comes on at two.'],[3,{LD:false,CD:true},'A departure takes the tally back to one.'],[3,{R:true,LD:true},'Reset and load together leave zero. QD comes back on.']]),
lab(panel,ld('[PB1] {CTUD STOCK PV=2} (H1)\n[PB2] .\n[/PB3] .\n. .\n. .\n\n[STOCK.QD] (H3)',[{name:'STOCK',type:'CTUD'}]),'Add a tray with PB1 and release. Pause and set both PB1 and PB2 down before stepping. Check CV. Reset with PB3, then fill to two.')
]),

// 6C2
lesson('6C2','','An empty belt reads minus one','CTUD',[
lab(belt,ld('[PE_IN] {CTUD STOCK PV=3}\n[/PE_END] .\n. .\n. .\n. .',[{name:'STOCK',type:'CTUD'}]),'There is nothing on the belt. Step once and read CV. Where did the first dispatch come from?'),
read('The first sample has a past','The simulator starts the counter with both previous inputs low. An empty exit makes a slashed PE_END test true straight away. CD sees a rise and takes one away.\n\nUse N on the actual eye. Now you need to see a blocked beam followed by a clear one. At the entry a high first sample is welcome. It accounts for a carton already sitting there.\n\nA carton halfway between the eyes is invisible to both. The count alone cannot reconstruct an unknown load after a restart.'),
lab(belt,ld('[PE_IN] {CTUD STOCK PV=3}\n[N PE_END] .\n. .\n. .\n. .',[{name:'STOCK',type:'CTUD'}]),'Step once empty. Reset the simulation, add a carton before the first step and try again. Compare the two starting counts.',true)
]),

// 6C3
lesson('6C3','6.2','Tell the loader when to wait','CTUD cascade',[
predict('6.2.q1','At the rivet desk PB2 loads three. The fitter presses PB1 at 0.4, 0.8 and 1.2 seconds. When does H3 ask for a new strip?','The load puts three in CV. The third stroke brings the count to zero and turns on Q.'),
project('6.2','The packer is falling behind the loader. At three cartons the loader needs a flashing light to tell her to wait. The belt should keep clearing the queue.',[
'Enable with START and disable with STOP, giving Stop priority.',
'Use CTUD to count arrivals at PE_IN and departures as PE_END clears.',
'Get the count right from the first scan, including an empty start.',
'Run CONV only when enabled with cartons on the belt.',
'While enabled, keep LAMP_RUN steady below three and flash it for half a second on and half a second off at three or more.',
'Keep the lamp dark when disabled.'
],'Use N on the exit. Test QD for the drive and QU for the two clocks. Gate the entire lamp rung with ENABLE.',['Empty startup','One trip','Three cartons waiting','Station disabled'],e=>{
 if(e.solution.lang==='ladder')e.solution.text=e.solution.text.replace('[ENABLE] [/C_BELT.QU] (LAMP_RUN)\n[C_BELT.QU] [/T_ON.Q] +.', '[/C_BELT.QU] --- [ENABLE] (LAMP_RUN)\n[C_BELT.QU] [/T_ON.Q] +.')
}),
q('A new carton arrives on the same scan that the last one leaves. What happens to CV?','It stays the same','It goes up','It goes down','The two rises cancel each other.','6.2.q2'),
q('Which output should be high with four cartons and PV set to three?','QU','QD','Neither','QU stays high above the threshold.'),
q('Why does a slashed PE_END give trouble at startup?','It starts high on an empty belt','It starts low on an empty belt','It resets the counter','The first high can look like a new event.')
]),

// 6D1
lesson('6D1','','Which pallet gets this carton?','CTU N',[
machine(belt,'Look at the gap between the last eye and the collection bin. The crew call four cartons a batch. For this job they agree to book a carton to the pallet when its back clears B2.'),
read('The tally belongs to the pallet','The packer presses Stop to straighten carton two. When the belt starts again there are still two cartons to go. Clearing the tally on every Start would give that pallet six.\n\nLet Start reach R only if the previous batch is complete. Read the old Q on the reset row. The next rung can then read the updated Q to decide whether to run.'),
lab(panel,ld('[PB1] --- {CTU LOADS PV=4} (H1)\n[PB2] [LOADS.Q] .\n. . .',[{name:'LOADS',type:'CTU'}]),'Use PB1 to book each carton and PB2 to start. Try Start after two and again after four. Read CV each time. What happens if you leave PB2 down?',true)
]),

// 6D2
lesson('6D2','6.1','Four to a pallet','batch cascade',[
predict('6.1.q1','The tally on this desk has a target of three. PB1 goes down at 0, 0.4, 0.8 and 1.2 seconds. PB2 follows at 1.6 seconds. Track the count and lamp.','The third press lights H1. The fourth adds another one. PB2 clears both the count and the light.'),
project('6.1','A feeder sends a carton every 2.5 seconds. The packer needs the belt to stop after four so she can change the pallet. Sometimes she stops early to straighten a stack.',[
'Run on START and give STOP priority.',
'Use CTU to count each carton as its back clears PE_END.',
'Stop automatically at four. Start the next pallet from zero on START.',
'Keep the tally if the packer stops and resumes partway through.',
'Keep LAMP_RUN steady during travel and flash it for half a second on and half a second off while a full pallet waits.'
],'Count with N at the end eye. Use the finished result to qualify reset, interrupt the drive and start the flasher.',['Full pallet and fresh order','Pause after loading begins']),
q('A new rise reaches CU while R is high. What number is left?','Zero','One','The previous number','Reset takes priority for that scan.','6.1.q2'),
q('Which signal distinguishes a pause from a full pallet?','The counter’s Q','A stopped motor','The Stop input alone','The motor is off in both cases. The count tells you why.'),
q('What starts the bright half of the flash?','A completed batch with the bright timer still timing','An empty exit eye alone','A new Start','The empty eye also occurs between cartons.')
]),

]
