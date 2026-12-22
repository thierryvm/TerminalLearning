/**
 * Empty conversation: what the tutor is for, and a few questions to tap. A
 * beginner in front of an empty box often does not know what to ask.
 */
import { AI_TUTOR_COPY } from '@/app/i18n/aiTutor';
import { useLocale } from '@/app/i18n/locale';

import { Button } from '../../ui/button';

export type StarterSet = 'lesson' | 'lessonNoExercise' | 'platform' | 'teacher';

interface Props {
  set: StarterSet;
  onAsk: (question: string) => void;
}

export function TutorStarters({ set, onAsk }: Props) {
  const t = AI_TUTOR_COPY[useLocale()].list;
  const inLesson = set === 'lesson' || set === 'lessonNoExercise';
  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-y-auto p-4">
      {/* mt-auto, not justify-end: what overflows upwards could not be scrolled to. */}
      <div className="mt-auto flex flex-col gap-4">
      <div className="space-y-1.5">
        <p className="text-base font-semibold text-[var(--github-text-primary)]">{inLesson ? t.empty : t.emptyPlatform}</p>
        {inLesson && <p className="text-sm text-[var(--github-text-secondary)]">{t.knowsLesson}</p>}
      </div>
      <ul className="flex flex-col gap-2" aria-label={t.startersAria}>
        {t.starters[set].map((question) => (
          <li key={question}>
            <Button
              type="button"
              variant="ghost-gh"
              onClick={() => onAsk(question)}
              className="h-auto min-h-11 w-full justify-start whitespace-normal rounded-lg px-3 py-2 text-left text-sm font-normal"
            >
              {question}
            </Button>
          </li>
        ))}
      </ul>
      </div>
    </div>
  );
}
