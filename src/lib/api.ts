import * as core from '../../server/progressCore';
import type { Progress, Snippet } from '../../server/progressCore';

export type { Progress, Snippet };

/**
 * The hosted build (VITE_STATIC=1, for example on GitHub Pages) has no server:
 * progress lives in this browser's storage. Locally the API keeps it in data/progress.json.
 */
export const STATIC = !!import.meta.env.VITE_STATIC;
const KEY = 'plc.progress';

async function post<T>(url: string, body: unknown): Promise<T> {
  const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  if (!r.ok) throw new Error(`${url} failed: ${r.status}`);
  return r.json();
}

function read(): Progress {
  try {
    return core.normalize(JSON.parse(localStorage.getItem(KEY) ?? '{}'));
  } catch {
    return core.normalize({});
  }
}
/** Apply a change to the stored progress and hand back a fresh copy, as the server would. */
async function local(change: (p: Progress) => Progress | void): Promise<Progress> {
  const p = read();
  const next = change(p) ?? p;
  localStorage.setItem(KEY, JSON.stringify(next));
  return structuredClone(next);
}

const server = {
  progress: () => fetch('/api/progress').then((r) => r.json() as Promise<Progress>),
  completeLesson: (lessonId: string, stars: number, mistakes: string[]) => post<Progress>('/api/progress/lesson', { lessonId, stars, mistakes }),
  review: (itemId: string, correct: boolean) => post<Progress>('/api/progress/review', { itemId, correct }),
  drillResult: (id: string, correct: boolean, retry: boolean) => post<Progress>('/api/drills/result', { id, correct, retry }),
  freeNav: (on: boolean) => post<Progress>('/api/progress/freenav', { on }),
  reset: () => post<Progress>('/api/progress/reset', {}),
  importAll: (p: unknown) => post<Progress>('/api/progress/import', p),
  saveSnippet: (s: Omit<Snippet, 'updatedAt'>) => post<Progress>('/api/snippets', s),
  deleteSnippet: (id: string) => fetch(`/api/snippets/${id}`, { method: 'DELETE' }).then((r) => r.json() as Promise<Progress>),
};

const browser: typeof server = {
  progress: () => local(() => {}),
  completeLesson: (lessonId, stars, mistakes) => local((p) => core.completeLesson(p, lessonId, stars, mistakes)),
  review: (itemId, correct) => local((p) => void core.resolveMistake(p, itemId, correct)),
  drillResult: (id, correct, retry) =>
    local((p) => {
      if (/^drill:[a-z]+:\d+$/.test(id)) core.drillResult(p, id, id.split(':')[1], correct, retry);
    }),
  freeNav: (on) => local((p) => void (p.freeNav = on)),
  reset: () => local((p) => core.resetProgress(p)),
  importAll: (raw) => local(() => core.normalize(raw)),
  saveSnippet: (s) => local((p) => core.saveSnippet(p, s)),
  deleteSnippet: (id) => local((p) => core.deleteSnippet(p, id)),
};

export const api = STATIC ? browser : server;
