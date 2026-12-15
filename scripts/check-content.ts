import {replay} from './checkedScenarios';
import {checkRoute,checkSaved} from './checkRoute';
import {units} from '../content/stage2/units';
import {answers,checkStation,setups} from '../content/station';
import { firstFailure, jobs } from '../content/bench';
import { checkPilot } from './pilotPrerequisites';
import { prerequisites } from './prerequisites';
// Validates all lessons: structure, unique ids and quiz sanity; every program, predict quiz and
// animation compiles and runs; every exercise's solution passes and its starter does not.
import { ladderSnapshots } from '../content/animSim';
import { allLessons, course } from '../content/course';
import { grade } from '../content/grade';
import { toProgram } from '../content/helpers';
import { simulatePredict } from '../content/predict';
import type { Card, Src } from '../content/types';
import { compileProgram } from '../engine/program';
import { PLANTS } from '../plants';
import { checkDiagram, elId, type DiagramDef } from '../engine/schematic';
import { schematicSnapshots } from '../content/schematicSim';

function drawing(d: DiagramDef, where: string, tags: string[] = []) {
  for (const e of checkDiagram(d)) fail(where, `drawing: ${e}`);
  for (const t of tags) if (!d.devices.some((x) => x.tag === t)) fail(where, `drawing has no device ${t}`);
}
const elementIds = (d: DiagramDef) => new Set(d.sheets.flatMap((s) => s.els.map((e, i) => elId(s, e, i))));

const only = process.argv[2]; // optional: lesson id prefix, e.g. s1.2
let errors = 0;
const fail = (where: string, msg: string) => {
  errors++;
  console.log(`  ✗ ${where}: ${msg}`);
};

const foundations=prerequisites(allLessons.filter(l => l.id.startsWith("s1.")), fail);
const workshop = course.flatMap(s=>s.substages).filter(s=>s.module?.startsWith('Module 1 ·')).flatMap(s=>s.lessons);
for(const lesson of allLessons) {
  if ((lesson.id.startsWith('s2.edit.') || lesson.id === 's2.2.3') && !workshop.includes(lesson)) fail(lesson.id,'missing module heading');
}
checkPilot(workshop, foundations, fail);
checkRoute(units,foundations,fail);
checkSaved(allLessons,fail);
const ids = new Set<string>();
const seen = (id: string, where: string) => {
  if (ids.has(id)) fail(where, `duplicate id ${id}`);
  ids.add(id);
};

function compiles(src: Src, plant: string, where: string, warnOk = false) {
  if (!PLANTS[plant]) return fail(where, `unknown plant ${plant}`);
  try {
    const p = compileProgram(toProgram(src), PLANTS[plant]);
    if (!warnOk && 'warnings' in p && p.warnings.length) fail(where, `ladder warnings: ${p.warnings.map((w) => w.message).join('; ')}`);
  } catch (e) {
    fail(where, `does not compile: ${(e as Error).message}`);
  }
}

/** Every ```st and ```ladder fence in markdown must compile on its own (ladder: tags become BOOLs). */
function fences(md: string | undefined, where: string) {
  if (!md) return;
  for (const m of md.matchAll(/```ladder\n([\s\S]*?)```/g)) {
    try {
      // FB boxes in a fence ({RS RUN_L}) declare their own instance
      const fbs = [...m[1].matchAll(/\{(\w+)\s+(\w+)/g)].filter(([, t]) => !/^(MOVE|ADD|SUB|MUL|DIV)$/i.test(t)).map(([, type, name]) => ({ name, type }));
      // tags in math boxes ({ADD COUNT 1 -> COUNT}) are INTs
      const ints = new Set<string>();
      for (const [, body] of m[1].matchAll(/\{(?:MOVE|ADD|SUB|MUL|DIV)\s+([^}]*)\}/gi)) for (const w of body.match(/[A-Za-z_]\w*/g) ?? []) ints.add(w);
      ladderSnapshots(m[1], [...fbs, ...[...ints].map((name) => ({ name, type: 'INT' }))], [{ note: '' }]);
    } catch (e) {
      fail(where, `ladder fence: ${(e as Error).message}`);
    }
  }
}

