import type { KeysManual } from '../types';

/** Every shortcut that Ctrl+G lists in Pico 5.09 (read on 26 December 2026). */
export default {
  kind: 'keys',
  name: 'pico',
  title: ['Aide de pico (le nano de macOS)', 'pico help (the nano of macOS)'],
  brief: [
    ['Tapez votre texte normalement. Pour enregistrer : `Ctrl+O`, puis Entrée. Pour quitter : `Ctrl+X`. Sur un Mac aussi, c\'est la touche Ctrl, pas Cmd.', 'Type your text as usual. To save: `Ctrl+O`, then Enter. To leave: `Ctrl+X`. On a Mac too, it is the Ctrl key, not Cmd.'],
    ['`^` se lit Ctrl : `^X`, c\'est garder Ctrl enfoncé et taper x. Entre parenthèses, la touche F qui fait la même chose.', '`^` reads as Ctrl: `^X` means hold Ctrl and type x. In brackets, the F key that does the same.'],
    ['L\'écran : en haut, le nom du fichier et `Modified` s\'il a changé ; la troisième ligne en partant du bas montre les messages et les questions ; les deux dernières, les raccourcis.', 'The screen: at the top, the name of the file and `Modified` if it has changed; the third line from the bottom shows messages and questions; the last two, the shortcuts.'],
  ],
  sections: [
    {
      title: ['FICHIER', 'FILE'],
      rows: [
        ['^G (F1)', 'Ouvrir cette aide.', 'Open this help.', true],
        ['^X (F2)', 'Quitter ; propose d\'enregistrer si le texte a changé.', 'Leave; offers to save if the text has changed.', true],
        ['^O (F3)', 'Enregistrer, en confirmant le nom.', 'Save, confirming the name.', true],
        ['^R (F5)', 'Insérer un autre fichier à l\'endroit du curseur.', 'Insert another file where the cursor is.'],
      ],
    },
    {
      title: ['SE DÉPLACER', 'MOVING'],
      rows: [
        ['^F, ^B', 'Un caractère en avant, en arrière.', 'One character forward, back.', true],
        ['^P, ^N', 'Ligne précédente, suivante.', 'Previous, next line.', true],
        ['^A, ^E', 'Début, fin de la ligne.', 'Start, end of the line.', true],
        ['^V (F8), ^Y (F7)', 'Un écran plus bas, plus haut.', 'One screen down, up.', true],
        ['^W (F6)', 'Chercher un texte ; majuscules et minuscules se valent.', 'Search for a text; capitals and small letters are the same.', true],
        ['^C (F11)', 'Dire où est le curseur.', 'Say where the cursor is.', true],
        ['^L', 'Redessiner l\'écran.', 'Redraw the screen.', true],
      ],
    },
    {
      title: ['CHANGER LE TEXTE', 'CHANGING THE TEXT'],
      rows: [
        ['^D', 'Effacer le caractère sous le curseur.', 'Erase the character under the cursor.', true],
        ['^^', 'Commencer une sélection au curseur ; une deuxième fois, l\'annuler.', 'Start a selection at the cursor; a second time, cancel it.'],
        ['^K (F9)', 'Couper la ligne, ou la sélection.', 'Cut the line, or the selection.', true],
        ['^U (F10)', 'Coller ce qui vient d\'être coupé.', 'Paste what was just cut.', true],
        ['^I', 'Mettre une tabulation.', 'Put a tab.', true],
        ['^J (F4)', 'Remettre le paragraphe en forme ; une ligne vide ou un retrait le sépare du suivant.', 'Lay the paragraph out again; an empty line or an indent separates it from the next.'],
        ['^T (F12)', 'Vérifier l\'orthographe.', 'Check the spelling.'],
      ],
    },
  ],
  source: { version: 'Pico 5.09', url: 'https://alpineapp.email/' },
} satisfies KeysManual;
