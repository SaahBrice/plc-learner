import {lazy,Suspense,useState,useEffect} from 'react'
import {cue,machineVoice,useAudible} from '../../lib/audio/sound'
import {Markdown} from '../../lib/Markdown'
import type {FieldCard,Model} from '../../../content/stage1/field'
import './field.css'
const Equipment=lazy(()=>import('./Equipment'))
const green='#00795e',ink='#21384a',hot='#be4528'
function Wire({d,on=false}:{d:string;on?:boolean}){
return <><path d={d} fill="none" stroke={on?green:ink} strokeWidth="4"/>{on&&<path d={d} fill="none" stroke="#9af7cd" strokeWidth="3" strokeDasharray="9 9" className="bench-flow"/>}</>
}
function Protection({v,mode}:{v:number;mode:number}){
const open=v===2,trip=v===1,run=!open&&!trip
return <>
<text x="34" y="34">{mode===1?'Breaker':'Q1 · breaker'}</text>
<text x="273" y="34">{mode===1?'Thermal strip':'F2 · overload'}</text>
<Wire d="M92 54V94 M92 158V208H286V168" on={run}/>
<path d="M92 158V94" stroke={run?green:ink} strokeWidth="7" className="part-slide" style={{transformOrigin:'92px 158px',transform:open?'rotate(-38deg)':''}}/>
<path d="M67 70l12 12m0 -12L67 82M115 112h25v32h-25" stroke={ink} fill="none" strokeWidth="3"/>
<path d="M286 170V78" stroke={trip?hot:'#ab7549'} strokeWidth="18" className="part-slide" style={{transformOrigin:'286px 170px',transform:trip?'rotate(21deg)':''}}/>
<path d="M286 170V78" stroke="#d7d9de" strokeWidth="7" className="part-slide" style={{transformOrigin:'286px 170px',transform:trip?'rotate(21deg)':''}}/>
<path d="M315 88H435V256" fill="none" stroke={ink} strokeDasharray="6 5" strokeWidth="3"/>
<text x="352" y="73">Trip latch</text>
<text x="25" y="244">{open?'Open':'Closed'}</text>
<text x="245" y="244" fill={trip?hot:ink}>{trip?'Hot · tripped':'Cool'}</text>
{mode>1&&<>
<Wire d="M28 326H132 M201 326H285 M370 326H502" on={!trip}/>
<path d="M132 326L212 310M201 326V301" fill="none" stroke={ink} strokeWidth="4"/>
<Wire d="M132 326H201" on={!trip}/>
<rect x="285" y="304" width="85" height="44" stroke={ink} fill={!trip?'#b8f1d8':'white'} strokeWidth="3"/>
<text x="309" y="333">K2</text><text x="19" y="302">24 V</text><text x="471" y="303">0 V</text><text x="113" y="293">95</text><text x="193" y="293">96</text>
</>}
<text x="25" y="392">{mode===1?'One pole shown':(trip?'95–96 open · coil off':open?'Coil on · main feed lost':'Coil on · main feed present')}</text>
</>}
function picture(card:FieldCard,v:number,change:(i:number)=>void){
const {scene,mode}=card
return <Protection v={v} mode={mode}/>
}
export function Field({card,onPass}:{card:FieldCard;onPass:(sol:boolean)=>void}){
const [v,set]=useState(0),[past,record]=useState<number[]>([]),[hint,reveal]=useState(false),[playing,play]=useState(false)
const {goal,scene,controls,mode}=card
const done=!!goal&&past.length===goal.length
const audible=useAudible()
useEffect(()=>{if(!audible||scene!=='drive'||v!==1)return;const voice=machineVoice('motor');voice.update(.83,.62);return ()=>voice.stop()},[audible,v,scene])
function change(i:number){
play(false);set(i);cue(scene==='protection'&&i?'trip':scene==='valve'?'valve':'tick')
if(goal&&!done){
const next=[...past,i]
if(i===goal[past.length]){record(next);if(next.length===goal.length){cue('correct');onPass(hint)}}
else record(i===goal[0]?[i]:[])
}}
useEffect(()=>{if(!playing)return;const timer=setInterval(()=>set(n=>(n+1)%controls.length),1800);return()=>clearInterval(timer)},[playing,controls])
const model=['protection','drive','valve','rack','switches','eyes','level'].includes(scene)
return <section className="bench field"><h2>{card.title}</h2><div className="bench-layout"><div>
{model&&mode===0?<Suspense fallback="Loading model"><Equipment device={scene as Model} marked={false} active={scene==='protection'?v===2:v===1} lit={!!v} held={false}/></Suspense>:<svg viewBox="0 0 530 416" aria-label={card.title}>{picture(card,v,change)}</svg>}
<div className="bench-row">{controls.map((name,i)=><button key={i} aria-pressed={i===v} onClick={()=>change(i)}>{name}</button>)}{!goal&&controls.length>1&&<button onClick={()=>play(!playing)}>{playing?'Pause':'Play'}</button>}</div>
</div><div><Markdown>{card.body}</Markdown>
{goal&&<><div className="state" role="status">{done?'Test passed':past.length?'Step '+past.length+' of '+goal.length+' complete':'Start the test · '+goal.length+' steps'}</div><div className="bench-row"><button onClick={()=>reveal(true)}>See solution</button></div>{hint&&<Markdown>{card.solution!}</Markdown>}</>}
</div></div></section>
}
