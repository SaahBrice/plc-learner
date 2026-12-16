import {lazy,Suspense,useState} from 'react'
import {Markdown} from '../../lib/Markdown'
import {cue} from '../../lib/audio/sound'
const Equipment=lazy(()=>import('./Equipment'))

export function SafetyBench({body}:{body:string}){
 const [pressed,push]=useState(false)
 const [permit,enable]=useState(false)
 const [run,drive]=useState(false)
 return <section style={{maxWidth:960,margin:'auto',fontSize:18}}>
 <Markdown>{body}</Markdown>
 <div style={{display:'grid',gridTemplateColumns:'3fr 2fr',gap:22,alignItems:'center'}}>
 <Suspense fallback="Loading relay…"><Equipment device="safety" marked active={pressed} held={false} lit={permit} fallback={<p>S0 · {pressed?'Latched':'Released'} · KSR1</p>}/></Suspense>
 <div style={{display:'grid',gap:12}}>
 <button className="btn" onClick={()=>{push(!pressed);enable(false);drive(false);cue(pressed?'tick':'trip')}}>{pressed?'Release S0':'Press S0'}</button>
 <button className="btn ghost" disabled={pressed||permit} onClick={()=>{enable(true);cue('relay')}}>Reset</button>
 <button className="btn run" disabled={!permit||run} onClick={()=>{drive(true);cue('relay')}}>Start</button>
 <div role="status">CH 1 and CH 2 · {pressed?'Open':'Closed'}<br/>OUT · {permit?'Enabled':'Off'}<br/>K1 · {run?'In':'Out'}</div>
 </div></div></section>
}
