/**
 * The lessons in English (src/app/i18n/lessons/) against the French lessons
 * (data/curriculum.ts). A translated module must carry every lesson, every
 * block and every per-environment variant of the original, say the same thing
 * (same commands, same figures, same emphasis, the imposed vocabulary), and
 * leave every command line of an example untouched. The exercise itself is
 * the French one: same validator, same steps, whatever the language.
 */
import { describe, it, expect } from 'vitest';
import { createInitialState } from '../../app/data/terminalEngine';
import { curriculum, type ContentBlock, type Exercise, type Lesson, type Module } from '../../app/data/curriculum';
import { CURRICULUM_EN } from '../../app/i18n/curriculum';
import { LESSONS_EN, localizeLesson, moduleDescription } from '../../app/i18n/lessons';
import type { BlockText, ExerciseText } from '../../app/i18n/lessons/types';
import { auditPairs, frenchLeftovers, type Pair } from './toolkit';

/**
 * The order in which the modules are translated, one a day. A module joins
 * LESSONS_EN only when it is complete: the tests below refuse a partial one.
 */
const TRANSLATED = Object.keys(LESSONS_EN);
const modules = curriculum.filter((m) => TRANSLATED.includes(m.id));

/** Placeholders of a syntax (`man <commande>`) are words, translated like the rest. */
const PLACEHOLDERS: Record<string, string> = {
  '<commande>': '<command>',
  '<mot-clé>': '<keyword>',
  '<fichier>': '<file>',
  '<dossier>': '<folder>',
  '<répertoire>': '<directory>',
  '<chemin>': '<path>',
  ':groupe`': ':group`',
  'nom-processus': 'process-name',
  jour_semaine: 'day_of_week',
  '<nom>': '<name>',
  // « Administrer un système »: words that stand for a name, keys, sample words.
  'apt search mot`': 'apt search word`',
  'brew search mot`': 'brew search word`',
  'winget search mot`': 'winget search word`',
  'apt show nom`': 'apt show name`',
  'brew info nom`': 'brew info name`',
  'install nom`': 'install name`',
  'remove nom`': 'remove name`',
  'uninstall identifiant`': 'uninstall identifier`',
  'install identifiant`': 'install identifier`',
  '-u pmartin commande`': '-u pmartin command`',
  'nano +47 fichier`': 'nano +47 file`',
  '`bureau`': '`office`',
  '`equipe-de-paul`': '`pauls-team`',
  '`Entrée`': '`Enter`',
  '`Échap`': '`Esc`',
  's/chat/chien/g`': 's/cat/dog/g`',
  '`chat`': '`cat`',
  '`chien`': '`dog`',
};
const withEnglishPlaceholders = (text: string) =>
  Object.entries(PLACEHOLDERS).reduce((t, [fr, en]) => t.split(fr).join(en), text);

