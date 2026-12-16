import {STDLIB,type FbInstance} from '../../engine/stdlib'
import type {Card,TimingSignal} from '../types'

// Evaluate the same library used by the learner's ladder. A frame changes
// inputs at its start and leaves them in place until the next scan.
export function chart(type:string,frames:[number,Record<string,number|boolean>,string][],scanMs=10):Card {
 const def=STDLIB[type]
 const pins=[...def.inputs,...def.outputs]
 const state:FbInstance={__type:type}
 const signals:TimingSignal[]=pins.map(p=>{
 state[p.name]=p.type==='BOOL'?false:0
 return {name:p.name,type:p.type as TimingSignal['type'],points:[]}
 })
 let time=0
 const steps=frames.map(([length,changes,note],i)=>{
 for(const name in changes)if(!def.inputs.some(p=>p.name===name))throw Error(type+' unknown input '+name)
 Object.assign(state,changes)
 const start=time
 for(let n=0;n<length;n++){
 def.exec(state,time)
 for(const lane of signals){
 const v=state[lane.name] as number|boolean
 if(lane.points.at(-1)?.[1]!==v)lane.points.push([time,v])
 }
 time+=scanMs
 }
 return {upTo:time-1,mark:{at:start,label:type},note,calc:type+' · '+def.outputs.map(p=>p.name+' = '+(p.type==='BOOL'?Number(state[p.name]):state[p.name])+(p.type==='TIME'?' ms':'')).join('   ')}
 })
 return {type:'animation',speedMs:5600,anim:{kind:'timing',duration:time,signals,steps}}
}
