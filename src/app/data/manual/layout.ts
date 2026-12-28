/** Lays a manual out in one language, for one system: what the reader shows and what a pipe receives. */
import { HEADINGS } from './headings';
import type { TerminalEnv } from '../commands/types';
import type { Block, CmdletManual, KeysManual, ManualLanguage, ManualPage, OptionRow, PerSystem, Said, TopicManual, UnixManual } from './types';

const head = (text: string): Block => ({ kind: 'head', text });
const text = (said: string): Block => ({ kind: 'text', text: said });
const code = (line: string): Block => ({ kind: 'code', text: line });

interface In { language: ManualLanguage }
const pick = ([fr, en]: Said, { language }: In) => (language === 'fr' ? fr : en);
const word = (row: readonly [string, string, string], { language }: In) => (language === 'fr' ? row[1] : row[2]);

/** What is said for this system. On Windows, these programs are those of a Mac unless the page says otherwise. */
export const onSystem = <T,>(said: PerSystem<T>, system: TerminalEnv): T => (system === 'windows' ? said.windows ?? said.macos : said[system]);
/** How this system writes an option; '' where it does not have it. */
export const termOn = (o: OptionRow, system: TerminalEnv): string => (system === 'linux' ? o[0] : system === 'windows' ? o[4] ?? o[1] : o[1]);

/** The options of this system, with those this terminal plays marked. */
function optionRows(page: UnixManual, system: TerminalEnv, how: In): Array<Extract<Block, { kind: 'row' }>> {
  const plays = new Set(onSystem(page.plays, system).split(' ').filter(Boolean));
  return page.options.filter((o) => termOn(o, system)).map((o) => {
    const term = termOn(o, system);
    return { kind: 'row', term, text: how.language === 'fr' ? o[2] : o[3], here: optionNames(term).some((name) => plays.has(name)) };
  });
}

