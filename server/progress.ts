// Progress is stored on disk in data/progress.json so it survives browser resets.
// The rules themselves live in progressCore.ts, shared with the hosted build.
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as core from './progressCore.js';
import { normalize, type Progress, type Snippet } from './progressCore.js';

export type { DrillStats, LessonProgress, Mistake, Progress, Snippet } from './progressCore.js';

const DATA_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'data');
const FILE = path.join(DATA_DIR, 'progress.json');

let cache: Progress | null = null;
let writing = Promise.resolve();

export async function load(): Promise<Progress> {
  if (cache) return cache;
  try {
    cache = normalize(JSON.parse(await readFile(FILE, 'utf8')));
  } catch {
    cache = normalize({});
  }
  return cache!;
}

async function save(p: Progress) {
  cache = p;
  // serialize writes; write to temp then rename so the file is never half-written
  writing = writing.then(async () => {
    await mkdir(DATA_DIR, { recursive: true });
    const tmp = FILE + '.tmp';
    await writeFile(tmp, JSON.stringify(p, null, 2));
    await rename(tmp, FILE);
  });
  await writing;
}

export async function completeLesson(lessonId: string, stars: number, mistakeIds: string[]) {
  const p = await load();
  core.completeLesson(p, lessonId, stars, mistakeIds);
  await save(p);
  return p;
}

export async function resolveMistake(itemId: string, correct: boolean) {
  const p = await load();
  if (core.resolveMistake(p, itemId, correct)) await save(p);
  return p;
}

export async function drillResult(id: string, kind: string, correct: boolean, retry: boolean) {
  const p = await load();
  core.drillResult(p, id, kind, correct, retry);
  await save(p);
  return p;
}

export async function setFreeNav(on: boolean) {
  const p = await load();
  p.freeNav = on;
  await save(p);
  return p;
}

export async function saveSnippet(s: Omit<Snippet, 'updatedAt'>) {
  const p = await load();
  core.saveSnippet(p, s);
  await save(p);
  return p;
}

export async function deleteSnippet(id: string) {
  const p = await load();
  core.deleteSnippet(p, id);
  await save(p);
  return p;
}

export async function reset() {
  await save(core.resetProgress(await load()));
  return cache!;
}

/** Replace everything with an exported progress file (for example one saved on the phone). */
export async function importAll(raw: unknown) {
  await save(normalize(raw));
  return cache!;
}
