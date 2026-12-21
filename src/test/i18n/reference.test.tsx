/**
 * The command Reference in English (/en/app/reference and one page per
 * command). The French catalogue (data/commandCatalogue.ts and
 * data/commandExamples.ts) is the original; i18n/reference lays an English
 * text over each French one. These tests require that nothing is missing,
 * that what is typed in a terminal never changes, that the imposed vocabulary
 * is used, and that both languages draw the same page.
 */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';
import { CommandReference } from '../../app/components/CommandReference';
import { allCommands, categoryColors, commandSlug, OS_ORDER, type SelectedEnv } from '../../app/components/reference/CommandDetails';
import { CommandIndexContent, CommandPage } from '../../app/components/reference/CommandPage';
import { CompetencyFramework } from '../../app/components/paths/CompetencyFramework';
import { CAREER_PATHS } from '../../app/data/careerPaths';
import { commandCatalogue } from '../../app/data/commandCatalogue';
import { commandPageSeo, referenceSeo } from '../../app/data/pageSeo';
import { LocaleProvider, type Locale } from '../../app/i18n/locale';
import {
  localizeCategory, localizeCategoryLabel, localizeCommand, localizeDocLabel, localizeFlatCommand, localizePlaceholders,
  PLACEHOLDERS, REFERENCE_EN,
} from '../../app/i18n/reference';
import { REFERENCE_COPY } from '../../app/i18n/reference/copy';
import { auditPairs, frenchLeftovers, pairsOf, skeleton, wordsOf, type Pair } from './toolkit';

const env: { selected: SelectedEnv } = { selected: 'linux' };
vi.mock('../../app/context/EnvironmentContext', () => ({ useEnvironment: () => ({ selectedEnv: env.selected }) }));
vi.mock('@/lib/hooks/useUserRole', () => ({ useUserRole: () => ({ role: null, loading: false }) }));
vi.mock('../../app/components/ai/AiTutorPanel', () => ({ AiTutorPanel: () => null, isAiTutorEnabled: () => false }));
vi.mock('../../app/components/NotFound', () => ({ NotFound: () => <p>not-found</p> }));

afterEach(() => {
  cleanup();
  env.selected = 'linux';
});

/**
 * The practice files of the simulator are French in every language, so an
 * explanation may quote what a file holds (« Fin du fichier », « Tâches »).
 * Such a quote must be word for word the French one; it is then set aside
 * before looking for French left in the English text.
 */
