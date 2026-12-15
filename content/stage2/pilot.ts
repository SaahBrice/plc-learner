import type { Card, Lesson, Substage, Src } from '../types';
import { pilotRows, type Palette } from './pilotLedger';

const ld=(text:string,palette:Palette):Src=>({lang:'ladder',text,palette});
const read=(title:string,body:string):Card=>({type:'text',title,body});
const lab=(palette:Palette,text:string,signals:string,body:string,plant='panel',broken=false):Card=>({type:'program',plant,editable:true,show:signals.split(' '),src:ld(text,palette),body,broken});
function quiz(question:string,options:string[],answer:number,explain:string):Card {
return {type:'quiz',id:'',quiz:{kind:'mcq',question,options,answer,explain}}
}
function lesson(n:number,title:string,cards:Card[]):Lesson{
 const id=n===12?'s2.2.3':'s2.edit.'+n;
 let q=0
 for(const c of cards){
 if(c.type==='quiz')c.id=id+'.q'+(++q)
 if(c.type==='exercise')c.id=id+'.ex1'
 }
 return {id,title,concepts:pilotRows(n),cards}
}
const lessons:Lesson[]=[
lesson(1,'Put a switch in charge of a lamp',[
read('The label says S1',`There’s a green lamp above the packing table. When the packer turns S1, the driver at the far end of the aisle should see H1 come on.

On the door, you’d look for the little label under the switch. In the program that name is called a **tag**. Get one digit wrong and you’ll spend the afternoon turning the wrong switch.

Each space on the rung is a **cell**. Click the left cell and press **C** to place a contact. Type S1 in the tag box above the rung. In the next cell, press **O** to place a coil and give it the tag H1.

The letters on the toolbar work like the keys. To remove a part, click its cell and press **Delete**.`),
lab('cells','[S1] (H1)','S1 H1',`Try the finished rung. Choose **Run** and turn S1 on. Follow the green line to H1. Green shows where the test passed on the last scan.

Choose **Pause** and turn S1 off. The lamp stays on until you click **Step** for one scan. **Reset** puts both the panel and the PLC back at the start. Your edits stay.`),
quiz('You turn S1 and nothing happens. S2 lights the right lamp. Which tag would you check first?',['The coil’s tag','The contact’s tag','The name under H1'],1,'H1 can already light. The clue is which switch makes it light. Click the contact and see whether it reads S2.'),
lab('cells','[S2] (H1)','S1 S2 H1',`The packer is still reaching for S2. Click the contact, delete it and put S1 in its place. Try both switches with the program running.

Now replace the coil yourself. Can you get H1 to follow S1 again?`)
]),
lesson(2,'Give the second table a button',[
read('Would a gap pass the call?',`A second table has arrived. Both packers need to call the driver, and you’ll want some space on the rung to try out their buttons.

**+ Col** adds a column at the right. **− Col** takes the last one off again once it’s empty. If you leave a blank cell between the switch and the lamp, you’ve left a gap.

Select the gap and press **W**. That short piece of wire carries the result across the cell. It asks nothing of the packer. You can replace it with a contact when the button arrives.`),
lab('paths','[S3] [PB1] (H1)','S3 PB1 PB2 H1',`Click PB1 and choose **+ Row**. In the cell below PB1, put a contact called PB2. Press **B** to join its left edge to the row above. Press **E** to join the right edge. Press either key again to remove that join. **− Row** removes an empty row.

Turn S3 on and run it. Click the PB2 label below the panel to keep the button down. Click again to let go.`),
quiz('PB2 has a line up to PB1 on its left. Its right side ends in space. Which key connects that side to the lamp path?',['B','W','E'],2,'With PB2 selected, E takes the result back up to the wire feeding H1. W would replace the button with wire.'),
lab('paths','[S3] --- (H1)','S3 PB1 PB2 H1',`Turn S3 on. The driver sees a call before either packer has touched a button. Can you see why?

Replace the wire with PB1. Build the lower path for PB2 and try each button alone. With S3 on and both fingers off, H1 should be dark.`)
]),

// next lesson
]
export const pilot:Substage[]=[
 ['1A','Work the editor','Give two packers a way to call the same driver.',0,3],
 ['1B','Follow a path','Watch the PLC take a reading and follow both ways to the lamp.',3,5],
 ['1C','What a contact asks','Find out what the panel can tell you about a broken lead.',5,8],
 ['1D','Who writes last','Trace a scan through several rungs and repair a pump starter.',8,12],
].map(([label,title,desc,start,end])=>({id:'s2.edit'+label,module:'Module 1 · Ladder editor and first rungs',label:String(label),title:String(title),desc:String(desc),lessons:lessons.slice(Number(start),Number(end))})).filter(s=>s.lessons.length)
