import type { Lesson } from '../content/types';
import { jobs, type View } from '../content/bench';
import { hints, setups } from '../content/station';
import { plan, rows } from '../content/stage1/fieldLedger';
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
  ST: /:=|\bST\b|[Ss]tructured [Tt]ext/,
  assign: /:=/,
  comment: /\(\*/,
  compare: /(?<![<>:!]) = (?:TRUE|FALSE)/,
  truth: /\b(TRUE|FALSE)\b/,
  branch: /parallel branch/i,
  rung: /\brungs?\b/i,
  rails: /\bL\+/,
  image: /process image/i,
  timing: /timing (diagram|chart)/i,
  loop: /4[–-]20 ?mA/i,
  ladder: /ladder|rung/i,

  selector: /selector/i,
  pilot: /pilot lamp/i,
  cam: /\bcam\b/i,
  rail: /DIN rail/i,
  strip: /terminal strip/i,
  clamp: /\bclamp/i,
  wireNumber: /wire number/i,
  relay: /\brelays?\b/i,
  coil: /\bcoils?\b/i,
  armature: /armature/i,
  holding: /holding (path|contact|circuit)|seal-in/i,
  mushroom: /mushroom/i,
  latch: /\blatch(es|ed)?\b/i,
  contactor: /\bcontactors?\b/i,
  carrier: /carrier/i,
  poles: /\bpoles?\b/i,
  auxiliary: /auxiliary/i,
  AUX: /\bAUX\b/,
  jog: /\bjog\b/i,
  motor: /\bmotors?\b/i,
  bit: /\b(memory bit|stored bit|bit in memory)\b/i,
  channel: /\b(input|output) channel|\*\*channel\*\*/i,
  phase: /\bphases?\b/i,
  power: /power circuit/i,
  test: /ladder contact/i,
  assignment: /ladder coil/i,
  program: /\bprogram\b/i,
  wordAddress: /%[IQM]W\d+/i,
  OL: /\bOL\b/,
  priority: /start-dominant/i,
  PLC: /\bPLCs?\b/i,
  sensor: /\bsensors?\b/i,
};
const additions = Object.keys(plan).flatMap((n) => rows(+n).flatMap((r) => r.introduces));
for (const name of additions)
  if (!words[name] && !['test', 'assignment', 'program', 'scale', 'power', 'phase'].includes(name))
    words[name] = new RegExp('\\b' + name + 's?\\b', /^[A-Z_]+$/.test(name) ? '' : 'i');
const vocabulary = new Set([
  ...additions,
  ...Object.values(ledger).flatMap((rows) => rows.flatMap((r) => r.introduces)),
]);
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
        [
          card,
          card.type === 'station' && card.page === 'challenge' ? [setups[card.device], hints[card.device]] : null,
          card.type === 'bench' && card.job ? jobs[card.job].explanation : '',
        ],
        (key, val) =>
          ['id', 'type', 'view', 'job', 'device', 'page', 'answer', 'scene', 'plant', 'kind'].includes(key)
            ? undefined
            : val,
      );
      for (const [name, pattern] of Object.entries(words))
        if (pattern.test(text) && !(name === 'OL' && card.type === 'bench')) uses.add(name);
      for (const m of text.replace(/\b[IQ](?:X\d+\.\d+|W\d+)\b/gi, '').matchAll(/\b(?:[A-Z]+\d+|13|14|21|22|95|96)\b/g))
        uses.add(m[0]);
      if (card.type === 'bench') views[card.view].split(' ').forEach((x) => uses.add(x));
      if (card.type === 'station' && ['drawing', 'challenge'].includes(card.page)) {
        const labels = {
          panel: 'S3 X1 X2 H1',
          rail: 'wireNumber',
          relay: 'K1 A1 A2 holding',
          stop: 'S0',
          contactor: 'K2 L1 L2 L3 T1 T2 T3 AUX',
        };
        for (const t of ('supply lamp symbol ' + labels[card.device]).split(' ')) uses.add(t);
      }
      if (card.type === 'animation') uses.add(card.anim.kind);
      if (card.type === 'schematic') uses.add('schematic');
      if (card.type === 'program' || card.type === 'exercise') uses.add('program');
      if (text.includes('"lang":"st"')) uses.add('ST');
      if (text.includes('"lang":"ladder"')) uses.add('ladder');
      if (card.type === 'field') {
        const { goal, controls, solution } = card;
        if (goal && (!solution || !goal.length || goal.some((i) => !controls[i])))
          fail(where, 'invalid practical task');
        if (
          card.scene === 'syntax' &&
          (card.lines?.length !== controls.length ||
            card.lines.some((line) => line.length !== 5 || !line[0].includes(line[2])))
        )
          fail(where, 'each syntax step needs a visible token and a C example');
        const implicit: Record<string, string> = {
          protection: card.mode > 1 ? 'breaker overload 95 96 F2 Q1 K2' : 'breaker overload',
          drive: card.mode > 1 ? 'M1 motor pump' : 'motor pump',
          valve: card.mode > 1 ? 'solenoid Y1' : 'solenoid',
          switches: 'limit float',
          eyes: card.mode > 1 ? 'PNP NPN I0' : 'inductive photoelectric',
          level: card.mode > 1 ? 'transmitter LT1 AI' : 'transmitter',
          starter: 'K2 M1 F2',
          rack: 'PLC',
          cabinet: 'PLC K2 F2',
          cycle: 'scan',
          print: 'schematic',
          time: 'timing',
          input: 'bit',
          stopWire: 'NC bit',
          rungs: 'ladder',
          syntax: 'ST',
          repair: 'NAMUR',
        };
        for (const word of implicit[card.scene]?.split(' ') ?? []) uses.add(word);
      }
      for (const name of introduces) {
        if (!vocabulary.has(name) || known.has(name) || !uses.has(name) || card.type === 'quiz')
          fail(where, 'invalid introduction of ' + name);
      }
      for (const use of uses) if (!known.has(use) && !introduces.includes(use)) fail(where, 'untaught ' + use);
      introduces.forEach((x) => known.add(x));
    });
  }
  return known;
}
