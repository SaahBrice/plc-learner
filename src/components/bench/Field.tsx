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
function Drive({v,mode,valve}:{v:number;mode:number;valve:boolean}){
 const on=v===1
 if(valve)return <>
 <text x="22" y="46">Spring</text><text x="22" y="138">Coil</text>
 <path d="M108 42H258L240 55L280 68L240 81L276 94L260 110" stroke={ink} strokeWidth="4" fill="none"/>
 <path d="M23 265H254V226H504" stroke="#607480" strokeWidth="54" fill="none"/>
 <path d="M23 265H254V226H504" stroke="#a1d9fa" strokeWidth="38" fill="none"/>
 {on&&<Wire d="M23 265H254V226H504" on/>}
 {[178,302].map(x=><rect key={x} x={x} y="105" width="44" height="90" rx="8" fill={on?hot:'#995933'}/>)}
 <g className="part-slide" style={{transform:on?'translateY(-46px)':''}}><rect x="235" y="105" width="51" height="137" fill="#778795"/><rect x="228" y="237" width="64" height="13" fill={ink}/></g>
 <text x="352" y="178">Plunger</text><text x="282" y="298">Seat</text>
 {mode>1&&<><Wire d="M28 360H220M304 360H498" on={on}/><rect x="220" y="334" width="84" height="52" stroke={ink} fill="white" strokeWidth="3"/><path d="M220 386L304 334" stroke={ink} strokeWidth="3"/><text x="23" y="350">24 V</text><text x="185" y="348">1</text><text x="315" y="348">2</text><text x="462" y="350">0 V</text><text x="187" y="408">Y1 · {on?'open':'shut'}</text></>}
 </>
 return <>
 <text x="57" y="43">Motor</text><text x="370" y="43">Pump</text>
 <path d="M403 160V80H520" fill="none" stroke="#a1d9fa" strokeWidth="34"/>
 {on&&<Wire d="M403 160V80H520" on/>}
 <path d="M126 176H409" stroke="#698293" strokeWidth="22"/>
 <rect x="237" y="149" width="54" height="54" rx="9" fill="#c3853a"/>
 {[126,402].map((x,i)=><g key={x} transform={'translate('+x+' 176)'}><circle r="92" stroke={i?'#286488':'#a7592c'} strokeWidth="18" fill="#dbe7ee"/><g>{on&&<animateTransform attributeName="transform" type="rotate" from="0" to="360" dur="1.5s" repeatCount="indefinite"/>}
 {Array.from({length:i?6:2},(_,j)=><path key={j} d={i?'M0 0Q52 -11 60 45':'M0 0H63'} stroke={i?ink:j?hot:green} strokeWidth="19" fill="none" transform={'rotate('+j*(i?60:180)+')'}/>)}</g></g>)}
 <text x="80" y="306">Rotor</text><text x="338" y="306">Impeller</text>
 {mode>1&&<><text x="22" y="372">K2 · T1 T2 T3</text><Wire d="M180 349H298 M180 365H298 M180 381H298" on={on}/><circle cx="337" cy="365" r="39" stroke={ink} fill="none" strokeWidth="3"/><text x="315" y="372">M 3~</text><text x="399" y="372">M1</text></>}
 </>
}
function picture(card:FieldCard,v:number,change:(i:number)=>void){
const {scene,mode}=card
if(scene==='drive'||scene==='valve')return <Drive v={v} mode={mode} valve={scene==='valve'}/>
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
