import { useProgress } from '@/app/context/ProgressContext';
import { useFreeAccess } from '@/app/lib/freeAccess';
import { missingLessons, OUTAGE_LESSONS } from '@/lib/machine/outageLessons';
import type { OutageId } from '@/lib/machine/outages';

/** An outage opens like a module: once its lessons are done (and then for good), or in free access. */
export function useOutageAccess() {
  const { isLessonEarned } = useProgress();
  const freeAccess = useFreeAccess();
  const missing = (id: OutageId) => (freeAccess ? 0 : missingLessons(id, isLessonEarned).length);
  return { missing, noneOpen: (Object.keys(OUTAGE_LESSONS) as OutageId[]).every((id) => missing(id) > 0) };
}
