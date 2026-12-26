import { CMDLET_FACTS } from '../cmdletFacts';
import { ENCODING, LITERAL } from '../cmdletShared';
import type { CmdletManual } from '../types';

export default {
  kind: 'cmdlet',
  name: 'Select-String',
  title: ['Cherche un texte dans des fichiers.', 'Searches files for a text.'],
  brief: [
    'D\'abord ce que l\'on cherche, ensuite où. Chaque ligne trouvée s\'affiche avec le nom du fichier et son numéro. Majuscules et minuscules se valent, sauf avec `-CaseSensitive`. Le texte cherché est un motif : pour chercher un point ou une parenthèse tels quels, ajoutez `-SimpleMatch`.',
    'First what you look for, then where. Each line found is printed with the name of the file and its number. Capitals and small letters are the same, except with `-CaseSensitive`. The text searched is a pattern: to look for a dot or a bracket as they are, add `-SimpleMatch`.',
  ],
  examples: [
    ['Select-String sucre recette.txt', 'Les lignes qui contiennent sucre.', 'The lines that contain sucre.'],
    ['Select-String "crème fraîche" Recettes\\*.txt', 'Deux mots entre guillemets, dans plusieurs fichiers.', 'Two words in quotes, in several files.'],
    ['Get-Content recette.txt | Select-String "\\d"', 'Les lignes qui contiennent un chiffre.', 'The lines that contain a digit.'],
  ],
  facts: CMDLET_FACTS['Select-String'],
  parameters: {
    Pattern: ['Le texte ou le motif cherché. Plusieurs, séparés par une virgule.', 'The text or pattern to look for. Several, separated by a comma.'],
    Path: ['Le ou les fichiers où chercher. Jokers permis.', 'The file or files to search. Wildcards allowed.'],
    LiteralPath: LITERAL,
    InputObject: ['Le texte où chercher ; d\'habitude, il arrive par le pipe.', 'The text to search; usually, it comes through the pipe.'],
    SimpleMatch: ['Cherche le texte tel quel, sans signes spéciaux.', 'Searches the text as it is, without special signs.'],
    CaseSensitive: ['Distingue majuscules et minuscules.', 'Tells capitals and small letters apart.'],
    Quiet: ['Répond seulement `True` si le texte est trouvé ; sinon `False`, ou rien après un pipe.', 'Only answers `True` if the text is found; otherwise `False`, or nothing after a pipe.'],
    List: ['S\'arrête à la première ligne trouvée de chaque fichier.', 'Stops at the first line found in each file.'],
    Raw: ['Donne la ligne seule, sans nom de fichier ni numéro.', 'Gives the line alone, without file name or number.'],
    NoEmphasis: ['Ne met pas en valeur le texte trouvé.', 'Does not highlight the text found.'],
    Include: ['Ne cherche que dans les fichiers de ces noms.', 'Only searches files with these names.'],
    Exclude: ['Passe les fichiers de ces noms.', 'Skips files with these names.'],
    NotMatch: ['Donne les lignes qui ne contiennent pas le texte.', 'Gives the lines that do not contain the text.'],
    AllMatches: ['Trouve toutes les fois où le texte apparaît dans une ligne, pas seulement la première.', 'Finds every time the text appears in a line, not only the first.'],
    Encoding: ENCODING,
    Context: ['Montre aussi ce nombre de lignes autour ; `2,3` : deux avant, trois après.', 'Also shows this number of lines around; `2,3`: two before, three after.'],
    Culture: ['Compare selon les règles de cette langue ; demande `-SimpleMatch`.', 'Compares by the rules of this language; needs `-SimpleMatch`.'],
  },
  see: ['Get-Content', 'Where-Object'],
  url: 'https://learn.microsoft.com/powershell/module/microsoft.powershell.utility/select-string',
  plays: 'Pattern Path LiteralPath SimpleMatch CaseSensitive Quiet List NotMatch',
} satisfies CmdletManual;
