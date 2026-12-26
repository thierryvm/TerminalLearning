/**
 * Platform context — THI-148 (V1.0.1).
 *
 * Static, public-only overview of the Terminal Learning curriculum, injected
 * into the AI tutor's user message as a `<platform_context>` block alongside
 * `<lesson_context>`. Lets the tutor answer meta-platform questions ("how
 * many modules?", "which environments are supported?", "where do I find the
 * git module?") without leaking any per-user data.
 *
 * TRUST BOUNDARY: this content is derived from `curriculum.ts` at call time —
 * pure curriculum data, never user input today. Same trust class as
 * `lessonContext` in `src/lib/ai/useAiTutor.ts` (see comment line 147-156
 * there). No PII, no progress, no consent block crossed.
 *
 * Defense-in-depth (`prompt-guardrail-auditor` C1, 2026-05-09): module titles
 * are passed through `escapeDelimiters()` even though the data is currently
 * dev-controlled, to harden against a future where users author or rename
 * modules (V1.5+ custom curriculum). Cost: ~zero. Benefit: removes a
 * structural fragility the audit flagged before it can become real.
 *
 * `userProgress` (% completion, current lesson, completed lessons) is
 * EXPLICITLY out of scope V1.0.1 — that lives behind THI-142 V1.5 with its
 * own consent bump (see ADR-005 + future ADR-008).
 *
 * Output shape is structural English (deterministic, snapshot-friendly). The
 * LLM translates to the learner's language at inference time.
 */
import { escapeDelimiters } from '@/lib/ai/sanitizer';

import { CAREER_PATHS } from './careerPaths';
import { curriculumOutline as curriculum } from './curriculumOutline';
import { lessonTitle, moduleTitle } from '../i18n/curriculum';
import type { Locale } from '../i18n/locale';
import { UNIX_ONLY } from './unixOnly';

const SUPPORTED_ENVS = ['linux', 'macos', 'windows'] as const;

/**
 * What the simulated terminal does and does not do. Replayed against the
 * engine in platformContext.test.ts, so this cannot drift from it.
 */
export const NOT_SIMULATED_COMMANDS = ['less', 'jq', 'docker'] as const;

/** The equivalent, without the sample file: this text travels with every question. */
export const shortEquivalent = (powershell: string): string => powershell.replace(/ Documents\\notes\.txt/g, '');

const FACTS: readonly string[] = [
  'How it works:',
  '  * Modules open in order: each one asks for its prerequisites. "Tout débloquer" (English: "Unlock everything") on the /app page opens them all.',
  '  * Free, no account needed; an account saves the work across devices.',
  '  * Other pages: /app/reference (command reference), /parcours (career paths, each ending with an exam), /et-apres (what to do next, real labs), /app/settings (AI tutor key and model).',
  'Simulated terminal (runs in the page, never touches the real computer):',
  `  * Not simulated: case and select in bash and zsh, switch and try in PowerShell, ${NOT_SIMULATED_COMMANDS.join(', ')}. They exist on a real one.`,
  '  * Simulated in part: conditions, loops and functions in scripts, sed, awk, and the CSV commands of PowerShell.',
  '  * python3 (Windows: python) is real, without pip.',
  '  * Editors: nano and vim (Windows: edit; nano and vim once installed with winget). Also apt, brew, winget and local accounts.',
  '  * Services too: systemctl, launchctl (list, kickstart), the *-Service cmdlets.',
  `  * Windows is PowerShell. Absent there, as on a real one (→ what to type instead): ${[...UNIX_ONLY].map(([unix, powershell]) => `${unix} → ${shortEquivalent(powershell)}`).join('; ')}.`,
];

/**
 * Build the `<platform_context>` payload string. Pure: same curriculum and
 * locale → same output, byte-for-byte.
 */
export function buildPlatformContext(locale: Locale = 'fr'): string {
  const moduleLines = curriculum
    .map((m, idx) => {
      const level = m.level ?? 1;
      const count = m.lessons.length;
      const lessonsLabel = count === 1 ? 'lesson' : 'lessons';
      // Defense-in-depth: escape any structural delimiter that might appear in
      // a future user-controlled module title (cf. file-level comment).
      const safeTitle = escapeDelimiters(moduleTitle(m, locale));
      const lessons = m.lessons.map((l) => escapeDelimiters(lessonTitle(m.id, l, locale))).join(' | ');
      return `  ${idx + 1}. ${safeTitle} (Level ${level}, ${count} ${lessonsLabel}): ${lessons}`;
    })
    .join('\n');

  // Career paths (13-14 Dec 2026): public, static data from careerPaths.ts.
  // Lets the tutor answer "which modules first for data / support / …?" with
  // the same order as the /parcours pages. Module numbers refer to the list
  // above, so each path costs one short line. Which path a learner follows
  // stays on their device and is NOT sent (no consent change).
  const pathLines = CAREER_PATHS.map((p) => {
    const numbers = p.steps
      .map((step) => curriculum.findIndex((m) => m.id === step.moduleId) + 1)
      .filter((n) => n > 0);
    return `  - ${escapeDelimiters(p.title)}: modules ${numbers.join(', ')}`;
  }).join('\n');

  return [
    'Terminal Learning — overview',
    `Total modules: ${curriculum.length}`,
    `Total lessons: ${curriculum.reduce((total, mod) => total + mod.lessons.length, 0)}`,
    `Available environments: ${SUPPORTED_ENVS.join(', ')}`,
    'Modules:',
    moduleLines,
    'Career paths (page /parcours, same modules in a useful order for each job):',
    pathLines,
    ...FACTS,
  ].join('\n');
}
