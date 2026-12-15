// Optional local acceleration during lesson authoring. Only reuse successful
// simulations if the complete card, grader, compiler and plants are unchanged.
// A normal check (including CI) always replays every simulation.
import {createHash} from 'node:crypto'
import {existsSync,mkdirSync,readFileSync,readdirSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import type {Card} from '../content/types'

const folder=process.env.PLC_SCENARIO_CACHE
function fingerprint(){
 const hash=createHash('sha256').update(process.version)
 for(const dir of ['engine','plants','scripts','content']){
 for(const file of readdirSync(dir,{recursive:true}).sort()){
 if(typeof file!=='string'||!file.endsWith('.ts')||dir==='content'&&file.startsWith('stage'))continue
 const path=join(dir,file)
 hash.update(path).update(readFileSync(path))
 }
 }
 return hash.digest('hex')
}
const version=folder?fingerprint():''
export function replay(card:Card,check:()=>boolean){
 if(!folder||!(card.type==='exercise'||card.type==='quiz'&&card.quiz.kind==='predict'))return check()
 const path=join(folder,createHash('sha256').update(version).update(JSON.stringify(card)).digest('hex'))
 if(existsSync(path))return
 if(check()){mkdirSync(folder,{recursive:true});writeFileSync(path,'passed')}
}
