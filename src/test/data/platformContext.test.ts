/**
 * Tests for src/app/data/platformContext.ts — THI-148.
 *
 * Verifies the platform overview block is:
 *  - deterministic (same input → same string)
 *  - statistics-accurate (matches curriculum.ts state)
 *  - leak-free (no PII, no progress, no validator code, no exercise content)
 *
 * If curriculum.ts gets a new module, the count assertions break — that is
 * intentional, force the author to acknowledge the bump.
 */
import { describe, expect, it } from 'vitest';

import { buildPlatformContext, NOT_SIMULATED_COMMANDS, shortEquivalent } from '@/app/data/platformContext';
import { editorKind } from '@/app/data/commands/editorCommand';
import { createInitialState, processCommand } from '@/app/data/terminalEngine';
import { UNIX_ONLY } from '@/app/data/unixOnly';
import { lessonTitle } from '@/app/i18n/curriculum';
import { curriculum, getTotalLessons } from '@/app/data/curriculum';
import { CAREER_PATHS } from '@/app/data/careerPaths';

describe('buildPlatformContext — shape', () => {
  it('starts with the deterministic header', () => {
    const out = buildPlatformContext();
    expect(out.startsWith('Terminal Learning — overview\n')).toBe(true);
  });

  it('reports the live module count from curriculum.ts', () => {
    const out = buildPlatformContext();
    expect(out).toContain(`Total modules: ${curriculum.length}`);
  });

  it('reports the live total lesson count from curriculum.ts', () => {
    const out = buildPlatformContext();
    expect(out).toContain(`Total lessons: ${getTotalLessons()}`);
  });

  it('lists exactly the three supported environments', () => {
    const out = buildPlatformContext();
    expect(out).toContain('Available environments: linux, macos, windows');
  });

  it('contains every module title in order', () => {
    const out = buildPlatformContext();
    const lines = out.split('\n');
    const moduleLines = lines.filter((l) => /^ {2}\d+\. /.test(l));
    expect(moduleLines).toHaveLength(curriculum.length);
    for (let i = 0; i < curriculum.length; i++) {
      expect(moduleLines[i]).toContain(curriculum[i].title);
      expect(moduleLines[i]).toMatch(/Level \d, \d+ lessons?/);
    }
  });
});

describe('buildPlatformContext — editors', () => {
  it('names the editors each system really opens', () => {
    expect(buildPlatformContext()).toContain('Editors: nano and vim (Windows: edit; nano and vim once installed with winget).');
    const fresh = createInitialState();
    for (const env of ['linux', 'macos'] as const) {
      expect(editorKind('nano', fresh, env)).not.toBeNull();
      expect(editorKind('vim', fresh, env)).toBe('vim');
    }
    expect(editorKind('edit', fresh, 'windows')).toBe('edit');
    expect(editorKind('nano', fresh, 'windows')).toBeNull();
    expect(editorKind('vim', fresh, 'windows')).toBeNull();
    const add = (id: string, state: typeof fresh) => processCommand(state, `winget install --id ${id} -e`, 'windows').newState;
    const equipped = add('vim.vim', add('GNU.Nano', fresh));
    expect(editorKind('nano', equipped, 'windows')).toBe('nano');
    expect(editorKind('vim', equipped, 'windows')).toBe('vim');
  });
});

describe('buildPlatformContext — determinism', () => {
  it('returns the same byte-for-byte string on repeated calls', () => {
    const a = buildPlatformContext();
    const b = buildPlatformContext();
    expect(a).toBe(b);
  });
});

