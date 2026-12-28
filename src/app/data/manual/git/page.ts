import type { ExampleRow, OptionRow, Said, UnixManual } from '../types';
import { everywhere, gitSource, VERSION_NOTE } from './rows';

interface GitPage {
  title: Said;
  brief: Said;
  examples: readonly ExampleRow[];
  usage: readonly string[];
  options: readonly OptionRow[];
  notes?: UnixManual['notes'];
  /** What a status other than the usual ones means. */
  status?: readonly ExampleRow[];
  see: readonly string[];
  /** The options this terminal plays, separated by spaces. */
  plays: string;
}

/** The page of one git command: `git commit --help`, `git help commit`, `man git-commit`. */
export function gitPage(command: string, page: GitPage): UnixManual {
  const { usage, status = [], plays, notes = [], ...said } = page;
  return {
    kind: 'unix',
    name: command,
    ...said,
    usage: everywhere(usage),
    notes: [...notes, ...(page.options.some(([linux]) => !linux) ? [VERSION_NOTE] : [])],
    status: [
      ['0', 'tout s\'est bien passé', 'everything went well'],
      ...status,
      ['128', 'git s\'est arrêté : pas de dépôt ici, nom inconnu…', 'git stopped: no repository here, unknown name…'],
      ['129', 'la commande est mal écrite', 'the command is written wrong'],
    ],
    source: gitSource(command),
    plays: everywhere(plays),
  };
}
