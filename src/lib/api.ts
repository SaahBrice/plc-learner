import type { Progress, Snippet } from '../../server/progress';

export type { Progress, Snippet };

async function post<T>(url: string, body: unknown): Promise<T> {
  const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  if (!r.ok) throw new Error(`${url} failed: ${r.status}`);
  return r.json();
}

export const api = {
  progress: () => fetch('/api/progress').then((r) => r.json() as Promise<Progress>),
  completeLesson: (lessonId: string, stars: number, mistakes: string[]) => post<Progress>('/api/progress/lesson', { lessonId, stars, mistakes }),
  review: (itemId: string, correct: boolean) => post<Progress>('/api/progress/review', { itemId, correct }),
  drillResult: (id: string, correct: boolean, retry: boolean) => post<Progress>('/api/drills/result', { id, correct, retry }),
  freeNav: (on: boolean) => post<Progress>('/api/progress/freenav', { on }),
  reset: () => post<Progress>('/api/progress/reset', {}),
  saveSnippet: (s: Omit<Snippet, 'updatedAt'>) => post<Progress>('/api/snippets', s),
  deleteSnippet: (id: string) => fetch(`/api/snippets/${id}`, { method: 'DELETE' }).then((r) => r.json() as Promise<Progress>),
};
