/**
 * Module « Données & calculs », first lesson: search and replace.
 * The others are in donneesColonnes.ts, donneesCalculer.ts, donneesMission.ts and donneesPython.ts.
 * English in i18n/lessons/donnees.ts (same blocks, same order).
 */
import type { ExerciseCheckContext, Lesson, Module } from '../curriculum';
import { replaceText, SHOP, SITE } from '../donneesSetup';
import { inHomeDir } from '../exerciseSteps';
import { calculer } from './donneesCalculer';
import { copyOf, fileOf, linesOf, onScreen, same } from './donneesChecks';
import { colonnes } from './donneesColonnes';
import { missionDonnees } from './donneesMission';
import { python } from './donneesPython';

const SECURE = SITE.map((l) => l.replace(/http:/g, 'https:'));
const FIRST_ONLY = SITE.map((l) => l.replace('http:', 'https:'));
const conf = (ctx: ExerciseCheckContext): string[] => linesOf(ctx.state, 'site.conf');
const port = (ctx: ExerciseCheckContext): string | undefined => conf(ctx).find((l) => l.startsWith('port'));
/** Whatever the port: the addresses are all secure. */
const secured = (lines: string[]): boolean => same(lines.filter((l) => !l.startsWith('port')), SECURE.slice(0, 4));

/** The last command that wrote 443 looked for any number, not for 8080. */
const anyNumber = (ctx: ExerciseCheckContext): boolean => !/8080/.test([...ctx.prevState.commandHistory, ctx.command].filter((c) => /443/.test(c)).pop() ?? '');

const FIRST = 'La ligne `secours` contient deux adresses, et une seule a changé : par défaut, seul le premier de chaque ligne est remplacé.';
const BACKUP_LOST = 'La copie d\'origine `site.conf.bak` n\'est plus intacte : elle a été remplacée ou déplacée. Pour une nouvelle modification, laissez-la tranquille et sauvegardez sous un autre nom. Cliquez sur « Réinitialiser » pour la retrouver.';
function confTrouble(ctx: ExerciseCheckContext): string | undefined {
  if (!inHomeDir(ctx.state, SHOP)) return 'Vous avez quitté le dossier de l\'exercice : revenez-y avec `cd ~/boutique`.';
  if (conf(ctx).length === 0 && copyOf(ctx.state, SITE, [])) return 'L\'ancienne version est à l\'abri dans une copie : recréez `site.conf` à partir d\'elle.';
  if (fileOf(ctx.state, 'site.conf') === undefined) return '`site.conf` a disparu. Cliquez sur « Réinitialiser » pour le retrouver.';
  if (conf(ctx).length === 0) return `\`site.conf\` est vide ou a disparu : un \`>\` vers le fichier qu'on lit le vide avant la lecture. Cliquez sur « Réinitialiser » pour le retrouver.`;
  if (conf(ctx).some((l) => l.includes('httpss'))) return `Le remplacement a été fait deux fois : \`httpss\` ne mène nulle part. Cliquez sur « Réinitialiser » pour le retrouver.`;
  return undefined;
}

