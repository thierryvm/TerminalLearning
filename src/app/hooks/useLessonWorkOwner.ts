import { useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { handOverLessonWork } from '../lib/lessonWork';

/** On every page of the app: the terminals kept in this tab follow the one who is signed in, and nobody else. */
export function useLessonWorkOwner(): void {
  const { user, initialized } = useAuth();
  const owner = user?.id ?? null;
  useEffect(() => {
    if (initialized) handOverLessonWork(owner);
  }, [initialized, owner]);
}
