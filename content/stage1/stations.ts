import type { Lesson,Card } from '../types';
import type {Device,StationCard} from '../station';
import { ledger } from './ledger';

function lesson(n:4|5|6|7|8,title:string,device:Device,parts:[string,string][],quizzes:[string,string[],number,string][],task:string):Lesson{
 const id=`s1.bench.${n}` as const;
 function view(i:number,page:StationCard['page']):Card{return {type:'station',device,page,title:parts[i][0],body:parts[i][1]}}
 function quiz(i:number):Card{const [question,options,answer,explain]=quizzes[i];return {type:'quiz',id:id+'.q'+(i+1),quiz:{kind:'mcq',question,options,answer,explain}}}
 return {id,title,concepts:ledger[id],cards:[view(0,'product'),view(1,'section'),quiz(0),view(2,'drawing'),quiz(1),{type:'station',page:'challenge',device,body:task}]};
}
export const stations:Lesson[]=[
lesson(4,'A call that stays on','panel',[
['Leave the handle where you want it',`The packer is carrying a stack of trays. It’s awkward to keep a finger on a button until someone answers. Try the black handle on the left instead.

Turn it to 1 and take your hand away. It stays there. That’s a **selector switch**. The little amber light beside it is a **pilot lamp**.

Turn back to 0. What could you tell about the circuit just by watching that lamp?`],
['A high spot on the shaft',`The handle turns an off-centre piece called a **cam**. Watch its long side come round. It pushes the white rod far enough to close the contact.

A small catch holds the handle in position. While the contact stays closed, the lamp’s LED has a path for current. The amber lens spreads its light across the face.`],
['Keep the old button too',`Find S3 on the drawing. That’s the selector. H1 is the lamp. X1 and X2 are the two connections on its back.

With S3 at 0, press S1. Follow the moving marks past the open selector. Turn S3 to 1, then release S1.

Try the series connection. What job does S3 do now?`]
],[
['What keeps the lamp lit when you let go of the handle?',['The handle stays turned and the cam holds the contact closed.','The lamp remembers the last press.','The contact springs open.'],0,'The handle holds its position mechanically. The lamp follows the current.'],
['S3 is at 0. S1 can still light H1. Which route did you just prove works?',['A route through both switches in series','A route through S1 that bypasses S3','Only the route through S3'],1,'The open selector rules out any route that must pass through it.']
],`A packer needs a short call from push button S1 and a steady call from selector S3. Connect the 24 V pilot lamp H1 so either control can light it independently. With both off it must go dark.`),
];
