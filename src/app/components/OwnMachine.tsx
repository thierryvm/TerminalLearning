/** "Your own Linux": the virtual machine section of /et-apres. Words in i18n/nextStepsMachine.ts. */
import { ExternalLink } from 'lucide-react';
import type { Locale } from '../i18n/locale';
import type { OsId } from '../i18n/nextSteps';
import { OWN_MACHINE_COPY } from '../i18n/nextStepsMachine';
import { CommandList } from './NextStepsCommands';
import { linkFocus, OS_ORDER } from './nextStepsShared';
import { Card } from './ui/card';

export function OwnMachine({ locale, osNames }: { locale: Locale; osNames: Record<OsId, { name: string }> }) {
  const t = OWN_MACHINE_COPY[locale];
  const quiet = 'text-sm text-[var(--github-text-secondary)] leading-relaxed';
  return (
    <section id="machine" aria-labelledby="machine-title" className="scroll-mt-6">
      <h2 id="machine-title" className="text-xl font-semibold text-[var(--github-text-primary)] mb-2">{t.title}</h2>
      <p className={`${quiet} mb-3 max-w-2xl`}>{t.intro}</p>
      <p className={`${quiet} mb-6 max-w-2xl`}>{t.what}</p>

      <h3 className="font-semibold text-[var(--github-text-primary)] mb-3">{t.install.title}</h3>
      <ul className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {OS_ORDER.map((id) => (
          <li key={id}>
            <Card variant="tl-surface" className="h-full p-4">
              <h4 className="font-semibold text-[var(--github-text-primary)]">{osNames[id].name}</h4>
              <p className="text-xs text-[var(--github-text-secondary)]">{t.install.os[id].needs}</p>
              <ol className="mt-2 list-decimal pl-5 space-y-1.5 text-sm leading-relaxed text-[var(--github-text-secondary)]">
                {t.install.os[id].steps.map((step) => <li key={step}>{step}</li>)}
              </ol>
            </Card>
          </li>
        ))}
      </ul>
      <a
        href={t.install.link.href}
        target="_blank"
        rel="noopener noreferrer"
        className={`mt-3 mb-6 inline-flex items-center gap-1.5 min-h-11 text-sm font-medium text-emerald-400 hover:text-emerald-300 ${linkFocus}`}
      >
        {t.install.link.label}
        <ExternalLink size={13} aria-hidden="true" />
      </a>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <CommandList label={t.host.label} prompt=">" items={t.host.items} />
        <CommandList label={t.guest.label} prompt="$" items={t.guest.items} />
      </div>
      <p className={`${quiet} mt-4`}>{t.outro}</p>
    </section>
  );
}
