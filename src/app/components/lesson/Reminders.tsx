/**
 * The reminders of a lesson, between its theory and its exercise: what the
 * exercise reuses from earlier lessons (data/reminders). A mission folds them:
 * finding the right tool alone is what it trains, the help stays one tap away.
 */
import type { ReactNode } from 'react';
import { ChevronRight, History } from 'lucide-react';
import { Link } from 'react-router';
import { getLessonById, type EnvId } from '../../data/curriculum';
import { showAccount } from '../../data/commands/account';
import { remindersOf, type Reminder } from '../../data/reminders';
import { APP_COPY } from '../../i18n/app';
import { lessonTitle } from '../../i18n/curriculum';
import { useLocale } from '../../i18n/locale';
import { localizePath } from '../../i18n/paths';
import { renderInlineMarkdown } from '@/lib/renderInlineMarkdown';

const LINK = 'inline-flex items-center min-h-11 md:pointer-fine:min-h-0 text-xs text-emerald-400 underline hover:text-emerald-300 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/50';

function Item({ reminder, account }: { reminder: Reminder; account?: string }) {
  const locale = useLocale();
  const t = APP_COPY[locale].lesson;
  const lesson = getLessonById(reminder.moduleId, reminder.lessonId);
  return (
    <li>
      <code className="block w-fit max-w-full rounded bg-[var(--github-bg)] px-2 py-0.5 font-mono text-xs text-[#a5d6ff] whitespace-pre-wrap break-words">{showAccount(reminder.example, account)}</code>
      <p className="mt-1 text-sm leading-relaxed text-[var(--github-text-primary)]">{renderInlineMarkdown(showAccount(reminder.text[locale], account))}</p>
      {lesson && (
        <Link to={localizePath(`/app/learn/${reminder.moduleId}/${reminder.lessonId}`, locale)} className={LINK}>
          {t.reminderLesson(lessonTitle(reminder.moduleId, lesson, locale))}
        </Link>
      )}
    </li>
  );
}

export function Reminders({ moduleId, lessonId, env, account }: { moduleId: string; lessonId: string; env: EnvId; account?: string }) {
  const t = APP_COPY[useLocale()].lesson;
  const reminders = remindersOf(moduleId, lessonId, env);
  if (reminders.length === 0) return null;
  const list: ReactNode = (
    <ul role="list" className="mt-3 space-y-3">
      {reminders.map((r) => <Item key={r.id} reminder={r} account={account} />)}
    </ul>
  );
  const box = 'tl-callout tl-callout-info mt-4 rounded-lg py-3 pl-4 pr-3';
  if (lessonId.startsWith('mission')) {
    return (
      <details className={`group ${box}`}>
        <summary className="cursor-pointer min-h-11 md:pointer-fine:min-h-0 flex items-center gap-2 text-sm text-[var(--github-text-primary)] rounded outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/60">
          <History className="size-4 shrink-0" aria-hidden="true" />
          {t.remindersFolded(reminders.length)}
          <ChevronRight className="size-4 shrink-0 ml-auto transition-transform group-open:rotate-90" aria-hidden="true" />
        </summary>
        {list}
      </details>
    );
  }
  return (
    <section aria-label={t.remindersTitle} className={box}>
      <h2 className="flex items-center gap-2 text-sm font-medium text-[var(--github-text-primary)]">
        <History className="size-4 shrink-0" aria-hidden="true" />
        {t.remindersTitle}
      </h2>
      {list}
    </section>
  );
}
