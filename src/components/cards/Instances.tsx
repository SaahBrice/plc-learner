import {useState} from 'react'
import {cue} from '../../lib/audio/sound'
import {Markdown} from '../../lib/Markdown'
export function Instances({body,shared=false}:{body:string;shared?:boolean}){
 const [memory,save]=useState([false,false])
 const [same,share]=useState(shared)
 const [scan,count]=useState(0)
 const [inputs,set]=useState([false,false,false,false])
 const index=(station:number)=>same?0:station
 function step(){
   const next=memory.slice()
   for(let station=0;station<2;station++){
     if(inputs[2*station])next[index(station)]=true
     if(inputs[2*station+1])next[index(station)]=false
   }
   count(scan+1);save(next);cue('tick')
 }
 return <div className="record-demo">
 <Markdown>{body}</Markdown>
 <div className="records">
 <pre>{`typedef struct {
  bool waiting;
} Call;

void update(Call *p, bool ask, bool clear) {
  if (ask)   p->waiting = true;
  if (clear) p->waiting = false;
}

Call left = {0}, right = {0};`}</pre>
 <section className="route-panel">
 {['left','right'].map((name,i)=><div className="record" key={name}>
 <strong>{name}.waiting = {Number(memory[i])}</strong>
 <div>{['Call','Clear'].map((word,j)=>{
 const pin=i*2+j
 return <button key={word} aria-pressed={inputs[pin]} onClick={()=>set(inputs.map((v,k)=>k===pin?!v:v))}>{word} {i+1} · {Number(inputs[pin])}</button>
 })}</div>
 <code>update(&amp;{index(i)?'right':'left'}, {Number(inputs[2*i])}, {Number(inputs[2*i+1])})</code>
 </div>)}
 <label><input type="checkbox" checked={same} onChange={()=>share(!same)}/> Both calls use left</label>
 <button onClick={step}>Step · scan {scan+1}</button>
 <button onClick={()=>{count(0);set(inputs.map(()=>false));save([false,false])}}>Reset</button>
 </section></div></div>
}
