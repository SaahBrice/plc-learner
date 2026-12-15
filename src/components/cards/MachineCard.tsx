import {useEffect,useState} from 'react'
import {PLANTS} from '../../../plants'
import {Markdown} from '../../lib/Markdown'
import {PlantView} from '../plant/PlantView'
import './route.css'

/** Inspection before the first program. The contactors have no PLC command yet. */
export function MachineCard({plant,body}:{plant:string;body:string}){
 const [model]=useState(()=>PLANTS[plant].create())
 const [,refresh]=useState(0)
 useEffect(()=>{
 const tick=setInterval(()=>model.step(20),20)
 return ()=>clearInterval(tick)
 },[model])
 return <section className="inspect-machine">
 <Markdown>{body}</Markdown>
 <PlantView inspection plant={model} onOperate={(tag,v)=>{model.operate(tag,v);model.step(10);refresh(x=>x+1)}}/>
 </section>
}
