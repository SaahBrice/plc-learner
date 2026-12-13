// Progress is stored on disk in data/progress.json so it survives browser resets.
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const DATA_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'data');
const FILE = path.join(DATA_DIR, 'progress.json');

export interface LessonProgress { stars: number; bestStars: number; completedAt: string; attempts: number }
export interface Mistake { itemId: string; lessonId: string; count: number; lastAt: string; resolved: boolean }
export interface Snippet { id: string; name: string; plant: string; lang: "ladder" | "st"; code: string; updatedAt: string }
export interface Progress {
  lessons: Record<string, LessonProgress>;
  mistakes: Record<string, Mistake>;
  snippets: Snippet[];
  lastLesson?: string;
  freeNav: boolean;
  streak: { days: number; lastDay?: string };
}

const empty = (): Progress => ({ lessons: {}, mistakes: {}, snippets: [], freeNav: false, streak: { days: 0 } });

let cache: Progress | null = null;
let writing = Promise.resolve();

export async function load(): Promise<Progress> {
  if (cache) return cache;
  try {
    cache = { ...empty(), ...JSON.parse(await readFile(FILE, 'utf8')) };
  } catch {
    cache = empty();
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

const day = (d: Date) => d.toLocaleDateString('en-CA'); // local YYYY-MM-DD
const today = () => day(new Date());

function bumpStreak(p: Progress) {
  const t = today();
  if (p.streak.lastDay === t) return;
  const y = day(new Date(Date.now() - 86400000));
  p.streak = { days: p.streak.lastDay === y ? p.streak.days + 1 : 1, lastDay: t };
}

export async function completeLesson(lessonId: string, stars: number, mistakeIds: string[]) {
  const p = await load();
  const prev = p.lessons[lessonId];
  const now = new Date().toISOString();
  p.lessons[lessonId] = {
    stars,
    bestStars: Math.max(stars, prev?.bestStars ?? 0),
    completedAt: now,
    attempts: (prev?.attempts ?? 0) + 1,
  };
  for (const id of mistakeIds) {
    const m = p.mistakes[id];
    p.mistakes[id] = { itemId: id, lessonId, count: (m?.count ?? 0) + 1, lastAt: now, resolved: false };
  }
  p.lastLesson = lessonId;
  bumpStreak(p);
  await save(p);
  return p;
}

export async function resolveMistake(itemId: string, correct: boolean) {
  const p = await load();
  const m = p.mistakes[itemId];
  if (m) {
    if (correct) m.resolved = true;
    else { m.count += 1; m.lastAt = new Date().toISOString(); }
    bumpStreak(p);
    await save(p);
  }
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
  const snip = { ...s, updatedAt: new Date().toISOString() };
  const i = p.snippets.findIndex((x) => x.id === s.id);
  if (i >= 0) p.snippets[i] = snip; else p.snippets.unshift(snip);
  await save(p);
  return p;
}

export async function deleteSnippet(id: string) {
  const p = await load();
  p.snippets = p.snippets.filter((s) => s.id !== id);
  await save(p);
  return p;
}

export async function reset() {
  const p = await load();
  await save({ ...empty(), snippets: p.snippets });
  return cache!;
}
