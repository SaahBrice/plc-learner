// Validates all lessons: structure, unique ids, quiz sanity, and that every
// exercise's solution passes its tests while its starter code does not.
import { allLessons, course } from '../content/course';
import type { Card } from '../content/types';
import { grade, normalize } from '../server/grader';
import { compileAndRun } from '../server/runner';

const only = process.argv[2]; // optional: lesson id prefix, e.g. s1.2
let errors = 0;
const fail = (where: string, msg: string) => { errors++; console.log(`  ✗ ${where}: ${msg}`); };

const ids = new Set<string>();
const seen = (id: string, where: string) => { if (ids.has(id)) fail(where, `duplicate id ${id}`); ids.add(id); };

function checkCard(card: Card, where: string) {
  if (card.type === 'quiz') {
    seen(card.id, where);
    const q = card.quiz;
    if (q.kind === 'mcq' && (q.answer < 0 || q.answer >= q.options.length)) fail(where, 'mcq answer index out of range');
    if (q.kind === 'fill') {
      const blanks = q.template.split('___').length - 1;
      if (blanks !== q.answers.length) fail(where, `fill has ${blanks} blanks but ${q.answers.length} answers`);
    }
    if (q.kind === 'order' && q.lines.length < 3) fail(where, 'order quiz needs at least 3 lines');
  }
  if (card.type === 'animation' && card.anim.kind === 'stepper') {
    const n = card.anim.code.split('\n').length;
    card.anim.steps.forEach((s, i) => { if (s.line < 1 || s.line > n) fail(where, `stepper step ${i} line ${s.line} out of range 1..${n}`); });
  }
  if (card.type === 'exercise') seen(card.id, where);
}

async function main() {
  for (const stage of course) for (const sub of stage.substages) {
    seen(sub.id, sub.id);
    for (const l of sub.lessons) {
      seen(l.id, l.id);
      if (!l.id.startsWith(sub.id + '.')) fail(l.id, `lesson id should start with ${sub.id}.`);
    }
  }

  for (const lesson of allLessons) {
    if (only && !lesson.id.startsWith(only)) continue;
    console.log(`${lesson.id} ${lesson.title}`);
    if (lesson.cards.length < 3) fail(lesson.id, 'lesson has fewer than 3 cards');
    lesson.cards.forEach((card, i) => checkCard(card, `${lesson.id} card ${i}`));

    // "predict the output" quizzes: run the snippet and compare with the answer key
    for (const card of lesson.cards) {
      if (card.type !== 'quiz' || card.quiz.kind !== 'output') continue;
      const prog = `#include <stdio.h>\n#include <stdint.h>\n#include <stddef.h>\n#include <string.h>\n#include <math.h>\nint main(void) {\n${card.quiz.code}\nreturn 0;\n}\n`;
      const r = await compileAndRun(prog);
      const got = r.run ? normalize(r.run.stdout) : `(compile failed) ${r.compile.raw}`;
      if (got !== normalize(card.quiz.answer)) fail(card.id, `output quiz answer is wrong: expected ${JSON.stringify(card.quiz.answer)}, program prints ${JSON.stringify(got)}`);
      else console.log(`  ✓ output quiz ${card.id}`);
    }

    for (const card of lesson.cards) {
      if (card.type !== 'exercise') continue;
      const ex = card.exercise;
      const good = await grade(ex, ex.solution);
      if (!good.passed) {
        fail(card.id, 'solution does NOT pass');
        if (good.compile) console.log(good.compile.raw);
        console.log(JSON.stringify({ req: good.requireFailures, tests: good.tests }, null, 2));
      }
      if (good.compile?.diags.some((d) => d.severity === 'warning')) fail(card.id, 'solution has warnings');
      const bad = await grade(ex, ex.starter);
      if (bad.passed) fail(card.id, 'starter code already passes (exercise is trivial)');
      console.log(`  ${good.passed && !bad.passed ? '✓' : '✗'} exercise ${card.id}`);
    }
  }
  console.log(errors ? `\n${errors} problem(s) found` : '\nAll content OK');
  process.exit(errors ? 1 : 0);
}
main();
