import {useState} from 'react'
import {Meter} from './Instruments'
import {Markdown} from '../../lib/Markdown'

export function MeterDesk({mode,body}:{mode:'volts'|'parallel'|'repair';body:string}){
 const voltage=mode==='volts'
 const [open,toggle]=useState(false)
 const [parallel,branch]=useState(mode==='parallel')
 const [red,moveRed]=useState(0)
 const [black,moveBlack]=useState(3)
 const [fixed,repair]=useState(false)
 const fault=mode==='repair'&&!fixed
 // Four nodes in order. With the supply removed the only alternate path
 // is the shunt across B–C. In voltage mode D is the supply return.
 const live=[24,24,open?0:24,0]
 const points=voltage?['L+','11','12','M']:['A','B','C','D']
 const spans=[true,parallel||(!open&&!fault),true]
 const connected=spans.slice(Math.min(red,black),Math.max(red,black)).every(Boolean)
 return <section style={{maxWidth:1060,margin:'auto',fontSize:18}}>
 <Markdown>{body}</Markdown>
 <div style={{display:'grid',gridTemplateColumns:'54% 46%',alignItems:'center'}}>
 <Meter upper connected={!voltage&&connected} desk={{red,black,points,volts:voltage?live[red]-live[black]:undefined}}/>
 <div style={{display:'grid',gap:13}}>
 <strong>{voltage?'24 V DC · Stop path':'Continuity · Isolated training board'}</strong>
 <svg viewBox="0 0 440 120">
 <g stroke="#284361" strokeWidth="3" fill="none">
 <path d="M37 70H157 M277 70H397"/>
 <path d={open?'M157 70L267 26':'M157 70H277'}/>
 {parallel&&<path d="M157 70V14H277V70"/>}
 {voltage&&<rect x="310" y="52" width="56" height="36" fill="white"/>}
 </g>
 {voltage&&<text x="326" y="76" fontSize="18">IN</text>}
 {points.map((p,i)=><g key={p}><circle cx={37+i*120} cy="70" r="7" fill="#284361"/><text x={37+i*120} y="107" textAnchor="middle" fontSize="19">{p}</text></g>)}
 </svg>
 {([['Black',black,moveBlack],['Red',red,moveRed]] as const).map(([label,chosen,move])=><div key={label} style={{display:'grid',gridTemplateColumns:'70px repeat(4,1fr)',alignItems:'center',gap:5}}>
 <strong>{label}</strong>
 {points.map((p,i)=><button key={p} aria-pressed={i===chosen} className={chosen===i?'btn run':'btn ghost'} onClick={()=>move(i)}>{p}</button>)}
 </div>)}
 {mode!=='repair'&&<button className="btn" onClick={()=>toggle(!open)}>{open?'Close':'Open'} {voltage?'11–12':'B–C'}</button>}
 {mode==='parallel'&&<button className="btn ghost" onClick={()=>branch(!parallel)}>{parallel?'Remove':'Restore'} parallel path</button>}
 {mode==='repair'&&<button className="btn" disabled={fixed||Math.abs(red-black)!==1} onClick={()=>{if(!connected)repair(true)}}>{fixed?'Link restored · Test A to D':'Replace selected link'}</button>}
 </div></div></section>
}
