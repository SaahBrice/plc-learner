import type { BasePlant } from '../../../engine/plant';
import type { Palette } from '../../../content/stage2/pilotLedger';
import type { Sim } from '../../lib/sim';
import { PlantView } from '../plant/PlantView';
import './workshop.css';

export function WorkshopPanel({sim,names,palette}:{sim:Sim;names:string[];palette:Palette}){
 const plant=sim.plant as BasePlant;
 const panel=plant.def.id==='panel', field=plant.inputs(), faults=plant.faults()
 const sample=!['cells','paths'].includes(palette)
 const inputs=names.filter(n=>n in field)
 return <div className="work-panel">
 {panel&&<PlantView plant={plant} onOperate={sim.operate}/>}
 <div className="work-signals">
 {sample&&<div><strong>Input</strong><span>Field</span><span>Copy</span></div>}
 {inputs.map(n=>{
 const held=!!plant.operator[n]
 const label=n==='JOG'?(held?'Jog':'Run'):n.startsWith('PB')||['START','STOP'].includes(n)?(held?'pressed':'released'):(held?'on':'off')
 return <div key={n}>
 {n==='OL'?<button onClick={()=>sim.setFault('trip',!faults.trip)}>OL · {faults.trip?'tripped':'healthy'}</button>:n==='AUX'?<strong>AUX</strong>:<button aria-pressed={held} onClick={()=>sim.operate(n,!held)}>{n} · {label}</button>}
 {sample&&<><span className={field[n]?'lit':''}>{Number(field[n])}</span><span>{sim.rt?.time?Number(sim.rt.read(n)):'–'}</span></>}
 </div>})}
 </div>
 <div className="work-lamps">{names.filter(n=>!(n in field)).map(n=><span key={n} className={plant.probe(n)?'lit':''}>{n} · {plant.probe(n)?'on':'off'}</span>)}
 {inputs.includes('PB3')&&['break','rungs'].includes(palette)&&<button aria-pressed={faults.pb3WireBreak} onClick={()=>sim.setFault('pb3WireBreak',!faults.pb3WireBreak)}>{faults.pb3WireBreak?'Repair wire':'Break wire'}</button>}</div>
 </div>
}