/** A text without its inline code: `cp fichier.txt dossier/` is typed, not said. */
const withoutCode = (text: string) => text.replace(/`[^`]*`/g, '').replace(/"[^"]*"/g, '');

/**
 * What the practice files hold (notes.txt, rapport.md…). They are French in
 * every language, so the lines `cat`, `head` or `grep` print from them stay as they are.
 */
/**
 * What the example project of the Git lessons holds, in every language: the
 * identity given to `git config`, the messages of commits typed in French, the
 * lines of its files. Git prints them back as they were typed. Reviewed list.
 */
const PROJECT_LINES = [
  'user.name=Votre Nom',
  'user.email=vous@example.com',
  'Author: Vous <vous@example.com>',
  "[main (root-commit) a3f8c12] feat: ajouter la page d'accueil",
  "    feat: ajouter la page d'accueil",
  "a3f8c12 feat: ajouter la page d'accueil",
  'b2e9d01 chore: initialisation du projet',
  'Bienvenue dans mon répertoire de projets Git.',
  'ibernard : ibernard users accueil photo', // `accueil` is the name of a group
  '* c9f1e34 (HEAD -> main) docs: ajoute les horaires au README',
  'c9f1e34 (HEAD -> main, tag: v0.9) docs: ajoute les horaires au README',
  '* 9d1c4e7 (HEAD -> main, origin/main) fix: corrige le menu',
  '| * 4b8a2f0 (origin/develop) feat: ajoute les photos',
  '* 2e6f9a3 feat: première version',
  '<title>Mon App</title>',
  '<title>Login — Mon App</title>',
];

const PRACTICE_FILE_LINES = (() => {
  const lines = new Set<string>();
  const walk = (node: unknown): void => {
    if (!node || typeof node !== 'object') return;
    for (const [key, value] of Object.entries(node)) {
      if (key === 'content' && typeof value === 'string') value.split('\n').forEach((l) => lines.add(l));
      else walk(value);
    }
  };
  walk(createInitialState());
  PROJECT_LINES.forEach((l) => lines.add(l));
  return lines;
})();
/** A line of a practice file, as it is or behind the line number of `grep -n`. */
const isPracticeFileLine = (line: string) => PRACTICE_FILE_LINES.has(line) || PRACTICE_FILE_LINES.has(line.replace(/^\d+:/, '')) || PRACTICE_FILE_LINES.has(line.replace(/^[ +-]/, '')); // or in a diff

/** Names of the practice file system: they are what the learner types, in every language. */
/** Names that are the same in both languages: files, a city, and a colleague. */
const FILE_NAMES = ['projets', 'rapport', 'Documents', 'Liège', 'Inès', "Inès's"];

const ENVS = ['linux', 'macos', 'windows'] as const;
const byEnvKeys = (map?: Partial<Record<string, string>>) => Object.keys(map ?? {}).sort();

/** Every French text of a block or an exercise next to its English one, by key. */
function variants(
  key: string,
  fr: { [k: string]: unknown },
  en: { [k: string]: unknown },
  field: string,
): Pair[] {
  const out: Pair[] = [];
  if (typeof fr[field] === 'string') out.push({ key: `${key}.${field}`, fr: fr[field] as string, en: (en[field] ?? '') as string });
  const frBy = (fr[`${field}ByEnv`] ?? {}) as Record<string, string>;
  const enBy = (en[`${field}ByEnv`] ?? {}) as Record<string, string>;
  for (const env of ENVS) {
    if (frBy[env] !== undefined) out.push({ key: `${key}.${field}ByEnv.${env}`, fr: frBy[env], en: enBy[env] ?? '' });
  }
  return out;
}

interface LessonPairs { prose: Pair[]; code: Pair[] }

function pairsOfLesson(mod: Module, lesson: Lesson): LessonPairs {
  const body = LESSONS_EN[mod.id].lessons[lesson.id];
  const key = `${mod.id}/${lesson.id}`;
  const prose: Pair[] = [
    { key: `${key}.title`, fr: lesson.title, en: CURRICULUM_EN[mod.id].lessons[lesson.id].title },
    { key: `${key}.description`, fr: lesson.description, en: body.description },
  ];
  const code: Pair[] = [];
  lesson.blocks.forEach((block, i) => {
    const en = (body.blocks[i] ?? {}) as BlockText;
    const at = `${key}.blocks[${i}]`;
    (block.type === 'code' ? code : prose).push(...variants(at, { ...block }, { ...en }, 'content'));
    prose.push(...variants(at, { ...block }, { ...en }, 'label'));
  });
  if (lesson.exercise) {
    const en = (body.exercise ?? {}) as ExerciseText;
    const at = `${key}.exercise`;
    for (const field of ['instruction', 'hint', 'successMessage']) prose.push(...variants(at, { ...lesson.exercise }, { ...en }, field));
    lesson.exercise.steps?.forEach((step, i) => {
      for (const field of ['instruction', 'hint']) prose.push(...variants(`${at}.steps[${i}]`, { ...step }, { ...(en.steps?.[i] ?? {}) }, field));
    });
  }
  return { prose, code };
}

const all = modules.flatMap((mod) => mod.lessons.map((lesson) => ({ mod, lesson, ...pairsOfLesson(mod, lesson) })));
const prose = all.flatMap((l) => l.prose);
const code = all.flatMap((l) => l.code);

/** A line the learner types: it starts with the prompt of a shell. */
const isCommandLine = (line: string) => /^(?:\$|PS>|%|>|#\s*\$) /.test(line) || /^PS [A-Z]:\\[^>]*> /.test(line);

/** Words a comment may hold unchanged: names of tools and of things typed. */
const SAME_COMMENT_WORDS = new Set<string>(['Code', 'Nano', 'Logs', 'Installation', 'PowerShell', 'DevOps', 'BRIEF', 'ARCHITECTURE', 'TESTS', 'MONITORING', 'review', 'approve']);

/** A figure as French says it, and as English does: the number itself must not move. */
const SPOKEN_FIGURES: Record<string, string> = { '9h': '9am', '1er': '1st' };

/**
 * Text the learner must type word for word because the validator of the exercise
 * (curriculum.ts, shared by every language) accepts nothing else. Reviewed list.
 */
const VALIDATOR_TEXT = ['"Bonjour le monde!"'];

/**
 * Text a command says aloud, not a command: `echo "Serveur lancé !"` is the one
 * case where a command line is translated. Each entry is listed and reviewed.
 */
const SAID_ALOUD: Record<string, string> = {
  '$ echo "Serveur lancé !"': '$ echo "Server started!"',
  'PS> $job = Start-Job -ScriptBlock { Start-Sleep 30; "Terminé!" }': 'PS> $job = Start-Job -ScriptBlock { Start-Sleep 30; "Done!" }',
  '$ echo \'echo "Bonjour $USER !"\' >> bonjour.sh': '$ echo \'echo "Hello $USER!"\' >> bonjour.sh',
  'PS> Set-Content bonjour.ps1 \'Write-Output "Bonjour"\'': 'PS> Set-Content bonjour.ps1 \'Write-Output "Hello"\'',
  '$ if [ -f journal.txt ]; then echo "Trouvé"; else echo "Rien ici"; fi': '$ if [ -f journal.txt ]; then echo "Found"; else echo "Nothing here"; fi',
  '$ if [ -f agenda.txt ]; then echo "Trouvé"; else echo "Rien ici"; fi': '$ if [ -f agenda.txt ]; then echo "Found"; else echo "Nothing here"; fi',
  'PS> if (Test-Path journal.txt) { "Trouvé" } else { "Rien ici" }': 'PS> if (Test-Path journal.txt) { "Found" } else { "Nothing here" }',
  'PS> if (Test-Path agenda.txt) { "Trouvé" } else { "Rien ici" }': 'PS> if (Test-Path agenda.txt) { "Found" } else { "Nothing here" }',
  '$ if grep -q "erreur" journal.txt; then echo "À lire ce matin"; fi': '$ if grep -q "erreur" journal.txt; then echo "Read it this morning"; fi',
  'PS> if (Select-String "erreur" journal.txt) { "À lire ce matin" }': 'PS> if (Select-String "erreur" journal.txt) { "Read it this morning" }',
  '$ echo \'if [ -d photos ]; then echo "Dossier prêt"; else echo "Dossier à créer"; fi\' > dossier.sh': '$ echo \'if [ -d photos ]; then echo "Folder ready"; else echo "Folder to create"; fi\' > dossier.sh',
  'PS> Set-Content dossier.ps1 \'if (Test-Path photos) { "Dossier prêt" } else { "Dossier à créer" }\'': 'PS> Set-Content dossier.ps1 \'if (Test-Path photos) { "Folder ready" } else { "Folder to create" }\'',
  '$ for f in *.txt; do echo "Note : $f"; done': '$ for f in *.txt; do echo "Memo: $f"; done',
  'PS> foreach ($f in Get-ChildItem *.txt) { "Note : $($f.Name)" }': 'PS> foreach ($f in Get-ChildItem *.txt) { "Memo: $($f.Name)" }',
  '$ echo \'if [ -z "$1" ]; then echo "Il manque un nom"; exit 1; fi\' > salut.sh': '$ echo \'if [ -z "$1" ]; then echo "A name is missing"; exit 1; fi\' > salut.sh',
  '$ echo \'echo "Bonjour $1"\' >> salut.sh': '$ echo \'echo "Hello $1"\' >> salut.sh',
  'PS> Set-Content salut.ps1 \'if (-not $args[0]) { "Il manque un nom"; exit 1 }\'': 'PS> Set-Content salut.ps1 \'if (-not $args[0]) { "A name is missing"; exit 1 }\'',
  'PS> Add-Content salut.ps1 \'"Bonjour $($args[0])"\'': 'PS> Add-Content salut.ps1 \'"Hello $($args[0])"\'',
  '$ while read -r article; do echo "Acheter : $article"; done < courses.txt': '$ while read -r article; do echo "To buy: $article"; done < courses.txt',
  'PS> foreach ($article in Get-Content courses.txt) { "Acheter : $article" }': 'PS> foreach ($article in Get-Content courses.txt) { "To buy: $article" }',
};

/**
 * What is typed on a command line, without the remark that follows it:
 * `$ sudo -i          # ouvrir un shell root` types `$ sudo -i`. The remark is
 * text like any other comment: translated, and it starts in the same column.
 */
