import {parseLadderText} from '../engine/ladder/model'
import {STDLIB} from '../engine/stdlib'
import {PLANTS} from '../plants'
import type {Unit} from '../content/stage2/route'
import {firstUse} from '../content/stage2/routeLedger'
import type {Card,Lesson} from '../content/types'
import saved from './stage2Ids.json'

const words:Record<string,RegExp>={
 paths:/current path/i,mirror:/contact mirror/i,crossReference:/cross-reference/i,
 weld:/welded/i, fanFeedback:/FAN_AUX/,set:/set coil/i,resetCoil:/reset coil/i, instance:/function block/i,
 retain:/\bRETAIN\b/,P:/rising.edge contact/i,N:/falling.edge contact/i,
 duration:/T#\d/i,mirrorContact:/mirror contact/i,starDelta:/star.delta/i,
 safetyRelay:/safety relay/i,meterProbes:/voltmeter/i,
}
const sources=(c:Card)=>c.type==='exercise'?[c.exercise.starter,c.exercise.solution]:c.type==='program'?[c.src]:c.type==='quiz'&&'src'in c.quiz?[c.quiz.src]:c.type==='animation'&&c.anim.kind==='ladder'?[{...c.anim.src,lang:'ladder' as const}]:[]
type Fail=(where:string,msg:string)=>void
export function checkRoute(units:Unit[],base:Set<string>,fail:Fail){
 const known=new Set(base), charts=new Set<string>()
 for(const l of units){
 const planned=firstUse[l.key]?.split(' ')??[]
 if(!l.concepts||l.cards.length!==l.concepts.length||planned.join()!==l.concepts.flatMap(c=>c.introduces).join())fail(l.id,'check lesson ledger')
 for(const [index,c] of l.cards.entries()){
 const where=l.id+' card '+(index+1)
 const {needs=[],introduces=[]}=l.concepts?.[index]??{}
 for(const n of needs)if(!known.has(n))fail(where,'missing prerequisite '+n)
 for(const n of introduces){
 if(c.type==='quiz'||c.type==='exercise'||known.has(n))fail(where,'invalid introduction '+n)
 known.add(n)
 }
 const uses=new Set<string>()
 const text=JSON.stringify(c,(key,val)=>['diagram','pattern','id','type','kind','palette'].includes(key)?undefined:val)
 for(const [name,re] of Object.entries(words))if(re.test(text))uses.add(name)
 if(c.type==='machine'&&!PLANTS[c.plant])fail(where,'unknown plant')
 if(c.type==='schematic'||c.type==='quiz'&&c.quiz.kind==='pick'||c.type==='animation'&&c.anim.kind==='schematic')uses.add('sheets')
 if(c.type==='quiz'&&c.quiz.kind==='pick'&&c.quiz.meter)uses.add('meterProbes')
 for(const [block,def] of Object.entries(STDLIB)){
 if(!new RegExp('\\b'+block+'\\b').test(text))continue
 uses.add(block)
 if(c.type==='animation'&&c.anim.kind==='timing'&&c.anim.steps.length>=2){
 const names=c.anim.signals.map(s=>s.name.split('.').at(-1))
 for(const pin of [...def.inputs,...def.outputs])if(!names.includes(pin.name))fail(where,'missing timing lane '+pin.name)
 charts.add(block)
 }
 }
 for(const src of sources(c)){
 if(!src||src.lang!=='ladder')continue
 for(const r of parseLadderText(src.text)){
 for(const cell of Object.values(r.cells)){
 if(cell.t==='contact'&&['P','N'].includes(cell.kind))uses.add(cell.kind)
 if(cell.t==='coil'&&cell.kind!=='normal')uses.add(cell.kind==='reset'?'resetCoil':cell.kind)
 if(cell.t==='op')uses.add('arithmetic')
 if(cell.t==='cmp')uses.add('comparison')
 if(cell.t==='fb'){
 uses.add(cell.fbType)
 if(!charts.has(cell.fbType))fail(where,'missing timing chart before '+cell.fbType)
 }
 }
 }
 }
 for(const use of uses)if(!known.has(use))fail(where,'untaught '+use)
 if(c.type==='exercise'){
 const [intro,...lines]=c.exercise.task.split('\n').filter(Boolean)
 if((intro.match(/[.?!](?: |$)/g)?.length??0)<2||!lines.length||lines.some(x=>!x.startsWith('- ')||!/[.?!]$/.test(x)))fail(where,'challenge needs a situation and full sentence requirements')
 }
 }
 }
}
export function checkSaved(lessons:Lesson[],fail:Fail){
 const ids=new Set(lessons.flatMap(l=>[l.id,...l.cards.flatMap(c=>'id'in c?[c.id]:[])]))
 for(const [id,items] of Object.entries(saved))for(const key of [id,...items])if(!ids.has(key))fail(key,'missing saved progress ID')
}
