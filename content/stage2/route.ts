import cases from './cases.json'
import type {Exercise,Quiz} from '../types'
import type {Card,Lesson,Src,Substage} from '../types';
import type {DiagramDef} from '../../engine/schematic';
import type {Scenario} from '../../engine/scenario';
import groups from './groups.json';
import {firstUse} from './routeLedger';

export const read=(title:string,body:string):Card=>({type:'text',title,body});
export const machine=(plant:string,body:string):Card=>({type:'machine',plant,body});
export const sheet=(diagram:DiagramDef,body:string,sheets?:string[],faults=false):Card=>({type:'schematic',body,diagram,sheets,faults});
export const q=(question:string,correct:string,b:string,c:string,explain:string,id=''):Card=>{
 const answer=question.length%3,options=[b,c];options.splice(answer,0,correct);
 return {type:'quiz',id,quiz:{kind:'mcq',question,options,answer,explain}}
}
export const pick=(diagram:DiagramDef,question:string,answer:string,explain:string,id='',extra:Partial<Extract<Extract<Card,{type:'quiz'}>['quiz'],{kind:'pick'}>>={}):Card=>({type:'quiz',id,quiz:{kind:'pick',diagram,question,answer:answer.split(' '),explain,...extra}})
export const fill=(question:string,template:string,answers:string[],explain:string,id=''):Card=>({type:'quiz',id,quiz:{kind:'fill',question,template,answers,explain}})
export const order=(question:string,lines:string[],explain:string,id=''):Card=>({type:'quiz',id,quiz:{kind:'order',question,lines,explain}})
export const ld=(text:string,vars:import('../../engine/types').VarDecl[]=[]):Extract<Src,{lang:'ladder'}>=>({lang:'ladder',text,vars})
export const lab=(plant:string,src:string|Src,body:string,editable=false, fault=false):Card=>({type:'program',plant,src:typeof src==='string'?ld(src):src,body,editable,faults:fault})
export function task(plant:string,start:string|Src,end:string|Src,intro:string,lines:string[],hint:string,scenarios:Scenario[],id=''):Card{
return {type:'exercise',id,exercise:{plant,starter:typeof start==='string'?ld(start):start,solution:typeof end==='string'?ld(end):end,task:intro+'\n\n'+lines.map(t=>'- '+t).join('\n'),hint,scenarios}}
}
export function trace(text:string,steps:[Record<string,boolean>,string,string][]):Card{
return {type:'animation',speedMs:5600,anim:{kind:'ladder',src:{text},steps:steps.map(([set,note,calc])=>({set,note,calc}))}}
}
export type Unit=Lesson & {key:string}
export function lesson(key:string,anchor:string,title:string,needs:string,cards:Card[],teachAt=0):Unit{
 const id=anchor?'s2.'+anchor:'s2.ld.'+key;
 const fresh=(firstUse[key]??'').split(' ').filter(Boolean);
 let question=0
 const tools=Object.entries(firstUse).filter(([at])=>at.localeCompare(key,'en',{numeric:true})<=0).flatMap(([,s])=>s.split(' '))
 for(const c of cards){
 const codes=c.type==='exercise'?[c.exercise.starter,c.exercise.solution]:c.type==='program'?[c.src]:[]
 for(const src of codes)if(src.lang==='ladder'&&!src.palette)src.palette=tools
 }
 for(const c of cards)if(c.type==='quiz'||c.type==='exercise'){
 const suffix=c.type==='exercise'?'task':'check'+(++question)
 c.id=c.id?'s2.'+c.id:id+'.'+suffix
 }
 return {key,id,title,cards,concepts:cards.map((_,i)=>({introduces:i===teachAt?fresh:[],needs:[...needs.split(' ').filter(Boolean),...(i>teachAt?fresh:[])]}))}
}
export function groupLessons(units:Unit[]):Substage[]{
 return Object.entries(groups).flatMap(([label,[name,title,desc]])=>{
 const lessons=units.filter(l=>l.key.slice(0,-1)===label)
 return lessons.length?[{module:'Module '+label.slice(0,-1)+' · '+name,label,title,desc:desc+'.',id:'s2.ld.'+label,lessons}]:[]
 })
}

// Keep the original program, timing and test vectors separate from the new lesson copy.
export function project(anchor:string,intro:string,lines:string[],hint:string,names:string[],edit?:(e:Exercise)=>void):Card {
 const id=anchor+'.ex1'
 const exercise:Exercise={task:"",hint:"",...structuredClone(cases[id as keyof typeof cases]) as Omit<Exercise,"task"|"hint">}
 exercise.task=intro+'\n\n'+lines.map(t=>'- '+t).join('\n')
 exercise.hint=hint
 exercise.scenarios.forEach((s,i)=>{s.name=names[i]??s.name})
 edit?.(exercise)
 return {type:'exercise',id,exercise}
}
export function predict(id:string,question:string,explain:string):Card{
 const quiz=structuredClone(cases[id as keyof typeof cases]) as Quiz
 return {type:'quiz',id,quiz:{...quiz,question,explain}}
}
