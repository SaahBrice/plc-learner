import {useState} from 'react'
import type {Sim} from '../../lib/sim'
import type {BasePlant} from '../../../engine/plant'
import {PlantView,FaultPanel} from '../plant/PlantView'
export function RoutePanel({sim,tools,faults}:{sim:Sim;tools:string[];faults?:boolean}){
 const plant=sim.plant as BasePlant
 const [view,setView]=useState('Signals')
 const field=plant.inputs()
 const showFaults=faults&&plant.def.faults?.length
 return <div className="route-panel">
 <nav>{['Signals','Machine',...(showFaults?['Faults']:[])].map(v=><button key={v} aria-pressed={view===v} onClick={()=>setView(v)}>{v}</button>)}</nav>
 {view==='Signals'&&<>
 {plant.def.io.map(p=>{
 const n=p.name,act=p.control==='push'||p.control==='toggle',down=n==='GUARD'?!!field[n]:!!plant.operator[n]
 const bit=p.dir==='in'?field[n]:plant.probe(n)
 return <div className="signal" key={n} title={p.desc}>
 {act?<button aria-pressed={down} onClick={()=>sim.operate(n,!down)}>{n} · {n==='GUARD'?(down?'closed':'open'):n==='ESTOP_OK'?(down?'pressed':'released'):p.control==='push'?(down?'down':'up'):(down?'on':'off')}</button>:<strong>{n}</strong>}
 <span>{p.address}</span><b data-high={!!bit}>{Number(bit)}</b></div>
 })}
 {plant.def.id==='conveyor'&&<button onClick={()=>sim.operate('box',true)}>Add carton</button>}
 {plant.def.id==='wiredGate'&&tools.includes('acceptance')&&<>
 <button aria-pressed={!field.BEAM} onClick={()=>sim.operate('CAR',!!field.BEAM)}>{field.BEAM?'Add car':'Remove car'}</button>
 <button disabled={sim.running} onClick={()=>sim.operate('pos',100)}>Place fully open</button>
 <button disabled={sim.running} onClick={()=>sim.operate('pos',0)}>Place at home</button>
 </>}
 {tools.includes('retain')&&<button onClick={sim.powerCycle}>Power cycle</button>}
 </>}
 {view==='Machine'&&<PlantView plant={plant} onOperate={sim.operate}/>}
 {view==='Faults'&&<FaultPanel plant={plant} onFault={sim.setFault}/>}
 </div>
}
