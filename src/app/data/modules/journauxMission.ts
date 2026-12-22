/**
 * Last lesson of « Journaux et détection »: an investigation with no command
 * given. The learner reads two logs, writes three facts, seals the evidence.
 * English in i18n/lessons/journaux-2.ts (same blocks, same order).
 */
import type { ExerciseCheckContext, Lesson } from '../curriculum';
import type { TerminalState } from '../commands/types';
import { homeFileContent } from '../exerciseSteps';
import { bikeShop, CASE, CASE_SSH, CASE_WEB } from '../journauxSetup';
import { fingerprint } from '../offensiveSetup';

const NOTE = 'incident.md';
const SEALS = 'empreintes.txt';
const note = (state: TerminalState): string => homeFileContent(state, NOTE) ?? '';
/** An address on its own: `198.51.100.140` is not found in `198.51.100.1400`. */
const names = (text: string, word: string): boolean => new RegExp(`(?<![\\w.])${word.replace(/\./g, '\\.')}(?![\\w]|\\.\\d)`, 'i').test(text);
/** A copy of the log is not a finding: two of its lines are already too many. */
const copied = (text: string): boolean => text.split('\n').filter((l) => /sshd\[\d+\]:|"GET \//.test(l)).length > 1;
/** A note may rule one candidate out; listing them all concludes nothing. */
const listed = (text: string, words: string[]): boolean => words.filter((w) => names(text, w)).length > 1;
const otherAddress = (text: string): boolean =>
  listed(text, [CASE.loudest, '192.168.1.44']) ||
  // Addresses alone on a line, several of them: nothing says which one.
  text.split('\n').some((l) => /^[\d.\s,;]+$/.test(l) && (l.match(/\d+(?:\.\d+){3}/g)?.length ?? 0) > 1);
const otherAccount = (text: string): boolean => listed(text, ['root', 'admin', 'user']);
const otherTime = (text: string): boolean => [/(?<!\d)0?1\s?[:hH]\s?05(?!\d)/, /(?<!\d)0?8\s?[:hH]\s?(?:29|30)(?!\d)/].every((time) => time.test(text));
const CHOOSE = 'Un rapport tranche : gardez seulement ce qui concerne l\'intrus. Réécrivez la note avec `>`.';
const hasAddress = (state: TerminalState): boolean => names(note(state), CASE.address) && !otherAddress(note(state)) && !copied(note(state));
const hasAccount = (state: TerminalState): boolean => hasAddress(state) && names(note(state), CASE.account) && !otherAccount(note(state));
const hasTime = (state: TerminalState): boolean => hasAccount(state) && /(?<!\d)0?3\s?[:hH]\s?47(?!\d)/.test(note(state)) && !otherTime(note(state));
const sealed = (state: TerminalState): boolean => {
  const text = (homeFileContent(state, SEALS) ?? '').toLowerCase();
  return [CASE_SSH, CASE_WEB].every((log) => text.includes(fingerprint(log)));
};

/** What every step says first: the evidence was changed, the file is in the wrong folder, the note is a copy or was wiped. */
function trouble(ctx: ExerciseCheckContext, known: Array<(state: TerminalState) => boolean>): string | undefined {
  const { state } = ctx;
  if (homeFileContent(state, 'journaux', 'ssh.log') !== CASE_SSH || homeFileContent(state, 'journaux', 'access.log') !== CASE_WEB) {
    return 'Un des deux journaux a changé ou disparu : la preuve n\'est plus bonne. Cliquez sur « Réinitialiser » pour les retrouver.';
  }
  if (/>|tee|out-file|cp |mv |copy|move/i.test(ctx.command) && [NOTE, SEALS].some((f) => homeFileContent(state, 'journaux', f) !== undefined && homeFileContent(ctx.prevState, 'journaux', f) !== homeFileContent(state, 'journaux', f))) {
    return 'Ce fichier est dans le dossier `journaux`. Revenez dans votre dossier personnel, puis écrivez-le là.';
  }
  if (copied(note(state))) return 'C\'est une copie du journal. Un rapport donne des faits : recommencez la note avec l\'adresse seulement.';
  const written = note(state);
  if (names(written, CASE.address) && (otherAddress(written) || otherAccount(written) || otherTime(written))) return CHOOSE;
  return known.every((fact) => fact(state)) ? undefined : 'Un constat déjà écrit n\'est plus dans `incident.md` : `>` remplace toute la note. Réécrivez ce qui manque, puis ajoutez la suite avec `>>`.';
}

export const missionEnquete: Lesson = {
  id: 'mission-enquete',
  title: 'Mission — La nuit du magasin de vélos',
  description: 'Sans commande donnée : trouvez qui est entré, avec quel compte et à quelle heure, puis scellez les preuves',
  blocks: [
    {
      type: 'text',
      content:
        'Un nouveau client vous appelle : un magasin de vélos. « Quelqu\'un a changé nos prix cette nuit. » On vous confie deux journaux, celui de SSH et celui du site. Cette fois, personne ne vous dit quoi taper : tout ce qu\'il faut est dans les quatre leçons précédentes.',
    },
    {
      type: 'text',
      content:
        '**La méthode, dans l\'ordre.**\n• **Élargir** : quelles adresses reviennent, et combien de fois ?\n• **Resserrer** : laquelle a réussi quelque chose ? Celle qui fait le plus de bruit n\'est pas forcément la bonne.\n• **Dater** : à quelle heure exacte ?\n• **Recouper** : l\'autre journal raconte-t-il la même histoire ?\n• **Écrire** : des faits, pas des impressions. « Connexion réussie à telle heure », et non « le pirate est entré ».',
    },
    {
      type: 'info',
      content:
        '**Sceller une preuve.** Un journal est un simple fichier texte : tout le monde peut l\'accuser d\'avoir été modifié. Prenez son empreinte SHA-256 dès que vous le recevez, avec `sha256sum notes.txt` par exemple, et gardez-la dans un fichier à part. Si l\'empreinte est la même dans six mois, le journal n\'a pas bougé d\'une virgule. La commande accepte plusieurs fichiers à la suite.',
      contentByEnv: {
        macos:
          '**Sceller une preuve.** Un journal est un simple fichier texte : tout le monde peut l\'accuser d\'avoir été modifié. Prenez son empreinte SHA-256 dès que vous le recevez, avec `shasum -a 256 notes.txt` par exemple, et gardez-la dans un fichier à part. Si l\'empreinte est la même dans six mois, le journal n\'a pas bougé d\'une virgule. La commande accepte plusieurs fichiers à la suite.',
        windows:
          '**Sceller une preuve.** Un journal est un simple fichier texte : tout le monde peut l\'accuser d\'avoir été modifié. Prenez son empreinte SHA-256 dès que vous le recevez, avec `Get-FileHash notes.txt` par exemple, et gardez-la dans un fichier à part. Si l\'empreinte est la même dans six mois, le journal n\'a pas bougé d\'une virgule. Un joker prend plusieurs fichiers d\'un coup, comme `Get-FileHash *.txt`.',
      },
    },
    {
      type: 'warning',
      content:
        'Une entreprise touchée doit prévenir vite. En Belgique, les organisations soumises à la loi NIS2 signalent un incident important au CCB (Centre pour la Cybersécurité Belgique) dans les 24 heures après l\'avoir découvert. En France, l\'ANSSI joue ce rôle. Vos trois lignes de faits, prêtes le matin même, valent mieux qu\'un beau rapport dans un mois.',
    },
    {
      type: 'tip',
      content:
        'Ce métier existe : analyste SOC (« Security Operations Center »), la personne qui surveille les journaux d\'une entreprise et décide si une alerte est vraie. Ses outils, appelés SIEM, rassemblent des millions de lignes. Les questions qu\'il leur pose sont celles que vous posez ici.',
    },
  ],
  exercise: {
    instruction: 'Enquêtez dans le dossier `journaux`, puis écrivez vos trois constats dans `incident.md`, dans votre dossier personnel : l\'adresse de l\'intrus, le compte utilisé, l\'heure d\'entrée.',
    hint: 'Une adresse qui insiste n\'est pas une adresse qui entre. Cherchez d\'abord les connexions acceptées, puis comparez avec les échecs.',
    steps: [
      {
        instruction: 'Quelle adresse a forcé l\'entrée ? Quand vous êtes sûr de vous, écrivez-la dans `incident.md`.',
        hint: 'Affichez les connexions réussies de la nuit. L\'une suit une rafale d\'échecs sur le même compte, depuis Internet. Écrivez ensuite avec `echo` et une redirection.',
        check: ({ state }) => hasAddress(state),
        warn: (ctx) => {
          if (trouble(ctx, [])) return trouble(ctx, []);
          if (names(note(ctx.state), CASE.loudest)) return 'Cette adresse a fait beaucoup de bruit, mais est-elle entrée ? Cherchez une connexion acceptée à son nom.';
          return names(note(ctx.state), '192.168.1.44') ? 'Cette adresse est interne, à 8 h 30, après une seule erreur : un employé mal réveillé. Cherchez plus tôt dans la nuit.' : undefined;
        },
      },
      {
        instruction: 'Avec quel compte ? Ajoutez son nom à `incident.md`, sans effacer l\'adresse.',
        hint: 'Le nom du compte est sur la même ligne que la connexion acceptée. `>` remplace, `>>` ajoute.',
        check: ({ state }) => hasAccount(state),
        warn: (ctx) => trouble(ctx, [hasAddress]),
      },
      {
        instruction: 'À quelle heure ? Ajoutez l\'heure et les minutes de la connexion réussie, par exemple `08:30`.',
        hint: 'L\'heure de la connexion acceptée, et non celle du premier échec.',
        check: ({ state }) => hasTime(state),
        warn: (ctx) => trouble(ctx, [hasAddress, hasAccount]) ?? (/(?<!\d)0?3\s?[:hH]\s?4[56](?!\d)/.test(note(ctx.state)) ? 'C\'est l\'heure d\'un échec. Reprenez la ligne de la connexion acceptée.' : undefined),
      },
      {
        instruction: 'Scellez les preuves : enregistrez l\'empreinte SHA-256 des **deux** journaux dans `empreintes.txt`, dans votre dossier personnel.',
        hint: 'Une seule commande peut mesurer les deux fichiers. Envoyez son résultat dans le fichier demandé.',
        check: ({ state }) => hasTime(state) && sealed(state),
        warn: (ctx) => {
          if (trouble(ctx, [hasAddress, hasAccount, hasTime])) return trouble(ctx, [hasAddress, hasAccount, hasTime]);
          const text = (homeFileContent(ctx.state, SEALS) ?? '').toLowerCase();
          if (!text) return undefined;
          return [CASE_SSH, CASE_WEB].some((log) => text.includes(fingerprint(log))) ? 'Il manque l\'empreinte de l\'autre journal.' : 'Ce fichier ne contient pas l\'empreinte des deux journaux. Mesurez `ssh.log` et `access.log`, dans le dossier `journaux`.';
        },
      },
    ],
    setup: bikeShop,
    successMessage: 'Enquête bouclée ! L\'adresse la plus bruyante n\'était qu\'un robot. L\'intrus, lui, a lu la page de l\'équipe, y a trouvé le prénom de Claire, puis a deviné son mot de passe au septième essai. Vous avez les faits, l\'heure et des preuves scellées : c\'est le travail d\'un analyste.',
  },
};
