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

]