const REMARK = /\s+# .*$/;
const typedPart = (line: string) => line.replace(REMARK, '');
const remarkOf = (line: string) => (isCommandLine(line) ? (line.match(REMARK)?.[0] ?? '') : line);

describe('lessons in English: nothing missing', () => {
  it('translates at least the first module', () => {
    expect(TRANSLATED.length).toBeGreaterThan(0);
    // A mistyped module id in LESSONS_EN would otherwise be skipped in silence.
    expect(modules.length).toBe(TRANSLATED.length);
    expect(modules.map((m) => m.id)).toEqual(curriculum.map((m) => m.id).filter((id) => TRANSLATED.includes(id)));
  });

  it('describes every translated module', () => {
    for (const mod of modules) {
      expect(moduleDescription(mod, 'en'), mod.id).not.toBe(mod.description);
      expect(moduleDescription(mod, 'fr'), mod.id).toBe(mod.description);
    }
  });

  it('has every lesson of a translated module, and no other', () => {
    for (const mod of modules) {
      expect(Object.keys(LESSONS_EN[mod.id].lessons).sort(), mod.id).toEqual(mod.lessons.map((l) => l.id).sort());
    }
  });

  it('has every block of every lesson, with the same variants per environment', () => {
    const drift: string[] = [];
    for (const { mod, lesson } of all) {
      const body = LESSONS_EN[mod.id].lessons[lesson.id];
      const key = `${mod.id}/${lesson.id}`;
      if (body.blocks.length !== lesson.blocks.length) drift.push(`${key}: ${lesson.blocks.length} French blocks, ${body.blocks.length} English blocks`);
      lesson.blocks.forEach((block: ContentBlock, i) => {
        const en = body.blocks[i];
        if (!en) return;
        const same = (what: string, a: unknown, b: unknown) => {
          if (JSON.stringify(a) !== JSON.stringify(b)) drift.push(`${key}.blocks[${i}] ${what}: fr ${JSON.stringify(a)} / en ${JSON.stringify(b)}`);
        };
        same('contentByEnv', byEnvKeys(block.contentByEnv), byEnvKeys(en.contentByEnv));
        same('label', block.label !== undefined, en.label !== undefined);
        same('labelByEnv', byEnvKeys(block.labelByEnv), byEnvKeys(en.labelByEnv));
      });
    }
    expect(drift).toEqual([]);
  });

  it('has the text of every exercise and of every step, with the same variants', () => {
    const drift: string[] = [];
    for (const { mod, lesson } of all) {
      const fr = lesson.exercise;
      const en = LESSONS_EN[mod.id].lessons[lesson.id].exercise;
      const key = `${mod.id}/${lesson.id}`;
      if (!fr !== !en) drift.push(`${key}: exercise ${fr ? 'missing in English' : 'only in English'}`);
      if (!fr || !en) continue;
      if (JSON.stringify(byEnvKeys(fr.instructionByEnv)) !== JSON.stringify(byEnvKeys(en.instructionByEnv))) drift.push(`${key}: instructionByEnv`);
      if (JSON.stringify(byEnvKeys(fr.hintByEnv)) !== JSON.stringify(byEnvKeys(en.hintByEnv))) drift.push(`${key}: hintByEnv`);
      if ((fr.steps?.length ?? 0) !== (en.steps?.length ?? 0)) drift.push(`${key}: ${fr.steps?.length ?? 0} French steps, ${en.steps?.length ?? 0} English steps`);
      fr.steps?.forEach((step, i) => {
        const text = en.steps?.[i];
        if (!text) return;
        if (JSON.stringify(byEnvKeys(step.instructionByEnv)) !== JSON.stringify(byEnvKeys(text.instructionByEnv))) drift.push(`${key}.steps[${i}]: instructionByEnv`);
        if (JSON.stringify(byEnvKeys(step.hintByEnv)) !== JSON.stringify(byEnvKeys(text.hintByEnv))) drift.push(`${key}.steps[${i}]: hintByEnv`);
      });
    }
    expect(drift).toEqual([]);
  });

  it('leaves no text empty', () => {
    expect([...prose, ...code].filter((p) => !p.en.trim()).map((p) => p.key)).toEqual([]);
    expect(prose.length + code.length).toBeGreaterThan(100);
  });
});