describe('buildPlatformContext — privacy guards', () => {
  // The block ships INSIDE the user message to the LLM. Anything that leaks
  // here gets shipped to whichever provider the learner chose. V1.0.1 is
  // explicit: NO progress, NO PII, NO validator hints. THI-142 V1.5 will
  // re-open this with a new consent bump (ADR-008).
  const out = buildPlatformContext();

  it('does not contain "progress" / "completion" / "score"', () => {
    expect(out).not.toMatch(/progress/i);
    expect(out).not.toMatch(/completion/i);
    expect(out).not.toMatch(/score/i);
  });

  it('does not contain user / email / id / userid / cookie tokens', () => {
    // `query user` is the PowerShell-side equivalent of `who`: a command, not a person.
    expect(out.replace('→ query user', '')).not.toMatch(/\buser\b/i);
    expect(out).not.toMatch(/email/i);
    expect(out).not.toMatch(/cookie/i);
    expect(out).not.toMatch(/\buserId\b/i);
  });

  it('does not embed full lesson exercise text', () => {
    // Pick an exercise instruction string from the live curriculum and assert
    // it does not leak into the overview block.
    const firstExercise = curriculum[0]?.lessons[0]?.exercise?.instruction ?? '';
    if (firstExercise.length > 0) {
      expect(out).not.toContain(firstExercise);
    }
  });

  it('does not embed validator function names', () => {
    expect(out).not.toMatch(/validate[A-Z]\w+/);
  });
});

describe('buildPlatformContext — delimiter-injection defense (THI-148 C1)', () => {
  // Defense-in-depth: even though curriculum.ts is dev-controlled today, the
  // prompt-guardrail-auditor C1 finding (2026-05-09) requires escapeDelimiters
  // on every value injected inside <platform_context>. The DELIMITER_RX in
  // sanitizer.ts must include `platform_context` so any malicious title that
  // ever leaks into the curriculum is neutralised before the LLM sees it.

  it('does not contain a raw closing </platform_context> token in the output', () => {
    // Were any future user-influenced title to inject one, escapeDelimiters()
    // would convert it to `&lt;/platform_context&gt;`. The current curriculum
    // contains none, so the assembled payload (which carries the OPEN tag
    // injected by useAiTutor, not by buildPlatformContext) holds zero raw
    // `</platform_context>` produced by buildPlatformContext itself.
    const out = buildPlatformContext();
    expect(out).not.toMatch(/<\/platform_context>/i);
  });

  it('does not contain raw <user_question> / <lesson_context> tokens', () => {
    const out = buildPlatformContext();
    expect(out).not.toMatch(/<\/?user_question>/i);
    expect(out).not.toMatch(/<\/?lesson_context>/i);
  });
});

describe('buildPlatformContext — career paths', () => {
  it('lists every career path with its modules in path order', () => {
    const out = buildPlatformContext();
    const pathLines = out.split('\n').filter((l) => l.startsWith('  - '));
    expect(pathLines).toHaveLength(CAREER_PATHS.length);
    CAREER_PATHS.forEach((path, i) => {
      const numbers = path.steps.map((s) => curriculum.findIndex((m) => m.id === s.moduleId) + 1);
      expect(numbers.every((n) => n > 0)).toBe(true);
      expect(pathLines[i]).toBe(`  - ${path.title}: modules ${numbers.join(', ')}`);
    });
    expect(out).toContain('page /parcours');
  });
});

describe('buildPlatformContext — lessons and simulator facts', () => {
  it('names every lesson, in the language of the page', () => {
    for (const locale of ['fr', 'en'] as const) {
      const out = buildPlatformContext(locale);
      for (const mod of curriculum) {
        for (const lesson of mod.lessons) expect(out).toContain(lessonTitle(mod.id, lesson, locale));
      }
    }
  });

  it('says what the simulator does not do, and the engine agrees', () => {
    const out = buildPlatformContext();
    for (const cmd of NOT_SIMULATED_COMMANDS) {
      expect(out).toContain(cmd);
      const { lines } = processCommand(createInitialState(), cmd, 'linux');
      expect(lines.map((l) => l.text).join('\n'), cmd).toMatch(/introuvable|not found|simul/i);
    }
    for (const [unix, powershell] of UNIX_ONLY) {
      expect(out).toContain(`${unix} → ${shortEquivalent(powershell)}`);
      const { lines } = processCommand(createInitialState(), unix, 'windows');
      expect(lines.map((l) => l.text).join('\n'), unix).toContain(powershell);
    }
  });

  it('stays small: it travels with every question, on the key of the learner', () => {
    // 134 lesson titles take 5,000 of them: a new lesson costs about ten tokens a question.
    expect(buildPlatformContext('fr').length).toBeLessThan(9500);
    expect(buildPlatformContext('en').length).toBeLessThan(9500);
  });
});
