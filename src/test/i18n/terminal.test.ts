/**
 * The practice terminal in English (src/app/i18n/terminal.ts).
 *
 * The engine prints its own messages in French and is not modified: English
 * is laid over each line when it is displayed. These tests make sure that no
 * French message can reach an English reader, three ways:
 *   1. they read the SOURCE of the engine and of the exercises, and every
 *      French text found there must come out in English;
 *   2. they RUN the commands a learner types (help, man, ai-help, every lesson's
 *      solution, in the three environments) and read what is printed;
 *   3. they compare with the lessons, whose examples show the same output.
 */
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import ts from 'typescript';
import { describe, expect, it } from 'vitest';
import { createInitialState, processCommand, type TerminalState } from '../../app/data/terminalEngine';
import { LIBRARY_URL, projectAt } from '../../app/data/commands/gitProjects';
import { curriculum, type EnvId } from '../../app/data/curriculum';
import { LESSONS_EN } from '../../app/i18n/lessons';
import { TERMINAL_EN, localizeTerminalLine, localizeTerminalOutput } from '../../app/i18n/terminal';
import { APP_COPY } from '../../app/i18n/app';
import { LESSON_SOLUTIONS } from '../../app/data/lessonSolutions';
import { auditPairs, frenchLeftovers, type Pair } from './toolkit';

const ENVS: EnvId[] = ['linux', 'macos', 'windows'];
const DATA = join(process.cwd(), 'src/app/data');

/** Names of the practice file system and of the example project: what the learner types, in every language. */
const NAMES = ['projets', 'rapport', 'Documents', 'ma-feature', 'nouvelle-feature', 'mon-projet', 'erreurs', 'parcours', 'liste', 'Liège', 'Inès', 'Café'];