describe('lessons in English: the same lesson', () => {
  it('prose: no French left, commands, figures and emphasis kept, imposed vocabulary', () => {
    // The French text a validator demands must stay, as often as the French quotes it.
    const missing = prose.flatMap((p) => VALIDATOR_TEXT.filter((t) => p.fr.split(t).length !== p.en.split(t).length).map((t) => `${p.key}: ${t} is not quoted as often as in French`));
    expect(missing).toEqual([]);
    const withoutTyped = (text: string) => VALIDATOR_TEXT.reduce((out, t) => out.split(t).join('""'), text);
    // What a hint tells to type is held word for word by its own test, below.
    const untyped = (key: string, text: string) => (/\.hint(ByEnv\.\w+)?$/.test(key) ? text.replace(/^((?:Tapez|Type)\s?:)\s*.*?(\s+\(.*)?$/, '$1$2') : text);
    const pairs = prose.map((p) => ({ ...p, fr: untyped(p.key, withoutTyped(withEnglishPlaceholders(p.fr))), en: untyped(p.key, withoutTyped(p.en)) }));
    expect(auditPairs(pairs, { allow: FILE_NAMES, sameInBoth: SAME_IN_BOTH })).toEqual([]);
  });

  it('says folder exactly as often as the French says dossier', () => {
    // The glossary check only asks for a term once: a "répertoire" turned into
    // "folder", or a second "dossier" into "directory", would slip through.
    // These two words are taught as distinct, so the count of one of them is held.
    const count = (text: string, re: RegExp) => (text.match(re) ?? []).length;
    const drift = prose.flatMap(({ key, fr, en }) => {
      const [a, b] = [count(withoutCode(fr), /\bdossiers?\b/gi), count(withoutCode(en), /\bfolders?\b/gi)];
      return a === b ? [] : [`${key}: dossier ${a} times in French, folder ${b} times in English`];
    });
    expect(drift).toEqual([]);
  });

  it('examples: the same number of lines, and every command line untouched', () => {
    const drift: string[] = [];
    for (const { key, fr, en } of code) {
      const a = fr.split('\n');
      const b = en.split('\n');
      if (a.length !== b.length) {
        drift.push(`${key}: ${a.length} French lines, ${b.length} English lines`);
        continue;
      }
      a.forEach((line, i) => {
        if (isCommandLine(line) && typedPart(SAID_ALOUD[line] ?? line) !== typedPart(b[i])) drift.push(`${key} line ${i + 1}: "${line}" became "${b[i]}"`);
        if (isCommandLine(line) && line.search(REMARK) + (line.match(REMARK)?.[0].indexOf('#') ?? 0) !== b[i].search(REMARK) + (b[i].match(REMARK)?.[0].indexOf('#') ?? 0)) drift.push(`${key} line ${i + 1}: the remark after the command moved or vanished`);
        if (isCommandLine(b[i]) !== isCommandLine(line)) drift.push(`${key} line ${i + 1}: a command line on one side only`);
      });
    }
    expect(drift).toEqual([]);
  });

  it('examples: a line changes only where the French one holds French', () => {
    // An output of a real tool (ls, git, PowerShell) is English already and must not move.
    const drift: string[] = [];
    for (const { key, fr, en } of code) {
      const b = en.split('\n');
      fr.split('\n').forEach((line, i) => {
        if (line === b[i] || b[i] === undefined) return;
        // The remark after a command is free text: only what is typed is held (test above).
        if (isCommandLine(line) && typedPart(SAID_ALOUD[line] ?? line) === typedPart(b[i])) return;
        if (isPracticeFileLine(line)) {
          drift.push(`${key} line ${i + 1}: "${line}" is what a practice file holds, it must stay as it is`);
          return;
        }
        // A comment is a sentence: it is translated, and the tests below hold what it quotes,
        // its columns, and that it did change. Only what a tool prints must prove it held French.
        if (line.startsWith('# ')) return;
        if (frenchLeftovers(line, FILE_NAMES).length === 0 && !FRENCH_WITHOUT_ACCENT.test(line)) {
          drift.push(`${key} line ${i + 1}: "${line}" became "${b[i]}" although it holds no French`);
        }
      });
    }
    expect(drift).toEqual([]);
  });

  it('examples: no French left in the comments and outputs', () => {
    // A command line is what the learner types: the test above keeps it identical
    // to the French one. A name it handles (fichier.txt) may come back in the output.
    const left = code.flatMap(({ key, fr, en }) => {
      const lines = en.split('\n');
      const french = fr.split('\n');
      const typed = new Set(lines.filter(isCommandLine).flatMap((line) => typedPart(line).split(/[\s/\\"']+/)));
      return lines.flatMap((line, i) => {
        if (isPracticeFileLine(line)) return [];
        const rest = remarkOf(line).split(/(\s+)/).filter((word) => !typed.has(word)).join('');
        return [
          ...frenchLeftovers(rest, FILE_NAMES)
            // `1 ?  00:00:01 init`, `MiB Mem :`: the spacing of a real tool, left as the French shows it.
            .filter((hit) => !(line === french[i] && !line.startsWith('#') && hit.startsWith('French punctuation')))
            .map((hit) => `${key} line ${i + 1}: ${hit}`),
          ...(FRENCH_WITHOUT_ACCENT.test(rest) ? [`${key} line ${i + 1}: ${line}`] : []),
        ];
      });
    });
    expect(left).toEqual([]);
  });

  it('examples: a command quoted inside a comment or an output is not touched', () => {
    // `#   taskkill /PID 2048 /F   par numéro` or `[1] 1234   # [numéro] PID`:
    // the words are translated, what looks like something typed stays, in its column.
    const technical = (line: string) =>
      [...line.matchAll(/\S+/g)]
        .map((m) => m[0].replace(/^[(["']+/, '').replace(/[:,.;!"')\]]+$/, ''))
        .map((word) => SPOKEN_FIGURES[word] ?? word)
        .filter((word) => word.length > 1 && /[\d\\%$|&=+_~*]|^[-/]|[A-Z].*-[A-Z]/.test(word) && !/[\u00C0-\u017F]/.test(word));
    const drift = code.flatMap(({ key, fr, en }) => {
      const b = en.split('\n');
      return fr.split('\n').flatMap((line, i) => {
        if (line === b[i] || b[i] === undefined || isCommandLine(line)) return [];
        const [x, y] = [technical(withEnglishPlaceholders(line)), technical(b[i])];
        return x.join(' ') === y.join(' ') ? [] : [`${key} line ${i + 1}: [${x.join(' ')}] became [${y.join(' ')}]`];
      });
    });
    expect(drift).toEqual([]);
  });

  it('examples: what is laid out in columns stays in its columns', () => {
    // `0 9 * * 1-5   /home/user/backup.sh      # Lundi-vendredi` or a table drawn
    // in comments: a cell starts where the French one starts, whatever its words.
    const cells = (line: string) => [...line.matchAll(/(?<=\s{2,})[^\s(]/g)].map((m) => m.index); // an aside in brackets is not a column
    const drift = code.flatMap(({ key, fr, en }) => {
      const b = en.split('\n');
      return fr.split('\n').flatMap((line, i) => {
        if (b[i] === undefined || line === b[i] || !/\S\s{2,}\S/.test(line.trim())) return [];
        return cells(line).join(',') === cells(b[i]).join(',') ? [] : [`${key} line ${i + 1}:\n    fr: ${line}\n    en: ${b[i]}`];
      });
    });
    expect(drift).toEqual([]);
  });

  it('examples: a comment is never the same in both languages', () => {
    // French without accents ("# nettoyer") looks like nothing to a word list:
    // a comment or a remark left as the French wrote it is caught here instead.
    const same = code.flatMap(({ key, fr, en }) => {
      const b = en.split('\n');
      const typed = new Set(b.filter(isCommandLine).flatMap((line) => typedPart(line).split(/[\s/\\]+/)));
      return fr.split('\n').flatMap((line, i) => {
        const remark = isCommandLine(line) ? remarkOf(line) : line.startsWith('#') ? line : '';
        const said = isCommandLine(b[i] ?? '') ? remarkOf(b[i]) : (b[i] ?? '');
        // The banner ssh-keyscan prints is a program's output, the same in every language.
        if (remark === '' || remark !== said || isPracticeFileLine(line) || / SSH-2\.0-/.test(line)) return [];
        const words = remark.split(/[^\p{L}]+/u).filter((w) => w.length >= 4 && !typed.has(w) && !SAME_COMMENT_WORDS.has(w));
        return words.length > 0 ? [`${key} line ${i + 1}: "${remark.trim()}" is the same in French and in English`] : [];
      });
    });
    expect(same).toEqual([]);
  });

  it('a hint tells the learner to type the same thing', () => {
    // What follows « Tapez : » and what stands between double quotes is typed as is.
    const typed = (text: string) => [
      ...(text.match(/"[^"]*"/g) ?? []),
      ...(/^(?:Tapez|Type)\s?:\s*(.*?)(?:\s+\(.*)?$/.exec(text)?.slice(1) ?? []),
    ];
    const drift = prose
      .filter((p) => /\.hint(ByEnv\.\w+)?$/.test(p.key))
      .filter((p) => typed(withEnglishPlaceholders(p.fr)).join(' ¦ ') !== typed(p.en).join(' ¦ '))
      .map((p) => `${p.key}\n    fr: ${p.fr}\n    en: ${p.en}`);
    expect(drift).toEqual([]);
  });

  it('prose: the commands quoted in a sentence come in the same order', () => {
    const spans = (text: string) => (text.match(/`[^`]+`/g) ?? []).join(' ');
    const drift = prose
      .filter((p) => spans(withEnglishPlaceholders(p.fr)) !== spans(p.en))
      .map((p) => `${p.key}\n    fr: ${spans(p.fr)}\n    en: ${spans(p.en)}`);
    expect(drift).toEqual([]);
  });

  it('keeps the lines of an example the same width where a diagram lines them up', () => {
    // "commande   options   argument" under "ls -la Documents": the columns must still point at their word.
    for (const { key, fr, en } of code) {
      if (!fr.includes('│')) continue;
      const bars = (text: string) => text.split('\n').filter((l) => /[│└├]/.test(l)).map((l) => [...l].flatMap((c, i) => (/[│└├┌┐┘─↑↓]/.test(c) ? [`${c}${i}`] : [])));
      expect(bars(en), key).toEqual(bars(fr));
      const starts = (text: string) => {
        const lines = text.split('\n');
        const last = lines[lines.length - 1];
        return [...last.matchAll(/\S+(?: \S+)*/g)].map((m) => m.index);
      };
      expect(starts(en), `${key}: the labels start under the same columns`).toEqual(starts(fr));
    }
  });
});

/** Texts that are rightly the same in both languages: a syntax, a name. */
const SAME_IN_BOTH: readonly string[] = [
  // Titles the French lesson already writes in English.
  'GitHub CLI — PR management',
  '1️⃣ Merge commit (--no-ff)',
  '2️⃣ Squash merge (--squash)',
  '3️⃣ Rebase merge (--rebase)',
];

/** French words without an accent that the accent-based detector cannot see in an example. */
const FRENCH_WITHOUT_ACCENT = /\b(?:commandes?|disponibles|chemin|liste le contenu|sans|avec|il|sur quoi|agir|apparaît|param[eè]tre|proprio|groupe|ouvrir|lister|relancer|vider|changer|retirer|ajouter|poubelle|affiche|sauvegarde|ne pas|mon premier|bonjour|entrante|votre|en prod|environnement|plante|revue|explique|identifie|tentatives|adapte|annuler|quitter|couper|coller)\b/i;

describe('lessons in English: the same exercise', () => {
  it('keeps the validator, the steps and the setup of the French lesson', () => {
    for (const { mod, lesson } of all) {
      const en = localizeLesson(mod.id, lesson, 'en');
      const key = `${mod.id}/${lesson.id}`;
      expect(en.id, key).toBe(lesson.id);
      expect(en.blocks.map((b) => b.type), key).toEqual(lesson.blocks.map((b) => b.type));
      const a = lesson.exercise as Exercise | undefined;
      const b = en.exercise as Exercise | undefined;
      expect(b?.validate, key).toBe(a?.validate);
      expect(b?.setup, key).toBe(a?.setup);
      expect(b?.restart, key).toBe(a?.restart);
      expect(b?.steps?.map((s) => s.check), key).toEqual(a?.steps?.map((s) => s.check));
      expect(b?.steps?.map((s) => s.warn), key).toEqual(a?.steps?.map((s) => s.warn));
    }
  });

  it('shows the English text of every block and of the exercise', () => {
    for (const { mod, lesson } of all) {
      const en = localizeLesson(mod.id, lesson, 'en');
      const body = LESSONS_EN[mod.id].lessons[lesson.id];
      expect(en.description).toBe(body.description);
      en.blocks.forEach((block, i) => {
        expect(block.content).toBe(body.blocks[i].content);
        expect(block.contentByEnv).toEqual(body.blocks[i].contentByEnv);
        expect(block.label).toBe(body.blocks[i].label);
        expect(block.labelByEnv).toEqual(body.blocks[i].labelByEnv);
      });
      expect(en.exercise?.instruction).toBe(body.exercise?.instruction);
      expect(en.exercise?.successMessage).toBe(body.exercise?.successMessage);
    }
  });

  it('returns the French lesson itself in French', () => {
    for (const { mod, lesson } of all) expect(localizeLesson(mod.id, lesson, 'fr')).toBe(lesson);
  });

  it('keeps the French body, under its English title, for a module not translated yet', () => {
    const pending = curriculum.find((m) => !TRANSLATED.includes(m.id));
    if (!pending) return;
    const lesson = pending.lessons[0];
    const en = localizeLesson(pending.id, lesson, 'en');
    expect(en.title).toBe(CURRICULUM_EN[pending.id].lessons[lesson.id].title);
    expect(en.blocks).toBe(lesson.blocks);
    expect(en.exercise).toBe(lesson.exercise);
  });
});
