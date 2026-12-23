/**
 * Every épreuve, with its scenarios and its checks. Loaded by the épreuve
 * page and by the server's replay worker only; the other pages read the light
 * list of examIndex.ts.
 */
import { defineExam, type Exam } from './exam';
import { FOUNDATIONS_EXAM_ID, FOUNDATIONS_TASKS, drawFoundations, foundationsState } from './fondations';
import { FOUNDATIONS_HELP } from './fondationsHelp';
import { adminLevel2 } from './level2/admin';
import { creatifsLevel2 } from './level2/creatifs';
import { cyberLevel2 } from './level2/cyber';
import { dataLevel2 } from './level2/data';
import { developpeurLevel2 } from './level2/developpeur';
import { enseignantsLevel2 } from './level2/enseignants';
import { hackingLevel2 } from './level2/hacking';
import { supportLevel2 } from './level2/support';
import { adminLevel3 } from './level3/admin';
import { cyberLevel3 } from './level3/cyber';
import { hackingLevel3 } from './level3/hacking';
import { developpeurLevel3 } from './level3/developpeur';
import { creatifsLevel3 } from './level3/creatifs';
import { dataLevel3 } from './level3/data';
import { enseignantsLevel3 } from './level3/enseignants';
import { supportLevel3 } from './level3/support';

const foundations = defineExam({
  id: FOUNDATIONS_EXAM_ID,
  pathSlug: null,
  level: 'fondations',
  envs: ['linux', 'macos', 'windows'],
  title: { fr: 'Fondations : le chantier à livrer', en: 'Foundations: the site to deliver' },
  intro: {
    fr: 'Un chantier t’attend dans ton dossier personnel. Ses noms, ses fichiers et ses chiffres ont été tirés au hasard pour toi : personne n’a exactement le même.',
    en: 'A work site is waiting in your home folder. Its names, files and numbers were drawn at random for you: nobody has exactly the same one.',
  },
  draw: drawFoundations,
  start: foundationsState,
  tasks: FOUNDATIONS_TASKS,
  help: FOUNDATIONS_HELP,
});

export const EXAMS: readonly Exam[] = [
  foundations, dataLevel2, supportLevel2, creatifsLevel2, enseignantsLevel2,
  developpeurLevel2, adminLevel2, cyberLevel2, hackingLevel2,
  dataLevel3, supportLevel3, creatifsLevel3, enseignantsLevel3, developpeurLevel3, adminLevel3, cyberLevel3, hackingLevel3,
];

export const findExam = (id: string | undefined): Exam | undefined => EXAMS.find((e) => e.id === id);
