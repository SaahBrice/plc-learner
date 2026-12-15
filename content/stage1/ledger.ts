// One entry per card in teaching order. The first list names what the card
// explains with a demonstration. The second is the cold reader's prior knowledge.
const card = (intro = '', prior = '') => ({
  introduces: intro.split(' ').filter(Boolean),
  needs: prior.split(' ').filter(Boolean),
});
export const ledger = {
  's1.bench.1': [
    card('button block', ''),
    card('bridge spring plunger contacts', 'button block'),
    card('', 'bridge spring'),
    card('continuity meter', 'bridge block'),
    card('', 'continuity spring'),
    card('', 'button block continuity'),
  ],
  's1.bench.2': [
    card('terminal 13 14 21 22 symbol', 'block continuity bridge'),
    card('', 'terminal 13 14 21 22 symbol'),
    card('wiring supply lamp', 'terminal 13 14 21 22 continuity'),
    card('NO NC S1', 'symbol wiring 13 14 21 22'),
    card('', 'NO NC S1'),
    card('', 'wiring NO NC S1'),
  ],
  's1.bench.3': [
    card('S2 series', 'S1 NO wiring symbol'),
    card('', 'S2 series'),
    card('parallel', 'series S2'),
    card('', 'parallel series'),
    card('', 'NC NO series parallel'),
    card('', 'NC NO S1 S2 series parallel wiring'),
  ],
  's1.bench.4': [
    card('selector pilot', 'lamp NO'),
    card('cam', 'selector pilot'),
    card('', 'cam selector'),
    card('S3 H1 X1 X2', 'selector pilot series parallel'),
    card('', 'S3 H1'),
    card('', 'S3 H1 S1 parallel'),
  ],
  's1.bench.5': [
    card('rail strip', 'supply terminal'),
    card('clamp', 'rail strip'),
    card('', 'clamp'),
    card('wireNumber', 'supply strip H1'),
    card('', 'wireNumber'),
    card('', 'strip wireNumber'),
  ],
  's1.bench.6': [
    card('relay', 'button lamp'),
    card('coil armature', 'relay bridge spring'),
    card('', 'coil armature'),
    card('A1 A2 K1 holding jog motor', 'NO NC series parallel relay coil'),
    card('', 'holding K1'),
    card('', 'holding K1 S1 S2'),
  ],
  's1.bench.7': [
    card('mushroom', 'button'),
    card('latch', 'mushroom NC'),
    card('', 'latch'),
    card('S0', 'latch holding'),
    card('', 'S0'),
    card('', 'S0 latch holding'),
  ],
  's1.bench.8': [
    card('contactor', 'relay coil'),
    card('carrier poles auxiliary', 'contactor armature'),
    card('', 'carrier auxiliary'),
    card('L1 L2 L3 T1 T2 T3 K2 AUX', 'contactor poles auxiliary A1 A2'),
    card('', 'AUX K2'),
    card('', 'K2 AUX lamp'),
  ],
};
