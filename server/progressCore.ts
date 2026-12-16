// Progress rules shared by the local server (data/progress.json) and the hosted build (browser storage).
// Pure functions: no Node or browser APIs, so both sides apply exactly the same rules.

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
  drills: DrillStats;
}

/** Generated practice drills (content/drills.ts). Kept loose here: the server does not know the kinds. */
export interface DrillStats {
  day?: string;
  today: number;
  total: number;
  missed: string[];
  kinds: Record<string, { right: number; wrong: number }>;
}

export const emptyDrills = (): DrillStats => ({ today: 0, total: 0, missed: [], kinds: {} });
export const emptyProgress = (): Progress => ({ lessons: {}, mistakes: {}, snippets: [], freeNav: false, streak: { days: 0 }, drills: emptyDrills() });

/** Accept a stored or imported object and fill in anything missing. */
export function normalize(raw: unknown): Progress {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Partial<Progress>;
  return { ...emptyProgress(), ...r, drills: { ...emptyDrills(), ...(r.drills ?? {}) } };
}

const day = (d: Date) => d.toLocaleDateString('en-CA'); // local YYYY-MM-DD
const today = () => day(new Date());

function bumpStreak(p: Progress) {
  const t = today();
  if (p.streak.lastDay === t) return;
  const y = day(new Date(Date.now() - 86400000));
  p.streak = { days: p.streak.lastDay === y ? p.streak.days + 1 : 1, lastDay: t };
}

export function completeLesson(p: Progress, lessonId: string, stars: number, mistakeIds: string[]) {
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
}

/** Returns false when there was no such mistake, so nothing needs saving. */
export function resolveMistake(p: Progress, itemId: string, correct: boolean) {
  const m = p.mistakes[itemId];
  if (!m) return false;
  if (correct) m.resolved = true;
  else { m.count += 1; m.lastAt = new Date().toISOString(); }
  bumpStreak(p);
  return true;
}

/**
 * One answered drill. `retry` marks a second try within the same session: it may count as solved,
 * but it does not clear an earlier mistake, so that drill still comes back in a later session.
 */
export function drillResult(p: Progress, id: string, kind: string, correct: boolean, retry: boolean) {
  const d = (p.drills = { ...emptyDrills(), ...p.drills });
  const t = today();
  if (d.day !== t) {
    d.day = t;
    d.today = 0;
  }
  const k = (d.kinds[kind] ??= { right: 0, wrong: 0 });
  if (correct) {
    d.today += 1;
    d.total += 1;
    if (!retry) {
      k.right += 1;
      d.missed = d.missed.filter((x) => x !== id);
    }
  } else {
    k.wrong += 1;
    if (!d.missed.includes(id)) d.missed.push(id);
    d.missed = d.missed.slice(-60);
  }
  bumpStreak(p);
}

export function saveSnippet(p: Progress, s: Omit<Snippet, 'updatedAt'>) {
  const snip = { ...s, updatedAt: new Date().toISOString() };
  const i = p.snippets.findIndex((x) => x.id === s.id);
  if (i >= 0) p.snippets[i] = snip; else p.snippets.unshift(snip);
}

export function deleteSnippet(p: Progress, id: string) {
  p.snippets = p.snippets.filter((s) => s.id !== id);
}

/** Erase lesson progress but keep the Lab programs. */
export const resetProgress = (p: Progress): Progress => ({ ...emptyProgress(), snippets: p.snippets });
