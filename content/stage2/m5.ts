import {type Unit,lesson,read,machine,sheet,q,fill,order,trace,ld,lab,project,predict,task} from './route'
import {chart} from './charts'
import type {Card} from '../types'
const bench=(body:string):Card=>({type:'timerBench',body})
const panel='panel',oven='wiredOven',pump='wiredStarter'
const timed=(type:string,pt:string,tag='PB1')=>ld('['+tag+'] {'+type+' T1 PT=T#'+pt+'} (H1)\n. .',[{name:'T1',type}])

export const m5: Unit[]=[
// 5A1
lesson('5A1','','The click comes two seconds late','paths',[
bench('Find the dial on KT1. This is a timer relay. The coil takes 24 V across A1 and A2. Set the dial to two seconds and energise it. Listen for the click and watch H1.'),
read('Two different moments','A1 gets power straight away. The contact from 15 to 18 waits. This behaviour is called an **on-delay**.\n\nOn the drawing the timing mark sits inside the top of the coil rectangle. The dashed line leads to the contact that belongs to KT1. The contact symbol stays in its resting position on paper. Watch the colour for its live state.'),
q('You see 24 V across A1 and A2 after half a second. H1 is dark. What should you check first?','The dial setting','The count on the conveyor','The order of two PLC rungs','At a two-second setting the relay is still waiting.'),
bench('Turn the dial to three seconds. Release KT1 after two and energise it again straight away. Does the first attempt buy you any time on the second?')
]),

// 5A2
lesson('5A2','','Ignore a brief wobble','timerRelay',[
read('The float bobs on every wave','A wash tank sloshes as a basket goes in. The float closes for up to 1.2 seconds on a wave. A real high level keeps it closed. The operator wants a lamp within two seconds of a steady high level.\n\nThe dial gives you a duration. In the PLC a duration has type TIME. Write **T#2s** for two seconds or **T#1500ms** for one and a half. The letters after the number tell the editor which units you mean.'),
bench('Use the switch as the float. Choose the shortest half-second setting that ignores 1.2 seconds. Try a short closure and then hold the switch until H1 lights. Compare elapsed time with the dial.'),
q('Which setting gives the earliest warning here without reacting to a 1.2 second wave?','T#1500ms','T#1s','T#3s','At one and a half seconds a wave has already passed. Three seconds would miss the deadline.'),
q('What happens to the elapsed interval on release?','It returns to zero','It pauses','The contact closes','The next attempt needs a full interval.'),
q('Would a single scan from a P contact hold this coil long enough?','No, it gives only 10 ms here','Yes, P stays on','Yes, the delay remembers the pulse','The coil must stay powered throughout the wait.')
]),

// 5B1
lesson('5B1','','Find the dial on the screen','duration pins',[
read('The box has four pins','The on-delay block is called **TON**. Follow the wire into IN. That is the signal you used to put on A1. The dial setting goes into PT, the preset time.\n\nRead across the box. Q gives the decision that used to come from terminals 15 and 18. ET shows elapsed time. You can watch it climb during the wait.\n\nPlace TON with T or + Block. Leave room for two rows. Type T#1s into PT. For a timer called T1 a contact named **T1.Q** reads the result on a later rung.'),
chart('TON',[[3,{PT:1000},'The dial is already set. PT reads 1000 ms even with IN low.'],[5,{IN:true},'The first high sample starts the clock at zero. Watch ET climb.'],[5,{},'Look just short of one second. Q is still low.'],[4,{},'At one second Q rises and ET stops at PT.'],[3,{IN:false},'Let go. Q and ET return to zero together.']],100),
lab(panel,timed('TON','1s'),'Run and hold PB1 until H1 lights. Read ET on the box. Release PB1. Set PT to T#3s and try again.',true)
]),

// 5B2
lesson('5B2','5.1','Give K1 time to answer','TON feedbackSeal',[
predict('5.1.q1','PB1 is down for 0.6 seconds. At one second the operator presses again and holds until 2.5 seconds. When does H1 light?','The first attempt ends early. The second one starts from zero and earns the light at two seconds.'),
lab(panel,timed('TON','1s','P PB1'),'The fitter says the lamp never comes on. Hold PB1 for two seconds. Watch IN, then change the P contact so the timer can finish.',true),
read('Two ways to disagree','At the slurry pump, MOTOR comes on before AUX closes. On stopping, MOTOR goes off before AUX opens. Both delays are normal.\n\nDraw those two disagreements as parallel paths into one timer. If either lasts 300 ms, the operator needs to know. Leave the overload on its own direct path to the red lamp.'),
project('5.1','The slurry pump flashes red on every healthy stop. The crew have started ignoring the lamp. Give K1 time to move before calling for attention.',[
'Start with START and let Stop win. Hold through AUX so a supply dip breaks the hold.',
'Show AUX on LAMP_RUN.',
'Light LAMP_FAULT immediately on an overload trip.',
'Also light it if MOTOR and AUX disagree in either direction for 300 ms.',
'Keep the red lamp dark throughout a normal start and stop.'
],'Feed the two disagreement paths into IN. Use the timer’s Q contact alongside the overload test.',['Clean start and stop','K1 sticks','No pickup','Overload trip','Supply interruption']),
q('A two-second TON runs for 1.5 seconds, loses IN for one scan and runs for another 1.5 seconds. Does Q rise?','No','Yes, after another half second','Only on the low scan','One false sample clears ET. Neither attempt lasts two seconds.','5.1.q2'),
q('Which value belongs on PT for this pump?','T#300ms','T#300s','T#3s','Three tenths of a second is 300 milliseconds.'),
q('Why give two pumps different timer names?','Each needs its own start time','A contact can be read only once','They need different settings','Even identical settings need independent clocks.')
]),

// 5C1
lesson('5C1','','The fan you still hear outside','TON oven',[
read('The switch is off. Listen.','The drying room light goes out as you leave. You can still hear the extractor clearing the steam. It started with the light and stayed on after the light went out.\n\nChoose **TOF** for this off-delay. IN takes the light request. Q drives the fan immediately. PT sets the extra running time. Watch ET start when IN falls.'),
chart('TOF',[[3,{PT:1000},'Before the first request Q is low.'],[4,{IN:true},'The light comes on. Q rises in the same scan.'],[5,{IN:false},'Light off. The fan keeps running while ET climbs.'],[4,{IN:true},'Someone comes back. ET returns to zero and the fan keeps going.'],[10,{IN:false},'This departure starts a full new second.'],[4,{},'At one second Q falls.']],100),
lab(panel,timed('TOF','3s'),'Let PB1 stand for the light switch. Turn it off, wait two seconds and switch it back on. Watch ET. Turn it off again and let H1 go dark.')
]),

// 5C2
lesson('5C2','','Another tray arrives','TOF',[
lab(oven,ld('[FAN_START] {TOF PURGE PT=T#2s} (FAN)\n. .',[{name:'PURGE',type:'TOF'}]),'The fan is on a test lead today. Hold FAN_START for a second, release, then press again during the extra two seconds. Look for any interruption in FAN.'),
read('Where the stop request belongs','The test lead ignores Stop. Put STOP and OL after the timer and either can interrupt the fan immediately. Put them before the timer and a drop looks like a request to begin the delay.\n\nOn this cool bench the test operator wants Stop to interrupt immediately. Later you’ll give the hot oven its own cooling rule.'),
task(oven,'[FAN_START] [STOP] [OL] (FAN)',ld('[FAN_START] {TOF PURGE PT=T#2s} [STOP] [OL] (FAN)\n. .',[{name:'PURGE',type:'TOF'}]),'The oven is cold and the fitter is testing its extractor. She wants to hear the fan between short taps on the test button.',[
'Start FAN immediately on FAN_START.',
'Keep it on for two seconds after the last release.',
'Interrupt the output while Stop is pressed or OL is tripped.',
'Leave the heater off.'
],'Check the output permissions after Q.',[{name:'Two taps',steps:[{at:0,set:{FAN_START:true}},{at:100,expect:{FAN:true,HEATER:false},hold:3200},{at:300,set:{FAN_START:false}},{at:1500,set:{FAN_START:true}},{at:1700,set:{FAN_START:false}},{at:3800,expect:{FAN:false}}]},{name:'Stop during the delay',steps:[{at:0,set:{FAN_START:true}},{at:300,set:{FAN_START:false}},{at:500,set:{STOP:true}},{at:600,expect:{FAN:false}}]}]),
q('What starts ET on TOF?','A fall at IN','A rise at IN','Powering an idle panel','The extra time begins when the request ends.'),
q('Which block waits before starting a load?','TON','TOF','SR','TON needs a continuous request for the preset interval.'),
q('If Stop opens only the path after Q, what could happen on a quick release?','The fan could run for the time left','ET is cleared by Stop','PT becomes zero','The timer still has its own state. The hot oven will need a separate way to cancel a pending run.')
]),

// 5D1
lesson('5D1','','One dab of ink','TOF P',[
read('The stamp has to come back up','The printer needs 300 ms to mark the lid. A single scan gives a faint dot. Holding the stamp down for as long as a box covers the eye leaves a streak.\n\nChoose the pulse timer **TP**. A rise at IN starts Q straight away. PT sets the width of the pulse. ET measures progress through it. Once the stamp starts moving, even an early release lets it finish.'),
chart('TP',[[3,{PT:300},'The stamp is up. Read PT in milliseconds.'],[2,{IN:true},'The eye sees the lid. Q starts immediately.'],[2,{IN:false},'A gap in the rim lets light through. Q stays up.'],[2,{IN:true},'The beam breaks again during the pulse. The clock keeps its original start time.'],[4,{},'At 300 ms the stamp lifts even though the eye is still covered.'],[2,{IN:false},'A clear sample prepares the next rise.'],[2,{IN:true},'The next lid gets a new mark.']],50),
lab(panel,timed('TP','2s'),'Try a tap, two quick taps together and a long hold. Watch the time H1 stays lit in each case. Try another press after the lamp has gone out.')
]),

// 5D2
lesson('5D2','5.3','Steam after the last tray','TP TOF',[
q('A handle hole lets light through for 30 ms. Which block could keep a carton-present lamp steady through the gap?','TOF with a 50 ms delay','TON with a 50 ms delay','P on the eye','When the carton blocks the eye again the extra time is cancelled. Choose a delay shorter than the real gaps between cartons.','5.3.q1'),
predict('5.3.q2','A one-second TP feeds H1. Tap PB1 for 0.2 seconds, then hold it from two to four seconds. How long does each flash last?','The timer gives both presses one second. A held button cannot start a second pulse by itself.'),
read('Which clock belongs on the oven?','Hot trays keep giving off steam after the heater goes off. The useful five seconds start at the end of heating. Follow HEATER into an off-delay.\n\nKeep the normal fan request separate. If the overload trips, cancel permission to use the extra time. Otherwise a quick reset could start the fan again while the clock is still running.'),
project('5.3','The last tray is out and the operator presses Stop. Heat should go off immediately. The fan still has steam to clear.',[
'Let FAN_START hold a fan request and give STOP priority.',
'Allow heat only with that request and HEAT_SEL on. Show HEATER on LAMP_HEAT.',
'Keep the fan running for five seconds after heat ends, even if Stop ended it.',
'Stop a cold fan immediately if there has been no heat.',
'On overload, cancel the request and all cooling time so a reset alone cannot restart the fan.'
],'Give FAN two paths. Remember permission for cooling when HEATER runs and clear it on a trip.',['Stop after heating','Turn down the selector','Cold test','Trip during cooling']),
q('What goes wrong if FAN holds its own request during cooling?','The extra running time can hold the normal request on','The preset is lost','The clock changes into a pulse','Use a separate request bit so the fan can finish cooling without asking for more heat.')
]),

// 5D3
lesson('5D3','','Mark a lid with a handle hole','TP',[
lab(panel,timed('TOF','300ms'),'Use PB1 for the lid. Hold it down for a whole second. Would a stamp driven by this lamp leave a clean dot?'),
task(panel,timed('TOF','300ms'),timed('TP','300ms'),'The label printer sees a narrow hole near the front of each lid. The eye clears briefly and sees the same lid again within 100 ms.',[
'Use PB1 as the eye and H1 as the stamp.',
'Start a 300 ms mark when the lid arrives.',
'Ignore a second rise inside the mark and lift the stamp on time.',
'Accept another lid after a clear interval.'
],'Choose the timer whose end time depends only on the first rise.',[{name:'Gap, long hold, new lid',steps:[{at:0,set:{PB1:true}},{at:10,expect:{H1:true},hold:290},{at:50,set:{PB1:false}},{at:80,set:{PB1:true}},{at:310,expect:{H1:false},hold:600},{at:800,set:{PB1:false}},{at:1000,set:{PB1:true}},{at:1050,set:{PB1:false}},{at:1100,expect:{H1:true},hold:180},{at:1310,expect:{H1:false}}]}]),
q('What if the hole appears after the pulse has finished?','The next rise can make a second mark','TP remembers the lid forever','Q stays on until a reset','The timer knows the signal history. It cannot recognise a lid.'),
q('Which block could bridge a short hole before the stamp timer?','TOF','A Set coil alone','F_TRIG','Brief losses can disappear inside an off-delay.'),
q('How many 10 ms scans fit in this mark?','30','3','300','Divide the pulse width by the scan time.')
]),

// 5E1
lesson('5E1','','Start the second clock at the click','TON instance',[
read('One second to settle, two to read','At the inspection desk a tray has to sit still for one second before the reader comes on. Give the reader another two seconds before lighting the ready lamp.\n\nFeed the first timer’s Q into the next timer’s IN. That chain is called a cascade. Each clock owns its own elapsed time. Start both from the same button by mistake and the longer wait will finish a whole second early.'),
lab(panel,ld('[PB1] {TON SETTLE PT=T#1s} (H1)\n. .\n\n[SETTLE.Q] {TON READ_TRAY PT=T#2s} (H2)\n. .',[{name:'SETTLE',type:'TON'},{name:'READ_TRAY',type:'TON'}]),'Hold PB1. Watch H1 come up and check the elapsed time on the second clock at that instant. Let go before H2 lights and try again.'),
q('Where is the second timer at 1.5 seconds into a steady press?','Half a second into its wait','Already finished','Still at zero','It started one second after the first.'),
lab(panel,ld('[PB1] {TON A PT=T#1s} (H1)\n. .\n\n[PB1] {TON B PT=T#2s} (H2)\n. .',[{name:'A',type:'TON'},{name:'B',type:'TON'}]),'Repair the early ready lamp. Change one contact so H2 needs three continuous seconds from PB1.',true)
]),

// 5E2
lesson('5E2','','Give the pilot lamp a rhythm','cascade',[
lab(panel,ld('[PB1] [/DARK.Q] {TON BRIGHT PT=T#500ms}\n. . .\n\n[BRIGHT.Q] {TON DARK PT=T#500ms}\n. .\n\n[PB1] [/BRIGHT.Q] (H1)',[{name:'BRIGHT',type:'TON'},{name:'DARK',type:'TON'}]),'Hold PB1 and watch H1. Pause during a dark half and find the completed timer. Which contact sends both clocks back to zero?'),
read('Follow the last scan of the dark half','BRIGHT finishes first. Its Q opens the lamp path and starts DARK. Half a second later DARK finishes too.\n\nOn the next scan the slashed DARK.Q contact interrupts BRIGHT. That resets DARK in turn. The lamp comes back on. The extra scan explains why a stopwatch may show a little over a second for a complete cycle.\n\nPut the request at the start of the chain so every new warning begins with light.'),
lab(panel,ld('[PB1] [/DARK.Q] {TON BRIGHT PT=T#500ms}\n. . .\n\n[BRIGHT.Q] {TON DARK PT=T#500ms}\n. .\n\n[PB1] [/BRIGHT.Q] (H1)',[{name:'BRIGHT',type:'TON'},{name:'DARK',type:'TON'}]),'Make a short flash followed by a longer pause. Try 200 ms bright and 800 ms dark. Interrupt the dark part and start again.',true)
]),

// 5E3
lesson('5E3','','A warning before the oven fan starts','cascade oven',[
read('The electrician has borrowed H1','On this cold test stand the heater stays off. The electrician has put a temporary warning label over the heat lamp. Use it to warn the crew before the fan turns.\n\nKeep one clock for the length of the warning. Give the two halves of the flash a clock each. Decide which clocks must stop once the fan starts.'),
task(oven,'[FAN_START] [STOP] [OL] (FAN)\n[FAN] +.',ld('[FAN_START] [STOP] [OL] (REQ)\n[REQ] +.\n\n[REQ] {TON WAIT_FAN PT=T#3s} (FAN)\n. .\n\n[REQ] [/FAN] [/DARK.Q] {TON BRIGHT PT=T#500ms}\n. . . .\n\n[BRIGHT.Q] {TON DARK PT=T#500ms}\n. .\n\n[REQ] [/FAN] [/BRIGHT.Q] (LAMP_HEAT)',[{name:'REQ',type:'BOOL'},...['WAIT_FAN','BRIGHT','DARK'].map(name=>({name,type:'TON'}))]),'The fan on a cold oven test stand is hard to see from the desk. A temporary warning lamp is connected to LAMP_HEAT for this test.',[
'Remember a tap on FAN_START and wait three seconds before starting FAN.',
'Flash LAMP_HEAT during the wait, beginning with half a second on, then half a second off.',
'Keep the lamp off once FAN runs and leave HEATER off throughout.',
'Let STOP or a trip cancel everything. Give the next request a full warning.'
],'Use a local request for the entire cycle. Time the flashes only while the request is present and FAN is off.',[
{name:'A full warning',steps:[{at:0,set:{FAN_START:true}},{at:100,set:{FAN_START:false},expect:{HEATER:false},hold:3600},{at:100,expect:{FAN:false},hold:2890},...[true,false,true,false,true,false].map((v,i)=>({at:200+i*500,expect:{LAMP_HEAT:v}})),{at:3050,expect:{FAN:true,LAMP_HEAT:false},hold:500},{at:3700,set:{STOP:true}},{at:3800,expect:{FAN:false}}]},
{name:'Cancel and start again',steps:[{at:0,set:{FAN_START:true}},{at:100,set:{FAN_START:false}},{at:1200,set:{STOP:true}},{at:1300,set:{STOP:false},expect:{LAMP_HEAT:false}},{at:1500,set:{FAN_START:true}},{at:1600,set:{FAN_START:false},expect:{LAMP_HEAT:true}},{at:1700,expect:{FAN:false},hold:2750},{at:4600,expect:{FAN:true}},{at:4800,set:{OL:true}},{at:4900,set:{OL:false}},{at:5000,expect:{FAN:false,LAMP_HEAT:false},hold:3200}]}]),
q('Which timer keeps running through both halves of a flash?','The three-second timer','The bright timer','The dark timer','The warning interval spans the entire pattern.'),
q('What makes the first half bright?','A slashed test of the first timer’s Q','A high elapsed time','A retained lamp','At the start the first timer has yet to finish.'),
q('What must Stop erase during the wait?','The stored request','Only the lamp','Only the second half of the flash','With no request the clocks return to zero.')
]),

]
