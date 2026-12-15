// One row per card. Left of > is required on arrival, right is taught here.
// Tags refer to the training drawings. Different sheets may reuse a number.
export const plan: Record<number,string[]> = {
9:['poles motor>breaker overload','breaker overload>bimetal','bimetal','bimetal K2>95 96 F2 Q1','95 96','F2 Q1'],
10:['motor poles>phase pump','phase pump>rotor','rotor','rotor>coupling M1','coil pump>solenoid','solenoid plunger','solenoid>Y1','M1 Y1','M1 Y1'],
11:['M1 K2 F2>power','power','power AUX','power F2','power AUX'],
12:['power>PLC CPU DI DO','PLC DI DO>isolation','isolation','DI DO K2>channel','channel','channel power'],
13:['channel>scan image','scan','image','image','image'],
14:['symbol power>schematic rails','rails K2','schematic','schematic F2','rails F2'],
15:['lamp>timing','timing','timing','timing>delay','delay','delay'],
16:['DI channel>bit','bit>address','address','address>filter','filter','filter','filter'],
17:['NC bit','NC','NC channel','NC','NC F2'],
18:['schematic>ladder rung','rung>test truth','test','test>assignment program','assignment>branch H2 H3 H4 PB1 PB2 PB3','branch','branch','branch','branch'],
19:['branch holding','holding','holding','holding','holding','holding'],
20:['test>limit float sensor','limit float','float','float>LS_HIGH LS_LOW','LS_LOW>hysteresis','hysteresis','hysteresis','hysteresis'],
21:['sensor>inductive photoelectric','inductive photoelectric','inductive','DI>PNP NPN I0','PNP','PNP','NPN','NPN','PNP','NPN','PNP'],
22:['scan>ST PROGRAM END_PROGRAM','PROGRAM','PROGRAM>VAR END_VAR BOOL','VAR','BOOL>assign comment','assign','assign>compare','compare','assign'],
23:['assign>AND OR NOT','AND','AND>IF THEN ELSE END_IF','IF','IF','IF','IF'],
24:['assign','assign','assign','scan>watchdog','watchdog','watchdog','assignment H4','H4'],
25:['BOOL>INT DINT register','INT','INT>REAL TIME','DINT','REAL>INT_TO_REAL REAL_TO_INT','REAL','INT'],
26:['sensor REAL>transmitter','transmitter','transmitter>loop LT1 AI','loop','loop','loop>NAMUR','NAMUR>scale','NAMUR','NAMUR'],
27:['scale REAL','scale','scale','scale','scale','INT_TO_REAL','REAL_TO_INT'],
28:['VAR>RETAIN','RETAIN','RETAIN','RETAIN','RETAIN','RETAIN'],
29:['scale IF','IF','IF','IF'],
30:['IF','IF','IF','IF','IF','IF','IF']
}
export function rows(n:number){
return plan[n].map(line=>{const [needs,introduces='']=line.split('>');return {needs:needs.split(' '),introduces:introduces.split(' ').filter(Boolean)}})
}
