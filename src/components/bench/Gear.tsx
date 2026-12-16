import {lazy,Suspense,useState} from 'react'
import {Markdown} from '../../lib/Markdown'
import {cue} from '../../lib/audio/sound'
const Equipment=lazy(()=>import('./Equipment'))

export function Gear({body,variant}:{body:string;variant:'pair'|'changeover'}){
 const [step,select]=useState(0)
 const [blocked,block]=useState(false)
 const pair=variant==='pair'
 const names=pair?['Release both','K1 · Open','K2 · Close']:['Off','Star','Open interval','Delta']
 function move(i:number){
   const refused=pair&&step!==0&&i!==0&&i!==step
   block(refused)
   if(!refused&&step!==i){select(i);cue('relay')}
 }
 const status=pair?['Both released','K1 in · K2 blocked','K2 in · K1 blocked']:['All released','K1 and K2 in','K1 alone','K1 and K3 in']
 return <section style={{maxWidth:960,margin:'auto',fontSize:18}}>
 <Markdown>{body}</Markdown>
 <div style={{display:'grid',gridTemplateColumns:'3fr 2fr',gap:22,alignItems:'center'}}>
 <Suspense fallback="Loading contactors…"><Equipment device={variant} marked active={pair?step===1:step!==0} held={pair?step===2:step===3} lit={!pair&&step===2} fallback={<p>{status[step]}</p>}/></Suspense>
 <div style={{display:'grid',gap:12}}>
 {names.map((name,i)=><button key={i} className={step===i?'btn run':'btn ghost'} aria-pressed={i===step} disabled={!pair&&i!==0&&i!==step+1} onClick={()=>move(i)}>{name}</button>)}
 <strong aria-live="polite">{status[step]}{blocked?' · The link stops the second armature.':''}</strong>
 {!pair&&<svg viewBox="0 0 310 152" aria-label="Motor terminal board">
 <rect x="3" y="3" width="304" height="146" rx="8" fill="#343a40"/>
 {['U1','V1','W1','W2','U2','V2'].map((name,i)=>{
 const x=55+100*(i%3),y=i<3?48:105
 return <g key={name}>
 <text x={x} y={i<3?26:140} fill="white" textAnchor="middle" fontSize="18">{name}</text>
 <path d={'M'+x+' '+y+'h-50'} stroke={(i<3?step:step===1||step===3)?'#47dfb3':'#9aadaf'} strokeWidth="5"/>
 <circle cx={x} cy={y} r="15" fill="#dda95b"/><circle cx={x} cy={y} r="9" fill="#dedede" stroke="#262626"/><path d={'M'+(x-6)+' '+y+'h12'} stroke="#222" strokeWidth="3"/>
 </g>
 })}
 </svg>}
 </div></div></section>
}
