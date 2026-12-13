import type { GradeResult } from '../../server/grader';
import type { Progress } from '../../server/progress';
import type { RunResponse } from '../../server/runner';

export type { GradeResult, Progress, RunResponse };

async function post<T>(url: string, body: unknown): Promise<T> {
  const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  if (!r.ok) throw new Error(`${url} failed: ${r.status}`);
  return r.json();
}

export const api = {
  run: (code: string, stdin = '') => post<RunResponse>('/api/run', { code, stdin }),
  grade: (exerciseId: string, code: string) => post<GradeResult>('/api/grade', { exerciseId, code }),
  progress: () => fetch('/api/progress').then((r) => r.json() as Promise<Progress>),
  completeLesson: (lessonId: string, stars: number, mistakes: string[]) =>
    post<Progress>('/api/progress/lesson', { lessonId, stars, mistakes }),
  review: (itemId: string, correct: boolean) => post<Progress>('/api/progress/review', { itemId, correct }),
  freeNav: (on: boolean) => post<Progress>('/api/progress/freenav', { on }),
  reset: () => post<Progress>('/api/progress/reset', {}),
  saveSnippet: (s: { id: string; name: string; code: string; stdin: string }) => post<Progress>('/api/snippets', s),
  deleteSnippet: (id: string) => fetch(`/api/snippets/${id}`, { method: 'DELETE' }).then((r) => r.json() as Promise<Progress>),
};
