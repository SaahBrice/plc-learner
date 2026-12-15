import type { Lesson } from '../content/types';
import { jobs, type View } from '../content/bench';
import { ledger } from '../content/stage1/ledger';

// Account for labels, controls and drawings even when the prose omits the term.
const views: Record<View, string> = {
  outside: 'button block',
  inside: 'button block bridge spring plunger contacts',
  test: 'block continuity meter',
  symbol: 'terminal symbol 13 14 21 22',
  wire: 'wiring terminal 13 14 21 22',
  named: 'wiring symbol NO NC S1',
  series: 'S1 S2 series NO NC symbol 13 14 21 22',
  parallel: 'S1 S2 parallel series NO NC symbol 13 14 21 22',
};
const words: Record<string, RegExp> = {
  plunger: /\bplunger\b/i,
  contacts: /fixed contacts/i,
  meter: /multimeter/i,
  supply: /24 ?V|supply/i,
  lamp: /\blamps?\b/i,
  button: /\bpush[ -]?buttons?\b/i,
  block: /\bblocks?\b/i,
  bridge: /\bbridges?\b/i,
  spring: /\bsprings?\b/i,
  continuity: /\bcontinuity\b/i,
  symbol: /\bsymbols?\b/i,
  terminal: /\bterminals?\b/i,
  wiring: /\bwiring\b/i,
  series: /\bseries\b/i,
  parallel: /\bparallel\b/i,
  NO: /\bNO\b|\bnormally open\b/,
  NC: /\bNC\b|\bnormally closed\b/,
  address: /%[IQM]/i,
  ST: /:=|\b(AND|NOT|OR|IF|THEN|ELSE|VAR|PROGRAM|RETAIN|END_\w+|TRUE|FALSE|BOOL|D?INT|REAL|TIME)\b|[Ss]tructured [Tt]ext/,
  ladder: /ladder|rung/i,
  timing: /timing diagram/i,
  industrial:
    /\b(PLC|relay|contactor|coil|jog|AUX|overload|sensor|motor|PNP|NPN|NAMUR|HMI|process image|seal-in|4–20 mA)s?\b/i,
};
const vocabulary = new Set(Object.values(ledger).flatMap((rows) => rows.flatMap((r) => r.introduces)));
export function prerequisites(lessons: Lesson[], fail: (where: string, msg: string) => void) {
  const known = new Set<string>();
  for (const lesson of lessons) {
    if (!lesson.concepts || lesson.concepts.length !== lesson.cards.length)
      fail(lesson.id, 'declare prerequisites and introductions for every card');
    lesson.cards.forEach((card, i) => {
      const where = lesson.id + ' card ' + i;
      const { introduces = [], needs = [] } = lesson.concepts?.[i] ?? {};
      for (const dep of needs) if (!known.has(dep)) fail(where, 'missing earlier explanation of ' + dep);
      const uses = new Set<string>();
      const text = JSON.stringify(
        [card, card.type === 'bench' && card.job ? jobs[card.job].explanation : ''],
        (key, val) => (['id', 'type', 'view', 'job', 'answer'].includes(key) ? undefined : val),
      );
      for (const [name, pattern] of Object.entries(words)) if (pattern.test(text)) uses.add(name);
      for (const m of text.matchAll(/\b(?:[A-Z]+\d+|13|14|21|22|95|96)\b/g)) uses.add(m[0]);
      if (card.type === 'bench') views[card.view].split(' ').forEach((x) => uses.add(x));
      if (card.type === 'animation') uses.add(card.anim.kind);
      if (card.type === 'schematic') uses.add('schematic');
      if (card.type === 'program' || card.type === 'exercise') uses.add('program');
      for (const name of introduces) {
        if (!vocabulary.has(name) || known.has(name) || !uses.has(name) || card.type === 'quiz')
          fail(where, 'invalid introduction of ' + name);
      }
      for (const use of uses) if (!known.has(use) && !introduces.includes(use)) fail(where, 'untaught ' + use);
      introduces.forEach((x) => known.add(x));
    });
  }
}