/** French words that carry no accent and are not in the toolkit's list. */
const PLAIN_FRENCH =
  /(?<![\p{L}\p{N}_.-])(?:pas|est|pour|aucune?|indiquez|utilisez|tapez|sans|ligne|lignes|mots|chemin|paquets?|motif|contenu|du(?! [-[]|:)|au|ne|un|par|ici|sa|ses|son|votre|vos|ton|ta|mon|ma|mes|en vrai|quelle|avant|puis|bonjour|texte|erreur|nom|ou|configurer|lister|lancer|ouvrir|copier|afficher|supprimer|changer|comparer|annuler|fusionner|envoyer|cloner|initialiser|ajouter|retirer|voir|taper|aide|manuel|historique|suivi)(?![\p{L}\p{N}_.-])/iu;

/** French words left in a line. Punctuation is not read here: `ps` prints " ? " and PowerShell "Count : 6". */
const french = (text: string): string[] => [
  ...frenchLeftovers(text, NAMES).filter((hit) => !hit.startsWith('French punctuation')),
  ...(PLAIN_FRENCH.test(text.replace(/`[^`]*`/g, '§')) ? [`"${PLAIN_FRENCH.exec(text.replace(/`[^`]*`/g, '§'))?.[0]}"`] : []),
];

// ── What stays French in every language ─────────────────────────────────────

/** Every state a lesson starts from: the default file system and each prepared exercise, per environment. */
const STARTING_STATES: TerminalState[] = [
  createInitialState(),
  ...curriculum.flatMap((mod) =>
    mod.lessons.flatMap((lesson) => {
      const setup = lesson.exercise?.setup;
      return setup ? ENVS.map((env) => setup.apply(createInitialState(env), env)) : [];
    }),
  ),
];

/** The text of the practice files and of the example project (file contents, commit messages, identities). */
const PRACTICE_TEXT = (() => {
  const texts = new Set<string>();
  const walk = (node: unknown): void => {
    if (typeof node === 'string') texts.add(node);
    else if (node && typeof node === 'object') Object.values(node).forEach(walk);
  };
  STARTING_STATES.forEach(walk);
  walk(projectAt(LIBRARY_URL)); // the project a lesson clones: its files, its commit messages
  return [...texts].join('\n');
})();
const PRACTICE_LINES = new Set(PRACTICE_TEXT.split('\n').map((l) => l.trim()));
/** Long enough to be recognised inside a line: `git log` prints a commit message behind its hash. */
const PRACTICE_PHRASES = [...PRACTICE_LINES].filter((l) => l.length >= 12);

/**
 * Source texts that are not messages: file contents and commit messages of
 * the example project built piece by piece, operators, sample data. Reviewed.
 */
const NOT_A_MESSAGE: RegExp[] = [
  /^(feat|docs|chore|fix)(\(.*\))?: /, // commit messages of the example project
  /Mon App/, // its page titles
  /^<p>Téléphone : /, // a page of the project to clone
  /^(ne|le|en|aux|DU|Mon)$/, // PowerShell operators (-ne, -le), ps aux, `du`, a day of `git log`
  /^(Try ')?du(:| -| [\w']*$)/, // the `du` tool, its options and its errors
  /^ps aux/,
  /"template": /, // a theme file exported by Oh My Posh
  /^%Cpu/,
  /^(Mon|Tue|Wed|Thu|Fri|Sat|Sun) [A-Z][a-z]{2} [ \d]\d \d\d:\d\d:\d\d /, // what `date` prints (Mon = Monday)
  /^# (Configuration|~\/\.profile|Profil PowerShell|Secrets|Variables d'environnement)/, // comments inside practice files
];

const isPractice = (line: string) => {
  const text = line.trim();
  if (!text) return true;
  return (
    PRACTICE_LINES.has(text) ||
    PRACTICE_LINES.has(text.replace(/^\d+:/, '')) || // grep -n
    PRACTICE_LINES.has(text.replace(/^[+-]/, '')) || // a diff
    PRACTICE_TEXT.includes(text) ||
    PRACTICE_PHRASES.some((phrase) => text.includes(phrase)) ||
    NOT_A_MESSAGE.some((re) => re.test(text))
  );
};

// ── 1. The source ───────────────────────────────────────────────────────────

interface SourceText {
  where: string;
  /** The text with `v0`, `v1`… in place of the values the engine puts in. */
  text: string;
}

/** Every string of a source file, template strings included. `skip` leaves out the properties that are lesson text. */
function stringsOf(file: string, skip: ReadonlySet<string> = new Set()): SourceText[] {
  const source = ts.createSourceFile(file, readFileSync(file, 'utf8'), ts.ScriptTarget.Latest, true);
  const name = file.slice(DATA.length + 1);
  const found: SourceText[] = [];
  const at = (node: ts.Node) => `${name}:${source.getLineAndCharacterOfPosition(node.getStart()).line + 1}`;
  const visit = (node: ts.Node): void => {
    if (ts.isPropertyAssignment(node) && skip.has(node.name.getText())) return;
    if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) {
      found.push({ where: at(node), text: node.text });
    } else if (ts.isTemplateExpression(node)) {
      let text = node.head.text;
      node.templateSpans.forEach((span, i) => {
        // A value padded into a column (`'man [commande]'.padEnd(COL)`) is followed by spaces.
        text += `v${i}${span.expression.getText().includes('.padEnd(') ? '  ' : ''}${span.literal.text}`;
      });
      found.push({ where: at(node), text });
    }
    ts.forEachChild(node, visit);
  };
  visit(source);
  return found;
}

const ENGINE_FILES = [
  join(DATA, 'terminalEngine.ts'),
  join(DATA, 'exerciseSteps.ts'),
  join(DATA, 'lessonSetup.ts'),
  ...readdirSync(join(DATA, 'commands'))
    .filter((f) => f.endsWith('.ts'))
    .map((f) => join(DATA, 'commands', f)),
];

/** The fields of a lesson that hold its text: translated in i18n/lessons/, not here. */
const LESSON_TEXT = new Set([
  'title', 'description', 'content', 'contentByEnv', 'label', 'labelByEnv',
  'instruction', 'instructionByEnv', 'hint', 'hintByEnv', 'successMessage', 'successMessageByEnv',
  'id', 'prerequisites', 'unlocks', 'iconName', 'color',
]);

/** The French lines of a source text that are neither practice files nor data. */
const frenchLines = ({ where, text }: SourceText) =>
  text
    .split('\n')
    .filter((line) => french(line).length > 0 && !isPractice(line))
    .map((line) => ({ where, line }));

describe('the terminal in English: every French message of the source has its English', () => {
  it('finds the French messages of the engine (the scan is not blind)', () => {
    const messages = ENGINE_FILES.flatMap((f) => stringsOf(f)).flatMap(frenchLines);
    expect(messages.length).toBeGreaterThan(300);
  });

  it('translates every message of the engine, of the commands and of the prepared exercises', () => {
    const left = ENGINE_FILES.flatMap((f) => stringsOf(f))
      .flatMap(frenchLines)
      .flatMap(({ where, line }) => {
        const en = localizeTerminalLine(line);
        const hits = french(en);
        return hits.length ? [`${where} — ${hits.join(', ')}\n    fr: ${line}\n    en: ${en}`] : [];
      });
    expect(left).toEqual([]);
  });

  it('translates every warning and restart of the exercises in steps', () => {
    const lessonFiles = [
      join(DATA, 'curriculum.ts'),
      join(DATA, 'conflictChecks.ts'),
      ...readdirSync(join(DATA, 'modules')).filter((f) => f.endsWith('.ts')).map((f) => join(DATA, 'modules', f)),
    ];
    const feedback = lessonFiles.flatMap((f) => stringsOf(f, LESSON_TEXT)).flatMap(frenchLines);
    expect(feedback.length).toBeGreaterThan(30);
    const left = feedback.flatMap(({ where, line }) => {
      const en = localizeTerminalLine(line);
      const hits = french(en);
      return hits.length || en === line ? [`${where} — ${hits.join(', ') || 'not translated'}\n    fr: ${line}\n    en: ${en}`] : [];
    });
    expect(left).toEqual([]);
  });
});

// ── 2. What a learner sees ──────────────────────────────────────────────────

const HELP_TOPICS = [
  'pwd', 'ls', 'cd', 'mkdir', 'touch', 'cat', 'echo', 'rm', 'cp', 'mv', 'grep', 'head', 'tail', 'wc', 'chmod', 'whoami',
  'ps', 'kill', 'history', 'clear', 'man', 'brew', 'winget', 'open', 'chown', 'sudo', 'top', 'tee', 'jobs', 'export',
  'env', 'printenv', 'source', 'crontab', 'uname', 'date', 'pbcopy',
];
const AI_TOPICS = ['', 'capabilities', 'limits', 'prompts', 'context', 'validate', 'debug', 'security', 'claude-cli', 'careers', 'senior', 'workflow'];

/** Commands that make the simulator speak for itself, on top of the lessons' solutions. */
const SPOKEN = [
  'help', 'help zzz', 'man', 'man zzz', 'about', 'hall-of-fame', 'zzz', 'git', 'git help', 'git --help', 'git commit', 'git add -p',
  'crontab -l', 'crontab -e', 'crontab -r', 'jobs', 'fg', 'bg', 'top', 'gh pr list', 'sudo -i', 'apt search', 'apt install',
  'ssh user@serveur', 'uname', 'find . -newer notes.txt', 'ls | xargs -p echo', 'xargs echo', 'sort', 'sort --help',
  'sort --version', 'wc --zzz', 'diff Documents projets', 'kill -l', 'kill 1', 'killall --zzz node', 'cp -i Documents/notes.txt Documents/notes.txt',
  'ssh-keygen -y', 'echo a | tee', 'cat notes.txt | claude', 'chown root Documents', 'Get-Item', 'Start-Process', 'Start-Process notepad',
  'Start-Process notepad -Verb RunAs', 'Get-ScheduledTask', 'New-Item', 'Stop-Process', 'Stop-Process -Id node',
  'Set-ExecutionPolicy', 'Set-ExecutionPolicy RemoteSigned', 'Get-ChildItem | Where-Object { $_.Name -eq "a" }',
  'Compare-Object $a $b', 'Remove-Item Documents', '$env:ZZZ', 'Get-Help', 'Get-Help Get-ChildItem', 'Get-Help ls -Examples',
  ...HELP_TOPICS.flatMap((t) => [`help ${t}`, `man ${t}`]),
  ...AI_TOPICS.map((t) => `ai-help ${t}`.trim()),
];

/** The date header of a web server (`Date: Mon, 21 Dec 2026`): « Mon » is Monday, not French. */
const HTTP_DATE = /^Date: \w{3}, .* GMT$/;
/** systemctl writes the day too: « since Mon 2026-12-14 ». */
const UNIT_DATE = /^ +Active: .* since \w{3} \d{4}-/;

interface Printed {
  where: string;
  fr: string;
  en: string;
}

/** Every line printed by `commands`, run one after the other from `state`. */
function run(where: string, state: TerminalState, commands: string[], env: EnvId): Printed[] {
  const printed: Printed[] = [];
  let current = state;
  commands.forEach((command, i) => {
    const result = processCommand(current, command, env);
    current = result.newState;
    // Earlier commands stay in `where`: `cat journal.txt` prints back what an `echo` wrote before it.
    const typed = commands.slice(0, i + 1).join(' $ ');
    for (const { text } of result.lines) {
      for (const fr of text.split('\n')) printed.push({ where: `${where} $ ${typed}`, fr, en: localizeTerminalLine(fr) });
    }
  });
  return printed;
}

const PRINTED: Printed[] = ENVS.flatMap((env) => [
  ...SPOKEN.flatMap((command) => run(env, createInitialState(), [command], env)),
  ...curriculum.flatMap((mod) =>
    mod.lessons.flatMap((lesson) => {
      const solution = LESSON_SOLUTIONS[`${mod.id}/${lesson.id}`];
      const commands = solution?.[env] ?? solution?.all;
      if (!commands) return [];
      const setup = lesson.exercise?.setup;
      const state = setup ? setup.apply(createInitialState(env), env) : createInitialState(env);
      return run(`${env} ${mod.id}/${lesson.id}`, state, commands, env);
    }),
  ),
]);

describe('the terminal in English: the note of a prepared exercise', () => {
  it('is translated for every lesson', () => {
    const left = curriculum.flatMap((mod) =>
      mod.lessons.flatMap((lesson) => {
        const setup = lesson.exercise?.setup;
        return [setup?.note, ...Object.values(setup?.noteByEnv ?? {})].filter((note) => note && localizeTerminalLine(note) === note).map((note) => `${mod.id}/${lesson.id}: ${note}`);
      }),
    );
    expect(left).toEqual([]);
  });
});

describe('the terminal in English: what the commands print', () => {
  it('runs enough commands to mean something', () => {
    expect(PRINTED.length).toBeGreaterThan(2000);
    expect(PRINTED.filter((p) => p.en !== p.fr).length).toBeGreaterThan(600);
  });

  it('leaves no French in what the simulator says', () => {
    const left = PRINTED.filter((p) => !isPractice(p.fr) && !HTTP_DATE.test(p.fr) && !UNIT_DATE.test(p.fr)).flatMap((p) => {
      // A tool repeats what was typed (a file name, a commit message): that is the learner's text.
      const typed = p.where.slice(p.where.indexOf('$'));
      const hits = french(p.en).filter((hit) => !typed.includes(hit.replace(/"/g, '')));
      return hits.length ? [`${p.where} — ${hits.join(', ')}\n    fr: ${p.fr}\n    en: ${p.en}`] : [];
    });
    expect([...new Set(left)]).toEqual([]);
  });

  it('does not touch the practice files nor what real tools print', () => {
    for (const line of PRACTICE_LINES) expect(localizeTerminalLine(line)).toBe(line);
    // What the English lessons show unchanged (git, ls, PowerShell output) is the reference of "real output".
    const real = new Set<string>();
    for (const mod of curriculum) {
      for (const lesson of mod.lessons) {
        const body = LESSONS_EN[mod.id]?.lessons[lesson.id];
        lesson.blocks.forEach((block, i) => {
          if (block.type !== 'code') return;
          const english = new Set([body?.blocks[i]?.content ?? '', ...Object.values(body?.blocks[i]?.contentByEnv ?? {})].flatMap((t) => t.split('\n')));
          for (const fr of [block.content, ...Object.values(block.contentByEnv ?? {})]) {
            for (const line of fr.split('\n')) if (english.has(line)) real.add(line);
          }
        });
      }
    }
    expect(real.size).toBeGreaterThan(500);
    expect([...real].filter((line) => localizeTerminalLine(line) !== line)).toEqual([]);
    // Spaces and tabs are part of the output: a line with nothing to translate comes back as it is.
    for (const line of ['remote: ', ' 1) SIGHUP\t 2) SIGINT', 'Enter same passphrase again: ', '    1 ?        00:00:01 init']) {
      expect(localizeTerminalLine(line)).toBe(line);
    }
  });

  it('keeps the boxes closed: a line of a box has the same width in both languages', () => {
    const boxes = PRINTED.filter((p) => /^║.*║$/.test(p.fr));
    expect(boxes.length).toBeGreaterThan(300);
    const broken = boxes.filter((p) => p.en.length !== p.fr.length && p.en.length > 52).map((p) => `${p.where}\n    fr: ${p.fr}\n    en: ${p.en}`);
    expect([...new Set(broken)]).toEqual([]);
    for (const p of boxes) expect(p.en.startsWith('║') && p.en.endsWith('║')).toBe(true);
  });

  it('keeps what stands in columns in its column', () => {
    const column = (text: string) => text.search(/\S\s{2,}\S/) + 1;
    const moved = PRINTED.filter((p) => !/^║/.test(p.fr) && p.en !== p.fr && column(p.fr) > 0)
      .filter((p) => {
        const second = (text: string) => text.length - text.slice(column(text)).trimStart().length;
        // The English may only push the next column further when its own text is longer.
        return second(p.en) < second(p.fr);
      })
      .map((p) => `${p.where}\n    fr: ${p.fr}\n    en: ${p.en}`);
    expect([...new Set(moved)]).toEqual([]);
  });
});

// ── 3. The table itself ─────────────────────────────────────────────────────

const PAIRS: Pair[] = TERMINAL_EN.map(([fr, en], i) => ({ key: `TERMINAL_EN[${i}]`, fr, en }));
const placeholders = (text: string) => (text.match(/\{\d+\}/g) ?? []).sort().join(' ');

describe('the terminal in English: the table', () => {
  it('has no entry twice and no entry that changes nothing by mistake', () => {
    const keys = TERMINAL_EN.map(([fr]) => fr);
    expect(keys.filter((k, i) => keys.indexOf(k) !== i)).toEqual([]);
    expect(TERMINAL_EN.filter(([fr, en]) => fr === en).map(([fr]) => fr)).toEqual([]);
  });

  it('puts every value of the French message in the English one', () => {
    expect(PAIRS.filter((p) => placeholders(p.fr) !== placeholders(p.en)).map((p) => p.fr)).toEqual([]);
  });

  it('keeps commands, numbers and names, and leaves no French', () => {
    // Lines of a box are cut where the box ends, so a sentence and its numbers can sit on two entries.
    expect(auditPairs(PAIRS, { allow: NAMES }).filter((p) => !/numbers:/.test(p) || /`/.test(p))).toEqual([]);
    expect(PAIRS.filter((p) => PLAIN_FRENCH.test(p.en.replace(/`[^`]*`/g, '§'))).map((p) => p.en)).toEqual([]);
  });

  it('names the reset button as the lesson page does', () => {
    const fr = TERMINAL_EN.filter(([text]) => text.includes(`« ${APP_COPY.fr.lesson.reset} »`));
    expect(fr.length).toBeGreaterThan(10);
    for (const [, en] of fr) expect(en).toContain(`"${APP_COPY.en.lesson.reset}"`);
    for (const [text] of TERMINAL_EN) {
      if (/Cliquez sur/.test(text)) expect(text).toContain(`« ${APP_COPY.fr.lesson.reset} »`);
    }
  });

  it('says the same thing as the examples of the lessons', () => {
    const drift: string[] = [];
    for (const mod of curriculum) {
      for (const lesson of mod.lessons) {
        const body = LESSONS_EN[mod.id]?.lessons[lesson.id];
        lesson.blocks.forEach((block, i) => {
          if (block.type !== 'code') return;
          const english = body?.blocks[i];
          const variants: [string, string | undefined][] = [
            [block.content, english?.content],
            ...ENVS.map((env): [string, string | undefined] => [block.contentByEnv?.[env] ?? '', english?.contentByEnv?.[env]]),
          ];
          for (const [fr, en] of variants) {
            if (!fr || !en) continue;
            const a = fr.split('\n');
            const b = en.split('\n');
            a.forEach((line, n) => {
              // What the simulator prints, not what the lesson comments on.
              if (/^\s*(#|\$|PS>|%)/.test(line)) return;
              const said = localizeTerminalLine(line);
              if (said !== line && b[n] !== said) drift.push(`${mod.id}/${lesson.id} block ${i} line ${n + 1}\n    lesson:   ${b[n]}\n    terminal: ${said}`);
            });
          }
        });
      }
    }
    expect(drift).toEqual([]);
  });
});

describe('the terminal in English: what the learner wrote is theirs', () => {
  /** What a command prints, line by line, as the English page shows it. */
  const shown = (command: string) =>
    processCommand(createInitialState(), command, 'linux').lines.map((l) => localizeTerminalOutput(l.text, command));

  it.each([
    'echo tous les paquets',
    'echo Options :',
    'echo "Étape 1/2 : bonjour"',
    'echo racine',
    'echo Exercice réussi !',
  ])('prints back the words of `%s` untouched', (command) => {
    const french = processCommand(createInitialState(), command, 'linux').lines.map((l) => l.text);
    expect(french.length).toBeGreaterThan(0);
    expect(shown(command)).toEqual(french);
  });

  it('keeps a name the learner typed inside a translated message', () => {
    // « racine » is also a word of the simulator (the root): typed as a command, it is only a name.
    for (const line of [...shown('racine'), ...shown('help racine'), ...shown('man dossier')]) {
      expect(line).not.toMatch(/\broot\b|\bfolder\b/);
    }
    expect(shown('racine').join('\n')).toContain('racine');
    expect(shown('help racine').join('\n')).toContain('racine');
  });

  it('still translates the simulator around it', () => {
    expect(shown('help').join('\n')).toContain('Available commands');
    expect(frenchLeftovers(shown('help chmod').join('\n'), NAMES)).toEqual([]);
  });

  it('answers at once to a very long line', () => {
    const start = performance.now();
    localizeTerminalLine('⚠ '.repeat(300));
    localizeTerminalLine('⚠ '.repeat(5000));
    localizeTerminalLine('mot '.repeat(150));
    localizeTerminalLine(`${'a: '.repeat(190)}fin`);
    expect(performance.now() - start).toBeLessThan(500);
  });
});
