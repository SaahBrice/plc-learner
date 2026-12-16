import {lazy,Suspense,useEffect,useRef,useState} from 'react'
import {Markdown} from '../../lib/Markdown'
import {cue} from '../../lib/audio/sound'
import './bench.css'
const Equipment=lazy(()=>import('./Equipment'))

export function TimerBench({body}:{body:string}){
 const [seconds,dial]=useState(2)
 const [start,power]=useState<number|null>(null)
 const [elapsed,time]=useState(0)
 const on=start!==null
 const closed=on&&elapsed>=seconds
 const last=useRef(false)
 useEffect(()=>{
   if(start===null||closed)return
   const tick=setInterval(()=>time(Math.min(seconds,(performance.now()-start)/1000)),25)
   return ()=>clearInterval(tick)
 },[start,seconds,closed])
 useEffect(()=>{
   if(last.current!==closed)cue('relay')
   last.current=closed
 },[closed])
 const colour=closed?'#00865c':'#495967'
 return <section style={{maxWidth:1040,margin:'auto',fontSize:18}}>
 <Markdown>{body}</Markdown>
 <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:24,alignItems:'center'}}>
 <Suspense fallback="Loading relay…"><Equipment device="timer" marked active={on} lit={closed} held={false} seconds={seconds}
 fallback={<div>KT1 · On delay · Dial {seconds} s · A1 / A2 · Contact 15–18</div>}/></Suspense>
 <div style={{display:'grid',gap:12}}>
 <svg viewBox="0 0 450 227" aria-label="24 volt relay circuit with a delayed normally open contact and a pilot lamp">
 <g stroke="#354658" strokeWidth="3" fill="none">
 <path d="M56 18H430M56 213H430"/>
 <path stroke={on?'#00865c':undefined} d="M130 18V36M130 63V85M130 145V213"/>
 <path d="M130 63L114 35" stroke={on?"#00865c":undefined}/>
 <rect x="101" y="85" width="58" height="60" fill={on?'#b8ecde':'white'}/>
 <path d="M101 98h58M101 85l13 13 13-13 13 13 13-13"/>
 <path d="M160 114H312" strokeDasharray="6 6"/>
 <path stroke={colour} d="M322 18V73M322 132L295 69M322 132V151M322 193V213"/>
 <circle cx="322" cy="172" r="21" fill={closed?'#ffcd52':'white'}/>
 <path d="M307 157l30 30m0-30l-30 30"/>
 </g>
 <g fill="#203044" fontSize="18">
 <text x="0" y="24">24 V</text><text x="8" y="218">0 V</text>
 <text x="45" y="121">KT1</text><text x="88" y="74">A1</text><text x="88" y="169">A2</text>
 <text x="335" y="73">15</text><text x="335" y="137">18</text><text x="358" y="179">H1</text>
 <text x="180" y="102">On delay</text>
 </g></svg>
 <label>Dial · {seconds} s <input type="range" min="1" max="5" step=".5" value={seconds} disabled={on} onChange={e=>dial(Number(e.target.value))}/></label>
 <div>Elapsed · {elapsed.toFixed(2)} s <progress value={elapsed} max={seconds}/></div>
 <strong style={{color:colour}}>15–18 · {closed?'Closed · H1 lit':'Open · H1 dark'}</strong>
 <button className="btn run" aria-pressed={on} onClick={()=>{time(0);power(on?null:performance.now())}}>{on?'Release KT1':'Energise KT1'}</button>
 </div></div></section>
}
