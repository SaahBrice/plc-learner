import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { courseLessons, findLesson } from '../../content/course';
import { api, type Progress } from './api';

interface Ctx {
  progress: Progress | null;
  setProgress: (p: Progress) => void;
  isUnlocked: (lessonId: string) => boolean;
  nextLessonId: () => string | undefined;
  openMistakes: () => number;
}
const ProgressCtx = createContext<Ctx>(null!);

export function ProgressProvider({ children }: { children: ReactNode }) {
  const [progress, setProgress] = useState<Progress | null>(null);
  useEffect(() => { api.progress().then(setProgress).catch(() => {}); }, []);

  const isUnlocked = useCallback((id: string) => {
    if (!progress) return false;
    if (progress.freeNav || progress.lessons[id]?.bestStars) return true;
    const i = courseLessons.findIndex((l) => l.id === id);
    if (i < 0) return !!findLesson(id); // hidden lessons are always open
    if (i === 0) return true;
    return (progress.lessons[courseLessons[i - 1].id]?.bestStars ?? 0) > 0;
  }, [progress]);

  const nextLessonId = useCallback(
    () => courseLessons.find((l) => !(progress?.lessons[l.id]?.bestStars))?.id,
    [progress],
  );
  const openMistakes = useCallback(
    () => Object.values(progress?.mistakes ?? {}).filter((m) => !m.resolved).length,
    [progress],
  );

  return (
    <ProgressCtx.Provider value={{ progress, setProgress, isUnlocked, nextLessonId, openMistakes }}>
      {children}
    </ProgressCtx.Provider>
  );
}
export const useProgress = () => useContext(ProgressCtx);