const quotedEn = (text: string) => (text.match(/"[^"]+"/g) ?? []).map((q) => q.slice(1, -1));
/** French quotes « … », and the straight ones French keeps around code and shell messages. */
const quotedFr = (text: string) => [...(text.match(/« [^»]+ »/g) ?? []).map((q) => q.slice(2, -2)), ...quotedEn(text)];

/**
 * Two words the lexicon reads in their usual sense and that mean something
 * else here: « code de sortie » is the exit code, not an output.
 */
const OTHER_SENSES: [RegExp, RegExp][] = [[/codes? de sortie/g, /exit codes?/g]];

function withoutQuotesAndOtherSenses(pair: Pair): Pair {
  let { fr, en } = pair;
  const kept = quotedEn(en).filter((q) => quotedFr(fr).includes(q));
  for (const q of kept) {
    fr = fr.replace(`« ${q} »`, '§').replace(`"${q}"`, '§');
    en = en.replace(`"${q}"`, '§');
  }
  for (const [french, english] of OTHER_SENSES) {
    if ((fr.match(french) ?? []).length !== (en.match(english) ?? []).length) continue;
    fr = fr.replace(french, '§');
    en = en.replace(english, '§');
  }
  return { ...pair, fr, en };
}

/** Every French quote kept in an English explanation, to set aside on a rendered page too. */
function keptQuotes(): string[] {
  return [...new Set(catalogueText().pairs.flatMap((pair) => quotedEn(pair.en).filter((q) => quotedFr(pair.fr).includes(q))))];
}

/**
 * The words of a rendered English page, without what is rightly French on it:
 * the example command lines (they run on the French practice files and are
 * proven identical to the French ones below) and the quotes of those files.
 */
function englishWords(container: Element): string {
  const copy = container.cloneNode(true) as Element;
  copy.querySelectorAll('pre').forEach((example) => example.remove());
  return keptQuotes().reduce((text, quote) => text.split(`"${quote}"`).join('§'), wordsOf(copy));
}

/** Every French text of the catalogue beside its English, by where it lives. */
function catalogueText(): { pairs: Pair[]; problems: string[] } {
  const pairs: Pair[] = [];
  const problems: string[] = [];
  for (const category of commandCatalogue) {
    const en = REFERENCE_EN[category.id];
    if (!en) {
      problems.push(`category ${category.id} has no English`);
      continue;
    }
    pairs.push({ key: `${category.id}.label`, fr: category.label, en: en.label });
    if (en.ideas.length !== category.exerciseIdeas.length) {
      problems.push(`${category.id}: ${category.exerciseIdeas.length} exercise ideas in French, ${en.ideas.length} in English`);
    }
    category.exerciseIdeas.forEach((idea, i) => pairs.push({ key: `${category.id}.ideas[${i}]`, fr: idea, en: en.ideas[i] ?? '' }));
    for (const cmd of category.commands) {
      const key = `${category.id}.${cmd.id}`;
      const text = en.commands[cmd.id];
      if (!text) {
        problems.push(`${key} has no English`);
        continue;
      }
      pairs.push({ key: `${key}.summary`, fr: cmd.summary, en: text.summary });
      if (text.errors.length !== cmd.commonErrors.length) {
        problems.push(`${key}: ${cmd.commonErrors.length} errors in French, ${text.errors.length} in English`);
      }
      cmd.commonErrors.forEach((error, i) => pairs.push({ key: `${key}.errors[${i}]`, fr: error, en: text.errors[i] ?? '' }));
      if (text.examples.length !== cmd.examples.length) {
        problems.push(`${key}: ${cmd.examples.length} examples in French, ${text.examples.length} in English`);
      }
      cmd.examples.forEach((example, i) =>
        pairs.push({ key: `${key}.examples[${i}] (${example.command})`, fr: example.explanation, en: text.examples[i] ?? '' }),
      );
    }
    for (const id of Object.keys(en.commands)) {
      if (!category.commands.some((cmd) => cmd.id === id)) problems.push(`${category.id}.${id} is in English only`);
    }
  }
  for (const id of Object.keys(REFERENCE_EN)) {
    if (!commandCatalogue.some((category) => category.id === id)) problems.push(`category ${id} is in English only`);
  }
  return { pairs, problems };
}

describe('command reference: every text has its English', () => {
  it('covers every category, command, error, example and exercise idea, and nothing more', () => {
    const { pairs, problems } = catalogueText();
    expect(problems).toEqual([]);
    // A guard on the guard: the catalogue really went through it.
    expect(pairs.length).toBeGreaterThan(allCommands.length * 3);
    expect(pairs.filter((p) => p.en.trim() === '').map((p) => p.key)).toEqual([]);
  });

  it('keeps the meaning: no French left, same numbers, imposed vocabulary', () => {
    const { pairs } = catalogueText();
    expect(auditPairs(pairs.map(withoutQuotesAndOtherSenses))).toEqual([]);
  });

  it('quotes a practice file word for word, and only then', () => {
    // The list is short and read by a human: a new quote must be added here knowingly.
    // Lines of documents/notes.txt, real messages of a shell, and a pattern typed in a command.
    expect(keptQuotes().sort()).toEqual([
      '*.md', '*.txt', '1 hour ago', 'Directory not empty', 'Fin du fichier', 'Permission denied', 'Pratiquer', 'Tâ', 'Tâches', 'yyyy-MM-dd HH:mm',
    ]);
    for (const pair of catalogueText().pairs) {
      expect(quotedEn(pair.en).length, pair.key).toBe(quotedFr(pair.fr).length);
    }
  });

  it('counts in each language as that language counts: « 0 commande », "0 commands"', () => {
    expect([0, 1, 2].map(REFERENCE_COPY.fr.count)).toEqual([
      '0 commande sur ton environnement', '1 commande sur ton environnement', '2 commandes sur ton environnement',
    ]);
    expect([0, 1, 2].map(REFERENCE_COPY.en.count)).toEqual([
      '0 commands in your environment', '1 command in your environment', '2 commands in your environment',
    ]);
  });

  it('translates the words of the pages themselves', () => {
    expect(auditPairs(pairsOf(REFERENCE_COPY.fr, REFERENCE_COPY.en))).toEqual([]);
  });
});

/** What a learner types: options (-l, --all, -Force) and the words of the command line. */
const options = (text: string) => text.match(/(?<![\p{L}\p{N}])--?[A-Za-z][\w-]*/gu) ?? [];
const sorted = (list: string[]) => [...list].sort();
/** Pieces of a command line that are clearly code: a dot, a dash, a slash, a capital inside, a digit… */
const codeTokens = (command: string) =>
  [...new Set(command.split(/[\s"'|;()<>=,]+/))].filter((token) => token.length > 2 && /[^a-zà-ÿ]/.test(token));
const mentions = (text: string, token: string) => text.includes(token);

describe('command reference: what is typed never changes', () => {
  it('leaves the command lines, the variants and the links of every command untouched', () => {
    for (const category of commandCatalogue) {
      for (const cmd of category.commands) {
        const en = localizeCommand(category.id, cmd, 'en');
        expect(en.id).toBe(cmd.id);
        // The variants by system: same system, same shell, same form but for its placeholders.
        expect(en.variants.map(({ command: _form, ...rest }) => rest)).toEqual(cmd.variants.map(({ command: _form, ...rest }) => rest));
        expect(en.compatibility).toEqual(cmd.compatibility);
        expect(en.notSimulatedOn).toEqual(cmd.notSimulatedOn);
        expect(en.examples.map((e) => e.command)).toEqual(cmd.examples.map((e) => e.command));
        expect(en.examples.map((e) => e.environments)).toEqual(cmd.examples.map((e) => e.environments));
        expect(en.officialDocs?.map((d) => d.url)).toEqual(cmd.officialDocs?.map((d) => d.url));
        // French is given back as the catalogue holds it.
        expect(localizeCommand(category.id, cmd, 'fr')).toBe(cmd);
      }
    }
  });

  it('renames a command only to translate the French « et » of its name', () => {
    const renamed: string[] = [];
    for (const category of commandCatalogue) {
      for (const cmd of category.commands) {
        const en = localizeCommand(category.id, cmd, 'en');
        if (en.name === cmd.name) continue;
        renamed.push(cmd.id);
        expect(en.name, cmd.id).toBe(cmd.name.replace(' et ', ' and '));
      }
    }
    // A French name with « et » must be among them.
    const french = allCommands.filter((cmd) => / et /.test(cmd.name)).map((cmd) => cmd.id);
    expect(sorted(renamed)).toEqual(sorted(french));
  });

  /** French placeholder words of the command forms, listed here by hand: none may be left in English. */
  const FRENCH_PLACEHOLDER =
    /(?<![\p{L}])(?:fichiers?|dossiers?|commandes?|nomcommande|chemin|motif|ancien|nouveau|texte|nom|paquet|valeur|serveur|séparateur|champs|utilisateur|groupe|h[oô]te|domaine|clé|branche)(?![\p{L}])/iu;

  it('changes only the placeholders of a syntax line, always with the same English word', () => {
    const problems: string[] = [];
    for (const category of commandCatalogue) {
      for (const cmd of category.commands) {
        const en = localizeCommand(category.id, cmd, 'en').syntax;
        const fr = cmd.syntax;
        if (FRENCH_PLACEHOLDER.test(en)) problems.push(`${cmd.id}: French placeholder left (${en})`);
        problems.push(...frenchLeftovers(en).map((hit) => `${cmd.id}: French left in the syntax (${hit})`));
        // .gitignore has no command: its "syntax" is a sentence, checked as a sentence.
        if (fr.startsWith('#')) {
          expect(en.startsWith('#') && en !== fr, cmd.id).toBe(true);
          continue;
        }
        // The English line, written by hand, is the French one with each placeholder in English: nothing else moved.
        if (en !== localizePlaceholders(fr)) problems.push(`${cmd.id}: expected « ${localizePlaceholders(fr)} », found « ${en} »`);
        if (JSON.stringify(options(fr)) !== JSON.stringify(options(en))) problems.push(`${cmd.id}: options differ (${fr} / ${en})`);
      }
    }
    expect(problems).toEqual([]);
  });

  it('changes only the placeholders of the variants by system', () => {
    const problems: string[] = [];
    let changed = 0;
    for (const category of commandCatalogue) {
      for (const cmd of category.commands) {
        const en = localizeCommand(category.id, cmd, 'en');
        cmd.variants.forEach((variant, i) => {
          const form = en.variants[i].command;
          if (form !== variant.command) changed++;
          if (FRENCH_PLACEHOLDER.test(form)) problems.push(`${cmd.id}: French placeholder left (${form})`);
          problems.push(...frenchLeftovers(form).map((hit) => `${cmd.id}: French left in a variant (${form}: ${hit})`));
          // Word by word: a piece either is unchanged or was a placeholder of the table.
          const frPieces = variant.command.split(/(?<![\p{L}-])|(?![\p{L}-])/u);
          const enPieces = form.split(/(?<![\p{L}-])|(?![\p{L}-])/u);
          if (frPieces.length !== enPieces.length) problems.push(`${cmd.id}: shape differs (${variant.command} / ${form})`);
          frPieces.forEach((piece, j) => {
            if (piece !== enPieces[j] && PLACEHOLDERS[piece] !== enPieces[j]) problems.push(`${cmd.id}: « ${piece} » became « ${enPieces[j]} »`);
          });
        });
      }
    }
    expect(problems).toEqual([]);
    expect(changed).toBeGreaterThan(20);
  });

  it('never turns code into a placeholder', () => {
    expect(localizePlaceholders('Set-Alias -Name nom -Value commande')).toBe('Set-Alias -Name name -Value command');
    expect(localizePlaceholders('scp fichier.txt user@serveur:/home/user/')).toBe('scp file.txt user@server:/home/user/');
    expect(localizePlaceholders('where nomcommande')).toBe('where commandname');
    expect(localizePlaceholders('printenv [NOM]')).toBe('printenv [NAME]');
    // Options and real names that only look like a placeholder stay as typed.
    expect(localizePlaceholders('Select-String -Pattern motif -Path fichier.txt')).toBe('Select-String -Pattern pattern -Path file.txt');
    expect(localizePlaceholders('git config user.name')).toBe('git config user.name');
    expect(localizePlaceholders('cp source dest')).toBe('cp source dest');
  });

  it('names in English the same options and the same pieces of the command line as in French', () => {
    const problems: string[] = [];
    for (const category of commandCatalogue) {
      for (const cmd of category.commands) {
        const en = localizeCommand(category.id, cmd, 'en');
        cmd.examples.forEach((example, i) => {
          const fr = example.explanation;
          const english = en.examples[i].explanation;
          const where = `${cmd.id} « ${example.command} »`;
          if (JSON.stringify(sorted(options(fr))) !== JSON.stringify(sorted(options(english)))) {
            problems.push(`${where}: options ${JSON.stringify(options(fr))} / ${JSON.stringify(options(english))}`);
          }
          for (const token of codeTokens(example.command)) {
            if (mentions(fr, token) !== mentions(english, token)) problems.push(`${where}: « ${token} » is named in one language only`);
          }
        });
      }
    }
    expect(problems).toEqual([]);
  });

  it('translates the French words of the documentation labels and nothing else', () => {
    for (const cmd of allCommands) {
      for (const doc of cmd.officialDocs ?? []) {
        const en = localizeDocLabel(doc.label, 'en');
        expect(frenchLeftovers(en), doc.label).toEqual([]);
        expect(en).not.toMatch(/officiel|manuel/i);
        expect(localizeDocLabel(doc.label, 'fr')).toBe(doc.label);
        // The site and the command before the dash are names: same in both.
        expect(en.split(' — ')[0]).toBe(doc.label.split(' — ')[0]);
      }
    }
    expect(localizeDocLabel('git-scm.com — git add (officiel)', 'en')).toBe('git-scm.com — git add (official)');
    expect(localizeDocLabel('GNU Tar — manuel', 'en')).toBe('GNU Tar — manual');
    expect(localizeDocLabel('curl.se — manpage officielle', 'en')).toBe('curl.se — official manpage');
  });

  it('gives a whole category in English, exercise ideas included', () => {
    for (const category of commandCatalogue) {
      const en = localizeCategory(category, 'en');
      expect(en.id).toBe(category.id);
      expect(en.label).toBe(localizeCategoryLabel(category, 'en'));
      expect(en.exerciseIdeas).toEqual(REFERENCE_EN[category.id].ideas);
      expect(en.commands.map((c) => c.id)).toEqual(category.commands.map((c) => c.id));
      expect(en.prerequisites).toEqual(category.prerequisites);
      expect(localizeCategory(category, 'fr')).toBe(category);
    }
  });
});

function drawReference(locale: Locale) {
  const prefix = locale === 'en' ? '/en' : '';
  return render(
    <MemoryRouter initialEntries={[`${prefix}/app/reference`]}>
      <LocaleProvider locale={locale}>
        <CommandReference />
      </LocaleProvider>
    </MemoryRouter>,
  );
}

function drawCommand(locale: Locale, slug: string) {
  const prefix = locale === 'en' ? '/en' : '';
  return render(
    <MemoryRouter initialEntries={[`${prefix}/app/reference/${slug}`]}>
      <LocaleProvider locale={locale}>
        <Routes>
          <Route path={`${prefix}/app/reference/:commandSlug`} element={<CommandPage />} />
          <Route path="*" element={<p>elsewhere</p>} />
        </Routes>
      </LocaleProvider>
    </MemoryRouter>,
  );
}

/** Opens every card of the list, one after the other, and gives what each showed. */
function openEach(container: HTMLElement, read: (el: HTMLElement) => string): string[] {
  const seen: string[] = [];
  const count = container.querySelectorAll('button[aria-expanded]').length;
  for (let i = 0; i < count; i++) {
    fireEvent.click(container.querySelectorAll('button[aria-expanded]')[i]);
    seen.push(read(container));
  }
  return seen;
}

describe('command reference: the list is the same page in both languages', () => {
  // Each of these draws the whole list and opens every card (~80 commands) in
  // both languages: 5 to 7 s on the CI runner, over Vitest's 5 s default.
  const HEAVY_RENDER_TIMEOUT = 20_000;

  it.each(OS_ORDER)('draws the same structure, colours included (%s)', (os) => {
    env.selected = os;
    const fr = drawReference('fr');
    const frClosed = skeleton(fr.container);
    const frOpen = openEach(fr.container, skeleton);
    cleanup();
    const en = drawReference('en');
    expect(skeleton(en.container)).toBe(frClosed);
    const enOpen = openEach(en.container, skeleton);
    expect(enOpen.length).toBe(frOpen.length);
    expect(enOpen.length).toBeGreaterThan(40);
    enOpen.forEach((page, i) => expect(page === frOpen[i], `card ${i} differs between French and English`).toBe(true));
  }, HEAVY_RENDER_TIMEOUT);

  it.each(OS_ORDER)('shows no French word on the English page, cards open (%s)', (os) => {
    env.selected = os;
    const { container } = drawReference('en');
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(REFERENCE_COPY.en.title);
    expect(frenchLeftovers(englishWords(container))).toEqual([]);
    const leftovers = new Set(openEach(container, (el) => frenchLeftovers(englishWords(el)).join(' | ')));
    expect([...leftovers]).toEqual(['']);
  }, HEAVY_RENDER_TIMEOUT);

  it('colours each category by its id, never by a label that changes with the language', () => {
    expect(Object.keys(categoryColors).sort()).toEqual(commandCatalogue.map((c) => c.id).sort());
    const { container } = drawReference('en');
    for (const category of commandCatalogue) {
      const badge = Array.from(container.querySelectorAll('span')).find((span) => span.textContent === localizeCategoryLabel(category, 'en'));
      if (!badge) continue;
      expect(badge.className, category.id).toContain(categoryColors[category.id]);
    }
  });

  it('keeps the French page in French', () => {
    const { container } = drawReference('fr');
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Référence des commandes');
    expect(container.textContent).toContain(allCommands[0].summary);
    expect(screen.getByRole('button', { name: 'Tous' })).toBeInTheDocument();
    expect(container.querySelector('a[href^="/en/"]')).toBeNull();
  });

  it('filters by category in English as in French', () => {
    const shown = (locale: Locale, categoryId: string) => {
      const { container } = drawReference(locale);
      const category = commandCatalogue.find((c) => c.id === categoryId)!;
      fireEvent.click(screen.getByRole('button', { name: localizeCategoryLabel(category, locale) }));
      const names = Array.from(container.querySelectorAll('button[aria-expanded] code')).map((code) => code.textContent);
      cleanup();
      return names;
    };
    for (const id of ['permissions', 'reseau', 'github-collaboration']) {
      const fr = shown('fr', id);
      expect(fr.length, id).toBeGreaterThan(0);
      // Same commands, same order; only a placeholder (sudo commande) reads differently.
      expect(shown('en', id), id).toEqual(fr.map((form) => localizePlaceholders(form ?? '')));
    }
  });

  it('searches the English words on the English page', () => {
    const { container } = drawReference('en');
    const pwd = localizeFlatCommand(allCommands.find((c) => c.id === 'pwd')!, 'en');
    fireEvent.change(screen.getByPlaceholderText(REFERENCE_COPY.en.searchPlaceholder), { target: { value: pwd.summary } });
    const rows = container.querySelectorAll('button[aria-expanded]');
    expect(rows.length).toBe(1);
    expect(rows[0].textContent).toContain(pwd.summary);
    fireEvent.change(screen.getByPlaceholderText(REFERENCE_COPY.en.searchPlaceholder), { target: { value: 'zzzz-nothing' } });
    expect(container.textContent).toContain(REFERENCE_COPY.en.noResult('zzzz-nothing'));
  });

  it('links each card to the page of the command in the same language', () => {
    for (const locale of ['fr', 'en'] as Locale[]) {
      const { container } = drawReference(locale);
      fireEvent.click(container.querySelectorAll('button[aria-expanded]')[0]);
      const first = allCommands.filter((c) => c.compatibility.includes('linux'))[0];
      const link = screen.getByRole('link', { name: new RegExp(REFERENCE_COPY[locale].fullPage(first.name).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')) });
      expect(link.getAttribute('href')).toBe(`${locale === 'en' ? '/en' : ''}/app/reference/${commandSlug(first)}`);
      cleanup();
    }
  });
});

describe('command reference: the page of a command', () => {
  it.each(OS_ORDER)('is the same page in both languages, for every command (%s)', (os) => {
    env.selected = os;
    for (const cmd of allCommands) {
      const fr = skeleton(drawCommand('fr', commandSlug(cmd)).container);
      cleanup();
      const en = drawCommand('en', commandSlug(cmd));
      expect(skeleton(en.container) === fr, `${cmd.id}: structure differs`).toBe(true);
      expect(frenchLeftovers(englishWords(en.container)), cmd.id).toEqual([]);
      cleanup();
    }
  });

  it('shows the English text, the same command and a way back to the English list', () => {
    env.selected = 'windows';
    const source = allCommands.find((c) => c.id === 'git_commit')!;
    const cmd = localizeFlatCommand(source, 'en');
    const { container } = drawCommand('en', 'git-commit');
    expect(screen.getByRole('heading', { level: 1, name: 'git commit' })).toBeInTheDocument();
    expect(container.textContent).toContain(cmd.summary);
    expect(container.textContent).toContain(cmd.categoryLabel);
    expect(container.textContent).not.toContain(source.summary);
    for (const example of cmd.examples.filter((e) => !e.environments || e.environments.includes('windows'))) {
      expect(container.textContent).toContain(example.command);
      expect(container.textContent).toContain(example.explanation);
    }
    expect(screen.getByRole('link', { name: new RegExp(REFERENCE_COPY.en.allCommands) }).getAttribute('href')).toBe('/en/app/reference');
    expect(document.title).toBe(commandPageSeo(cmd, 'en').title);
    const alternates = Array.from(document.head.querySelectorAll('link[rel="alternate"]')).map((l) => `${l.getAttribute('hreflang')} ${l.getAttribute('href')}`);
    expect(alternates).toEqual([
      'fr https://terminallearning.dev/app/reference/git-commit',
      'en https://terminallearning.dev/en/app/reference/git-commit',
      'x-default https://terminallearning.dev/app/reference/git-commit',
    ]);
  });

  it('sends an old link (zip_unzip) to the English page, and an unknown command to the not-found page', () => {
    drawCommand('en', 'zip_unzip');
    expect(screen.getByRole('heading', { level: 1, name: 'zip / unzip' })).toBeInTheDocument();
    cleanup();
    drawCommand('en', 'nope');
    expect(screen.getByText('not-found')).toBeInTheDocument();
  });

  it('describes each page to search engines in its own language', () => {
    const titles = new Set<string>();
    for (const source of allCommands) {
      const fr = commandPageSeo(source);
      const en = commandPageSeo(localizeFlatCommand(source, 'en'), 'en');
      expect(fr.path).toBe(`/app/reference/${commandSlug(source)}`);
      expect(fr.lang).toBeUndefined();
      expect(en.path).toBe(`/en${fr.path}`);
      expect(en.lang).toBe('en');
      expect(frenchLeftovers(`${en.title} ${en.description}`), source.id).toEqual([]);
      expect(en.title).not.toBe(fr.title);
      titles.add(en.title);
    }
    expect(titles.size).toBe(allCommands.length);
    expect(referenceSeo('en')).toMatchObject({ path: '/en/app/reference', lang: 'en' });
    expect(frenchLeftovers(`${referenceSeo('en').title} ${referenceSeo('en').description}`)).toEqual([]);
    expect(referenceSeo('fr').path).toBe('/app/reference');
    expect(auditPairs(pairsOf({ t: referenceSeo('fr').title, d: referenceSeo('fr').description }, { t: referenceSeo('en').title, d: referenceSeo('en').description }))).toEqual([]);
  });

  it('lists every command in the plain list read by search engines, in the language of the page', () => {
    for (const locale of ['fr', 'en'] as Locale[]) {
      const { container } = render(
        <MemoryRouter>
          <LocaleProvider locale={locale}>
            <CommandIndexContent />
          </LocaleProvider>
        </MemoryRouter>,
      );
      const links = Array.from(container.querySelectorAll('a')).map((a) => a.getAttribute('href'));
      expect(links).toEqual(allCommands.map((cmd) => `${locale === 'en' ? '/en' : ''}/app/reference/${commandSlug(cmd)}`));
      if (locale === 'en') expect(frenchLeftovers(englishWords(container))).toEqual([]);
      cleanup();
    }
  });
});

describe('career paths: links to the Reference follow the language', () => {
  it.each(CAREER_PATHS.map((p) => p.slug))('lead to the English page of a command that exists (%s)', (slug) => {
    const { container } = render(
      <MemoryRouter>
        <LocaleProvider locale="en">
          <CompetencyFramework pathSlug={slug} locale="en" />
        </LocaleProvider>
      </MemoryRouter>,
    );
    expect(container.querySelector('a[href^="/app/reference"]')).toBeNull();
    const hrefs = Array.from(container.querySelectorAll('a[href^="/en/app/reference/"]')).map((a) => a.getAttribute('href') ?? '');
    for (const href of hrefs) {
      expect(allCommands.some((cmd) => `/en/app/reference/${commandSlug(cmd)}` === href), href).toBe(true);
    }
  });
});
