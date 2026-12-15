import { actions, pilotPlan } from '../content/stage2/pilotLedger';
import type { Lesson } from '../content/types';
import { parseLadderText } from '../engine/ladder/model';
import { STDLIB } from '../engine/stdlib';

const terms: Record<string, RegExp> = {
  selectCell: /cell/i,
  placeContact: /place a contact|\*\*C\*\*/i,
  placeCoil: /place a coil|\*\*O\*\*/i,
  bindTag: /tag/i,
  clearCell: /delete|\bDel\b/i,
  liveColour: /green (line|path)|green shows/i,
  run: /\bRun\b/,
  pause: /\bPause\b/,
  singleScan: /\bStep\b/,
  restart: /\bReset\b/,
  wireTool: /\*\*W\*\*|wire tool/,
  columns: /[+−] Col/,
  addRow: /\+ Row/,
  leftJoin: /\*\*B\*\*|left join/i,
  rightJoin: /\*\*E\*\*|right join/i,
  service: /service switch/i,
  submit: /submit/i,
  scenarios: /scenario/i,
  restore: /start over/i,
  hint: /\bHint\b/,
  solution: /\bSolution\b/,
  fieldColumn: /field column/i,
  copyColumn: /copy column/i,
  permission: /permission/i,
  healthySignal: /healthy signal/i,
  invertTool: /slash tool|\*\*\/\*\*/,
  injectBreak: /break wire/i,
  insertRung: /\+ Rung/,
  removeRung: /− Rung/,
  moveRung: /move rung/i,
  commentRung: /comment/i,
  undo: /undo/i,
  redo: /redo/i,
  previousValue: /previous value/i,
  doubleWrite: /double write/i,
  modeSelect: /\bJOG\b/,
  feedbackLamp: /LAMP_RUN/,
  faultLamp: /LAMP_FAULT/,
  startTag: /\bSTART\b/,
  stopTag: /\bSTOP\b/,
  motorTag: /\bMOTOR\b/,
};
// S1 also names the training switch. In a block, qualify ambiguous pins.
const pinNames = new Set(Object.values(STDLIB).flatMap((b) => [...b.inputs, ...b.outputs].map((p) => p.name)));
const names = new Set(pilotPlan.flatMap((rows) => rows.flatMap((row) => row.split('>')[1]?.split(' ') ?? [])));
export function checkPilot(lessons: Lesson[], known: Set<string>, fail: (where: string, msg: string) => void) {
  const charts = new Set<string>();
  for (const lesson of lessons) {
    if (!lesson.concepts || lesson.concepts.length !== lesson.cards.length) fail(lesson.id, 'missing pilot ledger row');
    lesson.cards.forEach((card, i) => {
      const where = lesson.id + ' card ' + (i + 1);
      const { needs = [], introduces = [] } = lesson.concepts?.[i] ?? {};
      for (const name of needs) if (!known.has(name)) fail(where, 'missing earlier explanation of ' + name);
      const uses = new Set<string>();
      const text = JSON.stringify(card, (k, v) => (['id', 'type', 'kind', 'palette', 'pattern'].includes(k) ? undefined : v));
      for (const [name, pattern] of Object.entries(terms)) if (pattern.test(text)) uses.add(name);
      for (const tag of text.matchAll(/\b[A-Z]+\d+\b/g)) uses.add(tag[0]);
      for (const block of Object.keys(STDLIB))
        if (new RegExp('\\b' + block + '\\b').test(text)) uses.add('block ' + block);
      for (const pin of text.matchAll(/\b[A-Z]+[0-9]*\b/g)) {
        if (pinNames.has(pin[0]) && (pin[0] !== 'S1' || text[pin.index! - 1] === '.')) uses.add('pin ' + pin[0]);
      }
      if (card.type === 'animation' && card.anim.kind === 'timing' && card.anim.steps.length > 1) {
        for (const block of Object.keys(STDLIB)) if (uses.has('block ' + block)) charts.add(block);
      }
      for (const use of uses)
        if (use.startsWith('block ') && !charts.has(use.slice(6)))
          fail(where, 'missing timing chart for ' + use.slice(6));
      if (/function block/i.test(text)) uses.add('function block');
      if (/rising edge|falling edge/i.test(text)) uses.add('edge detection');
      if (/set coil|reset coil/i.test(text)) uses.add('latched coil');
      if (/timing (diagram|chart)/i.test(text)) uses.add('timing');
      if (/\[\//.test(text)) uses.add('invertTool');
      if (card.type === 'bench' && card.view === 'symbol')
        for (const dep of ['terminal', 'symbol', '13', '14', '21', '22']) uses.add(dep);

      if (card.type === 'schematic' || (card.type === 'quiz' && card.quiz.kind === 'pick'))
        uses.add('drawing controls');
      if (card.type === 'exercise') for (const s of ['submit', 'scenarios', 'restore', 'hint', 'solution']) uses.add(s);
      const sources =
        card.type === 'program'
          ? [card.src]
          : card.type === 'exercise'
            ? [card.exercise.starter, card.exercise.solution]
            : card.type === 'quiz' && 'src' in card.quiz
              ? [card.quiz.src]
              : [];
      for (const src of sources) {
        if (src?.lang !== 'ladder') continue;
        if (card.type === 'exercise' || (card.type === 'program' && card.editable)) {
          if (!src.palette) fail(where, 'missing guided editor palette');
          else
            actions(src.palette)
              .filter((a) => a !== 'injectBreak' || text.includes('PB3'))
              .forEach((a) => uses.add(a));
        }
        checkRungs(src.text, uses);
      }
      if (card.type === 'animation' && card.anim.kind === 'ladder') checkRungs(card.anim.src.text, uses);
      for (const name of introduces) {
        if (!names.has(name) || known.has(name) || !terms[name]?.test(text) || card.type === 'quiz')
          fail(where, 'invalid introduction of ' + name);
      }
      for (const name of uses) if (!known.has(name) && !introduces.includes(name)) fail(where, 'untaught ' + name);
      introduces.forEach((n) => known.add(n));
    });
  }
}
function checkRungs(text: string, uses: Set<string>) {
  const written = new Set<string>();
  for (const rung of parseLadderText(text)) {
    if (rung.links.length) uses.add('branch');
    for (const cell of Object.values(rung.cells)) {
      if (cell.t === 'contact' && cell.kind === 'NC') uses.add('invertTool');
      if (cell.t === 'wire') uses.add('wireTool');
      if (cell.t === 'contact' && !['NO', 'NC'].includes(cell.kind)) uses.add('contact ' + cell.kind);
      if (cell.t === 'coil') {
        if (written.has(cell.tag)) uses.add('doubleWrite');
        written.add(cell.tag);
      }
      if (cell.t === 'coil' && cell.kind !== 'normal') uses.add('coil ' + cell.kind);
      if (cell.t === 'fb') uses.add('block ' + cell.fbType);
      if (cell.t === 'cmp' || cell.t === 'op') uses.add('arithmetic');
    }
  }
}