const remplacer: Lesson = {
  id: 'remplacer',
  title: 'Remplacer du texte — Changer un mot partout',
  description: 'Changer une adresse, un prix ou un nom dans tout un fichier, sans l\'ouvrir',
  blocks: [
    {
      type: 'text',
      content:
        'Une adresse change, et elle est écrite à quarante endroits. À la main, on en oublie toujours une. `sed` lit un texte ligne par ligne, remplace ce que vous demandez, et affiche le résultat.',
      contentByEnv: {
        windows:
          'Une adresse change, et elle est écrite à quarante endroits. À la main, on en oublie toujours une. PowerShell lit le fichier, puis `-replace` remplace ce que vous demandez dans chaque ligne, et affiche le résultat.',
      },
    },
    {
      type: 'code',
      content:
        '$ cat menu.txt\nsoupe 6 euros\ntarte 5 euros\njus 2 euros, eau 2 euros\n$ sed \'s/euros/EUR/\' menu.txt\nsoupe 6 EUR\ntarte 5 EUR\njus 2 EUR, eau 2 euros\n$ sed \'s/euros/EUR/g\' menu.txt\nsoupe 6 EUR\ntarte 5 EUR\njus 2 EUR, eau 2 EUR',
      contentByEnv: {
        windows:
          'PS> Get-Content menu.txt\nsoupe 6 euros\ntarte 5 euros\njus 2 euros, eau 2 euros\nPS> (Get-Content menu.txt) -replace \'euros\', \'EUR\'\nsoupe 6 EUR\ntarte 5 EUR\njus 2 EUR, eau 2 EUR',
      },
      label: 'Remplacer, sans toucher au fichier',
    },
    {
      type: 'text',
      content:
        '**Lisez `s/euros/EUR/g` par morceaux.** `s` pour substituer, puis ce qu\'on cherche, puis ce qu\'on met à la place. Les barres séparent les morceaux. Le `g` final veut dire « partout dans la ligne ». Sans lui, seul le premier de chaque ligne change : regardez l\'eau.\n\nLes apostrophes protègent l\'ordre : sans elles, votre terminal pourrait lire certains signes à sa façon.',
      contentByEnv: {
        windows:
          '**Lisez-la par morceaux.** Les parenthèses lisent tout le fichier. Puis `-replace` attend deux textes, séparés par une virgule : ce qu\'on cherche, et ce qu\'on met à la place. Tout est remplacé, même deux fois sur la même ligne.\n\n`-replace` ne fait pas la différence entre majuscules et minuscules. Pour la faire, écrivez `-creplace`.',
      },
    },
    {
      type: 'code',
      content:
        '$ sed \'s/[0-9][0-9]* euros/prix du jour/g\' menu.txt\nsoupe prix du jour\ntarte prix du jour\njus prix du jour, eau prix du jour',
      contentByEnv: {
        windows:
          'PS> (Get-Content menu.txt) -replace \'\\d+ euros\', \'prix du jour\'\nsoupe prix du jour\ntarte prix du jour\njus prix du jour, eau prix du jour',
      },
      label: 'Chercher un nombre, quel qu\'il soit',
    },
    {
      type: 'info',
      content:
        'Ce qu\'on cherche est un **motif**, comme avec `grep`. `[0-9]` est un chiffre, et `*` répète ce qui précède, zéro fois ou plus : `[0-9][0-9]*` est donc un nombre entier. Le point, lui, vaut n\'importe quel caractère. Pour chercher un vrai point, écrivez `\\.`.\n\nLe texte contient des barres, comme un chemin ? Prenez un autre séparateur : `s|/img/|/photos/|`.',
      contentByEnv: {
        windows:
          'Ce qu\'on cherche est un **motif**, comme avec `Select-String`. `\\d` est un chiffre, et `+` répète ce qui précède : `\\d+` est donc un nombre entier. Le point, lui, vaut n\'importe quel caractère. Pour chercher un vrai point, écrivez `\\.`.',
      },
    },
    {
      type: 'code',
      content:
        '$ cat menu.txt | tr \' \' \';\'\nsoupe;6;euros\ntarte;5;euros\njus;2;euros,;eau;2;euros\n$ cat menu.txt | tr \'a-z\' \'A-Z\'\nSOUPE 6 EUROS\nTARTE 5 EUROS\nJUS 2 EUROS, EAU 2 EUROS',
      contentByEnv: {
        windows:
          'PS> (Get-Content menu.txt) -replace \' \', \';\'\nsoupe;6;euros\ntarte;5;euros\njus;2;euros,;eau;2;euros\nPS> (Get-Content menu.txt).ToUpper()\nSOUPE 6 EUROS\nTARTE 5 EUROS\nJUS 2 EUROS, EAU 2 EUROS',
      },
      label: 'Un caractère contre un autre : tr',
      labelByEnv: { windows: 'Un caractère contre un autre, et tout en majuscules' },
    },
    {
      type: 'text',
      content:
        '`tr` (translate) ne connaît pas les mots : il échange des **caractères**, un par un. Pratique pour changer un séparateur ou passer en majuscules. Il ne lit pas de fichier lui-même : donnez-lui le texte avec `|`. Sous Linux, il laisse les lettres accentuées comme elles sont : `é` reste `é`.',
      contentByEnv: {
        macos:
          '`tr` (translate) ne connaît pas les mots : il échange des **caractères**, un par un. Pratique pour changer un séparateur ou passer en majuscules. Il ne lit pas de fichier lui-même : donnez-lui le texte avec `|`. Avec `a-z`, les lettres accentuées ne changent pas : `é` reste `é`.',
        windows:
          'Pour un seul caractère, c\'est la même commande que pour un mot. `.ToUpper()` met tout en majuscules, lettres accentuées comprises, et `.ToLower()` tout en minuscules.',
      },
    },
    {
      type: 'code',
      content:
        '$ sed -i.bak \'s/euros/EUR/g\' menu.txt\n$ head -1 menu.txt\nsoupe 6 EUR\n$ head -1 menu.txt.bak\nsoupe 6 euros',
      contentByEnv: {
        windows:
          'PS> Copy-Item menu.txt menu.txt.bak\nPS> (Get-Content menu.txt) -replace \'euros\', \'EUR\' | Set-Content menu.txt\nPS> Get-Content menu.txt -TotalCount 1\nsoupe 6 EUR\nPS> Get-Content menu.txt.bak -TotalCount 1\nsoupe 6 euros',
      },
      label: 'Modifier le fichier, et garder l\'ancienne version',
    },
    {
      type: 'warning',
      content:
        '**N\'écrivez jamais `sed … menu.txt > menu.txt`.** Votre terminal vide le fichier avant que `sed` ne le lise : il ne reste rien. L\'option `-i.bak` est faite pour cela. Elle modifie le fichier et garde l\'ancien sous le nom `menu.txt.bak`.\n\nUne seconde fois, elle remplace aussi cette copie. Choisissez alors une autre fin, par exemple `-i.v2`.',
      contentByEnv: {
        windows:
          '**Les parenthèses sont obligatoires pour réécrire le même fichier.** Avec elles, PowerShell lit tout, puis écrit. Faites d\'abord une copie : après `Set-Content`, l\'ancien texte n\'existe plus.',
      },
    },
    {
      type: 'tip',
      content: 'Toujours dans cet ordre : **afficher** le résultat, le **relire**, puis seulement **modifier** le fichier. Un remplacement trop large se voit à l\'écran ; dans un fichier de deux mille lignes, il se découvre trop tard.',
    },
  ],
  exercise: {
    instruction: 'Le site de la boutique passe en connexion chiffrée : dans `site.conf`, chaque adresse en `http:` doit devenir `https:`. Le port change aussi.',
    hint: 'Affichez, relisez, puis modifiez. La théorie fait les trois avec un menu.',
    steps: [
      {
        instruction: 'Affichez `site.conf` avec `https:` à la place de `http:`, partout. Le fichier ne doit pas encore changer.',
        hint: 'Le premier exemple de la théorie. Une des lignes contient deux adresses.',
        check: (ctx) => (same(conf(ctx), SITE) && same(onScreen(ctx), SECURE)) || (secured(conf(ctx)) && same(linesOf(ctx.state, 'site.conf.bak'), SITE)),
        warn: (ctx) => {
          if (confTrouble(ctx)) return confTrouble(ctx);
          if (!same(conf(ctx), SITE)) return `\`site.conf\` a déjà changé, sans que vous ayez pu relire. Cliquez sur « Réinitialiser » pour le retrouver.`;
          return same(onScreen(ctx), FIRST_ONLY) ? FIRST : undefined;
        },
      },
      {
        instruction: 'Le résultat est bon. Appliquez-le à `site.conf`, et gardez l\'ancienne version sous le nom `site.conf.bak`.',
        hint: 'La théorie montre comment modifier le fichier et garder une copie en même temps.',
        hintByEnv: { windows: 'La théorie fait d\'abord une copie, puis réécrit le fichier. Attention à l\'ordre.' },
        check: (ctx) => secured(conf(ctx)) && same(linesOf(ctx.state, 'site.conf.bak'), SITE),
        warn: (ctx) => {
          if (confTrouble(ctx)) return confTrouble(ctx);
          if (same(conf(ctx), FIRST_ONLY)) return `La ligne \`secours\` contient deux adresses, et une seule a changé : par défaut, seul le premier de chaque ligne est remplacé. Cliquez sur « Réinitialiser » pour le retrouver.`;
          if (!secured(conf(ctx))) return same(conf(ctx), SITE) ? undefined : 'Les adresses ne sont pas justes : chacune doit commencer par `https://`. Reprenez l\'ancienne version, puis refaites le remplacement.';
          if (copyOf(ctx.state, SITE, ['site.conf.bak'])) return '`site.conf` est à jour, et une copie de l\'ancienne version existe déjà sous un autre nom. Renommez-la en `site.conf.bak`.';
          return fileOf(ctx.state, 'site.conf.bak') === undefined
            ? `\`site.conf\` est à jour, mais il n'y a pas de copie de l'ancienne version. Cliquez sur « Réinitialiser » pour le retrouver.`
            : `La copie ne contient plus l'ancienne version : elle a été faite trop tard. Cliquez sur « Réinitialiser » pour le retrouver.`;
        },
      },
      {
        instruction: 'Dans `site.conf`, le port doit maintenant valoir `443`. Cherchez un nombre quelconque après `port=`, pas `8080` : votre commande servira aussi aux autres sites. Laissez `site.conf.bak` telle quelle : c\'est votre retour en arrière.',
        hint: 'La théorie cherche un nombre, quel qu\'il soit, devant le mot euros. Ici, il est derrière `port=`.',
        check: (ctx) => port(ctx) === 'port=443' && secured(conf(ctx)) && anyNumber(ctx) && same(linesOf(ctx.state, 'site.conf.bak'), SITE),
        warn: (ctx) => {
          if (confTrouble(ctx)) return confTrouble(ctx);
          if (!same(linesOf(ctx.state, 'site.conf.bak'), SITE)) return BACKUP_LOST;
          if (!secured(conf(ctx))) return 'D\'autres lignes que celle du port ont changé : le motif est trop large. Reprenez la version d\'avant, puis visez `port=` et son nombre.';
          if (port(ctx) === 'port=443' && !anyNumber(ctx)) return 'Le port est juste, mais votre commande ne sert qu\'à ce fichier. Refaites le remplacement en cherchant un nombre quelconque.';
          if (port(ctx) !== 'port=8080' && port(ctx) !== 'port=443') return `La ligne du port est devenue \`${port(ctx) ?? 'introuvable'}\` : le motif a pris trop, ou pas assez. Corrigez-la avec un autre remplacement.`;
          return port(ctx) !== 'port=443' && onScreen(ctx).includes('port=443') ? 'C\'est le bon résultat, mais à l\'écran seulement : modifiez maintenant le fichier.' : undefined;
        },
      },
    ],
    setup: replaceText,
    successMessage: 'Quatre adresses et un port corrigés, avec une copie pour revenir en arrière. Sur quarante fichiers, une boucle, la répétition automatique d\'une commande, ferait le reste.',
  },
};

export const donnees: Module = {
  id: 'donnees',
  title: 'Données & calculs',
  description: 'Remplacer, filtrer des colonnes, additionner : tirez un rapport d\'un fichier de données, sans tableur',
  iconName: 'Table',
  color: '#38bdf8',
  level: 3,
  prerequisites: ['redirection'],
  unlocks: [],
  lessons: [remplacer, colonnes, calculer, missionDonnees, python],
};
