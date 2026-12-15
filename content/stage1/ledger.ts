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
};