/** `-w, --width=COLS`: `-w` and `--width`; `-U<n>`: `-U`. */
export const optionNames = (term: string): string[] => term.split(', ').map((t) => (t === '-,' ? t : t.replace(/(?<=.)(?:\[?[=[ ].*)$/, '').replace(/^(-[A-Za-z])<.*$/, '$1')));

/** More than this, and the options that work here come first, under their own title. */
const LONG_LIST = 30;
function optionSections(rows: Block[], language: ManualLanguage): Block[] {
  const h = HEADINGS[language];
  const played = rows.filter((r) => r.kind === 'row' && r.here);
  if (!rows.length) return [];
  if (rows.length <= LONG_LIST || !played.length) return [head(h.options), ...(played.length ? [text(h.here)] : []), ...rows];
  return [head(h.optionsHere), text(h.here), ...played, head(h.optionsOther), ...rows.filter((r) => !played.includes(r))];
}

export function unixPage(page: UnixManual, system: TerminalEnv, language: ManualLanguage): ManualPage {
  const how = { language };
  const h = HEADINGS[language];
  const rows = optionRows(page, system, how);
  const { version, url } = onSystem(page.source, system);
  return {
    title: system === 'windows' ? page.name : `${page.name}(1)`,
    blocks: [
      head(h.name), text(`${page.name} - ${pick(page.title, how)}`),
      head(h.brief), text(pick(page.brief, how)),
      head(h.examples), text(h.invented), ...page.examples.map((e): Block => ({ kind: 'row', term: e[0], text: word(e, how) })),
      head(h.synopsis), ...onSystem(page.usage, system).map(code),
      ...optionSections(rows, language),
      ...(page.notes ?? []).filter((n) => !n.on || n.on === system).flatMap((n) => [head(pick(n.title, how)), ...n.text.map((t) => text(pick(t, how)))]),
      head(h.status), ...page.status.map((s): Block => ({ kind: 'row', term: s[0], text: word(s, how) })),
      head(h.see), text(page.see.join(', ')),
      head(h.about), text(h.source(version, url)), ...(system === 'windows' ? [text(isGit(page.name) ? h.winBrowser : h.winNoPage)] : []),
    ],
  };
}
const isGit = (name: string) => /^git(?:-|$)/.test(name);

/** Where to read the whole page: `git help commit` on every system, `help tar` in PowerShell. */
export const manualCommand = (name: string, system: TerminalEnv): string =>
  isGit(name) ? `git help${name === 'git' ? ' git' : ` ${name.slice(4)}`}` : `${system === 'windows' ? 'help' : 'man'} ${name}`;

/** What `ls --help` prints: the syntax, every option, where to read more. `only`: some of the options. */
export function unixHelp(page: UnixManual, system: TerminalEnv, language: ManualLanguage, only: (names: string[]) => boolean = () => true): Block[] {
  const how = { language };
  return [
    ...onSystem(page.usage, system).map((line, i) => text(`${i ? (language === 'fr' ? '         ou :' : '   or:') : language === 'fr' ? 'Utilisation :' : 'Usage:'} ${line}`)),
    text(capital(pick(page.title, how))),
    head(''), ...optionRows(page, system, how).filter((r) => only(optionNames(r.term))).map((r): Block => ({ ...r, here: false })),
    head(''), text(HEADINGS[language].more(manualCommand(page.name, system))),
  ];
}
const capital = (said: string) => `${said[0].toUpperCase()}${said.slice(1)}.`;

export type HelpView = 'default' | 'detailed' | 'full' | 'examples' | 'parameters';

/** The help of a cmdlet, in the order of Get-Help. `only`: the names asked with -Parameter. */
export function cmdletPage(page: CmdletManual, view: HelpView, language: ManualLanguage, only?: (name: string) => boolean): ManualPage {
  const how = { language };
  const h = HEADINGS[language];
  const plays = new Set(page.plays.split(' ').filter(Boolean));
  const colon = language === 'fr' ? ' : ' : ': ';
  // In the order of the page: what serves most comes first.
  const order = Object.keys(page.parameters);
  const parameters = [...page.facts.parameters].sort((a, b) => order.indexOf(a.name) - order.indexOf(b.name)).filter((p) => !only || only(p.name)).map((p): Block => ({
    kind: 'row',
    term: p.type === 'SwitchParameter' ? `-${p.name}` : `-${p.name} <${p.type}>`,
    text: pick(page.parameters[p.name], how),
    here: plays.has(p.name),
    ...(view === 'full' || view === 'parameters' ? { detail: [
      [h.required, p.required ? h.yes : h.no],
      [h.position, p.position === undefined ? h.no : h.positionAt(p.position)],
      [h.pipeline, p.pipeline === undefined ? h.no : p.pipeline === 'name' ? h.byName : h.byValue],
      ...(p.aliases?.length ? [[h.also, p.aliases.map((a) => `-${a}`).join(', ')]] : []),
    ].map((pair) => pair.join(colon)).join(' · ') } : {}),
  }));
  if (view === 'parameters') return { title: page.name, blocks: parameters };
  const examples = [head('EXAMPLES'), text(h.invented), ...page.examples.map((e): Block => ({ kind: 'row', term: e[0], text: word(e, how) }))];
  const top = [head('NAME'), text(page.name), head('SYNOPSIS'), text(pick(page.title, how))];
  if (view === 'examples') return { title: page.name, blocks: [...top, ...examples] };
  // Where-Object has 33 of them, one for each comparison: two are enough to start.
  const hidden = view === 'full' || page.facts.syntax.length <= 6 ? 0 : page.facts.syntax.length - 2;
  const syntax = hidden ? page.facts.syntax.slice(0, 2) : page.facts.syntax;
  return {
    title: page.name,
    blocks: [
      ...top,
      head('SYNTAX'), ...syntax.map(code), ...(hidden ? [text(h.moreSyntax(hidden, page.name))] : []),
      head('DESCRIPTION'), text(pick(page.brief, how)),
      ...(view === 'default' ? [] : [head('PARAMETERS'), ...(plays.size ? [text(h.here)] : []), ...(view === 'full' && page.facts.syntax.length > 1 ? [text(h.severalWays)] : []), ...parameters]),
      ...(view === 'default' ? [] : examples),
      ...(page.facts.aliases.length ? [head('ALIASES'), text(page.facts.aliases.join(', '))] : []),
      head('RELATED LINKS'), text(page.see.join(', ')),
      head('REMARKS'), ...(view === 'default' ? h.winRemarks(page.name).map(text) : []), text(h.winSource(page.url)), text(h.winNew),
    ],
  };
}

export function keysPage(page: KeysManual, language: ManualLanguage): ManualPage {
  const how = { language };
  const h = HEADINGS[language];
  return {
    title: pick(page.title, how),
    blocks: [
      ...page.brief.map((b) => text(pick(b, how))),
      text(h.keysHere),
      ...page.sections.flatMap((s) => [head(pick(s.title, how)), ...s.rows.map((r): Block => ({ kind: 'row', term: r[0], text: word([r[0], r[1], r[2]], how), here: r[3] }))]),
      head(h.about), text(h.keysSource(page.source.version, page.source.url)),
    ],
  };
}

/** The language of a shell: `man bash`, `Get-Help about_Redirection`. */
export function topicPage(page: TopicManual, system: TerminalEnv, language: ManualLanguage): ManualPage {
  const how = { language };
  const h = HEADINGS[language];
  const windows = system === 'windows';
  return {
    title: windows ? page.name : `${page.name}(1)`,
    blocks: [
      ...(windows ? [head('TOPIC'), text(page.name), head('SHORT DESCRIPTION'), text(pick(page.title, how)), head('LONG DESCRIPTION')] : [head(h.name), text(`${page.name} - ${pick(page.title, how)}`), head(h.brief)]),
      text(pick(page.brief, how)),
      head(h.examples), text(h.invented), ...page.examples.map((e): Block => ({ kind: 'row', term: e[0], text: word(e, how) })),
      text(h.topicHere),
      ...page.sections.flatMap((s) => [
        head(pick(s.title, how)), ...(s.text ?? []).map((t) => text(pick(t, how))),
        ...s.rows.map((r): Block => ({ kind: 'row', term: r[0], text: word([r[0], r[1], r[2]], how), here: r[3] })),
      ]),
      head(h.see), text(page.see.join(', ')),
      head(h.about), text(h.topicSource(page.source.version, page.source.url)), ...(windows ? [text(h.winNew)] : []),
    ],
  };
}

const bare = (said: string) => said.replace(/`([^`]+)`/g, '$1');

/**
 * As lines of text. `onScreen`: an option, then its words on the next line,
 * which reads well however narrow the window is. In a pipe both are on one
 * line: `ls --help | grep taille` finds the option with its explanation.
 */
export function toLines(blocks: readonly Block[], onScreen: boolean): string[] {
  const out: string[] = [];
  // Under a title, the text moves to the right, as in a real manual.
  let under = '';
  for (const b of blocks) {
    if (b.kind === 'head') {
      if (out.length) out.push('');
      if (b.text) out.push(b.text);
      under = b.text ? '    ' : '';
    } else if (b.kind === 'text') out.push(under + bare(b.text));
    else if (b.kind === 'code') out.push(`    ${b.text}`);
    else if (b.kind === 'line') out.push(b.text);
    else {
      const term = `  ${b.here ? '✓ ' : ''}${b.term}`;
      if (onScreen) out.push(term, `      ${bare(b.text)}`, ...(b.detail ? [`      ${b.detail}`] : []));
      else out.push(`${term.padEnd(28)}  ${bare(b.text)}`);
    }
  }
  return out;
}