function checkCard(card: Card, where: string) {
  if(card.type==='station'&&card.page==='challenge'){
    const d=card.device;
    setups[d].forEach((_,i)=>{if((i===answers[d])!==!checkStation(d,i))fail(where,'station option '+i+' graded incorrectly')});
  }
  if (card.type === 'bench' && card.job) {
    const job = jobs[card.job];
    if (card.view !== job.view) fail(where, 'missing bench controls');
    if (!firstFailure(card.job, job.starter)) fail(where, 'bench starter passes');
    if (firstFailure(card.job, job.solution)) fail(where, 'bench solution fails');
  }
  if (card.type === 'text' || card.type === 'tip' || card.type === 'caution') fences(card.body, where);
  if (card.type === 'program') {
    fences(card.body, where);
    compiles(card.src, card.plant, where, card.broken);
  }
  if (card.type === 'schematic') {
    fences(card.body, where);
    drawing(card.diagram, where);
  }
  if (card.type === 'animation') {
    const a = card.anim;
    if (a.steps.length < 2) fail(where, 'animation needs at least 2 steps');
    if (a.kind === 'schematic') {
      drawing(a.diagram, where, a.steps.flatMap((s) => [...Object.keys(s.ops ?? {}), ...Object.keys(s.trip ?? {}), ...Object.keys(s.weld ?? {}), ...(s.hl ?? [])]));
      try {
        schematicSnapshots(a.diagram, a.steps);
      } catch (e) {
        fail(where, `drawing animation: ${(e as Error).message}`);
      }
    }
    if (a.kind === 'ladder') {
      try {
        ladderSnapshots(a.src.text, a.src.vars ?? [], a.steps, a.schematic);
      } catch (e) {
        fail(where, `ladder animation: ${(e as Error).message}`);
      }
    }
    if (a.kind === 'timing') for (const s of a.steps) if (s.upTo > a.duration) fail(where, `timing step upTo ${s.upTo} > duration ${a.duration}`);
    if (a.kind === 'scan')
      for (const s of a.steps) for (const n of [...a.inputs, ...a.outputs]) if (!(n in s.field) || !(n in s.image)) fail(where, `scan step is missing ${n}`);
  }
  if (card.type === 'quiz') {
    const q = card.quiz;
    if (q.kind === 'mcq') {
      if (q.answer < 0 || q.answer >= q.options.length) fail(where, 'mcq answer index out of range');
      if (q.src?.lang === 'ladder') ladderSnapshots(q.src.text, q.src.vars ?? [], [{ note: '' }]);
    }
    if (q.kind === 'fill') {
      const blanks = q.template.split('___').length - 1;
      if (blanks !== q.answers.length) fail(where, `fill has ${blanks} blanks but ${q.answers.length} answers`);
    }
    if (q.kind === 'order' && q.lines.length < 3) fail(where, 'order quiz needs at least 3 lines');
    if (q.kind === 'pick') {
      const st = Array.isArray(q.state) ? q.state : q.state ? [q.state] : [];
      drawing(q.diagram, where, st.flatMap((x) => [...Object.keys(x.ops ?? {}), ...Object.keys(x.trip ?? {}), ...Object.keys(x.weld ?? {})]));
      const known = elementIds(q.diagram);
      for (const a of q.answer) if (!known.has(a)) fail(where, `pick answer ${a} is not an element id`);
      if (!q.answer.length) fail(where, 'pick quiz needs at least one answer');
    }
    if (q.kind === 'predict') {
      try {
        const r = simulatePredict(q);
        console.log(`  ✓ predict ${card.id}: ${q.ask.map((a, i) => `${a.key}@${a.at}=${String(r.answers[i])}`).join(', ')}`);
      } catch (e) {
        fail(where, `predict: ${(e as Error).message}`);
      }
    }
  }
  if (card.type === 'exercise') {
    const ex = card.exercise;
    if (!PLANTS[ex.plant]) return fail(where, `unknown plant ${ex.plant}`);
    if (ex.starter.lang !== ex.solution.lang) fail(where, 'starter and solution are in different languages');
    compiles(ex.solution, ex.plant, `${card.id} solution`);
    const good = grade(ex, toProgram(ex.solution));
    if (!good.passed) {
      fail(card.id, 'solution does NOT pass');
      if (good.compileError) console.log('    ', good.compileError.message);
      for (const m of good.requireFailures) console.log('     require:', m);
      for (const r of good.results)
        for (const c of r.checks.filter((c) => !c.passed)) console.log(`     ${r.name}: ${c.key} at ${c.at} expected ${c.expected}, got ${c.got}`);
    }
    const bad = grade(ex, toProgram(ex.starter));
    if (bad.passed) fail(card.id, 'starter already passes (the exercise is trivial)');
    console.log(`  ${good.passed && !bad.passed ? '✓' : '✗'} exercise ${card.id}${bad.compileError ? ' (starter does not compile)' : ''}`);
  }
}

for (const stage of course)
  for (const sub of stage.substages) {
    seen(sub.id, sub.id);
    for (const l of sub.lessons) {
      seen(l.id, l.id);
      if (!l.id.startsWith((stage.id === 's1' || sub.module ? stage.id : sub.id) + '.')) fail(l.id, `lesson id should start with ${sub.id}.`);
    }
  }

for (const lesson of allLessons) {
  if (only && !lesson.id.startsWith(only)) continue;
  console.log(`${lesson.id} ${lesson.title}`);
  if (lesson.cards.length < 3) fail(lesson.id, 'lesson has fewer than 3 cards');
  lesson.cards.forEach((card, i) => {
    try {
      const location = `${lesson.id} card ${i + 1}`;
      if(card.type==="quiz" || card.type==="exercise")seen(card.id,location);
      replay(card,()=>{const before=errors;checkCard(card,location);return errors===before});
    } catch (e) {
      fail(`${lesson.id} card ${i + 1}`, (e as Error).message);
    }
  });
}
console.log(errors ? `\n${errors} problem(s) found` : '\nAll content OK');
process.exit(errors ? 1 : 0);
